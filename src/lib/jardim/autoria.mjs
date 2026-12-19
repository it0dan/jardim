/**
 * Autoria: trecho escrito inteiramente por IA vem marcado na nota, com a sintaxe de alerta do Markdown:
 *
 *     > [!ia]
 *     > Texto que a IA escreveu e o Dan aprovou.
 *
 * O resto da nota é do Dan, inclusive o que a IA revisou ou complementou. No site, cada autoria tem
 * a sua cor e a nota começa com uma legenda (components/jardim/Legenda.astro).
 * O plugin `autoria` troca a citação por um bloco rotulado no HTML; `marcarAutoriaMd` faz o mesmo no
 * Markdown público (índice, `.md`, llms-full, API e MCP), para a marca não se perder fora do site.
 */

/** `[!algo]` no começo de uma citação. */
const MARCA = /^\[!([^\]\n]*)\][ \t]*(?:\r?\n|$)/;

/** @param {{ rotulo: (idioma: string) => string, urlExplica: (idioma: string) => string, pasta: string }} opcoes */
export function autoria({ rotulo, urlExplica, pasta }) {
  return ({ fileURL }) => {
    const idioma = fileURL && decodeURIComponent(fileURL.pathname).split(`/${pasta}/`)[1]?.split('/')[0];
    if (!idioma) return null; // só notas do jardim
    return {
      name: 'arq-autoria',
      blockquote(no, ctx) {
        const paragrafo = no.children[0];
        const texto = paragrafo?.type === 'paragraph' ? paragrafo.children[0] : undefined;
        const marca = texto?.type === 'text' ? texto.value.match(MARCA) : null;
        if (!marca) return;
        // Marca errada viraria texto da IA passando por texto do Dan: melhor parar o build.
        if (marca[1].toLowerCase() !== 'ia') throw new Error(`[jardim] marca desconhecida "[!${marca[1]}]" em ${fileURL.pathname}: use [!ia].`);
        const resto = texto.value.slice(marca[0].length);
        const filhos = resto || paragrafo.children.length > 1
          ? [{ type: 'paragraph', children: [...(resto ? [{ type: 'text', value: resto }] : []), ...paragrafo.children.slice(1)] }, ...no.children.slice(1)]
          : no.children.slice(1);
        ctx.replaceNode(no, {
          type: 'trechoIa',
          data: { hName: 'div', hProperties: { className: ['trecho-ia'], role: 'note' } },
          children: [
            {
              type: 'paragraph',
              data: { hProperties: { className: ['trecho-ia__rotulo'] } },
              children: [{ type: 'link', url: urlExplica(idioma), children: [{ type: 'text', value: rotulo(idioma) }] }],
            },
            ...filhos,
          ],
        });
      },
    };
  };
}

/** A nota tem algum trecho escrito por IA? (decide o que a legenda mostra) */
export function temTrechoDaIa(corpo) {
  return /^[ \t]*>[ \t]*\[!ia\][ \t]*$/im.test(corpo ?? '');
}

/** A mesma marca no Markdown público: `> [!ia]` vira `> **Escrito por IA:**`. */
export function marcarAutoriaMd(corpo, rotulo) {
  return (corpo ?? '').replace(/^([ \t]*>[ \t]*)\[!ia\][ \t]*$/gim, (_, inicio) => `${inicio}**${rotulo[0].toUpperCase()}${rotulo.slice(1)}:**`);
}
