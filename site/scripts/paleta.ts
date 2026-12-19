/**
 * Paleta de comandos: um "terminal" de navegação e busca.
 * Comandos: cd, cat/grep/ls, man, lang, theme, tree, help. Texto livre = busca.
 */
import { idiomas, infoIdioma, type Idioma } from '@/i18n/config';
import type { Indice, ItemPagina as Pagina, ItemTexto as Texto } from '@/lib/indice-paleta';

type Item = { id: string; grupo: string; titulo: string; detalhe?: string; trecho?: string; url?: string; acao?: () => void; preenche?: string };
type Rotulos = Record<string, string>;

type Pagefind = { search: (q: string) => Promise<{ results: { data: () => Promise<{ url: string; meta: { title?: string }; excerpt: string }> }[] }> };

const normaliza = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/**
 * Trecho do Pagefind (HTML com <mark>) em nós seguros: só texto e <mark>, criados um a um.
 * O DOMParser monta um documento inerte (não roda script nem carrega nada), e nenhum HTML
 * do trecho chega à página.
 */
function nosDoTrecho(html: string): Node[] {
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  return [...body.childNodes].map((no) => {
    const texto = no.textContent ?? '';
    if (no.nodeName !== 'MARK') return document.createTextNode(texto);
    const marca = document.createElement('mark');
    marca.textContent = texto;
    return marca;
  });
}

