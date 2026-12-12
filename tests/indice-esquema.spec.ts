import { test, expect } from '@playwright/test';
import { fechaIndice, hashDoIndice, IndicePublico, type ConteudoDoIndice, type NotaPublica } from '../src/lib/jardim/esquema-indice';

/** Esquema do Índice público (jardim.v1.json): o contrato que API, MCP e CLI vão consumir. Sem build. */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

const nota: NotaPublica = {
  idioma: 'pt', slug: 'uma-nota', chave: 'uma', titulo: 'Uma nota', descricao: 'Descrição.', estagio: 'semente',
  plantado: '2026-12-01', regado: '2026-12-03', pilar: 'agentes', galho: 'raiz', comando: 'cat', etiquetas: ['mcp'],
  url: 'https://daniloamaral.me/pt/textos/uma-nota/', conteudo: 'Texto.', conexoes: [], citadoPor: [],
};

const base = (): ConteudoDoIndice => structuredClone<ConteudoDoIndice>({
  versao: 1,
  site: 'https://daniloamaral.me/',
  idiomas: ['pt', 'es'],
  licenca: { conteudo: { id: 'CC-BY-4.0', url: 'https://creativecommons.org/licenses/by/4.0/' }, codigo: { id: 'MIT' }, marca: 'reservada' },
  whoami: {
    nome: 'Danilo Amaral', apelido: 'Dan', site: 'https://daniloamaral.me/',
    textos: {
      pt: { profissao: 'p', bio: 'b', url: 'https://daniloamaral.me/pt/sobre/' },
      es: { profissao: 'p', bio: 'b', url: 'https://daniloamaral.me/es/sobre-mi/' },
    },
    links: [],
  },
  pilares: [{ chave: 'agentes', galho: 'raiz', nome: { pt: 'Agentes', es: 'Agentes' }, notas: { pt: 1, es: 0 } }],
  notas: [nota],
  palestras: [{ titulo: 't', evento: 'e', local: 'l', data: '2026-11-20', idioma: 'pt' }],
});

test('índice válido fecha com data e hash e passa no esquema', () => {
  const indice = fechaIndice(base(), new Date('2026-12-12T10:00:00Z'));
  expect(indice.geradoEm).toBe('2026-12-12T10:00:00.000Z');
  expect(indice.hash).toMatch(/^sha256-[0-9a-f]{64}$/);
  expect(IndicePublico.safeParse(indice).success).toBe(true);
});

test('campo fora do contrato derruba (publicar, caminho do arquivo, corpo cru)', () => {
  for (const extra of [{ publicar: false }, { arquivo: 'src/content/textos/pt/uma-nota.md' }, { body: '[[secreta]]' }]) {
    const c = base();
    c.notas = [{ ...nota, ...extra } as never];
    expect(() => fechaIndice(c), JSON.stringify(extra)).toThrow();
  }
  const raiz = { ...base(), rascunhos: [] } as ConteudoDoIndice;
  expect(() => fechaIndice(raiz)).toThrow();
});

test('valores fora do domínio derrubam: estágio, pilar, data, slug, URL sem https', () => {
  const casos: Record<string, string>[] = [
    { estagio: 'broto' }, { pilar: 'inexistente' }, { plantado: '01/12/2026' },
    { slug: 'Com Espaço' }, { url: 'http://daniloamaral.me/pt/textos/uma-nota/' },
  ];
  for (const caso of casos) {
    const c = base();
    c.notas = [{ ...nota, ...caso } as never];
    expect(() => fechaIndice(c), JSON.stringify(caso)).toThrow();
  }
});

test('áudio, quando existir, precisa se declarar voz sintética', () => {
  const c = base();
  c.notas = [{ ...nota, audio: { url: 'https://audio.daniloamaral.me/a.mp3', duracao: 61, voz: 'pf_dora', sintetica: false } } as never];
  expect(() => fechaIndice(c)).toThrow();
  c.notas = [{ ...nota, audio: { url: 'https://audio.daniloamaral.me/a.mp3', duracao: 61, voz: 'pf_dora', sintetica: true } } as never];
  expect(() => fechaIndice(c)).not.toThrow();
});

test('hash: igual para o mesmo conteúdo (em qualquer ordem de chaves e hora), diferente se o conteúdo muda', () => {
  const a = fechaIndice(base(), new Date('2026-12-12T10:00:00Z'));
  const b = fechaIndice(base(), new Date('2027-01-01T00:00:00Z'));
  expect(b.hash).toBe(a.hash);

  const reordenado = Object.fromEntries(Object.entries(base()).reverse()) as ConteudoDoIndice;
  expect(hashDoIndice(reordenado)).toBe(a.hash);
  expect(hashDoIndice(a)).toBe(a.hash); // ignora geradoEm e o próprio hash

  const mudou = base();
  mudou.notas = [{ ...nota, titulo: 'Outro título' }];
  expect(fechaIndice(mudou).hash).not.toBe(a.hash);
});
