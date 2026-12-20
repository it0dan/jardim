import { test, expect } from '@playwright/test';
import { execFile, execSync } from 'node:child_process';
import { promisify } from 'node:util';
import { readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { join, relative } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { serve } from '@hono/node-server';
import { publicada } from '../../nucleo/notas';
import { lerNota } from '../../site/lib/notas-em-disco';
import { hashDoIndice, IndicePublico } from '../../nucleo/indice';
import { hashDoTexto } from '../../nucleo/audio';
import { criaApi, type Evento } from '../../servidor/api';
import { carregaIndice } from '../../servidor/indice';
import { criaLimitador } from '../../servidor/limites';
import { PROTOCOLO_MCP } from '../../servidor/mcp';
import { criaServidor } from '../../servidor/servidor';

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
/** Manifesto de áudio de teste: uma entrada para pt/aberta e uma isca que não bate com nota nenhuma. */
const MANIFESTO_AUDIO = 'tests/fixtures/audio/manifesto.json';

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
    env: { ...process.env, JARDIM_NOTAS: NOTAS, JARDIM_SAIDA: SAIDA, JARDIM_AUDIO_MANIFESTO: MANIFESTO_AUDIO }, stdio: 'pipe',
  });

  const saida = arquivos(SAIDA).map((f) => ({ nome: relative(SAIDA, f), texto: /\.(png|jpe?g|webp|avif|woff2?|ico)$/.test(f) ? '' : conteudo(f) }));
  const tudo = (agulha: string) => saida.filter((f) => f.nome.includes(agulha) || f.texto.includes(agulha)).map((f) => f.nome);

  // As saídas para agentes e leitores de feed existem (senão a varredura não as cobriria).
  const nomes = new Set(saida.map((f) => f.nome));
  for (const arquivo of ['jardim.v1.json', 'llms.txt', 'pt/llms-full.txt', 'es/llms-full.txt', 'pt/feed.xml', 'es/feed.xml', 'robots.txt', '.well-known/ai-catalog.json', 'pt/textos/aberta.md', 'es/textos/abierta.md']) {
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

  // O `git log` mostra a rega da nota pública; a da privada traz o título dela, coberto pela busca acima.
  expect(tudo('Rega de teste: Nota que cita'), 'rega pública no diário').toContain('pt/history/index.html');
  // E no fim do próprio texto, fechado; texto sem mudança depois do plantio não mostra o bloco.
  const logDe = (slug: string) => readFileSync(join(SAIDA, `pt/textos/${slug}/index.html`), 'utf8').match(/<details class="historico-nota"[\s\S]*?<\/details>/)?.[0];
  expect(logDe('citante')).toContain('Rega de teste: Nota que cita');
  expect(logDe('citante')).toContain('git log citante.md');

  // Trecho escrito por IA (`> [!ia]`) sai marcado no HTML e no Markdown público, e a marca crua não sai.
  const citante = readFileSync(join(SAIDA, 'pt/textos/citante/index.html'), 'utf8');
  const trecho = citante.match(/<div class="trecho-ia" role="note">[\s\S]*?<\/div>/)?.[0] ?? '';
  expect(trecho).toMatch(/href="\/pt\/jardim\/#autoria">escrito por IA</);
  expect(trecho).toContain('<strong>destaque</strong>');
  expect(trecho).toContain('class="conexao"');
  expect(trecho).toContain('Segundo parágrafo da máquina.');
  expect(readFileSync(join(SAIDA, 'pt/textos/citante.md'), 'utf8')).toContain('> **Escrito por IA:**\n> Trecho da máquina');
  expect(tudo('[!ia]'), 'marca crua').toEqual([]);
  // A legenda abre toda nota e só mostra a IA quando há trecho dela.
  const amostras = (html: string) => [...html.matchAll(/legenda__amostra--(\w+)/g)].map((m) => m[1]).filter((a, i, l) => l.indexOf(a) === i);
  expect(amostras(citante.slice(citante.indexOf('<main')))).toEqual(['dan', 'ia']);
  const semIa = readFileSync(join(SAIDA, 'pt/textos/aberta/index.html'), 'utf8');
  expect(amostras(semIa.slice(semIa.indexOf('<main')))).toEqual(['dan']);

  // Comentário HTML de nota pública (rascunho) não sai em nenhum arquivo.
  expect.soft(tudo(COMENTARIO), 'comentário HTML da nota pública').toEqual([]);

  // [[slug]] para nota privada vira o aviso, nunca o título ou o slug.
  expect.soft(tudo('texto ainda não publicado'), '[[slug]] privado em pt').not.toEqual([]);
  expect.soft(tudo('texto todavía no publicado'), '[[slug]] privado em es').not.toEqual([]);

  // Áudio (passo 6): só entra pelo hash do texto de nota pública. A entrada de pt/aberta vira `audio`
  // no índice e player na página; a isca (hash que não bate com nota pública) não sai em lugar nenhum.
  const indice = JSON.parse(readFileSync(join(SAIDA, 'jardim.v1.json'), 'utf8'));
  const manifesto = JSON.parse(readFileSync(MANIFESTO_AUDIO, 'utf8'));
  const aberta = indice.textos.find((n: any) => n.idioma === 'pt' && n.slug === 'aberta');
  expect(Object.keys(manifesto.textos), `hash de pt/aberta mudou: atualize ${MANIFESTO_AUDIO} para ${hashDoTexto('pt', aberta.titulo, aberta.conteudo)}`)
    .toContain(hashDoTexto('pt', aberta.titulo, aberta.conteudo));
  expect(aberta.audio).toEqual({ url: `https://audio.daniloamaral.me/textos/${'a'.repeat(64)}.mp3`, duracao: 93.4, voz: 'Kokoro v1.0 · teste', sintetica: true });
  expect(indice.textos.filter((n: any) => n.audio).map((n: any) => `${n.idioma}/${n.slug}`)).toEqual(['pt/aberta']);
  const pagina = readFileSync(join(SAIDA, 'pt/textos/aberta/index.html'), 'utf8');
  expect(pagina).toMatch(/<audio[^>]+preload="none"/);
  expect(pagina).toContain(aberta.audio.url);
  expect(pagina).toContain('voz sintética');
  expect.soft(tudo('b'.repeat(64)), 'isca do manifesto de áudio').toEqual([]);
  expect.soft(tudo('Kokoro v1.0 · isca'), 'isca do manifesto de áudio').toEqual([]);
});

