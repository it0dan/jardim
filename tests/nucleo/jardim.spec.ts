import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { historicoDe, ordemDoJardim, porPlantado, regaCoerente } from '../../nucleo/notas';
import { faltaNoLog } from '../../nucleo/registro';
import { marcarAutoriaMd, temTrechoDaIa } from '../../nucleo/autoria';
import { resolverConexoesMd } from '../../nucleo/conexoes';
import { autoria } from '../../site/lib/markdown/autoria';
import { conexoes } from '../../site/lib/markdown/conexoes';
import { mapaDeNotas } from '../../site/lib/notas-em-disco';
import { useTraducoes } from '../../site/i18n/ui';

/**
 * Testes de unidade do jardim: não dependem das notas reais (que hoje têm regado = plantado).
 * As notas de teste ficam em tests/fixtures/notas/ e não entram no site.
 */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

const d = (s: string) => new Date(s);
const nota = (nome: string, plantado: string, regado: string) => ({ nome, plantado: d(plantado), regado: d(regado) });

test('ordem das listagens: regado mais recente primeiro; empate decide por plantado', () => {
  const notas = [
    nota('antiga-regada-hoje', '2026-01-10', '2026-12-07'),
    nota('nova-sem-rega', '2026-12-05', '2026-12-05'),
    nota('empate-plantada-antes', '2026-03-01', '2026-12-06'),
    nota('empate-plantada-depois', '2026-06-01', '2026-12-06'),
  ];
  expect(notas.toSorted(ordemDoJardim).map((n) => n.nome)).toEqual([
    'antiga-regada-hoje', 'empate-plantada-depois', 'empate-plantada-antes', 'nova-sem-rega',
  ]);
  // Anterior/próximo da série seguem plantado: regar não muda a sequência.
  expect(notas.toSorted(porPlantado).map((n) => n.nome)).toEqual([
    'nova-sem-rega', 'empate-plantada-depois', 'empate-plantada-antes', 'antiga-regada-hoje',
  ]);
});

test('git log do jardim: do mais novo para o mais antigo, com o plantio embaixo no mesmo dia', () => {
  const h = (data: string, gesto: string) => ({ data: d(data), gesto, resumo: gesto });
  const linhas = historicoDe([
    { nota: 'a', dados: { plantado: d('2026-12-01'), historico: [h('2026-12-01', 'fix'), h('2026-12-10', 'regou')] } },
    { nota: 'b', dados: { plantado: d('2026-12-05') } },
  ]);
  expect(linhas.map((l) => `${l.nota}:${l.gesto}`)).toEqual(['a:regou', 'b:plantou', 'a:fix', 'a:plantou']);
});

test('"regado" só vale com a rega registrada no historico; fix não conta como rega', () => {
  const com = (regado: string, ...historico: [string, string][]) =>
    regaCoerente({ plantado: d('2026-12-01'), regado: d(regado), historico: historico.map(([data, gesto]) => ({ data: d(data), gesto, resumo: 'x' })) });
  expect(com('2026-12-01')).toBe(true);
  expect(com('2026-12-03')).toBe(false); // mudou a data sem dizer o que mudou
  expect(com('2026-12-03', ['2026-12-03', 'podou'])).toBe(true);
  expect(com('2026-12-03', ['2026-12-03', 'fix'])).toBe(false);
  expect(com('2026-12-01', ['2026-12-03', 'fix'])).toBe(true);
  expect(com('2026-12-03', ['2026-12-03', 'regou'], ['2026-12-05', 'merge'])).toBe(false); // ficou para trás
});

test('autoria: `[!ia]` marca o trecho da IA; marca desconhecida para o build; citação comum não muda', () => {
  const plugin = autoria({ pasta: 'notas', rotulo: () => 'escrito por IA', urlExplica: (i) => `/${i}/jardim/#autoria` })({
    fileURL: pathToFileURL(resolve('notas/pt/a.md')),
  })!;
  const roda = (value: string) => {
    let novo: any;
    plugin.blockquote({ children: [{ type: 'paragraph', children: [{ type: 'text', value }] }] }, { replaceNode: (_: unknown, n: any) => (novo = n) });
    return novo;
  };
  expect(roda('[!ia]\nTexto da IA.').children[1].children).toEqual([{ type: 'text', value: 'Texto da IA.' }]);
  expect(roda('Frase do Dan sobre [!ia].')).toBeUndefined();
  expect(() => roda('[!iaa]\nTexto da IA.')).toThrow('marca desconhecida');
  expect(temTrechoDaIa('Texto.\n\n> [!ia]\n> Da IA.')).toBe(true);
  expect(temTrechoDaIa('Falo de `[!ia]` no meio.')).toBe(false);
  expect(marcarAutoriaMd('> [!IA]\n> Texto.\n\n> Outra.', 'escrito por IA')).toBe('> **Escrito por IA:**\n> Texto.\n\n> Outra.');
});

