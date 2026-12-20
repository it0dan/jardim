import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { criaLimitador } from '../../servidor/limites';
import { apiDeTeste as base, confere, notasDeTeste } from './apoio';

/** Milhares de requisições por teste: sem teto de uso aqui (o limite tem teste próprio). */
const apiDeTeste = () => base({ limitador: criaLimitador({ capacidade: 1e9 }) });

/**
 * Propriedades da API com entradas geradas (fast-check): nenhuma entrada derruba o servidor,
 * erro nunca ecoa o que veio de fora, e a paginação percorre a lista inteira sem repetir.
 */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

const NOMES = ['idioma', 'pilar', 'galho', 'estagio', 'etiqueta', 'cursor', 'limite', 'q', 'slug'];
const VALORES = ['pt', 'es', 'agentes', 'raiz', 'muda', 'etica', '1', '50', '0', '', 'Ética', '%00', '../..', '<script>'];
const ROTAS = ['/api/v1/textos', '/api/v1/busca', '/api/v1/pilares', '/api/v1/whoami', '/api/v1/textos/pt/raiz-funda'];

/** Texto qualquer, inclusive Unicode fora do BMP, controles e substitutos soltos. */
const texto = fc.string({ unit: 'binary', maxLength: 40 });
const nome = fc.oneof(fc.constantFrom(...NOMES), texto);
const valor = fc.oneof(fc.constantFrom(...VALORES), texto);

test('qualquer query string: nunca 500; 400 sempre em problem+json válido, sem ecoar valores', async () => {
  const { pede } = apiDeTeste();
  await fc.assert(fc.asyncProperty(fc.constantFrom(...ROTAS), fc.array(fc.tuple(nome, valor), { maxLength: 6 }), async (rota, pares) => {
    const q = new URLSearchParams(pares).toString();
    const r = await pede(`${rota}${q ? `?${q}` : ''}`);
    expect([200, 400, 404, 414]).toContain(r.status);
    const caminho = rota.startsWith('/api/v1/textos/') ? '/api/v1/textos/{idioma}/{slug}' : rota;
    const corpo = await confere(caminho, r);
    if (r.status === 400) {
      // Valor estranho (8+ caracteres, fora dos nomes conhecidos) nunca volta na resposta.
      for (const [n, v] of pares) {
        for (const s of [n, v]) if ([...s].length >= 8 && !NOMES.includes(s)) expect(corpo).not.toContain(JSON.stringify(s).slice(1, -1));
      }
    }
  }), { numRuns: 400 });
});

test('qualquer caminho sob /api/v1: nunca 500, e só 200, 400, 404 ou 414', async () => {
  const { pede } = apiDeTeste();
  const segmento = fc.oneof(fc.constantFrom('textos', 'pt', 'es', 'raiz-funda', '..', '.', '%2e%2e', '%2F', 'busca'), texto.map(encodeURIComponent));
  await fc.assert(fc.asyncProperty(fc.array(segmento, { minLength: 1, maxLength: 5 }), async (partes) => {
    const r = await pede(`/api/v1/${partes.join('/')}`);
    expect([200, 400, 404, 414]).toContain(r.status);
    expect(r.headers.get('content-type') ?? '').not.toContain('text/html');
  }), { numRuns: 400 });
});

test('qualquer If-None-Match: 200 ou 304, nunca erro', async () => {
  const { pede } = apiDeTeste();
  await fc.assert(fc.asyncProperty(fc.string({ unit: 'grapheme-ascii', maxLength: 300 }), async (cabecalho) => {
    let init: RequestInit;
    try { new Headers({ 'If-None-Match': cabecalho }); init = { headers: { 'If-None-Match': cabecalho } }; } catch { return; } // cabeçalho que o fetch não aceita
    const r = await pede('/api/v1/whoami', init);
    expect([200, 304]).toContain(r.status);
  }), { numRuns: 300 });
});

test('paginação: com qualquer limite e filtro, as páginas juntas são a lista inteira, em ordem, sem repetir', async () => {
  const { pede } = apiDeTeste();
  const filtro = fc.record({
    idioma: fc.constantFrom('pt', 'es'), pilar: fc.constantFrom('agentes', 'reflexoes', 'carreira', 'filosofia', 'arquitetura'),
    galho: fc.constantFrom('raiz', 'tronco', 'broto'), estagio: fc.constantFrom('semente', 'muda', 'perene'),
  }, { requiredKeys: [] });
  await fc.assert(fc.asyncProperty(fc.integer({ min: 1, max: 7 }), filtro, async (limite, f) => {
    const filtros = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined)) as Record<string, string>;
    const inteira = (await (await pede(`/api/v1/textos?${new URLSearchParams({ ...filtros, limite: '50' })}`)).json()).dados
      .map((n: { idioma: string; slug: string }) => `${n.idioma}/${n.slug}`);
    const esperadas = notasDeTeste.filter((n) => Object.entries(filtros).every(([k, v]) => n[k as keyof typeof n] === v)).length;
    expect(inteira).toHaveLength(esperadas);

    const juntas: string[] = [];
    let url: string | null = `/api/v1/textos?${new URLSearchParams({ ...filtros, limite: String(limite) })}`;
    while (url) {
      const corpo = await (await pede(url)).json();
      expect(corpo.dados.length).toBeLessThanOrEqual(limite);
      juntas.push(...corpo.dados.map((n: { idioma: string; slug: string }) => `${n.idioma}/${n.slug}`));
      url = corpo.paginacao.proximo?.replace('https://daniloamaral.me', '') ?? null;
    }
    expect(juntas).toEqual(inteira);
  }), { numRuns: 200 });
});

test('busca: qualquer q válido responde 200 com no máximo `limite` notas, e só notas do índice', async () => {
  const { pede } = apiDeTeste();
  const slugs = new Set(notasDeTeste.map((n) => `${n.idioma}/${n.slug}`));
  await fc.assert(fc.asyncProperty(fc.string({ minLength: 2, maxLength: 100 }).filter((s) => [...s.trim()].length >= 2), fc.integer({ min: 1, max: 50 }), async (q, limite) => {
    const r = await pede(`/api/v1/busca?${new URLSearchParams({ q, limite: String(limite) })}`);
    expect(r.status).toBe(200);
    const { dados } = await r.json();
    expect(dados.length).toBeLessThanOrEqual(limite);
    for (const n of dados) expect(slugs.has(`${n.idioma}/${n.slug}`)).toBe(true);
  }), { numRuns: 300 });
});
