/**
 * Rotas de operação (`/ops/*`): só para o Dan, atrás do Cloudflare Access na borda e, de novo,
 * com o JWT do Access validado aqui (defesa em profundidade, docs/adr/0004-access-e-jwt-no-app.md).
 *
 * - Sem configuração (equipe e AUD), as rotas não existem: 404, igual a qualquer caminho desconhecido.
 * - Configurado, toda requisição precisa do cabeçalho `Cf-Access-Jwt-Assertion` com um JWT RS256
 *   assinado por uma chave do JWKS do time, `iss` do time, `aud` do aplicativo e `exp` no prazo.
 *   Qualquer falha: 401 genérico (sem dizer o motivo) e um evento de segurança no log.
 * - O JWKS vem de um endereço fixo, montado só a partir do nome do time validado
 *   (`https://<time>.cloudflareaccess.com/cdn-cgi/access/certs`): sem SSRF, sem redirecionamento,
 *   com timeout e teto de tamanho. Fica em cache; um `kid` desconhecido força no máximo uma busca
 *   a cada 30 s. JWKS fora do ar: as rotas ficam fechadas (falha fechada).
 */
import { Hono, type Context } from 'hono';
import { Jwt } from 'hono/utils/jwt';
import type { HonoJsonWebKey } from 'hono/utils/jwt/jws';
import type { Evento } from './api.ts';
import type { Limitador } from './limites.ts';
import type { IndicePublico } from '../src/lib/jardim/esquema-indice.ts';

export const CABECALHO_ACCESS = 'cf-access-jwt-assertion';
const NOME_EQUIPE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const AUD_VALIDA = /^[a-f0-9]{64}$/;
const CACHE_MS = 10 * 60_000;
const INTERVALO_MIN_MS = 30_000;
const TIMEOUT_MS = 5_000;
const MAX_JWKS = 64 * 1024;
const MAX_TOKEN = 8 * 1024;

export type OpcoesOps = {
  indice: IndicePublico;
  /** Nome do time do Access (o `<time>` de `<time>.cloudflareaccess.com`). */
  equipe?: string;
  /** Tag AUD do aplicativo do Access que cobre `/ops/*` (64 caracteres hexadecimais). */
  aud?: string;
  versao?: string;
  registra?: (e: Evento) => void;
  /** O mesmo limitador por IP da API e do MCP: tentativa de token também gasta saldo. */
  limitador?: Limitador;
  ipDe?: (c: Context) => string;
  /** Só para teste: substitui a busca do JWKS. */
  fetchImpl?: typeof fetch;
  agora?: () => number;
};

/** Configuração válida ou `null` (rotas desligadas). Nome ou AUD malformados também desligam. */
export function configuracaoOps(equipe?: string, aud?: string) {
  if (!equipe || !aud || !NOME_EQUIPE.test(equipe) || !AUD_VALIDA.test(aud)) return null;
  const emissor = `https://${equipe}.cloudflareaccess.com`;
  return { emissor, jwks: `${emissor}/cdn-cgi/access/certs`, aud };
}

