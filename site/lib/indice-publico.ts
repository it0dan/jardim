/**
 * Monta o Índice público (`/jardim.v1.json`), a única fonte de API, MCP e CLI.
 * Tudo parte de `textosEm`/`citadoPor` (filtro `visivel`): nada aqui escolhe notas por conta própria.
 * Contrato e validação em nucleo/indice.ts.
 */
import { idiomas, type Idioma } from '@/i18n/config';
import { rota } from '@/i18n/rotas';
import { pilares, useTraducoes, type Pilar } from '@/i18n/ui';
import { marcarAutoriaMd } from '@nucleo/autoria';
import { resolverConexoesMd } from '@nucleo/conexoes';
import { conexoesDe } from '@nucleo/notas';
import { audioDa, type ManifestoAudio } from '@nucleo/audio';
import { fechaIndice, VERSAO_INDICE, type IndicePublico, type NotaPublica } from '@nucleo/indice';
import { carregaManifesto } from './manifesto-audio';
import { mapaDeNotas } from './notas-em-disco';
import { ehReal, redes } from './redes';
import { citadoPor, contagemPorPilar, galhoDo, slugDo, textosEm, urlDo, type Texto } from './textos';

const dia = (data: Date) => data.toISOString().slice(0, 10);

async function notaPublica(texto: Texto, idioma: Idioma, publicos: Set<string>, site: URL, manifesto: ManifestoAudio): Promise<NotaPublica> {
  const d = texto.data;
  const absoluta = (caminho: string) => new URL(caminho, site).href;
  const nota: NotaPublica = {
    idioma,
    slug: slugDo(texto),
    chave: d.chave,
    titulo: d.titulo,
    descricao: d.descricao,
    estagio: d.estagio,
    plantado: dia(d.plantado),
    regado: dia(d.regado),
    pilar: d.pilar,
    galho: galhoDo(texto),
    comando: d.comando,
    etiquetas: d.etiquetas,
    url: absoluta(urlDo(texto)),
    conteudo: resolverConexoesMd(marcarAutoriaMd(texto.body, useTraducoes(idioma)('autoria.rotulo')), {
      idioma,
      notas: mapaDeNotas(),
      urlDaNota: (i, slug) => absoluta(`${rota('textos', i as Idioma)}${slug}/`),
      textoNaoPublicada: (i) => useTraducoes(i as Idioma)('conexao.naoPublicada'),
      dev: import.meta.env.DEV,
    }).trim(),
    conexoes: conexoesDe(texto.body).filter((slug) => publicos.has(slug)),
    citadoPor: (await citadoPor(texto)).map(slugDo),
  };
  // Áudio só pelo hash do texto público: nota privada nunca é procurada no manifesto (AUDIO-I1).
  const audio = audioDa(manifesto, nota);
  return audio ? { ...nota, audio } : nota;
}

let doBuild: Promise<IndicePublico> | undefined;

/**
 * O índice desta execução: no build, montado uma vez e compartilhado por todas as saídas
 * (jardim.v1.json, .md, llms, feeds, JSON-LD), com o mesmo `geradoEm` e o mesmo hash.
 * No `pnpm dev`, remontado a cada pedido para refletir as notas em edição.
 */
export function indicePublico(site: URL): Promise<IndicePublico> {
  if (import.meta.env.DEV) return montaIndicePublico(site);
  return (doBuild ??= montaIndicePublico(site));
}

export async function montaIndicePublico(site: URL): Promise<IndicePublico> {
  const textosPublicos: NotaPublica[] = [];
  const contagens = {} as Record<Idioma, Record<Pilar, number>>;
  const manifesto = carregaManifesto();
  for (const idioma of idiomas) {
    const textos = await textosEm(idioma);
    const publicos = new Set(textos.map(slugDo));
    for (const texto of textos) textosPublicos.push(await notaPublica(texto, idioma, publicos, site, manifesto));
    contagens[idioma] = await contagemPorPilar(idioma);
  }

  const textosDe = (idioma: Idioma) => {
    const t = useTraducoes(idioma);
    return { profissao: t('inicio.profissao'), bio: t('sobre.lead'), url: new URL(rota('sobre', idioma), site).href };
  };

  return fechaIndice({
    versao: VERSAO_INDICE,
    site: site.href,
    idiomas: [...idiomas],
    licenca: {
      conteudo: { id: 'CC-BY-4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
      codigo: { id: 'MIT' },
      marca: 'Nome e logo arq: todos os direitos reservados.',
    },
    whoami: {
      nome: 'Danilo Amaral',
      apelido: 'Dan',
      site: site.href,
      textos: { pt: textosDe('pt'), es: textosDe('es') },
      links: redes.filter((r) => ehReal(r.href)).map(({ nome, rotulo, href }) => ({ nome, rotulo, href })),
    },
    pilares: (Object.keys(pilares) as Pilar[]).map((chave) => ({
      chave,
      galho: pilares[chave].galho,
      nome: { pt: pilares[chave].pt, es: pilares[chave].es },
      textos: { pt: contagens.pt[chave], es: contagens.es[chave] },
    })),
    textos: textosPublicos,
  });
}
