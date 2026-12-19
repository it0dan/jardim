/**
 * Celular: a navbar e a barra inferior somem quando a pessoa rola para baixo (está lendo)
 * e voltam quando ela rola um pouco para cima, chega ao fim da página, foca nelas pelo
 * teclado ou abre a gaveta/paleta. Só marca `data-barras="ocultas"` no <html>; o CSS faz o resto.
 */
const LIMIAR_SUBIDA = 24; // px rolados para cima até as barras voltarem
const FOLGA_FIM = 48; // px do fim da página em que as barras voltam

export function instalaBarras() {
  const raiz = document.documentElement;
  const celular = matchMedia('(width < 48rem)');
  const navbar = document.querySelector<HTMLElement>('.navbar');
  const barras = [navbar, document.querySelector<HTMLElement>('.barra')].filter(Boolean) as HTMLElement[];

  let ultimoY = scrollY;
  let subida = 0;
  let agendado = false;

  const mostra = () => raiz.removeAttribute('data-barras');
  const esconde = () => raiz.setAttribute('data-barras', 'ocultas');
  const algoAberto = () => document.querySelector('dialog[open]') !== null || barras.some((b) => b.contains(document.activeElement));

  function atualiza() {
    agendado = false;
    const y = scrollY;
    const delta = y - ultimoY;
    ultimoY = y;
    const noFim = y + innerHeight >= document.documentElement.scrollHeight - FOLGA_FIM;
    const noTopo = y <= (navbar?.offsetHeight ?? 64);

    if (!celular.matches || noTopo || noFim || algoAberto()) { subida = 0; return mostra(); }
    if (delta > 0) { subida = 0; esconde(); }
    else if (delta < 0 && (subida -= delta) >= LIMIAR_SUBIDA) mostra();
  }

  addEventListener('scroll', () => {
    if (!agendado) { agendado = true; requestAnimationFrame(atualiza); }
  }, { passive: true });
  celular.addEventListener('change', mostra);
  // Teclado: focar algo dentro das barras traz elas de volta.
  barras.forEach((b) => b.addEventListener('focusin', mostra));
  // Gaveta e paleta: ao abrir um <dialog>, as barras voltam (e ficam até fechar).
  new MutationObserver(() => { if (document.querySelector('dialog[open]')) mostra(); })
    .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
}
