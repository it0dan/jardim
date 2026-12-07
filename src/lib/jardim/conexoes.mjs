/**
 * Plugin mdast do Sätteri (processador de Markdown padrão do Astro 7):
 * transforma `[[slug]]` e `[[slug|texto]]` em links entre notas do mesmo idioma.
 *
 * - Slug que não existe → o build falha com uma mensagem dizendo onde e o quê.
 * - `[[slug]]` sem texto próprio → o texto do link é o título da nota citada.
 * - Nota não publicada → vira texto simples, sem título nem slug: o texto próprio ou, sem ele,
 *   `textoNaoPublicada(idioma)` ("nota ainda não publicada"),
 *   para nada dela vazar. No `pnpm dev` vira link normal, como nas listas.
 * - Código (`inline` ou bloco) não é tocado: o Sätteri não entrega texto de dentro dele.
 */
import { fileURLToPath } from 'node:url';
import { relative, sep } from 'node:path';
import { CONEXAO, PASTA_NOTAS, mapaDeNotas, visivel } from './notas.mjs';

/**
 * @param {{ urlDaNota: (idioma: string, slug: string) => string, textoNaoPublicada: (idioma: string) => string, dev?: boolean, pasta?: string }} opcoes
 *   `pasta`: onde ficam as notas, relativa à raiz do projeto (os testes usam uma pasta própria).
 * @returns {(ctx: { fileURL: URL | undefined }) => any}
 */
export function conexoes({ urlDaNota, textoNaoPublicada, dev = false, pasta = PASTA_NOTAS }) {
  return ({ fileURL }) => {
    if (!fileURL) return null;
    const caminho = relative(process.cwd(), fileURLToPath(fileURL)).split(sep).join('/');
    if (!caminho.startsWith(`${pasta}/`)) return null; // só notas do jardim
    const idioma = caminho.slice(pasta.length + 1).split('/')[0];
    const notas = mapaDeNotas(pasta); // relido por arquivo: barato e sempre atual no dev

    return {
      name: 'arq-conexoes',
      text(no, ctx) {
        if (!no.value.includes('[[')) return;
        const partes = [];
        let ultimo = 0;
        for (const m of no.value.matchAll(CONEXAO)) {
          const slug = m[1].trim();
          const texto = m[2]?.trim();
          const alvo = notas.get(`${idioma}/${slug}`);
          if (!alvo) {
            throw new Error(
              `[jardim] [[${slug}]] em ${caminho}: não existe a nota "${slug}" em ${pasta}/${idioma}/. ` +
              'Confira o nome do arquivo (sem .md) ou remova a conexão.',
            );
          }
          if (m.index > ultimo) partes.push({ type: 'text', value: no.value.slice(ultimo, m.index) });
          if (visivel(alvo, dev)) {
            partes.push({
              type: 'link',
              url: urlDaNota(idioma, slug),
              data: { hProperties: { className: ['conexao'] } },
              children: [{ type: 'text', value: texto ?? alvo.titulo }],
            });
          } else {
            console.warn(`[jardim] [[${slug}]] em ${caminho}: a nota não está publicada; virou texto simples.`);
            partes.push({ type: 'text', value: texto ?? textoNaoPublicada(idioma) });
          }
          ultimo = m.index + m[0].length;
        }
        if (!partes.length) return;
        if (ultimo < no.value.length) partes.push({ type: 'text', value: no.value.slice(ultimo) });
        ctx.replaceNode(no, partes);
      },
    };
  };
}
