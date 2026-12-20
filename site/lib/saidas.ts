/**
 * Saídas em texto para agentes, leitores de feed e robôs, todas a partir do Índice público
 * (nunca do conteúdo cru): llms.txt, llms-full.txt, .md de cada nota, Atom, robots.txt e security.txt.
 * Funções puras: recebem o índice e devolvem texto, para serem testadas sem build.
 */
import type { Idioma } from '@/i18n/config';
import { infoIdioma } from '@/i18n/config';
import { rota } from '@/i18n/rotas';
import { estagios, pilares, useTraducoes } from '@/i18n/ui';
import { NO_AR } from '@/lib/no-ar';
import type { IndicePublico, NotaPublica } from '@nucleo/indice';

/** `/pt/textos/slug/` → `/pt/textos/slug.md` (a versão Markdown mora ao lado da página). */
export const urlMd = (url: string) => url.replace(/\/$/, '.md');

const notasEm = (indice: IndicePublico, idioma: Idioma) => indice.textos.filter((n) => n.idioma === idioma);

/** String YAML segura: JSON é YAML válido, com aspas e escapes. */
const yaml = (valor: string) => JSON.stringify(valor);

/** Escapa texto para XML (conteúdo e atributos). */
const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/** Texto de link Markdown sem `[`/`]` soltos. */
const link = (texto: string) => texto.replace(/[[\]\\]/g, '\\$&');

const urlDe = (indice: IndicePublico, caminho: string) => new URL(caminho, indice.site).href;

/** `CC-BY-4.0` (identificador SPDX) → `CC BY 4.0` (nome que as pessoas leem). */
const nomeDaLicenca = (indice: IndicePublico) => indice.licenca.conteudo.id.replace(/-/g, ' ');

/** Versão Markdown de uma nota: frontmatter com os metadados públicos, título, corpo e fonte. */
export function notaMd(nota: NotaPublica, indice: IndicePublico): string {
  const t = useTraducoes(nota.idioma);
  const meta = [
    `titulo: ${yaml(nota.titulo)}`,
    `descricao: ${yaml(nota.descricao)}`,
    `idioma: ${infoIdioma[nota.idioma].html}`,
    `estagio: ${nota.estagio}`,
    `plantado: ${nota.plantado}`,
    `regado: ${nota.regado}`,
    `pilar: ${nota.pilar}`,
    `galho: ${nota.galho}`,
    `etiquetas: [${nota.etiquetas.map(yaml).join(', ')}]`,
    `url: ${nota.url}`,
    `autor: ${yaml(indice.whoami.nome)}`,
    `licenca: ${indice.licenca.conteudo.id}`,
  ];
  return [
    '---', ...meta, '---', '',
    `# ${nota.titulo}`, '',
    nota.conteudo, '',
    '---', '',
    `${t('saidas.fonte')}: ${nota.url} · ${indice.whoami.nome} · ${t('saidas.licenca')} ${nomeDaLicenca(indice)} (${indice.licenca.conteudo.url})`, '',
  ].join('\n');
}

/**
 * `/llms.txt` no formato do llmstxt.org: H1, resumo, uma seção por idioma e uma seção Optional.
 * O MCP e a API só aparecem quando o servidor está no ar: agente não pode ser mandado para um 404.
 */
