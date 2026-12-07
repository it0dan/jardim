/**
 * Regras do jardim que valem tanto para o site (astro:content) quanto para o
 * pipeline de Markdown (plugin de [[conexões]], que roda fora do astro:content).
 * Um lugar só para decidir o que é publicado.
 */

export const PASTA_NOTAS = 'src/content/textos';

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

/** Notas de um idioma: do regado mais recente para o mais antigo. */
export function porRegado(a, b) {
  return b.regado.valueOf() - a.regado.valueOf();
}
