/**
 * Roteador de comandos e flags da CLI `arq`.
 *
 * Os comandos são os mesmos que o site mostra nas pastas do jardim (src/views/Jardim.astro):
 * - jardineiro/: `whoami [--jardineiro]`
 * - canteiro/:   `ls [canteiro/][galho|pilar]`, `cat [canteiro/]<slug>[.md]`, `grep <termo>`, `tree`
 * - colheita/:   `git log --colheita` (atalho: `log`)
 * - polen/:      `ping polen`
 * - o manual:    `man jardim`
 * Em espanhol valem também `--jardinero`, `cantero/` e `--cosecha`.
 * Opções globais: `--lang <pt|es>`, `--json`, `-h`/`--help`, `-v`/`--version`.
 */
import { criaCliente, ErroCli, ORIGEM_FIXA, TIMEOUT_PADRAO_MS } from './cliente.mjs';
import { dadosManual, formataAjuda, formataManual } from './manual.mjs';
import {
  formataListaNotas, formataNota, formataPalestras, formataPolen, formataTree, formataWhoami,
  GALHOS, IDIOMAS, msg, PILARES,
} from './texto.mjs';

export const NOME_PACOTE = '@daniloamaral/arq';
export const VERSAO_CLI = '0.1.0';

const SLUG_VALIDO = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Flags que só nomeiam a pasta do jardim, como no site (`whoami --jardineiro`, `git log --colheita`). */
const MARCAS = {
  '--jardineiro': 'jardineiro', '--jardinero': 'jardineiro',
  '--colheita': 'colheita', '--cosecha': 'colheita',
};

/**
 * Tira o caminho do canteiro (`canteiro/`, `cantero/`, `galho/`) e devolve o último pedaço:
 * `canteiro/raiz/agentes/` → `agentes`; `canteiro/man-mcp.md` → `man-mcp.md`; `canteiro/` → ``.
 * @param {string} arg
 */
function semCanteiro(arg) {
  const partes = arg.split('/').filter(Boolean);
  if (partes[0] === 'canteiro' || partes[0] === 'cantero') partes.shift();
  return (partes.at(-1) ?? '').toLowerCase();
}

/**
 * Analisa `argv` sem aceitar flags desconhecidas.
 * @param {readonly string[]} argv
 */
export function analisaArgs(argv) {
  /** @type {'pt' | 'es'} */
  let idioma = 'pt';
  let json = false;
  let ajuda = false;
  let versao = false;
  /** @type {string[]} */
  const posicionais = [];
  /** @type {Set<string>} */
  const marcas = new Set();

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--json') {
      json = true;
    } else if (arg === '-h' || arg === '--help') {
      ajuda = true;
    } else if (arg === '-v' || arg === '--version') {
      versao = true;
    } else if (arg === '--lang' || arg === '-l') {
      const valor = argv[i + 1];
      if (!valor || !IDIOMAS.includes(valor)) {
        return { ok: /** @type {const} */ (false), erro: 'erroIdioma', idioma };
      }
      idioma = /** @type {'pt' | 'es'} */ (valor);
      i += 1;
    } else if (arg.startsWith('--lang=')) {
      const valor = arg.slice('--lang='.length);
      if (!IDIOMAS.includes(valor)) {
        return { ok: /** @type {const} */ (false), erro: 'erroIdioma', idioma };
      }
      idioma = /** @type {'pt' | 'es'} */ (valor);
    } else if (Object.hasOwn(MARCAS, arg)) {
      marcas.add(MARCAS[/** @type {keyof typeof MARCAS} */ (arg)]);
    } else if (arg.startsWith('-')) {
      return { ok: /** @type {const} */ (false), erro: 'erroUso', idioma };
    } else {
      posicionais.push(arg);
    }
  }

  return { ok: /** @type {const} */ (true), idioma, json, ajuda, versao, posicionais, marcas };
}

/**
 * Executa a CLI e devolve o código de saída (`0` ok, `1` falha de leitura/404, `2` erro de uso).
 * @param {readonly string[]} argv
 * @param {{
 *   saida?: (texto: string) => void;
 *   erro?: (texto: string) => void;
 *   origem?: string;
 *   permiteLoopback?: boolean;
 *   timeoutMs?: number;
 *   fetchImpl?: typeof fetch;
 *   env?: NodeJS.ProcessEnv;
 * }} [opcoes]
 * @returns {Promise<number>}
 */
