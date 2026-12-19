/**
 * Scripts que precisam rodar inline (antes da primeira pintura ou antes de qualquer carga).
 * Ficam aqui, como texto, para que a página e a CSP usem exatamente a mesma string:
 * `astro.config.mjs` soma o hash de cada um em `script-src` (SITE-T1). O Astro só calcula
 * sozinho o hash dos scripts que ele processa; os `is:inline` dependem desta lista.
 * Mudou um script? O hash muda junto no próximo build; `tests/site/seguranca-site.spec.ts` confere.
 */
import { createHash } from 'node:crypto';

/** Tema antes da primeira pintura (sem piscar). Padrão: o do sistema. */
export const SCRIPT_TEMA = `(function () {
  var p = 'auto';
  try { p = localStorage.getItem('tema') || 'auto'; } catch (e) {}
  var escuro = p === 'escuro' || (p === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.tema = escuro ? 'raiz-escuro' : 'raiz-claro';
  document.documentElement.dataset.preferencia = p;
})();`;

/** "/" escolhe /pt/ ou /es/ pelo navegador (sem JS, o meta refresh leva para /pt/). */
export const SCRIPT_IDIOMA = `(function () {
  var salvo = null;
  try { salvo = localStorage.getItem('idioma'); } catch (e) {}
  var langs = navigator.languages || [navigator.language || ''];
  var es = salvo ? salvo === 'es' : langs.some(function (l) { return /^es\\b/i.test(l); });
  location.replace(es ? '/es/' : '/pt/');
})();`;

/** Speculation Rules: pré-renderiza links internos (exceto JSON) com prioridade moderada. */
export const REGRAS_ESPECULACAO = JSON.stringify({
  prerender: [{ where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/*.json' } }] }, eagerness: 'moderate' }],
});

/** @param {string} texto */
export const hashCsp = (texto) => /** @type {`sha256-${string}`} */ (`sha256-${createHash('sha256').update(texto).digest('base64')}`);

export const HASHES_INLINE = [SCRIPT_TEMA, SCRIPT_IDIOMA, REGRAS_ESPECULACAO].map(hashCsp);
