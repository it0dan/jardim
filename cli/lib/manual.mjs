/**
 * Manual do jardim (`arq man jardim` e `arq --help`) em pt e es, espelhando `/pt/jardim/` e
 * `/es/jardin/` (src/views/Jardim.astro) sem precisar de chamada de rede.
 */

const MANUAL = {
  pt: {
    idioma: 'pt',
    comando: 'man jardim',
    titulo: 'Como ler o jardim',
    resumo: 'Este site é um jardim digital com cara de terminal. As notas nascem cruas, crescem com revisões e se ligam umas às outras.',
    pastas: [
      { pasta: 'jardineiro/', comando: 'whoami --jardineiro', oQueTem: 'Quem planta: sobre mim.' },
      { pasta: 'canteiro/', comando: 'ls canteiro/', oQueTem: 'Onde as notas crescem: os textos.' },
      { pasta: 'colheita/', comando: 'git log --colheita', oQueTem: 'O que já foi colhido: palestras e eventos.' },
      { pasta: 'polen/', comando: 'ping polen', oQueTem: 'O que leva as ideias adiante: contato.' },
    ],
    galhos: [
      { galho: 'raiz/', significa: 'Fundamentos: o que sustenta tudo.', pilares: ['arquitetura', 'agentes', 'engenharia', 'filosofia'] },
      { galho: 'tronco/', significa: 'Prática: o que leva a raiz até o galho.', pilares: ['carreira', 'lideranca', 'tendencias'] },
      { galho: 'broto/', significa: 'Vida: o que nasce daqui.', pilares: ['leitura', 'financas', 'musica', 'poesia'] },
    ],
    estagios: [
      { estagio: 'semente', significa: 'ideia bruta, pode mudar muito' },
      { estagio: 'muda', significa: 'já tem forma, ainda em revisão' },
      { estagio: 'perene', significa: 'madura, revisada quando preciso' },
    ],
    datas: {
      plantado: 'quando a nota nasceu. Nunca muda.',
      regado: 'a última revisão de verdade. Só aparece quando a nota já foi regada. As listas mostram primeiro as notas regadas por último.',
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
    resumo: 'Este sitio es un jardín digital con cara de terminal. Las notas nacen en bruto, crecen con revisiones y se enlazan unas con otras.',
    pastas: [
      { pasta: 'jardinero/', comando: 'whoami --jardinero', oQueTem: 'Quién planta: sobre mí.' },
      { pasta: 'cantero/', comando: 'ls cantero/', oQueTem: 'Donde crecen las notas: los textos.' },
      { pasta: 'cosecha/', comando: 'git log --cosecha', oQueTem: 'Lo que ya se cosechó: charlas y eventos.' },
      { pasta: 'polen/', comando: 'ping polen', oQueTem: 'Lo que lleva las ideas más lejos: contacto.' },
    ],
    galhos: [
      { galho: 'raiz/', significa: 'Fundamentos: lo que sostiene todo.', pilares: ['arquitetura', 'agentes', 'engenharia', 'filosofia'] },
      { galho: 'tronco/', significa: 'Práctica: lo que lleva la raíz hasta la rama.', pilares: ['carreira', 'lideranca', 'tendencias'] },
      { galho: 'broto/', significa: 'Vida: lo que nace de aquí.', pilares: ['leitura', 'financas', 'musica', 'poesia'] },
    ],
    estagios: [
      { estagio: 'semilla', significa: 'idea en bruto, puede cambiar mucho' },
      { estagio: 'plántula', significa: 'ya tiene forma, todavía en revisión' },
      { estagio: 'perenne', significa: 'madura, revisada cuando hace falta' },
    ],
    datas: {
      plantado: 'cuándo nació la nota. Nunca cambia.',
      regado: 'la última revisión de verdad. Solo aparece cuando la nota ya fue regada. Las listas muestran primero las notas regadas hace menos tiempo.',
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
    ? { pastas: 'Pastas', galhos: 'Galhos e pilares', estagios: 'Estágios', datas: 'Datas', portas: 'Portas públicas' }
    : { pastas: 'Carpetas', galhos: 'Ramas y pilares', estagios: 'Etapas', datas: 'Fechas', portas: 'Puertas públicas' };

  const linhas = [
    `$ ${m.comando}`,
    `# ${m.titulo}`,
    m.resumo,
    '',
    `## ${rotulos.pastas}`,
    ...m.pastas.map((p) => `  ${p.pasta.padEnd(13)} (${p.comando.padEnd(19)})  ${p.oQueTem}`),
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
      'Notas que nacen en bruto, crecen con revisiones y se enlazan unas con otras. Solo lectura.',
      '',
      'Carpetas del jardín:',
      '  arq whoami --jardinero          jardinero/  quién planta: sobre mí',
      '  arq ls cantero/[rama|pilar]     cantero/    las notas, las regadas hace menos tiempo primero',
      '  arq git log --cosecha           cosecha/    lo que ya se cosechó: charlas y eventos',
      '  arq ping polen                  polen/      lo que lleva las ideas más lejos: contacto',
      '',
      'Leer y buscar en el cantero:',
      '  arq tree                        ramas (raiz, tronco, broto) y pilares, con cuántas notas hay',
      '  arq cat <slug>                  lee una nota, con sus conexiones y "citado por"',
      '  arq grep <término>              busca en título, descripción, etiquetas y cuerpo',
      '  arq man jardín                  el manual: carpetas, ramas, etapas y fechas',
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
    'Notas que nascem cruas, crescem com revisões e se ligam umas às outras. Só leitura.',
    '',
    'Pastas do jardim:',
    '  arq whoami --jardineiro         jardineiro/  quem planta: sobre mim',
    '  arq ls canteiro/[galho|pilar]   canteiro/    as notas, regadas por último primeiro',
    '  arq git log --colheita          colheita/    o que já foi colhido: palestras e eventos',
    '  arq ping polen                  polen/       o que leva as ideias adiante: contato',
    '',
    'Ler e procurar no canteiro:',
    '  arq tree                        galhos (raiz, tronco, broto) e pilares, com quantas notas há',
    '  arq cat <slug>                  lê uma nota, com as conexões e o "citado por"',
    '  arq grep <termo>                procura em título, descrição, etiquetas e corpo',
    '  arq man jardim                  o manual: pastas, galhos, estágios e datas',
    '',
    'Opções:',
    '  --lang <pt|es>                  idioma de leitura (padrão: pt)',
    '  --json                          saída em JSON puro para automação',
    '  -h, --help                      mostra esta ajuda',
    '  -v, --version                   mostra a versão do pacote',
    '',
  ].join('\n');
}
