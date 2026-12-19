import { test, expect } from '@playwright/test';
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { AddressInfo } from 'node:net';
import { serve } from '@hono/node-server';
import { executarCli } from '../cli/lib/cli.mjs';
import { ORIGEM_FIXA, validaOrigem } from '../cli/lib/cliente.mjs';
import { limpaTerminal } from '../cli/lib/texto.mjs';
import { carregaIndice } from '../servidor/indice';
import { criaLimitador } from '../servidor/limites';
import { criaServidor, type OpcoesServidor } from '../servidor/servidor';
import { indiceDeTeste, nota, TEXTO_DO_CONTRATO } from './apoio-api';

/**
 * CLI `arq` (`@daniloamaral/arq`): comandos em pt e es, saída humana e `--json`, paginação e
 * controles de segurança CLI-S1 (HTTPS fixo/TLS), CLI-T1 (ANSI/controles), CLI-T2 (zero deps) e
 * CLI-D1 (timeout e falhas no tom da marca).
 */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

function cliEmMemoria(sobre: Partial<OpcoesServidor> = {}) {
  const app = criaServidor({
    indice: indiceDeTeste(),
    contrato: TEXTO_DO_CONTRATO,
    limitador: criaLimitador({ capacidade: 1e6 }),
    ...sobre,
  });

  const capturas: { url: string; init?: RequestInit }[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    capturas.push({ url, init });
    const u = new URL(url);
    return app.request(`http://localhost${u.pathname}${u.search}`, init);
  };

  async function roda(argv: string[], extra: Record<string, unknown> = {}) {
    let stdout = '';
    let stderr = '';
    const codigo = await executarCli(argv, {
      saida: (t: string) => { stdout += t; },
      erro: (t: string) => { stderr += t; },
      fetchImpl,
      env: {},
      ...extra,
    });
    return { codigo, stdout, stderr };
  }

  return { roda, capturas };
}

function todosMjs(pasta: string): string[] {
  return readdirSync(pasta).flatMap((n) => {
    const p = join(pasta, n);
    return statSync(p).isDirectory() ? todosMjs(p) : (p.endsWith('.mjs') ? [p] : []);
  });
}

