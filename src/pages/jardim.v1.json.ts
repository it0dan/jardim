import type { APIRoute } from 'astro';
import { montaIndicePublico } from '@/lib/indice-publico';

/** Índice público do jardim: a única fonte de API, MCP e CLI (docs/adr/0005-indice-publico-como-unica-fonte.md). */
export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error('[jardim] o índice público precisa de `site` no astro.config.mjs');
  return new Response(JSON.stringify(await montaIndicePublico(site)), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
