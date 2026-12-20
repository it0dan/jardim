import { test, expect, type APIRequestContext } from '@playwright/test';
import { parseFrontmatter } from 'astro/markdown';
import { IndicePublico } from '../../nucleo/indice';
import { NO_AR } from '../../site/lib/no-ar';

/**
 * Arquivos para agentes e descoberta, no build real: llms.txt, llms-full.txt, .md das notas,
 * feeds Atom, robots.txt, security.txt, JSON-LD, rel="me" e a página man jardim.
 */
const umaVez = (nome: string) => test.skip(nome !== 'desktop', 'sem diferença por tamanho de tela');

async function indice(request: APIRequestContext) {
  return IndicePublico.parse(await (await request.get('/jardim.v1.json')).json());
}

const caminho = (url: string) => new URL(url).pathname;

test('robots.txt é servido com a política da ADR 0010', async ({ request }, info) => {
  umaVez(info.project.name);
  const r = await request.get('/robots.txt');
  expect(r.status()).toBe(200);
  expect(r.headers()['content-type']).toContain('text/plain');
  const txt = await r.text();
  expect(txt).toContain('Content-Signal: search=yes, ai-input=yes, ai-train=no');
  expect(txt).toMatch(/User-agent: GPTBot[\s\S]*Disallow: \//);
  expect((await request.get(caminho(txt.match(/^Sitemap: (.+)$/m)![1]))).status()).toBe(200);
});

test('llms.txt: cada link do próprio site existe', async ({ request }, info) => {
  umaVez(info.project.name);
  const txt = await (await request.get('/llms.txt')).text();
  const links = [...txt.matchAll(/\]\((https:\/\/daniloamaral\.me[^)]+)\)/g)].map((m) => caminho(m[1]));
  expect(links.length).toBeGreaterThan(5);
  for (const l of links) expect((await request.get(l)).status(), l).toBe(200);
});

test('.md de cada nota pública: Markdown com frontmatter, título e sem [[…]] cru; a página HTML aponta para ele', async ({ request, page }, info) => {
  umaVez(info.project.name);
  const { textos: notas } = await indice(request);
  expect(notas.length).toBeGreaterThan(0);
  for (const n of notas) {
    const url = caminho(n.url).replace(/\/$/, '.md');
    const r = await request.get(url);
    expect(r.status(), url).toBe(200);
    expect(r.headers()['content-type'], url).toMatch(/text\/markdown|text\/plain|application\/octet-stream/);
    const md = await r.text();
    const { frontmatter, content } = parseFrontmatter(md);
    expect(frontmatter.titulo).toBe(n.titulo);
    expect(content).toContain(`# ${n.titulo}`);
    expect(md).not.toMatch(/\[\[/);
  }
  const primeira = notas[0];
  await page.goto(caminho(primeira.url));
  await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute('href', primeira.url.replace(/\/$/, '.md'));
});

test('llms-full.txt de cada idioma traz todas as notas do idioma, e só elas', async ({ request }, info) => {
  umaVez(info.project.name);
  const { textos: notas } = await indice(request);
  for (const idioma of ['pt', 'es'] as const) {
    const txt = await (await request.get(`/${idioma}/llms-full.txt`)).text();
    for (const n of notas) {
      if (n.idioma === idioma) expect(txt, n.slug).toContain(`# ${n.titulo}`);
      else expect(txt, n.slug).not.toContain(n.url);
    }
  }
});

test('feed Atom de cada idioma: XML válido, uma entrada por nota, links que existem; toda página anuncia o feed', async ({ request, page }, info) => {
  umaVez(info.project.name);
  const { textos: notas } = await indice(request);
  await page.goto('/pt/');
  for (const idioma of ['pt', 'es'] as const) {
    const r = await request.get(`/${idioma}/feed.xml`);
    expect(r.status()).toBe(200);
    const xml = await r.text();
    const feed = await page.evaluate((texto) => {
      const doc = new DOMParser().parseFromString(texto, 'application/xml');
      return {
        erro: doc.querySelector('parsererror')?.textContent ?? null,
        entradas: [...doc.querySelectorAll('entry > id')].map((e) => e.textContent),
      };
    }, xml);
    expect(feed.erro).toBeNull();
    expect(feed.entradas).toEqual(notas.filter((n) => n.idioma === idioma).map((n) => n.url));
  }
  for (const [url, feed] of [['/pt/sobre/', '/pt/feed.xml'], ['/es/textos/', '/es/feed.xml']]) {
    await page.goto(url);
    await expect(page.locator('link[rel="alternate"][type="application/atom+xml"]')).toHaveAttribute('href', `https://daniloamaral.me${feed}`);
  }
});

test('JSON-LD: Person na home e no Sobre, Article na nota; tudo JSON válido e sem TODO', async ({ page }, info) => {
  umaVez(info.project.name);
  const jsonld = async (url: string) => {
    await page.goto(url);
    const blocos = await page.locator('script[type="application/ld+json"]').allTextContents();
    return blocos.map((b) => JSON.parse(b) as Record<string, any>);
  };
  for (const url of ['/pt/', '/es/sobre-mi/']) {
    const [pessoa] = await jsonld(url);
    expect(pessoa['@type'], url).toBe('Person');
    expect(pessoa.name).toBe('Danilo Amaral');
    expect(JSON.stringify(pessoa)).not.toContain('TODO');
  }
  const [artigo] = await jsonld('/pt/textos/man-mcp/');
  expect(artigo['@type']).toBe('Article');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(artigo.headline);
  expect(artigo.license).toBe('https://creativecommons.org/licenses/by/4.0/');
  expect(artigo.author['@id']).toBe('https://daniloamaral.me/#dan');
});

test('rel="me" só em link real de rede (nenhum TODO se declara meu)', async ({ page }, info) => {
  umaVez(info.project.name);
  for (const url of ['/pt/', '/es/contacto/']) {
    await page.goto(url);
    for (const href of await page.locator('a[rel~="me"]').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''))) {
      expect(href, url).not.toContain('TODO');
    }
  }
});