test('comandos em pt e es (humano e --json): whoami, tree, ls, cat, grep, log, man jardim, help e version', async () => {
  const { roda } = cliEmMemoria();

  // version e help (pt e es).
  expect(await roda(['--version'])).toEqual({ codigo: 0, stdout: '@daniloamaral/arq 0.1.0\n', stderr: '' });
  expect(JSON.parse((await roda(['-v', '--json'])).stdout)).toEqual({ nome: '@daniloamaral/arq', versao: '0.1.0' });
  expect((await roda(['--help'])).stdout).toContain('arq whoami');
  expect((await roda(['--help', '--lang', 'es'])).stdout).toContain('arq whoami --jardinero');

  // whoami (pt e es, texto e --json).
  const whoPt = await roda(['whoami']);
  expect(whoPt.codigo).toBe(0);
  expect(whoPt.stdout).toContain('$ whoami --jardineiro');
  expect(whoPt.stdout).toContain('Danilo Amaral (Dan)');
  expect(whoPt.stdout).toContain('Bio pt.');
  const whoEs = await roda(['whoami', '--lang', 'es']);
  expect(whoEs.stdout).toContain('$ whoami --jardinero');
  expect(whoEs.stdout).toContain('Bio es.');
  expect(JSON.parse((await roda(['whoami', '--json'])).stdout).apelido).toBe('Dan');

  // tree (pt e es).
  const treePt = await roda(['tree']);
  expect(treePt.codigo).toBe(0);
  expect(treePt.stdout).toContain('~/arq/');
  expect(treePt.stdout).toContain('├── raiz/');
  expect(treePt.stdout).toContain('agentes/');
  expect(treePt.stdout).toContain('# Reflexões (1)');
  expect((await roda(['tree', '--lang=es'])).stdout).toContain('# Reflexiones (0)');
  expect(JSON.parse((await roda(['tree', '--json'])).stdout).dados).toHaveLength(2);

  // ls: sem filtro, por pilar (com e sem barra final), por galho e vazio.
  const lsPt = await roda(['ls']);
  expect(lsPt.codigo).toBe(0);
  expect(lsPt.stdout).toContain('$ ls canteiro/');
  expect(lsPt.stdout).toContain('etica-dos-agentes — Ética dos agentes');
  expect(lsPt.stdout).not.toContain('etica-de-los-agentes');

  const lsEs = await roda(['--lang', 'es', 'ls']);
  expect(lsEs.stdout).toContain('$ ls cantero/');
  expect(lsEs.stdout).toContain('[plántula]');
  expect(lsEs.stdout).toContain('etica-de-los-agentes — Ética de los agentes');

  const lsPilar = await roda(['ls', 'reflexoes/']);
  expect(lsPilar.stdout).toContain('$ ls canteiro/broto/reflexoes/');
  expect(lsPilar.stdout).toContain('so-no-corpo');
  expect(lsPilar.stdout).not.toContain('raiz-funda');

  const lsGalho = await roda(['ls', 'tronco']);
  expect(lsGalho.stdout).toContain('carreira-longa');
  expect(JSON.parse((await roda(['ls', 'reflexoes', '--lang', 'es', '--json'])).stdout).dados).toEqual([]);
  expect((await roda(['ls', 'reflexoes', '--lang', 'es'])).stdout).toContain('todavía no hay plántulas aquí.');

  // cat: slug simples e com .md, conexões, áudio sintético e --json.
  const catPt = await roda(['cat', 'etica-dos-agentes.md']);
  expect(catPt.codigo).toBe(0);
  expect(catPt.stdout).toContain('$ cat etica-dos-agentes.md');
  expect(catPt.stdout).toContain('# Ética dos agentes');
  expect(catPt.stdout).toContain('conexões: raiz-funda');
  expect(catPt.stdout).toContain('licença: CC BY 4.0 · ~/arq');

  const catAudio = await roda(['cat', 'carreira-longa']);
  expect(catAudio.stdout).toContain('áudio (voz sintética): https://audio.daniloamaral.me/pt/carreira-longa.mp3');
  expect(JSON.parse((await roda(['cat', 'raiz-funda', '--json'])).stdout).citadoPor).toEqual(['etica-dos-agentes']);

  // grep: sem acento, vazio no tom da marca e --json.
  const grepPt = await roda(['grep', 'ETICA']);
  expect(grepPt.codigo).toBe(0);
  expect(grepPt.stdout).toContain('$ grep canteiro/');
  expect(grepPt.stdout).toContain('etica-dos-agentes');
  expect(grepPt.stdout).toContain('so-no-corpo');
  expect((await roda(['grep', 'inexistente-termo'])).stdout).toContain('nenhuma folha encontrada.');
  expect(JSON.parse((await roda(['grep', 'etica', '--lang', 'es', '--json'])).stdout).dados.map((n: any) => n.slug)).toEqual([
    'etica-de-los-agentes',
  ]);

  // log (palestras) e man jardim (offline, pt e es).
  const logPt = await roda(['log']);
  expect(logPt.codigo).toBe(0);
  expect(logPt.stdout).toContain('$ git log --colheita');
  expect(logPt.stdout).toContain('Recente — Evento B');
  expect((await roda(['log', '--lang', 'es'])).stdout).toContain('$ git log --cosecha');

  const manPt = await roda(['man', 'jardim']);
  expect(manPt.codigo).toBe(0);
  expect(manPt.stdout).toContain('jardineiro/');
  expect(manPt.stdout).toContain('canteiro/');
  expect(manPt.stdout).toContain('semente');
  const manEs = await roda(['man', 'jardín', '--lang', 'es']);
  expect(manEs.codigo).toBe(0);
  expect(manEs.stdout).toContain('jardinero/');
  expect(manEs.stdout).toContain('cantero/');
  expect(manEs.stdout).toContain('semilla');
  expect(JSON.parse((await roda(['man', 'jardim', '--json'])).stdout).pastas).toHaveLength(4);
});

