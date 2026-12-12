import type { APIRoute } from 'astro';
import { indicePublico } from '@/lib/indice-publico';
import { responde, siteDe, TIPO } from '@/lib/endpoints';
import { llmsTxt } from '@/lib/saidas';

/** Mapa do jardim para agentes de IA (llmstxt.org), com uma seção por idioma. */
export const GET: APIRoute = async (ctx) => responde(llmsTxt(await indicePublico(siteDe(ctx))), TIPO.texto);
