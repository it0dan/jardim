import { test, expect } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { criaApi } from '../servidor/api';
import { carregaIndice } from '../servidor/indice';
import { criaLimitador } from '../servidor/limites';
import { apiDeTeste, confere, contrato, indiceDeTeste, nota, novoAjv, TEXTO_DO_CONTRATO } from './apoio-api';

/**
 * API v1 contra o contrato (openapi/jardim.v1.yaml) e contra as convenções da ADR 0013.
 * Sem rede: as requisições vão direto ao app (Hono `app.request`).
 */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

const PROBLEMA = 'https://daniloamaral.me/api/v1/problemas/parametro-invalido';

test('o contrato é um documento OpenAPI 3.2 válido (esquema oficial de 2025-11-23)', () => {
  // Esquema oficial, sem alteração, em tests/fixtures (https://spec.openapis.org/oas/3.2/schema/2025-11-23).
  // O ajv não resolve bem `$dynamicRef`; neste esquema a única âncora `meta` é `$defs/schema`,
  // então trocar pelo `$ref` estático valida exatamente o mesmo.
  const oficial = readFileSync('tests/fixtures/openapi-3.2.schema.json', 'utf8');
  expect(oficial.match(/"\$dynamicAnchor"/g)).toHaveLength(1);
  const ajv = novoAjv();
  const valida = ajv.compile(JSON.parse(oficial.replaceAll('"$dynamicRef": "#meta"', '"$ref": "#/$defs/schema"')));
  expect(valida(contrato), ajv.errorsText(valida.errors)).toBe(true);
  expect(contrato.openapi).toBe('3.2.0');
  // O validador recusa de fato: um `in` inventado não passa.
  const quebrado = structuredClone(contrato);
  quebrado.components.parameters.Idioma.in = 'corpo';
  expect(valida(quebrado)).toBe(false);
  // Todo GET documenta 405.
  for (const [caminho, item] of Object.entries<Record<string, { responses: Record<string, unknown> }>>(contrato.paths)) {
    expect(Object.keys(item.get.responses), caminho).toContain('405');
  }
});

test('cada rota, no índice real do build, responde o que o contrato diz', async () => {
  const app = criaApi({ indice: carregaIndice('dist/jardim.v1.json'), contrato: TEXTO_DO_CONTRATO });
  const pede = (c: string) => app.request(`http://localhost${c}`);
  const indice = carregaIndice('dist/jardim.v1.json');

  await confere('/api/v1/notas', await pede('/api/v1/notas'));
  await confere('/api/v1/notas', await pede('/api/v1/notas?idioma=es&limite=1'));
  for (const n of indice.notas) await confere('/api/v1/notas/{idioma}/{slug}', await pede(`/api/v1/notas/${n.idioma}/${n.slug}`));
  await confere('/api/v1/busca', await pede('/api/v1/busca?q=texto'));
  await confere('/api/v1/pilares', await pede('/api/v1/pilares'));
  await confere('/api/v1/palestras', await pede('/api/v1/palestras'));
  await confere('/api/v1/whoami', await pede('/api/v1/whoami'));
  expect(await confere('/api/v1/openapi.yaml', await pede('/api/v1/openapi.yaml'))).toBe(TEXTO_DO_CONTRATO);
  await confere('/api/v1/problemas/parametro-invalido', await pede('/api/v1/problemas/parametro-invalido'));
  await confere('/healthz', await pede('/healthz'));

  // Contagens dos pilares batem com as notas públicas que a API lista.
  const { dados: pilares } = await (await pede('/api/v1/pilares')).json();
  const { dados: notas } = await (await pede('/api/v1/notas?limite=50')).json();
  for (const p of pilares) for (const i of ['pt', 'es']) {
    expect(p.notas[i], `${p.chave} ${i}`).toBe(notas.filter((n: { pilar: string; idioma: string }) => n.pilar === p.chave && n.idioma === i).length);
  }
});

