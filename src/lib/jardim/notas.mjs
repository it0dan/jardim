/**
 * Regras do jardim que valem tanto para o site (astro:content) quanto para o
 * pipeline de Markdown (plugin de [[conexões]], que roda fora do astro:content).
 * Um lugar só para decidir o que é publicado.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontmatter } from 'astro/markdown';

/**
 * Pasta das notas, relativa à raiz do projeto. O teste de vazamento gera o site com
 * JARDIM_NOTAS=tests/fixtures/notas (ver tests/vazamento.spec.ts); no uso normal, nunca defina.
 */
export const PASTA_NOTAS = process.env.JARDIM_NOTAS ?? 'src/content/textos';

/**
 * Entra no site? No build, só com `publicar: true`.
 * No `pnpm dev`, as não publicadas aparecem (com selo) para revisão.
 * @param {{ publicar?: boolean }} dados
 * @param {boolean} [dev]
 */
export function visivel(dados, dev = false) {
  return dev || dados.publicar === true;
}

/** @param {{ publicar?: boolean }} dados */
export function publicada(dados) {
  return dados.publicar === true;
}

/** Do regado mais recente para o mais antigo. */
export function porRegado(a, b) {
  return b.regado.valueOf() - a.regado.valueOf();
}

/** Do plantado mais recente para o mais antigo (sequência da série). */
export function porPlantado(a, b) {
  return b.plantado.valueOf() - a.plantado.valueOf();
}

/** Ordem das listagens (Textos e home): regado; no empate, plantado. Recebe os dados (frontmatter). */
export function ordemDoJardim(a, b) {
  return porRegado(a, b) || porPlantado(a, b);
}

/** `[[slug]]` ou `[[slug|texto do link]]`. Grupo 1 = slug, grupo 2 = texto. */
export const CONEXAO = /\[\[([^\]|\n]+?)(?:\|([^\]\n]+?))?\]\]/g;

/** Slugs citados num corpo de Markdown (sem repetir). */
export function conexoesDe(corpo) {
  return [...new Set([...(corpo ?? '').matchAll(CONEXAO)].map((m) => m[1].trim()))];
}

/**
 * Frontmatter como YAML de verdade, com o mesmo parser do loader de conteúdo do Astro:
 * comentários, aspas e `#` são lidos igual nos dois lados.
 * @param {string} arquivo caminho, só para a mensagem de erro
 * @returns {{ frontmatter: Record<string, any>, content: string }}
 */
export function lerNota(arquivo) {
  try {
    return parseFrontmatter(readFileSync(arquivo, 'utf8'));
  } catch (erro) {
    throw new Error(`[jardim] frontmatter inválido em ${arquivo}: ${erro instanceof Error ? erro.message : erro}`);
  }
}

/**
 * Lê o frontmatter das notas direto do disco (o plugin de Markdown roda fora do astro:content).
 * Só o necessário para resolver conexões: idioma, slug e se está publicada.
 * @returns {Map<string, { idioma: string, slug: string, titulo: string, publicar: boolean }>} chave "idioma/slug"
 */
export function mapaDeNotas(pasta = PASTA_NOTAS) {
  const mapa = new Map();
  for (const idioma of readdirSync(pasta)) {
    for (const arquivo of readdirSync(join(pasta, idioma))) {
      if (!/\.mdx?$/.test(arquivo)) continue;
      const slug = arquivo.replace(/\.mdx?$/, '');
      const { frontmatter: fm } = lerNota(join(pasta, idioma, arquivo));
      mapa.set(`${idioma}/${slug}`, { idioma, slug, titulo: String(fm.titulo ?? slug), publicar: publicada(fm) });
    }
  }
  return mapa;
}
