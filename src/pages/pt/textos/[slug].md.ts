import type { APIRoute, GetStaticPaths } from 'astro';
import { caminhosDasNotasMd, respostaNotaMd } from '@/lib/endpoints';

/** Versão Markdown de cada nota pública: /pt/textos/<slug>.md, ao lado da página HTML. */
export const getStaticPaths: GetStaticPaths = () => caminhosDasNotasMd('pt');
export const GET: APIRoute = (ctx) => respostaNotaMd('pt', ctx);
