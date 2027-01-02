// เปลี่ยน VERSION ทุกครั้งที่ปล่อย (ต้องตรงกับ VER ใน js/app.js) · ล้างเฉพาะแคชของแอพนี้ เพราะโดเมนเดียวกับแอพอื่น
const VERSION = 'fluke-1.7.1';
const W = [400, 500, 600, 700].flatMap(w => ['fonts/thai-' + w + '.woff2', 'fonts/latin-' + w + '.woff2']);
const SHELL = ['./', 'index.html', 'css/style.css', 'js/core.js', 'js/scene.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png', ...W];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('fluke-') && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
