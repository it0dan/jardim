import { test, expect } from '@playwright/test';
import { webcrypto } from 'node:crypto';
import { Jwt } from 'hono/utils/jwt';
import { criaLimitador } from '../../servidor/limites';
import { configuracaoOps, criaOps, type OpcoesOps } from '../../servidor/ops';
import { criaServidor } from '../../servidor/servidor';
import type { Evento } from '../../servidor/api';
import { indiceDeTeste, TEXTO_DO_CONTRATO } from './apoio';

/**
 * OPS-S1, OPS-I1, OPS-E1 (ADR 0004): /ops/* só com JWT do Cloudflare Access válido.
 * Chaves RSA geradas aqui; o JWKS "remoto" é um fetch falso que registra cada chamada.
 */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

const EQUIPE = 'jardim-teste';
const EMISSOR = `https://${EQUIPE}.cloudflareaccess.com`;
const JWKS = `${EMISSOR}/cdn-cgi/access/certs`;
const AUD = 'a'.repeat(64);

async function parDeChaves(kid: string) {
  const par = await webcrypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true, ['sign', 'verify'],
  );
  const publica = { ...(await webcrypto.subtle.exportKey('jwk', par.publicKey)), kid, alg: 'RS256', use: 'sig' };
  const privada = { ...(await webcrypto.subtle.exportKey('jwk', par.privateKey)), kid, alg: 'RS256' };
  return { publica, privada };
}

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');

