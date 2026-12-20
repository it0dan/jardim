/**
 * Manual do jardim (`arq man jardim` e `arq --help`) em pt e es, espelhando `/pt/jardim/` e
 * `/es/jardin/` (site/views/Jardim.astro) sem precisar de chamada de rede.
 */

const MANUAL = {
  pt: {
    idioma: 'pt',
    comando: 'man jardim',
    titulo: 'Como ler o jardim',
    resumo: 'Este site é um jardim digital com cara de terminal. Os textos nascem crus, crescem com revisões e se ligam uns aos outros.',
    pastas: [
      { pasta: 'dan/', comando: 'whoami', oQueTem: 'Quem cuida do jardim: sobre mim.' },
      { pasta: 'textos/', comando: 'ls textos/', oQueTem: 'Onde os textos crescem, de um pensamento curto a um artigo.' },
      { pasta: 'contato/', comando: 'ping dan', oQueTem: 'Para trocar uma ideia comigo.' },
    ],
    galhos: [
      { galho: 'raiz/', significa: 'Fundamentos: o que sustenta tudo.', pilares: ['arquitetura', 'agentes', 'engenharia'] },
      { galho: 'tronco/', significa: 'Prática: o que liga a raiz ao broto.', pilares: ['carreira', 'lideranca', 'tendencias'] },
      { galho: 'broto/', significa: 'Vida: o que nasce daqui.', pilares: ['leituras', 'filosofia', 'reflexoes'] },
    ],
    estagios: [
      { estagio: 'semente', significa: 'ideia bruta, pode mudar muito' },
      { estagio: 'muda', significa: 'já tem forma, ainda em revisão' },
      { estagio: 'perene', significa: 'maduro, revisado quando preciso' },
    ],
    datas: {
      plantado: 'quando o texto nasceu. Nunca muda.',
      regado: 'a última revisão de verdade. Só aparece quando o texto já foi regado. As listas mostram primeiro os textos regados por último.',
    },
    portas: {
      site: 'https://daniloamaral.me/pt/',
      api: 'https://daniloamaral.me/api/v1/openapi.yaml',
      mcp: 'https://daniloamaral.me/mcp',
      llms: 'https://daniloamaral.me/llms.txt',
      feed: 'https://daniloamaral.me/pt/feed.xml',
    },
  },
  es: {
    idioma: 'es',
    comando: 'man jardín',
    titulo: 'Cómo leer el jardín',
    resumo: 'Este sitio es un jardín digital con cara de terminal. Los textos nacen en bruto, crecen con revisiones y se enlazan unos con otros.',
    pastas: [
      { pasta: 'dan/', comando: 'whoami', oQueTem: 'Quién cuida el jardín: sobre mí.' },
      { pasta: 'textos/', comando: 'ls textos/', oQueTem: 'Donde crecen los textos, de un pensamiento corto a un artículo.' },
      { pasta: 'contacto/', comando: 'ping dan', oQueTem: 'Para conversar conmigo.' },
    ],
    galhos: [
      { galho: 'raiz/', significa: 'Fundamentos: lo que sostiene todo.', pilares: ['arquitetura', 'agentes', 'engenharia'] },
      { galho: 'tronco/', significa: 'Práctica: lo que une la raíz con el brote.', pilares: ['carreira', 'lideranca', 'tendencias'] },
      { galho: 'broto/', significa: 'Vida: lo que nace de aquí.', pilares: ['leituras', 'filosofia', 'reflexoes'] },
    ],
    estagios: [
      { estagio: 'semilla', significa: 'idea en bruto, puede cambiar mucho' },
      { estagio: 'plántula', significa: 'ya tiene forma, todavía en revisión' },
      { estagio: 'perenne', significa: 'maduro, revisado cuando hace falta' },
    ],
    datas: {
      plantado: 'cuándo nació el texto. Nunca cambia.',
      regado: 'la última revisión de verdad. Solo aparece cuando el texto ya fue regado. Las listas muestran primero los textos regados hace menos tiempo.',
    },
    portas: {
      site: 'https://daniloamaral.me/es/',
      api: 'https://daniloamaral.me/api/v1/openapi.yaml',
      mcp: 'https://daniloamaral.me/mcp',
      llms: 'https://daniloamaral.me/llms.txt',
      feed: 'https://daniloamaral.me/es/feed.xml',
    },
  },
};

