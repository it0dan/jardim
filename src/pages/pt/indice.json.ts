import type { APIRoute } from 'astro';
import { montaIndice } from '@/lib/indice';

export const GET: APIRoute = async () => Response.json(await montaIndice('pt'));
