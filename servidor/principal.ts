/**
 * Sobe o servidor do jardim (API REST v1 + MCP). Configuração só por variáveis de ambiente,
 * nenhuma obrigatória:
 *
 * - JARDIM_INDICE: caminho do índice público (padrão dist/jardim.v1.json).
 * - JARDIM_CONTRATO: caminho do contrato OpenAPI (padrão servidor/openapi/jardim.v1.yaml).
 * - HOST e PORTA: onde escutar (padrão 127.0.0.1:8787; no container, atrás do Caddy).
 * - JARDIM_CABECALHO_IP: cabeçalho com o IP do visitante para o limite de uso (por exemplo
 *   cf-connecting-ip). Só ligue atrás de um proxy que sempre sobrescreve esse cabeçalho;
 *   sem ele, vale o IP da conexão.
 * - JARDIM_ACCESS_EQUIPE e JARDIM_ACCESS_AUD: time e tag AUD do aplicativo do Cloudflare Access
 *   que cobre /ops/*. Nenhum dos dois é segredo. Sem os dois (ou malformados), /ops/* responde 404.
 * - JARDIM_VERSAO: versão da imagem, mostrada em /ops/saude (o CI passa o commit).
 */
import { readFileSync } from 'node:fs';
import { serve } from '@hono/node-server';
import { getConnInfo } from '@hono/node-server/conninfo';
import { carregaIndice } from './indice.ts';
import { criaServidor } from './servidor.ts';

const log = (dados: Record<string, unknown>) => console.log(JSON.stringify({ em: new Date().toISOString(), ...dados }));

const indice = carregaIndice(process.env.JARDIM_INDICE ?? 'dist/jardim.v1.json');
const contrato = readFileSync(process.env.JARDIM_CONTRATO ?? 'servidor/openapi/jardim.v1.yaml', 'utf8');
const cabecalhoIp = process.env.JARDIM_CABECALHO_IP?.toLowerCase();

const app = criaServidor({
  indice,
  contrato,
  ipDe: (c) => (cabecalhoIp && c.req.header(cabecalhoIp)) || getConnInfo(c).remote.address || 'desconhecido',
  registra: (e) => log({ nivel: 'seguranca', ...e }),
  ops: { equipe: process.env.JARDIM_ACCESS_EQUIPE, aud: process.env.JARDIM_ACCESS_AUD, versao: process.env.JARDIM_VERSAO },
});

const porta = Number(process.env.PORTA ?? 8787);
const host = process.env.HOST ?? '127.0.0.1';
const servidor = serve({ fetch: app.fetch, port: porta, hostname: host }, () =>
  log({ nivel: 'info', evento: 'no-ar', host, porta, indice: indice.hash, textos: indice.textos.length }));

for (const sinal of ['SIGTERM', 'SIGINT'] as const) process.on(sinal, () => servidor.close(() => process.exit(0)));
