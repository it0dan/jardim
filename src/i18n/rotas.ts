import type { Idioma } from './config';

/**
 * Cada página tem uma chave e um caminho por idioma.
 * Os slugs são traduzidos (sobre → sobre-mi), então o seletor de idioma
 * usa este mapa em vez de só trocar o prefixo.
 */
export const rotas = {
  inicio: { pt: '/pt/', es: '/es/' },
  sobre: { pt: '/pt/sobre/', es: '/es/sobre-mi/' },
  textos: { pt: '/pt/textos/', es: '/es/textos/' },
  history: { pt: '/pt/history/', es: '/es/history/' },
  palestras: { pt: '/pt/palestras/', es: '/es/charlas/' },
  contato: { pt: '/pt/contato/', es: '/es/contacto/' },
  privacidade: { pt: '/pt/privacidade/', es: '/es/privacidad/' },
  acessibilidade: { pt: '/pt/acessibilidade/', es: '/es/accesibilidad/' },
  jardim: { pt: '/pt/jardim/', es: '/es/jardin/' },
} as const satisfies Record<string, Record<Idioma, string>>;

export type ChaveRota = keyof typeof rotas;

export type Alternativas = Record<Idioma, string>;

export function rota(chave: ChaveRota, idioma: Idioma): string {
  return rotas[chave][idioma];
}

export function alternativasDe(chave: ChaveRota): Alternativas {
  return rotas[chave];
}

/** Itens do menu, na ordem em que aparecem. */
export const menu: ChaveRota[] = ['sobre', 'textos', 'history', 'contato'];

/** Pastas do jardim nos mapas (`tree` da home e da gaveta, `man jardim`): o menu mais a colheita. */
export const pastasDoJardim = ['sobre', 'textos', 'history', 'palestras', 'contato'] as const satisfies ChaveRota[];

/** Lista de textos de um galho (raiz/tronco/broto) ou de um pilar dentro dele. */
export function rotaTextos(idioma: Idioma, galho?: string, pilar?: string): string {
  return rotas.textos[idioma] + (galho ? `${galho}/` : '') + (pilar ? `${pilar}/` : '');
}
