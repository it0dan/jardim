/** Adaptador de leitura do manifesto de áudio. Manifesto ilegível ou inválido derruba o build. */
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { ManifestoAudio } from '../../nucleo/audio.ts';

/** Testes trocam o manifesto (ver tests/entrega/vazamento.spec.ts); no uso normal, nunca defina. */
export const CAMINHO_MANIFESTO = process.env.JARDIM_AUDIO_MANIFESTO ?? 'conteudo/audio/manifesto.json';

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
