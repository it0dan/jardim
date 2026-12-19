/**
 * Contato para quem encontrar uma falha de segurança (RFC 9116: mailto: ou https:).
 * Se voltar a ser TODO, o /.well-known/security.txt deixa de ser gerado.
 */
export const contatoSeguranca = 'mailto:jardim@daniloamaral.me';

/** Link real (não TODO): só esses entram em rel="me", JSON-LD e no índice público. */
export const ehReal = (href: string) => !href.includes('TODO');

export const redes = [
  { nome: 'linkedin', rotulo: 'LinkedIn', href: 'https://www.linkedin.com/in/it0dan' },
  { nome: 'github', rotulo: 'GitHub', href: 'https://github.com/it0dan' },
  { nome: 'instagram', rotulo: 'Instagram', href: 'https://www.instagram.com/jardimdodan' },
  { nome: 'email', rotulo: 'E-mail', href: 'mailto:jardim@daniloamaral.me' },
];
