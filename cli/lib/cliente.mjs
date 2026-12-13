/**
 * Cliente HTTP somente leitura da CLI `arq` (CLI-S1, CLI-D1):
 * - Conversa apenas com `https://daniloamaral.me` (sem flag para trocar domínio nem desligar TLS).
 * - Recusa rodar se `NODE_TLS_REJECT_UNAUTHORIZED=0` estiver ativo no ambiente.
 * - Não segue redirecionamentos (`redirect: 'error'`), aplica timeout em toda requisição e
 *   limita o tamanho da resposta a 2 MiB.
 * - A única exceção de origem é `http://127.0.0.1:<porta>` ou `http://localhost:<porta>` quando
 *   habilitada explicitamente para os testes automatizados locais.
 */

export const ORIGEM_FIXA = 'https://daniloamaral.me';
export const TIMEOUT_PADRAO_MS = 8_000;
export const MAX_RESPOSTA_BYTES = 2 * 1024 * 1024;
export const MAX_PAGINAS = 50;

export class ErroCli extends Error {
  /**
   * @param {'tls' | 'origem' | 'tempo' | 'nao-encontrado' | 'limite' | 'rede'} codigo
   */
  constructor(codigo) {
    super(codigo);
    this.codigo = codigo;
  }
}

/**
 * Valida a origem permitida (CLI-S1).
 * @param {string} candidata
 * @param {{ permiteLoopback?: boolean }} [opcoes]
 * @returns {string} origem normalizada sem barra final
 */
export function validaOrigem(candidata, { permiteLoopback = false } = {}) {
  let url;
  try {
    url = new URL(candidata);
  } catch {
    throw new ErroCli('origem');
  }
  if (url.username || url.password || url.search || url.hash || (url.pathname !== '/' && url.pathname !== '')) {
    throw new ErroCli('origem');
  }
  if (url.protocol === 'https:' && url.hostname === 'daniloamaral.me' && url.port === '') {
    return ORIGEM_FIXA;
  }
  if (
    permiteLoopback
    && url.protocol === 'http:'
    && (url.hostname === '127.0.0.1' || url.hostname === 'localhost')
    && /^[1-9]\d{0,4}$/.test(url.port)
    && Number(url.port) <= 65535
  ) {
    return `${url.protocol}//${url.host}`;
  }
  throw new ErroCli('origem');
}

/**
 * Lê o corpo de uma resposta até `maxBytes`.
 * @param {Response} resposta
 * @param {number} maxBytes
 */
async function leTextoLimitado(resposta, maxBytes) {
  const anunciado = resposta.headers.get('content-length');
  if (anunciado !== null) {
    const n = Number(anunciado);
    if (!Number.isFinite(n) || n < 0 || n > maxBytes) throw new ErroCli('rede');
  }
  if (!resposta.body) return '';
  const leitor = resposta.body.getReader();
  const pedacos = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await leitor.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await leitor.cancel().catch(() => {});
        throw new ErroCli('rede');
      }
      pedacos.push(value);
    }
  } finally {
    leitor.releaseLock();
  }
  return Buffer.concat(pedacos).toString('utf8');
}

/**
 * Cria o cliente da API v1.
 * @param {{
 *   origem?: string;
 *   permiteLoopback?: boolean;
 *   timeoutMs?: number;
 *   fetchImpl?: typeof fetch;
 *   env?: NodeJS.ProcessEnv;
 *   versao?: string;
 * }} [opcoes]
 */
