/**
 * JSON-LD (schema.org) a partir do Índice público: Person na home e no Sobre, Article nas notas.
 * Só o que já é público; links de redes só quando reais (o índice já filtra os TODO).
 */
import { infoIdioma, type Idioma } from '@/i18n/config';
import { pilares } from '@/i18n/ui';
import type { IndicePublico, NotaPublica } from './jardim/esquema-indice';

const idDaPessoa = (indice: IndicePublico) => `${indice.site}#dan`;

export function pessoa(indice: IndicePublico, idioma: Idioma) {
  const { whoami } = indice;
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': idDaPessoa(indice),
    name: whoami.nome,
    alternateName: whoami.apelido,
    url: whoami.site,
    jobTitle: whoami.textos[idioma].profissao,
    description: whoami.textos[idioma].bio,
    knowsLanguage: Object.values(infoIdioma).map((i) => i.html),
    ...(whoami.links.some((l) => l.href.startsWith('https://')) && {
      sameAs: whoami.links.filter((l) => l.href.startsWith('https://')).map((l) => l.href),
    }),
  };
}

export function artigo(nota: NotaPublica, indice: IndicePublico) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: nota.titulo,
    description: nota.descricao,
    url: nota.url,
    mainEntityOfPage: nota.url,
    inLanguage: infoIdioma[nota.idioma].html,
    datePublished: nota.plantado,
    dateModified: nota.regado,
    articleSection: pilares[nota.pilar][nota.idioma],
    ...(nota.etiquetas.length && { keywords: nota.etiquetas.join(', ') }),
    author: { '@type': 'Person', '@id': idDaPessoa(indice), name: indice.whoami.nome, url: indice.whoami.site },
    license: indice.licenca.conteudo.url,
    isAccessibleForFree: true,
  };
}
