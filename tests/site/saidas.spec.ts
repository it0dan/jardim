import { test, expect } from '@playwright/test';
import { parseFrontmatter } from 'astro/markdown';
import { fechaIndice, type ConteudoDoIndice, type NotaPublica } from '../../nucleo/indice';
import { aiCatalog, feedAtom, llmsFullTxt, llmsTxt, notaMd, robotsTxt, ROBOS_DE_TREINO, securityTxt, urlMd } from '../../site/lib/saidas';

/** Saídas em texto (llms, .md, Atom, robots, security.txt) sobre um índice de teste. Sem build. */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

const nota = (sobre: Partial<NotaPublica> = {}): NotaPublica => ({
  idioma: 'pt', slug: 'uma-nota', chave: 'uma', titulo: 'Aspas "duplas" & <tags> [colchetes]', descricao: 'Descrição com & e <b>.', estagio: 'muda',
  plantado: '2026-12-01', regado: '2026-12-03', pilar: 'agentes', galho: 'raiz', comando: 'cat', etiquetas: ['agentes', 'mcp'],
  url: 'https://daniloamaral.me/pt/textos/uma-nota/', conteudo: '## Seção\n\nTexto com [link](https://daniloamaral.me/pt/textos/outra/).', conexoes: [], citadoPor: [],
  ...sobre,
});

const indice = fechaIndice({
  versao: 1, site: 'https://daniloamaral.me/', idiomas: ['pt', 'es'],
  licenca: { conteudo: { id: 'CC-BY-4.0', url: 'https://creativecommons.org/licenses/by/4.0/' }, codigo: { id: 'MIT' }, marca: 'reservada' },
  whoami: {
    nome: 'Danilo Amaral', apelido: 'Dan', site: 'https://daniloamaral.me/', links: [],
    textos: {
      pt: { profissao: 'arquiteto', bio: 'Bio pt.', url: 'https://daniloamaral.me/pt/sobre/' },
      es: { profissao: 'arquitecto', bio: 'Bio es.', url: 'https://daniloamaral.me/es/sobre-mi/' },
    },
  },
  pilares: [],
  textos: [nota(), nota({ idioma: 'es', slug: 'una-nota', titulo: 'Una nota', url: 'https://daniloamaral.me/es/textos/una-nota/', regado: '2026-12-09' })],
} satisfies ConteudoDoIndice, new Date('2026-12-12T00:00:00Z'));

test('urlMd põe .md no lugar da barra final', () => {
  expect(urlMd('https://daniloamaral.me/pt/textos/man-mcp/')).toBe('https://daniloamaral.me/pt/textos/man-mcp.md');
});

test('.md: frontmatter YAML válido (com aspas e & no título), título, corpo e fonte com licença', () => {
  const md = notaMd(indice.textos[0], indice);
  const { frontmatter, content } = parseFrontmatter(md);
  expect(frontmatter.titulo).toBe('Aspas "duplas" & <tags> [colchetes]');
  expect(frontmatter.etiquetas).toEqual(['agentes', 'mcp']);
  expect(frontmatter.licenca).toBe('CC-BY-4.0');
  expect(String(frontmatter.plantado).length).toBeGreaterThan(0);
  expect(content).toContain('# Aspas "duplas" & <tags> [colchetes]');
  expect(content).toContain('## Seção');
  expect(content).toContain('Fonte: https://daniloamaral.me/pt/textos/uma-nota/ · Danilo Amaral · Licença CC BY 4.0');
});

