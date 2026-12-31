// Made by stamp.cjs. Keeps a copy of the game on the phone.
const GAME = 'silent-killers-', CACHE = GAME + 'c6fa60b6f2'
const FILES = ["./","app.webmanifest","icon-192.png","icon-512.png","index.apple-touch-icon.png","index.audio.position.worklet.js","index.audio.worklet.js","index.html","index.icon.png","index.js","index.pck","index.png","index.wasm","update.js"]
addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: /\.(wasm|pck)$/.test(f) ? 'no-cache' : 'reload' })))).then(() => skipWaiting())))
// Only this game's old copies: other pages on the same site keep theirs.
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(GAME) && k !== CACHE).map((k) => caches.delete(k))))))
addEventListener('fetch', (e) => { if (e.request.method === 'GET') e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request))) })
