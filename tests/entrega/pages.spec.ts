import { test, expect } from '@playwright/test';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { confereNoAr } from '../../scripts/no-ar.mjs';

/**
 * O site no Cloudflare Pages (ADR 0030): os cabeçalhos dizem o mesmo que o Caddy diria (SITE-T2, SITE-I1),
 * e a conferência do que está no ar pega a página alterada no caminho (SITE-T3).
 */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

/** Lê o formato do Pages: endereço sem recuo, cabeçalhos com recuo. Regra repetida soma, como lá. */
function regras(texto: string) {
  const r: [string, [string, string][]][] = [];
  for (const linha of texto.split('\n')) {
    if (!linha.trim() || linha.startsWith('#')) continue;
    if (/^\S/.test(linha)) r.push([linha.trim(), []]);
    else { const [, nome, valor] = linha.match(/^\s+([\w-]+): (.+)$/)!; r.at(-1)![1].push([nome, valor]); }
  }
  return r;
}
const _headers = () => regras(readFileSync('dist/_headers', 'utf8'));

test('_headers: os mesmos cabeçalhos de segurança do Caddy, e a produção fora do noindex', () => {
  const caddy = readFileSync('deploy/Caddyfile', 'utf8');
  const [alvo, gerais] = _headers()[0];
  expect(alvo).toBe('/*');
  expect(gerais.map(([n]) => n).sort()).toEqual(['Content-Security-Policy', 'Cross-Origin-Opener-Policy', 'Cross-Origin-Resource-Policy',
    'Permissions-Policy', 'Referrer-Policy', 'Strict-Transport-Security', 'X-Content-Type-Options', 'X-Frame-Options']);
  for (const [nome, valor] of gerais) expect(caddy, nome).toContain(`${nome} "${valor}"`);

  const comNoindex = _headers().filter(([, c]) => c.some(([n]) => n === 'X-Robots-Tag')).map(([a]) => a);
  expect(comNoindex).toEqual(['https://:projeto.pages.dev/*']);
});

test('_headers: dentro dos limites do Pages, sem cabeçalho somado duas vezes, e todo caminho fixo existe', () => {
  const todas = _headers();
  expect(todas.length).toBeLessThanOrEqual(100);
  for (const linha of readFileSync('dist/_headers', 'utf8').split('\n')) expect(linha.length).toBeLessThan(2000);
  const gerais = new Set(todas[0][1].map(([n]) => n));
  for (const [alvo, cabecalhos] of todas.slice(1)) {
    expect(cabecalhos.filter(([n]) => gerais.has(n)), alvo).toEqual([]);
    if (alvo.startsWith('/') && !alvo.startsWith('/*')) expect(existsSync(join('dist', alvo.replace(/\*$/, ''))), alvo).toBe(true);
  }
});

const BONS = { ...Object.fromEntries(_headersDoArquivo()), 'content-type': 'text/html; charset=utf-8' };
function _headersDoArquivo() { return regras(readFileSync('site/public/_headers', 'utf8'))[0][1]; }

/** Um "site no ar" feito da própria pasta do build, com a chance de estragar a resposta. */
const noAr = (dist: string, estraga: (caminho: string, corpo: string, h: Record<string, string>) => { corpo?: string; status?: number } | void = () => {}) =>
  (async (url: URL) => {
    const f = join(dist, url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
    if (!existsSync(f)) return new Response('', { status: 404 });
    const h: Record<string, string> = { ...BONS };
    const corpo = readFileSync(f, 'utf8');
    const r = estraga(url.pathname, corpo, h);
    return new Response(r?.corpo ?? corpo, { status: r?.status ?? 200, headers: h });
  }) as unknown as typeof fetch;

test('conferência do que está no ar: igual ao build passa; script da borda, e-mail trocado, cookie, noindex e cabeçalho perdido, não', async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'no-ar-'));
  try {
    cpSync('dist/pt/privacidade', join(pasta, 'pt/privacidade'), { recursive: true });
    cpSync('dist/pt/contato', join(pasta, 'pt/contato'), { recursive: true });
    const confere = (estraga?: Parameters<typeof noAr>[1]) => confereNoAr('https://exemplo.test', pasta, { pede: noAr(pasta, estraga) });

    expect(await confere()).toEqual([]);
    const casos: [string, Parameters<typeof noAr>[1], RegExp][] = [
      ['medição', (_, c) => ({ corpo: c.replace('</body>', '<script src="https://static.cloudflareinsights.com/beacon.min.js"></script></body>') }), /Web Analytics/],
      ['e-mail', (c, corpo) => (c.includes('contato') ? { corpo: corpo.replace('mailto:', '/cdn-cgi/l/email-protection#') } : undefined), /contato.*Email Address Obfuscation/],
      ['versão antiga', (_, c) => ({ corpo: `${c} ` }), /versão antiga/],
      ['cookie', (_, __, h) => { h['set-cookie'] = '__cf_bm=1'; }, /cookie/],
      ['noindex', (_, __, h) => { h['x-robots-tag'] = 'noindex'; }, /noindex/],
      ['sem HSTS', (_, __, h) => { delete h['Strict-Transport-Security']; }, /strict-transport-security/],
      ['fora do ar', () => ({ status: 503 }), /503/],
    ];
    for (const [nome, estraga, esperado] of casos) expect((await confere(estraga)).join('\n'), nome).toMatch(esperado);
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});
