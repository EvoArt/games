// Plays the game by tapping the picture: node play.cjs [folder for pictures]
// Runs several pages at once: three play it through a leg each, and each of the others starts in one room with a fresh set of
// numbers, gives every wrong answer first and asks for every hint. The page's clock runs fast. SPEED=1 is real time.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core')
const http = require('http'), fs = require('fs'), path = require('path')
const out = process.argv[2], SPEED = +(process.env.SPEED || 6), ONLY = process.env.ONLY?.split(','), ROUNDS = +(process.env.ROUNDS || 1)
if (out) fs.mkdirSync(out, { recursive: true })

function hurry(k) {
  const st = window.setTimeout, si = window.setInterval, now = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window)
  window.setTimeout = (f, ms = 0, ...a) => st(f, ms / k, ...a); window.setInterval = (f, ms = 0, ...a) => si(f, ms / k, ...a)
  performance.now = () => now() * k
  // Each real frame is handed over as several, so nothing in the game sees a longer one than it would.
  const n = Math.max(1, Math.round(k)); let last = 0
  window.requestAnimationFrame = (f) => raf((t) => { if (f.name !== 'loop') return f(t * k); let again = null; const keep = window.requestAnimationFrame; window.requestAnimationFrame = (g) => { again = g }; for (let i = 1; i <= n; i++) f((t - (t - (last || t)) * (1 - i / n)) * k); last = t; window.requestAnimationFrame = keep; if (again) keep(again) })
}

