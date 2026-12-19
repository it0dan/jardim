/**
 * Gera as imagens Open Graph (1200×630, Raiz · escuro) depois do `astro build`.
 *
 * Lê cada página em dist/, pega a <meta property="og:image"> (o Base.astro põe nela
 * data-titulo, data-caminho e data-descricao) e desenha o PNG no caminho que a meta aponta.
 * Cores vêm de site/styles/tokens.css; o logo é o SVG da marca (marca/logos).
 * satori (layout + texto em vetor) → sharp (PNG).
 */
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';

const DIST = process.env.JARDIM_SAIDA ?? 'dist';
const W = 1200;
const H = 630;

// Cores do tema Raiz · escuro (bloco `:root,[data-tema="raiz-escuro"]` dos tokens)
const tokens = await readFile('site/styles/tokens.css', 'utf8');
const bloco = tokens.match(/\[data-tema="raiz-escuro"\]\s*\{([^}]*)\}/)[1];
const cor = Object.fromEntries([...bloco.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));

const logo = `data:image/svg+xml;base64,${(await readFile('marca/logos/arq-logo-principal-raiz-escuro.svg')).toString('base64')}`;

const fonte = (pacote, arquivo) => readFile(`node_modules/@fontsource/${pacote}/files/${arquivo}`);
const fontes = [
  { name: 'Bricolage', weight: 700, data: await fonte('bricolage-grotesque', 'bricolage-grotesque-latin-700-normal.woff') },
  { name: 'Bricolage', weight: 700, data: await fonte('bricolage-grotesque', 'bricolage-grotesque-latin-ext-700-normal.woff') },
  { name: 'Inter', weight: 400, data: await fonte('inter', 'inter-latin-400-normal.woff') },
  { name: 'Inter', weight: 400, data: await fonte('inter', 'inter-latin-ext-400-normal.woff') },
  { name: 'Mono', weight: 400, data: await fonte('jetbrains-mono', 'jetbrains-mono-latin-400-normal.woff') },
  { name: 'Mono', weight: 400, data: await fonte('jetbrains-mono', 'jetbrains-mono-latin-ext-400-normal.woff') },
];

/** Elemento no formato que o satori entende (sem JSX). */
const h = (type, style, ...children) => ({ type, props: { style, children: children.flat() } });

function cartao({ titulo, caminho, descricao }) {
  const tamanho = titulo.length > 60 ? 60 : titulo.length > 34 ? 72 : 88;
  // Arquivo: `cat arquivo.md`; pasta: `cd caminho`. Corta com reticências se não couber numa linha.
  let comando = caminho.endsWith('.md') ? `cat ${caminho.split('/').pop()}` : `cd ${caminho}`;
  if (comando.length > 46) comando = `${comando.slice(0, 45)}…`;
  return h('div', {
    width: W, height: H, display: 'flex', flexDirection: 'column', gap: 96, position: 'relative',
    paddingTop: 64, paddingLeft: 80, paddingRight: 80, background: cor.bg, color: cor.ink, fontFamily: 'Inter',
  },
    h('div', { display: 'flex', flexShrink: 0, fontFamily: 'Mono', fontSize: 30, color: cor.ink },
      h('span', { color: cor.accent, marginRight: 18 }, 'dan@arq:~$'), h('span', {}, comando),
      h('span', { width: 16, height: 34, marginLeft: 10, background: cor.accent })),
    h('div', { display: 'flex', flexDirection: 'column', gap: 24, width: W - 160 },
      h('div', { display: 'flex', fontFamily: 'Bricolage', fontSize: tamanho, lineHeight: 1.05, letterSpacing: -1.5, width: W - 160 }, titulo),
      descricao ? h('div', { display: 'flex', fontSize: 32, lineHeight: 1.35, color: cor['ink-muted'], width: 900 }, descricao) : []),
    h('div', { position: 'absolute', left: 80, top: H - 64 - 100, width: W - 160, display: 'flex', height: 100, alignItems: 'flex-end', justifyContent: 'space-between' },
      { type: 'img', props: { src: logo, width: 142, height: 100 } },
      h('div', { display: 'flex', alignItems: 'center', gap: 14, fontFamily: 'Mono', fontSize: 28, color: cor['ink-muted'] },
        h('span', { width: 120, height: 4, borderRadius: 2, background: cor.branch }),
        h('span', { color: cor.leaf }, 'daniloamaral.me'))),
  );
}

const entidades = { amp: '&', quot: '"', '#39': "'", lt: '<', gt: '>', '#x27': "'" };
const decodifica = (s) => s.replace(/&(amp|quot|#39|#x27|lt|gt);/g, (_, e) => entidades[e]);
const atributos = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], decodifica(m[2])]));

async function* paginas(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* paginas(p);
    else if (e.name.endsWith('.html')) yield p;
  }
}

const feitas = new Set();
for await (const arquivo of paginas(DIST)) {
  const html = await readFile(arquivo, 'utf8');
  const tag = html.match(/<meta property="og:image"[^>]*>/)?.[0];
  if (!tag) continue;
  const a = atributos(tag);
  if (!a['data-titulo']) continue; // páginas que reaproveitam a imagem de outra (404, offline)
  const destino = join(DIST, new URL(a.content).pathname);
  if (feitas.has(destino)) continue;
  feitas.add(destino);
  const svg = await satori(cartao({ titulo: a['data-titulo'], caminho: a['data-caminho'], descricao: a['data-descricao'] }), { width: W, height: H, fonts: fontes });
  await mkdir(dirname(destino), { recursive: true });
  await writeFile(destino, await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toBuffer());
}
console.log(`og: ${feitas.size} imagens em ${DIST}/og/`);
