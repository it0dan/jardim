/**
 * `[[slug]]` e `[[slug|texto]]`: conexões entre notas do mesmo idioma, com uma regra só para
 * todas as saídas. O plugin de site/lib/markdown/conexoes.ts aplica a regra no HTML (via Sätteri,
 * o processador de Markdown do Astro 7); `resolverConexoesMd` aplica a mesma regra no Markdown público
 * (índice `jardim.v1.json`, `.md` das notas, `llms-full.txt`).
 *
 * - Slug que não existe → o build do HTML falha com uma mensagem dizendo onde e o quê.
 * - `[[slug]]` sem texto próprio → o texto do link é o título da nota citada.
 * - Nota não publicada → vira texto simples, sem título nem slug: o texto próprio ou, sem ele,
 *   `textoNaoPublicada(idioma)` ("texto ainda não publicado"),
 *   para nada dela vazar. No `pnpm dev` vira link normal, como nas listas.
 * - Comentário HTML (`<!-- rascunho -->`) nunca sai: é anotação de quem escreve.
 * - No HTML, código (`inline` ou bloco) não é tocado: o Sätteri não entrega texto de dentro dele.
 */
import { CONEXAO, visivel, type MapaDeNotas, type NotaCitavel } from './notas.ts';

/** O que cada saída informa: para onde aponta uma nota e o que dizer quando ela não está publicada. */
export type Saida = {
  urlDaNota: (idioma: string, slug: string) => string;
  textoNaoPublicada: (idioma: string) => string;
  dev?: boolean;
};

/** Comentário HTML; sem o `-->`, vai até o fim (é como o navegador lê um comentário aberto). */
export const COMENTARIO_HTML = /<!--[\s\S]*?(?:-->|$)/g;

/**
 * A regra de uma conexão para nota existente: link (nota visível) ou texto simples (não publicada).
 */
export function destinoDaConexao(
  alvo: Pick<NotaCitavel, 'titulo' | 'publicar'>,
  { idioma, slug, texto, dev = false, urlDaNota, textoNaoPublicada }: Saida & { idioma: string; slug: string; texto?: string },
): { url?: string; texto: string } {
  return visivel(alvo, dev)
    ? { url: urlDaNota(idioma, slug), texto: texto ?? alvo.titulo }
    : { texto: texto ?? textoNaoPublicada(idioma) };
}

/** `[` e `]` do texto de um link Markdown, escapados. */
const textoDeLink = (texto: string) => texto.replace(/[[\]\\]/g, '\\$&');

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
 * `corpo` é o Markdown sem frontmatter; `notas`, todas as notas (públicas e privadas) que ele pode citar.
 */
export function resolverConexoesMd(
  corpo: string | undefined,
  { idioma, notas, urlDaNota, textoNaoPublicada, dev = false }: Saida & { idioma: string; notas: MapaDeNotas },
): string {
  const naoPublicadas = new Set([...notas.values()].filter((n) => !visivel(n, dev)).map((n) => n.slug));
  return (corpo ?? '').replace(COMENTARIO_HTML, '').replace(CONEXAO, (inteiro: string, bruto: string, textoBruto?: string) => {
    const slug = bruto.trim();
    const texto = textoBruto?.trim();
    const alvo = notas.get(`${idioma}/${slug}`);
    if (!alvo) return naoPublicadas.has(slug) ? textoDeLink(texto ?? textoNaoPublicada(idioma)) : inteiro;
    const destino = destinoDaConexao(alvo, { idioma, slug, texto, dev, urlDaNota, textoNaoPublicada });
    return destino.url ? `[${textoDeLink(destino.texto)}](${destino.url})` : textoDeLink(destino.texto);
  });
}
