/**
 * Plugin do Sätteri para `> [!ia]`: troca a citação por um bloco rotulado, com o HTML que
 * site/styles/base.css pinta (.trecho-ia). A regra de autoria está em nucleo/autoria.ts.
 */
/** `[!algo]` no começo de uma citação. */
const MARCA = /^\[!([^\]\n]*)\][ \t]*(?:\r?\n|$)/;

type Opcoes = { rotulo: (idioma: string) => string; urlExplica: (idioma: string) => string; pasta: string };

export function autoria({ rotulo, urlExplica, pasta }: Opcoes) {
  return ({ fileURL }: { fileURL: URL | undefined }) => {
    const idioma = fileURL && decodeURIComponent(fileURL.pathname).split(`/${pasta}/`)[1]?.split('/')[0];
    if (!idioma) return null; // só notas do jardim
    return {
      name: 'arq-autoria',
      blockquote(no: any, ctx: any) {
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
