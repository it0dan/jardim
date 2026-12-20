import { getCollection, type CollectionEntry } from 'astro:content';
import { idiomas, type Idioma } from '@/i18n/config';
import { rota, type Alternativas } from '@/i18n/rotas';
import { galhos, pilares, pilaresDo, type Galho, type Pilar } from '@/i18n/ui';
import { conexoesDe, historicoDe, ordemDoJardim, porPlantado, porRegado, visivel } from '@nucleo/notas';

export type Texto = CollectionEntry<'textos'>;

export function idiomaDo(texto: Texto): Idioma {
  return texto.id.split('/')[0] as Idioma;
}

export function slugDo(texto: Texto): string {
  return texto.id.split('/').slice(1).join('-');
}

export function urlDo(texto: Texto): string {
  return `${rota('textos', idiomaDo(texto))}${slugDo(texto)}/`;
}

export function galhoDo(texto: Texto): Galho {
  return pilares[texto.data.pilar].galho;
}

/** Minutos de leitura (≈ 220 palavras por minuto). */
export function minutosDeLeitura(texto: Texto): number {
  const palavras = (texto.body ?? '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(palavras / 220));
}

/**
 * Notas visíveis de um idioma, da regada (revisada) mais recente para a mais antiga;
 * no empate, a plantada mais recente primeiro. É a ordem das listagens de Textos e da home.
 * Todas as listagens, rotas, índice da busca e imagens OG partem daqui (filtro em nucleo/notas.ts).
 * No build: só `publicar: true`. No `pnpm dev`: todas, para revisar.
 */
export async function textosEm(idioma: Idioma): Promise<Texto[]> {
  const todos = await getCollection('textos', (t) => idiomaDo(t) === idioma && visivel(t.data, import.meta.env.DEV));
  return todos.sort((a, b) => ordemDoJardim(a.data, b.data));
}

/** URL de cada idioma para este texto: a tradução (mesma `chave`) ou, sem ela, a lista de textos. */
export async function alternativasDo(texto: Texto): Promise<Alternativas> {
  const todos = await getCollection('textos', (t) => t.data.chave === texto.data.chave && visivel(t.data, import.meta.env.DEV));
  return Object.fromEntries(
    idiomas.map((id) => {
      const traducao = todos.find((t) => idiomaDo(t) === id);
      return [id, traducao ? urlDo(traducao) : rota('textos', id)];
    }),
  ) as Alternativas;
}

/**
 * Anterior (mais antigo) e próximo (mais novo) dentro do mesmo pilar.
 * Segue `plantado`, a sequência da série; regar uma nota não muda a ordem de leitura.
 */
export async function vizinhosDo(texto: Texto): Promise<{ anterior?: Texto; proximo?: Texto }> {
  const doPilar = (await textosEm(idiomaDo(texto))).filter((t) => t.data.pilar === texto.data.pilar).sort((a, b) => porPlantado(a.data, b.data));
  const i = doPilar.findIndex((t) => t.id === texto.id);
  return { proximo: doPilar[i - 1], anterior: doPilar[i + 1] };
}

/** As `n` notas regadas (revisadas) mais recentemente: o que está vivo no jardim. */
export async function regadosPorUltimo(idioma: Idioma, n = 3): Promise<Texto[]> {
  return (await textosEm(idioma)).slice(0, n);
}

/**
 * Backlinks: notas visíveis do mesmo idioma que citam esta com [[slug]], regadas por último primeiro.
 * Calculado no build a partir do corpo das notas; nunca escrito à mão.
 * Como parte de textosEm, uma nota não publicada nunca aparece aqui (nem o título dela).
 */
export async function citadoPor(texto: Texto): Promise<Texto[]> {
  const slug = slugDo(texto);
  const notas = await textosEm(idiomaDo(texto));
  return notas
    .filter((n) => n.id !== texto.id && conexoesDe(n.body).includes(slug))
    .sort((a, b) => porRegado(a.data, b.data));
}

/** Atualizações do jardim (`git log`), da mais nova para a mais antiga. Parte de textosEm: só notas visíveis. */
export async function atualizacoes(idioma: Idioma, limite?: number) {
  const history = historicoDe((await textosEm(idioma)).map((nota) => ({ nota, dados: nota.data })));
  return limite ? history.slice(0, limite) : history;
}

/** O `git log` de um texto só. A última linha é sempre o plantio. */
export function historicoDo(texto: Texto) {
  return historicoDe([{ nota: texto, dados: texto.data }]);
}

/** Quantos textos há em cada pilar (para a árvore da sidebar). */
export async function contagemPorPilar(idioma: Idioma): Promise<Record<Pilar, number>> {
  const textos = await textosEm(idioma);
  const contagem = Object.fromEntries(Object.keys(pilares).map((p) => [p, 0])) as Record<Pilar, number>;
  for (const t of textos) contagem[t.data.pilar]++;
  return contagem;
}

export async function caminhosDosTextos(idioma: Idioma) {
  const textos = await textosEm(idioma);
  return textos.map((texto) => ({ params: { slug: slugDo(texto) }, props: { texto } }));
}

export function caminhosDosGalhos() {
  return galhos.map((galho) => ({ params: { galho } }));
}

export function caminhosDosPilares() {
  return galhos.flatMap((galho) => pilaresDo(galho).map((pilar) => ({ params: { galho, pilar } })));
}
