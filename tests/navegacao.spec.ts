import { test, expect } from '@playwright/test';

test('barra inferior só no celular, menu do topo a partir do tablet', async ({ page }, info) => {
  await page.goto('/pt/');
  const barra = page.getByRole('navigation', { name: 'Navegação rápida' });
  const topo = page.locator('.navbar').getByRole('navigation', { name: 'Navegação principal' });
  if (info.project.name === 'celular') {
    await expect(barra).toBeVisible();
    await expect(topo).toBeHidden();
  } else {
    await expect(barra).toBeHidden();
    await expect(topo).toBeVisible();
  }
});

test('gaveta abre pelo menu e fecha com Esc', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'gaveta é do celular');
  await page.goto('/pt/');
  await page.getByRole('button', { name: 'Menu' }).click();
  const gaveta = page.getByRole('dialog', { name: 'Mapa do site' });
  await expect(gaveta).toBeVisible();
  await expect(gaveta.getByRole('link', { name: 'agentes' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(gaveta).toBeHidden();
});

test('sidebar: aberta no desktop, recolhível no celular', async ({ page }, info) => {
  await page.goto('/pt/textos/man-mcp/');
  const detalhes = page.locator('[data-sidebar]');
  if (info.project.name === 'desktop') {
    await expect(detalhes).toHaveAttribute('open', '');
    await expect(page.locator('[data-toc]')).toBeVisible();
  } else {
    await expect(detalhes).not.toHaveAttribute('open', '');
    await page.locator('[data-sidebar] > summary').click();
    await expect(page.locator('[data-toc]')).toBeVisible();
  }
});

test('seletor de idioma leva à tradução do texto', async ({ page }) => {
  await page.goto('/pt/textos/man-mcp/');
  await page.locator('.navbar').getByRole('link', { name: 'es', exact: true }).click();
  await expect(page).toHaveURL(/\/es\/textos\/man-mcp\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-419');
});

test('tema escolhido persiste entre páginas', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/pt/');
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'raiz-escuro');
  const botao = page.locator('.navbar [data-tema-botao]');
  await botao.click(); // auto → escuro
  await botao.click(); // escuro → claro
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'raiz-claro');
  await page.goto('/pt/textos/');
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'raiz-claro');
});

test('menu do topo: só o comando, com o rótulo do jardim na dica (pt e es)', async ({ page }, info) => {
  test.skip(info.project.name === 'celular', 'menu do topo é do tablet em diante');
  const casos = [
    { url: '/pt/', rotulo: 'Navegação principal', dicas: ['whoami --jardineiro', 'ls canteiro/', 'git log --colheita', 'ping polen'], textos: '/pt/textos/' },
    { url: '/es/', rotulo: 'Navegación principal', dicas: ['whoami --jardinero', 'ls cantero/', 'git log --cosecha', 'ping polen'], textos: '/es/textos/' },
  ];
  for (const c of casos) {
    await page.goto(c.url);
    const topo = page.locator('.navbar').getByRole('navigation', { name: c.rotulo });
    const visivel = await topo.locator('a > .mono').evaluateAll((els) => els.map((e) => (e as HTMLElement).innerText.trim()));
    expect(visivel).toEqual(['whoami', 'ls', 'git log', 'ping']);
    expect(await topo.getByRole('link').evaluateAll((as) => as.map((a) => a.getAttribute('title')))).toEqual(c.dicas.map((d) => `$ ${d}`));
    await expect(topo.getByRole('link', { name: /^ls/ })).toHaveAttribute('href', c.textos);
  }
});

test('home desce na ordem do menu: sobre, textos, palestras, contato (pt e es)', async ({ page }) => {
  const casos = [
    { url: '/pt/', rotas: ['/pt/sobre/', '/pt/textos/', '/pt/palestras/', '/pt/contato/'] },
    { url: '/es/', rotas: ['/es/sobre-mi/', '/es/textos/', '/es/charlas/', '/es/contacto/'] },
  ];
  for (const c of casos) {
    await page.goto(c.url);
    const secoes = await page.locator('main [data-secao]').evaluateAll((els) => els.map((e) => e.getAttribute('data-secao')));
    expect([...new Set(secoes)]).toEqual(['sobre', 'textos', 'palestras', 'contato']);
    // Cada seção leva à página completa (botão no cabeçalho da seção).
    for (const [i, chave] of ['sobre', 'textos', 'palestras', 'contato'].entries()) {
      const hrefs = await page.locator(`main [data-secao="${chave}"] .cabeca-secao a`).evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      expect(hrefs, `seção ${chave} em ${c.url}`).toContain(c.rotas[i]);
    }
  }
});

test('na home, o item do menu acende quando a seção dele está na tela', async ({ page }, info) => {
  await page.goto('/pt/');
  // Celular: barra inferior (sobre, textos, contato). Tablet em diante: menu do topo.
  const menu = page.locator(info.project.name === 'celular' ? '.barra' : '.navbar__nav');
  const secao = info.project.name === 'celular' ? 'contato' : 'palestras';
  await expect(menu.locator('[data-na-tela]')).toHaveCount(0); // no topo, nada aceso
  // Topo da seção a 30% da altura da tela (acima da linha de 45% que decide).
  await page.locator(`main [data-secao="${secao}"]`).first().evaluate((s) => scrollTo(0, s.getBoundingClientRect().top + scrollY - innerHeight * 0.3));
  await expect(menu.locator('[data-na-tela]')).toHaveCount(1);
  await expect(menu.locator(`[data-chave="${secao}"]`)).toHaveAttribute('data-na-tela', '');
  await expect(menu.locator('[aria-current="page"]')).toHaveCount(0); // a página atual continua sendo a home
  // No fim da página acende a última seção (Contato), mesmo em tela alta.
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(menu.locator('[data-chave="contato"]')).toHaveAttribute('data-na-tela', '');
});

test('rodapé leva às políticas, e o seletor de idioma troca a página certa', async ({ page }) => {
  await page.goto('/pt/');
  const pt = page.getByRole('navigation', { name: 'Políticas do site' });
  await expect(pt.getByRole('link')).toHaveText([/privacidade\.md/, /acessibilidade\.md/]);
  await pt.getByRole('link', { name: /Privacidade/ }).click();
  await expect(page).toHaveURL(/\/pt\/privacidade\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacidade');
  await page.locator('a[hreflang^="es"]').first().click();
  await expect(page).toHaveURL(/\/es\/privacidad\/$/);
  const es = page.getByRole('navigation', { name: 'Políticas del sitio' });
  await es.getByRole('link', { name: /Accesibilidad/ }).click();
  await expect(page).toHaveURL(/\/es\/accesibilidad\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Accesibilidad');
});
