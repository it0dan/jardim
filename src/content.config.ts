import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { estagios, pilares } from './i18n/ui';

/**
 * Notas do jardim ficam em src/content/textos/<idioma>/<slug>.md.
 * O id vira "pt/meu-texto"; a primeira parte é o idioma.
 * `chave` liga as traduções de uma mesma nota (mesma chave em pt e es).
 * Privado por padrão: só entra no site gerado com `publicar: true`.
 */
const antigos = { data: 'plantado', atualizado: 'regado', rascunho: 'publicar' } as const;
const textos = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/textos' }),
  schema: z.object({
    titulo: z.string(),
    descricao: z.string(),
    /** Quanto a nota amadureceu: semente → muda → perene. */
    estagio: z.enum(Object.keys(estagios) as [keyof typeof estagios, ...(keyof typeof estagios)[]]),
    /** Quando a nota nasceu. Nunca muda. */
    plantado: z.coerce.date(),
    /** Última revisão de verdade, atualizada à mão. Igual ou posterior a `plantado`. */
    regado: z.coerce.date(),
    /** Publicar é uma decisão explícita. */
    publicar: z.boolean().default(false),
    chave: z.string(),
    pilar: z.enum(Object.keys(pilares) as [keyof typeof pilares, ...(keyof typeof pilares)[]]),
    /** Comando da série (ver comandos.md da marca), ex.: "cat", "man", "diff". */
    comando: z.string().default('cat'),
    etiquetas: z.array(z.string()).max(3).default([]),
    // Campos antigos: aceitos só para dar uma mensagem clara de migração.
    data: z.unknown().optional(),
    atualizado: z.unknown().optional(),
    rascunho: z.unknown().optional(),
  }).superRefine((nota, ctx) => {
    for (const [velho, novo] of Object.entries(antigos)) {
      if (nota[velho as keyof typeof antigos] !== undefined) {
        ctx.addIssue({ code: 'custom', path: [velho], message: `"${velho}" saiu do frontmatter: use "${novo}"${velho === 'rascunho' ? ' (o contrário: publicar: true para publicar)' : ''}.` });
      }
    }
    if (nota.regado < nota.plantado) {
      ctx.addIssue({ code: 'custom', path: ['regado'], message: '"regado" não pode ser anterior a "plantado".' });
    }
  }).transform(({ data: _d, atualizado: _a, rascunho: _r, ...nota }) => nota),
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
