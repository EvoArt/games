// Made by stamp.cjs. Keeps a copy of the game on the phone.
const GAME = 'marbooles-', CACHE = GAME + '5bda2a7525'
const FILES = ["./","app.webmanifest","draw.js","engine.js","game.js","icon-192.png","icon-512.png","index.html","levels.js","nunito.woff2","slab.woff2","solver.js","sound.js","style.css","view.js"]
addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())))
// Only this game's old copies: other pages on the same site keep theirs.
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(GAME) && k !== CACHE).map((k) => caches.delete(k))))))
addEventListener('fetch', (e) => { if (e.request.method === 'GET') e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request))) })