function robot() {
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), cv = document.getElementById('screen')
  const bot = { said: [], log: [], end: null }, quiet = () => !G.speaking && !G.busy && !document.querySelector('dialog[open]')
  const send = (key) => { for (const t of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(t, { key, bubbles: true, cancelable: true })) }
  setInterval(() => {
    const d = document.querySelector('dialog[open]')
    if (d) { if (d.id === 'end') bot.end = document.getElementById('end-text').textContent; bot.said.push('[' + d.querySelector('h2').textContent + '] ' + document.getElementById('page-sum').textContent); d.querySelector('form button').click() } else if (G.speaking) { bot.said.push(document.getElementById('who').textContent + ': ' + document.getElementById('words').textContent); send(' ') }
  }, 230)
  new MutationObserver(() => bot.said.push('~ ' + document.getElementById('toast').textContent)).observe(document.getElementById('toast'), { childList: true })
  const settle = (bot.settle = async () => { for (let calm = 0; calm < 5;) { await wait(60); calm = quiet() ? calm + 1 : 0 } })
  const until = async (what, f, ms = 30000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) throw Error('waited too long: ' + what + ' in ' + G.R.id); await wait(30) } }
  const press = (x, y) => { const b = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: b.left + (x / G.VW) * b.width, clientY: b.top + ((y + 16) / (G.H * G.T + 16)) * b.height, isPrimary: true, button: 0, bubbles: true, cancelable: true })) }
  const tap = async (x, y) => { await settle(); press(x, y); await wait(40) }
  const walked = () => until('a walk', () => !G.walking, 12000)
  const fight = async () => { const t = performance.now(); while (G.foes()) { if (performance.now() - t > 90000) throw Error('fight never ended'); await settle(); const e = G.R.ents.filter((o) => o.foe).sort((a, b) => Math.hypot(a.x - G.p.x, a.y - G.p.y) - Math.hypot(b.x - G.p.x, b.y - G.p.y))[0]; if (!e) break; press(e.x, e.y); for (let i = 0; i < 30 && G.R.ents.includes(e) && G.p.hp > 0; i++) await wait(50) } await settle() }
  const hit = async (e) => {
    for (let go = 0; go < 4; go++) {
      await fight(); let n = 0
      const was = e.hit; e.hit = function (...a) { n++; return was.apply(this, a) }
      await tap(e.x, e.y); await walked(); await wait(330)
      const mine = Object.prototype.hasOwnProperty.call(e, 'hit') && e.hit !== was; if (mine && n === 0) e.hit = was; else if (n && e.hit.toString().includes('n++')) e.hit = was
      if (n) { await wait(40); await settle(); return }
    }
    throw Error(`could not hit the thing at ${e.x},${e.y} from ${Math.round(G.p.x)},${Math.round(G.p.y)} in ${G.R.id}`)
  }
  const talkTo = async (e) => { await fight(); const n = bot.said.length, id = G.R.id; await tap(e.x, e.y); await walked(); await wait(500); if (bot.said.length === n && !G.speaking && G.R.id === id) throw Error(`nobody answered at ${e.x},${e.y} in ${G.R.id}`); await settle() }
  const signs = (bot.signs = async () => { for (const e of G.R.ents.filter((o) => o.talk && !(G.R.id === 'village' && o.x === 120 && o.y === 88))) await talkTo(e) })
  const set = async (e, v) => { for (let i = 0; e.val !== v; i++) { if (i > 20) throw Error('the stone will not turn to ' + v); await hit(e) } }
  const dial = async (L, v) => { await set(L.tens, Math.floor(v / 10)); await set(L.ones, v % 10); await hit(L.bell); await settle(); await fight() }
  const bells = () => G.R.ents.filter((e) => 'sway' in e)
  const bell = async (i = 0) => { const n = bells(); if (!n[i]) throw Error('no bell'); await hit(n[i]); await wait(60); await settle(); await fight() }
  const hints = async () => { const seen = new Set(); for (let i = 0; i < 5; i++) { const l = G.R.def.hints?.(G.R) ?? []; if (!l.length || seen.has(l.key + G.R.hint)) break; seen.add(l.key + G.R.hint); send('x'); await wait(300); await settle() } }
  const wrongly = async (f) => { const w = G.S.wrong; await f(); if (G.S.wrong === w) throw Error('a wrong answer was let through in ' + G.R.id); await fight() }
  bot.leave = async (d) => { await fight(); const id = G.R.id, [x, y] = { n: [120, 24], s: [120, 200], w: [8, 104], e: [232, 104] }[d]; await tap(x, y); await until('the ' + d + ' door', () => G.R.id !== id, 12000); await settle() }
  const need = async (k) => { await until(k + ' to be done', () => G.S.done[k], 60000); await settle(); bot.log.push(k) }

  bot.play = {
    async village() { await signs(); await tap(120, 88); await until('the well', () => G.R.id === 'pump', 12000); await settle() },
    async pump(bad) {
      await signs(); const t = G.S.pump.table, c = G.R.cells
      const sets = async (m) => { for (const i of [0, 1, 2]) for (const j of [0, 1, 2]) await set(c[i][j], m[i][j]) }
      if (bad) { await hints(); await wrongly(() => bell()); await sets([[3, 0, 1], [1, 1, 2], [0, 0, 4]]); await wrongly(() => bell()); await sets([[1, 3, 0], t[1], t[2]]); await wrongly(() => bell()) }
      await sets(t); await bell(); await need('pump')
    },
    async hall() { await fight(); await signs() }, async deep() { await settle(); await fight(); await signs() },
    async mix(bad) { await signs(); for (let n = 1; n < 4; n++) { if (bad) { await hints(); await wrongly(() => dial(G.R.lock, G.R.m.flow[n][1] === G.R.m.flow[n][0] ? 99 : G.R.m.flow[n][0])) } await dial(G.R.lock, G.R.m.flow[n][1]) } await need('mix') },
    async sieve(bad) {
      await signs(); const q = G.S.sieve
      if (bad) { await hints(); await wrongly(() => bell()) }
      for (const t of [0, 1, 2]) for (const s of [0, 1]) await set(G.R.plates[t][s], P.plate(q, s, q.seen[t]))
      if (bad) { const t = q.seen.indexOf('+'); await hit(G.R.plates[t][0]); await wrongly(() => bell()); await set(G.R.plates[t][0], P.plate(q, 0, '+')) }
      await bell(); await need('sieve')
    },
    async thin(bad) {
      await signs(); const n = P.sum(G.S.thin), pour = bells().find((b) => b.y === 160 && b.x === 40), go = async () => { await hit(pour); await wait(2200); await settle() }
      if (bad) { await hints(); await go(); if (G.R.out.lost < 0) throw Error('it should run dry'); await hints(); await wrongly(() => dial(G.R.lock, 3)) }
      for (const e of G.R.pumps) if (!e.on) await hit(e)
      await go(); if (G.R.out.lost >= 0) throw Error('ran dry with every pump on')
      if (bad) { await hints(); await wrongly(() => dial(G.R.lock, 0)) }
      await dial(G.R.lock, n); await need('thin')
    },
    async best(bad) {
      await signs(); const { b } = G.R, at = (t, s) => G.R.ents.find((e) => e.t === t && e.s === s && e.w === 18), flag = (s) => G.R.ents.find((e) => e.x === 214 && e.y === [56, 96, 136][s])
      if (bad) { await hit(at(0, 1)); await hints(); await wrongly(async () => { await hit(flag(0)); await settle() }) }
      for (const t of [1, 2, 3]) for (const s of [0, 1, 2]) for (let i = 0; G.R.way[t][s] !== b.from[t][s]; i++) { if (i > 5) throw Error('the arrow will not turn'); await hit(at(t, s)) }
      if (bad) { await hints(); await wrongly(async () => { await hit(flag((b.end + 1) % 3)); await settle() }) }
      await hit(flag(b.end)); await need('best')
    },
    async smooth(bad) {
      await signs(); const l = G.R.l
      if (bad) { await hints(); for (const t of [0, 1, 2, 3]) await set(G.R.stones[t], P.best(l.F[t]) + 1); await wrongly(() => bell()); await hints() }
      for (const t of [0, 1, 2, 3]) await set(G.R.stones[t], l.pick[t] + 1)
      await bell(); await until('the question', () => G.R.ask === 1); await settle()
      if (bad) { await hints(); await wrongly(() => bell(1)) }
      await bell(0); await until('the other question', () => G.R.ask === 2); await settle()
      if (bad) { await hints(); await wrongly(() => bell(0)) }
      await bell(1); await need('smooth')
    },
    async duck(bad) {
      await signs(); const d = G.S.duck
      for (let k = 0; k < 3; k++) {
        const go = async (o) => { await set(G.R.stones[0], o[0]); await set(G.R.stones[1], o[1]); await bell() }
        if (bad) { await hints(); await wrongly(() => go(k === 2 ? [1, 1] : k ? P.lowest(d.f[1]) : [d.odds[0][1], d.odds[0][0]])) }
        await go(d.odds[k]); await until('the ducks', () => G.R.k === k + 1); await wait(1200); await settle()
      }
      await need('duck')
    },
    async sett(bad) {
      await signs(); const q = G.S.sett, r = G.R
      if (bad) { await hints(); for (const t of [0, 1, 2]) await set(r.stones[t], q.others[t] + q.x[q.me][t]); await wrongly(() => bell()) }
      for (const t of [0, 1, 2]) await set(r.stones[t], q.others[t])
      await bell(); await until('the second half', () => r.two && !r.busy); await settle()
      if (bad) { await hints(); await wrongly(() => bell()); await hit(r.cells[q.me]) }
      for (const i of [0, 1, 2, 3]) if (q.touched[i]) await hit(r.cells[i])
      await bell(); await need('sett')
    },
    async mill(bad) {
      await signs(); const q = G.S.mill, r = G.R
      if (bad) { await hints(); await set(r.stones[0], q.fell); await set(r.stones[1], q.x.flat().filter((s) => !s).length); await wrongly(() => bell()) }
      await set(r.stones[0], q.fell); await set(r.stones[1], q.stayed); await bell()
      await until('the sampler', () => r.c); await settle()
      if (bad) { await hints(); await bell(1) }
      for (let i = 0; i < 4; i++) { await bell(0); await bell(1) }
      await need('mill')
    },
    async tree(bad) {
      await signs(); const q = G.S.tree, r = G.R, joints = q.at.map(([x, y]) => r.ents.find((e) => e.x === x && e.y === y && e.hit))
      if (bad) { await hints(); await hit(joints[0]); await wrongly(() => bell()) }
      for (const i of [0, 1, 2, 3]) await set(r.stones[i], q.weight[i])
      await bell()
      if (bad) { await hints(); await wrongly(async () => { await hit(joints[0]); await settle() }); await wrongly(async () => { await hit(joints[2]); await settle() }) }
      await hit(r.op); if (bad) await hints()
      for (const j of joints) { await hit(j); await settle() }
      await need('tree')
    },
    async wait(bad) {
      await signs(); const [k, q] = G.S.wait, r = G.R, go = async (a, b) => { await set(r.stones[0], a); await set(r.stones[1], b); await bell(); await wait(1500); await settle() }
      if (bad) { await hints(); await go(1, 1); await go(5, 4) }
      await go(k, q); await need('wait')
    },
    // Uses only what is on the screen: the bars, the bubbles and the rules written under the pools.
    async under(bad) {
      const t0 = performance.now()
      if (bad) { const f = G.S.falls; await until('a fall', () => G.S.falls > f || (G.R.state === 'think' && !G.busy && !G.speaking && (G.R.b.fill(1 / 6), press(24 + (G.R.x + 0.5) * 32, 138), false)), 600000); await settle() }
      let asked = -1, turn = 0, plan = null
      while (!G.S.done.whole) {
        if (performance.now() - t0 > 1500000) throw Error(`never ended: rule ${G.R.rule}, hp ${G.R.hp}`)
        const r = G.R
        if (r.id !== 'under') break
        if (!quiet() || !r.on || r.over || r.state !== 'think') { await wait(40); continue }
        if (asked !== r.rule) { asked = r.rule; await hints(); continue }
        if (turn !== r.turns) { turn = r.turns; let b = [...r.show]; if (r.rule === 2) b = P.predict(b, P.DRIFT[2]); if (r.rule) b = P.weigh(b, r.seen); const o = [0, 1, 2, 3, 4, 5].sort((i, j) => b[j] - b[i]); plan = { put: o.slice(0, 2), stand: o[5] } }
        const here = r.def.square(r, G.p.x, G.p.y)?.key, next = plan.put.filter((i) => !r.lamps.includes(i)).sort((i, j) => Math.abs(i - here) - Math.abs(j - here))[0] ?? plan.stand
        if (here !== next) { if (!G.walking) press(24 + (next + 0.5) * 32, 138); await wait(40) } else if (r.lamps.length < 2 && !r.lamps.includes(here)) { G.halt(); press(24 + (next + 0.5) * 32, 138); await wait(60) } else await wait(40)
      }
      bot.log.push(`under: ${turn} turns in the last phase, ${G.S.falls} falls`)
      await until('the ending', () => bot.end, 90000); await settle()
    },
  }
  window.bot = bot
}