export function llmsTxt(indice: IndicePublico, servidorNoAr = NO_AR.servidor): string {
  const { pt, es } = indice.whoami.textos;
  const secao = (idioma: Idioma, titulo: string) => [
    `## ${titulo}`, '',
    ...notasEm(indice, idioma).map((n) => `- [${link(n.titulo)}](${urlMd(n.url)}): ${n.descricao}`),
    `- [${idioma === 'pt' ? 'Todos os textos em português, num arquivo só' : 'Todos los textos en español, en un solo archivo'}](${urlDe(indice, `/${idioma}/llms-full.txt`)})`,
    '',
  ];
  return [
    `# ${indice.whoami.nome} · arq`, '',
    `> Jardim digital de ${indice.whoami.nome} (${indice.whoami.apelido}): ${pt.profissao}. Textos em português (pt-BR) e espanhol (es-419), sob licença ${nomeDaLicenca(indice)}.`, '',
    `${pt.bio} / ${es.bio}`, '',
    'Cada texto tem uma página HTML e uma versão Markdown no mesmo caminho, terminando em `.md`. Estágios: semente (ideia bruta), muda (em revisão), perene (maduro). Cada texto tem `plantado` (quando nasceu) e `regado` (última revisão).', '',
    ...secao('pt', 'Português'),
    ...secao('es', 'Español'),
    '## Optional', '',
    `- [Índice público (JSON)](${urlDe(indice, '/jardim.v1.json')}): todos os textos públicos, pilares e quem sou, num arquivo só`,
    ...(servidorNoAr ? [`- [Catálogo de IA e MCP (JSON)](${urlDe(indice, '/.well-known/ai-catalog.json')}): descoberta do servidor MCP sem estado em \`/mcp\` (revisão 2026-07-28; contrato da API REST em \`/api/v1/openapi.yaml\`)`] : []),
    `- [Feed Atom em português](${urlDe(indice, '/pt/feed.xml')})`,
    `- [Feed Atom en español](${urlDe(indice, '/es/feed.xml')})`,
    `- [Como ler o jardim](${urlDe(indice, rota('jardim', 'pt'))}): pastas, partes e estágios · [Cómo leer el jardín](${urlDe(indice, rota('jardim', 'es'))})`,
    `- [Sobre](${pt.url}) · [Sobre mí](${es.url})`,
    '',
  ].join('\n');
}

/** `/<idioma>/llms-full.txt`: todas as notas públicas de um idioma, completas, em Markdown. */
export function llmsFullTxt(indice: IndicePublico, idioma: Idioma): string {
  const t = useTraducoes(idioma);
  const notas = notasEm(indice, idioma).flatMap((n) => [
    '---', '',
    `# ${n.titulo}`, '',
    `> ${n.descricao}`, '',
    `- URL: ${n.url}`,
    `- ${t('saidas.estagio')}: ${estagios[n.estagio][idioma]}`,
    `- ${t('saidas.plantado')}: ${n.plantado} · ${t('saidas.regado')}: ${n.regado}`,
    `- ${t('saidas.pilar')}: ${pilares[n.pilar][idioma]} (${n.galho})`,
    '',
    n.conteudo, '',
  ]);
  return [
    `# ${indice.whoami.nome} · ${t('saidas.textos')} (${infoIdioma[idioma].html})`, '',
    `> ${indice.whoami.textos[idioma].bio} ${t('saidas.licenca')} ${nomeDaLicenca(indice)}: ${indice.licenca.conteudo.url}`, '',
    ...notas,
  ].join('\n');
}

/** Feed Atom (RFC 4287) de um idioma: resumo e links (HTML e Markdown) de cada nota pública, regadas por último primeiro. */
export function feedAtom(indice: IndicePublico, idioma: Idioma): string {
  const t = useTraducoes(idioma);
  const notas = notasEm(indice, idioma);
  const atualizado = notas.map((n) => n.regado).sort().at(-1) ?? indice.geradoEm.slice(0, 10);
  const dia = (d: string) => `${d}T00:00:00Z`;
  const self = urlDe(indice, `/${idioma}/feed.xml`);
  const textos = urlDe(indice, rota('textos', idioma));
  const entradas = notas.map((n) => [
    '  <entry>',
    `    <id>${xml(n.url)}</id>`,
    `    <title>${xml(n.titulo)}</title>`,
    `    <link rel="alternate" type="text/html" href="${xml(n.url)}"/>`,
    `    <link rel="alternate" type="text/markdown" href="${xml(urlMd(n.url))}"/>`,
    `    <published>${dia(n.plantado)}</published>`,
    `    <updated>${dia(n.regado)}</updated>`,
    `    <summary>${xml(n.descricao)}</summary>`,
    `    <category term="${xml(n.pilar)}" label="${xml(pilares[n.pilar][idioma])}"/>`,
    ...n.etiquetas.filter((e) => e !== n.pilar).map((e) => `    <category term="${xml(e)}"/>`),
    '  </entry>',
  ].join('\n'));
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    `<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${infoIdioma[idioma].html}">`,
    `  <id>${xml(urlDe(indice, rota('inicio', idioma)))}</id>`,
    `  <title>${xml(`${indice.whoami.nome} · ${t('saidas.textos')}`)}</title>`,
    `  <subtitle>${xml(t('site.descricao'))}</subtitle>`,
    `  <link rel="self" type="application/atom+xml" href="${xml(self)}"/>`,
    `  <link rel="alternate" type="text/html" href="${xml(textos)}"/>`,
    `  <updated>${dia(atualizado)}</updated>`,
    `  <author><name>${xml(indice.whoami.nome)}</name><uri>${xml(indice.whoami.site)}</uri></author>`,
    `  <rights>${xml(`${nomeDaLicenca(indice)} · ${indice.licenca.conteudo.url}`)}</rights>`,
    ...entradas,
    '</feed>',
    '',
  ].join('\n');
}

