/**
 * Higienização de terminal (CLI-T1) e formatação de saída nos idiomas pt e es.
 *
 * Toda string que vem da rede passa por `limpaTerminal` antes de ser impressa no modo humano:
 * remove sequências ANSI/VT (OSC, DCS/SOS/PM/APC, CSI de 7 e 8 bits, ESC de 2 bytes), `\r`
 * (sobrescrita de linha), caracteres de controle C0/C1 e marcadores Unicode BiDi.
 * No modo `--json`, os dados saem direto por `JSON.stringify`, sem interpretação.
 */

export const IDIOMAS = ['pt', 'es'];
export const GALHOS = ['raiz', 'tronco', 'broto'];
export const PILARES = [
  'arquitetura', 'agentes', 'engenharia', 'filosofia',
  'carreira', 'lideranca', 'tendencias',
  'leitura', 'financas', 'musica', 'poesia',
];

const ESTAGIOS = {
  semente: { pt: 'semente', es: 'semilla' },
  muda: { pt: 'muda', es: 'plántula' },
  perene: { pt: 'perene', es: 'perenne' },
};

const MENSAGENS = {
  pt: {
    jardineiro: '--jardineiro',
    canteiro: 'canteiro/',
    colheita: '--colheita',
    polen: 'o que leva as ideias adiante.',
    contato: 'contato',
    vazioLista: 'nenhuma folha aqui ainda.',
    vazioBusca: 'nenhuma folha encontrada.',
    plantado: 'plantado',
    regado: 'regado',
    audio: 'áudio (voz sintética)',
    conexoes: 'conexões',
    citadoPor: 'citado por',
    licenca: 'licença: CC BY 4.0 · ~/arq',
    erro404: 'cat: no such file or directory — essa nota não brotou.',
    erroTempo: 'arq: tempo esgotado esperando resposta de daniloamaral.me. tente de novo em instantes.',
    erroLimite: 'arq: muitas requisições seguidas. espere alguns segundos antes de tentar de novo.',
    erroRede: 'arq: não deu para alcançar o jardim agora. confira a conexão e tente de novo.',
    erroTls: 'arq: verificação de TLS desligada (NODE_TLS_REJECT_UNAUTHORIZED=0). recusando conexão.',
    erroOrigem: 'arq: endereço inválido. a CLI só conversa com https://daniloamaral.me.',
    erroUso: 'arq: comando ou opção inválida. veja: arq --help',
    erroIdioma: 'arq: idioma inválido (use --lang pt ou --lang es).',
    erroPilar: 'ls: pilar desconhecido. veja os pilares com: arq tree',
    erroSlug: 'cat: informe um slug válido (ex.: arq cat man-mcp).',
    erroTermo: 'grep: informe um termo de 2 a 100 caracteres (ex.: arq grep agentes).',
    erroManual: 'man: tópico desconhecido. tente: arq man jardim',
  },
  es: {
    jardineiro: '--jardinero',
    canteiro: 'cantero/',
    colheita: '--cosecha',
    polen: 'lo que lleva las ideas más lejos.',
    contato: 'contacto',
    vazioLista: 'todavía no hay hojas aquí.',
    vazioBusca: 'ninguna hoja encontrada.',
    plantado: 'plantado',
    regado: 'regado',
    audio: 'audio (voz sintética)',
    conexoes: 'conexiones',
    citadoPor: 'citado por',
    licenca: 'licencia: CC BY 4.0 · ~/arq',
    erro404: 'cat: no such file or directory — esta nota no brotó.',
    erroTempo: 'arq: tiempo agotado esperando respuesta de daniloamaral.me. intenta de nuevo en unos instantes.',
    erroLimite: 'arq: demasiadas solicitudes seguidas. espera unos segundos antes de intentar de nuevo.',
    erroRede: 'arq: no se pudo alcanzar el jardín ahora. revisa tu conexión e intenta de nuevo.',
    erroTls: 'arq: verificación de TLS desactivada (NODE_TLS_REJECT_UNAUTHORIZED=0). rechazando conexión.',
    erroOrigem: 'arq: dirección inválida. la CLI solo habla con https://daniloamaral.me.',
    erroUso: 'arq: comando u opción inválida. mira: arq --help',
    erroIdioma: 'arq: idioma inválido (usa --lang pt o --lang es).',
    erroPilar: 'ls: pilar desconocido. mira los pilares con: arq tree',
    erroSlug: 'cat: indica un slug válido (ej.: arq cat man-mcp).',
    erroTermo: 'grep: indica un término de 2 a 100 caracteres (ej.: arq grep agentes).',
    erroManual: 'man: tema desconocido. prueba: arq man jardim',
  },
};

