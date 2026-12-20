/**
 * Trava do log (ADR 0027): compara conteudo/textos/ com outro commit e falha se um texto mudou sem registro.
 *
 *     node scripts/registro.mjs <commit>      # ou BASE=<commit> node scripts/registro.mjs
 *
 * No CI: em pull request, contra a `main`; em push, contra o commit anterior (previa.yml).
 * Texto novo é o plantio, e não precisa de linha. Texto apagado só gera aviso: se algo expôs alguém,
 * tirar do ar não pode esperar por um portão.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parseFrontmatter } from 'astro/markdown';
import { faltaNoLog } from '../nucleo/registro.ts';

const PASTA = 'conteudo/textos';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

const base = process.argv[2] ?? process.env.BASE ?? '';
if (!/^[\w./~^-]+$/.test(base) || base.startsWith('-')) {
  console.error('[registro] diga com qual commit comparar: node scripts/registro.mjs origin/main');
  process.exit(2);
}
let commit;
try {
  commit = git('rev-parse', '--verify', `${base}^{commit}`).trim();
} catch {
  // Sem a base não dá para saber o que mudou: melhor parar do que passar calado.
  console.error(`[registro] não achei o commit "${base}". No CI, o checkout precisa de fetch-depth: 0.`);
  process.exit(2);
}

function versao(texto) {
  const { frontmatter: f, content } = parseFrontmatter(texto);
  return {
    titulo: String(f.titulo ?? ''), descricao: String(f.descricao ?? ''), estagio: String(f.estagio ?? ''),
    plantado: new Date(f.plantado), corpo: content,
    historico: (f.historico ?? []).map((h) => ({ data: new Date(h.data), gesto: String(h.gesto), resumo: String(h.resumo) })),
  };
}

const antigos = git('ls-tree', '-r', '-z', '--name-only', commit, '--', PASTA).split('\0').filter((f) => /\.mdx?$/.test(f));
let erros = 0;
for (const arquivo of antigos) {
  if (!existsSync(arquivo)) {
    console.warn(`[registro] aviso: ${arquivo} saiu do jardim. O endereço dele deixa de existir.`);
    continue;
  }
  for (const problema of faltaNoLog(versao(git('show', `${commit}:${arquivo}`)), versao(readFileSync(arquivo, 'utf8')))) {
    console.error(`[registro] ${arquivo}: ${problema}`);
    erros++;
  }
}
if (erros) process.exit(1);
console.log(`[registro] ${antigos.length} texto(s) conferido(s) contra ${commit.slice(0, 7)}: log em dia.`);