/**
 * Robôs de treino de IA recusados (docs/adr/0010-robots-e-bots-de-ia.md).
 * Google-Extended e Applebot-Extended não são robôs: são sinais lidos pelo Googlebot e pelo Applebot.
 * Nomes conferidos nas páginas oficiais em 12/12/2026.
 */
export const ROBOS_DE_TREINO = ['GPTBot', 'ClaudeBot', 'CCBot', 'Google-Extended', 'Applebot-Extended', 'Meta-ExternalAgent', 'Bytespider'] as const;

/** robots.txt: busca e leitura a pedido liberadas; treino recusado; sinais de conteúdo. */
export function robotsTxt(site: string): string {
  return [
    '# robots.txt · daniloamaral.me',
    '# Política: busca e leitura a pedido, sim; treino de modelos de IA, não.',
    '# Decisão registrada em docs/adr/0010-robots-e-bots-de-ia.md',
    '# Content-Signal (contentsignals.org): search = índice de busca; ai-input = fonte de uma resposta de IA, com link; ai-train = treino de modelos.',
    '',
    'User-agent: *',
    'Content-Signal: search=yes, ai-input=yes, ai-train=no',
    'Allow: /',
    '',
    '# Treino de modelos de IA',
    ...ROBOS_DE_TREINO.map((r) => `User-agent: ${r}`),
    'Disallow: /',
    '',
    `Sitemap: ${new URL('/sitemap-index.xml', site).href}`,
    '',
  ].join('\n');
}

/**
 * security.txt (RFC 9116). `Expires` é obrigatório e no máximo um ano à frente: o build
 * renova a cada publicação. Sem contato real, não existe (ver contatoSeguranca em site/lib/redes.ts).
 */
export function securityTxt(site: string, contato: string, hoje = new Date()): string {
  const expira = new Date(hoje);
  expira.setUTCDate(expira.getUTCDate() + 180);
  expira.setUTCHours(0, 0, 0, 0);
  return [
    `Contact: ${contato}`,
    `Expires: ${expira.toISOString()}`,
    'Preferred-Languages: pt, es, en',
    `Canonical: ${new URL('/.well-known/security.txt', site).href}`,
    '',
  ].join('\n');
}

/**
 * /.well-known/api-catalog (RFC 9727): linkset (RFC 9264) que aponta a API, o contrato e a
 * saúde do serviço, para clientes e agentes acharem a API sem documentação à parte.
 */
export function apiCatalog(site: string): string {
  const url = (caminho: string) => new URL(caminho, site).href;
  return `${JSON.stringify({
    linkset: [{
      anchor: url('/api/v1'),
      'service-desc': [{ href: url('/api/v1/openapi.yaml'), type: 'application/yaml' }],
      status: [{ href: url('/healthz'), type: 'text/plain' }],
      license: [{ href: 'https://creativecommons.org/licenses/by/4.0/' }],
    }],
  }, null, 2)}\n`;
}

/**
 * /.well-known/ai-catalog.json (SEP-2127, MCP Server Cards): descoberta em nível de domínio
 * que aponta clientes e registros de IA para o cartão do servidor MCP em /mcp/server-card.
 */
export function aiCatalog(site: string): string {
  const base = new URL(site);
  return `${JSON.stringify({
    specVersion: '1.0',
    entries: [{
      identifier: `urn:air:${base.hostname}:mcp:jardim`,
      type: 'application/mcp-server-card+json',
      url: new URL('/mcp/server-card', base).href,
    }],
  }, null, 2)}\n`;
}
