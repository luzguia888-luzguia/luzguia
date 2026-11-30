// Mi Luz · funciona como app: guarda la página y las imágenes para abrir rápido
// Avisos al celular (OneSignal) en el mismo service worker
try { importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js'); } catch (e) {}
const CACHE = 'miluz-v4';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['mi-luz.html', 'icono-192.png', 'icono-512.png']).catch(() => {}))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /\.(mp3|m4a|ogg|wav)$/i.test(u.pathname)) return; // los sonidos y los datos van directo, sin pasar por la caché
  if (e.request.mode === 'navigate') {
    if (!/\/mi-luz(\.html)?$/i.test(u.pathname)) return; // las otras páginas de la web, normales
    // la app: se baja la versión nueva, pero si la conexión tarda más de 2,5 segundos se abre la guardada (y la nueva queda lista para la próxima)
    const red = fetch(e.request).then(r => { if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put('mi-luz.html', copia)); } return r; });
    e.waitUntil(red.catch(() => {}));
    e.respondWith(caches.match('mi-luz.html').then(enCache => {
      if (!enCache) return red;
      const espera = new Promise(ok => setTimeout(() => ok(enCache), 2500));
      return Promise.race([red.then(r => r.ok ? r : enCache).catch(() => enCache), espera]);
    }));
    return;
  }
  e.respondWith(caches.match(e.request).then(enCache => enCache || fetch(e.request).then(r => { if (r.ok && /\.(png|jpe?g|webp)$/i.test(u.pathname)) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); } return r; })));
});
