import { test, expect } from '@playwright/test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseFrontmatter } from 'astro/markdown';
import { contatoSeguranca } from '../../site/lib/redes';

/**
 * Passo 9: a documentação de governança não envelhece calada.
 * - toda ameaça do modelo aparece em pelo menos um controle, e todo teste citado existe;
 * - SECURITY.md, security.txt e CODEOWNERS concordam sobre contato e dono;
 * - licenças como a ADR 0011 decidiu; runbook com os lembretes que têm data.
 */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

const ler = (caminho: string) => readFileSync(caminho, 'utf8');
const ID = /\b(?:ALL|BUILD|SITE|API|MCP|CLI|OPS|SUP|VM|AUDIO)-[A-Z]\d+\b/g;

test('controles: toda ameaça do modelo tem controle, e todo teste citado existe', () => {
  const modelo = ler('docs/seguranca/modelo-de-ameacas.md');
  const ameacas = [...modelo.matchAll(/^\| ((?:ALL|BUILD|SITE|API|MCP|CLI|OPS|SUP|VM|AUDIO)-[A-Z]\d+) \|/gm)].map((m) => m[1]);
  expect(ameacas.length).toBeGreaterThanOrEqual(50);

  const controles = ler('docs/seguranca/controles.md');
  const linhas = controles.split('\n').filter((l) => /^\| C\d{2} \|/.test(l));
  const cobertas = new Set(linhas.flatMap((l) => l.split('|')[3].match(ID) ?? []));
  expect(ameacas.filter((a) => !cobertas.has(a)), 'ameaças sem controle').toEqual([]);
  // E nenhum controle cita ameaça que não existe.
  expect([...cobertas].filter((a) => !ameacas.includes(a)), 'ameaças inventadas').toEqual([]);
  // Numeração contínua, sem repetição.
  expect(linhas.map((l) => l.split('|')[1].trim())).toEqual(linhas.map((_, i) => `C${String(i + 1).padStart(2, '0')}`));

  for (const doc of ['docs/seguranca/controles.md', 'docs/seguranca/modelo-de-ameacas.md']) {
    for (const [, arquivo] of ler(doc).matchAll(/`(tests\/[\w.-]+\.spec\.ts)`/g)) {
      expect(existsSync(arquivo), `${doc} cita ${arquivo}`).toBe(true);
    }
  }
});

test('SECURITY.md, security.txt e CODEOWNERS concordam', () => {
  const email = contatoSeguranca.replace(/^mailto:/, '');
  const security = ler('.github/SECURITY.md');
  expect(security).toContain(email);
  expect(security).toContain('Report a vulnerability');
  for (const prazo of ['3 dias úteis', '7 dias', '30 dias', '90 dias']) expect(security).toContain(prazo);
  expect(ler('dist/.well-known/security.txt')).toContain(`Contact: ${contatoSeguranca}`);

  const donos = ler('.github/CODEOWNERS').split('\n').filter((l) => l && !l.startsWith('#'));
  expect(donos[0]).toMatch(/^\*\s+@it0dan$/);
  for (const caminho of ['/.github/', '/deploy/', '/nucleo/', '/servidor/', '/marca/']) {
    expect(donos.some((l) => l.startsWith(`${caminho} `)), caminho).toBe(true);
  }
});

test('licenças: MIT no código, CC BY 4.0 no conteúdo, marca reservada (ADR 0011)', () => {
  const mit = ler('LICENSE');
  expect(mit).toMatch(/^MIT License\n\nCopyright \(c\) 2026 Danilo Amaral\n/);
  expect(mit).toContain('LICENSE-conteudo.md');
  const conteudo = ler('docs/LICENSE-conteudo.md');
  expect(conteudo).toContain('CC BY 4.0');
  expect(conteudo).toContain('todos os direitos reservados');
  expect(conteudo).toContain('voz sintética');
  // O índice público declara a mesma licença.
  const indice = JSON.parse(ler('dist/jardim.v1.json'));
  expect(indice.licenca.conteudo.id).toBe('CC-BY-4.0');
  expect(indice.licenca.codigo.id).toBe('MIT');
});

test('runbook: as seções e os lembretes com data', () => {
  const r = ler('docs/runbook.md');
  for (const secao of ['Primeira vez', 'Publicar uma mudança', 'Voltar versão', 'Trocar chaves', 'Resposta a incidente', 'Reconstruir do zero']) {
    expect(r, secao).toContain(secao);
  }
  expect(r).toContain('180 dias depois do último build');
  // A data da exceção do osv-scanner citada no runbook é a mesma do arquivo.
  const vence = ler('.github/osv-scanner.toml').match(/ignoreUntil = (\d{4})-(\d{2})-(\d{2})/)!;
  expect(r).toContain(`${vence[3]}/${vence[2]}/${vence[1]}`);
  expect(r).toContain('sem `preload`');
});

test('repositório público: toda nota no git tem publicar: true; rascunho _*.md fica fora (ALL-I5)', () => {
  const rastreadas = execFileSync('git', ['ls-files', '--cached', 'conteudo/textos'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  expect(rastreadas.length).toBeGreaterThan(0);
  for (const arquivo of rastreadas) {
    expect(arquivo, 'rascunho no git').not.toMatch(/\/_[^/]*$/);
    if (!/\.mdx?$/.test(arquivo)) continue;
    const { frontmatter } = parseFrontmatter(ler(arquivo));
    expect(frontmatter.publicar, `${arquivo} está no git, que é público: publique a nota ou renomeie para _${arquivo.split('/').pop()}`).toBe(true);
  }
  // O .gitignore realmente esconde o rascunho.
  const ignorado = execFileSync('git', ['check-ignore', '--no-index', 'conteudo/textos/pt/_rascunho.md'], { encoding: 'utf8' });
  expect(ignorado.trim()).toBe('conteudo/textos/pt/_rascunho.md');
});

test('trava do log contra um git de verdade: mudança sem registro falha, com registro passa, base perdida não passa calada (ADR 0027)', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'registro-'));
  try {
    const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args], { cwd: pasta, encoding: 'utf8' });
    const trava = (base = 'HEAD') => {
      const r = spawnSync(process.execPath, [resolve('scripts/registro.mjs'), base], { cwd: pasta, encoding: 'utf8' });
      return { codigo: r.status, saida: r.stdout + r.stderr };
    };
    const arquivo = join(pasta, 'conteudo/textos/pt/a.md');
    const texto = (corpo: string, log = '', regado = '2026-12-01') =>
      writeFileSync(arquivo, `---\ntitulo: A\ndescricao: D\nestagio: semente\nplantado: 2026-12-01\nregado: ${regado}\n${log}---\n\n${corpo}\n`);
    mkdirSync(join(pasta, 'conteudo/textos/pt'), { recursive: true });
    git('init', '-q');
    texto('Um.');
    git('add', '.');
    git('commit', '-qm', 'plantou(a)');

    expect(trava()).toMatchObject({ codigo: 0 });
    texto('Dois.');
    expect(trava().codigo).toBe(1);
    expect(trava().saida).toContain('conteudo/textos/pt/a.md: mudou texto sem linha nova');
    texto('Dois.', 'historico:\n  - data: 2026-12-02\n    gesto: regou\n    resumo: virou dois\n', '2026-12-02');
    expect(trava().codigo).toBe(0);
    rmSync(arquivo);
    expect(trava()).toMatchObject({ codigo: 0, saida: expect.stringContaining('saiu do jardim') });
    expect(trava('0000000000000000000000000000000000000000').codigo).toBe(2);
    expect(trava('--help').codigo).toBe(2);
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
});
