// Macht die App offline nutzbar.
// Zuerst das Netz (höchstens 3 Sekunden), sonst die gespeicherte Seite.
// Fremde Adressen (TikTok, YouTube) bleiben unberührt.
const NAME = 'ohrwurm-1';
const FILES = ['./', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith('ohrwurm-') && n !== NAME).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const net = fetch(e.request).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(NAME).then(x => x.put(e.request, c)).catch(() => {}); }
    return r;
  });
  const late = new Promise((_, no) => setTimeout(() => no(new Error('langsam')), 3000));
  // Kein Netz, zu langsam oder Fehlerseite: dann die gespeicherte App zeigen.
  const saved = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : undefined));
  e.respondWith(Promise.race([net, late]).then(async r => r.status >= 400 ? await saved() || r : r, () => saved().then(r => r || net)));
});