export function criaCliente({
  origem = ORIGEM_FIXA,
  permiteLoopback = false,
  timeoutMs = TIMEOUT_PADRAO_MS,
  fetchImpl = globalThis.fetch,
  env = process.env,
  versao = '0.1.0',
} = {}) {
  if (env.NODE_TLS_REJECT_UNAUTHORIZED === '0') {
    throw new ErroCli('tls');
  }
  const base = validaOrigem(origem, { permiteLoopback });

  /**
   * @param {string} caminhoOuUrl
   * @returns {Promise<any>}
   */
  async function buscaJson(caminhoOuUrl) {
    const alvo = caminhoOuUrl.startsWith('http://') || caminhoOuUrl.startsWith('https://')
      ? reescreveSeMesmaRota(caminhoOuUrl, base)
      : `${base}${caminhoOuUrl}`;

    let resposta;
    try {
      resposta = await fetchImpl(alvo, {
        method: 'GET',
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          Accept: 'application/json',
          'User-Agent': `@daniloamaral/arq/${versao}`,
        },
      });
    } catch (erro) {
      const nome = erro instanceof Error ? erro.name : '';
      if (nome === 'TimeoutError' || nome === 'AbortError') throw new ErroCli('tempo');
      throw new ErroCli('rede');
    }

    if (resposta.status === 404) throw new ErroCli('nao-encontrado');
    if (resposta.status === 429) throw new ErroCli('limite');
    if (resposta.status !== 200) throw new ErroCli('rede');

    const tipo = (resposta.headers.get('content-type') ?? '').toLowerCase();
    if (!tipo.includes('json')) throw new ErroCli('rede');

    const texto = await leTextoLimitado(resposta, MAX_RESPOSTA_BYTES);
    try {
      return JSON.parse(texto);
    } catch {
      throw new ErroCli('rede');
    }
  }

  /**
   * Percorre todas as páginas de `/api/v1/notas` seguindo `paginacao.proximo`.
   * @param {Record<string, string>} filtros
   */
  async function listaTodasNotas(filtros) {
    const q = new URLSearchParams({ ...filtros, limite: '50' });
    /** @type {string | null} */
    let proxima = `/api/v1/notas?${q}`;
    /** @type {Array<Record<string, any>>} */
    const acumuladas = [];
    let paginas = 0;

    while (proxima && paginas < MAX_PAGINAS) {
      const pagina = await buscaJson(proxima);
      if (!Array.isArray(pagina?.dados)) throw new ErroCli('rede');
      acumuladas.push(...pagina.dados);
      const linkProximo = pagina?.paginacao?.proximo;
      proxima = typeof linkProximo === 'string' ? linkProximo : null;
      paginas += 1;
    }
    return { dados: acumuladas };
  }

  return {
    whoami: () => buscaJson('/api/v1/whoami'),
    pilares: () => buscaJson('/api/v1/pilares'),
    palestras: () => buscaJson('/api/v1/palestras'),
    notas: (/** @type {Record<string, string>} */ filtros) => listaTodasNotas(filtros),
    nota: (/** @type {string} */ idioma, /** @type {string} */ slug) =>
      buscaJson(`/api/v1/notas/${encodeURIComponent(idioma)}/${encodeURIComponent(slug)}`),
    busca: (/** @type {string} */ q, /** @type {string} */ idioma) =>
      buscaJson(`/api/v1/busca?${new URLSearchParams({ q, idioma, limite: '50' })}`),
  };
}

/**
 * `paginacao.proximo` vem da API com a origem canônica do índice (`https://daniloamaral.me/api/v1/...`).
 * Garante que o link próximo é estritamente uma rota `/api/v1/` válida antes de segui-lo na `base`.
 * @param {string} urlCompleta
 * @param {string} base
 */
function reescreveSeMesmaRota(urlCompleta, base) {
  let u;
  try {
    u = new URL(urlCompleta);
  } catch {
    throw new ErroCli('origem');
  }
  const origemCanon = u.protocol === 'https:' && u.hostname === 'daniloamaral.me' && u.port === '';
  const mesmaBase = `${u.protocol}//${u.host}` === base;
  if ((!origemCanon && !mesmaBase) || !u.pathname.startsWith('/api/v1/')) {
    throw new ErroCli('origem');
  }
  return `${base}${u.pathname}${u.search}`;
}