export async function executarCli(argv, opcoes = {}) {
  const env = opcoes.env ?? process.env;
  const escreve = opcoes.saida ?? ((t) => process.stdout.write(t));
  const escreveErro = opcoes.erro ?? ((t) => process.stderr.write(t));

  const parsed = analisaArgs(argv);
  if (!parsed.ok) {
    escreveErro(`${msg(parsed.idioma, /** @type {any} */ (parsed.erro))}\n`);
    return 2;
  }

  const { idioma, json, ajuda, versao, posicionais, marcas } = parsed;
  const imprimeJson = (/** @type {unknown} */ dados) => escreve(`${JSON.stringify(dados, null, 2)}\n`);

  if (versao) {
    if (json) imprimeJson({ nome: NOME_PACOTE, versao: VERSAO_CLI });
    else escreve(`${NOME_PACOTE} ${VERSAO_CLI}\n`);
    return 0;
  }

  let [comando, ...resto] = posicionais;
  if (ajuda || !comando || comando === 'help') {
    escreve(formataAjuda(idioma));
    return 0;
  }

  // `git log --colheita`, como no site, é o mesmo que `log`.
  if (comando === 'git' && resto[0] === 'log') [comando, ...resto] = ['log', ...resto.slice(1)];

  // Marca de pasta só vale no comando da própria pasta.
  const marcasAceitas = { whoami: ['jardineiro'], log: ['colheita'] }[comando] ?? [];
  if ([...marcas].some((m) => !marcasAceitas.includes(m))) {
    escreveErro(`${msg(idioma, 'erroUso')}\n`);
    return 2;
  }

  if (comando === 'man') {
    const topico = (resto[0] ?? '').toLowerCase();
    if (resto.length !== 1 || !['jardim', 'jardin', 'jardín'].includes(topico)) {
      escreveErro(`${msg(idioma, 'erroManual')}\n`);
      return 2;
    }
    if (json) imprimeJson(dadosManual(idioma));
    else escreve(formataManual(idioma));
    return 0;
  }

  // Configuração de rede (CLI-S1: origem fixa; loopback só em teste explícito).
  const urlTeste = env.ARQ_TESTE_LOCAL_URL;
  const origem = opcoes.origem ?? urlTeste ?? ORIGEM_FIXA;
  const permiteLoopback = opcoes.permiteLoopback ?? Boolean(urlTeste);
  const timeoutEnv = env.ARQ_TESTE_TIMEOUT_MS ? Number(env.ARQ_TESTE_TIMEOUT_MS) : undefined;
  const timeoutMs = opcoes.timeoutMs ?? (
    timeoutEnv && Number.isFinite(timeoutEnv) && timeoutEnv >= 20 && timeoutEnv <= 30_000
      ? timeoutEnv
      : TIMEOUT_PADRAO_MS
  );

  let cliente;
  try {
    cliente = criaCliente({
      origem,
      permiteLoopback,
      timeoutMs,
      fetchImpl: opcoes.fetchImpl,
      env,
      versao: VERSAO_CLI,
    });
  } catch (e) {
    return trataErroRede(e, idioma, escreveErro);
  }

  try {
    if (comando === 'whoami') {
      if (resto.length > 0) {
        escreveErro(`${msg(idioma, 'erroUso')}\n`);
        return 2;
      }
      const dados = await cliente.whoami();
      if (json) imprimeJson(dados);
      else escreve(formataWhoami(dados, idioma));
      return 0;
    }

    if (comando === 'tree') {
      if (resto.length > 0) {
        escreveErro(`${msg(idioma, 'erroUso')}\n`);
        return 2;
      }
      const res = await cliente.pilares();
      if (json) imprimeJson(res);
      else escreve(formataTree(Array.isArray(res?.dados) ? res.dados : [], idioma));
      return 0;
    }

    if (comando === 'ls') {
      if (resto.length > 1) {
        escreveErro(`${msg(idioma, 'erroUso')}\n`);
        return 2;
      }
      /** @type {Record<string, string>} */
      const filtros = { idioma };
      let sufixo = '';
      const alvo = resto.length === 1 ? semCanteiro(resto[0]) : '';
      if (alvo) {
        if (PILARES.includes(alvo)) {
          filtros.pilar = alvo;
          // Caminho inteiro da árvore, como no site: canteiro/raiz/agentes/.
          const galho = dadosManual('pt').galhos.find((g) => g.pilares.includes(alvo))?.galho ?? '';
          sufixo = `${galho}${alvo}/`;
        } else if (GALHOS.includes(alvo)) {
          filtros.galho = alvo;
          sufixo = `${alvo}/`;
        } else {
          escreveErro(`${msg(idioma, 'erroPilar')}\n`);
          return 2;
        }
      }
      const res = await cliente.notas(filtros);
      if (json) imprimeJson(res);
      else {
        escreve(formataListaNotas(res.dados, idioma, {
          cabecalho: `$ ls ${msg(idioma, 'canteiro')}${sufixo}`,
          vazio: msg(idioma, 'vazioLista'),
        }));
      }
      return 0;
    }

    if (comando === 'cat') {
      if (resto.length !== 1) {
        escreveErro(`${msg(idioma, 'erroSlug')}\n`);
        return 2;
      }
      const slug = semCanteiro(resto[0]).replace(/\.md$/, '');
      if (slug.length > 120 || !SLUG_VALIDO.test(slug)) {
        escreveErro(`${msg(idioma, 'erroSlug')}\n`);
        return 2;
      }
      const nota = await cliente.nota(idioma, slug);
      if (json) imprimeJson(nota);
      else escreve(formataNota(nota, idioma));
      return 0;
    }

    if (comando === 'grep') {
      // `grep <termo> canteiro/` também vale: o diretório no fim não entra no termo.
      const partes = resto.length > 1 && ['canteiro', 'cantero'].includes(resto.at(-1)?.replace(/\/+$/, '') ?? '') ? resto.slice(0, -1) : resto;
      const termo = partes.join(' ').trim();
      const tamanho = [...termo].length;
      if (tamanho < 2 || tamanho > 100) {
        escreveErro(`${msg(idioma, 'erroTermo')}\n`);
        return 2;
      }
      const res = await cliente.busca(termo, idioma);
      if (json) imprimeJson(res);
      else {
        escreve(formataListaNotas(Array.isArray(res?.dados) ? res.dados : [], idioma, {
          cabecalho: `$ grep ${msg(idioma, 'canteiro')}`,
          vazio: msg(idioma, 'vazioBusca'),
        }));
      }
      return 0;
    }

    if (comando === 'log') {
      if (resto.length > 0) {
        escreveErro(`${msg(idioma, 'erroUso')}\n`);
        return 2;
      }
      const res = await cliente.palestras();
      if (json) imprimeJson(res);
      else escreve(formataPalestras(Array.isArray(res?.dados) ? res.dados : [], idioma));
      return 0;
    }

    if (comando === 'ping') {
      if (resto.length > 1 || (resto.length === 1 && resto[0].replace(/\/+$/, '') !== 'polen')) {
        escreveErro(`${msg(idioma, 'erroUso')}\n`);
        return 2;
      }
      const w = await cliente.whoami();
      const dados = {
        contato: new URL(idioma === 'es' ? '/es/contacto/' : '/pt/contato/', ORIGEM_FIXA).href,
        links: Array.isArray(w?.links) ? w.links : [],
      };
      if (json) imprimeJson(dados);
      else escreve(formataPolen(dados, idioma));
      return 0;
    }

    escreveErro(`${msg(idioma, 'erroUso')}\n`);
    return 2;
  } catch (e) {
    return trataErroRede(e, idioma, escreveErro);
  }
}

/**
 * @param {unknown} erro
 * @param {'pt' | 'es'} idioma
 * @param {(texto: string) => void} escreveErro
 */
function trataErroRede(erro, idioma, escreveErro) {
  const codigo = erro instanceof ErroCli ? erro.codigo : 'rede';
  const mapa = {
    tls: 'erroTls',
    origem: 'erroOrigem',
    tempo: 'erroTempo',
    'nao-encontrado': 'erro404',
    limite: 'erroLimite',
    rede: 'erroRede',
  };
  const chave = mapa[codigo] ?? 'erroRede';
  escreveErro(`${msg(idioma, /** @type {any} */ (chave))}\n`);
  return 1;
}
