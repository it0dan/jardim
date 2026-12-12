import type { APIRoute } from 'astro';
import { respostaLlmsFull } from '@/lib/endpoints';

/** Todas as notas públicas em pt, completas, em Markdown (para agentes de IA). */
export const GET: APIRoute = (ctx) => respostaLlmsFull('pt', ctx);
