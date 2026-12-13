/**
 * API REST v1, somente leitura. Contrato em openapi/jardim.v1.yaml; convenções na
 * docs/adr/0013-convencoes-da-api.md. Adaptador fino sobre o núcleo: aqui só há HTTP
 * (métodos, entrada, cache, erros, limites e cabeçalhos).
 */
import { createHash } from 'node:crypto';
import { Hono, type Context } from 'hono';
import { routePath } from 'hono/route';
import type { IndicePublico } from '../src/lib/jardim/esquema-indice.ts';
import { criaNucleo, type Filtros, type Nucleo } from './nucleo.ts';
import {
  caminhoValido, codificaCursor, decodificaCursor, impressaoDosFiltros, lerConsulta, LIMITE_PADRAO,
} from './entrada.ts';
import { criaLimitador, type Consumo, type Limitador } from './limites.ts';

export const METODOS = 'GET, HEAD, OPTIONS';
export const MAX_URL = 2048;
export const LICENCA = 'https://creativecommons.org/licenses/by/4.0/';
export const CACHE = 'public, max-age=300, stale-while-revalidate=86400';
export const POLITICA = 'por-ip';

/** Evento de segurança para o log. Nunca leva valor recebido, IP nem conteúdo. */
export type Evento = {
  evento: 'entrada' | 'metodo' | 'limite' | 'uri' | 'origem' | 'corpo' | 'erro' | 'ops-negado';
  rota?: string;
  /** Só em `ops-negado`: categoria fixa da falha (nunca o token nem o valor recebido). */
  motivo?: string;
  parametros?: string[];
  status: number;
};

export type Opcoes = {
  indice: IndicePublico;
  /** Texto do openapi/jardim.v1.yaml, servido em /api/v1/openapi.yaml. */
  contrato: string;
  nucleo?: Nucleo;
  limitador?: Limitador;
  /** Chave do limite de uso. Quem roda o servidor decide de onde vem o IP (ver principal.ts). */
  ipDe?: (c: Context) => string;
  registra?: (e: Evento) => void;
};

const PROBLEMA_400 = `# Parâmetro inválido (400)

A requisição tinha um parâmetro que esta rota não aceita, repetido, vazio ou com um valor fora do
que o contrato permite. Também acontece com um cursor de paginação que não vale mais: depois de
uma publicação nova, a listagem recomeça.

O campo \`parametros\` lista os nomes recusados. Um nome que a API não conhece aparece como
\`(desconhecido)\`. O valor enviado nunca é repetido na resposta.

Os parâmetros de cada rota, com os valores aceitos, estão no contrato:
https://daniloamaral.me/api/v1/openapi.yaml
`;

/** Nome do status para erros `about:blank` (RFC 9457, seção 4.2.1). */
const NOME_DO_STATUS: Record<number, string> = {
  404: 'Not Found', 405: 'Method Not Allowed', 414: 'URI Too Long', 429: 'Too Many Requests', 500: 'Internal Server Error',
};

export const etagDe = (corpo: string) => `"${createHash('sha256').update(corpo).digest('base64url').slice(0, 27)}"`;

