/**
 * Apoio aos testes da API: o contrato lido do YAML, validação de respostas contra ele (ajv,
 * JSON Schema 2020-12) e um índice de teste pequeno, com os casos que importam.
 */
import { readFileSync } from 'node:fs';
import { parseFrontmatter } from 'astro/markdown';
import Ajv2020 from 'ajv/dist/2020.js';
import { expect } from '@playwright/test';
import { fechaIndice, type ConteudoDoIndice, type NotaPublica } from '../src/lib/jardim/esquema-indice';
import { criaApi, type Evento, type Opcoes } from '../servidor/api';

export const TEXTO_DO_CONTRATO = readFileSync('openapi/jardim.v1.yaml', 'utf8');
/** O leitor de YAML do Astro (o mesmo do frontmatter das notas): sem dependência a mais. */
export const contrato: any = parseFrontmatter(`---\n${TEXTO_DO_CONTRATO}\n---\n`).frontmatter;

export function novoAjv() {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  ajv.addFormat('uri', (s: string) => URL.canParse(s));
  ajv.addFormat('uri-reference', true);
  ajv.addFormat('date', /^\d{4}-\d{2}-\d{2}$/);
  ajv.addFormat('email', /^[^\s@]+@[^\s@]+$/);
  ajv.addFormat('media-range', true);
  return ajv;
}

const ajv = novoAjv();
ajv.addSchema({ $id: 'oas', paths: contrato.paths, components: contrato.components });
const compilados = new Map<string, ReturnType<typeof ajv.compile>>();

const ponteiro = (partes: string[]) => partes.map((p) => p.replaceAll('~', '~0').replaceAll('/', '~1')).join('/');
const resolve = (o: any): any => (o?.$ref ? resolve(o.$ref.slice(2).split('/').reduce((a: any, k: string) => a[k], contrato)) : o);

/**
 * Confere uma resposta real contra o contrato: o status está documentado para a rota, o tipo
 * de conteúdo é o declarado, o corpo valida no esquema e os cabeçalhos obrigatórios existem.
 */
export async function confere(caminho: string, resposta: Response, metodo = 'get') {
  const status = String(resposta.status);
  const operacao = contrato.paths[caminho]?.[metodo];
  expect(operacao, `rota ${caminho} no contrato`).toBeTruthy();
  const declarada = resolve(operacao.responses[status]);
  expect(declarada, `${caminho} documenta ${status}`).toBeTruthy();

  for (const [nome, cab] of Object.entries(declarada.headers ?? {})) {
    if (resolve(cab).required) expect(resposta.headers.get(nome), `${caminho} ${status}: cabeçalho ${nome}`).not.toBeNull();
  }
  const corpo = await resposta.text();
  if (!declarada.content) {
    expect(corpo, `${caminho} ${status} sem corpo`).toBe('');
    return corpo;
  }
  const tipo = (resposta.headers.get('content-type') ?? '').split(';')[0];
  expect(Object.keys(declarada.content), `${caminho} ${status}: tipo ${tipo}`).toContain(tipo);
  if (tipo.endsWith('json')) {
    const local = operacao.responses[status].$ref
      ? operacao.responses[status].$ref.slice(1) + `/content/${ponteiro([tipo])}/schema`
      : `/${ponteiro(['paths', caminho, metodo, 'responses', status, 'content', tipo, 'schema'])}`;
    const valida = compilados.get(local) ?? ajv.compile({ $ref: `oas#${local}` });
    compilados.set(local, valida);
    const ok = valida(JSON.parse(corpo));
    expect(ok, `${caminho} ${status}: ${ajv.errorsText(valida.errors)}`).toBe(true);
  }
  return corpo;
}

// ---- Índice de teste ---------------------------------------------------------------------------

export const nota = (sobre: Partial<NotaPublica> = {}): NotaPublica => {
  const idioma = sobre.idioma ?? 'pt';
  const slug = sobre.slug ?? 'uma-nota';
  return {
    idioma, slug, chave: slug, titulo: 'Uma nota', descricao: 'Descrição.', estagio: 'muda',
    plantado: '2026-11-01', regado: '2026-11-02', pilar: 'agentes', galho: 'raiz', comando: 'cat', etiquetas: ['agentes'],
    url: `https://daniloamaral.me/${idioma}/textos/${slug}/`, conteudo: 'Corpo da nota.', conexoes: [], citadoPor: [],
    ...sobre,
  };
};

