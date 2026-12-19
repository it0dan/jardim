/**
 * Gera site/styles/tokens.css a partir de marca/tokens.json, a fonte das cores, fontes e medidas.
 * `pnpm marca` grava; `node scripts/marca.mjs --conferir` só compara (usado pelos testes).
 */
import { readFile, writeFile } from 'node:fs/promises';

const DESTINO = 'site/styles/tokens.css';
const marca = JSON.parse(await readFile('marca/tokens.json', 'utf8'));

const temas = marca.color.themes.map((t) => t.id);
const cores = new Map(marca.color.tokens.map((t) => [t.name, t.value]));

/** Valor final de uma cor num tema: segue os apelidos `{outro-token}`. */
function cor(nome, tema) {
  const bruto = cores.get(nome);
  if (bruto === undefined) throw new Error(`marca/tokens.json: cor "${nome}" não existe`);
  const valor = typeof bruto === 'string' ? bruto : bruto[tema] ?? bruto[temas[0]];
  const apelido = valor.match(/^\{(.+)\}$/)?.[1];
  return apelido ? cor(apelido, tema) : valor;
}

const nomes = [...cores.keys()];
const fixas = nomes.filter((n) => typeof cores.get(n) === 'string');
const papeis = nomes.filter((n) => typeof cores.get(n) !== 'string');
const linhas = (pares) => pares.map(([n, v]) => `  --${n}: ${v};`).join('\n');
const medidas = ['spacing', 'radius', 'stroke'].flatMap((f) => marca[f].tokens.map((t) => [t.name, t.value]));

const css = [
  '/* arq: gerado a partir de tokens.json. Use data-tema="..." no <html>. */',
  `:root {\n${linhas([...fixas.map((n) => [n, cor(n)]), ...Object.entries(marca.type.families).map(([n, v]) => [`font-${n}`, v]), ...medidas])}\n}`,
  ...temas.map((tema, i) => `\n${i === 0 ? ':root, ' : ''}[data-tema="${tema}"] {\n${linhas(papeis.map((n) => [n, cor(n, tema)]))}\n}`),
].join('\n') + '\n';

if (process.argv.includes('--conferir')) {
  if ((await readFile(DESTINO, 'utf8')) !== css) {
    console.error(`${DESTINO} não bate com marca/tokens.json: rode pnpm marca.`);
    process.exit(1);
  }
} else {
  await writeFile(DESTINO, css);
  console.log(`marca: ${DESTINO} gerado`);
}
