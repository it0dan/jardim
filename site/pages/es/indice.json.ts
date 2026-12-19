import type { APIRoute } from 'astro';
import { montaIndice } from '@/lib/indice-paleta';

export const GET: APIRoute = async () => Response.json(await montaIndice('es'));
