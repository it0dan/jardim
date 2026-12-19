import { idiomas, type Idioma } from '../../nucleo/vocabulario.ts';

export { idiomas, type Idioma };

/** Metadados de cada idioma: rótulo no seletor, `lang` do HTML e `hreflang`, locale do og e do terminal (LANG=…). */
export const infoIdioma: Record<Idioma, { rotulo: string; curto: string; html: string; og: string; terminal: string }> = {
  pt: { rotulo: 'Português', curto: 'pt', html: 'pt-BR', og: 'pt_BR', terminal: 'pt_BR' },
  es: { rotulo: 'Español', curto: 'es', html: 'es-419', og: 'es_LA', terminal: 'es_419' },
};
