// Copia a identidade arq (../arq/00-marca) para dentro do site: tokens, assets da marca, favicon e ícones do app.
// A fonte da verdade continua sendo a pasta da marca: rode `pnpm sync:marca`
// sempre que ela mudar, em vez de editar as cópias aqui.
import { cp, copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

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

// Favicon e ícones do app: prontos no kit v2 (assets/Web), com o símbolo (o "a" com broto).
// Os nomes de destino são os que o site já usa (Base.astro, manifest, sw.js): nenhuma URL muda.
const web = (arquivo) => path.join(marca, 'assets/Web', arquivo);
const icones = {
  'favicon.svg': 'public/favicon.svg',
  'favicon.ico': 'public/favicon.ico',
  'favicon-32.png': 'public/icones/icone-32.png',
  'apple-touch-icon.png': 'public/icones/icone-180.png',
  'icon-192.png': 'public/icones/icone-192.png',
  'icon-512.png': 'public/icones/icone-512.png',
  'icon-maskable-512.png': 'public/icones/icone-maskable-512.png',
};
for (const [origem, alvo] of Object.entries(icones)) await copyFile(web(origem), destino(alvo));

console.log(`✓ marca sincronizada de ${marca}`);