test('ls percorre todas as páginas seguindo paginacao.proximo quando há mais de 50 notas', async () => {
  const sessenta = Array.from({ length: 65 }, (_, i) =>
    nota({ slug: `nota-${String(i).padStart(3, '0')}`, titulo: `Nota ${i}` }));
  const { roda } = cliEmMemoria({ indice: indiceDeTeste(sessenta) });
  const res = await roda(['ls', '--json']);
  expect(res.codigo).toBe(0);
  expect(JSON.parse(res.stdout).dados).toHaveLength(65);
});

test('comandos do jardim como o site mostra: pastas jardineiro/, canteiro/, colheita/ e polen/ (pt e es)', async () => {
  const { roda } = cliEmMemoria();
  const ajuda = (await roda(['--help'])).stdout;
  for (const t of ['arq whoami --jardineiro', 'arq ls canteiro/', 'arq git log --colheita', 'arq ping polen', 'arq man jardim']) expect(ajuda).toContain(t);
  const ayuda = (await roda(['--help', '--lang', 'es'])).stdout;
  for (const t of ['arq whoami --jardinero', 'arq ls cantero/', 'arq git log --cosecha', 'arq ping polen', 'arq man jardín']) expect(ayuda).toContain(t);

  // jardineiro/
  expect((await roda(['whoami', '--jardineiro'])).stdout).toContain('Danilo Amaral (Dan)');
  expect((await roda(['whoami', '--jardinero', '--lang', 'es'])).stdout).toContain('$ whoami --jardinero');
  // canteiro/: caminho da árvore aceito e mostrado inteiro.
  expect((await roda(['ls', 'canteiro/'])).stdout).toBe((await roda(['ls'])).stdout);
  const agentes = await roda(['ls', 'canteiro/raiz/agentes/']);
  expect(agentes.stdout).toContain('$ ls canteiro/raiz/agentes/');
  expect(agentes.stdout).toBe((await roda(['ls', 'agentes'])).stdout);
  expect((await roda(['ls', 'cantero/broto/', '--lang', 'es'])).stdout).toContain('$ ls cantero/broto/');
  expect((await roda(['cat', 'canteiro/raiz-funda.md'])).stdout).toBe((await roda(['cat', 'raiz-funda'])).stdout);
  expect((await roda(['grep', 'etica', 'canteiro/', '--json'])).stdout).toBe((await roda(['grep', 'etica', '--json'])).stdout);
  // colheita/
  const colheita = await roda(['git', 'log', '--colheita']);
  expect(colheita.stdout).toContain('$ git log --colheita');
  expect(colheita.stdout).toBe((await roda(['log'])).stdout);
  expect((await roda(['git', 'log', '--cosecha', '--lang', 'es'])).stdout).toContain('$ git log --cosecha');
  // polen/
  const polen = await roda(['ping', 'polen']);
  expect(polen.codigo).toBe(0);
  expect(polen.stdout).toContain('$ ping polen');
  expect(polen.stdout).toContain('contato: https://daniloamaral.me/pt/contato/');
  expect((await roda(['ping', 'polen', '--lang', 'es'])).stdout).toContain('contacto: https://daniloamaral.me/es/contacto/');
  expect(JSON.parse((await roda(['ping', 'polen', '--json'])).stdout)).toEqual({ contato: 'https://daniloamaral.me/pt/contato/', links: [] });

  // Marca de pasta fora do lugar, comando git que não é log e ping para outro alvo: erro de uso, sem eco.
  for (const argv of [['ls', '--colheita'], ['whoami', '--colheita'], ['git', 'status'], ['ping', 'sonda-xyz'], ['ls', 'canteiro/sonda-xyz/']]) {
    const r = await roda(argv);
    expect(r.codigo, argv.join(' ')).toBe(2);
    expect(r.stderr + r.stdout, argv.join(' ')).not.toContain('sonda-xyz');
  }
});

