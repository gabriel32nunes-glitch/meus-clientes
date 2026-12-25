// Busca sempre a versão mais nova e usa a guardada só quando não há internet.
const CACHE = 'clientes-v11';
const ARQUIVOS = ['./', 'estilo.css', 'core.js', 'voz.js', 'visual.js', 'tema.js', 'pro.js', 'fotos.js', 'guia.js', 'pagar.html', 'pagar.js', 'app.js', 'privacidade.html', 'app.webmanifest', 'logo-180.png', 'logo-192.png', 'logo-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'compartilhado').map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  // Texto compartilhado por outro app: fica no aparelho, não vai para o servidor.
  if (e.request.method === 'POST' && new URL(e.request.url).pathname.endsWith('/compartilhar')) {
    e.respondWith(e.request.formData().then(async f => {
      const texto = [...new Set(['title', 'text', 'url'].map(k => f.get(k)).filter(x => typeof x === 'string' && x))].join('\n');
      await (await caches.open('compartilhado')).put('texto', new Response(texto));
      return Response.redirect('./?acao=compartilhado', 303);
    }));
    return;
  }
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
