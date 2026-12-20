import type { APIRoute, GetStaticPaths } from 'astro';
import { responde, siteDe, TIPO } from '@/lib/endpoints';
import { NO_AR } from '@/lib/no-ar';
import { contatoSeguranca, ehReal } from '@/lib/redes';
import { aiCatalog, apiCatalog, securityTxt } from '@/lib/saidas';

/**
 * Arquivos de /.well-known/:
 * - security.txt (RFC 9116). Só existe com contato real: se `contatoSeguranca` voltar a ser
 *   TODO, nenhum arquivo é gerado (melhor que um contato falso).
 * - api-catalog (RFC 9727): onde está a API e o contrato dela.
 * - ai-catalog.json (SEP-2127): descoberta do cartão do servidor MCP no domínio.
 * Os dois catálogos só existem com o servidor no ar (ADR 0030).
 */
export const getStaticPaths: GetStaticPaths = () => [
  ...(ehReal(contatoSeguranca) ? [{ params: { arquivo: 'security.txt' } }] : []),
  ...(NO_AR.servidor ? [{ params: { arquivo: 'api-catalog' } }, { params: { arquivo: 'ai-catalog.json' } }] : []),
];

export const GET: APIRoute = (ctx) => {
  const site = siteDe(ctx).href;
  if (ctx.params.arquivo === 'api-catalog') return responde(apiCatalog(site), TIPO.catalogo);
  if (ctx.params.arquivo === 'ai-catalog.json') return responde(aiCatalog(site), TIPO.json);
  return responde(securityTxt(site, contatoSeguranca), TIPO.texto);
};
