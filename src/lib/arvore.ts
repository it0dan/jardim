import type { Idioma } from '@/i18n/config';
import { rotaTextos } from '@/i18n/rotas';
import { galhos, pilaresDo, type Pilar } from '@/i18n/ui';

/** Um nó da saída de `tree` (componente Arvore). */
export interface NoDaArvore {
  nome: string;
  nota?: string;
  href?: string;
  /** Página atual: ganha aria-current e uma folha. */
  atual?: boolean;
  /** Presente (mesmo vazio) = pasta, mostrada com "/" no fim. */
  filhos?: NoDaArvore[];
}

/**
 * A árvore de textos/: galhos (raiz, tronco, broto) com seus pilares.
 * `aqui` marca a página atual; `contagem` mostra quantas notas há em cada pilar.
 * Usada pela gaveta (mapa do site) e pela sidebar de Textos.
 */
export function arvoreDosTextos(idioma: Idioma, aqui: string, contagem?: Record<Pilar, number>): NoDaArvore[] {
  return galhos.map((galho) => ({
    nome: galho,
    href: rotaTextos(idioma, galho),
    atual: aqui === rotaTextos(idioma, galho),
    filhos: pilaresDo(galho).map((pilar) => ({
      nome: pilar,
      nota: contagem ? String(contagem[pilar]) : undefined,
      href: rotaTextos(idioma, galho, pilar),
      atual: aqui === rotaTextos(idioma, galho, pilar),
    })),
  }));
}
