import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { pilares } from './i18n/ui';

/**
 * Textos ficam em src/content/textos/<idioma>/<slug>.md.
 * O id vira "pt/meu-texto"; a primeira parte é o idioma.
 * `chave` liga as traduções de um mesmo texto (mesma chave em pt e es).
 */
const textos = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/textos' }),
  schema: z.object({
    titulo: z.string(),
    descricao: z.string(),
    data: z.coerce.date(),
    atualizado: z.coerce.date().optional(),
    chave: z.string(),
    pilar: z.enum(Object.keys(pilares) as [keyof typeof pilares, ...(keyof typeof pilares)[]]),
    /** Comando da série (ver comandos.md da marca), ex.: "cat", "man", "diff". */
    comando: z.string().default('cat'),
    etiquetas: z.array(z.string()).max(3).default([]),
    rascunho: z.boolean().default(false),
  }),
});

const palestras = defineCollection({
  loader: glob({ pattern: '**/*.{md,yaml,json}', base: './src/content/palestras' }),
  schema: z.object({
    titulo: z.string(),
    evento: z.string(),
    local: z.string(),
    data: z.coerce.date(),
    idioma: z.enum(['pt', 'es', 'en']),
    slides: z.url().optional(),
    video: z.url().optional(),
  }),
});

export const collections = { textos, palestras };
