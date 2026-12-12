import { test, expect } from '@playwright/test';
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { lerNota, publicada } from '../src/lib/jardim/notas.mjs';
import { hashDoIndice, IndicePublico } from '../src/lib/jardim/esquema-indice';
import { criaApi, type Evento } from '../servidor/api';
import { carregaIndice } from '../servidor/indice';
import { criaLimitador } from '../servidor/limites';

/**
 * Nota com `publicar: false` não pode vazar em nenhuma saída do build.
 *
 * Gera o site inteiro com as notas de teste de tests/fixtures/notas/ (pt e es, com notas
 * privadas que citam e são citadas, e uma tradução privada de nota pública) numa pasta
 * separada, e procura título, descrição, etiquetas, corpo, URL e slug de cada nota privada
 * em todos os arquivos: conteúdo (com o índice do Pagefind descomprimido) e nomes de arquivo.
 */
const NOTAS = 'tests/fixtures/notas';
const SAIDA = 'dist-vazamento';
/** Texto de um comentário HTML numa nota pública de teste (pt/aberta.md): rascunho nunca sai. */
const COMENTARIO = 'lembrete-comentario-zimbro';

// O segundo teste lê o que o primeiro gerou.
test.describe.configure({ mode: 'serial' });

type Nota = { idioma: string; slug: string; titulo: string; descricao: string; etiquetas: string[]; corpo: string; publicar: boolean };

function notasDeTeste(): Nota[] {
  return readdirSync(NOTAS).flatMap((idioma) =>
    readdirSync(join(NOTAS, idioma)).filter((f) => f.endsWith('.md')).map((f) => {
      const { frontmatter: fm, content } = lerNota(join(NOTAS, idioma, f));
      return {
        idioma, slug: f.replace(/\.md$/, ''), titulo: String(fm.titulo), descricao: String(fm.descricao),
        etiquetas: (fm.etiquetas ?? []).map(String),
        corpo: content.trim().split(/[.!?]/)[0], publicar: publicada(fm),
      };
    }));
}

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? arquivos(p) : [p];
  });
}

/** Texto de um arquivo da saída; o que vier em gzip (índice do Pagefind) é descomprimido. */
function conteudo(arquivo: string): string {
  const bruto = readFileSync(arquivo);
  if (bruto[0] === 0x1f && bruto[1] === 0x8b) return gunzipSync(bruto).toString('utf8');
  return bruto.toString('utf8');
}

test('nenhuma nota com publicar: false vaza na saída do build (notas de teste, pt e es)', async ({}, info) => {
  test.skip(info.project.name !== 'desktop', 'gera o site uma vez só');
  test.setTimeout(300_000);

  const notas = notasDeTeste();
  const privadas = notas.filter((n) => !n.publicar);
  // Sem nota privada não há o que testar: isso é falha, não sucesso.
  for (const idioma of ['pt', 'es']) {
    expect(privadas.filter((n) => n.idioma === idioma).length, `nota privada de teste em ${idioma}`).toBeGreaterThan(0);
  }

  rmSync(SAIDA, { recursive: true, force: true });
  execSync(`pnpm exec astro build --force && node scripts/og.mjs && pnpm exec pagefind --site ${SAIDA}`, {
    env: { ...process.env, JARDIM_NOTAS: NOTAS, JARDIM_SAIDA: SAIDA }, stdio: 'pipe',
  });

  const saida = arquivos(SAIDA).map((f) => ({ nome: relative(SAIDA, f), texto: /\.(png|jpe?g|webp|avif|woff2?|ico)$/.test(f) ? '' : conteudo(f) }));
  const tudo = (agulha: string) => saida.filter((f) => f.nome.includes(agulha) || f.texto.includes(agulha)).map((f) => f.nome);

  // As saídas para agentes e leitores de feed existem (senão a varredura não as cobriria).
  const nomes = new Set(saida.map((f) => f.nome));
  for (const arquivo of ['jardim.v1.json', 'llms.txt', 'pt/llms-full.txt', 'es/llms-full.txt', 'pt/feed.xml', 'es/feed.xml', 'robots.txt', 'pt/textos/aberta.md', 'es/textos/abierta.md']) {
    expect(nomes.has(arquivo), `${arquivo} gerado`).toBe(true);
  }

  // O build usou mesmo as notas de teste (senão "não vazou" não provaria nada).
  for (const n of notas.filter((n) => n.publicar)) expect(tudo(n.titulo), `nota pública ${n.idioma}/${n.slug} no build`).not.toEqual([]);

  for (const n of privadas) {
    const rotulo = `${n.idioma}/${n.slug}`;
    const procurar = { título: n.titulo, descrição: n.descricao, corpo: n.corpo, URL: `/${n.idioma}/textos/${n.slug}/`, slug: n.slug, ...Object.fromEntries(n.etiquetas.map((e, i) => [`etiqueta ${i + 1}`, e])) };
    for (const [o_que, agulha] of Object.entries(procurar)) {
      expect.soft(tudo(agulha), `${o_que} de ${rotulo} ("${agulha}")`).toEqual([]);
    }
  }

  // Comentário HTML de nota pública (rascunho) não sai em nenhum arquivo.
  expect.soft(tudo(COMENTARIO), 'comentário HTML da nota pública').toEqual([]);

  // [[slug]] para nota privada vira o aviso, nunca o título ou o slug.
  expect.soft(tudo('nota ainda não publicada'), '[[slug]] privado em pt').not.toEqual([]);
  expect.soft(tudo('nota todavía no publicada'), '[[slug]] privado em es').not.toEqual([]);
});

