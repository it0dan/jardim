import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Frontmatter simples (chave: valor) das notas em src/content/textos. */
function notas() {
  const base = 'src/content/textos';
  return readdirSync(base).flatMap((idioma) =>
    readdirSync(join(base, idioma)).filter((f) => f.endsWith('.md')).map((f) => {
      const fm = readFileSync(join(base, idioma, f), 'utf8').split('---')[1];
      const campo = (k: string) => fm.match(new RegExp(`^${k}:\\s*(.+)$`, 'm'))?.[1].trim();
      return { idioma, slug: f.replace(/\.md$/, ''), titulo: campo('titulo')!, publicar: campo('publicar') === 'true' };
    }));
}

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? arquivos(p) : [p];
  });
}

test('nenhuma nota não publicada vaza para dist/ (páginas, índice, busca)', async ({}, info) => {
  test.skip(info.project.name !== 'desktop', 'só uma vez');
  const privadas = notas().filter((n) => !n.publicar);
  const saida = arquivos('dist').filter((f) => /\.(html|json|xml|txt|js)$/.test(f));
  for (const n of privadas) {
    const vazou = saida.filter((f) => {
      const c = readFileSync(f, 'utf8');
      return c.includes(n.titulo) || c.includes(`/${n.slug}/`);
    });
    expect(vazou, `${n.idioma}/${n.slug}`).toEqual([]);
  }
});

test('home: "Regados por último" em ordem de regado, e toda nota mostra estágio e datas', async ({ page }) => {
  for (const idioma of ['pt', 'es']) {
    await page.goto(`/${idioma}/`);
    const secao = page.locator('section[aria-labelledby="recentes-titulo"]');
    await expect(secao.getByRole('heading', { level: 2 })).toHaveText('Regados por último');
    const regados = await secao.locator('.meta-nota time').evaluateAll((els) =>
      els.filter((_, i) => i % 2 === 1).map((e) => e.getAttribute('datetime')!));
    expect(regados.length).toBeGreaterThan(0);
    expect([...regados].sort().reverse()).toEqual(regados);
    await expect(secao.locator('.estagio').first()).toBeVisible();
  }
});

test('Textos (geral, galho e pilar) em ordem de regado', async ({ page }) => {
  for (const url of ['/pt/textos/', '/es/textos/', '/pt/textos/raiz/', '/es/textos/raiz/agentes/']) {
    await page.goto(url);
    const regados = await page.locator('.cartao .meta-nota time').evaluateAll((els) =>
      els.filter((_, i) => i % 2 === 1).map((e) => e.getAttribute('datetime')!));
    expect(regados.length, url).toBeGreaterThan(0);
    expect([...regados].sort().reverse(), url).toEqual(regados);
  }
});

test('primeira tela da home diz a profissão (saída do whoami)', async ({ page }, info) => {
  if (info.project.name === 'celular') await page.setViewportSize({ width: 390, height: 844 });
  for (const [idioma, texto] of [['pt', 'arquiteto de soluções · APIs · integrações · agentes de IA'], ['es', 'arquitecto de soluciones · APIs · integraciones · agentes de IA']]) {
    await page.goto(`/${idioma}/`);
    const saida = page.locator('.whoami');
    await expect(saida).toHaveText(texto);
    await expect(saida).toBeInViewport();
  }
});
