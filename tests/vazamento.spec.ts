import { test, expect } from '@playwright/test';
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gunzipSync } from 'node:zlib';

/**
 * Nota com `publicar: false` não pode vazar em nenhuma saída do build.
 *
 * Gera o site inteiro com as notas de teste de tests/fixtures/notas/ (pt e es, com notas
 * privadas que citam e são citadas, e uma tradução privada de nota pública) numa pasta
 * separada, e procura título, descrição, etiquetas, corpo, URL e slug de cada nota privada
 * em todos os arquivos: conteúdo (com o índice do Pagefind descomprimido) e nomes de arquivo.
 */
const NOTAS = 'tests/fixtures/notas';
const SAIDA = 'dist-vazamento';

type Nota = { idioma: string; slug: string; titulo: string; descricao: string; etiquetas: string[]; corpo: string; publicar: boolean };

function notasDeTeste(): Nota[] {
  return readdirSync(NOTAS).flatMap((idioma) =>
    readdirSync(join(NOTAS, idioma)).filter((f) => f.endsWith('.md')).map((f) => {
      const [, fm, corpo] = readFileSync(join(NOTAS, idioma, f), 'utf8').split(/^---\s*$/m);
      const campo = (k: string) => fm.match(new RegExp(`^${k}:[ \\t]*(.*)$`, 'm'))?.[1].trim().replace(/^(['"])(.*)\1$/, '$2') ?? '';
      return {
        idioma, slug: f.replace(/\.md$/, ''), titulo: campo('titulo'), descricao: campo('descricao'),
        etiquetas: campo('etiquetas').replace(/[[\]]/g, '').split(',').map((e) => e.trim()).filter(Boolean),
        corpo: corpo.trim().split(/[.!?]/)[0], publicar: campo('publicar') === 'true',
      };
    }));
}

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? arquivos(p) : [p];
  });
}

/** Texto de um arquivo da saída; o que vier em gzip (índice do Pagefind) é descomprimido. */
function conteudo(arquivo: string): string {
  const bruto = readFileSync(arquivo);
  if (bruto[0] === 0x1f && bruto[1] === 0x8b) return gunzipSync(bruto).toString('utf8');
  return bruto.toString('utf8');
}

test('nenhuma nota com publicar: false vaza na saída do build (notas de teste, pt e es)', async ({}, info) => {
  test.skip(info.project.name !== 'desktop', 'gera o site uma vez só');
  test.setTimeout(300_000);

  const notas = notasDeTeste();
  const privadas = notas.filter((n) => !n.publicar);
  // Sem nota privada não há o que testar: isso é falha, não sucesso.
  for (const idioma of ['pt', 'es']) {
    expect(privadas.filter((n) => n.idioma === idioma).length, `nota privada de teste em ${idioma}`).toBeGreaterThan(0);
  }

  rmSync(SAIDA, { recursive: true, force: true });
  execSync(`pnpm exec astro build --force && node scripts/og.mjs && pnpm exec pagefind --site ${SAIDA}`, {
    env: { ...process.env, JARDIM_NOTAS: NOTAS, JARDIM_SAIDA: SAIDA }, stdio: 'pipe',
  });

  const saida = arquivos(SAIDA).map((f) => ({ nome: relative(SAIDA, f), texto: /\.(png|jpe?g|webp|avif|woff2?|ico)$/.test(f) ? '' : conteudo(f) }));
  const tudo = (agulha: string) => saida.filter((f) => f.nome.includes(agulha) || f.texto.includes(agulha)).map((f) => f.nome);

  // O build usou mesmo as notas de teste (senão "não vazou" não provaria nada).
  for (const n of notas.filter((n) => n.publicar)) expect(tudo(n.titulo), `nota pública ${n.idioma}/${n.slug} no build`).not.toEqual([]);

  for (const n of privadas) {
    const rotulo = `${n.idioma}/${n.slug}`;
    const procurar = { título: n.titulo, descrição: n.descricao, corpo: n.corpo, URL: `/${n.idioma}/textos/${n.slug}/`, slug: n.slug, ...Object.fromEntries(n.etiquetas.map((e, i) => [`etiqueta ${i + 1}`, e])) };
    for (const [o_que, agulha] of Object.entries(procurar)) {
      expect.soft(tudo(agulha), `${o_que} de ${rotulo} ("${agulha}")`).toEqual([]);
    }
  }

  // [[slug]] para nota privada vira o aviso, nunca o título ou o slug.
  expect.soft(tudo('nota ainda não publicada'), '[[slug]] privado em pt').not.toEqual([]);
  expect.soft(tudo('nota todavía no publicada'), '[[slug]] privado em es').not.toEqual([]);
});