/**
 * @param {'pt' | 'es'} idioma
 * @param {keyof typeof MENSAGENS.pt} chave
 */
export function msg(idioma, chave) {
  return MENSAGENS[idioma][chave];
}

/**
 * Remove sequências de escape de terminal (ANSI/VT/OSC/DCS/CSI) e caracteres de controle.
 * @param {unknown} valor
 * @param {{ permiteQuebra?: boolean }} [opcoes]
 */
export function limpaTerminal(valor, { permiteQuebra = false } = {}) {
  const bruto = String(valor ?? '');
  const semEscapes = bruto
    // OSC (ESC ] ... BEL ou ST; e equivalente C1 0x9d)
    .replace(/\x1b\][\s\S]*?(?:\x07|\x1b\\|\x9c)/g, '')
    .replace(/\x9d[\s\S]*?(?:\x07|\x1b\\|\x9c)/g, '')
    // DCS, SOS, PM, APC (ESC P/X/^/_ ... ST; e equivalentes C1)
    .replace(/\x1b[PX^_][\s\S]*?(?:\x1b\\|\x9c)/g, '')
    .replace(/[\x90\x98\x9e\x9f][\s\S]*?(?:\x1b\\|\x9c)/g, '')
    // CSI (ESC [ ... @-~ e equivalente C1 0x9b)
    .replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/\x9b[0-?]*[ -/]*[@-~]/g, '')
    // Qualquer outra sequência ESC de 2 bytes ou ESC isolado
    .replace(/\x1b[\x20-\x7e]?/g, '')
    // Normaliza CRLF e descarta CR solto (evita sobrescrita de linha no terminal)
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '')
    // Marcadores Unicode BiDi (evita inversão visual de texto)
    .replace(/[\u202a-\u202e\u2066-\u2069]/g, '');

  if (permiteQuebra) {
    return semEscapes
      .replace(/\t/g, '  ')
      .replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, '');
  }
  return semEscapes
    .replace(/[\t\n]/g, ' ')
    .replace(/[\x00-\x1f\x7f-\x9f]/g, '');
}

/**
 * @param {string} estagio
 * @param {'pt' | 'es'} idioma
 */
export function nomeEstagio(estagio, idioma) {
  const item = ESTAGIOS[/** @type {keyof typeof ESTAGIOS} */ (estagio)];
  return item ? item[idioma] : limpaTerminal(estagio);
}

/**
 * @param {Record<string, any>} w
 * @param {'pt' | 'es'} idioma
 */
export function formataWhoami(w, idioma) {
  const info = w.textos?.[idioma] ?? w.textos?.pt ?? {};
  const linhas = [
    `$ whoami ${msg(idioma, 'jardineiro')}`,
    `${limpaTerminal(w.nome)} (${limpaTerminal(w.apelido)})`,
    limpaTerminal(info.profissao),
    '',
    limpaTerminal(info.bio, { permiteQuebra: true }),
    '',
    `url: ${limpaTerminal(info.url || w.site)}`,
  ];
  for (const link of Array.isArray(w.links) ? w.links : []) {
    linhas.push(`${limpaTerminal(link.rotulo)}: ${limpaTerminal(link.href)}`);
  }
  return `${linhas.join('\n')}\n`;
}

/**
 * @param {Array<Record<string, any>>} pilares
 * @param {'pt' | 'es'} idioma
 */
export function formataTree(pilares, idioma) {
  const porGalho = new Map(GALHOS.map((g) => [g, /** @type {Array<Record<string, any>>} */ ([])]));
  for (const p of pilares) {
    const g = String(p.galho);
    if (!porGalho.has(g)) porGalho.set(g, []);
    porGalho.get(g)?.push(p);
  }
  const galhosAtivos = [...porGalho.entries()].filter(([, lista]) => lista.length > 0);
  const linhas = ['$ tree ~/arq', '~/arq/'];

  galhosAtivos.forEach(([galho, lista], idxGalho) => {
    const ultimoGalho = idxGalho === galhosAtivos.length - 1;
    const prefixoGalho = ultimoGalho ? '└── ' : '├── ';
    const tronco = ultimoGalho ? '    ' : '│   ';
    linhas.push(`${prefixoGalho}${limpaTerminal(galho)}/`);
    lista.forEach((p, idxPilar) => {
      const ultimoPilar = idxPilar === lista.length - 1;
      const ramo = ultimoPilar ? '└── ' : '├── ';
      const chave = `${limpaTerminal(p.chave)}/`.padEnd(14);
      const nome = limpaTerminal(p.nome?.[idioma] ?? p.chave);
      const qtd = Number(p.notas?.[idioma] ?? 0);
      linhas.push(`${tronco}${ramo}${chave} # ${nome} (${qtd})`);
    });
  });
  return `${linhas.join('\n')}\n`;
}