test('erros seguem o contrato: 400, 404, 405, 414 e 429, em problem+json', async () => {
  const { pede } = apiDeTeste();
  await confere('/api/v1/notas', await pede('/api/v1/notas?limite=0'));
  await confere('/api/v1/notas/{idioma}/{slug}', await pede('/api/v1/notas/en/x'));
  await confere('/api/v1/notas/{idioma}/{slug}', await pede('/api/v1/notas/pt/nao-existe'));
  await confere('/api/v1/busca', await pede('/api/v1/busca'));
  await confere('/api/v1/whoami', await pede('/api/v1/whoami?x=1'));
  await confere('/api/v1/notas', await pede('/api/v1/notas', { method: 'POST' }));
  await confere('/api/v1/notas', await pede(`/api/v1/notas?etiqueta=${'a'.repeat(2100)}`));
  await confere('/healthz', await pede('/healthz', { method: 'DELETE' }));

  const pouco = apiDeTeste({ limitador: criaLimitador({ capacidade: 1 }) });
  await pouco.pede('/api/v1/whoami');
  await confere('/api/v1/whoami', await pouco.pede('/api/v1/whoami'));
});

test('só lê: todo método de escrita, em qualquer rota, dá 405 com Allow', async () => {
  const { pede, eventos } = apiDeTeste();
  for (const metodo of ['POST', 'PUT', 'PATCH', 'DELETE', 'PROPFIND', 'MKCOL', 'QUERY']) {
    for (const c of ['/api/v1/notas', '/api/v1/notas/pt/raiz-funda', '/api/v1/nao-existe', '/', '/healthz']) {
      const r = await pede(c, { method: metodo });
      expect(r.status, `${metodo} ${c}`).toBe(405);
      expect(r.headers.get('allow')).toBe('GET, HEAD, OPTIONS');
    }
  }
  expect(eventos.every((e) => e.evento === 'metodo')).toBe(true);
});

test('HEAD tem os cabeçalhos do GET e corpo vazio; OPTIONS responde o preflight do CORS', async () => {
  const { pede } = apiDeTeste();
  const get = await pede('/api/v1/notas');
  const head = await pede('/api/v1/notas', { method: 'HEAD' });
  expect(head.status).toBe(200);
  expect(await head.text()).toBe('');
  expect(head.headers.get('etag')).toBe(get.headers.get('etag'));

  const pre = await pede('/api/v1/notas', { method: 'OPTIONS', headers: { Origin: 'https://exemplo.org', 'Access-Control-Request-Method': 'GET' } });
  expect(pre.status).toBe(204);
  expect(pre.headers.get('access-control-allow-origin')).toBe('*');
  expect(pre.headers.get('access-control-allow-methods')).toBe('GET, HEAD, OPTIONS');
  expect(pre.headers.get('access-control-allow-headers')).toBe('If-None-Match');
  expect(pre.headers.get('access-control-allow-credentials')).toBeNull();
});

test('toda resposta tem CORS sem credenciais e os cabeçalhos de segurança', async () => {
  const { pede } = apiDeTeste();
  for (const [c, init] of [['/api/v1/whoami'], ['/api/v1/nao-existe'], ['/api/v1/notas?x=1'], ['/api/v1/notas', { method: 'POST' }], ['/healthz']] as const) {
    const r = await pede(c, init);
    expect(r.headers.get('access-control-allow-origin'), c).toBe('*');
    expect(r.headers.get('x-content-type-options'), c).toBe('nosniff');
    expect(r.headers.get('content-security-policy'), c).toBe("default-src 'none'; frame-ancestors 'none'");
    expect(r.headers.get('referrer-policy'), c).toBe('no-referrer');
    expect(r.headers.get('set-cookie'), c).toBeNull();
  }
});

test('cache: ETag forte, 304 com If-None-Match (também em lista e com W/ ou *), e licença no Link', async () => {
  const { pede } = apiDeTeste();
  const r = await pede('/api/v1/notas/pt/raiz-funda');
  const etag = r.headers.get('etag')!;
  expect(etag).toMatch(/^"[A-Za-z0-9_-]+"$/);
  expect(r.headers.get('cache-control')).toBe('public, max-age=300, stale-while-revalidate=86400');
  expect(r.headers.get('link')).toContain('<https://creativecommons.org/licenses/by/4.0/>; rel="license"');
  expect(r.headers.get('link')).toContain('<https://daniloamaral.me/api/v1/openapi.yaml>; rel="service-desc"');
  for (const cabecalho of [etag, `W/${etag}`, `"outro", ${etag}`, '*']) {
    const c = await pede('/api/v1/notas/pt/raiz-funda', { headers: { 'If-None-Match': cabecalho } });
    expect(c.status, cabecalho).toBe(304);
    expect(c.headers.get('etag')).toBe(etag);
  }
  expect((await pede('/api/v1/notas/pt/raiz-funda', { headers: { 'If-None-Match': '"outro"' } })).status).toBe(200);
  // ETag muda quando o conteúdo muda.
  expect((await pede('/api/v1/notas/pt/etica-dos-agentes')).headers.get('etag')).not.toBe(etag);
});