/** Roda o plugin [[slug]] sobre um texto, como se estivesse em tests/fixtures/notas/pt/citante.md. */
function resolve_(texto: string, dev = false, idioma = 'pt') {
  const plugin = conexoes({
    urlDaNota: (idioma, slug) => `/${idioma}/textos/${slug}/`,
    textoNaoPublicada: (idioma) => useTraducoes(idioma as 'pt' | 'es')('conexao.naoPublicada'),
    dev, pasta: 'tests/fixtures/notas',
  })({
    fileURL: pathToFileURL(resolve(`tests/fixtures/notas/${idioma}/${idioma === 'pt' ? 'citante' : 'abierta'}.md`)),
  });
  let partes: any[] | undefined;
  plugin!.text({ type: 'text', value: texto }, { replaceNode: (_: unknown, novas: any[]) => (partes = novas) });
  return (partes ?? []).map((p) => (p.type === 'link' ? { link: p.url, texto: p.children[0].value } : p.value));
}

test('[[slug]] sem texto próprio mostra o título da nota; com texto próprio, o texto', () => {
  expect(resolve_('Veja [[aberta]] e [[aberta|isto aqui]].')).toEqual([
    'Veja ', { link: '/pt/textos/aberta/', texto: 'Título da Aberta: com dois-pontos' }, ' e ',
    { link: '/pt/textos/aberta/', texto: 'isto aqui' }, '.',
  ]);
});

test('[[slug]] de nota não publicada vira texto simples, sem título nem slug', () => {
  const pt = resolve_('Veja [[secreta-zimbro]] e [[secreta-zimbro|apelido]].');
  expect(pt).toEqual(['Veja ', 'texto ainda não publicado', ' e ', 'apelido', '.']);
  const es = resolve_('Mira [[oculta-enebro]] y [[oculta-enebro|alias]].', false, 'es');
  expect(es).toEqual(['Mira ', 'texto todavía no publicado', ' y ', 'alias', '.']);
  expect(JSON.stringify([pt, es])).not.toMatch(/Secreto|Oculto|zimbro|enebro/);
});

test('[[slug]] de nota não publicada vira link no pnpm dev (para revisar)', () => {
  expect(resolve_('[[secreta-zimbro]]', true)).toEqual([{ link: '/pt/textos/secreta-zimbro/', texto: 'Título Secreto da Fixture' }]);
});

test('[[slug]] inexistente derruba o build com mensagem clara', () => {
  expect(() => resolve_('[[nao-existe]]')).toThrow(/\[jardim\] \[\[nao-existe\]\] em tests\/fixtures\/notas\/pt\/citante\.md: não existe o texto "nao-existe"/);
});

test('[[slug]] lê o frontmatter como YAML: comentário no publicar e # no título', () => {
  expect(resolve_('[[comentada]]')).toEqual([{ link: '/pt/textos/comentada/', texto: 'Comentada: com # no título' }]);
});

/** Roda o visitor de HTML do plugin sobre um nó, como se estivesse em tests/fixtures/notas/pt/citante.md. */
function html_(valor: string) {
  const plugin = conexoes({
    urlDaNota: (idioma, slug) => `/${idioma}/textos/${slug}/`,
    textoNaoPublicada: (idioma) => useTraducoes(idioma as 'pt' | 'es')('conexao.naoPublicada'),
    pasta: 'tests/fixtures/notas',
  })({ fileURL: pathToFileURL(resolve('tests/fixtures/notas/pt/citante.md')) });
  let resultado: string | null | undefined;
  plugin!.html({ type: 'html', value: valor }, {
    replaceNode: (_: unknown, novos: any[]) => (resultado = novos.map((n) => n.value).join('')),
    removeNode: () => (resultado = null),
  });
  return resultado;
}

test('comentário HTML some do HTML da nota; o resto do HTML fica', () => {
  expect(html_('<!-- rascunho zimbro -->')).toBeNull();
  expect(html_('<!-- várias\nlinhas -->\n')).toBeNull();
  expect(html_('<details><!-- zimbro --><summary>Ver</summary></details>')).toBe('<details><summary>Ver</summary></details>');
  expect(html_('<!-- aberto sem fim zimbro')).toBeNull();
  expect(html_('<br>')).toBeUndefined(); // sem comentário: não mexe
});

