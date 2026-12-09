/* ==========================================================================
   Service worker del Portal de Médicos: app instalable y consulta sin conexión.
   - Páginas del portal: primero la red; sin conexión, la última copia guardada.
   - CSS, JS e imágenes: la copia guardada, y se actualiza en segundo plano.
   - Documentos (/docs/…): se guardan al abrirlos (los últimos 30) para verlos sin conexión.
   - Panel (/admin) y API (/api): siempre desde la red, nunca se guardan.
   Al cambiar este archivo, subir VERSION para descartar las copias anteriores.
   ========================================================================== */
const VERSION = 'v1';
const STATIC = `portal-static-${VERSION}`;
const PAGES = `portal-pages-${VERSION}`;
const DOCS = 'portal-docs-v1'; // los documentos guardados sobreviven a los cambios de versión
const MAX_DOCS = 30;
const OFFLINE = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC)
      .then((cache) => cache.addAll([OFFLINE, '/img/app/icon-192.png']))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = [STATIC, PAGES, DOCS];
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('portal-') && !keep.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Deja solo los MAX_DOCS documentos más recientes
async function trimDocs() {
  const cache = await caches.open(DOCS);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_DOCS)).map((k) => cache.delete(k)));
}

// Documentos: la copia guardada; si no hay, se descarga y se guarda
async function docFirst(request) {
  const cache = await caches.open(DOCS);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) {
    await cache.put(request, res.clone());
    trimDocs();
  }
  return res;
}

// Páginas: la red; sin conexión, la copia guardada o la página sin conexión
async function networkFirst(request) {
  const cache = await caches.open(PAGES);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put(request, res.clone());
    return res;
  } catch (err) {
    return (await cache.match(request)) ||
      (await cache.match(request, { ignoreSearch: true })) ||
      (await caches.match(OFFLINE));
  }
}

// CSS, JS e imágenes: la copia guardada al instante y se renueva en segundo plano
async function staleWhileRevalidate(event) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(event.request);
  const update = fetch(event.request)
    .then((res) => { if (res.ok) cache.put(event.request, res.clone()); return res; })
    .catch(() => hit);
  if (hit) {
    event.waitUntil(update);
    return hit;
  }
  return update;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // fuentes de Google, EDUS, etc.: sin intervenir
  const path = url.pathname;

  if (path.startsWith('/admin') || path.startsWith('/api') || path === '/sw.js') return;
  if (path.startsWith('/docs/')) { event.respondWith(docFirst(request)); return; }
  if (request.mode === 'navigate') { event.respondWith(networkFirst(request)); return; }
  if (/^\/(css|js|img)\//.test(path)) event.respondWith(staleWhileRevalidate(event));
});