test('lista: ordem do jardim, filtros, resumo sem corpo e links de navegação', async () => {
  const { pede } = apiDeTeste();
  const lista = async (q = '') => (await (await pede(`/api/v1/notas${q}`)).json()).dados as Record<string, unknown>[];
  const todas = await lista();
  // regado desc; empate por plantado desc; depois idioma e slug.
  expect(todas.map((n) => `${n.idioma}/${n.slug}`)).toEqual([
    'es/etica-de-los-agentes', 'pt/etica-dos-agentes', 'pt/raiz-funda', 'pt/so-no-corpo', 'pt/carreira-longa', 'es/sin-traduccion',
  ]);
  expect(todas.every((n) => !('conteudo' in n))).toBe(true);
  expect((await lista('?idioma=es')).map((n) => n.slug)).toEqual(['etica-de-los-agentes', 'sin-traduccion']);
  expect((await lista('?pilar=reflexoes')).map((n) => n.slug)).toEqual(['so-no-corpo']);
  expect((await lista('?galho=tronco')).map((n) => n.slug)).toEqual(['carreira-longa']);
  expect((await lista('?estagio=perene')).map((n) => n.slug)).toEqual(['raiz-funda']);
  expect((await lista('?etiqueta=%C3%89TICA')).map((n) => n.slug)).toEqual(['etica-dos-agentes']);
  expect(await lista('?idioma=es&pilar=reflexoes')).toEqual([]);

  const etica = todas.find((n) => n.slug === 'etica-dos-agentes')!;
  expect(etica.links).toEqual({
    self: 'https://daniloamaral.me/api/v1/notas/pt/etica-dos-agentes',
    markdown: 'https://daniloamaral.me/pt/textos/etica-dos-agentes.md',
    traducao: 'https://daniloamaral.me/api/v1/notas/es/etica-de-los-agentes',
  });
  expect((todas.find((n) => n.slug === 'sin-traduccion')!.links as object)).not.toHaveProperty('traducao');
  expect(todas.find((n) => n.slug === 'carreira-longa')!.audio).toMatchObject({ sintetica: true });
});

test('paginação: seguir paginacao.proximo percorre tudo uma vez, igual ao Link rel="next"', async () => {
  const { pede } = apiDeTeste();
  const vistas: string[] = [];
  let url: string | null = 'https://daniloamaral.me/api/v1/notas?limite=2';
  let paginas = 0;
  while (url) {
    const r = await pede(url.replace('https://daniloamaral.me', ''));
    expect(r.status).toBe(200);
    const corpo = await r.json();
    vistas.push(...corpo.dados.map((n: { idioma: string; slug: string }) => `${n.idioma}/${n.slug}`));
    url = corpo.paginacao.proximo;
    const link = r.headers.get('link')!;
    if (url) expect(link).toContain(`<${url}>; rel="next"`); else expect(link).not.toContain('rel="next"');
    paginas += 1;
  }
  expect(paginas).toBe(3);
  expect(vistas).toHaveLength(6);
  expect(new Set(vistas).size).toBe(6);
});

test('cursor só vale para os mesmos filtros e o mesmo índice; adulterado dá 400', async () => {
  const { pede } = apiDeTeste();
  const primeira = await (await pede('/api/v1/notas?idioma=pt&limite=1')).json();
  const cursor = new URL(primeira.paginacao.proximo).searchParams.get('cursor')!;
  expect((await pede(`/api/v1/notas?idioma=pt&limite=1&cursor=${cursor}`)).status).toBe(200);
  // limite pode mudar entre páginas; filtro não.
  expect((await pede(`/api/v1/notas?idioma=pt&limite=3&cursor=${cursor}`)).status).toBe(200);
  for (const q of [`idioma=es&cursor=${cursor}`, `cursor=${cursor}`, `idioma=pt&cursor=${cursor.slice(0, -2)}`, 'cursor=abc', `idioma=pt&cursor=${'A'.repeat(201)}`]) {
    const r = await pede(`/api/v1/notas?${q}`);
    expect(r.status, q).toBe(400);
    expect((await r.json()).parametros).toEqual(['cursor']);
  }
  // Publicação nova (outro índice): o cursor antigo não vale mais.
  const outra = criaApi({ indice: indiceDeTeste(indiceDeTeste().notas.slice(1)), contrato: TEXTO_DO_CONTRATO });
  expect((await outra.request(`http://localhost/api/v1/notas?idioma=pt&limite=1&cursor=${cursor}`)).status).toBe(400);
});