test('CLI-S1: só HTTPS para o domínio fixo, sem redirecionamento e recusando TLS desligado', async () => {
  expect(validaOrigem('https://daniloamaral.me')).toBe(ORIGEM_FIXA);
  expect(validaOrigem('https://daniloamaral.me/')).toBe(ORIGEM_FIXA);

  for (const ruim of [
    'http://daniloamaral.me',
    'https://atacante.exemplo',
    'https://daniloamaral.me.atacante.exemplo',
    'https://daniloamaral.me:8443',
    'https://usuario@daniloamaral.me',
    'https://daniloamaral.me/subcaminho',
    'https://daniloamaral.me?x=1',
    'http://127.0.0.1:8787',
  ]) {
    expect(() => validaOrigem(ruim), ruim).toThrow();
  }

  // Em modo de teste explícito, só loopback com porta explícita é aceito; IP externo ou domínio falso continua bloqueado.
  expect(validaOrigem('http://127.0.0.1:8787', { permiteLoopback: true })).toBe('http://127.0.0.1:8787');
  expect(validaOrigem('http://localhost:8787', { permiteLoopback: true })).toBe('http://localhost:8787');
  for (const ruim of ['http://192.168.1.10:8787', 'http://atacante.exemplo:8787', 'http://127.0.0.1', 'http://daniloamaral.me:80']) {
    expect(() => validaOrigem(ruim, { permiteLoopback: true }), ruim).toThrow();
  }

  const { roda, capturas } = cliEmMemoria();
  await roda(['whoami']);
  expect(capturas[0].url).toBe('https://daniloamaral.me/api/v1/whoami');
  expect(capturas[0].init?.redirect).toBe('error');

  // NODE_TLS_REJECT_UNAUTHORIZED=0 é recusado antes de fazer qualquer chamada.
  const semTls = await roda(['whoami'], { env: { NODE_TLS_REJECT_UNAUTHORIZED: '0' } });
  expect(semTls.codigo).toBe(1);
  expect(semTls.stderr).toContain('NODE_TLS_REJECT_UNAUTHORIZED=0');

  // Nenhuma flag para trocar URL ou desligar TLS existe.
  for (const flag of ['--insecure', '--no-verify', '--url', '--host']) {
    expect((await roda(['whoami', flag])).codigo, flag).toBe(2);
  }

  // paginacao.proximo adulterado apontando para outro domínio é recusado.
  const falso = await roda(['ls'], {
    fetchImpl: async () => new Response(JSON.stringify({
      dados: [],
      paginacao: { limite: 50, proximo: 'https://atacante.exemplo/api/v1/notas?cursor=x' },
    }), { status: 200, headers: { 'content-type': 'application/json' } }),
  });
  expect(falso.codigo).toBe(1);
  expect(falso.stderr).toContain('https://daniloamaral.me');
});

