/**
 * Regras de uma nota: o que é publicado, em que ordem aparece, o que conta como rega e quem cita quem.
 * Funções puras: não leem arquivo nem conhecem o Astro (a leitura fica em site/lib/notas-em-disco.ts).
 * Um lugar só para decidir o que é publicado.
 */
import type { Gesto } from './vocabulario.ts';

type Publicavel = { publicar?: boolean };
type Datas = { plantado: Date; regado: Date };
export type Mudanca = { data: Date; gesto: string; resumo: string };

/** O que basta saber de uma nota para resolver [[conexões]]. */
export type NotaCitavel = { idioma: string; slug: string; titulo: string; publicar: boolean };
/** Chave "idioma/slug". */
export type MapaDeNotas = Map<string, NotaCitavel>;

/**
 * Entra no site? No build, só com `publicar: true`.
 * No `pnpm dev`, as não publicadas aparecem (com selo) para revisão.
 */
export function visivel(dados: Publicavel, dev = false): boolean {
  return dev || dados.publicar === true;
}

export function publicada(dados: Publicavel): boolean {
  return dados.publicar === true;
}

/** Do regado mais recente para o mais antigo. */
export function porRegado(a: Pick<Datas, 'regado'>, b: Pick<Datas, 'regado'>): number {
  return b.regado.valueOf() - a.regado.valueOf();
}

/** Do plantado mais recente para o mais antigo (sequência da série). */
export function porPlantado(a: Pick<Datas, 'plantado'>, b: Pick<Datas, 'plantado'>): number {
  return b.plantado.valueOf() - a.plantado.valueOf();
}

/** Ordem das listagens (Textos e home): regado; no empate, plantado. Recebe os dados (frontmatter). */
export function ordemDoJardim(a: Datas, b: Datas): number {
  return porRegado(a, b) || porPlantado(a, b);
}

/** Só estes contam como rega; `fix` arruma a nota sem mudar o sentido. */
const REGAS: readonly string[] = ['regou', 'podou', 'merge'] satisfies Gesto[];

/** `regado` é a data da última rega registrada no `historico`; sem rega, é a do plantio. */
export function regaCoerente(dados: Datas & { historico?: Mudanca[] }): boolean {
  const regas = (dados.historico ?? []).filter((h) => REGAS.includes(h.gesto)).map((h) => h.data.valueOf());
  return dados.regado.valueOf() === (regas.length ? Math.max(...regas) : dados.plantado.valueOf());
}

/**
 * O `git log` do jardim: o plantio e cada linha do `historico`, da mudança mais nova para a mais antiga.
 * No mesmo dia, a linha escrita por último vem primeiro, e o plantio fica embaixo.
 * Recebe só notas visíveis (quem chama filtra), então nada de nota privada entra aqui.
 */
export function historicoDe<T>(notas: { nota: T; dados: { plantado: Date; historico?: Mudanca[] } }[]) {
  return notas
    .flatMap(({ nota, dados }) => [
      { nota, data: dados.plantado, gesto: 'plantou', resumo: undefined as string | undefined, ordem: 0 },
      ...(dados.historico ?? []).map((h, i) => ({ nota, ...h, ordem: i + 1 })),
    ])
    .sort((a, b) => b.data.valueOf() - a.data.valueOf() || b.ordem - a.ordem);
}

/** `[[slug]]` ou `[[slug|texto do link]]`. Grupo 1 = slug, grupo 2 = texto. */
export const CONEXAO = /\[\[([^\]|\n]+?)(?:\|([^\]\n]+?))?\]\]/g;

/** Slugs citados num corpo de Markdown (sem repetir). */
export function conexoesDe(corpo: string | undefined): string[] {
  return [...new Set([...(corpo ?? '').matchAll(CONEXAO)].map((m) => m[1].trim()))];
}
