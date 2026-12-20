import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { criaLimitador } from '../../servidor/limites';
import { FERRAMENTAS_MCP, LIMITE_MAX_MCP, PROTOCOLO_MCP } from '../../servidor/mcp';
import { criaServidor } from '../../servidor/servidor';
import type { Evento } from '../../servidor/api';
import { indiceDeTeste, notasDeTeste, TEXTO_DO_CONTRATO } from './apoio';

/**
 * Propriedades do servidor MCP com entradas geradas (fast-check): nenhuma mensagem, cabeçalho ou
 * argumento derruba o processo, vaza stack trace ou ecoa chaves/valores desconhecidos.
 */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

const META = {
  'io.modelcontextprotocol/protocolVersion': PROTOCOLO_MCP,
  'io.modelcontextprotocol/clientInfo': { name: 'fuzz', version: '1.0.0' },
  'io.modelcontextprotocol/clientCapabilities': {},
} as const;

const NOMES_CONHECIDOS = new Set([
  'q', 'idioma', 'pilar', 'galho', 'estagio', 'etiqueta', 'limite', 'slug',
  ...Object.keys(FERRAMENTAS_MCP),
]);
const TEXTO_ESTATICO_DO_SERVIDOR = [
  'io.modelcontextprotocol/serverInfo', 'me.daniloamaral/jardim', 'arq · jardim digital de Danilo Amaral',
  'Parâmetro inválido para esta ferramenta.', 'Ferramenta ou parâmetro inválido.',
  'Cabeçalhos MCP ausentes ou divergentes do corpo.', 'Não existe texto público com este idioma e slug.',
  'structuredContent', 'resultType', 'complete', 'isError', 'jsonrpc',
].join(' ');

function criaAlvo() {
  const eventos: Evento[] = [];
  const app = criaServidor({
    indice: indiceDeTeste(),
    contrato: TEXTO_DO_CONTRATO,
    limitador: criaLimitador({ capacidade: 1e9 }),
    registra: (e) => eventos.push(e),
  });
  return { app, eventos };
}

const texto = fc.string({ unit: 'binary', maxLength: 50 });
const ferramenta = fc.oneof(
  fc.constantFrom(...(Object.keys(FERRAMENTAS_MCP) as (keyof typeof FERRAMENTAS_MCP)[])),
  fc.string({ unit: 'grapheme-ascii', minLength: 1, maxLength: 30 }),
);

test('qualquer argumento em tools/call: nunca 500, nunca stack trace e nunca ecoa chaves/valores estranhos', async () => {
  const { app, eventos } = criaAlvo();
  const chaveArg = fc.oneof(
    fc.constantFrom('q', 'idioma', 'pilar', 'galho', 'estagio', 'etiqueta', 'limite', 'slug'),
    texto,
  );
  const valorArg = fc.oneof(
    fc.constantFrom('pt', 'es', 'agentes', 'raiz', 'muda', 'etica', 1, 20, 0, -5, '', null, true),
    texto,
    fc.integer({ min: -100, max: 200 }),
  );

  await fc.assert(fc.asyncProperty(
    ferramenta,
    fc.dictionary(chaveArg, valorArg, { maxKeys: 6 }),
    async (nome, args) => {
      const b64Nome = `=?base64?${Buffer.from(nome, 'utf8').toString('base64')}?=`;
      const r = await app.request('http://localhost/mcp', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
          'mcp-protocol-version': PROTOCOLO_MCP,
          'mcp-method': 'tools/call',
          'mcp-name': /^[A-Za-z0-9_-]+$/.test(nome) ? nome : b64Nome,
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name: nome, arguments: args, _meta: META },
        }),
      });

      expect([200, 400]).toContain(r.status);
      const corpo = await r.text();
      const json = JSON.parse(corpo);
      expect(corpo).not.toMatch(/at\s+\w+\s+\(|node_modules|servidor\/mcp\.ts/);

      const falhou = Boolean(json.error) || json.result?.isError === true;
      if (falhou) {
        const candidatos: string[] = [nome];
        for (const [k, v] of Object.entries(args)) {
          candidatos.push(k);
          if (typeof v === 'string') candidatos.push(v);
        }
        for (const s of candidatos) {
          if ([...s].length >= 8 && !NOMES_CONHECIDOS.has(s)) {
            const escapado = JSON.stringify(s).slice(1, -1);
            if (escapado.length >= 8 && !TEXTO_ESTATICO_DO_SERVIDOR.includes(escapado)) {
              expect(corpo).not.toContain(escapado);
            }
          }
        }
      }
    },
  ), { numRuns: 350 });

  expect(eventos.every((e) => e.status !== 500)).toBe(true);
});

test('qualquer envelope JSON arbitrário em POST /mcp: responde JSON-RPC controlado (200, 202, 400 ou 404), nunca 500', async () => {
  const { app } = criaAlvo();
  const qualquerJson = fc.jsonValue({ maxDepth: 3 });
  const metodoCab = fc.constantFrom('server/discover', 'tools/list', 'tools/call', 'desconhecido', '');
  const versaoCab = fc.constantFrom(PROTOCOLO_MCP, '2025-11-25', '1999-01-01', '');

  await fc.assert(fc.asyncProperty(qualquerJson, metodoCab, versaoCab, async (corpo, m, v) => {
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    };
    if (m) headers['mcp-method'] = m;
    if (v) headers['mcp-protocol-version'] = v;
    const r = await app.request('http://localhost/mcp', {
      method: 'POST',
      headers,
      body: JSON.stringify(corpo),
    });
    expect([200, 202, 400, 404]).toContain(r.status);
  }), { numRuns: 300 });
});

test('buscar_textos com entradas válidas: sempre 200, no máximo `limite` notas e apenas notas do índice público', async () => {
  const { app } = criaAlvo();
  const permitidas = new Set(notasDeTeste.map((n) => `${n.idioma}/${n.slug}`));
  const qValido = fc.option(
    fc.string({ minLength: 2, maxLength: 100 }).filter((s) => [...s.trim()].length >= 2),
    { nil: undefined },
  );
  const idiomaValido = fc.option(fc.constantFrom('pt' as const, 'es' as const), { nil: undefined });
  const limiteValido = fc.integer({ min: 1, max: LIMITE_MAX_MCP });

  await fc.assert(fc.asyncProperty(qValido, idiomaValido, limiteValido, async (q, idioma, limite) => {
    const args: Record<string, unknown> = { limite };
    if (q !== undefined) args.q = q;
    if (idioma !== undefined) args.idioma = idioma;

    const r = await app.request('http://localhost/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'mcp-protocol-version': PROTOCOLO_MCP,
        'mcp-method': 'tools/call',
        'mcp-name': 'buscar_textos',
      },
      body: JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: { name: 'buscar_textos', arguments: args, _meta: META },
      }),
    });
    expect(r.status).toBe(200);
    const json = await r.json();
    expect(json.result.isError).not.toBe(true);
    const dados = json.result.structuredContent.dados as { idioma: string; slug: string }[];
    expect(dados.length).toBeLessThanOrEqual(limite);
    for (const n of dados) {
      expect(permitidas.has(`${n.idioma}/${n.slug}`)).toBe(true);
      if (idioma) expect(n.idioma).toBe(idioma);
    }
  }), { numRuns: 200 });
});