/** @param {'pt' | 'es'} idioma */
export function dadosManual(idioma) {
  return MANUAL[idioma];
}

/** @param {'pt' | 'es'} idioma */
export function formataManual(idioma) {
  const m = MANUAL[idioma];
  const rotulos = idioma === 'pt'
    ? { pastas: 'Pastas', galhos: 'Partes e pilares', estagios: 'Estágios', datas: 'Datas', portas: 'Portas públicas' }
    : { pastas: 'Carpetas', galhos: 'Partes y pilares', estagios: 'Etapas', datas: 'Fechas', portas: 'Puertas públicas' };

  const linhas = [
    `$ ${m.comando}`,
    `# ${m.titulo}`,
    m.resumo,
    '',
    `## ${rotulos.pastas}`,
    ...m.pastas.map((p) => `  ${p.pasta.padEnd(10)} (${p.comando.padEnd(10)})  ${p.oQueTem}`),
    '',
    `## ${rotulos.galhos}`,
    ...m.galhos.map((g) => `  ${g.galho.padEnd(9)} ${g.significa} [${g.pilares.join(', ')}]`),
    '',
    `## ${rotulos.estagios}`,
    ...m.estagios.map((e) => `  ${e.estagio.padEnd(10)} ${e.significa}`),
    '',
    `## ${rotulos.datas}`,
    `  plantado   ${m.datas.plantado}`,
    `  regado     ${m.datas.regado}`,
    '',
    `## ${rotulos.portas}`,
    `  site       ${m.portas.site}`,
    `  api        ${m.portas.api}`,
    `  mcp        ${m.portas.mcp}`,
    `  llms       ${m.portas.llms}`,
    `  feed       ${m.portas.feed}`,
  ];
  return `${linhas.join('\n')}\n`;
}

/** @param {'pt' | 'es'} idioma */
export function formataAjuda(idioma) {
  if (idioma === 'es') {
    return [
      'arq · jardín digital de Danilo Amaral (daniloamaral.me)',
      'Textos que nacen en bruto, crecen con revisiones y se enlazan unos con otros. Solo lectura.',
      '',
      'Carpetas del jardín:',
      '  arq whoami                      dan/        quién cuida el jardín',
      '  arq ls textos/[parte|pilar]     textos/     los textos, los regados hace menos tiempo primero',
      '  arq ping dan                    contacto/   para conversar conmigo',
      '',
      'Leer y buscar en los textos:',
      '  arq tree                        partes (raiz, tronco, broto) y pilares, con cuántos textos hay',
      '  arq cat <slug>                  lee un texto, con sus conexiones y "citado por"',
      '  arq grep <término>              busca en título, descripción, etiquetas y cuerpo',
      '  arq man jardín                  el manual: carpetas, partes, etapas y fechas',
      '',
      'Opciones:',
      '  --lang <pt|es>                  idioma de lectura (por defecto: pt)',
      '  --json                          salida en JSON puro para automatización',
      '  -h, --help                      muestra esta ayuda',
      '  -v, --version                   muestra la versión del paquete',
      '',
    ].join('\n');
  }
  return [
    'arq · jardim digital de Danilo Amaral (daniloamaral.me)',
    'Textos que nascem crus, crescem com revisões e se ligam uns aos outros. Só leitura.',
    '',
    'Pastas do jardim:',
    '  arq whoami                      dan/       quem cuida do jardim',
    '  arq ls textos/[parte|pilar]     textos/    os textos, regados por último primeiro',
    '  arq ping dan                    contato/   para trocar uma ideia comigo',
    '',
    'Ler e procurar nos textos:',
    '  arq tree                        partes (raiz, tronco, broto) e pilares, com quantos textos há',
    '  arq cat <slug>                  lê um texto, com as conexões e o "citado por"',
    '  arq grep <termo>                procura em título, descrição, etiquetas e corpo',
    '  arq man jardim                  o manual: pastas, partes, estágios e datas',
    '',
    'Opções:',
    '  --lang <pt|es>                  idioma de leitura (padrão: pt)',
    '  --json                          saída em JSON puro para automação',
    '  -h, --help                      mostra esta ajuda',
    '  -v, --version                   mostra a versão do pacote',
    '',
  ].join('\n');
}
