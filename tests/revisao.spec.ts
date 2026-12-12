import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const principais = ['/pt/', '/es/', '/pt/sobre/', '/pt/textos/', '/es/textos/', '/pt/textos/man-mcp/', '/es/charlas/', '/pt/contato/', '/404.html'];

test('árvores sem barra de rolagem sobrando (desktop e 390px)', async ({ page }, info) => {
  test.skip(info.project.name === 'tablet');
  if (info.project.name === 'celular') await page.setViewportSize({ width: 390, height: 844 });
  for (const url of ['/pt/', '/pt/textos/', '/es/textos/raiz/agentes/']) {
    await page.goto(url);
    const sobrando = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.arvore, .lado')]
        .filter((el) => el.offsetParent !== null && el.closest('dialog:not([open])') === null)
        .filter((el) => {
          const s = getComputedStyle(el);
          const rolaY = /auto|scroll/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1;
          const rolaX = /auto|scroll/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1;
          return rolaY || rolaX;
        })
        .map((el) => `${el.className} ${el.scrollWidth}x${el.scrollHeight} > ${el.clientWidth}x${el.clientHeight}`));
    expect(sobrando, url).toEqual([]);
  }
});

test('nenhum texto visível menor que 13px', async ({ page }, info) => {
  test.skip(info.project.name === 'tablet');
  if (info.project.name === 'celular') await page.setViewportSize({ width: 390, height: 844 });
  for (const url of principais) {
    await page.goto(url);
    const miudos = await page.evaluate(() => {
      const r: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement!;
        if (!n.textContent!.trim() || el.closest('.sr-only, [aria-hidden="true"] [data-chuva], [data-chuva], dialog:not([open]), script, style')) continue;
        if (!el.checkVisibility()) continue;
        const px = parseFloat(getComputedStyle(el).fontSize);
        if (px < 12.99) r.push(`${el.tagName.toLowerCase()}.${el.className} "${n.textContent!.trim().slice(0, 20)}" ${px}px`);
      }
      return r.slice(0, 8);
    });
    expect(miudos, url).toEqual([]);
  }
});

test('og:image e twitter:image absolutos, PNG 1200×630 gerado', async ({ page }) => {
  for (const url of principais) {
    await page.goto(url);
    const og = await page.locator('meta[property="og:image"]').getAttribute('content');
    const tw = await page.locator('meta[name="twitter:image"]').getAttribute('content');
    expect(og, url).toMatch(/^https:\/\/daniloamaral\.me\/og\/.+\.png$/);
    expect(tw, url).toBe(og);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
    const png = readFileSync(`dist${new URL(og!).pathname}`);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)], url).toEqual([1200, 630]);
  }
});

test('barra inferior: jardineiro, canteiro, grep, polen, tree; destaque só no item atual', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular');
  await page.goto('/pt/textos/');
  const barra = page.getByRole('navigation', { name: 'Navegação rápida' });
  await expect(barra.locator('li')).toHaveText([/jardineiro/, /canteiro/, /grep/, /polen/, /tree/]);
  const cores = await barra.locator('a, button').evaluateAll((els) => els.map((e) => getComputedStyle(e).color));
  const atual = await barra.locator('[aria-current="page"]').evaluate((e) => getComputedStyle(e).color);
  expect(cores.filter((c) => c === atual)).toHaveLength(1);
  // ícone do grep não fica mais na cor de destaque
  const iconeGrep = await barra.locator('[data-abre-paleta] .icone').evaluate((e) => getComputedStyle(e).color);
  expect(iconeGrep).not.toBe(atual);
});

test('gaveta tem atalhos cd ~ e git log', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular');
  await page.goto('/pt/sobre/');
  await page.getByRole('button', { name: /tree/ }).click();
  const atalhos = page.getByRole('navigation', { name: 'Atalhos' });
  await expect(atalhos.getByRole('link', { name: /cd ~/ })).toHaveAttribute('href', '/pt/');
  await expect(atalhos.getByRole('link', { name: /git log/ })).toHaveAttribute('href', '/pt/palestras/');
});

test('404 separa os idiomas e marca o espanhol', async ({ page }) => {
  await page.goto('/404.html');
  await expect(page.locator('h1')).toHaveText('Essa página não brotou');
  const es = page.locator('[lang="es-419"]').filter({ hasText: 'Esta página no brotó' });
  await expect(es).toBeVisible();
  await expect(es.getByRole('link', { name: 'Volver al inicio' })).toBeVisible();
});

test('cabeçalho e rodapé usam o logo compacto v2 (sem broto, raiz de duas pontas, ≥ 56px)', async ({ page }) => {
  for (const idioma of ['pt', 'es']) {
    await page.goto(`/${idioma}/`);
    for (const onde of ['header', 'footer']) {
      const logo = page.locator(`${onde} svg.logo`);
      await expect(logo, `${onde} ${idioma}`).toHaveCount(1);
      await expect(logo.locator('.logo__letras circle')).toHaveCount(2);
      await expect(logo.locator('.logo__raizes > *')).toHaveCount(2);
      await expect(logo.locator('.logo__broto')).toHaveCount(0);
      expect((await logo.boundingBox())!.width, `${onde} ${idioma}`).toBeGreaterThanOrEqual(56);
    }
    // view-transition-name único na página: só o logo do cabeçalho tem
    expect(await page.locator('svg.logo').evaluateAll((els) => els.filter((e) => getComputedStyle(e).viewTransitionName === 'logo').length)).toBe(1);
  }
});