/** resolverConexoesMd sobre as notas de teste, com URLs absolutas como no índice. */
const md_ = (corpo: string, idioma = 'pt', dev = false) => resolverConexoesMd(corpo, {
  idioma, dev, notas: mapaDeNotas('tests/fixtures/notas'),
  urlDaNota: (i: string, slug: string) => `https://daniloamaral.me/${i}/textos/${slug}/`,
  textoNaoPublicada: (i: string) => useTraducoes(i as 'pt' | 'es')('conexao.naoPublicada'),
});

test('Markdown público: [[slug]] de nota pública vira link absoluto com o título ou o texto próprio', () => {
  expect(md_('Veja [[aberta]] e [[aberta|isto aqui]].')).toBe(
    'Veja [Título da Aberta: com dois-pontos](https://daniloamaral.me/pt/textos/aberta/) e [isto aqui](https://daniloamaral.me/pt/textos/aberta/).',
  );
});

test('Markdown público: [[slug]] de nota não publicada vira o aviso ou o texto próprio, sem slug nem título', () => {
  const pt = md_('Veja [[secreta-zimbro]] e [[secreta-zimbro|apelido]].');
  expect(pt).toBe('Veja texto ainda não publicado e apelido.');
  const es = md_('Mira [[oculta-enebro]].', 'es');
  expect(es).toBe('Mira texto todavía no publicado.');
  // Slug privado de outro idioma (só possível dentro de código) também vira aviso.
  expect(md_('`[[oculta-enebro]]`')).toBe('`texto ainda não publicado`');
  expect(pt + es).not.toMatch(/Secreto|Oculto|zimbro|enebro/);
});

test('Markdown público: comentários HTML somem, inclusive abertos e dentro de código', () => {
  expect(md_('antes <!-- rascunho zimbro --> depois')).toBe('antes  depois');
  expect(md_('a\n<!--\nvárias linhas zimbro\n-->\nb')).toBe('a\n\nb');
  expect(md_('```html\n<!-- zimbro -->\n```')).toBe('```html\n\n```');
  expect(md_('fim <!-- aberto zimbro')).toBe('fim ');
  // [[slug]] dentro de comentário some junto (não vira aviso nem link).
  expect(md_('<!-- [[secreta-zimbro]] -->x')).toBe('x');
});

test('Markdown público: [[slug]] inexistente fica como está; colchetes do texto são escapados', () => {
  expect(md_('Sintaxe: `[[slug]]`.')).toBe('Sintaxe: `[[slug]]`.');
  expect(md_('[[aberta|com [colchete]]')).toBe('[com \\[colchete](https://daniloamaral.me/pt/textos/aberta/)');
});

test('Markdown público no pnpm dev: nota não publicada vira link, como no site', () => {
  expect(md_('[[secreta-zimbro]]', 'pt', true)).toBe('[Título Secreto da Fixture](https://daniloamaral.me/pt/textos/secreta-zimbro/)');
});

test('trava do log: mudar texto ou estágio pede linha nova no historico, e o log só cresce', () => {
  const linha = (gesto: string, data = '2026-12-10') => ({ data: d(data), gesto, resumo: gesto });
  const antes = { titulo: 'T', descricao: 'D', estagio: 'semente', plantado: d('2026-12-01'), corpo: 'Um.\n\nDois.\n', historico: [linha('fix')] };
  const com = (mudanca: object) => faltaNoLog(antes, { ...antes, ...mudanca });

  expect(com({})).toEqual([]);
  expect(com({ corpo: 'Um.  \n\n\n\nDois.' }), 'só espaço').toEqual([]);
  expect(com({ corpo: 'Outro.' })).toEqual([expect.stringContaining('mudou texto sem linha nova')]);
  expect(com({ titulo: 'X', descricao: 'Y' })).toEqual([expect.stringContaining('mudou título, descrição')]);
  expect(com({ corpo: 'Outro.', historico: [linha('fix'), linha('regou', '2026-12-12')] })).toEqual([]);
  // Estágio pede rega de verdade.
  expect(com({ estagio: 'muda' })).toEqual([expect.stringContaining('de semente para muda')]);
  expect(com({ estagio: 'muda', historico: [linha('fix'), linha('fix')] })).toHaveLength(1);
  expect(com({ estagio: 'muda', historico: [linha('fix'), linha('regou')] })).toEqual([]);
  // Linha antiga não muda nem some; plantado nunca muda.
  expect(com({ historico: [] })).toEqual([expect.stringContaining('linha antiga')]);
  expect(com({ corpo: 'Outro.', historico: [linha('regou')] })).toEqual([expect.stringContaining('linha antiga')]);
  expect(com({ plantado: d('2026-12-02') })).toEqual([expect.stringContaining('nunca muda')]);
});