test('entrada estrita: desconhecido, repetido, vazio e fora do domínio, sem ecoar valores', async () => {
  const { pede, eventos } = apiDeTeste();
  const casos: [string, string[]][] = [
    ['/api/v1/notas?idioma=en', ['idioma']],
    ['/api/v1/notas?idioma=pt&idioma=es', ['idioma']],
    ['/api/v1/notas?idioma=', ['idioma']],
    ['/api/v1/notas?limite=51', ['limite']],
    ['/api/v1/notas?limite=05', ['limite']],
    ['/api/v1/notas?limite=-1', ['limite']],
    ['/api/v1/notas?pilar=Agentes', ['pilar']],
    ['/api/v1/notas?q=agentes', ['q']],
    ['/api/v1/notas?sonda-secreta-xyz=1&outra-sonda-abc=2', ['(desconhecido)']],
    ['/api/v1/busca?q=a', ['q']],
    ['/api/v1/busca?q=%20%20a%20%20', ['q']],
    [`/api/v1/busca?q=${'b'.repeat(101)}`, ['q']],
    ['/api/v1/busca?q=etica&cursor=abc', ['cursor']],
    ['/api/v1/notas/xx/Slug_Ruim', ['idioma', 'slug']],
    ['/api/v1/notas/pt/raiz-funda?idioma=pt', ['idioma']],
    ['/api/v1/pilares?limite=1', ['limite']],
  ];
  for (const [url, parametros] of casos) {
    const r = await pede(url);
    expect(r.status, url).toBe(400);
    const texto = await r.text();
    const corpo = JSON.parse(texto);
    expect(corpo.type, url).toBe(PROBLEMA);
    expect(corpo.parametros, url).toEqual(parametros);
    for (const sonda of ['sonda-secreta-xyz', 'outra-sonda-abc', 'Slug_Ruim', 'bbbbbbbb']) expect(texto, url).not.toContain(sonda);
  }
  // O log também não leva valor recebido.
  expect(JSON.stringify(eventos)).not.toMatch(/sonda|Slug_Ruim|bbbb/);
});

test('busca: sem acento e sem maiúscula, título antes do corpo, sem regex', async () => {
  const { pede } = apiDeTeste();
  const busca = async (q: string) => ((await (await pede(`/api/v1/busca?${new URLSearchParams({ q })}`)).json()).dados as { slug: string }[]).map((n) => n.slug);
  // pt acha no título e na etiqueta; es só no título; so-no-corpo só no corpo.
  expect(await busca('ETICA')).toEqual(['etica-dos-agentes', 'etica-de-los-agentes', 'so-no-corpo']);
  expect(await busca('ética')).toEqual(await busca('etica'));
  expect((await busca('etica')).at(-1)).toBe('so-no-corpo'); // só no corpo: por último
  expect(await busca('.*')).toEqual([]);
  expect(await busca('(a+)+$')).toEqual([]);
  expect((await (await pede('/api/v1/busca?q=etica&idioma=es')).json()).dados.map((n: { slug: string }) => n.slug)).toEqual(['etica-de-los-agentes']);
  expect((await (await pede('/api/v1/busca?q=etica&limite=1')).json()).dados).toHaveLength(1);
});

test('rotas fixas: palestras da mais recente, pilares na ordem do índice, whoami', async () => {
  const { pede } = apiDeTeste();
  expect((await (await pede('/api/v1/palestras')).json()).dados.map((p: { titulo: string }) => p.titulo)).toEqual(['Recente', 'Antiga']);
  expect((await (await pede('/api/v1/pilares')).json()).dados.map((p: { chave: string }) => p.chave)).toEqual(['agentes', 'reflexoes']);
  expect((await (await pede('/api/v1/whoami')).json()).apelido).toBe('Dan');
  // Barra no fim ou segmento a mais não é rota.
  for (const c of ['/api/v1/notas/', '/api/v1/notas/pt', '/api/v1/notas/pt/raiz-funda/extra', '/api/v2/notas']) expect((await pede(c)).status, c).toBe(404);
});

