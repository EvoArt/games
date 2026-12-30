// Plays whole games in Edge and fails on any error, cut-off text or sideways scroll.
// Usage: node play.cjs [games] [folder for screenshots]
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core')
let footstools = 0
const games = +(process.argv[2] ?? 6), shots = process.argv[3]
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }
const server = http.createServer((q, r) => {
  const f = path.join(__dirname, q.url === '/' ? 'index.html' : path.basename(q.url))
  if (!fs.existsSync(f)) return r.writeHead(204).end()
  r.setHeader('content-type', type[path.extname(f)] ?? 'text/plain')
  r.end(fs.readFileSync(f))
}).listen(5211)

const look = () => ({
  t: document.querySelector('#title').textContent,
  over: document.documentElement.scrollWidth - innerWidth,
  chips: document.querySelector('#chips').textContent,
  room: document.querySelector('#where').textContent,
  bad: /NaN|undefined|Infinity|\[object/.exec(document.body.innerText)?.[0],
  cut: [...document.querySelectorAll('.panel *, #hud *')].find((e) => !e.closest('svg,.guess') && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 2)?.outerHTML.slice(0, 160),
})

;(async () => {
  const b = await chromium.launch({ channel: 'msedge' }), seen = new Set()
  for (let n = 0; n < games; n++) {
    const wide = n % 3 === 2, w = wide ? 1100 : n % 2 ? 412 : 360
    const c = await b.newContext({ viewport: { width: w, height: 740 }, deviceScaleFactor: shots ? 1.5 : 1, hasTouch: !wide, locale: 'en-GB' })
    const p = await c.newPage(), errors = []
    p.on('pageerror', (e) => errors.push(String(e)))
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await p.goto('http://localhost:5211/')
    await p.evaluate(() => document.fonts.ready)
    let clicks = 0, busts = 0, reloaded = false
    if (n === 0) { // one game starts almost broke, to see the footstool
      await p.evaluate(() => localStorage.setItem('house-always-wins', JSON.stringify({ room: 4, chips: 1, calls: [], guesses: [] })))
      await p.reload()
    }
    for (;;) {
      const at = await p.evaluate(look)
      assert.deepEqual(errors, [])
      assert.equal(at.over, 0, `"${at.t}" scrolls sideways by ${at.over}px at ${w}px`)
      assert.equal(at.bad, undefined, `"${at.t}" shows ${at.bad}`)
      assert.equal(at.cut, undefined, `"${at.t}" has something cut off at ${w}px: ${at.cut}`)
      assert.ok(at.chips === '' || +at.chips >= 0, at.chips)
      const key = `${wide ? 'wide' : 'phone'} ${at.room} ${at.t.replace(/\d+/g, '')}`
      if (shots && !seen.has(key)) {
        seen.add(key)
        await p.waitForTimeout(/did it|gone|broke|this time/.test(at.t) ? 2900 : 320)
        await p.screenshot({ path: path.join(shots, `${String(seen.size).padStart(3, '0')}-${key.replace(/[^a-z]+/gi, '-')}.png`), fullPage: true })
      }
      if (at.t === 'Footstool') { busts++; footstools++ }
      if (at.t === 'How you played') break
      if (!reloaded && at.room === 'The corridor') {
        reloaded = true
        await p.reload()
        assert.match(await p.textContent('.actions'), /Carry on.*Start again/)
      }
      if (Math.random() < 0.4 && await p.$('#guess')) await p.fill('#guess', String(Math.floor(Math.random() * 101)))
      const go = p.locator('#stage [data-go]:not([data-go=new])'), k = await go.count()
      assert.ok(k, `"${at.t}" has nothing to press`)
      await go.nth(Math.floor(Math.random() * k)).click()
      assert.ok(++clicks < 600, 'never ends')
    }
    console.log(`game ${n + 1}: ${w}px, ${clicks} presses, ${busts} times a footstool. ${await p.textContent('.lead')}`)
    await c.close()
  }
  await b.close()
  server.close()
  assert.ok(footstools, 'nobody ran out of chips')
  console.log('all games finished')
})().catch((e) => { console.error(e.message); process.exit(1) })
