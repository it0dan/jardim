/**
 * O que está no ar além do site (ADR 0030). O site abre no Cloudflare Pages, que só serve arquivos.
 * API, MCP e CLI estão prontos e esperam a VM: enquanto `servidor` for falso, nada do site aponta
 * para eles (llms.txt, /.well-known/ e a página de privacidade).
 *
 * Ao pôr a VM no ar: mude para `true`, aponte o domínio para o túnel e mostre ao Dan a privacidade.
 */
export const NO_AR = { servidor: false };
