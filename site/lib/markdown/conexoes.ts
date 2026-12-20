/**
 * Plugin do Sätteri para `[[slug]]`: aplica no HTML a regra de nucleo/conexoes.ts.
 * Slug que não existe derruba o build, com uma mensagem dizendo onde e o quê.
 */
import { relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMENTARIO_HTML, destinoDaConexao, type Saida } from '../../../nucleo/conexoes.ts';
import { CONEXAO } from '../../../nucleo/notas.ts';
import { PASTA_NOTAS, mapaDeNotas } from '../notas-em-disco.ts';

/** `pasta`: onde ficam as notas, relativa à raiz do projeto (os testes usam uma pasta própria). */
export function conexoes({ urlDaNota, textoNaoPublicada, dev = false, pasta = PASTA_NOTAS }: Saida & { pasta?: string }) {
  return ({ fileURL }: { fileURL: URL | undefined }) => {
    if (!fileURL) return null;
    const caminho = relative(process.cwd(), fileURLToPath(fileURL)).split(sep).join('/');
    if (!caminho.startsWith(`${pasta}/`)) return null; // só notas do jardim
    const idioma = caminho.slice(pasta.length + 1).split('/')[0];
    const notas = mapaDeNotas(pasta); // relido por arquivo: barato e sempre atual no dev

    return {
      name: 'arq-conexoes',
      text(no: any, ctx: any) {
        if (!no.value.includes('[[')) return;
        const partes: any[] = [];
        let ultimo = 0;
        for (const m of no.value.matchAll(CONEXAO)) {
          const slug = m[1].trim();
          const alvo = notas.get(`${idioma}/${slug}`);
          if (!alvo) {
            throw new Error(
              `[jardim] [[${slug}]] em ${caminho}: não existe o texto "${slug}" em ${pasta}/${idioma}/. ` +
              'Confira o nome do arquivo (sem .md) ou remova a conexão.',
            );
          }
          if (m.index > ultimo) partes.push({ type: 'text', value: no.value.slice(ultimo, m.index) });
          const destino = destinoDaConexao(alvo, { idioma, slug, texto: m[2]?.trim(), dev, urlDaNota, textoNaoPublicada });
          if (destino.url) {
            partes.push({
              type: 'link',
              url: destino.url,
              data: { hProperties: { className: ['conexao'] } },
              children: [{ type: 'text', value: destino.texto }],
            });
          } else {
            console.warn(`[jardim] [[${slug}]] em ${caminho}: o texto não está publicado; virou texto simples.`);
            partes.push({ type: 'text', value: destino.texto });
          }
          ultimo = m.index + m[0].length;
        }
        if (!partes.length) return;
        if (ultimo < no.value.length) partes.push({ type: 'text', value: no.value.slice(ultimo) });
        ctx.replaceNode(no, partes);
      },
      html(no: any, ctx: any) {
        if (!no.value.includes('<!--')) return;
        const limpo = no.value.replace(COMENTARIO_HTML, '');
        if (limpo.trim()) ctx.replaceNode(no, [{ type: 'html', value: limpo }]);
        else ctx.removeNode(no);
      },
    };
  };
}
