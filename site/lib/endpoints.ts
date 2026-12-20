/**
 * Respostas dos endpoints de texto (llms, .md, feeds, robots, security.txt).
 * Tudo sai do Índice público (`indicePublico`), nunca do conteúdo cru.
 */
import type { APIContext } from 'astro';
import type { Idioma } from '@/i18n/config';
import { indicePublico } from './indice-publico';
import { feedAtom, llmsFullTxt, notaMd } from './saidas';

export const TIPO = {
  texto: 'text/plain; charset=utf-8',
  markdown: 'text/markdown; charset=utf-8',
  atom: 'application/atom+xml; charset=utf-8',
  json: 'application/json; charset=utf-8',
  /** RFC 9727: linkset com o perfil de catálogo de APIs. */
  catalogo: 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
} as const;

export function siteDe(ctx: Pick<APIContext, 'site'>): URL {
  if (!ctx.site) throw new Error('[jardim] as saídas precisam de `site` no astro.config.mjs');
  return ctx.site;
}

export const responde = (corpo: string, tipo: string) => new Response(corpo, { headers: { 'Content-Type': tipo } });

/** Caminhos das versões .md: uma por nota pública do idioma, como está no índice. */
export async function caminhosDasNotasMd(idioma: Idioma) {
  const indice = await indicePublico(new URL(import.meta.env.SITE));
  return indice.textos.filter((n) => n.idioma === idioma).map((n) => ({ params: { slug: n.slug } }));
}

export async function respostaNotaMd(idioma: Idioma, ctx: APIContext) {
  const indice = await indicePublico(siteDe(ctx));
  const nota = indice.textos.find((n) => n.idioma === idioma && n.slug === ctx.params.slug);
  if (!nota) return new Response(null, { status: 404 });
  return responde(notaMd(nota, indice), TIPO.markdown);
}

export async function respostaLlmsFull(idioma: Idioma, ctx: APIContext) {
  return responde(llmsFullTxt(await indicePublico(siteDe(ctx)), idioma), TIPO.texto);
}

export async function respostaFeed(idioma: Idioma, ctx: APIContext) {
  return responde(feedAtom(await indicePublico(siteDe(ctx)), idioma), TIPO.atom);
}
