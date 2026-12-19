import { test, expect, type Page } from '@playwright/test';

/** Rola em passos (como um dedo), dando tempo para o requestAnimationFrame. */
async function rola(page: Page, dy: number) {
  const passo = Math.sign(dy) * 60;
  for (let feito = 0; Math.abs(feito) < Math.abs(dy); feito += passo) {
    await page.mouse.wheel(0, passo);
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(400); // fim da transição
}

const foraDaTela = (page: Page) => page.evaluate(() => {
  const n = document.querySelector('.navbar')!.getBoundingClientRect();
  const b = document.querySelector('.barra')!.getBoundingClientRect();
  return { navbar: n.bottom <= 1, barra: b.top >= innerHeight - 1 };
});

test.describe('celular', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'celular', 'só celular'));

  test('barras somem ao rolar para baixo e voltam ao subir', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/pt/textos/man-mcp/');
    await rola(page, 600);
    expect(await foraDaTela(page)).toEqual({ navbar: true, barra: true });
    await rola(page, -120);
    expect(await foraDaTela(page)).toEqual({ navbar: false, barra: false });
  });

  test('barras voltam no fim da página', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/pt/textos/man-mcp/');
    await rola(page, 600);
    await rola(page, 6000);
    expect(await foraDaTela(page)).toEqual({ navbar: false, barra: false });
  });

  test('barras voltam ao abrir a paleta (ou a gaveta) e ficam enquanto estiver aberta', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/pt/textos/man-mcp/');
    await rola(page, 600);
    await expect(page.locator('html')).toHaveAttribute('data-barras', 'ocultas');
    await page.keyboard.press('Control+k');
    await expect(page.locator('#paleta')).toBeVisible();
    await expect(page.locator('html')).not.toHaveAttribute('data-barras', 'ocultas');
    await page.mouse.wheel(0, 300); await page.waitForTimeout(300);
    await expect(page.locator('html')).not.toHaveAttribute('data-barras', 'ocultas');
  });

  test('celular deitado: rolando, a área de leitura fica livre', async ({ page }) => {
    await page.setViewportSize({ width: 740, height: 360 });
    await page.goto('/pt/textos/man-mcp/');
    await rola(page, 500);
    expect(await foraDaTela(page)).toEqual({ navbar: true, barra: true });
  });
});

for (const [largura, altura] of [[360, 740], [390, 844]]) {
  test(`home a ${largura}×${altura}: "Ler os textos" inteiro na primeira tela, acima da barra`, async ({ page }, info) => {
    test.skip(info.project.name !== 'celular');
    await page.setViewportSize({ width: largura, height: altura });
    for (const idioma of ['pt', 'es']) {
      await page.goto(`/${idioma}/`);
      const cta = await page.locator('.heroi__acoes a').first().boundingBox();
      const barra = await page.locator('.barra').boundingBox();
      expect(cta!.y + cta!.height, idioma).toBeLessThanOrEqual(barra!.y);
      await expect(page.locator('.motd')).toHaveJSProperty('offsetHeight', await page.locator('.motd p').first().evaluate((e) => Math.round(parseFloat(getComputedStyle(e).lineHeight))));
    }
  });
}

test('celular: título antes do índice (nota) e do filtro (Textos)', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular');
  await page.setViewportSize({ width: 390, height: 844 });
  for (const url of ['/pt/textos/man-mcp/', '/es/textos/', '/pt/textos/raiz/agentes/']) {
    await page.goto(url);
    const h1 = await page.locator('h1').boundingBox();
    const lado = await page.locator('[data-sidebar]').boundingBox();
    expect(h1!.y + h1!.height, url).toBeLessThanOrEqual(lado!.y);
  }
});

test('desktop: sidebar à esquerda, título e texto à direita', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/pt/textos/man-mcp/');
  const h1 = await page.locator('h1').boundingBox();
  const lado = await page.locator('[data-sidebar]').boundingBox();
  expect(lado!.x + lado!.width).toBeLessThan(h1!.x);
  expect(Math.abs(lado!.y - h1!.y)).toBeLessThan(80);
});

test('celular: links e botões fora do texto corrido com alvo de toque ≥ 44px', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular');
  await page.setViewportSize({ width: 360, height: 740 });
  for (const url of ['/pt/', '/es/textos/', '/pt/textos/man-mcp/', '/es/textos/man-mcp/', '/pt/sobre/', '/es/charlas/', '/pt/history/', '/pt/contato/', '/pt/jardim/', '/404.html']) {
    await page.goto(url);
    const pequenos = await page.evaluate(() =>
      [...document.querySelectorAll('a, button, summary')]
        .filter((e) => e.checkVisibility() && !e.closest('dialog:not([open]), .prosa p, .prosa li, .cartao__titulo'))
        .map((e) => ({ e, r: e.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && r.height < 43.5 && r.width < 43.5 || r.height > 0 && r.height < 43.5 && r.width >= 43.5 && r.height < 30)
        .map(({ e, r }) => `"${(e.textContent || '').trim().slice(0, 24)}" ${Math.round(r.width)}x${Math.round(r.height)}`));
    expect(pequenos, url).toEqual([]);
  }
});

test('nota: "cd .. # Voltar" tem espaço entre o comando e o comentário', async ({ page }) => {
  await page.goto('/pt/textos/man-mcp/');
  const link = page.locator('.voltar a');
  const comentario = await link.locator('.mudo').boundingBox();
  // Fim do texto "cd .." (primeiro nó de texto do link)
  const fimCd = await link.evaluate((a) => { const r = document.createRange(); r.selectNodeContents(a.firstChild!); return r.getBoundingClientRect().right; });
  expect(comentario!.x - fimCd).toBeGreaterThan(4);
});

test('desktop: a navbar nunca some', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/pt/textos/man-mcp/');
  await rola(page, 600);
  const n = await page.locator('.navbar').boundingBox();
  expect(n!.y).toBeGreaterThanOrEqual(0);
});
