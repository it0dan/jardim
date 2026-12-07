// Copia a identidade arq (../arq/00-marca) para dentro do site e gera os ícones PNG do PWA.
// A fonte da verdade continua sendo a pasta da marca: rode `pnpm sync:marca`
// sempre que ela mudar, em vez de editar as cópias aqui.
import { cp, copyFile, mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const raiz = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const marca = path.resolve(raiz, process.argv[2] ?? '../arq/00-marca');
const destino = (...p) => path.join(raiz, ...p);

await mkdir(destino('public/marca'), { recursive: true });
await mkdir(destino('public/icones'), { recursive: true });
await copyFile(path.join(marca, 'tokens.css'), destino('src/styles/tokens.css'));
for (const grupo of ['Logos', 'Elementos', 'Icones']) {
  await cp(path.join(marca, 'assets', grupo), destino('public/marca', grupo.toLowerCase()), {
    recursive: true,
    filter: (origem) => !origem.endsWith('.md'),
  });
}

const icone = path.join(marca, 'assets/Logos/arq-icone-app.svg');
await copyFile(icone, destino('public/favicon.svg'));

// Ícones do app: o SVG da marca já tem fundo Mata noite com cantos de 56/240.
const svg = await readFile(icone);
for (const lado of [32, 180, 192, 512]) {
  await sharp(svg, { density: 384 }).resize(lado, lado).png().toFile(destino(`public/icones/icone-${lado}.png`));
}
// Maskable: quadrado cheio (o sistema recorta), com o monograma dentro da zona segura (80%).
const fundo = '#14271d';
const miolo = await sharp(svg, { density: 384 }).resize(400, 400).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: fundo } })
  .composite([{ input: miolo, gravity: 'center' }])
  .png()
  .toFile(destino('public/icones/icone-maskable-512.png'));

console.log(`✓ marca sincronizada de ${marca}`);
