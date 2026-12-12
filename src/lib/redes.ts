// TODO: preencher com os links reais.
/**
 * Contato para quem encontrar uma falha de segurança (RFC 9116: mailto: ou https:).
 * Enquanto for TODO, o /.well-known/security.txt não é gerado.
 */
export const contatoSeguranca = 'mailto:TODO@daniloamaral.me';

/** Link real (não TODO): só esses entram em rel="me", JSON-LD e no índice público. */
export const ehReal = (href: string) => !href.includes('TODO');

export const redes = [
  { nome: 'linkedin', rotulo: 'LinkedIn', href: 'https://www.linkedin.com/in/TODO' },
  { nome: 'github', rotulo: 'GitHub', href: 'https://github.com/TODO' },
  { nome: 'instagram', rotulo: 'Instagram', href: 'https://instagram.com/TODO' },
  { nome: 'email', rotulo: 'E-mail', href: 'mailto:TODO@daniloamaral.me' },
];
