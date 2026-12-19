// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import { rota } from './site/i18n/rotas.ts';
import { useTraducoes } from './site/i18n/ui.ts';
import { autoria } from './site/lib/markdown/autoria.ts';
import { conexoes } from './site/lib/markdown/conexoes.ts';
import { PASTA_NOTAS } from './site/lib/notas-em-disco.ts';
import { HASHES_INLINE } from './site/lib/scripts-inline.mjs';

const dev = process.argv.includes('dev');
// Só o teste de vazamento define: gera o site das notas de teste em outra pasta, sem tocar no dist/ nem no cache.
const saidaDeTeste = process.env.JARDIM_SAIDA;
const subsets = /** @type {[string, ...string[]]} */ (['latin', 'latin-ext']);

export default defineConfig({
  site: 'https://daniloamaral.me',
  // O site é um dos adaptadores do jardim: mora em site/, não em src/ (docs/adr/0025).
  srcDir: './site',
  publicDir: './site/public',
  ...(saidaDeTeste && { outDir: saidaDeTeste, cacheDir: `node_modules/.astro-${saidaDeTeste}` }),
  trailingSlash: 'always',
  i18n: {
    locales: ['pt', 'es'],
    defaultLocale: 'pt',
    routing: {
      prefixDefaultLocale: true,
      // A raiz "/" é nossa (site/pages/index.astro): escolhe o idioma pelo navegador.
      redirectToDefaultLocale: false,
    },
  },
  // Fontes baixadas no build e servidas pelo próprio site (offline e sem rastreio de terceiros).
  fonts: [
    { provider: fontProviders.fontsource(), name: 'Bricolage Grotesque', cssVariable: '--fonte-bricolage', weights: [700], subsets, fallbacks: ['sans-serif'] },
    { provider: fontProviders.fontsource(), name: 'Inter', cssVariable: '--fonte-inter', weights: [400, 600], subsets, fallbacks: ['sans-serif'] },
    { provider: fontProviders.fontsource(), name: 'JetBrains Mono', cssVariable: '--fonte-mono', weights: [400, 600], subsets, fallbacks: ['monospace'] },
  ],
  markdown: {
    // [[slug]] entre notas do jardim, resolvido no build (sem JS no cliente).
    processor: satteri({
      mdastPlugins: [autoria({
        pasta: PASTA_NOTAS,
        rotulo: (idioma) => useTraducoes(/** @type {'pt'|'es'} */ (idioma))('autoria.rotulo'),
        urlExplica: (idioma) => `${rota('jardim', /** @type {'pt'|'es'} */ (idioma))}#autoria`,
      }), conexoes({
        dev,
        urlDaNota: (idioma, slug) => `${rota('textos', /** @type {'pt'|'es'} */ (idioma))}${slug}/`,
        textoNaoPublicada: (idioma) => useTraducoes(/** @type {'pt'|'es'} */ (idioma))('conexao.naoPublicada'),
      })],
    }),
  },
  // CSP por <meta> com hash de cada script e <style> inline (SITE-T1). Só os atributos style=
  // (variáveis CSS calculadas por nota) usam 'unsafe-inline', em style-src-attr; scripts ficam
  // estritos. 'wasm-unsafe-eval' é exigido pelo Pagefind. frame-ancestors, HSTS e os demais
  // cabeçalhos vão no Caddy (deploy/Caddyfile): <meta> não aceita frame-ancestors.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        // Áudio das notas (passo 6, ADR 0021): só o domínio do bucket (BASE_AUDIO em nucleo/audio.ts).
        "media-src 'self' https://audio.daniloamaral.me",
        "manifest-src 'self'",
        "worker-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
      scriptDirective: { resources: ["'self'", "'wasm-unsafe-eval'"], hashes: HASHES_INLINE },
      styleDirective: { resources: ["'self'", { resource: "'unsafe-inline'", kind: 'attribute' }] },
    },
  },
  vite: {
    // O minificador de CSS (lightningcss) junta animation-timeline no atalho `animation`
    // (inválido nos navegadores) e remove o backdrop-filter sem prefixo, quebrando as
    // animações ligadas ao scroll. O CSS é pequeno e o servidor comprime (gzip/brotli).
    build: { cssMinify: false },
  },
  integrations: [
    sitemap({
      filter: (pagina) => !pagina.endsWith('/offline/'),
      i18n: { defaultLocale: 'pt', locales: { pt: 'pt-BR', es: 'es' } },
    }),
  ],
});
