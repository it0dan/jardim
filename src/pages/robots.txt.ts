import type { APIRoute } from 'astro';
import { responde, siteDe, TIPO } from '@/lib/endpoints';
import { robotsTxt } from '@/lib/saidas';

/** Busca e leitura a pedido liberadas; treino de IA recusado (docs/adr/0010-robots-e-bots-de-ia.md). */
export const GET: APIRoute = (ctx) => responde(robotsTxt(siteDe(ctx).href), TIPO.texto);
