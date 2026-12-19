import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { estagios, gestos, pilares, type Gesto } from './i18n/ui';
import { PASTA_NOTAS, regaCoerente } from './lib/jardim/notas.mjs';

/**
 * Notas do jardim ficam em src/content/textos/<idioma>/<slug>.md.
 * O id vira "pt/meu-texto"; a primeira parte é o idioma.
 * `chave` liga as traduções de uma mesma nota (mesma chave em pt e es).
 * Privado por padrão: só entra no site gerado com `publicar: true`.
 */
const antigos = { data: 'plantado', atualizado: 'regado', rascunho: 'publicar' } as const;
const textos = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: `./${PASTA_NOTAS}` }),
  // Antes de validar: campos antigos viram uma mensagem clara de migração.
  schema: z.preprocess((nota, ctx) => {
    if (nota && typeof nota === 'object') {
      for (const [velho, novo] of Object.entries(antigos)) {
        if (velho in nota) {
          ctx.addIssue({ code: 'custom', path: [velho], message: `"${velho}" saiu do frontmatter: use "${novo}"${velho === 'rascunho' ? ' (o contrário: publicar: true para publicar)' : ''}.` });
        }
      }
    }
    return nota;
  }, z.object({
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
    /** O que mudou depois do plantio: vira o `git log` do jardim. `plantou` não entra, sai de `plantado`. */
    historico: z.array(z.strictObject({
      data: z.coerce.date(),
      gesto: z.enum(Object.keys(gestos).filter((g) => g !== 'plantou') as [Exclude<Gesto, 'plantou'>, ...Exclude<Gesto, 'plantou'>[]]),
      /** Uma linha, sem o título da nota. */
      resumo: z.string().min(1).max(140),
    })).default([]),
  }).refine((nota) => nota.regado >= nota.plantado, { path: ['regado'], message: '"regado" não pode ser anterior a "plantado".' })
    .refine((nota) => nota.historico.every((h) => h.data >= nota.plantado), { path: ['historico'], message: 'há mudança anterior a "plantado".' })
    .refine(regaCoerente, { path: ['regado'], message: '"regado" precisa ser a data da última linha regou, podou ou merge do "historico" (ou igual a "plantado", se não houver nenhuma).' })),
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
