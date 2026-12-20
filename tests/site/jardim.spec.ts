import { test, expect } from '@playwright/test';

// O teste de vazamento (publicar: false) está em tests/entrega/vazamento.spec.ts, com notas de teste.

test('home: "Regados por último" em ordem de regado, e toda nota mostra estágio e datas', async ({ page }) => {
  for (const idioma of ['pt', 'es']) {
    await page.goto(`/${idioma}/`);
    const secao = page.locator('section[aria-labelledby="recentes-titulo"]');
    await expect(secao.getByRole('heading', { level: 2 })).toHaveText('Regados por último');
    const regados = await secao.locator('.meta-nota').evaluateAll((els) =>
      els.map((e) => [...e.querySelectorAll('time')].at(-1)!.getAttribute('datetime')!)); // sem rega, a última data é a do plantio
    expect(regados.length).toBeGreaterThan(0);
    expect([...regados].sort().reverse()).toEqual(regados);
    await expect(secao.locator('.estagio').first()).toBeVisible();
  }
});

test('data repetida não aparece: "regado" só depois da primeira rega', async ({ page }) => {
  for (const url of ['/pt/', '/es/', '/pt/textos/', '/es/textos/']) {
    await page.goto(url);
    for (const datas of await page.locator('.meta-nota').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('time')].map((d) => d.getAttribute('datetime'))))) {
      expect(new Set(datas).size, url).toBe(datas.length);
    }
  }
});

test('home: a árvore de três partes só aparece quando cada parte tem nota', async ({ page, request }) => {
  const { textos: notas } = await (await request.get('/jardim.v1.json')).json();
  for (const idioma of ['pt', 'es']) {
    const galhosComNota = new Set(notas.filter((n: { idioma: string }) => n.idioma === idioma).map((n: { galho: string }) => n.galho));
    await page.goto(`/${idioma}/`);
    await expect(page.locator('.galho-cartao')).toHaveCount(galhosComNota.size === 3 ? 3 : 0);
  }
});

test('git log: atualizações do mais novo para o mais antigo, cada uma com link para a nota', async ({ page, request }) => {
  for (const url of ['/pt/history/', '/es/history/']) {
    await page.goto(url);
    const datas = await page.locator('.history time').evaluateAll((els) => els.map((e) => e.getAttribute('datetime')!));
    expect(datas.length, url).toBeGreaterThan(0);
    expect([...datas].sort().reverse(), url).toEqual(datas);
    const links = await page.locator('.history a').evaluateAll((els) => els.map((e) => e.getAttribute('href')!));
    expect(links).toHaveLength(datas.length);
    for (const href of new Set(links)) expect((await request.get(href)).status(), href).toBe(200);
  }
});

test('Textos (geral, galho e pilar) em ordem de regado', async ({ page }) => {
  for (const url of ['/pt/textos/', '/es/textos/', '/pt/textos/raiz/', '/es/textos/raiz/agentes/']) {
    await page.goto(url);
    const regados = await page.locator('.cartao .meta-nota').evaluateAll((els) =>
      els.map((e) => [...e.querySelectorAll('time')].at(-1)!.getAttribute('datetime')!));
    expect(regados.length, url).toBeGreaterThan(0);
    expect([...regados].sort().reverse(), url).toEqual(regados);
  }
});

test('primeira tela da home diz a profissão (saída do whoami)', async ({ page }, info) => {
  if (info.project.name === 'celular') await page.setViewportSize({ width: 390, height: 844 });
  for (const [idioma, texto] of [['pt', 'Arquitetura de Soluções · Arquitetura Agêntica'], ['es', 'Arquitectura de Soluciones · Arquitectura Agéntica']]) {
    await page.goto(`/${idioma}/`);
    const saida = page.locator('.whoami');
    await expect(saida).toHaveText(texto);
    await expect(saida).toBeInViewport();
  }
});
