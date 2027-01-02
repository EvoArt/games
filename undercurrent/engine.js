// A small top-down engine: rooms of 15 by 13 tiles, a player with a mallet, and things in the room to hit or talk to.
// Grown from The Miscount's engine.
const G = (() => {
  const T = 16, W = 15, H = 13, HUD = 16, VW = W * T, VH = H * T + HUD
  const $ = (id) => document.getElementById(id)
  const cv = $('screen'), g = cv.getContext('2d')
  const rnd = (a, b) => a + Math.random() * (b - a)
  const near = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y) < d

  // ---------- Pictures. Each sheet is 12 tiles wide, in three tints. ----------
  const sheets = {}
  const load = (name) => new Promise((ok, no) => {
    const im = new Image()
    im.onload = () => {
      const tint = (col) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const k = c.getContext('2d'); k.drawImage(im, 0, 0); k.globalCompositeOperation = 'source-atop'; k.fillStyle = col; k.fillRect(0, 0, c.width, c.height); return c }
      sheets[name] = { plain: im, ghost: tint('rgba(140,225,255,.62)'), flash: tint('rgba(255,255,255,.9)'), dark: tint('rgba(20,14,40,.6)'), wet: tint('rgba(18,78,98,.42)') }
      ok()
    }
    im.onerror = () => no(Error('No picture ' + name))
    im.src = name + '.png'
  })
  function spr(sheet, i, x, y, { flip, tint = 'plain', alpha = 1, size = 16 } = {}) {
    x = Math.round(x); y = Math.round(y)
    g.globalAlpha = alpha
    if (flip) { g.save(); g.translate(x + size, y); g.scale(-1, 1); x = y = 0 }
    g.drawImage(sheets[sheet][tint], (i % 12) * 16, Math.floor(i / 12) * 16, 16, 16, x, y, size, size)
    if (flip) g.restore()
    g.globalAlpha = 1
  }
  // Any part of a sheet, at its own size.
  const pic = (name, sx, sy, w, h, x, y, { tint = 'plain', alpha = 1 } = {}) => { g.globalAlpha = alpha; g.drawImage(sheets[name][tint], sx, sy, w, h, Math.round(x), Math.round(y), w, h); g.globalAlpha = 1 }
  const td = (i, x, y, o) => spr('dungeon', i, x, y, o), tt = (i, x, y, o) => spr('town', i, x, y, o)
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h) }
  function box(x, y, w, h, fill, edge = '#3f2832') { rect(x, y, w, h, edge); rect(x + 1, y + 1, w - 2, h - 2, fill) }
  function txt(s, x, y, size = 9, col = '#fff', align = 'center', edge) {
    g.font = `${size * 1.3}px "Jersey 10",monospace`; g.textAlign = align; g.textBaseline = 'middle'
    if (edge) { g.lineWidth = 2.5; g.lineJoin = 'round'; g.strokeStyle = edge; g.strokeText(s, x, y + 0.5) }
    g.fillStyle = col; g.fillText(s, x, y + 0.5)
  }
  const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']
  function heart(x, y, on = true) { HEART.forEach((row, j) => [...row].forEach((c, i) => c === '#' && rect(x + i, y + j, 1, 1, on ? (j < 2 && i > 0 && i < 3 ? '#ffb3b3' : '#e8434f') : '#5a4a5e'))) }

  // ---------- Sound: short square-wave blips ----------
  let ac = null, quiet = false
  function beep(notes, len = 0.07, type = 'square', vol = 0.05) {
    if (quiet || !ac) return
    notes.forEach((f, i) => {
      if (!f) return
      const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + i * len
      o.type = type; o.frequency.value = f; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0008, t + len * 1.6)
      o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len * 1.7)
    })
  }
  const sfx = {
    swing: () => beep([420, 260], 0.035), hit: () => beep([190, 120], 0.05), hurt: () => beep([170, 110, 80], 0.08, 'sawtooth'), tick: () => beep([520], 0.04), page: () => beep([660, 880], 0.05),
    good: () => beep([523, 659, 784, 1047], 0.09), bad: () => beep([220, 208, 196, 185], 0.1), bell: () => beep([988, 0, 740], 0.12, 'triangle', 0.12), heart: () => beep([784, 1047], 0.06), boom: () => beep([90, 60, 45], 0.09, 'sawtooth', 0.09),
    door: () => beep([196, 262, 330], 0.08), seal: () => beep([523, 523, 523, 698, 880, 784, 880, 1047], 0.1),
  }
  const wake = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume() } catch { /* silent then */ } }

  // ---------- What is kept between rooms and visits ----------
  const KEY = 'undercurrent-1'
  const fresh = () => ({ room: 'village', done: {}, seals: [], max: 5, falls: 0, wrong: 0, time: 0, rule: 0, pump: P.pump(), mix: P.pick(P.MIXES), sieve: P.sieve(), burrows: P.burrows(), thin: P.thin(), night: P.pick(P.NIGHTS), duck: P.duck(), sett: P.sett(), mill: P.mill(), tree: P.tree(), wait: P.pick(P.WAITS) })
  let S = fresh()
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* plays on without */ } }
  function restore() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.room in ROOMS) return { ...fresh(), ...s } } catch { /* none */ } return null }

  // ---------- Talking. The room stands still while somebody speaks. ----------
  let speech = null
  function say(who, text) {
    return new Promise((done) => {
      speech = { done, at: performance.now() }
      $('who').textContent = who ?? ''
      $('who').hidden = !who
      $('words').textContent = text
      $('talk').hidden = false
      sfx.tick()
    })
  }
  function hush() {
    if (!speech || performance.now() - speech.at < 180) return
    const { done } = speech
    speech = null
    $('talk').hidden = true
    done()
  }
  async function talk(lines) { for (const [who, text] of lines) await say(who, text) }
  let toastTimer = 0
  function toast(text) { $('toast').textContent = text; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => ($('toast').hidden = true), 2600) }

  // ---------- The player ----------
  const p = { x: 0, y: 0, dir: [0, 1], face: 1, hp: 5, inv: 0, swing: 0, walk: 0, push: [0, 0], still: 0, trail: [] }
  let R = null, busy = false, fade = 0
  const keys = { left: false, right: false, up: false, down: false }
  const at = (tx, ty) => ({ x: tx * T + 8, y: ty * T + 8 })

  const tileSolid = (tx, ty) => R.solid[ty * W + tx] ?? true
  function blocked(x, y) {
    for (const [dx, dy] of [[-5, -3], [5, -3], [-5, 5], [5, 5]]) {
      const tx = Math.floor((x + dx) / T), ty = Math.floor((y + dy) / T)
      if (tx < 0 || tx >= W || ty < 0 || ty >= H) continue
      if (tileSolid(tx, ty)) return true
    }
    if (R.def.wall?.(R, x, y)) return true
    return R.ents.some((e) => e.solid && Math.abs(e.x - x) < (e.w ?? 14) / 2 + 5 && y + 5 > e.y - 5 && y - 3 < e.y + (e.h ?? 14) / 2)
  }
  // Something new has been put where you stand, so move to the nearest clear spot.
  function stepAside() {
    for (let d = 2; d < 60; d += 2) for (let a = 0; a < 6.28; a += 0.39) {
      const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d
      if (x > 21 && x < VW - 21 && y > 35 && y < H * T - 21 && !blocked(x, y)) { p.x = x; p.y = y; trek = null; return }
    }
  }
  function hurt(from, n = 1) {
    if (p.inv > 0 || speech || busy) return
    p.hp -= n; p.inv = 1.1; sfx.hurt()
    const a = from ? Math.atan2(p.y - from.y, p.x - from.x) : 0
    p.push = from ? [Math.cos(a) * 170, Math.sin(a) * 170] : [0, 0]
    if (p.hp <= 0) fall()
  }
  async function fall() {
    busy = true; S.falls++
    p.hp = 0
    await wait(700)
    await say(null, 'The water takes you off your feet. It puts you down by the door.')
    p.hp = S.max
    await enter(R.id, R.from)
  }
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))

  // ---------- Things you can put in a room ----------
  const add = (e) => { R.ents.push(e); return e }
  const drop = (e) => { R.ents = R.ents.filter((o) => o !== e) }
  function puff(x, y, col = '#fff', n = 9) { for (let i = 0; i < n; i++) R.bits.push({ x, y, vx: rnd(-55, 55), vy: rnd(-70, 25), t: rnd(0.25, 0.55), col }) }

  const npc = (tx, ty, i, lines, { tint = 'plain', sheet = 'dungeon', flip } = {}) => add({ ...at(tx, ty), solid: true, talk: () => (typeof lines === 'function' ? lines() : talk(lines)), draw(e) { rect(e.x - 5, e.y + 6, 10, 2, 'rgba(0,0,0,.25)'); spr(sheet, i, e.x - 8, e.y - 9 + (Math.sin(R.t * 3 + tx) > 0.6 ? -1 : 0), { tint, flip, alpha: tint === 'ghost' ? 0.85 : 1 }) } })
  const sign = (tx, ty, lines) => add({ ...at(tx, ty), solid: true, talk: () => (typeof lines === 'function' ? lines() : talk(lines)), draw: (e) => tt(83, e.x - 8, e.y - 9) })
  // A stone with a digit on it. Every knock adds one.
  const pillar = (tx, ty, val = 0, max = 9, min = 0) => add({ ...at(tx, ty), solid: true, val, kick: 0, hit(e) { e.val = e.val >= max ? min : e.val + 1; e.kick = 0.15; sfx.tick() }, update(e, dt) { e.kick = Math.max(0, e.kick - dt) }, draw(e) { const y = e.y - 12 - (e.kick ? 2 : 0); box(e.x - 8, y, 16, 20, '#8b9bb4', '#262b44'); rect(e.x - 7, y + 1, 14, 3, '#c0cbdc'); rect(e.x - 7, y + 15, 14, 4, '#5a6988'); txt(e.val, e.x, y + 9.5, 13, '#fff', 'center', '#262b44') } })
  const bell = (tx, ty, ring, { col = '#fee761', dark = '#d9902f', label } = {}) => add({ ...at(tx, ty), solid: true, sway: 0, hit(e) { if (e.off) return; e.sway = 0.6; sfx.bell(); ring(e) }, update(e, dt) { e.sway = Math.max(0, e.sway - dt) }, draw(e) { const s = Math.round(Math.sin(e.sway * 30) * 2 * (e.sway > 0)); rect(e.x - 8, e.y - 11, 2, 18, '#733e39'); rect(e.x + 6, e.y - 11, 2, 18, '#733e39'); rect(e.x - 9, e.y - 13, 18, 3, '#b86f50'); rect(e.x - 3 + s, e.y - 10, 6, 3, dark); rect(e.x - 4 + s, e.y - 8, 8, 6, col); rect(e.x - 6 + s, e.y - 3, 12, 3, col); rect(e.x - 6 + s, e.y, 12, 1, dark); rect(e.x - 1 + s * 2, e.y + 1, 2, 2, dark); if (label) txt(label, e.x, e.y + 13, 8, '#fff', 'center', '#262b44') } })
  // Two digits and a bell. `check` gets the number and says whether it is right.
  function lock(tx, ty, check) {
    const tens = pillar(tx, ty), ones = pillar(tx + 1, ty)
    for (const e of [tens, ones]) puff(e.x, e.y, '#c0cbdc')
    return { tens, ones, bell: bell(tx + 2, ty, () => check(tens.val * 10 + ones.val)) }
  }
  const chest = (tx, ty, isOpen) => add({ ...at(tx, ty), solid: true, open: isOpen, draw: (e) => td(e.open ? 91 : 89, e.x - 8, e.y - 9) })
  const hearts = (x, y) => add({ x, y, t: 9, update(e, dt) { e.t -= dt; if (near(e, p, 12)) { p.hp = Math.min(S.max, p.hp + 1); sfx.heart(); drop(e) } else if (e.t < 0) drop(e) }, draw: (e) => { if (e.t > 2 || Math.sin(e.t * 20) > 0) heart(e.x - 3, e.y - 3 + Math.sin(R.t * 5)) } })

  const KINDS = {
    slime: { i: 108, hp: 1, speed: 26, move(e, dt, a) { e.hop = (e.hop ?? rnd(0, 1)) + dt; const go = e.hop % 1 < 0.5 ? 1.7 : 0; return [Math.cos(a) * go, Math.sin(a) * go] } },
    bat: { i: 120, hp: 1, speed: 40, fly: true, move(e, dt, a) { e.w8 = (e.w8 ?? rnd(0, 6)) + dt * 4; return [Math.cos(a) * 0.7 + Math.cos(e.w8) * 0.9, Math.sin(a) * 0.7 + Math.sin(e.w8 * 1.3) * 0.9] } },
    drip: { i: 108, hp: 1, speed: 27, fly: true, tint: 'ghost', move: (e, dt, a) => [Math.cos(a), Math.sin(a)] },
    ghost: { i: 121, hp: 1, speed: 27, fly: true, tint: 'ghost', move: (e, dt, a) => [Math.cos(a), Math.sin(a)] },
    spider: { i: 122, hp: 2, speed: 70, move(e, dt, a) { e.c = (e.c ?? 0) - dt; if (e.c <= 0) { e.c = rnd(0.7, 1.3); e.go = Math.random() < 0.75 ? a : rnd(0, 6.28) } return e.c > 0.5 ? [Math.cos(e.go), Math.sin(e.go)] : [0, 0] } },
  }
  function enemy(kind, x, y, { i, tint } = {}) {
    const k = KINDS[kind]
    puff(x, y, '#c0cbdc', 6)
    return add({
      x, y, foe: true, hp: k.hp, flash: 0, slow: 0.6,
      hit(e, dir) { e.hp--; e.flash = 0.18; e.kb = [dir[0] * 150, dir[1] * 150]; sfx.hit(); if (e.hp <= 0) { puff(e.x, e.y, '#fff', 12); drop(e); p.hp < S.max && Math.random() < 0.45 ? hearts(e.x, e.y) : 0 } },
      update(e, dt) {
        e.flash = Math.max(0, e.flash - dt)
        if (e.slow > 0) { e.slow -= dt; return }
        let [vx, vy] = k.move(e, dt, Math.atan2(p.y - e.y, p.x - e.x)).map((v) => v * k.speed)
        if (e.kb) { vx += e.kb[0]; vy += e.kb[1]; e.kb = e.kb.map((v) => v * 0.8); if (Math.abs(e.kb[0]) + Math.abs(e.kb[1]) < 8) e.kb = null }
        const free = (x, y) => (k.fly ? x > 14 && x < VW - 14 && y > 34 && y < H * T - 18 : !blocked(x, y))
        if (free(e.x + vx * dt, e.y)) e.x += vx * dt
        if (free(e.x, e.y + vy * dt)) e.y += vy * dt
        e.flip = p.x < e.x
        if (near(e, p, 12)) hurt(e)
      },
      draw: (e) => { rect(e.x - 5, e.y + 6, 10, 2, 'rgba(0,0,0,.25)'); td(i ?? k.i, e.x - 8, e.y - 9 + (k.fly ? Math.round(Math.sin(R.t * 6 + x)) - 2 : 0), { flip: e.flip, tint: e.flash ? 'flash' : tint ?? k.tint ?? 'plain', alpha: e.slow > 0 ? 0.5 : 0.95 }) },
    })
  }
  const foes = () => R.ents.filter((e) => e.foe).length

  // ---------- Rooms ----------
  const DOORS = { n: [7, 1], s: [7, 12], w: [0, 6], e: [14, 6] }, BACK = { n: 's', s: 'n', e: 'w', w: 'e' }
  const START = { n: [7, 2.1], s: [7, 11.2], w: [1, 6], e: [13, 6] }
  const isOpen = (d) => { const x = R.def.exits[d]; return x && (!x.open || x.open()) }
  function build() {
    const { def } = R, town = def.theme === 'town'
    R.solid = []; R.tiles = []
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = def.map?.[y]?.[x] ?? ' '
      let tiles = [], solid = false
      if (town) [tiles, solid] = def.legend[c]
      else {
        const L = x === 0, Q = x === W - 1
        if (y === 0) { tiles = [['d', L ? 1 : Q ? 3 : 2]]; solid = true }
        else if (y === H - 1) { tiles = [['d', L ? 25 : Q ? 27 : 26]]; solid = true }
        else if (L || Q) { tiles = [['d', L ? 13 : 15]]; solid = true }
        else if (y === 1) { tiles = [['d', (x * 7) % 5 === 1 ? 14 : 40]]; solid = true }
        else { tiles = [['d', y === 2 ? 50 : (x * 7 + y * 13) % 17 === 0 ? 49 : (x * 5 + y * 11) % 29 === 0 ? 42 : 48]]; if (def.legend?.[c]) { const [more, s] = def.legend[c]; tiles.push(...more); solid = s } }
      }
      R.tiles.push(tiles); R.solid.push(solid)
    }
  }
  function doors() {
    for (const [d, [x, y]] of Object.entries(DOORS)) if (R.def.exits[d]) R.solid[y * W + x] = !isOpen(d)
  }
  function drawTiles() {
    R.tiles.forEach((list, i) => { for (const [s, t] of list) spr(s === 'd' ? 'dungeon' : 'town', t, (i % W) * T, Math.floor(i / W) * T, { tint: R.def.theme === 'town' ? 'plain' : 'wet' }) })
    for (const [d, [x, y]] of Object.entries(DOORS)) {
      if (!R.def.exits[d]) continue
      const o = isOpen(d), X = x * T, Y = y * T
      if (d === 'n') td(o ? 9 : 45, X, Y)
      else {
        td(48, X, Y)
        if (d === 's') { rect(X - 2, Y, 2, 16, '#3f2832'); rect(X + 16, Y, 2, 16, '#3f2832') } else { rect(X, Y - 2, 16, 2, '#3f2832'); rect(X, Y + 16, 16, 2, '#3f2832') }
        if (!o) for (let k = 0; k < 4; k++) d === 's' ? box(X + k * 4, Y + 2, 4, 13, '#8b9bb4', '#262b44') : box(X + 2, Y + k * 4, 13, 4, '#8b9bb4', '#262b44')
      }
    }
  }
  async function enter(id, from) {
    busy = true; trek = mark = null
    for (fade = 0; fade < 1; fade += 0.12) await wait(16)
    fade = 1
    const def = ROOMS[id]
    S.room = id; save()
    R = { id, def, from, ents: [], bits: [], t: 0, hint: 0 }
    build()
    const [tx, ty] = START[from] ?? def.start
    Object.assign(p, at(tx, ty), { push: [0, 0], inv: 0.8, swing: 0, trail: [], dir: { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[from] ?? [0, 1] })
    Object.assign(keys, held)
    def.setup?.(R)
    doors()
    $('b').textContent = def.b ?? 'Ask'
    for (; fade > 0; fade -= 0.12) await wait(16)
    fade = 0
    busy = false
    await def.arrive?.(R)
  }

  // ---------- Buttons ----------
  const held = { left: false, right: false, up: false, down: false }
  function front(reach = 13) { return { x: p.x + p.dir[0] * reach, y: p.y + p.dir[1] * reach } }
  function pressA() {
    wake()
    if (speech) return hush()
    if (busy || p.hp <= 0 || !R) return
    if (R.def.a?.(R)) return
    const f = front(12), who = R.ents.filter((e) => e.talk && Math.abs(e.x - f.x) < 13 && Math.abs(e.y - f.y) < 13).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]
    if (who) return void who.talk(who)
    if (p.swing > 0) return
    p.swing = 0.24; p.struck = new Set(); p.aim = null; sfx.swing()
  }
  async function pressB() {
    wake()
    if (speech) return hush()
    if (busy || p.hp <= 0 || !R) return
    const list = R.def.hints?.(R) ?? []
    if (!list.length) return toast(S.done.met ? 'Brock has nothing to add.' : 'Nobody to ask yet.')
    const k = R.key === list.key ? R.hint : 0
    R.key = list.key; R.hint = (k + 1) % list.length
    await say('Brock', list[k])
  }
  const MAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' }
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('dialog') || e.ctrlKey || e.metaKey) return
    const k = MAP[e.key] ?? MAP[e.key.toLowerCase()]
    if (k) { held[k] = keys[k] = true; e.preventDefault() } else if (!e.repeat && [' ', 'Enter', 'z', 'Z', 'j'].includes(e.key) && (e.target === document.body || e.target === cv)) { pressA(); e.preventDefault() } else if (!e.repeat && ['x', 'X', 'k', 'h'].includes(e.key)) pressB()
  })
  addEventListener('keyup', (e) => { const k = MAP[e.key] ?? MAP[e.key.toLowerCase()]; if (k) held[k] = keys[k] = false })
  addEventListener('blur', () => { for (const k in held) held[k] = keys[k] = false })
  const pad = $('pad')
  function steer(e) {
    const b = pad.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, on = Math.hypot(x, y) > 9, a = Math.atan2(y, x)
    const go = { right: on && Math.cos(a) > 0.38, left: on && Math.cos(a) < -0.38, down: on && Math.sin(a) > 0.38, up: on && Math.sin(a) < -0.38 }
    Object.assign(held, go); Object.assign(keys, go)
    const m = Math.min(1, 34 / (Math.hypot(x, y) || 1))
    $('stick').style.transform = `translate(${x * m}px,${y * m}px)`
  }
  const letGo = () => { for (const k in held) held[k] = keys[k] = false; $('stick').style.transform = '' }
  pad.addEventListener('pointerdown', (e) => { wake(); pad.setPointerCapture(e.pointerId); steer(e) })
  pad.addEventListener('pointermove', (e) => pad.hasPointerCapture(e.pointerId) && steer(e))
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, letGo)
  $('a').addEventListener('pointerdown', (e) => { e.preventDefault(); pressA() })
  $('b').addEventListener('pointerdown', (e) => { e.preventDefault(); pressB() })
  for (const [id, f] of [['a', pressA], ['b', pressB]]) $(id).addEventListener('click', (e) => e.detail === 0 && f())
  $('talk').addEventListener('pointerdown', (e) => { e.preventDefault(); wake(); hush() })
  document.addEventListener('contextmenu', (e) => e.target.closest('#shell') && e.preventDefault())
  // ---------- The tune: hidden chords, and notes that only hint at them. It is a hidden Markov model as well. ----------
  const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], NEXT = [[4, 3, 2, 1], [1, 3, 4, 2], [3, 1, 3, 3], [4, 1, 3, 2]]
  let tune = true, bar = 0, beat = 0, due = 0
  function note(midi, at, len, vol, type) { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = 440 * 2 ** ((midi - 69) / 12); v.gain.setValueAtTime(0.0001, at); v.gain.linearRampToValueAtTime(vol, at + 0.03); v.gain.exponentialRampToValueAtTime(0.0005, at + len); o.connect(v).connect(ac.destination); o.start(at); o.stop(at + len + 0.05) }
  setInterval(() => {
    if (!ac || !tune || quiet || document.hidden) return
    if (due < ac.currentTime) due = ac.currentTime + 0.1
    while (due < ac.currentTime + 0.6) {
      if (beat % 8 === 0) { bar = P.draw(NEXT[bar]); note(CHORDS[bar][0] - 12, due, 2.4, 0.05, 'triangle') }
      if (beat % 2 === 0 || Math.random() < 0.3) note(Math.random() < 0.8 ? P.pick(CHORDS[bar]) + 12 : P.pick([57, 60, 62, 64, 67]) + 12, due, 0.7, 0.022, 'triangle')
      beat++; due += 0.3
    }
  }, 200)
  $('music').onclick = () => { tune = !tune; $('music').textContent = tune ? 'Music on' : 'Music off'; wake() }
  $('sound').onclick = () => { quiet = !quiet; $('sound').textContent = quiet ? 'Sound off' : 'Sound on'; wake() }

  // ---------- Tapping: walk to a place, or up to a thing and use it ----------
  let trek = null, mark = null
  const Q = 4   // paths run on a grid this fine
  // Every spot that can be walked to from here, with the way back from each.
  function flood() {
    const seen = new Map([['0,0', { x: p.x, y: p.y, from: null, n: 0 }]]), list = [[0, 0]]
    for (let i = 0; i < list.length; i++) {
      const [a, b] = list[i], here = seen.get(a + ',' + b)
      for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = a + da + ',' + (b + db), x = here.x + da * Q, y = here.y + db * Q
        if (seen.has(k) || x < 9 || x > VW - 9 || y < 26 || y > H * T - 9 || blocked(x, y)) continue
        seen.set(k, { x, y, from: here, n: here.n + 1 }); list.push([a + da, b + db])
      }
    }
    return [...seen.values()]
  }
  const clear = (a, b) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2); for (let i = 1; i <= n; i++) if (blocked(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false; return true }
  // The way to whichever goal is nearest to walk to, or as close as can be got to the first one.
  function way(goals) {
    const all = flood(), close = (o) => all.reduce((m, c) => { const d = Math.hypot(c.x - o.x, c.y - o.y); return d < m.d || (d === m.d && c.n < m.c.n) ? { d, c } : m }, { d: Infinity })
    const met = goals.map((o) => ({ o, ...close(o) })).filter((m) => m.d < Q).sort((a, b) => a.c.n - b.c.n)[0]
    let list = []
    for (let c = (met ?? close(goals[0])).c; c; c = c.from) list.unshift({ x: c.x, y: c.y })
    if (met && clear(list[list.length - 1], met.o)) list.push({ x: met.o.x, y: met.o.y })
    // Cut the corners that don't need turning.
    const out = []
    for (let i = 0; i < list.length - 1;) { let j = list.length - 1; while (j > i + 1 && !clear(list[i], list[j])) j--; out.push(list[j]); i = j }
    return out
  }
  const reaches = (e) => [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => ({ x: e.x - a * ((e.w ?? 14) / 2 + 9), y: e.y - b * ((e.h ?? 14) / 2 + 9), dir: [a, b] }))
  // The way to face to use something from where you are, if it's near enough.
  function facing(e) {
    const dx = e.x - p.x, dy = e.y - p.y, gx = Math.abs(dx) - (e.w ?? 14) / 2, gy = Math.abs(dy) - (e.h ?? 14) / 2
    if (Math.max(gx, gy) > 13 || Math.min(gx, gy) > 2) return null
    return gx > gy ? [Math.sign(dx), 0] : [0, Math.sign(dy) || 1]
  }
  function use(e) {
    p.dir = facing(e); if (p.dir[0]) p.face = p.dir[0]
    if (e.talk) return void e.talk(e)
    p.swing = 0.24; p.struck = new Set(); p.aim = e.foe ? null : e; sfx.swing()
  }
  function plan() {
    const t = trek
    t.again = 0.25
    if (t.e) { t.list = facing(t.e) ? [] : way(t.e.foe ? [t.e] : reaches(t.e)); return }
    // A maze may stop you sooner than you asked.
    const m = R.def.maze?.(t.goal)
    if (m?.goal) t.goal = m.goal
    t.list = m?.list ?? way([t.goal])
    if (m?.list) t.goal = m.list[m.list.length - 1]
  }
  const EDGE = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }
  function tap(x, y) {
    wake()
    if (speech) return hush()
    if (busy || p.hp <= 0 || !R || !$('title').hidden) return
    const near = []
    for (const e of R.ents) if ((e.talk || e.hit) && !e.off) {
      const dx = Math.abs(x - e.x), dy = y - e.y, w = (e.w ?? 14) / 2 + (e.foe ? 9 : 4), h = (e.h ?? 14) / 2
      if (dx <= w && dy >= -h - 9 && dy <= h + 6) near.push({ d: e.foe ? 0 : Math.hypot(dx, dy + 2), e })
    }
    for (const d in R.def.exits) { const [tx, ty] = DOORS[d], c = at(tx, ty); if (Math.abs(x - c.x) < 15 && Math.abs(y - c.y) < 15) near.push({ d: Math.hypot(x - c.x, y - c.y), door: d, x: c.x, y: c.y }) }
    const hit = near.sort((a, b) => a.d - b.d)[0]
    // A square you can do something on: tap it to go there, and tap it again to do it.
    const sq = !hit && R.def.square?.(R, x, y)
    if (sq && R.def.square(R, p.x, p.y + 2)?.key === sq.key) { trek = null; return void R.def.a(R) }
    if (hit?.e) { trek = { e: hit.e }; mark = { e: hit.e, t: 0.5 } }
    else if (hit) { const [sx, sy] = START[hit.door]; trek = { goal: at(sx, sy), door: hit.door }; mark = { x: hit.x, y: hit.y, t: 0.5 } }
    else { const o = sq || { x, y: y - 2 }; trek = { goal: { x: o.x, y: o.y } }; mark = { x: sq ? sq.x : x, y: sq ? sq.y : y, t: 0.5 } }
    plan()
    if (!hit && !sq && trek.list.length) { const z = trek.list[trek.list.length - 1]; mark = { x: z.x, y: z.y + 2, t: 0.5 } }
  }
  cv.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return
    e.preventDefault()
    const b = cv.getBoundingClientRect()
    tap(((e.clientX - b.left) / b.width) * VW, ((e.clientY - b.top) / b.height) * VH - HUD)
  })
  // Which way the walk goes this tick, and what to do at the end of it.
  function follow(dt, sp) {
    const t = trek
    if (t.e && !R.ents.includes(t.e)) { trek = null; return [0, 0] }
    if (t.e && facing(t.e)) {
      if (p.swing > 0) return [0, 0]
      use(t.e)
      if (!t.e.foe) trek = null
      return [0, 0]
    }
    if ((t.again -= dt) <= 0 && (t.e?.foe || t.stuck)) { if (t.stuck && !t.e?.foe && (t.tries = (t.tries ?? 0) + 1) > 4) { trek = null; return [0, 0] } t.stuck = false; plan() }
    while (t.list.length && Math.hypot(t.list[0].x - p.x, t.list[0].y - p.y) < 0.6) t.list.shift()
    if (t.list.length) { const dx = t.list[0].x - p.x, dy = t.list[0].y - p.y, d = Math.hypot(dx, dy), k = Math.min(1, d / (sp * dt)); return [(dx / d) * k, (dy / d) * k] }
    if (t.door && Math.hypot(t.goal.x - p.x, t.goal.y - p.y) < 20) {
      if (isOpen(t.door)) return EDGE[t.door]
      p.dir = EDGE[t.door]; toast('It won’t open yet.')
    }
    if (!t.e?.foe) trek = null
    return [0, 0]
  }

  // ---------- One tick ----------
  function step(dt) {
    if (!R) return
    R.t += dt
    R.bits = R.bits.filter((b) => ((b.t -= dt), (b.x += b.vx * dt), (b.y += b.vy * dt), (b.vy += 160 * dt), b.t > 0))
    const modal = document.querySelector('dialog[open]')
    if (mark) mark.t -= dt
    if (p.hp <= 0) trek = null
    if (speech || busy || modal || p.hp <= 0) return
    S.time += dt
    if (blocked(p.x, p.y)) stepAside()
    p.inv = Math.max(0, p.inv - dt)
    let vx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), vy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0)
    const sp = p.swing > 0 ? 34 : 76
    if (vx || vy) trek = null   // steering by hand takes over
    const led = trek ? follow(dt, sp) : null
    if (led) {
      [vx, vy] = led
      if ((vx || vy) && p.swing <= 0) { p.dir = Math.abs(vx) >= Math.abs(vy) ? [Math.sign(vx), 0] : [0, Math.sign(vy)]; if (Math.abs(vx) > 0.2) p.face = Math.sign(vx) }
      if (vx || vy) p.walk += dt; else p.walk = 0
    } else if (vx || vy) {
      if (p.swing <= 0) { if (vx && vy) { if (p.dir[0] !== vx && p.dir[1] !== vy) p.dir = [vx, 0] } else p.dir = [vx, vy]; if (vx) p.face = vx }
      const n = Math.hypot(vx, vy); vx /= n; vy /= n; p.walk += dt
    } else p.walk = 0
    const ox = p.x, oy = p.y
    const mx = (vx * sp + p.push[0]) * dt, my = (vy * sp + p.push[1]) * dt
    p.push = p.push.map((v) => (Math.abs(v) < 6 ? 0 : v * 0.86))
    if (!blocked(p.x + mx, p.y)) p.x += mx
    else if (vx && !vy) for (const s of [-1, 1]) if (!blocked(p.x + mx, p.y + s * 5)) { if (!blocked(p.x, p.y + s * 0.8)) p.y += s * 0.8; break }
    if (!blocked(p.x, p.y + my)) p.y += my
    else if (vy && !vx) for (const s of [-1, 1]) if (!blocked(p.x + s * 5, p.y + my)) { if (!blocked(p.x + s * 0.8, p.y)) p.x += s * 0.8; break }
    // Knocked off the path, or something has got in the way.
    if (trek && led && (vx || vy) && (p.push[0] || p.push[1] || Math.hypot(p.x - ox, p.y - oy) < 0.2 * sp * dt * Math.hypot(vx, vy))) trek.stuck = true
    if (p.swing > 0) {
      p.swing -= dt
      const f = front(14)
      // Baddies all get hit. Of the stones, bells and levers, only the one nearest the blade.
      // Near a baddie the swing is meant for it, so a bell beside it keeps quiet.
      if (!p.aim) p.aim = R.ents.find((e) => e.foe && Math.abs(e.x - f.x) < 15 && Math.abs(e.y - f.y) < 15) ?? null
      const off = (e) => Math.max(0, Math.abs(e.x - f.x) - (e.w ?? 0) / 2) + Math.max(0, Math.abs(e.y - f.y) - (e.h ?? 0) / 2)
      for (const e of [...R.ents].sort((a, b) => off(a) - off(b))) if (e.hit && !p.struck.has(e) && Math.abs(e.x - f.x) < (e.w ?? 14) / 2 + 8 && Math.abs(e.y - f.y) < (e.h ?? 14) / 2 + 8) { if (!e.foe && ((p.aim && p.aim !== e) || [...p.struck].some((o) => !o.foe))) continue; p.struck.add(e); e.hit(e, p.dir) }
    }
    if (vx || vy) { p.trail.push([p.x, p.y]); if (p.trail.length > 17) p.trail.shift() }
    for (const e of [...R.ents]) e.update?.(e, dt)
    R.def.update?.(R, dt)
    doors()
    for (const [d, out] of [['n', p.y < 1.6 * T], ['s', p.y > H * T - 7], ['w', p.x < 7], ['e', p.x > VW - 7]]) if (out && isOpen(d) && !busy) { sfx.door(); enter(R.def.exits[d].to, R.def.exits[d].from ?? BACK[d]) }
  }

  function draw() {
    const k = cv.width / VW
    g.setTransform(k, 0, 0, k, 0, 0)
    g.imageSmoothingEnabled = false
    rect(0, 0, VW, VH, '#181425')
    if (!R) return
    g.save(); g.translate(0, HUD); g.beginPath(); g.rect(0, 0, VW, H * T); g.clip()
    drawTiles()
    R.def.floor?.(R)
    const list = [...R.ents.map((e) => ({ y: e.y, f: () => e.draw?.(e) })), { y: p.y, f: drawPlayer }]
    if (R.id !== 'village' && S.done.met && !S.done.whole && !R.alone && p.trail.length) { const [x, y] = p.trail[0], still = Math.hypot(x - p.x, y - p.y) < 9 ? 11 : 0; list.push({ y: y - 1, f: () => { rect(x - 5 - still * p.face, y + 6, 10, 2, 'rgba(0,0,0,.25)'); spr('badger', still ? 0 : 1 + (Math.floor(R.t * 7) % 2), x - 8 - still * p.face, y - 9, { flip: p.face < 0 }) } }) }
    list.sort((a, b) => a.y - b.y).forEach((o) => o.f())
    // Four corners round whatever was tapped, until you get there.
    if (mark && (mark.t > 0 || trek)) { const m = mark.e ?? mark, w = Math.round((mark.e?.w ?? 14) / 2) + 2, h = Math.round((mark.e?.h ?? 14) / 2) + 2, o = Math.round(Math.sin(R.t * 9)), x = Math.round(m.x), y = Math.round(m.y) - (mark.e ? 1 : 0); for (const a of [-1, 1]) for (const b of [-1, 1]) { const X = x + a * (w + o), Y = y + b * (h + o); rect(a < 0 ? X : X - 4, b < 0 ? Y : Y - 1, 5, 2, '#fff'); rect(a < 0 ? X : X - 1, b < 0 ? Y : Y - 4, 2, 5, '#fff') } }
    for (const b of R.bits) rect(b.x - 1, b.y - 1, 2, 2, b.col)
    R.def.top?.(R)
    g.restore()
    rect(0, 0, VW, HUD, '#181425')
    for (let i = 0; i < S.max; i++) heart(5 + i * 8, 5, i < p.hp)
    txt(R.def.name, VW - 6, 8, 9, '#c0cbdc', 'right')
    SEALS.forEach((s, i) => box(64 + i * 8, 4, 7, 8, S.seals.includes(s) ? '#2ce8f5' : '#3a4466', '#262b44'))
    if (fade) { g.globalAlpha = Math.min(1, fade); rect(0, 0, VW, VH, '#181425'); g.globalAlpha = 1 }
  }
  function drawPlayer() {
    if (p.inv > 0 && p.hp > 0 && Math.sin(p.inv * 40) > 0.2) return
    const bob = p.walk && Math.sin(p.walk * 18) > 0 ? -1 : 0, [dx, dy] = p.dir
    const blade = () => {
      if (p.swing <= 0) return
      const f = 1 - p.swing / 0.24, a = Math.atan2(dy, dx) + (f - 0.5) * 1.9
      g.save(); g.translate(Math.round(p.x + Math.cos(a) * 12), Math.round(p.y - 1 + Math.sin(a) * 12)); g.rotate(a + Math.PI / 2); td(117, -8, -8); g.restore()
    }
    if (dy < 0) blade()
    rect(p.x - 5, p.y + 6, 10, 2, 'rgba(0,0,0,.25)')
    if (p.hp <= 0) { g.save(); g.translate(p.x, p.y); g.rotate(1.57); td(99, -8, -8); g.restore() } else td(99, p.x - 8, p.y - 9 + bob, { flip: p.face < 0 })
    if (dy >= 0) blade()
  }

  function fit() {
    const w = innerWidth, h = innerHeight, touch = matchMedia('(pointer:coarse)').matches, wide = w > h
    document.body.className = (touch ? 'touch ' : '') + (wide ? 'wide' : 'tall')
    const room = wide ? [touch ? w - 330 : w - 24, h - (touch ? 8 : 74)] : [w, h - (touch ? 215 : 74)]
    const cw = Math.max(200, Math.floor(Math.min(room[0], (room[1] * VW) / VH, 960)))
    $('view').style.width = cw + 'px'
    // Messages go just under the picture, or over its top edge when there's no room below.
    const v = $('view').getBoundingClientRect()
    $('shell').style.setProperty('--cut', (wide && touch ? v.top + 14 : v.bottom) + 'px')
    const k = Math.max(2, Math.ceil((cw * (devicePixelRatio || 1)) / VW))
    if (cv.width !== VW * k) { cv.width = VW * k; cv.height = VH * k }
  }
  addEventListener('resize', fit)

  let last = 0, spare = 0
  function loop(now) {
    spare += Math.min(0.1, (now - last) / 1000 || 0); last = now
    while (spare >= 1 / 60) { step(1 / 60); spare -= 1 / 60 }
    draw()
    requestAnimationFrame(loop)
  }
  async function start() {
    fit()
    await Promise.all([load('dungeon'), load('town'), load('badger'), load('mother'), document.fonts?.load('12px "Jersey 10"').catch(() => {})])
    // The village, with nobody in charge of it, behind the title.
    R = { id: 'village', def: ROOMS.village, ents: [], bits: [], t: 0 }
    busy = true; p.y = -99
    build(); R.def.setup(R); doors()
    requestAnimationFrame(loop)
  }
  const reset = (s) => { S = s ?? fresh(); p.hp = S.max; save() }

  return {
    T, W, H, VW, p, keys, sfx, start, reset, restore, enter, say, talk, toast, wait, hurt, puff, add, drop, near, rnd, save, wake,
    pic, td, tt, spr, rect, box, txt, heart, npc, sign, pillar, bell, lock, chest, hearts, enemy, foes, at, blocked, $,
    get g() { return g }, get R() { return R }, get S() { return S }, get busy() { return busy }, set busy(v) { busy = v }, get speaking() { return !!speech }, get walking() { return !!trek }, halt() { trek = mark = null },
  }
})()