/**
 * @param {Array<Record<string, any>>} notas
 * @param {'pt' | 'es'} idioma
 * @param {{ cabecalho: string; vazio: string }} opcoes
 */
export function formataListaNotas(notas, idioma, { cabecalho, vazio }) {
  if (notas.length === 0) return `${cabecalho}\n${vazio}\n`;
  const linhas = [cabecalho];
  for (const n of notas) {
    const data = limpaTerminal(n.regado).padEnd(10);
    const est = `[${nomeEstagio(String(n.estagio), idioma)}]`.padEnd(11);
    const caminho = `${limpaTerminal(n.galho)}/${limpaTerminal(n.pilar)}`.padEnd(17);
    const slug = limpaTerminal(n.slug);
    const titulo = limpaTerminal(n.titulo);
    linhas.push(`${data}  ${est}  ${caminho}  ${slug} — ${titulo}`);
  }
  return `${linhas.join('\n')}\n`;
}

/**
 * @param {Record<string, any>} n
 * @param {'pt' | 'es'} idioma
 */
export function formataNota(n, idioma) {
  const slug = limpaTerminal(n.slug);
  const est = nomeEstagio(String(n.estagio), idioma);
  const caminho = `${limpaTerminal(n.galho)}/${limpaTerminal(n.pilar)}`;
  const linhas = [
    `$ cat ${slug}.md`,
    `# ${limpaTerminal(n.titulo)}`,
  ];
  if (n.descricao) linhas.push(`> ${limpaTerminal(n.descricao)}`);
  linhas.push(
    '',
    `[${est}] · ${caminho} · ${msg(idioma, 'plantado')} ${limpaTerminal(n.plantado)} · ${msg(idioma, 'regado')} ${limpaTerminal(n.regado)}`,
    `url: ${limpaTerminal(n.url)}`,
  );
  if (n.audio?.url) {
    linhas.push(`${msg(idioma, 'audio')}: ${limpaTerminal(n.audio.url)}`);
  }
  linhas.push('', limpaTerminal(n.conteudo, { permiteQuebra: true }).trimEnd(), '', '---');
  if (Array.isArray(n.conexoes) && n.conexoes.length > 0) {
    linhas.push(`${msg(idioma, 'conexoes')}: ${n.conexoes.map((s) => limpaTerminal(s)).join(', ')}`);
  }
  if (Array.isArray(n.citadoPor) && n.citadoPor.length > 0) {
    linhas.push(`${msg(idioma, 'citadoPor')}: ${n.citadoPor.map((s) => limpaTerminal(s)).join(', ')}`);
  }
  linhas.push(msg(idioma, 'licenca'));
  return `${linhas.join('\n')}\n`;
}

/**
 * @param {Array<Record<string, any>>} palestras
 * @param {'pt' | 'es'} idioma
 */
export function formataPalestras(palestras, idioma) {
  const cabecalho = `$ git log ${msg(idioma, 'colheita')}`;
  if (palestras.length === 0) return `${cabecalho}\n${msg(idioma, 'vazioLista')}\n`;
  const linhas = [cabecalho];
  for (const p of palestras) {
    const base = `${limpaTerminal(p.data)}  [${limpaTerminal(p.idioma)}]  ${limpaTerminal(p.titulo)} — ${limpaTerminal(p.evento)} (${limpaTerminal(p.local)})`;
    const extras = [
      ...(p.slides ? [`slides: ${limpaTerminal(p.slides)}`] : []),
      ...(p.video ? [`video: ${limpaTerminal(p.video)}`] : []),
    ];
    linhas.push(extras.length ? `${base} · ${extras.join(' · ')}` : base);
  }
  return `${linhas.join('\n')}\n`;
}

/**
 * `ping polen`: o que leva as ideias adiante (contato). A página de contato e, quando houver,
 * os links públicos do `whoami`.
 * @param {{ contato: string; links: Array<Record<string, any>> }} dados
 * @param {'pt' | 'es'} idioma
 */
export function formataPolen(dados, idioma) {
  const linhas = [
    '$ ping polen',
    `PING polen (daniloamaral.me): ${msg(idioma, 'polen')}`,
    `${msg(idioma, 'contato')}: ${limpaTerminal(dados.contato)}`,
  ];
  for (const link of dados.links) linhas.push(`${limpaTerminal(link.rotulo)}: ${limpaTerminal(link.href)}`);
  return `${linhas.join('\n')}\n`;
}
