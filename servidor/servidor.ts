/**
 * Processo HTTP unificado do jardim servido (docs/adr/0008-servidor-separado-em-hono.md):
 * junta o servidor MCP (`/mcp` e `/mcp/server-card`) e a API REST v1 (`/api/v1/*` e `/healthz`)
 * sobre a mesma instância do núcleo em memória e o mesmo limitador por IP, mais as rotas de
 * operação (`/ops/*`, ADR 0004), fechadas por JWT do Cloudflare Access.
 */
import { Hono } from 'hono';
import { criaApi, type Opcoes } from './api.ts';
import { criaLimitador } from './limites.ts';
import { criaMcp } from './mcp.ts';
import { criaConsultas } from '../nucleo/consultas.ts';
import { criaOps, type OpcoesOps } from './ops.ts';

export type OpcoesServidor = Opcoes & {
  hostsPermitidos?: readonly string[];
  origensPermitidas?: readonly string[];
  /** Rotas de operação (`/ops/*`, ADR 0004). Sem equipe e AUD, elas respondem 404. */
  ops?: Omit<OpcoesOps, 'indice' | 'registra' | 'limitador' | 'ipDe'>;
};

export function criaServidor(opcoes: OpcoesServidor) {
  const nucleo = opcoes.nucleo ?? criaConsultas(opcoes.indice);
  const limitador = opcoes.limitador ?? criaLimitador();
  const mcp = criaMcp({
    indice: opcoes.indice,
    nucleo,
    limitador,
    ipDe: opcoes.ipDe,
    registra: opcoes.registra,
    hostsPermitidos: opcoes.hostsPermitidos,
    origensPermitidas: opcoes.origensPermitidas,
  });
  const api = criaApi({ ...opcoes, nucleo, limitador });
  const ops = criaOps({ ...opcoes.ops, indice: opcoes.indice, registra: opcoes.registra, limitador, ipDe: opcoes.ipDe });

  const app = new Hono({ strict: true });
  app.all('/mcp', (c) => mcp.fetch(c.req.raw, c.env));
  app.all('/mcp/server-card', (c) => mcp.fetch(c.req.raw, c.env));
  app.all('/ops/*', (c) => ops.fetch(c.req.raw, c.env));
  app.all('*', (c) => api.fetch(c.req.raw, c.env));
  return app;
}
