/**
 * Entrada estrita da API (docs/adr/0013-convencoes-da-api.md): cada rota diz que parâmetros
 * aceita; qualquer outro, repetido, vazio ou fora do domínio é recusado. A recusa traz só
 * NOMES conhecidos; o que a API não conhece vira "(desconhecido)". Nada que veio de fora é
 * ecoado na resposta nem no log.
 */
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { idiomas } from '../src/i18n/config.ts';
import { estagios, galhos, pilares } from '../src/i18n/ui.ts';

export const DESCONHECIDO = '(desconhecido)';
const NOMES = new Set(['idioma', 'pilar', 'galho', 'estagio', 'etiqueta', 'cursor', 'limite', 'q', 'slug']);
const comprimento = (s: string) => [...s].length;

export const LIMITE_PADRAO = 20;

export const esquemas = {
  idioma: z.enum(idiomas),
  pilar: z.enum(Object.keys(pilares) as [keyof typeof pilares, ...(keyof typeof pilares)[]]),
  galho: z.enum(galhos),
  estagio: z.enum(Object.keys(estagios) as [keyof typeof estagios, ...(keyof typeof estagios)[]]),
  etiqueta: z.string().refine((s) => comprimento(s) >= 1 && comprimento(s) <= 40),
  cursor: z.string().regex(/^[A-Za-z0-9_-]{1,200}$/),
  /** 1 a 50, sem zero à esquerda nem sinal. */
  limite: z.string().regex(/^(?:[1-9]|[1-4]\d|50)$/).transform(Number),
  /** De 2 a 100 caracteres depois de tirar os espaços das pontas. */
  q: z.string().transform((s) => s.trim()).refine((s) => comprimento(s) >= 2 && comprimento(s) <= 100),
  slug: z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
} as const;

type Nome = keyof typeof esquemas;
type Valores<N extends Nome> = { [K in N]?: z.output<(typeof esquemas)[K]> };
export type Resultado<N extends Nome> = { ok: true; valores: Valores<N> } | { ok: false; parametros: string[] };

const nomeSeguro = (nome: string) => (NOMES.has(nome) ? nome : DESCONHECIDO);

/** Valida a query string contra os parâmetros aceitos pela rota. */
export function lerConsulta<N extends Nome>(busca: URLSearchParams, aceitos: readonly N[], obrigatorios: readonly N[] = []): Resultado<N> {
  const recusados = new Set<string>();
  const vistos = new Map<string, string[]>();
  for (const [nome, valor] of busca) vistos.set(nome, [...(vistos.get(nome) ?? []), valor]);

  const valores: Record<string, unknown> = {};
  for (const [nome, lista] of vistos) {
    if (!(aceitos as readonly string[]).includes(nome)) { recusados.add(nomeSeguro(nome)); continue; }
    if (lista.length !== 1 || lista[0] === '') { recusados.add(nome); continue; }
    const r = esquemas[nome as N].safeParse(lista[0]);
    if (r.success) valores[nome] = r.data; else recusados.add(nome);
  }
  for (const nome of obrigatorios) if (!vistos.has(nome)) recusados.add(nome);

  return recusados.size ? { ok: false, parametros: [...recusados] } : { ok: true, valores: valores as Valores<N> };
}

/** Parâmetro de caminho válido? (idioma e slug de /api/v1/notas/{idioma}/{slug}) */
export const caminhoValido = (nome: 'idioma' | 'slug', valor: string) => esquemas[nome].safeParse(valor).success;

// ---- Cursor ----------------------------------------------------------------------------------

const Cursor = z.strictObject({
  v: z.literal(1),
  /** Começo do hash do índice: publicação nova invalida o cursor. */
  h: z.string().regex(/^[0-9a-f]{16}$/),
  /** Impressão dos filtros: o cursor só vale para a mesma pergunta. */
  f: z.string().regex(/^[0-9a-f]{16}$/),
  /** Posição do primeiro item da próxima página. */
  p: z.number().int().min(1).max(1_000_000),
});

const curto = (texto: string) => createHash('sha256').update(texto).digest('hex').slice(0, 16);
export const impressaoDoIndice = (hash: string) => hash.replace(/^sha256-/, '').slice(0, 16);
/** Filtros em ordem fixa e normalizados, para a mesma pergunta dar a mesma impressão. */
export const impressaoDosFiltros = (filtros: Record<string, string | undefined>) =>
  curto(Object.keys(filtros).sort().map((k) => `${k}=${filtros[k] ?? ''}`).join('&'));

export function codificaCursor(hashDoIndice: string, filtros: string, posicao: number): string {
  return Buffer.from(JSON.stringify({ v: 1, h: impressaoDoIndice(hashDoIndice), f: filtros, p: posicao })).toString('base64url');
}

/** Posição guardada no cursor, ou undefined se ele não vale para este índice e estes filtros. */
export function decodificaCursor(cursor: string, hashDoIndice: string, filtros: string): number | undefined {
  try {
    const r = Cursor.safeParse(JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')));
    if (!r.success || r.data.h !== impressaoDoIndice(hashDoIndice) || r.data.f !== filtros) return undefined;
    return r.data.p;
  } catch {
    return undefined;
  }
}
