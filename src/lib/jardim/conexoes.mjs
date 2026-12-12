/**
 * `[[slug]]` e `[[slug|texto]]`: conexões entre notas do mesmo idioma, com uma regra só para
 * todas as saídas. O plugin `conexoes` aplica a regra no HTML (via Sätteri, o processador de
 * Markdown do Astro 7); `resolverConexoesMd` aplica a mesma regra no Markdown público
 * (índice `jardim.v1.json`, `.md` das notas, `llms-full.txt`).
 *
 * - Slug que não existe → o build do HTML falha com uma mensagem dizendo onde e o quê.
 * - `[[slug]]` sem texto próprio → o texto do link é o título da nota citada.
 * - Nota não publicada → vira texto simples, sem título nem slug: o texto próprio ou, sem ele,
 *   `textoNaoPublicada(idioma)` ("nota ainda não publicada"),
 *   para nada dela vazar. No `pnpm dev` vira link normal, como nas listas.
 * - Comentário HTML (`<!-- rascunho -->`) nunca sai: é anotação de quem escreve.
 * - No HTML, código (`inline` ou bloco) não é tocado: o Sätteri não entrega texto de dentro dele.
 */
import { fileURLToPath } from 'node:url';
import { relative, sep } from 'node:path';
import { CONEXAO, PASTA_NOTAS, mapaDeNotas, visivel } from './notas.mjs';

/** Comentário HTML; sem o `-->`, vai até o fim (é como o navegador lê um comentário aberto). */
export const COMENTARIO_HTML = /<!--[\s\S]*?(?:-->|$)/g;

/**
 * A regra de uma conexão para nota existente: link (nota visível) ou texto simples (não publicada).
 * @param {{ titulo: string, publicar: boolean }} alvo
 * @param {{ idioma: string, slug: string, texto?: string, dev?: boolean,
 *   urlDaNota: (idioma: string, slug: string) => string, textoNaoPublicada: (idioma: string) => string }} o
 * @returns {{ url?: string, texto: string }}
 */
export function destinoDaConexao(alvo, { idioma, slug, texto, dev = false, urlDaNota, textoNaoPublicada }) {
  return visivel(alvo, dev)
    ? { url: urlDaNota(idioma, slug), texto: texto ?? alvo.titulo }
    : { texto: texto ?? textoNaoPublicada(idioma) };
}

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
          const alvo = notas.get(`${idioma}/${slug}`);
          if (!alvo) {
            throw new Error(
              `[jardim] [[${slug}]] em ${caminho}: não existe a nota "${slug}" em ${pasta}/${idioma}/. ` +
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
            console.warn(`[jardim] [[${slug}]] em ${caminho}: a nota não está publicada; virou texto simples.`);
            partes.push({ type: 'text', value: destino.texto });
          }
          ultimo = m.index + m[0].length;
        }
        if (!partes.length) return;
        if (ultimo < no.value.length) partes.push({ type: 'text', value: no.value.slice(ultimo) });
        ctx.replaceNode(no, partes);
      },
      html(no, ctx) {
        if (!no.value.includes('<!--')) return;
        const limpo = no.value.replace(COMENTARIO_HTML, '');
        if (limpo.trim()) ctx.replaceNode(no, [{ type: 'html', value: limpo }]);
        else ctx.removeNode(no);
      },
    };
  };
}

/** `[` e `]` do texto de um link Markdown, escapados. */
const textoDeLink = (texto) => texto.replace(/[[\]\\]/g, '\\$&');

/**
 * Markdown público de uma nota: comentários HTML removidos e `[[slug]]` resolvido com a regra do
 * site (link absoluto para nota visível, texto simples para não publicada).
 *
 * Conservador de propósito: age no texto inteiro, inclusive dentro de código, porque não tem o
 * parser do Sätteri à mão. Errar aqui só pode tirar informação, nunca deixar sair:
 * - comentário dentro de um bloco de código também some;
 * - `[[slug]]` de nota que não existe fica como está (só acontece dentro de código: fora dele o
 *   build do HTML já falhou), exceto se o slug for de nota não publicada de outro idioma, que vira aviso.
 *
 * @param {string} corpo Markdown sem frontmatter
 * @param {{ idioma: string, urlDaNota: (idioma: string, slug: string) => string,
 *   textoNaoPublicada: (idioma: string) => string, dev?: boolean, pasta?: string }} o
 */
export function resolverConexoesMd(corpo, { idioma, urlDaNota, textoNaoPublicada, dev = false, pasta = PASTA_NOTAS }) {
  const notas = mapaDeNotas(pasta);
  const naoPublicadas = new Set([...notas.values()].filter((n) => !visivel(n, dev)).map((n) => n.slug));
  return (corpo ?? '').replace(COMENTARIO_HTML, '').replace(CONEXAO, (inteiro, bruto, textoBruto) => {
    const slug = bruto.trim();
    const texto = textoBruto?.trim();
    const alvo = notas.get(`${idioma}/${slug}`);
    if (!alvo) return naoPublicadas.has(slug) ? textoDeLink(texto ?? textoNaoPublicada(idioma)) : inteiro;
    const destino = destinoDaConexao(alvo, { idioma, slug, texto, dev, urlDaNota, textoNaoPublicada });
    return destino.url ? `[${textoDeLink(destino.texto)}](${destino.url})` : textoDeLink(destino.texto);
  });
}
