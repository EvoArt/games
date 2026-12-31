// Shows a board on a canvas and acts out what Engine.run says happened.
(function () {
  const E = window.Engine, D = window.Draw
  const IN = { D: [0, -50], R: [-50, 0], L: [50, 0] }, OUT = { D: [0, 50], R: [50, 0], L: [-50, 0] }
  const curve = (a, c, b, t) => [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * c[k] + t * t * b[k])
  const calm = matchMedia('(prefers-reduced-motion: reduce)')

  // Where a marble is in its square, t of the way through one step. Also its size.
  function where(s, t, next) {
    const a = IN[s.going]
    if (s.cup) return [a[0] * (1 - t), a[1] + (8 - a[1]) * t, 1 - 0.25 * t]
    if (s.stop === 'door') return [0, -50 + 52 * Math.min(1, t * 2) - Math.max(0, Math.sin((t - 0.5) * 6.28)) * 7, 1]
    if (s.stop === 'side') return [a[0] * (1.04 + 0.12 * Math.max(0, Math.sin(t * 6.28))), 0, 1]
    if (s.stop) return s.going === 'D' ? [0, -71 - Math.max(0, Math.sin(t * 6.28)) * 9, 1] : [a[0] * 1.42, 0, 1]
    if (s.to !== undefined) return t < 0.5 ? [a[0] * (1 - 2 * t), a[1] * (1 - 2 * t), 1 - 1.5 * t] : [0, 100 * (t - 0.5), 0.25 + 1.5 * (t - 0.5)]
    if (next && next.stop && next.stop !== 'door' && next.stop !== 'side') t *= 0.79
    if (s.back) return [a[0] * (1 - 0.72 * Math.sin(Math.PI * t)), 0, 1]
    const b = OUT[s.out]
    if (s.caught) {
      // Rolls onto the button, turns with the pipe, then drops or rolls out of whichever end is now open.
      const h = s.near ? [a[0] * 0.5, 0] : [0, 0], to = s.near ? [0, Math.abs(h[0])] : [0, 0]
      if (t < 0.3) return [a[0] + (h[0] - a[0]) * t / 0.3, a[1] + (h[1] - a[1]) * t / 0.3, 1]
      if (t < 0.7) { const q = (t - 0.3) / 0.4 * Math.PI / 2; return [h[0] * Math.cos(q), to[1] * Math.sin(q), 1] }
      const q = ((t - 0.7) / 0.3) ** 1.5; return [to[0] + (b[0] - to[0]) * q, to[1] + (b[1] - to[1]) * q, 1]
    }
    if (s.under) return [...curve(a, [a[0] * 0.8, 48], b, t), 1]
    return [...curve(a, [0, 0], b, t), 1]
  }

  class BoardView {
    constructor(canvas) { this.canvas = canvas; this.c = canvas.getContext('2d'); this.ghosts = []; this.sparks = []; this.time = 0 }
    set(b, placed, chips) {
      this.b = b; this.placed = placed; this.chips = chips; this.play = null; this.trail = null; this.peek = 0
      this.k = {}; this.glow = [0, 0, 0, 0]; this.counts = {}; this.tips = new Set(); this.home = 0
      this.on = this.lit(); this.settle(1); this.fit()
    }
    lit() { return E.lights(this.b, this.b.start ^ this.peek, this.chips) }
    part(i) { return this.b.fixed[i] || (this.placed[i] ? E.part(this.placed[i]) : null) }
    fit() {
      const box = this.canvas.getBoundingClientRect(), r = Math.min(2.5, devicePixelRatio || 1)
      if (!box.width || !this.b) return
      this.canvas.width = Math.round(box.width * r); this.canvas.height = Math.round(box.height * r)
      this.size = Math.floor(Math.min(box.width / (this.b.w + 0.5), box.height / (this.b.h + 1.3)))
      this.ox = (box.width - this.size * this.b.w) / 2; this.oy = (box.height - this.size * (this.b.h + 1.05)) / 2 + this.size * 0.9
      this.r = r
    }
    // Which square is at this place on the screen, or -1.
    at(px, py) {
      const box = this.canvas.getBoundingClientRect(), x = Math.floor((px - box.left - this.ox) / this.size), y = Math.floor((py - box.top - this.oy) / this.size)
      return x < 0 || y < 0 || x >= this.b.w || y >= this.b.h ? -1 : y * this.b.w + x
    }
    centre(i) { const box = this.canvas.getBoundingClientRect(); return [box.left + this.ox + (i % this.b.w + 0.5) * this.size, box.top + this.oy + (Math.floor(i / this.b.w) + 0.5) * this.size] }

    // Doors, levers and flippers swing towards where they should be.
    settle(f) {
      for (let i = 0; i < this.b.fixed.length; i++) {
        const p = this.part(i)
        if (!p) { delete this.k[i]; continue }
        const to = p.t === 'door' ? +E.isOpen(p, this.on) : p.t === 'turner' ? +E.isUpright(p, this.on) : p.t === 'flipper' || p.t === 'tipper' ? +E.leansRight(p, this.on, this.tips.has(i))
          : p.t === 'lever' ? +!!(this.on & E.bit(p.c)) : p.t === 'master' ? +!!this.flipped : 0
        const key = p.code
        if (!this.k[i] || this.k[i].key !== key) this.k[i] = { key, v: to }
        this.k[i].v += (to - this.k[i].v) * f
      }
      this.glow = this.glow.map((g, n) => g + ((this.on >> n & 1) - g) * f)
    }
    act(run, { fast = () => 1, say = () => {}, done = () => {} } = {}) {
      this.peek = 0; this.on = this.lit(); this.counts = {}; this.tips = new Set(); this.flipped = false; this.home = 0; this.trail = []
      this.play = { run, m: 0, n: 0, t: 0, wait: 0.25, streak: 0, fast, say, done, did: false, note: 0 }
    }
    stop() { this.play = null; this.counts = {}; this.tips = new Set(); this.flipped = false; this.home = 0; this.on = this.lit() }
    burst(i, colours, n = 14) {
      if (calm.matches) return
      const x = (i % this.b.w + 0.5) * 100, y = (Math.floor(i / this.b.w) + 0.4) * 100
      for (let k = 0; k < n; k++) { const a = Math.random() * 6.3, v = 90 + Math.random() * 190; this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, life: 0.6 + Math.random() * 0.4, col: colours[k % colours.length] }) }
    }
    tick(dt) {
      this.time += dt
      const q = this.play
      if (q) this.move(dt * q.fast())
      else this.on = this.lit()
      this.settle(1 - Math.exp(-dt * 16))
      this.sparks = this.sparks.filter((s) => (s.life -= dt) > 0)
      for (const s of this.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 620 * dt }
      this.draw()
    }
    move(dt) {
      const q = this.play
      if (q.over) return
      if (q.wait > 0) { q.wait -= dt; return }
      const steps = q.run.marbles[q.m], s = steps[q.n], p = this.part(s.i)
      if (!q.begun) {
        q.begun = true; q.did = false
        s.under = !!p && ['ramp', 'flipper', 'tipper'].includes(p.t) && s.going !== 'D' && s.out === 'D'
        s.near = !!p && p.at === 'end'
        if (p && !s.stop && !s.cup && !['lever', 'master', 'tunnel'].includes(p.t)) q.say('note', q.note++)
        else if (p && p.t === 'tunnel') q.say('tunnel')
        q.streak = s.going === 'D' && s.out === 'D' && !s.warp ? q.streak + 1 : 0
        q.long = s.stop ? 0.45 : s.caught ? 0.85 : s.cup ? 0.2 : s.to !== undefined ? 0.5 : s.back ? 0.42 : q.streak ? Math.max(0.09, 0.2 - q.streak * 0.028) : 0.27
      }
      q.t += dt / q.long
      if (q.t >= (s.caught ? 0.3 : s.far ? 0.92 : 0.5) && !q.did) {
        q.did = true
        if (s.after !== undefined) {
          if (p && p.t === 'master') { this.flipped = !this.flipped; this.burst(s.i, E.COLOURS.map((c) => D.GLASS[c].on), 20); q.say('master') }
          else if (p && p.t === 'lever') { q.say(s.dud ? 'dud' : 'lever', s.after & E.bit(p.c)); if (!s.dud) this.burst(s.i, [D.GLASS[p.c].on, '#fff'], 9) }
          else if (p && p.btn) { q.say('lever', s.after & E.bit(p.btn)); if (s.caught) q.say('turn'); this.burst(s.i, [D.GLASS[p.btn].on, '#fff'], 7) }
          this.on = s.after
        }
      }
      const pos = this.spot(s, Math.min(1, q.t), steps[q.n + 1])
      this.trail.push([pos[0], pos[1], q.m, s.to !== undefined && Math.abs(q.t - 0.5) < 0.12])
      if (q.t < 1) return
      if (s.tip) this.tips.has(s.i) ? this.tips.delete(s.i) : this.tips.add(s.i)
      q.t = 0; q.begun = false; q.n++
      if (s.cup) { this.counts[s.i] = (this.counts[s.i] || 0) + 1; this.home++; this.burst(s.i, ['#ffe08a', '#fff', '#ff8a7a'], 18); q.say('cup') }
      if (q.n < steps.length) return
      if (q.m + 1 < q.run.marbles.length) { q.m++; q.n = 0; q.wait = 0.4; q.note = 0; return }
      q.over = true; q.n--; q.t = 1; q.done()
    }
    spot(s, t, next) {
      const i = s.to !== undefined && t >= 0.5 ? s.to : s.i, [x, y, k] = where(s, t, next)
      return [(i % this.b.w + 0.5) * 100 + x, (Math.floor(i / this.b.w) + 0.5) * 100 + y, k]
    }
    draw() {
      const { c, b } = this
      if (!this.size) return
      const u = this.size / 100 * this.r
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas.width, this.canvas.height)
      c.setTransform(u, 0, 0, u, this.ox * this.r, this.oy * this.r)
      const W = b.w * 100, H = b.h * 100
      // The cabinet: a brass edge, the green board, and a peg hole at every corner.
      c.beginPath(); c.roundRect(-16, -16, W + 32, H + 32, 22); c.fillStyle = D.BRASS; c.fill(); c.lineWidth = 6; c.strokeStyle = D.INK; c.stroke()
      c.beginPath(); c.roundRect(-4, -4, W + 8, H + 8, 12); c.fillStyle = D.BOARD; c.fill(); c.lineWidth = 5; c.stroke()
      c.fillStyle = 'rgba(255,255,255,.028)'
      for (let i = 0; i < b.w * b.h; i++) if ((i % b.w + Math.floor(i / b.w)) % 2) c.fillRect(i % b.w * 100, Math.floor(i / b.w) * 100, 100, 100)
      c.fillStyle = '#0f2a24'
      for (let y = 1; y < b.h; y++) for (let x = 1; x < b.w; x++) { c.beginPath(); c.arc(x * 100, y * 100, 4.5, 0, 7); c.fill() }

      if (this.trail && !(this.play && !this.play.over)) this.path()
      if (this.aim >= 0) { c.beginPath(); c.roundRect(this.aim % b.w * 100 + 5, Math.floor(this.aim / b.w) * 100 + 5, 90, 90, 12); c.fillStyle = 'rgba(255,240,190,.17)'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#ffe9a8'; c.stroke() }
      this.funnels()

      const cups = []
      for (let i = 0; i < b.fixed.length; i++) {
        const p = this.part(i)
        if (!p || i === this.lifted) continue
        if (p.t === 'cup') cups.push([i, p])
        else {
          // Parts the player put down stand on a paler plate, so it is clear which ones move.
          if (!b.fixed[i]) { c.beginPath(); c.roundRect(i % b.w * 100 + 4, Math.floor(i / b.w) * 100 + 4, 92, 92, 12); c.fillStyle = 'rgba(247,237,212,.13)'; c.fill() }
          this.one(i, p)
        }
      }
      if (this.play) {
        const q = this.play, steps = q.run.marbles[q.m], s = steps[Math.min(q.n, steps.length - 1)]
        if (!(q.over && s.cup)) {
          const [x, y, k] = q.wait > 0 && !q.over ? [b.drops[q.m] * 100 + 50, -50, 1] : this.spot(s, q.t, steps[q.n + 1])
          c.save(); c.translate(x, y); D.marble(c, q.m, x / 21 + y / 60, 21 * k); c.restore()
          if (q.over && !q.run.ok) { const r = 34 + 5 * Math.sin(this.time * 5); c.beginPath(); c.arc(x, Math.min(y, H - 10), r, 0, 7); c.lineWidth = 7; c.strokeStyle = D.INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ffb3a8'; c.stroke() }
        }
      }
      cups.forEach(([i, p]) => this.one(i, p))
      for (const g of this.ghosts) {
        c.save(); c.globalAlpha = 0.5 + 0.3 * Math.sin(this.time * 5); this.one(g.i, E.part(g.code), true); c.restore()
        this.ring(g.i, '#ffe9a8')
      }
      if (this.wrong >= 0) this.ring(this.wrong, '#ff9d94')
      if (this.cursor >= 0) this.ring(this.cursor, '#fff')
      for (const s of this.sparks) { c.globalAlpha = Math.min(1, s.life * 2.5); c.fillStyle = s.col; c.beginPath(); c.arc(s.x, s.y, 5, 0, 7); c.fill() }
      c.globalAlpha = 1
    }
    ring(i, col) { const c = this.c; c.beginPath(); c.roundRect(i % this.b.w * 100 + 4, Math.floor(i / this.b.w) * 100 + 4, 92, 92, 14); c.lineWidth = 6; c.strokeStyle = col; c.stroke() }
    one(i, p, ghost) {
      const c = this.c, on = (col) => (col ? this.glow[E.COLOURS.indexOf(col)] : 0)
      c.save(); c.translate((i % this.b.w + 0.5) * 100, (Math.floor(i / this.b.w) + 0.5) * 100)
      D.part(c, p, { k: ghost ? (p.t === 'turner' ? +E.isUpright(p, this.on) : +(p.t === 'tipper' && p.right)) : this.k[i] ? this.k[i].v : 0, on: on(p.c), need: on(p.needs), btn: on(p.btn), count: this.counts[i] || 0, time: calm.matches ? 0 : this.time })
      c.restore()
    }
    funnels() {
      const c = this.c, b = this.b, q = this.play
      for (const x of new Set(b.drops)) {
        c.save(); c.translate(x * 100 + 50, 0)
        c.beginPath(); c.moveTo(-44, -72); c.lineTo(-23, -22); c.lineTo(-23, -4); c.lineTo(23, -4); c.lineTo(23, -22); c.lineTo(44, -72); c.closePath()
        c.fillStyle = D.DARK; c.fill(); c.lineWidth = 6; c.strokeStyle = D.INK; c.lineJoin = 'round'; c.stroke()
        c.beginPath(); c.roundRect(-50, -82, 100, 14, 6); c.fillStyle = D.BRASS; c.fill(); c.lineWidth = 5; c.stroke()
        c.restore()
      }
      // Marbles still to drop wait in the funnels, numbered if there is more than one.
      const gone = q ? q.m + 1 : 0, lift = {}
      for (let m = gone; m < b.drops.length; m++) {
        const x = b.drops[m], n = lift[x] = (lift[x] || 0) + 1, side = b.drops.filter((d) => d === x).length > 1 ? (n % 2 ? -1 : 1) * 11 : 0
        c.save(); c.translate(x * 100 + 50 + side, -48 - (n - 1) * 13); D.marble(c, m, m, 17)
        if (b.drops.length > 1) { c.font = '800 21px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = '#fff'; c.strokeText(m + 1, 0, 1); c.fillStyle = D.INK; c.fillText(m + 1, 0, 1) }
        c.restore()
      }
    }
    path() {
      const c = this.c
      let last = null
      for (const [x, y, m, skip] of this.trail) {
        if (skip) { last = null; continue }
        if (last && last[2] === m && Math.hypot(x - last[0], y - last[1]) < 17) continue
        c.beginPath(); c.arc(x + (m - (this.b.drops.length - 1) / 2) * 9, y, 4, 0, 7); c.fillStyle = D.TINTS[m % 4]; c.globalAlpha = 0.6; c.fill(); c.globalAlpha = 1
        last = [x, y, m]
      }
    }
  }
  window.BoardView = BoardView
})()
