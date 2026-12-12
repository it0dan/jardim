import type { APIRoute, GetStaticPaths } from 'astro';
import { responde, siteDe, TIPO } from '@/lib/endpoints';
import { contatoSeguranca, ehReal } from '@/lib/redes';
import { apiCatalog, securityTxt } from '@/lib/saidas';

/**
 * Arquivos de /.well-known/:
 * - security.txt (RFC 9116). Só existe com contato real: se `contatoSeguranca` voltar a ser
 *   TODO, nenhum arquivo é gerado (melhor que um contato falso).
 * - api-catalog (RFC 9727): onde está a API e o contrato dela.
 */
export const getStaticPaths: GetStaticPaths = () => [
  ...(ehReal(contatoSeguranca) ? [{ params: { arquivo: 'security.txt' } }] : []),
  { params: { arquivo: 'api-catalog' } },
];

export const GET: APIRoute = (ctx) => {
  const site = siteDe(ctx).href;
  return ctx.params.arquivo === 'api-catalog'
    ? responde(apiCatalog(site), TIPO.catalogo)
    : responde(securityTxt(site, contatoSeguranca), TIPO.texto);
};
