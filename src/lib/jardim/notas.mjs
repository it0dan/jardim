/**
 * Regras do jardim que valem tanto para o site (astro:content) quanto para o
 * pipeline de Markdown (plugin de [[conexões]], que roda fora do astro:content).
 * Um lugar só para decidir o que é publicado.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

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

/** Valor simples do frontmatter (uma linha, com ou sem aspas). */
function campo(frontmatter, nome) {
  const m = frontmatter.match(new RegExp(`^${nome}:[ \\t]*(.*)$`, 'm'));
  if (!m) return undefined;
  const v = m[1].trim();
  return /^(['"]).*\1$/.test(v) ? v.slice(1, -1) : v;
}

/**
 * Lê o frontmatter das notas direto do disco (o plugin de Markdown roda fora do astro:content).
 * Só o necessário para resolver conexões: idioma, slug e se está publicada.
 * @returns {Map<string, { idioma: string, slug: string, publicar: boolean }>} chave "idioma/slug"
 */
export function mapaDeNotas(pasta = PASTA_NOTAS) {
  const mapa = new Map();
  for (const idioma of readdirSync(pasta)) {
    for (const arquivo of readdirSync(join(pasta, idioma))) {
      if (!/\.mdx?$/.test(arquivo)) continue;
      const slug = arquivo.replace(/\.mdx?$/, '');
      const fm = readFileSync(join(pasta, idioma, arquivo), 'utf8').split(/^---\s*$/m)[1] ?? '';
      mapa.set(`${idioma}/${slug}`, { idioma, slug, titulo: campo(fm, 'titulo') ?? slug, publicar: campo(fm, 'publicar') === 'true' });
    }
  }
  return mapa;
}
