/**
 * Áudio das notas (passo 6, ADRs 0006 e 0021): o build lê o manifesto (conteudo/audio/manifesto.json),
 * que `scripts/audio/gerar.py` atualiza, e põe `audio` na Nota pública cujo texto tem áudio pronto.
 *
 * A chave do manifesto é o hash do texto público (idioma, título e conteúdo do índice), igual ao
 * `hash_do_texto` de scripts/audio/texto.py. Sem slug: só nota pública é procurada, e entrada
 * que não bate com nenhuma nota pública simplesmente não sai (nem no índice, nem na página).
 * A leitura do arquivo fica em site/lib/manifesto-audio.ts.
 */
import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { NotaPublica } from './indice.ts';

type AudioPublico = NonNullable<NotaPublica['audio']>;

export const PREFIXO_HASH_AUDIO = 'jardim-audio-v1';
/** A CSP do site (`media-src` em astro.config.mjs) libera só esta origem. */
export const BASE_AUDIO = 'https://audio.daniloamaral.me/';

export function hashDoTexto(idioma: string, titulo: string, conteudo: string): string {
  return createHash('sha256').update(`${PREFIXO_HASH_AUDIO}\n${idioma}\n${titulo}\n${conteudo}`, 'utf8').digest('hex');
}

const Hex64 = z.string().regex(/^[0-9a-f]{64}$/);

export const EntradaAudio = z
  .strictObject({
    objeto: z.string().regex(/^textos\/[0-9a-f]{64}\.mp3$/),
    sha256: Hex64,
    bytes: z.number().int().positive(),
    duracao: z.number().positive(),
    voz: z.string().min(1),
    receita: z.string().regex(/^(pt|es)-\d+$/),
  })
  .refine((e) => e.objeto === `textos/${e.sha256}.mp3`, 'o nome do objeto é o SHA-256 do MP3');

export const ManifestoAudio = z.strictObject({
  versao: z.literal(1),
  base: z.literal(BASE_AUDIO),
  textos: z.record(Hex64, EntradaAudio),
});
export type ManifestoAudio = z.infer<typeof ManifestoAudio>;

/** O áudio da nota, se o texto público dela tiver áudio no manifesto. */
export function audioDa(
  manifesto: ManifestoAudio,
  nota: { idioma: string; titulo: string; conteudo: string },
): AudioPublico | undefined {
  const e = manifesto.textos[hashDoTexto(nota.idioma, nota.titulo, nota.conteudo)];
  if (!e) return undefined;
  return { url: new URL(e.objeto, manifesto.base).href, duracao: e.duracao, voz: e.voz, sintetica: true };
}