test('llms.txt segue o llmstxt.org: H1, resumo em citação, seção por idioma, links .md e Optional', () => {
  const txt = llmsTxt(indice);
  const linhas = txt.split('\n');
  expect(linhas[0]).toBe('# Danilo Amaral · arq');
  expect(linhas.find((l) => l.startsWith('> '))).toContain('CC BY 4.0');
  expect(txt.match(/^## .+$/gm)).toEqual(['## Português', '## Español', '## Optional']);
  // Colchetes do título escapados; o link aponta para o .md.
  expect(txt).toContain('- [Aspas "duplas" & <tags> \\[colchetes\\]](https://daniloamaral.me/pt/textos/uma-nota.md): Descrição com & e <b>.');
  expect(txt).toContain('(https://daniloamaral.me/es/textos/una-nota.md)');
  expect(txt).toContain('(https://daniloamaral.me/jardim.v1.json)');
  // MCP e API só entram quando o servidor está no ar (ADR 0030).
  const citaServidor = /ai-catalog|\/mcp|\/api\//;
  expect(llmsTxt(indice, false)).not.toMatch(citaServidor);
  const comServidor = llmsTxt(indice, true);
  expect(comServidor).toContain('(https://daniloamaral.me/.well-known/ai-catalog.json)');
  expect(comServidor).toContain('`/mcp`');
  expect(comServidor).toContain('`/api/v1/openapi.yaml`');
});

test('aiCatalog (SEP-2127): aponta o domínio para o cartão do servidor MCP', () => {
  const catalogo = JSON.parse(aiCatalog('https://daniloamaral.me/'));
  expect(catalogo).toEqual({
    specVersion: '1.0',
    entries: [{
      identifier: 'urn:air:daniloamaral.me:mcp:jardim',
      type: 'application/mcp-server-card+json',
      url: 'https://daniloamaral.me/mcp/server-card',
    }],
  });
});

test('llms-full.txt: só as notas do idioma, completas', () => {
  const pt = llmsFullTxt(indice, 'pt');
  expect(pt).toContain('# Aspas "duplas"');
  expect(pt).toContain('## Seção');
  expect(pt).toContain('Estágio: muda');
  expect(pt).not.toContain('Una nota');
  expect(llmsFullTxt(indice, 'es')).toContain('Etapa: plántula');
});

test('Atom: XML bem formado com texto escapado, uma entrada por nota do idioma e sem categoria repetida', () => {
  const xml = feedAtom(indice, 'pt');
  expect(xml.startsWith('<?xml version="1.0" encoding="utf-8"?>')).toBe(true);
  expect(xml).toContain('<title>Aspas &quot;duplas&quot; &amp; &lt;tags&gt; [colchetes]</title>');
  expect(xml).not.toMatch(/<b>|& /);
  expect(xml.match(/<entry>/g)).toHaveLength(1);
  expect(xml.match(/<category term="agentes"/g)).toHaveLength(1); // pilar e etiqueta iguais: uma vez só
  expect(xml).toContain('<updated>2026-12-03T00:00:00Z</updated>');
  expect(xml).toContain('<link rel="alternate" type="text/markdown" href="https://daniloamaral.me/pt/textos/uma-nota.md"/>');
});

test('robots.txt: todos liberados com Content-Signal; só os robôs de treino recusados; sitemap absoluto', () => {
  const txt = robotsTxt('https://daniloamaral.me/');
  const grupos = txt.split(/\n\n+/).filter((g) => /^User-agent:/m.test(g));
  const geral = grupos.find((g) => g.includes('User-agent: *'))!;
  expect(geral).toContain('Content-Signal: search=yes, ai-input=yes, ai-train=no');
  expect(geral).toContain('Allow: /');
  const treino = grupos.find((g) => g.includes('Disallow: /'))!;
  for (const robo of ROBOS_DE_TREINO) expect(treino).toContain(`User-agent: ${robo}`);
  // Busca e leitura a pedido não aparecem em grupo de bloqueio.
  for (const robo of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User']) {
    expect(treino).not.toContain(robo);
  }
  expect(txt).toContain('Sitemap: https://daniloamaral.me/sitemap-index.xml');
});

test('security.txt (RFC 9116): Contact, Expires no futuro e a menos de um ano, Canonical', () => {
  const hoje = new Date('2026-12-12T15:00:00Z');
  const txt = securityTxt('https://daniloamaral.me/', 'mailto:seguranca@exemplo.org', hoje);
  expect(txt).toContain('Contact: mailto:seguranca@exemplo.org');
  const expira = new Date(txt.match(/^Expires: (.+)$/m)![1]);
  expect(expira.valueOf()).toBeGreaterThan(hoje.valueOf());
  expect(expira.valueOf() - hoje.valueOf()).toBeLessThan(365 * 24 * 3600 * 1000);
  expect(txt).toContain('Canonical: https://daniloamaral.me/.well-known/security.txt');
});