export function instalaPaleta() {
  const dialogo = document.getElementById('paleta') as HTMLDialogElement | null;
  if (!dialogo) return;
  const entrada = dialogo.querySelector<HTMLInputElement>('[data-paleta-entrada]')!;
  const lista = dialogo.querySelector<HTMLUListElement>('[data-paleta-lista]')!;
  const status = dialogo.querySelector<HTMLElement>('[data-paleta-status]')!;
  const r: Rotulos = JSON.parse(dialogo.dataset.rotulos ?? '{}');
  const idioma = (dialogo.dataset.idioma ?? 'pt') as Idioma;

  let indice: Indice | null = null;
  let pagefind: Pagefind | null | undefined;
  let itens: Item[] = [];
  let ativo = 0;
  let geracao = 0;

  const carregaIndice = async (): Promise<Indice> =>
    (indice ??= await fetch(`/${idioma}/indice.json`).then((res) => res.json() as Promise<Indice>).catch(() => ({ paginas: [], textos: [] })));
  const carregaPagefind = async () => {
    if (pagefind !== undefined) return pagefind;
    try {
      const caminho = '/pagefind/pagefind.js';
      pagefind = (await import(/* @vite-ignore */ caminho)) as Pagefind;
    } catch {
      pagefind = null; // em `pnpm dev` não há índice do Pagefind
    }
    return pagefind;
  };

  const alternativa = (lang: string) =>
    document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang^="${lang}"]`)?.href ?? `/${lang}/`;

  function comandos(): Item[] {
    return [
      { id: 'c-cd', grupo: r.comandos, titulo: 'cd', detalhe: r.cd, preenche: 'cd ' },
      { id: 'c-cat', grupo: r.comandos, titulo: 'cat', detalhe: r.cat, preenche: 'cat ' },
      { id: 'c-lang', grupo: r.comandos, titulo: 'lang', detalhe: r.lang, preenche: 'lang ' },
      { id: 'c-theme', grupo: r.comandos, titulo: 'theme', detalhe: r.theme, preenche: 'theme ' },
      { id: 'c-tree', grupo: r.comandos, titulo: 'tree', detalhe: r.tree, preenche: 'tree' },
      { id: 'c-man', grupo: r.comandos, titulo: `man ${r.manArg}`, detalhe: r.man, url: r.manUrl },
    ];
  }

  const paginaItem = (p: Pagina): Item => ({ id: `p-${p.url}`, grupo: r.paginas, titulo: `cd ${p.nome}`, detalhe: p.titulo, url: p.url });
  const textoItem = (t: Texto): Item => ({ id: `t-${t.url}`, grupo: r.textos, titulo: t.titulo, detalhe: `${t.pilar}/${t.slug}.md`, trecho: t.descricao, url: t.url });

  async function calcula(valor: string): Promise<Item[]> {
    const idx = await carregaIndice();
    const v = valor.trim();
    const [cmd, ...resto] = v.split(/\s+/);
    const arg = normaliza(resto.join(' '));

    if (!v) return [...idx.paginas.slice(0, 5).map(paginaItem), ...comandos()];
    if (cmd === 'help') return comandos();
    if (cmd === 'tree') return idx.paginas.map(paginaItem);
    if (cmd === 'man') return [{ id: 'man', grupo: r.paginas, titulo: `man ${r.manArg}`, detalhe: r.man, url: r.manUrl }];
    if (cmd === 'cd') {
      if (arg === '..') {
        const partes = location.pathname.split('/').filter(Boolean);
        const url = partes.length > 1 ? `/${partes.slice(0, -1).join('/')}/` : `/${idioma}/`;
        return [{ id: 'cd-up', grupo: r.paginas, titulo: 'cd ..', detalhe: url, url }];
      }
      if (!arg || arg === '~') return idx.paginas.map(paginaItem);
      return idx.paginas.filter((p) => normaliza(p.nome).includes(arg) || normaliza(p.titulo).includes(arg)).map(paginaItem);
    }
    if (cmd === 'lang') {
      return idiomas
        .filter((l) => l !== idioma && l.startsWith(arg))
        .map((l) => ({ id: `l-${l}`, grupo: r.comandos, titulo: `lang ${l}`, detalhe: infoIdioma[l].rotulo, url: alternativa(l) }));
    }
    if (cmd === 'theme') {
      return ['auto', 'escuro', 'claro']
        .filter((t) => t.startsWith(arg) || (arg === 'oscuro' && t === 'escuro'))
        .map((t) => ({ id: `th-${t}`, grupo: r.comandos, titulo: `theme ${t}`, acao: () => dispatchEvent(new CustomEvent('arq:tema', { detail: t })) }));
    }
    const busca = ['cat', 'grep', 'ls'].includes(cmd) ? arg : normaliza(v);
    const textos = idx.textos.filter((t) => !busca || normaliza(`${t.titulo} ${t.descricao} ${t.pilar}`).includes(busca)).map(textoItem);
    const paginas = busca ? idx.paginas.filter((p) => normaliza(`${p.nome} ${p.titulo}`).includes(busca)).map(paginaItem) : [];
    return [...textos, ...paginas];
  }

  async function completaComPagefind(valor: string, base: Item[], minhaGeracao: number) {
    const v = valor.trim().replace(/^(cat|grep|ls)\s+/, '');
    if (!v || /^(cd|lang|theme|tree|help|man)\b/.test(valor.trim())) return;
    const pf = await carregaPagefind();
    if (!pf) return;
    const res = await pf.search(v);
    const dados = await Promise.all(res.results.slice(0, 6).map((x) => x.data()));
    if (minhaGeracao !== geracao) return;
    const vistos = new Set(base.map((i) => i.url?.replace(/\/$/, '')));
    const novos: Item[] = dados
      .filter((d) => !vistos.has(d.url.replace(/(index\.html)?$/, '').replace(/\/$/, '')))
      .map((d) => ({ id: `pf-${d.url}`, grupo: r.textos, titulo: d.meta.title ?? d.url, trecho: d.excerpt, url: d.url }));
    // Também enriquece com trecho os textos que já estavam na lista.
    for (const d of dados) {
      const item = base.find((i) => i.url?.replace(/\/$/, '') === d.url.replace(/(index\.html)?$/, '').replace(/\/$/, ''));
      if (item) item.trecho = d.excerpt;
    }
    desenha([...base, ...novos]);
  }

  function desenha(novos: Item[]) {
    itens = novos;
    ativo = 0;
    lista.replaceChildren();
    let grupoAtual = '';
    itens.forEach((item, i) => {
      if (item.grupo !== grupoAtual) {
        grupoAtual = item.grupo;
        const cab = document.createElement('li');
        cab.className = 'paleta__grupo';
        cab.setAttribute('role', 'presentation');
        cab.textContent = grupoAtual;
        lista.append(cab);
      }
      const li = document.createElement('li');
      li.id = `paleta-op-${i}`;
      li.className = 'paleta__item';
      li.setAttribute('role', 'option');
      li.dataset.indice = String(i);
      const titulo = document.createElement('span');
      titulo.className = 'paleta__titulo';
      titulo.textContent = item.titulo;
      li.append(titulo);
      if (item.detalhe) {
        const det = document.createElement('span');
        det.className = 'paleta__detalhe';
        det.textContent = item.detalhe;
        li.append(det);
      }
      if (item.trecho) {
        const tr = document.createElement('span');
        tr.className = 'paleta__trecho';
        // Descrição da nota é texto puro; só o trecho do Pagefind traz <mark>.
        tr.append(...(item.trecho.includes('<mark>') ? nosDoTrecho(item.trecho) : [item.trecho]));
        li.append(tr);
      }
      li.addEventListener('click', () => executa(i));
      li.addEventListener('pointermove', () => marca(i));
      lista.append(li);
    });
    status.textContent = itens.length ? `${itens.length} ${r.resultados}` : r.vazio;
    status.toggleAttribute('data-vazio', !itens.length);
    entrada.setAttribute('aria-expanded', String(itens.length > 0));
    marca(0);
  }

  function marca(i: number) {
    ativo = Math.max(0, Math.min(i, itens.length - 1));
    lista.querySelectorAll('[role="option"]').forEach((el) => el.setAttribute('aria-selected', String(el.id === `paleta-op-${ativo}`)));
    if (itens.length) {
      entrada.setAttribute('aria-activedescendant', `paleta-op-${ativo}`);
      document.getElementById(`paleta-op-${ativo}`)?.scrollIntoView({ block: 'nearest' });
    } else entrada.removeAttribute('aria-activedescendant');
  }

  function executa(i: number) {
    const item = itens[i];
    if (!item) return;
    if (item.preenche !== undefined) {
      entrada.value = item.preenche;
      entrada.focus();
      atualiza();
      return;
    }
    if (item.acao) { item.acao(); dialogo!.close(); return; }
    if (item.url) { dialogo!.close(); location.assign(item.url); }
  }

  let espera: number | undefined;
  async function atualiza() {
    const minha = ++geracao;
    const valor = entrada.value;
    const base = await calcula(valor);
    if (minha !== geracao) return;
    desenha(base);
    clearTimeout(espera);
    espera = window.setTimeout(() => completaComPagefind(valor, base, minha), 140);
  }

  entrada.addEventListener('input', atualiza);
  entrada.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); marca((ativo + 1) % Math.max(itens.length, 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); marca((ativo - 1 + itens.length) % Math.max(itens.length, 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); executa(ativo); }
    else if (e.key === 'Tab' && itens[ativo]?.preenche) { e.preventDefault(); executa(ativo); }
  });

  const aoAbrir = () => { entrada.value = ''; entrada.focus(); atualiza(); carregaPagefind(); };
  // "toggle" dispara quando o dialog abre por qualquer caminho (command, showModal).
  dialogo.addEventListener('toggle', (e) => { if ((e as ToggleEvent).newState === 'open') aoAbrir(); });
  dialogo.addEventListener('arq:aberto', () => { if (dialogo.open) aoAbrir(); });

  const abre = () => { if (!dialogo.open) { dialogo.showModal(); dialogo.dispatchEvent(new CustomEvent('arq:aberto')); } };
  document.addEventListener('keydown', (e) => {
    const digitando = (e.target as Element | null)?.closest('input, textarea, [contenteditable="true"]');
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); dialogo.open ? dialogo.close() : abre(); }
    else if (e.key === '/' && !digitando && !dialogo.open) { e.preventDefault(); abre(); }
  });
}
