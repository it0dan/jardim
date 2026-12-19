import type { APIRoute } from 'astro';
import { respostaFeed } from '@/lib/endpoints';

/** Feed Atom dos textos em pt. */
export const GET: APIRoute = (ctx) => respostaFeed('pt', ctx);
