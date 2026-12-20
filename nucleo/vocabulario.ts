/**
 * O vocabulário do jardim: idiomas, partes (galhos), pilares, estágios e as palavras do `git log`.
 * É a linguagem comum de site, API, MCP e CLI. Sem dependência nenhuma.
 */
export const idiomas = ['pt', 'es'] as const;
export type Idioma = (typeof idiomas)[number];

/** As três partes do jardim. */
export const galhos = ['raiz', 'tronco', 'broto'] as const;
export type Galho = (typeof galhos)[number];

/** Pilares da marca: nome de pasta (igual nos dois idiomas) e nome legível. */
export const pilares = {
  arquitetura: { pt: 'Arquitetura', es: 'Arquitectura', galho: 'raiz' },
  agentes: { pt: 'Agentes', es: 'Agentes', galho: 'raiz' },
  engenharia: { pt: 'Engenharia', es: 'Ingeniería', galho: 'raiz' },
  carreira: { pt: 'Carreira', es: 'Carrera', galho: 'tronco' },
  lideranca: { pt: 'Liderança', es: 'Liderazgo', galho: 'tronco' },
  tendencias: { pt: 'Tendências', es: 'Tendencias', galho: 'tronco' },
  leituras: { pt: 'Leituras', es: 'Lecturas', galho: 'broto' },
  filosofia: { pt: 'Filosofia', es: 'Filosofía', galho: 'broto' },
  reflexoes: { pt: 'Reflexões', es: 'Reflexiones', galho: 'broto' },
} as const satisfies Record<string, { pt: string; es: string; galho: Galho }>;

export type Pilar = keyof typeof pilares;

/**
 * Estágios de uma nota do jardim (do mais cru ao mais maduro).
 * "broto" não é estágio: é uma parte do jardim.
 */
export const estagios = {
  semente: { pt: 'semente', es: 'semilla', legenda: { pt: 'ideia bruta, pode mudar muito', es: 'idea en bruto, puede cambiar mucho' } },
  muda: { pt: 'muda', es: 'plántula', legenda: { pt: 'já tem forma, ainda em revisão', es: 'ya tiene forma, todavía en revisión' } },
  perene: { pt: 'perene', es: 'perenne', legenda: { pt: 'maduro, revisado quando preciso', es: 'maduro, revisado cuando hace falta' } },
} as const satisfies Record<string, { pt: string; es: string; legenda: Record<Idioma, string> }>;

export type Estagio = keyof typeof estagios;

/**
 * Palavras do `git log` do jardim (guia da marca, "O log do jardim"). `plantou` sai sozinho da data
 * `plantado`; as outras vêm do campo `historico` da nota. `mv` entra quando a pasta arquivo/ existir.
 */
export const gestos = {
  plantou: { pt: 'plantou', es: 'plantó', legenda: { pt: 'o texto nasceu', es: 'nació el texto' } },
  regou: { pt: 'regou', es: 'regó', legenda: { pt: 'o sentido mudou ou ganhou algo', es: 'cambió el sentido o ganó algo' } },
  podou: { pt: 'podou', es: 'podó', legenda: { pt: 'saiu o que sobrava ou envelheceu', es: 'salió lo que sobraba o envejeció' } },
  merge: { pt: 'merge', es: 'merge', legenda: { pt: 'dois textos viraram um', es: 'dos textos se volvieron uno' } },
  fix: { pt: 'fix', es: 'fix', legenda: { pt: 'link, vírgula ou acento', es: 'un enlace, una coma o una tilde' } },
} as const;

export type Gesto = keyof typeof gestos;

export function pilaresDo(galho: Galho): Pilar[] {
  return (Object.keys(pilares) as Pilar[]).filter((p) => pilares[p].galho === galho);
}
