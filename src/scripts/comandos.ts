/**
 * Suporte a Invoker Commands (<button commandfor command>) e a <dialog closedby="any">
 * em navegadores que ainda não têm. Onde existe nativo, não faz nada.
 */
export function instalaComandos() {
  const temCommand = 'commandForElement' in HTMLButtonElement.prototype;
  if (!temCommand) {
    document.addEventListener('click', (e) => {
      const botao = (e.target as Element | null)?.closest<HTMLButtonElement>('button[commandfor]');
      if (!botao) return;
      const alvo = document.getElementById(botao.getAttribute('commandfor') ?? '');
      if (!(alvo instanceof HTMLDialogElement)) return;
      const comando = botao.getAttribute('command');
      if (comando === 'show-modal' && !alvo.open) alvo.showModal();
      else if (comando === 'close') alvo.close();
      alvo.dispatchEvent(new CustomEvent('arq:aberto'));
    });
  }
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    document.querySelectorAll<HTMLDialogElement>('dialog[closedby="any"]').forEach((d) => {
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    });
  }
}