const ORDER = ['mix', 'sieve', 'thin', 'best', 'smooth', 'duck', 'sett', 'mill', 'tree', 'wait']
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/json' }
const srv = http.createServer((q, r) => { const f = path.join(__dirname, q.url === '/' ? 'index.html' : path.basename(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'text/plain' }); r.end(e ? '' : d) }) })
async function open(browser, name, room, have, view) {
  const c = await browser.newContext({ viewport: view ?? { width: 360, height: 740 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' }), g = await c.newPage(), faults = [], said = []
  g.setDefaultTimeout(20000)
  g.on('pageerror', (e) => faults.push(e.stack.split('\n').slice(0, 3).join(' | ')))
  await g.addInitScript(hurry, SPEED)
  const url = `http://localhost:${srv.address().port}/`
  await g.goto(url)
  if (room) {
    await g.evaluate(([room, ORDER, have]) => { G.reset(null); const s = G.S, before = ORDER.slice(0, have != null ? have : room === 'under' ? 10 : Math.max(0, ORDER.indexOf(room))); Object.assign(s, { room, seals: before }); for (const k of ['count', 'met', 'felt', ...(room === 'pump' ? [] : ['pump']), ...before]) s.done[k] = true; if (room === 'pump') s.done.met = false; G.save() }, [room, ORDER, have])
    await g.reload()
  }
  await g.waitForFunction(() => typeof G !== 'undefined' && !!G.R)
  const snap = async (what) => { if (out) await g.screenshot({ path: `${out}/${name}-${what}.png` }) }
  if (!room) await snap('0title')
  await g.click('#go'); await g.evaluate(robot); await g.evaluate(() => bot.settle())
  return { c, g, faults, said, snap, play: (k, bad) => g.evaluate(([k, bad]) => bot.play[k](bad), [k, bad]), leave: (d) => g.evaluate((d) => bot.leave(d), d) }
}
async function job(browser, name, room, f, have) {
  const t = Date.now(); let o, ok = false
  const late = new Promise((_, no) => setTimeout(() => no(Error('out of time')), ((name.startsWith('whole') ? 420 : 110) * 6000) / SPEED).unref())
  try { o = await open(browser, name, room, have); await Promise.race([f(o), late]); ok = !o.faults.length } catch (e) { (o?.faults ?? (o = { faults: [] }).faults).push(e.message.split('\n').slice(0, 3).join(' | ')); await o.snap?.('STOPPED').catch(() => {}) }
  const r = await o.g?.evaluate(() => ({ log: bot.log, said: bot.said, end: bot.end, wrong: G.S.wrong })).catch(() => null)
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(9)} ${Math.round((Date.now() - t) / 1000)} s  ${r ? `${r.log.join(', ')}; ${r.wrong} wrong` : ''}${r?.end ? '\n     ' + r.end : ''}${o.faults.map((x) => '\n     FAULT ' + x).join('')}`)
  if (out && r) fs.writeFileSync(`${out}/${name}-said.txt`, r.said.join('\n'))
  await o.c?.close()
  return ok
}
// The whole game in three legs, so they can run side by side. Each starts where the one before stops.
async function leg1(o) {
  await o.play('village'); await o.snap('1pump'); await o.play('pump'); await o.leave('s')
  await o.play('hall'); await o.leave('w'); await o.play('mix'); await o.leave('s'); await o.play('sieve')
  // Shut the page halfway and carry on.
  await o.g.reload(); await o.g.waitForFunction(() => typeof G !== 'undefined' && !!G.R); await o.g.click('#go'); await o.g.evaluate(robot); await o.g.evaluate(() => bot.settle())
  await o.leave('s'); await o.play('thin'); await o.leave('n'); await o.leave('n'); await o.leave('e')
}
async function leg2(o) {
  await o.leave('e'); await o.play('best'); await o.leave('s'); await o.play('smooth'); await o.leave('s'); await o.play('duck'); await o.leave('n'); await o.leave('n'); await o.leave('w')
  await o.leave('s')
}
async function leg3(o) {
  await o.play('deep'); await o.leave('w'); await o.play('sett'); await o.leave('s'); await o.play('mill'); await o.leave('n'); await o.leave('e')
  await o.leave('e'); await o.play('tree'); await o.leave('s'); await o.play('wait'); await o.leave('n'); await o.leave('w')
  await o.leave('s'); await o.play('under'); await o.g.evaluate(() => bot.signs()); await o.snap('9after')
}
const LEGS = [['leg1', null, leg1], ['leg2', 'hall', leg2, 3], ['leg3', 'deep', leg3, 6], ['whole', null, async (o) => { await leg1(o); await leg2(o); await leg3(o) }]]
srv.listen(0, async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] })
  const jobs = []
  for (let k = 0; k < ROUNDS; k++) { for (const [n, room, f, have] of LEGS) if (n !== 'whole' || ONLY?.includes(n)) jobs.push([n + (k || ''), room, f, have]); for (const room of ['pump', ...ORDER, 'under']) jobs.push([room + (k || ''), room, async (o) => { await o.snap('a'); await o.play(room, true); await o.snap('b') }]) }
  const list = jobs.filter(([n]) => !ONLY || ONLY.includes(n)), res = []
  // A few at a time, so that none of them is starved of frames.
  await Promise.all(Array.from({ length: +(process.env.PAGES || 5) }, async () => { for (let j; (j = list.shift());) res.push(await job(b, ...j)) }))
  await b.close(); srv.close()
  process.exitCode = res.every(Boolean) ? 0 : 1
})