test('CLI-T1: remove sequências de escape ANSI, OSC, DCS, CR, controles C0/C1 e BiDi; --json sai sem interpretação', async () => {
  const cargaMaliciosa = [
    '\x1b[2J\x1b[31mTítulo Vermelho\x1b[0m',
    '\x1b]8;;https://phishing.exemplo\x07link-falso\x1b]8;;\x07',
    '\x1b]52;c;ZWFh\x07',
    '\x1bP1$r\x1b\\',
    '\x9b32mC1\x9b0m',
    'falso\rreal',
    'nulo\x00sino\x07del\x7fbidi\u202e',
  ].join(' ');

  const limpo = limpaTerminal(cargaMaliciosa);
  expect(limpo).not.toMatch(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/);
  expect(limpo).toContain('Título Vermelho');
  expect(limpo).toContain('link-falso');
  expect(limpo).toContain('falsoreal');

  const respostaFalsa = {
    idioma: 'pt', slug: 'nota-suja', chave: 'suja',
    titulo: '\x1b[31mTítulo\x1b[0m\rSobrescrito',
    descricao: 'Desc \x1b]52;c;c2VncmVkbw==\x07 limpa.',
    estagio: 'muda', plantado: '2026-12-01', regado: '2026-12-02',
    pilar: 'agentes', galho: 'raiz', comando: 'cat', etiquetas: ['agentes'],
    url: 'https://daniloamaral.me/pt/textos/nota-suja/',
    conteudo: 'Linha 1\n\x1b[2JLinha 2\tcom tab e \u202eBiDi.',
    conexoes: [], citadoPor: [],
    links: { self: 'https://daniloamaral.me/api/v1/notas/pt/nota-suja', markdown: 'https://daniloamaral.me/pt/textos/nota-suja.md' },
  };
  const fetchSujo: typeof fetch = async () =>
    new Response(JSON.stringify(respostaFalsa), { status: 200, headers: { 'content-type': 'application/json' } });

  const { roda } = cliEmMemoria();
  const humano = await roda(['cat', 'nota-suja'], { fetchImpl: fetchSujo });
  expect(humano.codigo).toBe(0);
  // No modo humano, só `\n` é permitido como caractere de controle: nenhum ESC, CR, BEL, C1 ou BiDi.
  expect(humano.stdout).not.toMatch(/[\x00-\x09\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/);
  expect(humano.stdout).toContain('# TítuloSobrescrito');
  expect(humano.stdout).toContain('Linha 1\nLinha 2  com tab e BiDi.');

  // Em --json, o objeto original sai íntegro para automação (e com \u001b escapado em ASCII pelo JSON.stringify).
  const emJson = await roda(['cat', 'nota-suja', '--json'], { fetchImpl: fetchSujo });
  expect(emJson.codigo).toBe(0);
  expect(emJson.stdout).not.toContain('\x1b');
  expect(JSON.parse(emJson.stdout)).toEqual(respostaFalsa);
});

test('CLI-T2: pacote @daniloamaral/arq com escopo, zero dependências e código .mjs sem escrita nem subprocessos', () => {
  const pkg = JSON.parse(readFileSync('cli/package.json', 'utf8'));
  expect(pkg.name).toBe('@daniloamaral/arq');
  expect(pkg.bin).toEqual({ arq: './bin/arq.mjs' });
  expect(pkg.license).toBe('MIT');
  for (const campo of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
    expect(pkg[campo], campo).toBeUndefined();
  }

  const arquivos = todosMjs('cli');
  expect(arquivos.length).toBeGreaterThanOrEqual(5);
  for (const arq of arquivos) {
    const codigo = readFileSync(arq, 'utf8');
    expect(codigo, `${arq}: execução dinâmica`).not.toMatch(/\b(?:eval|Function)\s*\(/);
    expect(codigo, `${arq}: import dinâmico ou require`).not.toMatch(/\bimport\s*\(|\brequire\s*\(/);
    // Só importa módulos relativos `./` ou `../`: zero pacotes externos e nenhum módulo do Node
    // (sem fs, child_process, net, tls…). A rede passa só pelo `fetch` global.
    const imports = [...codigo.matchAll(/^\s*import\s+[\s\S]*?from\s+['"]([^'"]+)['"]/gm)].map((m) => m[1]);
    for (const imp of imports) expect(imp, `${arq} importa ${imp}`).toMatch(/^\.\.?\//);
  }
});

test('CLI-D1: timeout, 404, 429, erro de rede e entradas inválidas respondem no tom da marca sem ecoar valores', async () => {
  const { roda } = cliEmMemoria();

  // Timeout em servidor lento (pt e es).
  const fetchLento: typeof fetch = (_url, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal!.reason));
  });
  const lentoPt = await roda(['whoami'], { fetchImpl: fetchLento, timeoutMs: 30 });
  expect(lentoPt.codigo).toBe(1);
  expect(lentoPt.stderr).toContain('tempo esgotado');
  const lentoEs = await roda(['whoami', '--lang', 'es'], { fetchImpl: fetchLento, timeoutMs: 30 });
  expect(lentoEs.codigo).toBe(1);
  expect(lentoEs.stderr).toContain('tiempo agotado');

  // 404, 429 e 500 no tom da marca, sem stack trace nem eco.
  const naoAchou = await roda(['cat', 'nao-existe-sonda']);
  expect(naoAchou.codigo).toBe(1);
  expect(naoAchou.stderr).toBe('cat: no such file or directory — essa nota não brotou.\n');
  expect(naoAchou.stderr).not.toContain('nao-existe-sonda');

  const limitado = await roda(['whoami'], {
    fetchImpl: async () => new Response('{}', { status: 429, headers: { 'content-type': 'application/problem+json' } }),
  });
  expect(limitado.codigo).toBe(1);
  expect(limitado.stderr).toContain('muitas requisições');

  const quebrado = await roda(['whoami'], {
    fetchImpl: async () => new Response('<html>erro</html>', { status: 502, headers: { 'content-type': 'text/html' } }),
  });
  expect(quebrado.codigo).toBe(1);
  expect(quebrado.stderr).toContain('não deu para alcançar o jardim');

  // Uso inválido local -> código 2, sem ecoar argumentos estranhos.
  for (const argv of [
    ['comando-secreto-xyz'],
    ['--lang', 'fr', 'whoami'],
    ['ls', 'pilar-secreto-xyz'],
    ['cat', 'Slug_Ruim_XYZ'],
    ['cat'],
    ['grep', 'x'],
    ['man', 'outro-secreto-xyz'],
  ]) {
    const r = await roda(argv);
    expect(r.codigo, argv.join(' ')).toBe(2);
    expect(r.stderr).not.toContain('secreto-xyz');
    expect(r.stderr).not.toContain('Slug_Ruim_XYZ');
  }
});

test('binário real cli/bin/arq.mjs contra o servidor HTTP real com o índice do build', async () => {
  const indice = carregaIndice('dist/jardim.v1.json');
  const app = criaServidor({ indice, contrato: TEXTO_DO_CONTRATO });
  const srv = serve({ fetch: app.fetch, port: 0, hostname: '127.0.0.1' });
  await new Promise<void>((resolve) => {
    if (srv.listening) resolve();
    else srv.once('listening', () => resolve());
  });

  try {
    const { port } = srv.address() as AddressInfo;
    const env = { ...process.env, ARQ_TESTE_LOCAL_URL: `http://127.0.0.1:${port}` };
    // Assíncrono: o servidor roda neste mesmo processo, e um exec síncrono travaria o event loop.
    const exec = async (...args: string[]) =>
      (await promisify(execFile)(process.execPath, ['cli/bin/arq.mjs', ...args], { env, encoding: 'utf8' })).stdout;

    expect(await exec('whoami')).toContain('Danilo Amaral');
    expect(await exec('tree')).toContain('~/arq/');
    expect(await exec('ls')).toContain('man-mcp');
    expect(await exec('ls', '--lang', 'es')).toContain('toda-arquitectura-es-una-decision');
    expect(await exec('cat', 'man-mcp')).toContain('# O que é MCP, explicado do zero');
    expect(JSON.parse(await exec('grep', 'arquitetura', '--json')).dados.length).toBeGreaterThan(0);
    expect(await exec('man', 'jardim')).toContain('jardineiro/');
  } finally {
    await new Promise<void>((resolve) => srv.close(() => resolve()));
  }
});
