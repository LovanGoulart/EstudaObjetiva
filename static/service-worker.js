/* Foco Concurso: somente recursos públicos são mantidos no cache do PWA. */
'use strict';

const VERSION = '1.4.0';
const CACHE_PREFIX = 'foco-public-';
const CACHE_NAME = `${CACHE_PREFIX}${VERSION}`;
const OFFLINE_URL = '/static/offline.html';
const PUBLIC_ASSETS = [
  OFFLINE_URL,
  `/static/css/style.css?v=${VERSION}`,
  `/static/css/pwa.css?v=${VERSION}`,
  `/static/css/reading.css?v=${VERSION}`,
  `/static/css/reading-controls.css?v=${VERSION}`,
  `/static/css/header.css?v=${VERSION}`,
  `/static/css/concurso.css?v=${VERSION}`,
  `/static/css/highlighter.css?v=${VERSION}`,
  `/static/css/theme.css?v=${VERSION}`,
  `/static/js/app.js?v=${VERSION}`,
  `/static/js/pwa.js?v=${VERSION}`,
  `/static/js/reading.js?v=${VERSION}`,
  `/static/js/theme.js?v=${VERSION}`,
  `/static/js/highlighter.js?v=${VERSION}`,
  `/static/icon.svg?v=${VERSION}`,
  '/static/icons/icon-192.png',
  '/static/icons/icon-512.png',
  '/static/icons/icon-maskable-512.png',
  '/static/icons/apple-touch-icon.png',
];
const PUBLIC_URLS = new Set(PUBLIC_ASSETS.map(path => new URL(path, self.location.origin).href));

self.addEventListener('install', event => {
  // Uma versão nova aguarda as janelas antigas fecharem. Nenhum estudo é recarregado.
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(PUBLIC_ASSETS)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  // API, envio de alternativas, sessão e serviços externos passam diretamente pela rede.
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch (_) {
        const cache = await caches.open(CACHE_NAME);
        return await cache.match(OFFLINE_URL) || new Response('Sem conexão com o servidor. Reconecte-se e tente novamente.', {
          status: 503,
          headers: {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store'},
        });
      }
    })());
    return;
  }

  if (!PUBLIC_URLS.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') await cache.put(request, response.clone());
    return response;
  })());
});

function askDisplayMode(client) {
  return new Promise(resolve => {
    const channel = new MessageChannel();
    let settled = false;
    const finish = value => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      channel.port1.close();
      resolve(value);
    };
    const timer = setTimeout(() => finish(false), 600);
    channel.port1.onmessage = event => finish(event.data?.standalone === true);
    try {
      client.postMessage({type: 'QUERY_DISPLAY_MODE'}, [channel.port2]);
    } catch (_) {
      finish(false);
    }
  });
}

self.addEventListener('message', event => {
  if (event.data?.type !== 'FOCUS_APP' || !event.ports[0]) return;
  event.waitUntil((async () => {
    let focused = false;
    try {
      const windows = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
      const candidates = windows.filter(client => client.id !== event.source?.id && new URL(client.url).origin === self.location.origin);
      const modes = await Promise.all(candidates.map(askDisplayMode));
      const candidate = candidates.find((_, index) => modes[index]);
      if (candidate) {
        // Focar preserva a pergunta e as escolhas atuais; nunca navega a janela do app.
        await candidate.focus();
        focused = true;
      }
    } catch (_) {
      // Navegador/sistema pode impedir foco entre janelas. A interface oferece orientação.
    }
    event.ports[0].postMessage({focused});
  })());
});