test('limite de uso por IP: anuncia política e saldo, 429 com Retry-After, healthz isento', async () => {
  let agora = 0;
  const limitador = criaLimitador({ capacidade: 3, porSegundo: 1, agora: () => agora });
  let ip = '198.51.100.1';
  const { pede, eventos } = apiDeTeste({ limitador, ipDe: () => ip });
  const r1 = await pede('/api/v1/whoami');
  expect(r1.headers.get('ratelimit-policy')).toBe('"por-ip";q=3;w=3');
  expect(r1.headers.get('ratelimit')).toBe('"por-ip";r=2;t=1');
  await pede('/api/v1/whoami');
  await pede('/api/v1/whoami');
  const r4 = await pede('/api/v1/whoami');
  expect(r4.status).toBe(429);
  expect(r4.headers.get('retry-after')).toBe('1');
  expect((await pede('/healthz')).status).toBe(200);
  ip = '198.51.100.2'; // outro IP tem o próprio balde
  expect((await pede('/api/v1/whoami')).status).toBe(200);
  ip = '198.51.100.1';
  agora = 1500; // 1,5 s depois, uma ficha voltou
  expect((await pede('/api/v1/whoami')).status).toBe(200);
  expect(eventos.filter((e) => e.evento === 'limite')).toHaveLength(1);
});

test('limitador: memória limitada, sai o IP mais antigo', () => {
  const l = criaLimitador({ capacidade: 1, maxChaves: 2, agora: () => 0 });
  expect(l.consome('a').ok).toBe(true);
  expect(l.consome('b').ok).toBe(true);
  expect(l.consome('c').ok).toBe(true); // entra c, sai a
  expect(l.consome('a').ok).toBe(true); // a voltou com balde cheio
  expect(l.consome('c').ok).toBe(false);
});

test('erro inesperado vira 500 genérico, sem detalhe interno na resposta', async () => {
  const { app } = apiDeTeste({ ipDe: () => { throw new Error('/caminho/interno/segredo.ts falhou'); } });
  const erro = console.error;
  console.error = () => {};
  try {
    const r = await app.request('http://localhost/api/v1/whoami');
    expect(r.status).toBe(500);
    const texto = await r.text();
    expect(JSON.parse(texto)).toEqual({ type: 'about:blank', title: 'Internal Server Error', status: 500 });
    expect(texto).not.toContain('caminho');
  } finally {
    console.error = erro;
  }
});

test('índice adulterado não sobe: hash que não confere ou campo fora do contrato', () => {
  const bom = JSON.parse(readFileSync('dist/jardim.v1.json', 'utf8'));
  const tmp = `test-results/indice-adulterado-${process.pid}.json`;
  const tenta = (indice: unknown) => {
    mkdirSync('test-results', { recursive: true });
    writeFileSync(tmp, JSON.stringify(indice));
    return () => carregaIndice(tmp);
  };
  expect(tenta({ ...bom, notas: bom.notas.slice(1) })).toThrow(/hash/);
  expect(tenta({ ...bom, notas: [{ ...bom.notas[0], publicar: false }, ...bom.notas.slice(1)] })).toThrow();
  expect(tenta(bom)).not.toThrow();
});

test('rotas registradas no servidor são exatamente as do contrato (nada não documentado)', () => {
  const { app } = apiDeTeste();
  const registradas = [...new Set(app.routes.filter((r) => r.method === 'GET').map((r) => r.path))].sort();
  const documentadas = Object.keys(contrato.paths).map((p) => p.replace(/\{(\w+)\}/g, ':$1')).sort();
  expect(registradas).toEqual(documentadas);
  // Fora os GET, só middlewares (method ALL, path /*): nenhuma rota de escrita.
  expect(app.routes.filter((r) => r.method !== 'GET').every((r) => r.method === 'ALL' && r.path === '/*')).toBe(true);
});

test('busca no pior caso (q de 100 caracteres, 2.000 notas grandes) responde rápido', async () => {
  const muitas = Array.from({ length: 2000 }, (_, i) => nota({
    slug: `nota-${i}`, titulo: `Título ${i} ${'palavra '.repeat(10)}`, conteudo: `${'texto comprido com acentuação '.repeat(300)}${i}`,
  }));
  const app = criaApi({ indice: indiceDeTeste(muitas), contrato: TEXTO_DO_CONTRATO, limitador: criaLimitador({ capacidade: 1e9 }) });
  for (const q of ['a'.repeat(100), 'ação '.repeat(20), 'texto comprido', '(a+)+$'.repeat(16)]) {
    const inicio = performance.now();
    const r = await app.request(`http://localhost/api/v1/busca?${new URLSearchParams({ q, limite: '50' })}`);
    expect(r.status).toBe(200);
    expect(performance.now() - inicio, q.slice(0, 20)).toBeLessThan(1500);
  }
});