test('security.txt só existe com contato real', async ({ request }, info) => {
  umaVez(info.project.name);
  const { contatoSeguranca, ehReal } = await import('../../site/lib/redes');
  const r = await request.get('/.well-known/security.txt');
  if (ehReal(contatoSeguranca)) {
    expect(r.status()).toBe(200);
    expect(await r.text()).toContain(`Contact: ${contatoSeguranca}`);
  } else {
    expect(r.status()).toBe(404);
  }
});

test('man jardim: página nos dois idiomas, ligada no rodapé e no help da paleta', async ({ page }) => {
  await page.goto('/pt/');
  await page.getByRole('contentinfo').getByRole('link', { name: /Como ler o jardim/ }).click();
  await expect(page).toHaveURL(/\/pt\/jardim\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Como ler o jardim');
  await expect(page.getByRole('table')).toHaveCount(4); // pastas, galhos, estágios e palavras do git log
  await expect(page.getByRole('rowheader', { name: 'textos/' })).toBeVisible();

  await page.locator('a[hreflang^="es"]').first().click();
  await expect(page).toHaveURL(/\/es\/jardin\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cómo leer el jardín');
  await expect(page.getByRole('rowheader', { name: 'contacto/' })).toBeVisible();

  await page.keyboard.press('Control+k');
  await page.getByRole('combobox').fill('help');
  await expect(page.getByRole('option', { name: /man jardín/ })).toBeVisible();
  await page.getByRole('combobox').fill('man');
  await expect(page.getByRole('option').first()).toContainText('man jardín');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/es\/jardin\/$/);
});

test('sem servidor no ar, nada do site manda agente para API ou MCP (ADR 0030)', async ({ request }, info) => {
  umaVez(info.project.name);
  test.skip(NO_AR.servidor, 'o servidor está no ar');
  for (const c of ['/.well-known/api-catalog', '/.well-known/ai-catalog.json']) expect((await request.get(c)).status(), c).toBe(404);
  expect(await (await request.get('/llms.txt')).text()).not.toMatch(/ai-catalog|\/mcp|\/api\//);
});

test('privacidade: descreve o que está no ar, nos dois idiomas, sem VM, API nem áudio que não existem', async ({ page }, info) => {
  umaVez(info.project.name);
  test.skip(NO_AR.servidor, 'com o servidor, vale o texto da VM');
  for (const url of ['/pt/privacidade/', '/es/privacidad/']) {
    await page.goto(url);
    const texto = await page.locator('main').innerText();
    expect(texto, url).toContain('Cloudflare');
    expect(texto, url).not.toMatch(/Magalu|máquina virtual|MCP|\/api|audio\.daniloamaral\.me/);
  }
});

test('api-catalog (RFC 9727): linkset que aponta o contrato da API, a saúde e a licença', async ({}, info) => {
  umaVez(info.project.name);
  test.skip(!NO_AR.servidor, 'só com o servidor no ar (ADR 0030)');
  // Lido do build: o `astro preview` trata caminho sem extensão como página (trailingSlash) e
  // não o serve no endereço exato. Em produção o Caddy serve o arquivo, como
  // application/linkset+json (passo 7).
  const { readFileSync } = await import('node:fs');
  const { linkset } = JSON.parse(readFileSync('dist/.well-known/api-catalog', 'utf8'));
  expect(linkset).toHaveLength(1);
  expect(linkset[0].anchor).toBe('https://daniloamaral.me/api/v1');
  expect(linkset[0]['service-desc']).toEqual([{ href: 'https://daniloamaral.me/api/v1/openapi.yaml', type: 'application/yaml' }]);
  expect(linkset[0].status[0].href).toBe('https://daniloamaral.me/healthz');
});

test('ai-catalog.json (SEP-2127): servido em /.well-known/ai-catalog.json com entrada MCP', async ({ request }, info) => {
  umaVez(info.project.name);
  test.skip(!NO_AR.servidor, 'só com o servidor no ar (ADR 0030)');
  const r = await request.get('/.well-known/ai-catalog.json');
  expect(r.status()).toBe(200);
  expect(r.headers()['content-type']).toContain('application/json');
  expect(await r.json()).toEqual({
    specVersion: '1.0',
    entries: [{
      identifier: 'urn:air:daniloamaral.me:mcp:jardim',
      type: 'application/mcp-server-card+json',
      url: 'https://daniloamaral.me/mcp/server-card',
    }],
  });
});