test('índice público (jardim.v1.json) das notas de teste: só notas públicas, conexões públicas e contagens do público', async ({}, info) => {
  test.skip(info.project.name !== 'desktop', 'lê a saída do teste anterior');

  const notas = notasDeTeste();
  const publicas = notas.filter((n) => n.publicar);
  const privadas = notas.filter((n) => !n.publicar);
  const indice = IndicePublico.parse(JSON.parse(readFileSync(join(SAIDA, 'jardim.v1.json'), 'utf8')));

  // Exatamente as públicas, nos dois idiomas.
  const chave = (n: { idioma: string; slug: string }) => `${n.idioma}/${n.slug}`;
  expect(indice.notas.map(chave).sort()).toEqual(publicas.map(chave).sort());

  const segredos = privadas.flatMap((n) => [n.slug, n.titulo, n.descricao, n.corpo, ...n.etiquetas]);
  const slugsPrivados = new Set(privadas.map((n) => n.slug));
  for (const n of indice.notas) {
    for (const s of [...n.conexoes, ...n.citadoPor]) expect(slugsPrivados.has(s), `${chave(n)} liga em ${s}`).toBe(false);
    for (const segredo of segredos) expect.soft(JSON.stringify(n), `${chave(n)} contém "${segredo}"`).not.toContain(segredo);
    expect.soft(n.conteudo, `${chave(n)}: comentário HTML`).not.toContain(COMENTARIO);
    expect.soft(n.conteudo, `${chave(n)}: [[…]] cru`).not.toMatch(/\[\[(secreta-zimbro|oculta-enebro)/);
  }

  // [[slug]] privado vira o aviso no Markdown; [[slug]] público vira link absoluto; código com slug inexistente fica.
  const aberta = indice.notas.find((n) => chave(n) === 'pt/aberta')!;
  expect(aberta.conteudo).toContain('Cita nota ainda não publicada e apelido livre.');
  expect(aberta.conteudo).toContain('`[[codigo-literal]]`');
  expect(indice.notas.find((n) => chave(n) === 'pt/citante')!.conteudo).toBe('Cita [Título da Aberta: com dois-pontos](https://daniloamaral.me/pt/textos/aberta/).');
  expect(indice.notas.find((n) => chave(n) === 'es/abierta')!.conteudo).toBe('Cita nota todavía no publicada y alias propio.');
  // Backlink público aparece; o da nota privada que também cita, não.
  expect(aberta.citadoPor).toEqual(['citante']);

  // Contagens e hash só do público (ALL-I3): nada permite inferir quantas privadas existem.
  for (const idioma of ['pt', 'es'] as const) {
    const total = indice.pilares.reduce((soma, p) => soma + p.notas[idioma], 0);
    expect(total, `contagem dos pilares em ${idioma}`).toBe(publicas.filter((n) => n.idioma === idioma).length);
  }
  expect(hashDoIndice(indice)).toBe(indice.hash);
});

test('API sobre o índice das notas de teste: nenhuma rota, busca, erro ou log revela nota privada', async ({}, info) => {
  test.skip(info.project.name !== 'desktop', 'lê a saída do primeiro teste');

  const notas = notasDeTeste();
  const publicas = notas.filter((n) => n.publicar);
  const privadas = notas.filter((n) => !n.publicar);
  const eventos: Evento[] = [];
  const app = criaApi({
    indice: carregaIndice(join(SAIDA, 'jardim.v1.json')), contrato: readFileSync('openapi/jardim.v1.yaml', 'utf8'),
    limitador: criaLimitador({ capacidade: 1e9 }), registra: (e) => eventos.push(e),
  });
  const respostas: { caminho: string; status: number; saida: string }[] = [];
  const pede = async (caminho: string) => {
    const r = await app.request(`http://localhost${caminho}`);
    const corpo = await r.text();
    // O que sai para o cliente: cabeçalhos e corpo (o caminho pedido fica de fora: foi o teste que mandou).
    respostas.push({ caminho, status: r.status, saida: `${JSON.stringify([...r.headers])}\n${corpo}` });
    return { status: r.status, corpo };
  };

  // Percorre a lista inteira, por idioma e sem filtro, página a página.
  const listadas: string[] = [];
  for (const q of ['', 'idioma=pt&', 'idioma=es&']) {
    let url: string | null = `/api/v1/notas?${q}limite=1`;
    while (url) {
      const { corpo } = await pede(url);
      const pagina = JSON.parse(corpo);
      if (q === '') listadas.push(...pagina.dados.map((n: { idioma: string; slug: string }) => `${n.idioma}/${n.slug}`));
      url = pagina.paginacao.proximo?.replace('https://daniloamaral.me', '') ?? null;
    }
  }
  const chave = (n: { idioma: string; slug: string }) => `${n.idioma}/${n.slug}`;
  expect(listadas.sort()).toEqual(publicas.map(chave).sort());

  for (const n of publicas) expect((await pede(`/api/v1/notas/${n.idioma}/${n.slug}`)).status).toBe(200);
  for (const rota of ['/api/v1/pilares', '/api/v1/palestras', '/api/v1/whoami']) await pede(rota);

  // Nota privada: o mesmo 404, byte a byte, de um slug que nunca existiu (sem oráculo de existência).
  const nunca = await pede('/api/v1/notas/pt/nunca-existiu-sonda');
  for (const n of privadas) {
    const r = await pede(`/api/v1/notas/${n.idioma}/${n.slug}`);
    expect(r.status, chave(n)).toBe(404);
    expect(r.corpo, chave(n)).toBe(nunca.corpo);
  }

  // Busca por cada pedaço de cada privada: nada volta, e o termo buscado não é ecoado.
  for (const n of privadas) {
    for (const termo of [n.titulo, n.descricao, n.slug, n.corpo.slice(0, 60), ...n.etiquetas].filter((t) => [...t.trim()].length >= 2)) {
      const { status, corpo } = await pede(`/api/v1/busca?${new URLSearchParams({ q: termo.slice(0, 100) })}`);
      expect(status, termo).toBe(200);
      expect(JSON.parse(corpo).dados, `busca por "${termo}"`).toEqual([]);
    }
    // Etiqueta da privada como filtro: lista vazia, igual a uma etiqueta inventada.
    for (const e of n.etiquetas) expect(JSON.parse((await pede(`/api/v1/notas?${new URLSearchParams({ etiqueta: e })}`)).corpo).dados).toEqual([]);
  }

  // Nada de privado em nenhuma resposta (cabeçalhos e corpo), nem quando foi o próprio termo pedido, nem no log.
  expect(respostas.length).toBeGreaterThan(publicas.length + privadas.length);
  const log = JSON.stringify(eventos);
  for (const n of privadas) {
    const agulhas = { título: n.titulo, descrição: n.descricao, corpo: n.corpo, slug: n.slug, ...Object.fromEntries(n.etiquetas.map((e, i) => [`etiqueta ${i + 1}`, e])) };
    for (const [o_que, agulha] of Object.entries(agulhas)) {
      const onde = respostas.filter((r) => r.saida.includes(agulha)).map((r) => `${r.status} ${r.caminho.slice(0, 70)}`);
      expect.soft(onde, `${o_que} de ${chave(n)} ("${agulha}") em resposta da API`).toEqual([]);
      expect.soft(log, `${o_que} de ${chave(n)} no log`).not.toContain(agulha);
    }
  }
  expect.soft(respostas.filter((r) => r.saida.includes(COMENTARIO)).map((r) => r.caminho), 'comentário HTML').toEqual([]);
});