/** Seis notas: ordem por regado e plantado, tradução, acentos, etiquetas e um título que só aparece no corpo de outra. */
export const notasDeTeste: NotaPublica[] = [
  nota({ slug: 'etica-dos-agentes', chave: 'etica', titulo: 'Ética dos agentes', regado: '2026-12-10', plantado: '2026-12-01', etiquetas: ['Ética', 'agentes'], conexoes: ['raiz-funda'] }),
  nota({ idioma: 'es', slug: 'etica-de-los-agentes', chave: 'etica', titulo: 'Ética de los agentes', regado: '2026-12-10', plantado: '2026-12-01' }),
  nota({ slug: 'raiz-funda', titulo: 'Raiz funda', regado: '2026-12-10', plantado: '2026-11-20', pilar: 'arquitetura', estagio: 'perene', citadoPor: ['etica-dos-agentes'] }),
  nota({ slug: 'so-no-corpo', titulo: 'Outra coisa', regado: '2026-12-05', pilar: 'reflexoes', galho: 'broto', estagio: 'semente', conteudo: 'Fala de ética só aqui, no corpo.', etiquetas: [] }),
  nota({ slug: 'carreira-longa', titulo: 'Carreira longa', regado: '2026-11-30', pilar: 'carreira', galho: 'tronco', comando: 'diff',
    audio: { url: 'https://audio.daniloamaral.me/pt/carreira-longa.mp3', duracao: 61.5, voz: 'pf_dora', sintetica: true } }),
  nota({ idioma: 'es', slug: 'sin-traduccion', chave: 'sin-traduccion', titulo: 'Sin traducción', regado: '2026-11-15', pilar: 'filosofia', galho: 'broto' }),
];

export const conteudoDeTeste = (notas = notasDeTeste): ConteudoDoIndice => ({
  versao: 1, site: 'https://daniloamaral.me/', idiomas: ['pt', 'es'],
  licenca: { conteudo: { id: 'CC-BY-4.0', url: 'https://creativecommons.org/licenses/by/4.0/' }, codigo: { id: 'MIT' }, marca: 'reservada' },
  whoami: {
    nome: 'Danilo Amaral', apelido: 'Dan', site: 'https://daniloamaral.me/', links: [],
    textos: {
      pt: { profissao: 'arquiteto', bio: 'Bio pt.', url: 'https://daniloamaral.me/pt/sobre/' },
      es: { profissao: 'arquitecto', bio: 'Bio es.', url: 'https://daniloamaral.me/es/sobre-mi/' },
    },
  },
  pilares: [
    { chave: 'agentes', galho: 'raiz', nome: { pt: 'Agentes', es: 'Agentes' }, notas: { pt: 2, es: 1 } },
    { chave: 'reflexoes', galho: 'broto', nome: { pt: 'Reflexões', es: 'Reflexiones' }, notas: { pt: 1, es: 0 } },
  ],
  notas,
  palestras: [
    { titulo: 'Antiga', evento: 'Evento A', local: 'São Paulo', data: '2025-05-01', idioma: 'pt' },
    { titulo: 'Recente', evento: 'Evento B', local: 'Online', data: '2026-10-01', idioma: 'es', slides: 'https://exemplo.org/slides' },
  ],
});

export const indiceDeTeste = (notas = notasDeTeste) => fechaIndice(conteudoDeTeste(notas), new Date('2026-12-12T00:00:00Z'));

/** API sobre o índice de teste, guardando os eventos de segurança para o teste conferir. */
export function apiDeTeste(sobre: Partial<Opcoes> = {}) {
  const eventos: Evento[] = [];
  const app = criaApi({ indice: indiceDeTeste(), contrato: TEXTO_DO_CONTRATO, registra: (e) => eventos.push(e), ...sobre });
  const pede = (caminho: string, init?: RequestInit) => app.request(`http://localhost${caminho}`, init);
  return { app, pede, eventos };
}
