/**
 * Áudio das notas (passo 6, ADRs 0006 e 0021): o build lê `audio/manifesto.json`, que o script
 * `scripts/audio/gerar.py` atualiza, e põe `audio` na Nota pública cujo texto tem áudio pronto.
 *
 * A chave do manifesto é o hash do texto público (idioma, título e conteúdo do índice), igual ao
 * `hash_do_texto` de scripts/audio/texto.py. Sem slug: só nota pública é procurada, e entrada
 * que não bate com nenhuma nota pública simplesmente não sai (nem no índice, nem na página).
 * Sem `astro:content`: o servidor e os testes também importam.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import type { NotaPublica } from './esquema-indice.ts';

type AudioPublico = NonNullable<NotaPublica['audio']>;

export const PREFIXO_HASH_AUDIO = 'jardim-audio-v1';
/** A CSP do site (`media-src` em astro.config.mjs) libera só esta origem. */
export const BASE_AUDIO = 'https://audio.daniloamaral.me/';
/** Testes trocam o manifesto (ver tests/vazamento.spec.ts); no uso normal, nunca defina. */
export const CAMINHO_MANIFESTO = process.env.JARDIM_AUDIO_MANIFESTO ?? 'audio/manifesto.json';

export function hashDoTexto(idioma: string, titulo: string, conteudo: string): string {
  return createHash('sha256').update(`${PREFIXO_HASH_AUDIO}\n${idioma}\n${titulo}\n${conteudo}`, 'utf8').digest('hex');
}

const Hex64 = z.string().regex(/^[0-9a-f]{64}$/);

export const EntradaAudio = z
  .strictObject({
    objeto: z.string().regex(/^notas\/[0-9a-f]{64}\.mp3$/),
    sha256: Hex64,
    bytes: z.number().int().positive(),
    duracao: z.number().positive(),
    voz: z.string().min(1),
    receita: z.string().regex(/^(pt|es)-\d+$/),
  })
  .refine((e) => e.objeto === `notas/${e.sha256}.mp3`, 'o nome do objeto é o SHA-256 do MP3');

export const ManifestoAudio = z.strictObject({
  versao: z.literal(1),
  base: z.literal(BASE_AUDIO),
  notas: z.record(Hex64, EntradaAudio),
});
export type ManifestoAudio = z.infer<typeof ManifestoAudio>;

export function carregaManifesto(caminho = CAMINHO_MANIFESTO): ManifestoAudio {
  let bruto: unknown;
  try {
    bruto = JSON.parse(readFileSync(caminho, 'utf8'));
  } catch (e) {
    throw new Error(`[jardim] manifesto de áudio ilegível em ${caminho}: ${(e as Error).message}`);
  }
  const r = ManifestoAudio.safeParse(bruto);
  if (!r.success) throw new Error(`[jardim] manifesto de áudio inválido em ${caminho}: ${z.prettifyError(r.error)}`);
  return r.data;
}

/** O áudio da nota, se o texto público dela tiver áudio no manifesto. */
export function audioDa(
  manifesto: ManifestoAudio,
  nota: { idioma: string; titulo: string; conteudo: string },
): AudioPublico | undefined {
  const e = manifesto.notas[hashDoTexto(nota.idioma, nota.titulo, nota.conteudo)];
  if (!e) return undefined;
  return { url: new URL(e.objeto, manifesto.base).href, duracao: e.duracao, voz: e.voz, sintetica: true };
}
