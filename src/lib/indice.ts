import type { Idioma } from '@/i18n/config';
import { pastasDoJardim, rota, rotaTextos, type ChaveRota } from '@/i18n/rotas';
import { galhos, nomesRotas, pilares, pilaresDo } from '@/i18n/ui';
import { textosEm, urlDo, slugDo } from './textos';

export interface ItemPagina { nome: string; titulo: string; url: string }
export interface ItemTexto { titulo: string; descricao: string; url: string; pilar: string; slug: string }
export interface Indice { paginas: ItemPagina[]; textos: ItemTexto[] }

/** Índice leve (páginas e títulos) para a paleta de comandos. A busca em texto completo vem do Pagefind. */
export async function montaIndice(idioma: Idioma): Promise<Indice> {
  const paginas: ItemPagina[] = [
    { nome: '~', titulo: nomesRotas.inicio[idioma].menu, url: rota('inicio', idioma) },
    ...([...pastasDoJardim, 'jardim', 'privacidade', 'acessibilidade'] as ChaveRota[]).map((chave) => ({ nome: nomesRotas[chave][idioma].pasta, titulo: nomesRotas[chave][idioma].menu, url: rota(chave, idioma) })),
    ...galhos.map((g) => ({ nome: `textos/${g}`, titulo: g, url: rotaTextos(idioma, g) })),
    ...galhos.flatMap((g) => pilaresDo(g).map((p) => ({ nome: `textos/${g}/${p}`, titulo: pilares[p][idioma], url: rotaTextos(idioma, g, p) }))),
  ];
  const textos = (await textosEm(idioma)).map((t) => ({
    titulo: t.data.titulo,
    descricao: t.data.descricao,
    url: urlDo(t),
    pilar: t.data.pilar,
    slug: slugDo(t),
  }));
  return { paginas, textos };
}
