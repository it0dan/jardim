import type { APIRoute } from 'astro';
import { respostaFeed } from '@/lib/endpoints';

/** Feed Atom dos textos em es. */
export const GET: APIRoute = (ctx) => respostaFeed('es', ctx);
