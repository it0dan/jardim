/**
 * Autoria: trecho escrito inteiramente por IA vem marcado na nota, com a sintaxe de alerta do Markdown:
 *
 *     > [!ia]
 *     > Texto que a IA escreveu e o Dan aprovou.
 *
 * O resto da nota é do Dan, inclusive o que a IA revisou ou complementou. No site, cada autoria tem
 * a sua cor e a nota começa com uma legenda (site/components/jardim/Legenda.astro).
 * O plugin de site/lib/markdown/autoria.ts troca a citação por um bloco rotulado no HTML; `marcarAutoriaMd` faz o mesmo no
 * Markdown público (índice, `.md`, llms-full, API e MCP), para a marca não se perder fora do site.
 */

/** A nota tem algum trecho escrito por IA? (decide o que a legenda mostra) */
export function temTrechoDaIa(corpo: string | undefined): boolean {
  return /^[ \t]*>[ \t]*\[!ia\][ \t]*$/im.test(corpo ?? '');
}

/** A mesma marca no Markdown público: `> [!ia]` vira `> **Escrito por IA:**`. */
export function marcarAutoriaMd(corpo: string | undefined, rotulo: string): string {
  return (corpo ?? '').replace(/^([ \t]*>[ \t]*)\[!ia\][ \t]*$/gim, (_, inicio: string) => `${inicio}**${rotulo[0].toUpperCase()}${rotulo.slice(1)}:**`);
}
