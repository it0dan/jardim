import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, relative } from 'node:path';

/**
 * O site que vai ao ar (dist/, com as notas do Dan). Os outros testes usam as notas de exemplo;
 * este abre todas as páginas publicadas: existe, é acessível, não estoura a largura e não tem link quebrado.
 */
const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json',
};
const arquivoDe = (caminho: string) => {
  const f = join('dist', decodeURIComponent(caminho));
  return existsSync(f) && statSync(f).isDirectory() ? join(f, 'index.html') : f;
};
const paginas = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? paginas(join(dir, e.name)) : e.name === 'index.html' ? [`/${relative('dist', dir)}/`.replace('//', '/')] : []);

let servidor: Server;
let origem = '';
test.beforeAll(async () => {
  servidor = createServer((req, res) => {
    const f = arquivoDe(new URL(req.url ?? '/', 'http://x').pathname);
    if (!existsSync(f)) return void res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TIPOS[extname(f)] ?? 'application/octet-stream' });
    createReadStream(f).pipe(res);
  });
  await new Promise<void>((ok) => servidor.listen(0, '127.0.0.1', ok));
  origem = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});
test.afterAll(() => new Promise((ok) => { servidor.closeAllConnections(); servidor.close(ok); }));

test('todas as páginas publicadas abrem, são acessíveis (AA), cabem na tela e não têm link interno quebrado', async ({ page }, info) => {
  test.skip(info.project.name === 'tablet', 'celular e desktop bastam');
  test.setTimeout(240_000);
  const todas = paginas('dist').filter((p) => p !== '/');
  expect(todas.some((p) => /^\/pt\/textos\/[^/]+\/$/.test(p) && !/(raiz|tronco|broto)\/$/.test(p)), 'há pelo menos uma nota no ar').toBe(true);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const caminho of todas) {
    await page.goto(origem + caminho);
    await expect(page.locator('h1'), caminho).toHaveCount(1);
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${caminho} estoura a largura`).toBeLessThanOrEqual(0);
    const quebrados = (await page.locator('a[href^="/"]').evaluateAll((as) => [...new Set(as.map((a) => (a as HTMLAnchorElement).pathname))]))
      .filter((href) => !existsSync(arquivoDe(href)));
    expect.soft(quebrados, `links quebrados em ${caminho}`).toEqual([]);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect.soft(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`), caminho).toEqual([]);
  }
});
