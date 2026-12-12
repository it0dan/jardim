import type { APIRoute, GetStaticPaths } from 'astro';
import { responde, siteDe, TIPO } from '@/lib/endpoints';
import { contatoSeguranca, ehReal } from '@/lib/redes';
import { securityTxt } from '@/lib/saidas';

/**
 * /.well-known/security.txt (RFC 9116). Rota dinâmica só para poder não existir:
 * enquanto `contatoSeguranca` for TODO, nenhum arquivo é gerado (melhor que um contato falso).
 */
export const getStaticPaths: GetStaticPaths = () => (ehReal(contatoSeguranca) ? [{ params: { arquivo: 'security.txt' } }] : []);
export const GET: APIRoute = (ctx) => responde(securityTxt(siteDe(ctx).href, contatoSeguranca), TIPO.texto);
