import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

/**
 * A organização do repositório (ADRs 0025 e 0026) não depende de memória:
 * - as dependências apontam para dentro: núcleo sozinho, adaptadores em volta, sem atalho entre eles;
 * - a raiz só tem o que a ferramenta exige lá;
 * - a marca mora em marca/ e o CSS de tokens sai dela.
 */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

const rastreados = () => execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter((f) => f && existsSync(f));
const ADAPTADORES = ['site', 'servidor', 'cli'];

/** Para onde cada import aponta: "nucleo", "site"… (pasta da raiz) ou o nome do pacote. */
function imports(arquivo: string): string[] {
  const alvos = [...readFileSync(arquivo, 'utf8').matchAll(/(?:\bfrom\s+|\bimport\s+|\bimport\()'([^']+)'/g)].map((m) => m[1]);
  return alvos.map((alvo) => {
    if (alvo.startsWith('@nucleo/')) return 'nucleo';
    if (alvo.startsWith('@/')) return 'site';
    if (alvo.startsWith('.')) return normalize(join(dirname(arquivo), alvo)).split('/')[0];
    return alvo;
  });
}

test('dependências apontam para dentro: o núcleo não conhece ninguém e adaptador não importa adaptador', () => {
  const codigo = rastreados().filter((f) => /\.(ts|mjs|astro)$/.test(f));
  const doNucleo = codigo.filter((f) => f.startsWith('nucleo/'));
  expect(doNucleo.length).toBeGreaterThan(4);
  for (const f of doNucleo) {
    expect(imports(f).filter((i) => !['nucleo', 'zod', 'node:crypto'].includes(i)), f).toEqual([]);
  }
  for (const adaptador of ADAPTADORES) {
    const outros = ADAPTADORES.filter((a) => a !== adaptador);
    const dele = codigo.filter((f) => f.startsWith(`${adaptador}/`));
    expect(dele.length, adaptador).toBeGreaterThan(0);
    for (const f of dele) expect(imports(f).filter((i) => outros.includes(i)), f).toEqual([]);
  }
  // A CLI é um pacote à parte: nem o núcleo ela importa.
  for (const f of codigo.filter((f) => f.startsWith('cli/'))) expect(imports(f), f).not.toContain('nucleo');
});

test('raiz enxuta: arquivo novo ali só com motivo', () => {
  const permitidos = {
    '.gitignore': 'git', '.nvmrc': 'nvm e setup-node', 'AGENTS.md': 'IAs', 'CLAUDE.md': 'Claude Code (aponta para o AGENTS.md)',
    LICENSE: 'GitHub', 'README.md': 'GitHub', 'astro.config.mjs': 'Astro', 'package.json': 'pnpm', 'pnpm-lock.yaml': 'pnpm', 'tsconfig.json': 'TypeScript e editor',
  };
  expect(rastreados().filter((f) => !f.includes('/')).sort()).toEqual(Object.keys(permitidos).sort());
  expect(readFileSync('CLAUDE.md', 'utf8').trim()).toBe('@AGENTS.md');
});

test('AGENTS.md e marca/README.md só citam caminhos que existem', () => {
  for (const doc of ['AGENTS.md', 'marca/README.md']) {
    const citados = [...readFileSync(doc, 'utf8').matchAll(/`((?:conteudo|marca|nucleo|site|servidor|cli|deploy|scripts|tests|docs|\.github)\/[\w./-]*)`/g)].map((m) => m[1]);
    expect(citados.length, doc).toBeGreaterThan(3);
    expect(citados.filter((c) => !existsSync(c)), doc).toEqual([]);
  }
});

test('marca: o CSS de tokens do site sai de marca/tokens.json', () => {
  execFileSync(process.execPath, ['scripts/marca.mjs', '--conferir'], { stdio: 'pipe' });
  for (const f of ['guia.md', 'comandos.md', 'formatos.md', 'logos/arq-logo-principal-raiz-escuro.svg']) expect(existsSync(`marca/${f}`), f).toBe(true);
});
