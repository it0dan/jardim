export const idiomas = ['pt', 'es'] as const;
export type Idioma = (typeof idiomas)[number];
export const idiomaPadrao: Idioma = 'pt';

/** Metadados de cada idioma: rótulo no seletor, `lang` do HTML e `hreflang`. */
export const infoIdioma: Record<Idioma, { rotulo: string; curto: string; html: string; og: string }> = {
  pt: { rotulo: 'Português', curto: 'pt', html: 'pt-BR', og: 'pt_BR' },
  es: { rotulo: 'Español', curto: 'es', html: 'es-419', og: 'es_LA' },
};

export function ehIdioma(valor: unknown): valor is Idioma {
  return typeof valor === 'string' && (idiomas as readonly string[]).includes(valor);
}
