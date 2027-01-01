// Plays the game from start to finish with key presses: node play.cjs [games] [folder for pictures]
// Even-numbered games also give wrong answers, fall over in the keep and reload halfway.
// TAP=1 plays by tapping the picture and never touches a key.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core')
const http = require('http'), fs = require('fs'), path = require('path')
const games = +(process.argv[2] || 1), out = process.argv[3]
if (out) fs.mkdirSync(out, { recursive: true })

// Runs inside the page. It only reads the game's state and sends key events.
function robot(TAP) {
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), frame = () => new Promise(requestAnimationFrame)
  const send = (type, key) => document.body.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }))
  const KEY = { '1,0': 'ArrowRight', '-1,0': 'ArrowLeft', '0,1': 'ArrowDown', '0,-1': 'ArrowUp' }
  const down = new Set()
  const hold = (...ks) => { for (const k of down) if (!ks.includes(k)) { send('keyup', k); down.delete(k) } for (const k of ks) if (!down.has(k)) { send('keydown', k); down.add(k) } }
  const bot = { log: [], said: [], end: null, wait }
  const quietNow = () => !G.speaking && !G.busy && !document.querySelector('dialog[open]')
  setInterval(() => {
    const d = document.querySelector('dialog[open]')
    if (d) { if (d.id === 'end') bot.end = document.getElementById('end-text').textContent; bot.said.push('[' + d.querySelector('h2').textContent + '] ' + (document.getElementById('page-sum').textContent || '')); d.querySelector('form button').click() }
    else if (G.speaking) { bot.said.push(document.getElementById('who').textContent + ': ' + document.getElementById('words').textContent); send('keydown', ' '); send('keyup', ' ') }
  }, 230)
  new MutationObserver(() => bot.said.push('~ ' + document.getElementById('toast').textContent)).observe(document.getElementById('toast'), { childList: true })
  const settle = async () => { for (let calm = 0; calm < 5;) { await wait(60); calm = quietNow() ? calm + 1 : 0 } }
  const until = async (what, f, ms = 60000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) throw Error('waited too long: ' + what + ' in ' + G.R.id); await frame() } }
  const press = async (k) => { send('keydown', k); await wait(30); send('keyup', k) }
  function route(x, y, reach) {
    const q = 4, K = (a, b) => a + ',' + b, s = [0, 0], from = new Map([[K(0, 0), null]]), list = [s]
    const X = G.p.x, Y = G.p.y
    let best = s, bd = Infinity
    while (list.length) {
      const c = list.shift(), px = X + c[0] * q, py = Y + c[1] * q, d = Math.hypot(px - x, py - y)
      if (d < bd) { bd = d; best = c }
      if (d <= 3) break
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [c[0] + a, c[1] + b], k = K(...n); if (from.has(k) || px + a * q < 9 || px + a * q > 231 || py + b * q < 28 || py + b * q > 198 || G.blocked(px + a * q, py + b * q)) continue; from.set(k, c); list.push(n) }
    }
    if (bd > reach) return null
    const way = []
    for (let c = best; c; c = from.get(K(...c))) way.unshift([X + c[0] * q, Y + c[1] * q])
    return way
  }
  // Walks along axis-parallel steps. Fights anything that gets close.
  bot.go = async (x, y, { reach = 4, brave = false } = {}) => {
    for (let tries = 0; tries < 12; tries++) {
      if (!brave && G.foes()) await bot.fight()
      const way = route(x, y, reach)
      if (!way) { hold(); await wait(150); continue }
      let off = false
      const id = G.R.id
      for (const [wx, wy] of way) {
        const t = performance.now()
        while (Math.abs(G.p.x - wx) > 1.4 || Math.abs(G.p.y - wy) > 1.4) {
          const dx = wx - G.p.x, dy = wy - G.p.y
          hold(Math.abs(dx) > 1.4 ? KEY[Math.sign(dx) + ',0'] : KEY['0,' + Math.sign(dy)])
          await frame()
          if (G.R.id !== id) { hold(); return }
          if (performance.now() - t > 700 || !quietNow()) { off = true; break }
        }
        if (off) break
      }
      hold()
      if (!quietNow()) await settle()
      if (Math.hypot(G.p.x - x, G.p.y - y) <= reach + 3) return
    }
    throw Error(`could not get to ${Math.round(x)},${Math.round(y)} in ${G.R.id} from ${Math.round(G.p.x)},${Math.round(G.p.y)}`)
  }
  const face = async (dx, dy) => { const k = KEY[Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) + ',0' : '0,' + Math.sign(dy)]; hold(k); await frame(); await frame(); hold() }
  bot.fight = async () => {
    const t = performance.now()
    while (G.foes()) {
      if (performance.now() - t > 60000) throw Error('fight never ended in ' + G.R.id)
      if (G.p.hp <= 0 || !quietNow()) { hold(); await settle() }
      const e = G.R.ents.filter((o) => o.foe).sort((a, b) => Math.hypot(a.x - G.p.x, a.y - G.p.y) - Math.hypot(b.x - G.p.x, b.y - G.p.y))[0]
      if (!e) break
      const dx = e.x - G.p.x, dy = e.y - G.p.y, d = Math.hypot(dx, dy)
      if (d < 30) { await face(dx, dy); await press(' '); await wait(240) } else await frame()
    }
  }
  bot.beside = async (e) => {
    const gap = 17, w = (e.w ?? 14) / 2 + 9, h = (e.h ?? 14) / 2 + 9
    const spots = [[0, Math.max(gap, h)], [0, -Math.max(gap, h)], [Math.max(gap, w), 0], [-Math.max(gap, w), 0]].filter(([a, b]) => !G.blocked(e.x + a, e.y + b) && route(e.x + a, e.y + b, 4))
    if (!spots.length) throw Error(`cannot stand by the thing at ${e.x},${e.y} in ${G.R.id}`)
    const [a, b] = spots.sort((s, t) => route(e.x + s[0], e.y + s[1], 4).length - route(e.x + t[0], e.y + t[1], 4).length)[0]
    await bot.go(e.x + a, e.y + b)
    await face(e.x - G.p.x, e.y - G.p.y)
  }
  // One swing at a time, counted from outside so a miss shows up.
  bot.hit = async (e) => { await bot.beside(e); const was = e.struck ?? 0; await press(' '); await wait(300); return was }
  bot.set = async (pillar, v) => { for (let i = 0; pillar.val !== v; i++) { if (i > 24) throw Error('the stone will not turn to ' + v); await bot.hit(pillar) } }
  bot.dial = async (L, v) => { await bot.set(L.tens, Math.floor(v / 10)); await bot.set(L.ones, v % 10); await bot.hit(L.bell); await wait(200); await settle(); await bot.fight(); await settle() }
  bot.talkTo = async (e) => { await bot.beside(e); const n = bot.said.length; await press(' '); await wait(350); if (bot.said.length === n && !G.speaking) throw Error('nobody answered in ' + G.R.id); await settle() }
  bot.leave = async (d) => {
    const [x, y, k] = { n: [120, 42, 'ArrowUp'], s: [120, 186, 'ArrowDown'], w: [22, 104, 'ArrowLeft'], e: [218, 104, 'ArrowRight'] }[d], id = G.R.id
    if (G.foes()) await bot.fight()
    await bot.go(x, y)
    hold(k)
    await until('the ' + d + ' door', () => G.R.id !== id, 4000)
    hold(); await settle()
  }
  bot.ask = async (n) => { for (let i = 0; i < n; i++) { await press('x'); await wait(300); await settle() } }
  bot.readSigns = async () => { for (const e of G.R.ents.filter((o) => o.talk)) await bot.talkTo(e) }
  bot.settle = settle

  if (TAP) {
    const cv = document.getElementById('screen')
    bot.tap = async (x, y) => {
      await settle()
      const b = cv.getBoundingClientRect()
      cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: b.left + (x / G.VW) * b.width, clientY: b.top + ((y + 16) / (G.H * G.T + 16)) * b.height, isPrimary: true, button: 0, bubbles: true, cancelable: true }))
      await wait(30)
    }
    const walked = async (what) => { await until(what, () => !G.walking, 9000); await wait(20) }
    bot.fight = async () => {
      const t = performance.now()
      while (G.foes()) {
        if (performance.now() - t > 60000) throw Error('fight never ended in ' + G.R.id)
        await settle()
        const e = G.R.ents.filter((o) => o.foe).sort((a, b) => Math.hypot(a.x - G.p.x, a.y - G.p.y) - Math.hypot(b.x - G.p.x, b.y - G.p.y))[0]
        if (!e) break
        await bot.tap(e.x, e.y)
        for (let i = 0; i < 40 && G.R.ents.includes(e) && G.p.hp > 0; i++) await wait(50)
      }
      await settle()
    }
    bot.go = async (x, y, { reach = 4, brave = false } = {}) => {
      for (let i = 0; i < 8; i++) {
        if (!brave && G.foes()) await bot.fight()
        await bot.tap(x, y + 2); await walked('a walk')
        await settle()
        if (Math.hypot(G.p.x - x, G.p.y - y) <= reach + 3) return
      }
      throw Error(`tapping did not get to ${Math.round(x)},${Math.round(y)} in ${G.R.id} from ${Math.round(G.p.x)},${Math.round(G.p.y)}`)
    }
    bot.hit = async (e) => { if (G.foes()) await bot.fight(); await bot.tap(e.x, e.y); await walked('something to hit'); await wait(290) }
    bot.talkTo = async (e) => { if (G.foes()) await bot.fight(); const n = bot.said.length; await bot.tap(e.x, e.y); await walked('somebody to talk to'); await wait(350); if (bot.said.length === n && !G.speaking) throw Error(`nobody answered at ${e.x},${e.y} in ${G.R.id}`); await settle() }
    bot.leave = async (d) => {
      const id = G.R.id, [x, y] = { n: [120, 24], s: [120, 200], w: [8, 104], e: [232, 104] }[d]
      if (G.foes()) await bot.fight()
      await bot.tap(x, y); await until('the ' + d + ' door', () => G.R.id !== id, 9000); await settle()
    }
    bot.bet = async (x, y) => { const here = G.R.def.square(G.R, G.p.x, G.p.y + 2), to = G.R.def.square(G.R, x, y); if (here?.key !== to.key) await bot.go(x, y, { reach: 1 }); await bot.tap(x, y) }
  }

  bot.play = {
    async village() { await settle(); await bot.readSigns(); await bot.leave('n') },
    async levers(bad) {
      await settle(); await bot.readSigns()
      const seq = [2, 1, 2, 0, 2, 1, 2]
      for (const i of seq) await bot.hit(G.R.arms[i])
      await settle()
      if (!G.S.done.levers) throw Error('the levers did not count to eight')
      await bot.ask(1)
      if (bad) await bot.dial(G.R.lock, 2 * G.S.torches)
      await bot.dial(G.R.lock, 2 ** G.S.torches)
      if (!G.S.done.torch) throw Error('the chest stayed shut')
      bot.log.push('levers')
    },
    async games() {
      await bot.leave('w'); await bot.readSigns()
      const cost = { potion: 30, bag: 50, shield: 60 }
      if (!G.R.ten.on) await bot.hit(G.R.ten)
      for (let i = 0; i < 90 && (G.S.bets.won < 25 || G.S.coins < 150); i++) {
        const b = G.R.board, t = +Object.keys(b).find((k) => P.worth(b, +k) > 1)
        const stake = G.S.coins > 90 ? 3 : 1
        if (G.S.coins >= stake) await bot.set(G.R.stake, stake)
        const tx = 20 + ((t - 2) % 6) * 25 + 12, ty = 36 + Math.floor((t - 2) / 6) * 23 + 10
        if (TAP) await bot.bet(tx, ty); else { await bot.go(tx, ty); await press(' ') }
        await wait(250); await until('the bet', () => !G.R.spin); await wait(350); await settle()
      }
      for (let i = 0; i < 6; i++) { const [r, g] = G.R.jar, d = P.differ(r, g) > 0.5; if (TAP) await bot.bet(d ? 92 : 40, 171); else { await bot.go(d ? 92 : 40, 171); await press(' ') } await wait(1000); await settle() }
      bot.log.push(`games: ${G.S.bets.n} bets, won ${G.S.bets.won}, coins ${G.S.coins}`)
      for (const e of G.R.ents.filter((o) => o.talk && o.y > 150)) await bot.talkTo(e)
      bot.log.push(`bought: potion ${G.S.potion}, bag ${G.S.bag}, shield ${!!G.S.shield}`)
      await bot.leave('e')
    },
    async garden(bad) {
      await bot.readSigns()
      const NX = [8, 5, 2], NY = [10, 7, 4], T = 16
      for (const w of [...(bad ? ['LLUU', 'LLUU'] : ['LLUU']), 'LULU', 'LUUL', 'ULLU', 'ULUL', 'UULL']) {
        await bot.go(10 * T + 8, 10 * T + 8)
        let i = 0, j = 0
        await bot.go(NX[0] * T + 8, NY[0] * T + 8, { reach: 3 })
        for (const c of w) {
          c === 'L' ? i++ : j++
          // The last stretch ends by itself: the game puts you back at the start.
          if (i === 2 && j === 2) { if (TAP) await bot.tap(NX[i] * T + 8, NY[j] * T + 8); else hold(c === 'L' ? 'ArrowLeft' : 'ArrowUp'); await until('the end of the walk', () => G.R.route === null, 4000); hold(); break }
          await bot.go(NX[i] * T + 8, NY[j] * T + 8, { reach: 3, brave: true })
        }
        await wait(700); await settle(); await bot.fight()
      }
      if (!G.S.done.six) throw Error('six routes not counted: ' + G.R.found)
      await bot.ask(1); await bot.readSigns()
      const [a, b] = G.S.garden
      if (bad) await bot.dial(G.R.lock, a * b)
      await bot.dial(G.R.lock, P.choose(a + b, b))
      if (!G.S.done.garden) throw Error('garden not done')
      bot.log.push('garden')
    },
    async lamps(bad) {
      await bot.readSigns()
      for (const n of [2, 3]) {
        const seen = {}
        for (let v = 1; v < 1 << n; v++) { for (let i = 0; i < n; i++) if (G.R.on.includes(i) !== !!(v >> i & 1)) await bot.hit(G.R.gear[i]); seen[v] = G.R.f.all(G.R.on) }
        const ans = n === 2 ? seen[1] + seen[2] - seen[3] : seen[1] + seen[2] + seen[4] - seen[3] - seen[5] - seen[6] + seen[7]
        if (bad) await bot.dial(G.R.lock, G.R.f.singles)
        await bot.dial(G.R.lock, ans)
      }
      if (!G.S.done.lamps) throw Error('lamps not done')
      bot.log.push('lamps')
    },
    async roll(bad) {
      await bot.readSigns()
      if (bad) { const c = G.R.cards[0], d = G.R.cards.find((o) => o !== c && o.pair === c.pair); await bot.hit(c); await bot.hit(d); await wait(1500); await settle(); await bot.fight() }
      for (const k of new Set(G.R.cards.map((c) => c.pair))) await bot.hit(G.R.cards.find((c) => c.pair === k))
      await wait(900); await settle()
      if (!G.S.done.pairs) throw Error('pairs not done')
      const [n, k] = G.S.crew
      if (bad) await bot.dial(G.R.lock, 99)
      await bot.dial(G.R.lock, P.choose(n, k))
      if (!G.S.done.roll) throw Error('roll not done')
      bot.log.push('roll')
    },
    async party(bad) {
      await bot.readSigns()
      const k = P.smallest(G.S.days)
      for (const n of [3, k]) { await bot.set(G.R.n, n); await bot.hit(G.R.try); await wait(1300 + n * 160); await settle(); await bot.fight() }
      if (bad) { await bot.set(G.R.n, k + 1); await bot.hit(G.R.ans); await wait(300); await settle(); await bot.fight() }
      await bot.set(G.R.n, k); await bot.hit(G.R.ans); await wait(300); await settle()
      if (!G.S.done.party) throw Error('party not done')
      bot.log.push('party')
    },
    async keep(bad) {
      const C = 22, mid = (a, b) => [60 + (a - 0.5) * C, 60 + (b - 0.5) * C]
      if (bad) { G.S.potion = false; const f = G.S.falls; await until('a fall in the keep', () => G.S.falls > f, 400000); await settle() }
      const t0 = performance.now(), f0 = G.S.falls
      while (!G.S.done.whole) {
        if (performance.now() - t0 > 400000) throw Error(`the keep never ended: rule ${G.R.rule}, hp ${G.R.hp}`)
        if (G.R.id !== 'keep') break
        if (!quietNow() || G.R.over || !G.R.on) { hold(); await wait(50); continue }
        const r = G.R, f = P.RULES[r.rule].f, cells = []
        for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) cells.push([a, b, f(a, b)])
        const count = (v) => cells.filter((c) => c[2] === v).length, top = Math.max(...cells.map((c) => count(c[2])))
        const here = ([a, b]) => { const [x, y] = mid(a, b); return Math.hypot(G.p.x - x, G.p.y - y) }
        const hot = r.state === 'warn'
        const spare = r.stock > 0 && !hot && cells.filter((c) => count(c[2]) === top && !r.bombs.some((b) => b[0] === c[0] && b[1] === c[1])).sort((a, b) => here(a) - here(b))[0]
        const goal = spare || cells.filter((c) => !(hot && c[2] === r.v)).sort((a, b) => count(a[2]) - count(b[2]) || here(a) - here(b))[0]
        const [x, y] = mid(...goal)
        if (TAP) {
          // One tap to set off, and another on your own square to put the bomb down.
          const sq = (a, b) => G.R.def.square(G.R, a, b)?.key, want = sq(x, y)
          if (sq(G.p.x, G.p.y + 2) !== want) { if (bot.aim !== want || !G.walking) { bot.aim = want; await bot.tap(x, y) } else await frame() } else if (spare && r.state !== 'blast') { bot.aim = null; await bot.tap(x, y); await wait(40) } else await frame()
          continue
        }
        if (here(goal) > 3) { const dx = x - G.p.x, dy = y - G.p.y; hold(...[Math.abs(dx) > 2 && KEY[Math.sign(dx) + ',0'], Math.abs(dy) > 2 && KEY['0,' + Math.sign(dy)]].filter(Boolean)); await frame() } else { hold(); if (spare && r.state !== 'blast') { await press(' '); await wait(40) } else await frame() }
      }
      hold()
      bot.log.push(`keep: ${Math.round((performance.now() - t0) / 1000)} s, fell ${G.S.falls - f0}`)
      await until('the ending', () => bot.end, 60000); await settle()
    },
  }
  window.bot = bot
}

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' }
const srv = http.createServer((q, r) => { const f = path.join(__dirname, q.url === '/' ? 'index.html' : path.basename(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'text/plain' }); r.end(e ? '' : d) }) })
async function one(browser, n) {
  const bad = n % 2 === 0, c = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), g = await c.newPage()
  g.setDefaultTimeout(0)
  let where = 'title', pic = 0
  const faults = []
  g.on('pageerror', (e) => faults.push(where + ': ' + e.stack.split('\n').slice(0, 3).join(' | ')))
  const snap = async (name) => { if (out) await g.screenshot({ path: `${out}/${n}-${String(++pic).padStart(2, '0')}-${name}.png` }) }
  const open = async () => { await g.goto(`http://localhost:${srv.address().port}/`); await g.waitForTimeout(900); await g.click('#go'); await g.evaluate(robot, !!process.env.TAP); await g.evaluate(() => bot.settle()) }
  const act = async (room, arg = bad) => { where = room; await g.evaluate(([room, arg]) => bot.play[room](arg), [room, arg]); await snap(room) }
  const leave = (d) => g.evaluate((d) => bot.leave(d), d)
  const t = Date.now(), log = [], said = []
  const keep = async () => { const r = await g.evaluate(() => [bot.log.splice(0), bot.said.splice(0), bot.end]); log.push(...r[0]); said.push(...r[1]); return r[2] }
  try {
    await open()
    await act('village'); await act('levers')
    await act('games')
    await leave('n'); await g.evaluate(async () => { await bot.fight(); await bot.readSigns() }); await snap('hall')
    await leave('w'); await act('garden')
    await leave('n')
    if (bad) { await keep(); await open(); where = 'after reload' }
    await act('lamps'); await leave('s'); await leave('e')
    await leave('e'); await act('roll'); await leave('n'); await act('party'); await leave('s'); await leave('w')
    await leave('n'); await act('keep')
    await g.evaluate(() => bot.readSigns()); await snap('after')
  } catch (e) { faults.push(where + ': ' + e.message.split('\n').slice(0, 3).join(' | ')); await snap('STOPPED') }
  const end = await keep().catch(() => null)
  console.log(`game ${n}${bad ? ' (with mistakes)' : ''}: ${end ? 'finished' : 'NOT FINISHED'} in ${Math.round((Date.now() - t) / 1000)} s\n  ${log.join('\n  ')}\n  ${end}${faults.map((f) => '\n  FAULT ' + f).join('')}`)
  if (out) fs.writeFileSync(`${out}/${n}-said.txt`, said.join('\n'))
  await c.close()
  return end && !faults.length
}
srv.listen(0, async () => {
  const b = await chromium.launch({ channel: 'msedge' })
  const ok = await Promise.all(Array.from({ length: games }, (_, i) => one(b, i + 1)))
  await b.close(); srv.close()
  process.exitCode = ok.every(Boolean) ? 0 : 1
})
