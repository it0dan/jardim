/** PWA: registra o service worker (só em produção) e mostra o botão "instalar" quando o navegador oferece. */
type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function instalaApp() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  }

  let adiado: EventoInstalar | null = null;
  const botoes = () => document.querySelectorAll<HTMLButtonElement>('[data-instalar]');

  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    adiado = e as EventoInstalar;
    botoes().forEach((b) => (b.hidden = false));
  });
  addEventListener('appinstalled', () => botoes().forEach((b) => (b.hidden = true)));

  botoes().forEach((b) =>
    b.addEventListener('click', async () => {
      if (!adiado) return;
      await adiado.prompt();
      await adiado.userChoice;
      adiado = null;
      botoes().forEach((x) => (x.hidden = true));
    }),
  );
}
