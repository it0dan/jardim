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
  const saida = arquivos('dist').filter((f) => /\.(html|json|xml|txt|js)$/.test(f) || f.includes('pagefind'));
  for (const n of privadas) {
    const vazou = saida.filter((f) => {
      const c = readFileSync(f).toString('latin1');
      return c.includes(n.titulo) || c.includes(`/${n.slug}/`);
    });
    expect(vazou, `${n.idioma}/${n.slug}`).toEqual([]);
  }
});
