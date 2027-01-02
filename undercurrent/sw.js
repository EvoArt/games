// Made by stamp.cjs. Keeps a copy of the game on the phone.
const GAME = 'undercurrent-', CACHE = GAME + '17eb919ba8'
const FILES = ["./","app.webmanifest","badger.png","dungeon.png","engine.js","icon-192.png","icon-512.png","index.html","jersey.woff2","main.js","mother.png","puzzles.js","rooms.js","style.css","title.png","town.png"]
addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())))
// Only this game's old copies: other pages on the same site keep theirs.
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(GAME) && k !== CACHE).map((k) => caches.delete(k))))))
addEventListener('fetch', (e) => { if (e.request.method === 'GET') e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request))) })