function criaCacheJwks(url: string, fetchImpl: typeof fetch, agora: () => number) {
  let chaves: HonoJsonWebKey[] = [];
  let buscadoEm = -Infinity;

  async function busca() {
    buscadoEm = agora();
    const r = await fetchImpl(url, { redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS), headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error('jwks-status');
    const texto = await r.text();
    if (texto.length > MAX_JWKS) throw new Error('jwks-grande');
    const dados = JSON.parse(texto) as { keys?: unknown };
    if (!Array.isArray(dados.keys)) throw new Error('jwks-formato');
    // Só chaves RSA de assinatura com kid: o resto é ignorado.
    chaves = dados.keys.filter((k): k is HonoJsonWebKey =>
      !!k && typeof k === 'object' && (k as HonoJsonWebKey).kty === 'RSA' && typeof (k as HonoJsonWebKey).kid === 'string'
      && ((k as HonoJsonWebKey).use === undefined || (k as HonoJsonWebKey).use === 'sig'));
  }

  return async (kid: string) => {
    const vencido = agora() - buscadoEm > CACHE_MS;
    const desconhecido = !chaves.some((k) => k.kid === kid) && agora() - buscadoEm > INTERVALO_MIN_MS;
    if (vencido || desconhecido) await busca();
    return chaves;
  };
}

export function criaOps({ indice, equipe, aud, versao = 'dev', registra = () => {}, limitador, ipDe = () => 'local', fetchImpl = fetch, agora = Date.now }: OpcoesOps) {
  const app = new Hono({ strict: true });
  const config = configuracaoOps(equipe, aud);
  const naoEncontrado = () => new Response(JSON.stringify({ type: 'about:blank', title: 'Not Found', status: 404 }), {
    status: 404, headers: { 'content-type': 'application/problem+json', 'cache-control': 'no-store' },
  });
  if (!config) {
    app.all('*', naoEncontrado);
    return app;
  }

  const chavesPara = criaCacheJwks(config.jwks, fetchImpl, agora);
  const negado = (_c: Context, motivo: string) => {
    // Sem IP, token ou caminho pedido no log: só a categoria da falha (privacidade e sem injeção de log).
    registra({ evento: 'ops-negado', rota: '/ops/*', motivo, status: 401 });
    return new Response(JSON.stringify({ type: 'about:blank', title: 'Unauthorized', status: 401 }), {
      status: 401, headers: { 'content-type': 'application/problem+json', 'cache-control': 'no-store' },
    });
  };

  app.use('*', async (c, next) => {
    if (limitador && !limitador.consome(ipDe(c)).ok) {
      registra({ evento: 'limite', rota: '/ops/*', status: 429 });
      return new Response(JSON.stringify({ type: 'about:blank', title: 'Too Many Requests', status: 429 }), {
        status: 429, headers: { 'content-type': 'application/problem+json', 'cache-control': 'no-store' },
      });
    }
    const token = c.req.header(CABECALHO_ACCESS) ?? '';
    if (!token) return negado(c, 'sem-token');
    if (token.length > MAX_TOKEN) return negado(c, 'token-grande');
    let kid: string;
    try {
      const { header, payload } = Jwt.decode(token);
      if (header.alg !== 'RS256' || typeof header.kid !== 'string') return negado(c, 'cabecalho');
      if (typeof payload.exp !== 'number') return negado(c, 'sem-exp');
      kid = header.kid;
    } catch {
      return negado(c, 'malformado');
    }
    let chaves: HonoJsonWebKey[];
    try {
      chaves = await chavesPara(kid);
    } catch {
      return negado(c, 'jwks-indisponivel');
    }
    try {
      const agoraS = Math.floor(agora() / 1000);
      const payload = await Jwt.verifyWithJwks(token, {
        keys: chaves,
        allowedAlgorithms: ['RS256'],
        verification: { iss: config.emissor, aud: config.aud, exp: true, nbf: true },
      });
      // O verify do Hono usa o relógio do sistema; o nosso `agora` (injetável) confere de novo.
      if (typeof payload.exp !== 'number' || payload.exp <= agoraS) return negado(c, 'expirado');
    } catch {
      return negado(c, 'invalido');
    }
    await next();
  });

  app.get('/ops/saude', (c) => {
    const notas = { pt: 0, es: 0 } as Record<string, number>;
    for (const n of indice.notas) notas[n.idioma] = (notas[n.idioma] ?? 0) + 1;
    const memoria = process.memoryUsage();
    c.header('cache-control', 'no-store');
    return c.json({
      versao,
      node: process.versions.node,
      indice: { versao: indice.versao, hash: indice.hash, geradoEm: indice.geradoEm, notas },
      processo: {
        ativoHaS: Math.round(process.uptime()),
        memoriaMiB: { rss: Math.round(memoria.rss / 2 ** 20), heap: Math.round(memoria.heapUsed / 2 ** 20) },
      },
    });
  });
  app.notFound(naoEncontrado);
  return app;
}
