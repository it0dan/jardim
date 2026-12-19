import { test, expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

/**
 * SITE-T1 (CSP estrita). O build põe a CSP em <meta> em toda página; aqui se confere que:
 * - todo script inline do dist/ tem o hash na própria CSP da página (sem 'unsafe-inline' em script-src);
 * - o navegador não registra nenhuma violação de CSP navegando, trocando tema e buscando (Pagefind/WASM).
 * Os cabeçalhos que <meta> não aceita (frame-ancestors, HSTS…) são conferidos em tests/deploy.spec.ts.
 */

function paginasHtml(pasta: string): string[] {
  return readdirSync(pasta).flatMap((n) => {
    const p = join(pasta, n);
    return statSync(p).isDirectory() ? paginasHtml(p) : (p.endsWith('.html') ? [p] : []);
  });
}

const cspDe = (html: string) => {
  const m = html.match(/<meta http-equiv="content-security-policy" content="([^"]*)"/);
  return m ? m[1].replaceAll('&#39;', "'") : null;
};

const diretiva = (csp: string, nome: string) =>
  csp.split(';').map((d) => d.trim()).find((d) => d === nome || d.startsWith(`${nome} `)) ?? null;

test.describe('CSP no build', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

  test('toda página tem CSP e todo script inline tem hash em script-src', () => {
    const paginas = paginasHtml('dist');
    expect(paginas.length).toBeGreaterThan(20);
    for (const arquivo of paginas) {
      const html = readFileSync(arquivo, 'utf8');
      const csp = cspDe(html);
      expect(csp, arquivo).not.toBeNull();
      const script = diretiva(csp!, 'script-src')!;
      expect(script, arquivo).toBeTruthy();
      expect(script, arquivo).not.toContain("'unsafe-inline'");
      expect(script, arquivo).not.toContain("'unsafe-eval'");
      expect(script, arquivo).not.toMatch(/\s(https?:|\*|data:|blob:)/);
      for (const d of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"]) {
        expect(csp, `${arquivo}: ${d}`).toContain(d);
      }
      // Estilos: hashes em style-src; 'unsafe-inline' só em style-src-attr (atributos style=).
      expect(diretiva(csp!, 'style-src'), arquivo).not.toContain("'unsafe-inline'");
      expect(diretiva(csp!, 'style-src-attr'), arquivo).toBe("style-src-attr 'unsafe-inline'");

      for (const [, atributos, corpo] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi)) {
        if (/\bsrc=/.test(atributos) || atributos.includes('application/ld+json')) continue;
        const hash = `'sha256-${createHash('sha256').update(corpo).digest('base64')}'`;
        expect(script.includes(hash), `${arquivo}: script inline sem hash (${corpo.slice(0, 40)})`).toBe(true);
      }
    }
  });
});

async function vigiaViolacoes(page: Page) {
  const violacoes: string[] = [];
  await page.exposeFunction('__violacaoCsp', (v: string) => { violacoes.push(v); });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      (window as unknown as { __violacaoCsp: (v: string) => void }).__violacaoCsp(`${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber}`);
    });
  });
  page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) violacoes.push(m.text()); });
  return violacoes;
}

test('navegar, trocar tema e buscar não violam a CSP', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'basta um tamanho');
  const violacoes = await vigiaViolacoes(page);

  await page.goto('/');
  await expect(page).toHaveURL(/\/(pt|es)\/$/);
  for (const caminho of ['/pt/', '/pt/sobre/', '/pt/textos/', '/pt/textos/man-mcp/', '/pt/palestras/', '/pt/history/', '/pt/contato/', '/pt/jardim/', '/es/', '/es/textos/man-mcp/']) {
    await page.goto(caminho);
    await expect(page.locator('main')).toBeVisible();
  }
  // Tema (script inline do <head>) e busca em texto completo (Pagefind, com WASM).
  await page.goto('/pt/');
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox').fill('theme claro');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'raiz-claro');
  await page.goto('/es/');
  await page.locator('[data-abre-paleta]:visible').first().click();
  // A paleta limpa a caixa ao terminar de abrir: repete até a busca responder.
  await expect(async () => {
    await page.getByRole('combobox').fill('enchufe');
    await expect(page.getByRole('option', { name: /MCP/ })).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 15_000 });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'raiz-claro');

  expect(violacoes).toEqual([]);
});
