// node stamp.cjs: writes each game's sw.js, so it plays offline and phones fetch a new version when a file changes.
const fs = require('fs'), path = require('path'), { createHash } = require('crypto')
for (const game of ['house-always-wins', 'miscount', 'undercurrent', 'weigh-anchor', 'silent-killers', 'mathmon', 'hide-and-seek', 'marbooles', 'physics-war']) {
  const dir = path.join(__dirname, game)
  const files = fs.readdirSync(dir).filter((f) => /\.(html|css|js|png|woff2|webmanifest|wasm|pck)$/.test(f) && !/^sw\.js$|\.test\.js$/.test(f)).sort()
  const hash = createHash('sha256')
  // Line endings are ignored, so a Windows copy and a fresh clone give the same answer.
  for (const f of files) hash.update(f).update(/\.(png|woff2|wasm|pck)$/.test(f) ? fs.readFileSync(path.join(dir, f)) : fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r/g, ''))
  // The page has just loaded any big files, so check them rather than download them twice.
  const mode = files.some((f) => /\.(wasm|pck)$/.test(f)) ? "/\\.(wasm|pck)$/.test(f) ? 'no-cache' : 'reload'" : "'reload'"
  fs.writeFileSync(path.join(dir, 'sw.js'), `// Made by stamp.cjs. Keeps a copy of the game on the phone.
const GAME = '${game}-', CACHE = GAME + '${hash.digest('hex').slice(0, 10)}'
const FILES = ${JSON.stringify(['./', ...files])}
addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: ${mode} })))).then(() => skipWaiting())))
// Only this game's old copies: other pages on the same site keep theirs.
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(GAME) && k !== CACHE).map((k) => caches.delete(k))))))
addEventListener('fetch', (e) => { if (e.request.method === 'GET') e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request))) })
`)
  console.log(game, files.length, 'files')
}
