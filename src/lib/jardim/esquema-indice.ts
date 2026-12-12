/**
 * Contrato do Índice público (`/jardim.v1.json`): a única fonte de dados de API, MCP e CLI
 * (docs/adr/0005-indice-publico-como-unica-fonte.md).
 *
 * Objetos estritos: campo que não está aqui (por exemplo `publicar` ou o caminho do arquivo)
 * derruba o build em vez de sair. Este módulo não depende de `astro:content`, para os testes
 * e o servidor poderem importá-lo.
 */
import { createHash } from 'node:crypto';
// zod direto e caminhos relativos com extensão: o servidor (Node, sem Astro) importa este módulo.
import { z } from 'zod';
import { idiomas } from '../../i18n/config.ts';
import { estagios, galhos, pilares } from '../../i18n/ui.ts';

export const VERSAO_INDICE = 1;

const chaves = <T extends Record<string, unknown>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const Idioma = z.enum(idiomas);
const Data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'data no formato AAAA-MM-DD');
const Slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug em minúsculas com hífens');
const Url = z.url({ protocol: /^https$/ });
const PorIdioma = <T extends z.ZodType>(t: T) => z.strictObject({ pt: t, es: t });

export const AudioPublico = z.strictObject({
  url: Url,
  /** Segundos. */
  duracao: z.number().positive(),
  voz: z.string(),
  sintetica: z.literal(true),
});

export const NotaPublica = z.strictObject({
  idioma: Idioma,
  slug: Slug,
  /** Liga as traduções: mesma chave em pt e es. */
  chave: z.string().min(1),
  titulo: z.string().min(1),
  descricao: z.string(),
  estagio: z.enum(chaves(estagios)),
  plantado: Data,
  regado: Data,
  pilar: z.enum(chaves(pilares)),
  galho: z.enum(galhos),
  comando: z.string().min(1),
  etiquetas: z.array(z.string()).max(3),
  url: Url,
  /** Markdown com [[slug]] já resolvido e sem comentários HTML (resolverConexoesMd). */
  conteudo: z.string(),
  /** Slugs (mesmo idioma) de notas públicas que esta cita. */
  conexoes: z.array(Slug),
  /** Slugs (mesmo idioma) de notas públicas que citam esta. */
  citadoPor: z.array(Slug),
  audio: AudioPublico.optional(),
});

export const PilarPublico = z.strictObject({
  chave: z.enum(chaves(pilares)),
  galho: z.enum(galhos),
  nome: PorIdioma(z.string()),
  /** Quantas notas públicas há no pilar, por idioma. */
  notas: PorIdioma(z.number().int().nonnegative()),
});

export const PalestraPublica = z.strictObject({
  titulo: z.string(),
  evento: z.string(),
  local: z.string(),
  data: Data,
  idioma: z.enum(['pt', 'es', 'en']),
  slides: Url.optional(),
  video: Url.optional(),
});

export const Whoami = z.strictObject({
  nome: z.string(),
  apelido: z.string(),
  site: Url,
  textos: PorIdioma(z.strictObject({ profissao: z.string(), bio: z.string(), url: Url })),
  /** Só links reais: os que ainda são TODO em src/lib/redes.ts ficam de fora. */
  links: z.array(z.strictObject({ nome: z.string(), rotulo: z.string(), href: z.string() })),
});

export const Licenca = z.strictObject({
  conteudo: z.strictObject({ id: z.literal('CC-BY-4.0'), url: Url }),
  codigo: z.strictObject({ id: z.literal('MIT') }),
  /** Nome e logo arq: fora da licença do conteúdo (docs/adr/0011-licenca.md). */
  marca: z.string(),
});

export const IndicePublico = z.strictObject({
  versao: z.literal(VERSAO_INDICE),
  geradoEm: z.iso.datetime(),
  /** SHA-256 de tudo menos `geradoEm` e o próprio hash: muda só quando o conteúdo muda. */
  hash: z.string().regex(/^sha256-[0-9a-f]{64}$/),
  site: Url,
  idiomas: z.array(Idioma),
  licenca: Licenca,
  whoami: Whoami,
  pilares: z.array(PilarPublico),
  notas: z.array(NotaPublica),
  palestras: z.array(PalestraPublica),
});

export type NotaPublica = z.infer<typeof NotaPublica>;
export type IndicePublico = z.infer<typeof IndicePublico>;
export type ConteudoDoIndice = Omit<IndicePublico, 'geradoEm' | 'hash'>;

/** JSON com as chaves em ordem alfabética: o mesmo conteúdo dá sempre o mesmo texto. */
function canonico(valor: unknown): string {
  if (Array.isArray(valor)) return `[${valor.map(canonico).join(',')}]`;
  if (valor && typeof valor === 'object') {
    const pares = Object.entries(valor).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${pares.map(([k, v]) => `${JSON.stringify(k)}:${canonico(v)}`).join(',')}}`;
  }
  return JSON.stringify(valor);
}

/**
 * Hash do conteúdo público (tudo menos `geradoEm` e `hash`). Calculado só sobre o que sai,
 * então não permite inferir notas privadas.
 */
export function hashDoIndice(indice: ConteudoDoIndice | IndicePublico): string {
  const { geradoEm: _g, hash: _h, ...conteudo } = indice as IndicePublico;
  return `sha256-${createHash('sha256').update(canonico(conteudo)).digest('hex')}`;
}

/** Fecha o índice: carimba data e hash e valida contra o esquema. Inválido derruba o build. */
export function fechaIndice(conteudo: ConteudoDoIndice, geradoEm = new Date()): IndicePublico {
  const { geradoEm: _g, hash: _h, ...resto } = conteudo as IndicePublico; // nunca entram de fora
  return IndicePublico.parse({ ...resto, geradoEm: geradoEm.toISOString(), hash: hashDoIndice(resto) });
}
