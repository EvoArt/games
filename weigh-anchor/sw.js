// Made by stamp.cjs. Keeps a copy of the game on the phone.
const GAME = 'weigh-anchor-', CACHE = GAME + '25ac055b4a'
const FILES = ["./","app.webmanifest","atkinson-bold.woff2","atkinson.woff2","boat.png","caprasimo.woff2","cat.png","icon-192.png","icon-512.png","index.html","main.js","ports.js","style.css","sums.js","tail.png","title.png","ui.js"]
addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())))
// Only this game's old copies: other pages on the same site keep theirs.
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(GAME) && k !== CACHE).map((k) => caches.delete(k))))))
addEventListener('fetch', (e) => { if (e.request.method === 'GET') e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request))) })
