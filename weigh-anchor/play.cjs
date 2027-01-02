// Plays the game in a browser: node play.cjs [folder for pictures]
// Each page takes a few ports. It asks for every hint, gives wrong answers first, then right ones, and checks that the game agrees.
// ONLY=3,7 plays just those ports (17 is The Tail). SIZE=390x844 sets the screen. One more page plays from the title screen.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core'), http = require('http'), fs = require('fs'), path = require('path')
const out = process.argv[2], [W, H] = (process.env.SIZE || '390x844').split('x').map(Number), ROUNDS = +(process.env.ROUNDS || 1)
if (out) fs.mkdirSync(out, { recursive: true })
const server = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }[path.extname(f)] || 'text/plain' }); r.end(b) }) })

function robot() {
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), $ = (s) => document.querySelector(s), bot = { said: [], bad: [] }
  const until = async (what, f) => { const t = Date.now(); while (!f()) { if (Date.now() - t > 9000) throw Error('waited too long for ' + what); await wait(15) } }
  const words = () => $('#words').textContent, st = () => WA.run.stage
  const set = async (k, v) => {
    const h = st().h, r = $(`#port input[data-k="${k}"]`)
    if (r) { r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); if (Math.abs(h.vals[k] - v) > 1e-6) throw Error(`${k} would not go to ${v}, only ${h.vals[k]}`); return }
    const b = $(`#port button[data-k="${k}"][data-v="${v}"]`); if (b) { b.click(); return }
    for (let i = 0; Math.abs(h.vals[k] - v) > 1e-6; i++) { if (i > 300) throw Error(`${k} would not go to ${v}, only ${h.vals[k]}`); $(`#port button[data-k="${k}"][data-s="${h.vals[k] < v ? 1 : -1}"]`).click() }
  }
  const taps = (k, v) => $(`#scene [data-k="j"][data-v="${v}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true }))
  const press = async () => { $('#do').click(); await until('the button', () => !$('#do').disabled) }
  const answer = async (a) => {
    const id = st().def.id
    if (id === 'critical') { for (let j = 0; j < 7; j++) if (a.j.includes(j) !== (st().h.vals.j ?? [0]).includes(j)) taps('j', j); return }
    if (id === 'slow') { for (let j = 0; j < 7; j++) for (let i = 0; (st().h.vals.k ?? Array(7).fill(1))[j] !== a['k' + j]; i++) { if (i > 6) throw Error('job stuck'); taps('j', j) } return }
    if (id === 'order') { for (const v of a.o) await set('o', v); return }
    for (const [k, v] of Object.entries(a)) await set(k, v)
  }
  // Something else that could have been answered
  const wrong = (a, id) => { const w = JSON.parse(JSON.stringify(a)), k = Object.keys(w)[0]; if (id === 'critical') w.j = [0, 6]; else if (id === 'slabs') w.n = 3; else if (id === 'order') w.o = [...a.o].reverse(); else if (id === 'slow') for (const j in w) w[j] = 5; else if (typeof w[k] === 'boolean') w[k] = !w[k]; else if (typeof w[k] === 'string') { const o = [...document.querySelectorAll(`#port button[data-k="${k}"]`)].map((b) => b.dataset.v).find((v) => v !== w[k]); w[k] = o } else { const r = $(`#port input[data-k="${k}"]`); w[k] = r ? (w[k] > (+r.min + +r.max) / 2 ? +r.min : +r.max) : w[k] > 1 ? w[k] - 1 : w[k] + 1 } return w }
  bot.fits = (name) => { const e = document.scrollingElement; if (e.scrollWidth > innerWidth + 1) bot.bad.push(`${name} is ${e.scrollWidth} wide on a screen of ${innerWidth}`); for (const s of document.querySelectorAll('#port svg, #sea svg')) { const box = s.getBoundingClientRect(); for (const t of s.querySelectorAll('text')) { const b = t.getBoundingClientRect(); if (b.width && (b.left < box.left - 2 || b.right > box.right + 2 || b.top < box.top - 2 || b.bottom > box.bottom + 2)) bot.bad.push(`${name}: “${t.textContent}” runs off the picture`) } } const all = document.body.innerText; if (/undefined|NaN|\[object|Infinity/.test(all)) bot.bad.push(`${name}: ${all.match(/.{0,40}(undefined|NaN|\[object|Infinity).{0,20}/)[0]}`) }
  bot.sail = async (i) => { $(`#sea [data-port="${i}"]`).click(); await wait(30); $('#land').click(); await until('the port', () => WA.run?.port === i) }
  bot.before = async () => {
    const s = st(), name = s.def.id; bot.fits(name); bot.said.push(`[${name}] ${$('#tell').textContent}`)
    const seen = new Set(); for (let i = 0; i < s.hints.length; i++) { $('#ask').click(); seen.add(words()); bot.said.push(words()) } if (seen.size !== s.hints.length) bot.bad.push(name + ': hints repeat')
    if (name === 'hunt') return
    await press(); if (s.over) bot.bad.push(name + ': right before anything was touched')
    await answer(wrong(s.d.ans, name)); await press(); bot.said.push('no: ' + words()); if (s.over) bot.bad.push(name + ': a wrong answer was let through')
    for (const b of document.querySelectorAll('#controls [data-do]')) { for (let n = 0; n < 6; n++) b.click(); await wait(10) }
    bot.fits(name + ' after a wrong answer')
  }
  bot.solve = async () => {
    const s = st(), name = s.def.id
    if (name === 'hunt') {
      const cast = press, office = () => $('[data-do=office]').click(), at = async (c, h, r = 1) => { await set(c + 'x', +(h.u[0] * h.c * r).toFixed(1)); await set(c + 'y', +(h.u[1] * h.c * r).toFixed(1)) }, [a, b] = s.d.at, w = WA.wrong()
      office(); await cast(); office(); await at('a', a); await at('b', a); await cast(); office(); bot.said.push('one side: ' + words()); if (WA.wrong() === w || s.over) bot.bad.push('the office took half of the answer')
      await at('b', b)
    } else await answer(s.d.ans)
    for (let i = 0; i < (name === 'hunt' ? 5 : 1) && !s.over; i++) { await press(); if (name === 'hunt') $('[data-do=office]').click() }
    bot.said.push('yes: ' + words()); if (!s.over) throw Error(`${name}: the right answer was refused: “${words()}” for ${JSON.stringify(s.d.ans)}`); bot.fits(name + ' when solved')
  }
  bot.next = async () => { const k = WA.run.k, p = WA.run.port; $('#do').click(); await until('the next one', () => $('#page').open || WA.run?.k !== k || WA.run?.port !== p); if ($('#page').open) { bot.said.push('## ' + $('#page').innerText.replace(/\n+/g, ' / ')); const e = $('#page'); if (e.scrollWidth > e.clientWidth + 1) bot.bad.push('the page is too wide'); return true } return false }
  window.bot = bot
}

;(async () => {
  await new Promise((ok) => server.listen(0, ok)); const url = `http://localhost:${server.address().port}/`, b = await chromium.launch({ channel: 'msedge' }); let failed = 0
  const ONLY = process.env.ONLY?.split(',').map((v) => v - 1), ports = ONLY ?? Array.from({ length: 17 }, (_, i) => i), groups = [[], [], [], []]; ports.forEach((p, i) => groups[i % 4].push(p))
  const open = async (stars) => { const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: W < 700, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.text()) && errors.push(m.text())); if (stars) await p.addInitScript((s) => { if (!localStorage.getItem('weigh-anchor-1')) localStorage.setItem('weigh-anchor-1', s) }, JSON.stringify({ stars, sound: false, music: false })); await p.addInitScript(robot); await p.goto(url); return { p, errors, c } }
  const shoot = (p, name) => out && p.screenshot({ path: path.join(out, name + '.png') })
  const job = async (name, f, stars) => { const t = Date.now(), { p, errors, c } = await open(stars); let why = ''; try { await f(p) } catch (e) { why = e.message.split('\n')[0]; await shoot(p, name + '-STOPPED') } const r = await p.evaluate(() => ({ said: bot.said, bad: bot.bad })); if (out) fs.writeFileSync(path.join(out, name + '-said.txt'), r.said.join('\n')); const bad = [why, ...new Set(r.bad), ...errors].filter(Boolean); if (bad.length) failed++; console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name.padEnd(12)} ${((Date.now() - t) / 1000).toFixed(0).padStart(3)} s  ${bad.join(' | ')}`); await c.close() }
  const play = async (p, i, name) => { await p.evaluate((i) => bot.sail(i), i); for (let k = 0; ; k++) { await p.evaluate(() => bot.before()); await shoot(p, `${name}-${k + 1}a`); await p.evaluate(() => bot.solve()); await shoot(p, `${name}-${k + 1}b`); if (await p.evaluate(() => bot.next())) break } await shoot(p, name + '-page'); await p.click('#page button') }
  const all = Object.fromEntries(Array.from({ length: 16 }, (_, i) => [i, 1]))
  // From the title screen with nothing saved, using the mouse for one drag and the buttons for the rest
  const start = async (p) => { await shoot(p, '0-title'); await p.click('#go'); await p.evaluate(() => bot.fits('the chart')); await shoot(p, '0-chart'); await p.evaluate(() => bot.sail(0)); await p.evaluate(() => bot.solve()); await p.evaluate(() => bot.next()); const s = await p.locator('#scene svg').boundingBox(), u = s.width / 360; await p.mouse.move(s.x + 52 * u, s.y + 120 * u); await p.mouse.down(); await p.mouse.move(s.x + 52 * u, s.y + 60 * u, { steps: 4 }); await p.mouse.up(); const v = await p.evaluate(() => WA.run.stage.h.vals.b0); if (v < 60) throw Error('dragging the bar left it at ' + v); await p.evaluate(() => bot.solve()); await p.evaluate(() => bot.next()); await p.evaluate(() => bot.solve()); await p.evaluate(() => bot.next()); await p.click('#page button'); await p.reload(); await p.click('#go'); if ((await p.evaluate(() => WA.S.stars[0])) !== 3) throw Error('the log book was not kept'); await p.click('#notes'); await shoot(p, '0-book') }
  const jobs = groups.flatMap((g, n) => (g.length ? [(async () => { for (let r = 0; r < ROUNDS; r++) for (const i of g) await job(`${i + 1}${r ? 'r' + r : ''}`, (p) => (async () => { await p.click('#go'); await play(p, i, String(i + 1)); if (i === 16) { await p.waitForSelector('#end[open]'); await p.waitForTimeout(200); await shoot(p, '17-end') } })(), all) })()] : []))
  if (!ONLY) jobs.push(job('start', start)); await Promise.all(jobs)
  await b.close(); server.close(); process.exitCode = failed ? 1 : 0
})()
