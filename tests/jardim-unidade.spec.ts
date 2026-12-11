import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ordemDoJardim, porPlantado } from '../src/lib/jardim/notas.mjs';
import { conexoes } from '../src/lib/jardim/conexoes.mjs';
import { useTraducoes } from '../src/i18n/ui';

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
  plugin.text({ type: 'text', value: texto }, { replaceNode: (_: unknown, novas: any[]) => (partes = novas) });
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
  expect(pt).toEqual(['Veja ', 'nota ainda não publicada', ' e ', 'apelido', '.']);
  const es = resolve_('Mira [[oculta-enebro]] y [[oculta-enebro|alias]].', false, 'es');
  expect(es).toEqual(['Mira ', 'nota todavía no publicada', ' y ', 'alias', '.']);
  expect(JSON.stringify([pt, es])).not.toMatch(/Secreto|Oculto|zimbro|enebro/);
});

test('[[slug]] de nota não publicada vira link no pnpm dev (para revisar)', () => {
  expect(resolve_('[[secreta-zimbro]]', true)).toEqual([{ link: '/pt/textos/secreta-zimbro/', texto: 'Título Secreto da Fixture' }]);
});

test('[[slug]] inexistente derruba o build com mensagem clara', () => {
  expect(() => resolve_('[[nao-existe]]')).toThrow(/\[jardim\] \[\[nao-existe\]\] em tests\/fixtures\/notas\/pt\/citante\.md: não existe a nota "nao-existe"/);
});

test('[[slug]] lê o frontmatter como YAML: comentário no publicar e # no título', () => {
  expect(resolve_('[[comentada]]')).toEqual([{ link: '/pt/textos/comentada/', texto: 'Comentada: com # no título' }]);
});
