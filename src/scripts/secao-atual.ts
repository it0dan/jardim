/**
 * Home: acende no menu (topo e barra inferior) o item da seção que está na tela.
 * Cada seção tem data-secao="<chave da rota>"; os links do menu têm data-chave igual.
 * Não mexe em aria-current: a página atual continua sendo a home.
 *
 * Regra: vale a última seção cujo topo já passou de 45% da altura da tela; no fim da página,
 * a última seção (em tela alta, Contato nunca chegaria àquela linha). No topo, nada acende.
 */
const secoes = [...document.querySelectorAll<HTMLElement>('main [data-secao]')];
const links = [...document.querySelectorAll<HTMLElement>('.navbar__nav a[data-chave], .barra a[data-chave]')];

if (secoes.length && links.length) {
  let pendente = false;
  const acende = () => {
    pendente = false;
    const linha = innerHeight * 0.45;
    const noFim = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    let atual: string | undefined;
    if (noFim) atual = secoes.at(-1)!.dataset.secao;
    else for (const s of secoes) if (s.getBoundingClientRect().top <= linha) atual = s.dataset.secao;
    for (const link of links) link.toggleAttribute('data-na-tela', link.dataset.chave === atual);
  };
  const agenda = () => { if (!pendente) { pendente = true; requestAnimationFrame(acende); } };
  addEventListener('scroll', agenda, { passive: true });
  addEventListener('resize', agenda, { passive: true });
  acende();
}
