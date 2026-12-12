import { test, expect } from '@playwright/test';
import { hashDoIndice, IndicePublico } from '../src/lib/jardim/esquema-indice';

/**
 * Índice público do build real, servido como o servidor vai lê-lo.
 * Confere contrato, hash e que ele concorda com o índice da paleta (que já passa pelo filtro do site).
 */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

test('/jardim.v1.json segue o contrato, tem hash certo e as mesmas notas do site', async ({ request }) => {
  const resposta = await request.get('/jardim.v1.json');
  expect(resposta.status()).toBe(200);
  expect(resposta.headers()['content-type']).toContain('application/json');
  const indice = IndicePublico.parse(await resposta.json());

  expect(indice.versao).toBe(1);
  expect(hashDoIndice(indice)).toBe(indice.hash);
  expect(indice.licenca.conteudo.id).toBe('CC-BY-4.0');

  for (const idioma of ['pt', 'es'] as const) {
    const paleta = await (await request.get(`/${idioma}/indice.json`)).json() as { textos: { slug: string; url: string }[] };
    const doIndice = indice.notas.filter((n) => n.idioma === idioma);
    expect(doIndice.map((n) => n.slug), `notas em ${idioma}`).toEqual(paleta.textos.map((t) => t.slug));
    for (const n of doIndice) {
      expect(new URL(n.url).pathname).toBe(paleta.textos.find((t) => t.slug === n.slug)!.url);
      // A URL da nota existe de verdade no build.
      expect((await request.get(new URL(n.url).pathname)).status(), n.url).toBe(200);
    }
  }

  // Links de redes ainda TODO não saem.
  expect(JSON.stringify(indice.whoami)).not.toContain('TODO');
});