async function cenario(sobre: Partial<OpcoesOps> = {}) {
  const chave = await parDeChaves('kid-1');
  const outra = await parDeChaves('kid-1'); // mesmo kid, outra chave: assinatura forjada
  const buscas: { url: string; init?: RequestInit }[] = [];
  let jwks: unknown = { keys: [chave.publica] };
  let falhaJwks = false;
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    buscas.push({ url: String(url), init });
    if (falhaJwks) throw new Error('fora do ar');
    return new Response(JSON.stringify(jwks), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  let relogio = Date.now();
  const eventos: Evento[] = [];
  const app = criaOps({
    indice: indiceDeTeste(), equipe: EQUIPE, aud: AUD, versao: 'abc123', fetchImpl,
    agora: () => relogio, registra: (e) => eventos.push(e), ...sobre,
  });
  const agoraS = () => Math.floor(Date.now() / 1000);
  const base = () => ({ iss: EMISSOR, aud: [AUD], sub: 'dono', iat: agoraS() - 5, exp: agoraS() + 600 });
  const assina = (payload: Record<string, unknown>, privada = chave.privada) => Jwt.sign(payload as any, privada as any, 'RS256');
  const pede = (token?: string, caminho = '/ops/saude', init: RequestInit = {}) =>
    app.request(`http://localhost${caminho}`, { ...init, headers: token === undefined ? {} : { 'Cf-Access-Jwt-Assertion': token } });
  return {
    app, buscas, eventos, chave, outra, base, assina, pede,
    trocaJwks: (v: unknown) => { jwks = v; },
    derrubaJwks: () => { falhaJwks = true; },
    avanca: (ms: number) => { relogio += ms; },
  };
}

test('configuração: só nome de time e AUD bem formados ligam as rotas; o resto responde 404 sem buscar nada', async () => {
  expect(configuracaoOps(EQUIPE, AUD)).toEqual({ emissor: EMISSOR, jwks: JWKS, aud: AUD });
  for (const [equipe, aud] of [
    [undefined, AUD], [EQUIPE, undefined], ['', AUD], [EQUIPE, 'curta'],
    ['evil.com/x', AUD], ['a@b', AUD], ['x.y', AUD], ['-x', AUD], ['X', AUD], ['a'.repeat(64), AUD], [EQUIPE, 'G'.repeat(64)],
  ] as const) {
    expect(configuracaoOps(equipe, aud), `${equipe} ${aud}`).toBeNull();
    const { pede, buscas, assina, base } = await cenario({ equipe, aud });
    const r = await pede(await assina(base()));
    expect(r.status).toBe(404);
    expect(buscas).toHaveLength(0);
  }
});

test('JWT válido: 200 com saúde detalhada, sem cache; JWKS buscado só no endereço fixo, sem redirecionamento', async () => {
  const { pede, assina, base, buscas } = await cenario();
  const r = await pede(await assina(base()));
  expect(r.status).toBe(200);
  expect(r.headers.get('cache-control')).toBe('no-store');
  const corpo = await r.json();
  expect(corpo.versao).toBe('abc123');
  expect(corpo.indice.hash).toMatch(/^sha256-/);
  expect(corpo.indice.textos.pt).toBeGreaterThan(0);
  expect(typeof corpo.processo.memoriaMiB.rss).toBe('number');
  expect(buscas.map((b) => b.url)).toEqual([JWKS]);
  expect(buscas[0].init?.redirect).toBe('error');
  expect(buscas[0].init?.signal).toBeInstanceOf(AbortSignal);
});

test('qualquer JWT inválido: 401 idêntico e genérico, evento no log sem token', async () => {
  const c = await cenario();
  const valido = await c.assina(c.base());
  const [cab, carga] = valido.split('.');
  const agoraS = Math.floor(Date.now() / 1000);
  const hs256 = await Jwt.sign(c.base() as any, JSON.stringify(c.chave.publica), 'HS256');
  const casos: Record<string, string | undefined> = {
    'sem cabeçalho': undefined,
    'vazio': '',
    'lixo': 'nao-e-jwt',
    'alg none': `${b64({ alg: 'none', typ: 'JWT', kid: 'kid-1' })}.${carga}.`,
    'alg HS256 com a chave pública como segredo': hs256,
    'sem kid': `${b64({ alg: 'RS256', typ: 'JWT' })}.${carga}.${valido.split('.')[2]}`,
    'kid desconhecido': await c.assina(c.base(), { ...c.chave.privada, kid: 'kid-x' }),
    'assinado por outra chave com o mesmo kid': await c.assina(c.base(), c.outra.privada),
    'carga trocada (assinatura não confere)': `${cab}.${b64({ ...c.base(), sub: 'outro' })}.${valido.split('.')[2]}`,
    'aud errado': await c.assina({ ...c.base(), aud: ['b'.repeat(64)] }),
    'sem aud': await c.assina({ ...c.base(), aud: undefined }),
    'iss de outro time': await c.assina({ ...c.base(), iss: 'https://outro.cloudflareaccess.com' }),
    'sem iss': await c.assina({ ...c.base(), iss: undefined }),
    'expirado': await c.assina({ ...c.base(), exp: agoraS - 1 }),
    'sem exp': await c.assina({ ...c.base(), exp: undefined }),
    'nbf no futuro': await c.assina({ ...c.base(), nbf: agoraS + 300 }),
    'grande demais': `${cab}.${'a'.repeat(9000)}.x`,
  };
  const esperado = JSON.stringify({ type: 'about:blank', title: 'Unauthorized', status: 401 });
  for (const [nome, token] of Object.entries(casos)) {
    const r = await c.pede(token);
    expect(r.status, nome).toBe(401);
    expect(await r.text(), nome).toBe(esperado);
    expect(r.headers.get('www-authenticate'), nome).toBeNull();
    expect(r.headers.get('cache-control'), nome).toBe('no-store');
  }
  expect(c.eventos).toHaveLength(Object.keys(casos).length);
  for (const e of c.eventos) {
    expect(e).toMatchObject({ evento: 'ops-negado', rota: '/ops/*', status: 401 });
    expect(Object.keys(e).sort()).toEqual(['evento', 'motivo', 'rota', 'status']);
  }
  const log = JSON.stringify(c.eventos);
  expect(log).not.toContain(carga);
  expect(log).not.toContain('nao-e-jwt');
  // Depois de tudo isso, o válido continua passando.
  expect((await c.pede(valido)).status).toBe(200);
});

test('JWKS: cache, kid novo busca no máximo a cada 30 s, rotação de chave e falha fechada', async () => {
  const c = await cenario();
  const valido = await c.assina(c.base());
  for (let i = 0; i < 5; i += 1) expect((await c.pede(valido)).status).toBe(200);
  expect(c.buscas).toHaveLength(1);

  // kid desconhecido dentro de 30 s: não busca de novo (ninguém força tráfego ao JWKS).
  const nova = await parDeChaves('kid-2');
  const comNova = await c.assina(c.base(), nova.privada);
  expect((await c.pede(comNova)).status).toBe(401);
  expect(c.buscas).toHaveLength(1);

  // Rotação: depois de 30 s, o kid novo provoca uma busca e passa.
  c.trocaJwks({ keys: [c.chave.publica, nova.publica] });
  c.avanca(31_000);
  expect((await c.pede(comNova)).status).toBe(200);
  expect(c.buscas).toHaveLength(2);

  // Chaves que não são RSA de assinatura são ignoradas.
  c.trocaJwks({ keys: [{ ...nova.publica, use: 'enc' }, { kty: 'oct', kid: 'kid-2', k: 'x' }] });
  c.avanca(11 * 60_000);
  expect((await c.pede(comNova)).status).toBe(401);

  // JWKS fora do ar depois do cache vencer: fecha.
  c.derrubaJwks();
  c.avanca(11 * 60_000);
  expect((await c.pede(valido)).status).toBe(401);
  expect(c.eventos.at(-1)?.motivo).toBe('jwks-indisponivel');

  // JWKS malformado também fecha.
  const d = await cenario();
  d.trocaJwks({ chaves: [] });
  expect((await d.pede(await d.assina(d.base()))).status).toBe(401);
});

test('só GET /ops/saude existe; outros caminhos e métodos com JWT válido dão 404', async () => {
  const c = await cenario();
  const valido = await c.assina(c.base());
  expect((await c.pede(valido, '/ops/metricas')).status).toBe(404);
  expect((await c.pede(valido, '/ops/saude', { method: 'POST' })).status).toBe(404);
  expect((await c.pede(valido, '/ops/saude', { method: 'DELETE' })).status).toBe(404);
  // Sem token, até caminho inexistente pede autenticação (não revela o que existe).
  expect((await c.pede(undefined, '/ops/metricas')).status).toBe(401);
});

test('no servidor completo: /ops/* passa pelo Access, desligado por padrão e com o mesmo limite por IP', async () => {
  const indice = indiceDeTeste();
  const desligado = criaServidor({ indice, contrato: TEXTO_DO_CONTRATO });
  expect((await desligado.request('http://localhost/ops/saude')).status).toBe(404);

  const c = await cenario();
  const limitador = criaLimitador({ capacidade: 3 });
  const app = criaServidor({
    indice, contrato: TEXTO_DO_CONTRATO, limitador,
    ops: { equipe: EQUIPE, aud: AUD, fetchImpl: (async () => new Response(JSON.stringify({ keys: [c.chave.publica] }))) as typeof fetch },
  });
  const valido = await c.assina(c.base());
  const pede = (t?: string) => app.request('http://localhost/ops/saude', { headers: t ? { 'Cf-Access-Jwt-Assertion': t } : {} });
  expect((await pede()).status).toBe(401);
  expect((await pede(valido)).status).toBe(200);
  expect((await pede(valido)).status).toBe(200);
  expect((await pede(valido)).status).toBe(429);
  // O saldo é o mesmo da API.
  expect((await app.request('http://localhost/api/v1/whoami')).status).toBe(429);
  // /healthz continua público e só diz ok.
  const saude = await app.request('http://localhost/healthz');
  expect(saude.status).toBe(200);
});
