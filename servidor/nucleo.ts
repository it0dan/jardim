/**
 * Núcleo do jardim servido: lê o índice público e responde perguntas sobre ele (listar,
 * ler, buscar). Não sabe nada de HTTP nem de MCP; API, MCP e CLI são adaptadores finos.
 *
 * Só conhece o índice público (docs/adr/0005-indice-publico-como-unica-fonte.md): nota não
 * publicada não existe aqui, então não há filtro de visibilidade para errar.
 *
 * Toda saída é montada campo a campo (lista de permissão), nunca espalhando o objeto do
 * índice: campo novo no índice não aparece na API sem passar pelo contrato.
 */
import type { IndicePublico, NotaPublica } from '../src/lib/jardim/esquema-indice.ts';

export type Idioma = NotaPublica['idioma'];
export type Filtros = {
  idioma?: Idioma;
  pilar?: NotaPublica['pilar'];
  galho?: NotaPublica['galho'];
  estagio?: NotaPublica['estagio'];
  etiqueta?: string;
};

/** Minúsculas e sem acentos: "Ética" e "etica" são a mesma busca. */
export const normaliza = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Ordem do jardim: regada mais recente, depois plantada mais recente, depois idioma e slug. */
function ordem(a: NotaPublica, b: NotaPublica): number {
  return b.regado.localeCompare(a.regado) || b.plantado.localeCompare(a.plantado)
    || a.idioma.localeCompare(b.idioma) || a.slug.localeCompare(b.slug);
}