test('índice público (jardim.v1.json) das notas de teste: só notas públicas, conexões públicas e contagens do público', async ({}, info) => {
  test.skip(info.project.name !== 'desktop', 'lê a saída do teste anterior');

  const notas = notasDeTeste();
  const publicas = notas.filter((n) => n.publicar);
  const privadas = notas.filter((n) => !n.publicar);
  const indice = IndicePublico.parse(JSON.parse(readFileSync(join(SAIDA, 'jardim.v1.json'), 'utf8')));

  // Exatamente as públicas, nos dois idiomas.
  const chave = (n: { idioma: string; slug: string }) => `${n.idioma}/${n.slug}`;
  expect(indice.textos.map(chave).sort()).toEqual(publicas.map(chave).sort());

  const segredos = privadas.flatMap((n) => [n.slug, n.titulo, n.descricao, n.corpo, ...n.etiquetas]);
  const slugsPrivados = new Set(privadas.map((n) => n.slug));
  for (const n of indice.textos) {
    for (const s of [...n.conexoes, ...n.citadoPor]) expect(slugsPrivados.has(s), `${chave(n)} liga em ${s}`).toBe(false);
    for (const segredo of segredos) expect.soft(JSON.stringify(n), `${chave(n)} contém "${segredo}"`).not.toContain(segredo);
    expect.soft(n.conteudo, `${chave(n)}: comentário HTML`).not.toContain(COMENTARIO);
    expect.soft(n.conteudo, `${chave(n)}: [[…]] cru`).not.toMatch(/\[\[(secreta-zimbro|oculta-enebro)/);
  }

  // [[slug]] privado vira o aviso no Markdown; [[slug]] público vira link absoluto; código com slug inexistente fica.
  const aberta = indice.textos.find((n) => chave(n) === 'pt/aberta')!;
  expect(aberta.conteudo).toContain('Cita texto ainda não publicado e apelido livre.');
  expect(aberta.conteudo).toContain('`[[codigo-literal]]`');
  expect(indice.textos.find((n) => chave(n) === 'pt/citante')!.conteudo.split('\n\n')[0]).toBe('Cita [Título da Aberta: com dois-pontos](https://daniloamaral.me/pt/textos/aberta/).');
  expect(indice.textos.find((n) => chave(n) === 'es/abierta')!.conteudo).toBe('Cita texto todavía no publicado y alias propio.');
  // Backlink público aparece; o da nota privada que também cita, não.
  expect(aberta.citadoPor).toEqual(['citante']);

  // Contagens e hash só do público (ALL-I3): nada permite inferir quantas privadas existem.
  for (const idioma of ['pt', 'es'] as const) {
    const total = indice.pilares.reduce((soma, p) => soma + p.textos[idioma], 0);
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
    indice: carregaIndice(join(SAIDA, 'jardim.v1.json')), contrato: readFileSync('servidor/openapi/jardim.v1.yaml', 'utf8'),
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
    let url: string | null = `/api/v1/textos?${q}limite=1`;
    while (url) {
      const { corpo } = await pede(url);
      const pagina = JSON.parse(corpo);
      if (q === '') listadas.push(...pagina.dados.map((n: { idioma: string; slug: string }) => `${n.idioma}/${n.slug}`));
      url = pagina.paginacao.proximo?.replace('https://daniloamaral.me', '') ?? null;
    }
  }
  const chave = (n: { idioma: string; slug: string }) => `${n.idioma}/${n.slug}`;
  expect(listadas.sort()).toEqual(publicas.map(chave).sort());

  for (const n of publicas) expect((await pede(`/api/v1/textos/${n.idioma}/${n.slug}`)).status).toBe(200);
  for (const rota of ['/api/v1/pilares', '/api/v1/whoami']) await pede(rota);

  // Nota privada: o mesmo 404, byte a byte, de um slug que nunca existiu (sem oráculo de existência).
  const nunca = await pede('/api/v1/textos/pt/nunca-existiu-sonda');
  for (const n of privadas) {
    const r = await pede(`/api/v1/textos/${n.idioma}/${n.slug}`);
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
    for (const e of n.etiquetas) expect(JSON.parse((await pede(`/api/v1/textos?${new URLSearchParams({ etiqueta: e })}`)).corpo).dados).toEqual([]);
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

test('MCP sobre o índice das notas de teste: nenhuma ferramenta, busca, conexão, erro ou log revela nota privada', async ({}, info) => {
  test.skip(info.project.name !== 'desktop', 'lê a saída do primeiro teste');

  const notas = notasDeTeste();
  const publicas = notas.filter((n) => n.publicar);
  const privadas = notas.filter((n) => !n.publicar);
  const eventos: Evento[] = [];
  const app = criaServidor({
    indice: carregaIndice(join(SAIDA, 'jardim.v1.json')),
    contrato: readFileSync('servidor/openapi/jardim.v1.yaml', 'utf8'),
    limitador: criaLimitador({ capacidade: 1e9 }),
    registra: (e) => eventos.push(e),
  });

  const meta = {
    'io.modelcontextprotocol/protocolVersion': PROTOCOLO_MCP,
    'io.modelcontextprotocol/clientInfo': { name: 'vazamento', version: '1.0.0' },
    'io.modelcontextprotocol/clientCapabilities': {},
  };
  const respostas: { rotulo: string; status: number; saida: string }[] = [];

  const registraSaida = async (rotulo: string, r: Response) => {
    const corpo = await r.text();
    respostas.push({ rotulo, status: r.status, saida: `${JSON.stringify([...r.headers])}\n${corpo}` });
    return { status: r.status, corpo, json: JSON.parse(corpo) };
  };

  const rpc = async (method: string, params: Record<string, unknown> = {}, rotulo = method) => {
    const nome = typeof params.name === 'string' ? params.name : undefined;
    const r = await app.request('http://localhost/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'mcp-protocol-version': PROTOCOLO_MCP,
        'mcp-method': method,
        ...(nome ? { 'mcp-name': nome } : {}),
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: { ...params, _meta: meta } }),
    });
    return registraSaida(rotulo, r);
  };

  const chama = (name: string, args: Record<string, unknown> = {}) =>
    rpc('tools/call', { name, arguments: args }, `${name}(${Object.keys(args).join(',')})`);

  await registraSaida('server-card', await app.request('http://localhost/mcp/server-card'));
  await rpc('server/discover');
  await rpc('tools/list');
  await chama('listar_pilares');
  await chama('quem_sou');

  // Listagem completa e por idioma: só aparecem as notas públicas.
  const chave = (n: { idioma: string; slug: string }) => `${n.idioma}/${n.slug}`;
  const todas = (await chama('buscar_textos', { limite: 20 })).json.result.structuredContent.dados as { idioma: string; slug: string }[];
  expect(todas.map(chave).sort()).toEqual(publicas.map(chave).sort());
  for (const idioma of ['pt', 'es'] as const) {
    const doIdioma = (await chama('buscar_textos', { idioma, limite: 20 })).json.result.structuredContent.dados as { idioma: string; slug: string }[];
    expect(doIdioma.map(chave).sort()).toEqual(publicas.filter((n) => n.idioma === idioma).map(chave).sort());
  }

  for (const n of publicas) {
    expect((await chama('ler_texto', { idioma: n.idioma, slug: n.slug })).json.result.isError).not.toBe(true);
    expect((await chama('conexoes_do_texto', { idioma: n.idioma, slug: n.slug })).json.result.isError).not.toBe(true);
  }

  // Nota privada em ler_texto e conexoes_do_texto: idêntico byte a byte a um slug que nunca existiu.
  const nuncaLer = await chama('ler_texto', { idioma: 'pt', slug: 'nunca-existiu-sonda' });
  const nuncaCon = await chama('conexoes_do_texto', { idioma: 'pt', slug: 'nunca-existiu-sonda' });
  for (const n of privadas) {
    const rLer = await chama('ler_texto', { idioma: n.idioma, slug: n.slug });
    expect(rLer.json.result.isError, `ler_texto ${chave(n)}`).toBe(true);
    expect(rLer.corpo, `ler_texto ${chave(n)}`).toBe(nuncaLer.corpo);

    const rCon = await chama('conexoes_do_texto', { idioma: n.idioma, slug: n.slug });
    expect(rCon.json.result.isError, `conexoes_do_texto ${chave(n)}`).toBe(true);
    expect(rCon.corpo, `conexoes_do_texto ${chave(n)}`).toBe(nuncaCon.corpo);
  }

  // Busca por cada fragmento e etiqueta de cada nota privada: lista vazia e zero eco do termo.
  for (const n of privadas) {
    for (const termo of [n.titulo, n.descricao, n.slug, n.corpo.slice(0, 60), ...n.etiquetas].filter((t) => [...t.trim()].length >= 2)) {
      const r = await chama('buscar_textos', { q: termo.slice(0, 100) });
      expect(r.json.result.structuredContent.dados, `busca MCP por "${termo}"`).toEqual([]);
    }
    for (const etiqueta of n.etiquetas) {
      const r = await chama('buscar_textos', { etiqueta: etiqueta.slice(0, 40) });
      expect(r.json.result.structuredContent.dados, `etiqueta MCP "${etiqueta}"`).toEqual([]);
    }
  }

  // Varredura completa de cabeçalhos + corpos de resposta do MCP e do log de segurança.
  expect(respostas.length).toBeGreaterThan(publicas.length * 2 + privadas.length * 2);
  const log = JSON.stringify(eventos);
  for (const n of privadas) {
    const agulhas = {
      título: n.titulo, descrição: n.descricao, corpo: n.corpo, slug: n.slug,
      ...Object.fromEntries(n.etiquetas.map((e, i) => [`etiqueta ${i + 1}`, e])),
    };
    for (const [o_que, agulha] of Object.entries(agulhas)) {
      const onde = respostas.filter((r) => r.saida.includes(agulha)).map((r) => `${r.status} ${r.rotulo}`);
      expect.soft(onde, `${o_que} de ${chave(n)} ("${agulha}") em resposta do MCP`).toEqual([]);
      expect.soft(log, `${o_que} de ${chave(n)} no log do MCP`).not.toContain(agulha);
    }
  }
  expect.soft(respostas.filter((r) => r.saida.includes(COMENTARIO)).map((r) => r.rotulo), 'comentário HTML no MCP').toEqual([]);
});

test('CLI arq (cli/bin/arq.mjs) contra o servidor das notas de teste: nenhum comando, busca ou erro revela nota privada', async ({}, info) => {
  test.skip(info.project.name !== 'desktop', 'lê a saída do primeiro teste');

  const notas = notasDeTeste();
  const publicas = notas.filter((n) => n.publicar);
  const privadas = notas.filter((n) => !n.publicar);
  const eventos: Evento[] = [];
  const app = criaServidor({
    indice: carregaIndice(join(SAIDA, 'jardim.v1.json')),
    contrato: readFileSync('servidor/openapi/jardim.v1.yaml', 'utf8'),
    limitador: criaLimitador({ capacidade: 1e9 }),
    registra: (e) => eventos.push(e),
  });
  const srv = serve({ fetch: app.fetch, port: 0, hostname: '127.0.0.1' });
  await new Promise<void>((resolve) => {
    if (srv.listening) resolve();
    else srv.once('listening', () => resolve());
  });

  try {
    const { port } = srv.address() as AddressInfo;
    const env = { ...process.env, ARQ_TESTE_LOCAL_URL: `http://127.0.0.1:${port}` };
    const saidas: { cmd: string; codigo: number; texto: string }[] = [];

    // Assíncrono de propósito: o servidor roda neste mesmo processo, e um exec síncrono travaria
    // o event loop (o servidor não responderia e a CLI sairia por timeout).
    const arq = async (...args: string[]) => {
      try {
        const { stdout, stderr } = await promisify(execFile)(process.execPath, ['cli/bin/arq.mjs', ...args], { env, encoding: 'utf8' });
        saidas.push({ cmd: args.join(' '), codigo: 0, texto: `${stdout}\n${stderr}` });
        return { codigo: 0, stdout, stderr };
      } catch (e: any) {
        const stdout = String(e.stdout ?? '');
        const stderr = String(e.stderr ?? '');
        const codigo = Number(e.status ?? 1);
        saidas.push({ cmd: args.join(' '), codigo, texto: `${stdout}\n${stderr}` });
        return { codigo, stdout, stderr };
      }
    };

    const chave = (n: { idioma: string; slug: string }) => `${n.idioma}/${n.slug}`;

    for (const lang of ['pt', 'es'] as const) {
      expect((await arq('whoami', '--lang', lang)).codigo).toBe(0);
      expect((await arq('tree', '--lang', lang)).codigo).toBe(0);
      expect((await arq('man', 'jardim', '--lang', lang)).codigo).toBe(0);
      expect((await arq('ls', '--lang', lang)).codigo).toBe(0);

      const lsJson = await arq('ls', '--lang', lang, '--json');
      expect(lsJson.codigo).toBe(0);
      const listadas = JSON.parse(lsJson.stdout).dados.map(chave).sort();
      expect(listadas).toEqual(publicas.filter((n) => n.idioma === lang).map(chave).sort());
    }

    for (const n of publicas) {
      expect((await arq('cat', n.slug, '--lang', n.idioma)).codigo, `cat pública ${chave(n)}`).toBe(0);
    }

    // Nota privada em `arq cat`: mesmo código de saída e mesma mensagem byte a byte de um slug inventado.
    for (const lang of ['pt', 'es'] as const) {
      const nunca = await arq('cat', 'nunca-existiu-sonda', '--lang', lang);
      expect(nunca.codigo).toBe(1);
      for (const n of privadas.filter((p) => p.idioma === lang)) {
        const r = await arq('cat', n.slug, '--lang', lang);
        expect(r.codigo, `cat privada ${chave(n)}`).toBe(1);
        expect(r.stdout, `stdout ${chave(n)}`).toBe(nunca.stdout);
        expect(r.stderr, `stderr ${chave(n)}`).toBe(nunca.stderr);
      }
    }

    // `arq grep` por cada fragmento e etiqueta das privadas: vazio e sem ecoar o termo buscado.
    for (const n of privadas) {
      for (const termo of [n.titulo, n.descricao, n.slug, n.corpo.slice(0, 60), ...n.etiquetas].filter((t) => [...t.trim()].length >= 2)) {
        const humano = await arq('grep', termo.slice(0, 100), '--lang', n.idioma);
        expect(humano.codigo).toBe(0);
        const emJson = await arq('grep', termo.slice(0, 100), '--lang', n.idioma, '--json');
        expect(JSON.parse(emJson.stdout).dados, `grep "${termo}"`).toEqual([]);
      }
    }

    // Nenhuma saída da CLI (stdout + stderr) nem o log do servidor contém qualquer dado privado ou comentário HTML.
    expect(saidas.length).toBeGreaterThan(publicas.length + privadas.length * 3);
    const log = JSON.stringify(eventos);
    for (const n of privadas) {
      const agulhas = {
        título: n.titulo, descrição: n.descricao, corpo: n.corpo, slug: n.slug,
        ...Object.fromEntries(n.etiquetas.map((e, i) => [`etiqueta ${i + 1}`, e])),
      };
      for (const [o_que, agulha] of Object.entries(agulhas)) {
        const onde = saidas.filter((s) => s.texto.includes(agulha)).map((s) => `${s.codigo} ${s.cmd.slice(0, 50)}`);
        expect.soft(onde, `${o_que} de ${chave(n)} ("${agulha}") na CLI`).toEqual([]);
        expect.soft(log, `${o_que} de ${chave(n)} no log`).not.toContain(agulha);
      }
    }
    expect.soft(saidas.filter((s) => s.texto.includes(COMENTARIO)).map((s) => s.cmd), 'comentário HTML na CLI').toEqual([]);
  } finally {
    await new Promise<void>((resolve) => srv.close(() => resolve()));
  }
});