/** If-None-Match (RFC 9110, 13.1.2): comparação fraca, lista separada por vírgula ou `*`. */
export function casa(cabecalho: string | undefined, etag: string): boolean {
  if (!cabecalho || cabecalho.length > 200) return false;
  return cabecalho.split(',').map((t) => t.trim().replace(/^W\//, '')).some((t) => t === '*' || t === etag);
}

export function criaApi({ indice, contrato, nucleo = criaNucleo(indice), limitador = criaLimitador(), ipDe = () => 'local', registra = () => {} }: Opcoes) {
  const base = nucleo.base;
  const linkPadrao = `<${LICENCA}>; rel="license", <${base}/api/v1/openapi.yaml>; rel="service-desc"`;
  const app = new Hono({ strict: true });

  const problema = (status: number, extra: { type?: string; title?: string; detail?: string; parametros?: string[] } = {}) =>
    new Response(JSON.stringify({ type: 'about:blank', title: NOME_DO_STATUS[status], status, ...extra }), {
      status,
      headers: { 'Content-Type': 'application/problem+json; charset=utf-8', 'Cache-Control': 'no-store' },
    });

  const invalido = (c: Context, parametros: string[]) => {
    registra({ evento: 'entrada', rota: routePath(c), parametros, status: 400 });
    return problema(400, {
      type: `${base}/api/v1/problemas/parametro-invalido`,
      title: 'Parâmetro inválido',
      detail: 'Confira os nomes em parametros e os valores aceitos no contrato.',
      parametros,
    });
  };

  /** 200 com ETag e cache, ou 304 se o cliente já tem esta representação. */
  function representa(c: Context, corpo: string, tipo: string, links: string[] = []): Response {
    const etag = etagDe(corpo);
    const headers = new Headers({ ETag: etag, 'Cache-Control': CACHE, Link: [linkPadrao, ...links].join(', ') });
    if (casa(c.req.header('If-None-Match'), etag)) return new Response(null, { status: 304, headers });
    headers.set('Content-Type', tipo);
    return new Response(corpo, { status: 200, headers });
  }
  const json = (c: Context, dados: unknown, links: string[] = []) =>
    representa(c, JSON.stringify(dados), 'application/json; charset=utf-8', links);

  /** Rotas sem parâmetro algum: qualquer query string é recusada. */
  const semConsulta = (c: Context) => {
    const r = lerConsulta(new URL(c.req.url).searchParams, []);
    return r.ok ? undefined : invalido(c, r.parametros);
  };

  // ---- Cabeçalhos de toda resposta -------------------------------------------------------------
  app.use(async (c, next) => {
    await next();
    const h = c.res.headers;
    h.set('Access-Control-Allow-Origin', '*');
    h.set('Access-Control-Expose-Headers', 'ETag, Link, Retry-After, RateLimit, RateLimit-Policy');
    h.set('X-Content-Type-Options', 'nosniff');
    h.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    h.set('Referrer-Policy', 'no-referrer');
    h.set('Cross-Origin-Resource-Policy', 'cross-origin');
  });

  // ---- Método e tamanho, antes de tudo ---------------------------------------------------------
  app.use(async (c, next) => {
    const metodo = c.req.method;
    if (metodo !== 'GET' && metodo !== 'HEAD' && metodo !== 'OPTIONS') {
      registra({ evento: 'metodo', status: 405 });
      const r = problema(405, { detail: 'Esta API só lê. Publicar é um commit no repositório do site.' });
      r.headers.set('Allow', METODOS);
      return r;
    }
    const url = new URL(c.req.url);
    if (url.pathname.length + url.search.length > MAX_URL) {
      registra({ evento: 'uri', status: 414 });
      return problema(414);
    }
    await next();
  });

  // ---- Limite de uso por IP (o /healthz fica de fora: quem monitora não pode ser barrado) --------
  app.use(async (c, next) => {
    if (c.req.method !== 'OPTIONS' && new URL(c.req.url).pathname === '/healthz') return next();
    const consumo: Consumo = limitador.consome(ipDe(c));
    const politica = `"${POLITICA}";q=${limitador.capacidade};w=${limitador.janela}`;
    const saldo = `"${POLITICA}";r=${consumo.restante};t=${consumo.ok ? consumo.ateCheio : consumo.tenteEm}`;
    if (!consumo.ok) {
      registra({ evento: 'limite', status: 429 });
      const r = problema(429, { detail: 'Muitas requisições deste endereço. Espere os segundos de Retry-After.' });
      r.headers.set('Retry-After', String(consumo.tenteEm));
      r.headers.set('RateLimit-Policy', politica);
      r.headers.set('RateLimit', saldo);
      return r;
    }
    if (c.req.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          Allow: METODOS,
          'Access-Control-Allow-Methods': METODOS,
          'Access-Control-Allow-Headers': 'If-None-Match',
          'Access-Control-Max-Age': '86400',
        },
      });
    }
    await next();
    c.res.headers.set('RateLimit-Policy', politica);
    c.res.headers.set('RateLimit', saldo);
  });

  // ---- Rotas ---------------------------------------------------------------------------------------
  app.get('/api/v1/notas', (c) => {
    const busca = new URL(c.req.url).searchParams;
    const r = lerConsulta(busca, ['idioma', 'pilar', 'galho', 'estagio', 'etiqueta', 'cursor', 'limite']);
    if (!r.ok) return invalido(c, r.parametros);
    const { cursor, limite = LIMITE_PADRAO, ...filtros } = r.valores as Filtros & { cursor?: string; limite?: number };

    const impressao = impressaoDosFiltros({
      idioma: filtros.idioma, pilar: filtros.pilar, galho: filtros.galho, estagio: filtros.estagio,
      etiqueta: filtros.etiqueta?.toLowerCase(),
    });
    let posicao = 0;
    if (cursor !== undefined) {
      const p = decodificaCursor(cursor, nucleo.hash, impressao);
      if (p === undefined) return invalido(c, ['cursor']);
      posicao = p;
    }
    const pagina = nucleo.listar(filtros, posicao, limite);
    if (cursor !== undefined && posicao >= pagina.total) return invalido(c, ['cursor']);

    let proximo: string | null = null;
    if (pagina.proxima !== null) {
      const q = new URLSearchParams();
      for (const k of ['idioma', 'pilar', 'galho', 'estagio', 'etiqueta'] as const) if (filtros[k] !== undefined) q.set(k, String(filtros[k]));
      q.set('limite', String(limite));
      q.set('cursor', codificaCursor(nucleo.hash, impressao, pagina.proxima));
      proximo = `${base}/api/v1/notas?${q}`;
    }
    return json(c, { dados: pagina.itens, paginacao: { limite, proximo } }, proximo ? [`<${proximo}>; rel="next"`] : []);
  });

  app.get('/api/v1/notas/:idioma/:slug', (c) => {
    const recusados = [
      ...(caminhoValido('idioma', c.req.param('idioma')) ? [] : ['idioma']),
      ...(caminhoValido('slug', c.req.param('slug')) ? [] : ['slug']),
    ];
    const consulta = lerConsulta(new URL(c.req.url).searchParams, []);
    if (!consulta.ok) recusados.push(...consulta.parametros);
    if (recusados.length) return invalido(c, recusados);
    const nota = nucleo.ler(c.req.param('idioma'), c.req.param('slug'));
    return nota ? json(c, nota) : problema(404, { detail: 'Não existe nota pública com este idioma e slug.' });
  });

  app.get('/api/v1/busca', (c) => {
    const r = lerConsulta(new URL(c.req.url).searchParams, ['q', 'idioma', 'limite'], ['q']);
    if (!r.ok) return invalido(c, r.parametros);
    const { q, idioma, limite = LIMITE_PADRAO } = r.valores;
    return json(c, { dados: nucleo.buscar(q!, idioma, limite) });
  });

  app.get('/api/v1/pilares', (c) => semConsulta(c) ?? json(c, { dados: nucleo.pilares() }));
  app.get('/api/v1/palestras', (c) => semConsulta(c) ?? json(c, { dados: nucleo.palestras() }));
  app.get('/api/v1/whoami', (c) => semConsulta(c) ?? json(c, nucleo.whoami()));
  app.get('/api/v1/openapi.yaml', (c) => semConsulta(c) ?? representa(c, contrato, 'application/yaml; charset=utf-8'));
  app.get('/api/v1/problemas/parametro-invalido', (c) =>
    semConsulta(c) ?? representa(c, PROBLEMA_400, 'text/markdown; charset=utf-8'));

  app.get('/healthz', () =>
    new Response('ok', { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } }));

  app.notFound(() => problema(404));
  app.onError((erro) => {
    // O detalhe vai só para o log do servidor; a resposta não diz nada interno.
    registra({ evento: 'erro', status: 500 });
    console.error(JSON.stringify({ nivel: 'erro', evento: 'excecao', mensagem: erro instanceof Error ? erro.message : 'desconhecido' }));
    return problema(500);
  });

  return app;
}
