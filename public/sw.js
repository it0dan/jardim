// Service worker do daniloamaral.me — escrito à mão, sem dependências.
// HTML: rede primeiro (conteúdo sempre fresco), cache como reserva, /offline/ como último recurso.
// Arquivos com hash (/_astro/), fontes, marca e ícones: cache primeiro.
const VERSAO = 'arq-v2'; // suba ao trocar ícones ou favicon: o cache-primeiro guardaria os antigos
const ESSENCIAIS = ['/offline/', '/pt/', '/es/', '/favicon.svg', '/manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ESSENCIAIS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(chaves.filter((k) => k !== VERSAO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const estatico = (url) =>
  url.pathname.startsWith('/_astro/') || url.pathname.startsWith('/marca/') ||
  url.pathname.startsWith('/icones/') || url.pathname.startsWith('/pagefind/') ||
  /\.(woff2?|svg|png|webp|avif)$/.test(url.pathname);

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;

  if (request.mode === 'navigate') {
    e.respondWith(
      fetch(request)
        .then((res) => {
          const copia = res.clone();
          caches.open(VERSAO).then((c) => c.put(request, copia));
          return res;
        })
        .catch(async () => (await caches.match(request)) ?? (await caches.match('/offline/'))),
    );
    return;
  }

  if (estatico(url)) {
    e.respondWith(
      caches.match(request).then(
        (achado) =>
          achado ??
          fetch(request).then((res) => {
            if (res.ok) {
              const copia = res.clone();
              caches.open(VERSAO).then((c) => c.put(request, copia));
            }
            return res;
          }),
      ),
    );
  }
});