export function criaNucleo(indice: IndicePublico) {
  const base = indice.site.replace(/\/$/, '');
  const notas = [...indice.notas].sort(ordem);
  const chave = (idioma: string, slug: string) => `${idioma}/${slug}`;
  const porEndereco = new Map(notas.map((n) => [chave(n.idioma, n.slug), n]));
  const normalizadas = new Map(notas.map((n) => [n, {
    titulo: normaliza(n.titulo),
    descricao: normaliza(n.descricao),
    etiquetas: n.etiquetas.map(normaliza),
    conteudo: normaliza(n.conteudo),
  }]));

  const urlDaApi = (n: NotaPublica) => `${base}/api/v1/notas/${n.idioma}/${n.slug}`;
  const traducaoDe = (n: NotaPublica) => notas.find((o) => o.chave === n.chave && o.idioma !== n.idioma);

  function resumo(n: NotaPublica) {
    const traducao = traducaoDe(n);
    return {
      idioma: n.idioma, slug: n.slug, chave: n.chave, titulo: n.titulo, descricao: n.descricao,
      estagio: n.estagio, plantado: n.plantado, regado: n.regado, pilar: n.pilar, galho: n.galho,
      comando: n.comando, etiquetas: [...n.etiquetas], url: n.url,
      conexoes: [...n.conexoes], citadoPor: [...n.citadoPor],
      ...(n.audio ? { audio: { url: n.audio.url, duracao: n.audio.duracao, voz: n.audio.voz, sintetica: n.audio.sintetica } } : {}),
      links: {
        self: urlDaApi(n),
        markdown: n.url.replace(/\/$/, '.md'),
        ...(traducao ? { traducao: urlDaApi(traducao) } : {}),
      },
    };
  }

  const completa = (n: NotaPublica) => ({ ...resumo(n), conteudo: n.conteudo });

  function elo(n: NotaPublica) {
    return {
      idioma: n.idioma, slug: n.slug, titulo: n.titulo, descricao: n.descricao,
      estagio: n.estagio, pilar: n.pilar, galho: n.galho,
      url: n.url, markdown: n.url.replace(/\/$/, '.md'),
    };
  }

  function filtra(f: Filtros): NotaPublica[] {
    const etiqueta = f.etiqueta === undefined ? undefined : normaliza(f.etiqueta);
    return notas.filter((n) =>
      (!f.idioma || n.idioma === f.idioma) && (!f.pilar || n.pilar === f.pilar)
      && (!f.galho || n.galho === f.galho) && (!f.estagio || n.estagio === f.estagio)
      && (etiqueta === undefined || normalizadas.get(n)!.etiquetas.includes(etiqueta)));
  }

  return {
    /** Hash do índice: muda a cada publicação; prende cursores e ETags ao conteúdo. */
    hash: indice.hash,
    base,

    /** Uma página da lista. `proxima` é a posição do primeiro item da próxima página, ou null. */
    listar(filtros: Filtros, posicao: number, limite: number) {
      const todas = filtra(filtros);
      const pagina = todas.slice(posicao, posicao + limite);
      const fim = posicao + pagina.length;
      return { itens: pagina.map(resumo), total: todas.length, proxima: fim < todas.length ? fim : null };
    },

    ler(idioma: string, slug: string) {
      const n = porEndereco.get(chave(idioma, slug));
      return n ? completa(n) : undefined;
    },

    /**
     * Busca por texto simples (`includes`, sem regex: nada de padrão patológico). Peso por
     * campo em potências de 2, então achar no título sempre vence achar só no corpo.
     */
    buscar(q: string, filtrosOuIdioma: Filtros | Idioma | undefined, limite: number) {
      const filtros: Filtros = typeof filtrosOuIdioma === 'string' ? { idioma: filtrosOuIdioma } : (filtrosOuIdioma ?? {});
      const termo = normaliza(q.trim());
      return filtra(filtros)
        .map((n, i) => {
          const t = normalizadas.get(n)!;
          const peso = (t.titulo.includes(termo) ? 8 : 0) + (t.descricao.includes(termo) ? 4 : 0)
            + (t.etiquetas.some((e) => e.includes(termo)) ? 2 : 0) + (t.conteudo.includes(termo) ? 1 : 0);
          return { n, i, peso };
        })
        .filter((r) => r.peso > 0)
        .sort((a, b) => b.peso - a.peso || a.i - b.i)
        .slice(0, limite)
        .map((r) => resumo(r.n));
    },

    /** Notas públicas ligadas a uma nota: saídas (`conexoes`), entradas (`citadoPor`) e tradução. */
    conexoes(idioma: string, slug: string) {
      const n = porEndereco.get(chave(idioma, slug));
      if (!n) return undefined;
      const alvo = (s: string) => porEndereco.get(chave(n.idioma, s));
      const traducao = traducaoDe(n);
      return {
        nota: elo(n),
        conexoes: n.conexoes.map(alvo).filter((x): x is NotaPublica => x !== undefined).map(elo),
        citadoPor: n.citadoPor.map(alvo).filter((x): x is NotaPublica => x !== undefined).map(elo),
        ...(traducao ? { traducao: elo(traducao) } : {}),
      };
    },

    pilares: () => indice.pilares.map((p) => ({
      chave: p.chave, galho: p.galho,
      nome: { pt: p.nome.pt, es: p.nome.es },
      notas: { pt: p.notas.pt, es: p.notas.es },
    })),

    palestras: () => [...indice.palestras]
      .sort((a, b) => b.data.localeCompare(a.data))
      .map((p) => ({
        titulo: p.titulo, evento: p.evento, local: p.local, data: p.data, idioma: p.idioma,
        ...(p.slides ? { slides: p.slides } : {}),
        ...(p.video ? { video: p.video } : {}),
      })),

    whoami: () => {
      const w = indice.whoami;
      const textos = (i: Idioma) => ({ profissao: w.textos[i].profissao, bio: w.textos[i].bio, url: w.textos[i].url });
      return {
        nome: w.nome, apelido: w.apelido, site: w.site,
        textos: { pt: textos('pt'), es: textos('es') },
        links: w.links.map((l) => ({ nome: l.nome, rotulo: l.rotulo, href: l.href })),
      };
    },
  };
}

export type Nucleo = ReturnType<typeof criaNucleo>;
