// Draws every part, in a square 100 wide with its middle at 0,0. The machine is a Victorian
// cabinet: a bottle-green pegboard, brass fittings, and coloured glass for whatever a light controls.
(function () {
  const E = window.Engine
  const INK = '#0c1f1b', BOARD = '#1c4138', BRASS = '#e2b659', SHINE = '#fbe6ac', DARK = '#8c6322', CREAM = '#f7edd4'
  // Each colour also has its own shape, for anyone who finds the colours hard to tell apart.
  const GLASS = {
    r: { on: '#ff5a5f', off: '#7c2f35', name: 'red', shape: 'circle' },
    b: { on: '#52b4ff', off: '#24507c', name: 'blue', shape: 'triangle' },
    g: { on: '#9ce34a', off: '#426c22', name: 'green', shape: 'square' },
    v: { on: '#cf97ff', off: '#5c3c80', name: 'violet', shape: 'diamond' },
  }
  const mix = (a, b, k) => { const n = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), p = n(a), q = n(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k))})` }

  function shape(c, name, r) {
    c.beginPath()
    if (name === 'circle') c.arc(0, 0, r, 0, 7)
    if (name === 'triangle') { c.moveTo(0, -r * 1.1); c.lineTo(r * 1.1, r * 0.8); c.lineTo(-r * 1.1, r * 0.8); c.closePath() }
    if (name === 'square') c.rect(-r * 0.86, -r * 0.86, r * 1.72, r * 1.72)
    if (name === 'diamond') { c.moveTo(0, -r * 1.25); c.lineTo(r * 1.05, 0); c.lineTo(0, r * 1.25); c.lineTo(-r * 1.05, 0); c.closePath() }
  }
  function badge(c, col, x, y, r, on) {
    const g = GLASS[col]
    c.save(); c.translate(x, y)
    if (on > 0.05) { c.shadowColor = g.on; c.shadowBlur = r * 1.6 * on }
    shape(c, g.shape, r); c.fillStyle = mix(g.off, g.on, on); c.fill()
    c.shadowBlur = 0; c.lineWidth = r * 0.3; c.strokeStyle = INK; c.stroke()
    c.beginPath(); c.arc(-r * 0.25, -r * 0.2, r * 0.2, 0, 7); c.fillStyle = `rgba(255,255,255,${0.35 + 0.5 * on})`; c.fill()
    c.restore()
  }
  function line(c, path, wide, colour) {
    c.lineCap = 'round'; c.lineJoin = 'round'
    c.beginPath(); path(c); c.lineWidth = wide + 7; c.strokeStyle = INK; c.stroke()
    c.beginPath(); path(c); c.lineWidth = wide; c.strokeStyle = colour; c.stroke()
  }
  function rivet(c, x, y, r = 5) {
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = DARK; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke()
    c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, 7); c.fillStyle = SHINE; c.fill()
  }
  // A curved chute. `lean` goes from -1 (sends the marble left) to 1 (right).
  function chute(c, lean, colour, shine) {
    const s = lean < 0 ? -1 : 1, k = Math.max(0.12, Math.abs(lean))
    const path = (q) => { q.moveTo(-26 * s * k, -40); q.quadraticCurveTo(-26 * s * k, 27, 46 * s * k, 27) }
    line(c, path, 11, colour)
    c.beginPath(); c.moveTo(-26 * s * k, -36); c.quadraticCurveTo(-25 * s * k, 23, 40 * s * k, 24); c.lineWidth = 3; c.strokeStyle = shine; c.stroke()
  }

  const DRAW = {
    wall(c) {
      c.beginPath(); c.roundRect(-46, -46, 92, 92, 10); c.fillStyle = '#5d4634'; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke()
      c.strokeStyle = 'rgba(12,31,27,.4)'; c.lineWidth = 3
      for (const y of [-16, 15]) { c.beginPath(); c.moveTo(-42, y); c.bezierCurveTo(-15, y - 5, 12, y + 6, 42, y); c.stroke() }
      c.beginPath(); c.moveTo(-38, -40); c.lineTo(38, -40); c.strokeStyle = 'rgba(255,225,180,.3)'; c.stroke()
      for (const [x, y] of [[-34, -32], [34, -32], [-34, 32], [34, 32]]) rivet(c, x, y, 4.5)
    },
    ramp(c, p) { chute(c, p.right ? 1 : -1, BRASS, SHINE); rivet(c, p.right ? -13 : 13, 9, 6) },
    pipe(c) {
      c.fillStyle = 'rgba(190,235,225,.16)'; c.fillRect(-48, -25, 96, 50)
      for (const y of [-27, 27]) line(c, (q) => { q.moveTo(-44, y); q.lineTo(44, y) }, 7, BRASS)
      c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-32, -17, 64, 5)
      for (const x of [-42, 42]) { c.beginPath(); c.roundRect(x - 6, -36, 12, 72, 4); c.fillStyle = BRASS; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke() }
    },
    cross(c) {
      c.fillStyle = 'rgba(190,235,225,.16)'; c.fillRect(-48, -25, 96, 50); c.fillRect(-25, -48, 50, 96)
      for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line(c, (q) => { q.moveTo(46 * x, 28 * y); q.quadraticCurveTo(28 * x, 28 * y, 28 * x, 46 * y) }, 8, BRASS)
    },
    button(c, p, s) { DRAW.pipe(c); plunger(c, p.btn, 0, s.btn) },
    turner(c, p, s) {
      const g = GLASS[p.c], way = p.right ? 1 : -1, tint = mix(g.off, g.on, 0.35 + 0.65 * s.on)
      c.save(); c.rotate(s.k * way * Math.PI / 2)
      c.fillStyle = 'rgba(190,235,225,.16)'; c.fillRect(-46, -25, 92, 50)
      for (const y of [-27, 27]) line(c, (q) => { q.moveTo(-41, y); q.lineTo(41, y) }, 9, tint)
      c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-32, -17, 64, 5)
      for (const x of [-40, 40]) { c.beginPath(); c.roundRect(x - 6, -35, 12, 70, 4); c.fillStyle = BRASS; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke() }
      if (p.btn) plunger(c, p.btn, p.at === 'end' ? 24 * way : 0, s.btn)
      // The pivot it turns on, with its colour.
      c.translate(0, 28); c.rotate(-s.k * way * Math.PI / 2); badge(c, p.c, 0, 0, 7.5, s.on)
      c.restore()
    },
    door(c, p, s) {
      const g = GLASS[p.c], a = s.k * 1.45, tint = mix(g.off, g.on, 0.35 + 0.65 * s.on)
      for (const x of [-1, 1]) {
        c.save(); c.translate(44 * x, 30); c.rotate(a * -x)
        line(c, (q) => { q.moveTo(0, 0); q.lineTo(-40 * x, 0) }, 13, tint)
        c.beginPath(); c.moveTo(-4 * x, -3); c.lineTo(-36 * x, -3); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.45)'; c.stroke()
        c.restore(); rivet(c, 44 * x, 30, 6.5)
      }
      badge(c, p.c, 0, -30, 11, s.on)
    },
    flipper(c, p, s) {
      const g = GLASS[p.c], lean = s.k * 2 - 1
      chute(c, lean, mix(g.off, g.on, 0.35 + 0.65 * s.on), 'rgba(255,255,255,.5)')
      badge(c, p.c, lean < 0 ? -26 : 26, -26, 11, s.on)
      rivet(c, lean < 0 ? 13 : -13, 9, 7)
    },
    tipper(c, p, s) {
      const lean = s.k * 2 - 1
      chute(c, lean, '#dfe7e3', '#fff')
      c.save(); c.translate(lean < 0 ? -27 : 27, -26); c.strokeStyle = CREAM; c.lineWidth = 4.5; c.lineCap = 'round'
      c.beginPath(); c.arc(0, 3, 11, Math.PI * 1.05, Math.PI * 1.95); c.stroke()
      for (const x of [-1, 1]) { c.beginPath(); c.moveTo(11 * x - 5, -2); c.lineTo(11 * x, 5); c.lineTo(11 * x + 5, -3); c.stroke() }
      c.restore(); rivet(c, lean < 0 ? 13 : -13, 9, 7)
    },
    lever(c, p, s) {
      const live = p.needs ? s.need : 1
      stick(c, s.k, (q) => badge(q, p.c, 0, 0, 14, s.on))
      if (p.needs) {
        // A padlock with a window in the colour that opens it.
        c.save(); c.translate(-25, 21); c.lineWidth = 5; c.strokeStyle = CREAM; c.beginPath()
        c.arc(live > 0.5 ? 9 : 0, -14, 9, Math.PI, live > 0.5 ? Math.PI * 1.9 : 0); c.stroke()
        c.beginPath(); c.roundRect(-18, -14, 36, 32, 6); c.fillStyle = CREAM; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke()
        badge(c, p.needs, 0, 2, 9, s.need); c.restore()
      }
    },
    master(c, p, s) {
      stick(c, s.k, (q) => {
        const cs = E.COLOURS
        cs.forEach((k, n) => { q.beginPath(); q.moveTo(0, 0); q.arc(0, 0, 18, n * Math.PI / 2, (n + 1) * Math.PI / 2); q.closePath(); q.fillStyle = GLASS[k].on; q.fill() })
        q.beginPath(); q.arc(0, 0, 18, 0, 7); q.lineWidth = 5; q.strokeStyle = INK; q.stroke()
        q.beginPath(); q.arc(-6, -6, 4, 0, 7); q.fillStyle = 'rgba(255,255,255,.8)'; q.fill()
      })
    },
    tunnel(c, p, s) {
      const n = 2.6 + 0.6 * Math.sin(s.time * 3)
      c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fillStyle = BRASS; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke()
      c.beginPath(); c.arc(0, 0, 29, 0, 7); c.fillStyle = '#071512'; c.fill(); c.stroke()
      c.strokeStyle = p.id === '1' ? '#ffcf8a' : '#9ff0e0'
      for (let k = 0; k < 3; k++) { c.globalAlpha = 0.75 - k * 0.2; c.lineWidth = 3.5; c.beginPath(); c.arc(0, 0, 7 + k * 7.5, s.time * n * 0.6 + k, s.time * n * 0.6 + k + 3.6); c.stroke() }
      c.globalAlpha = 1
      for (let k = 0; k < 6; k++) rivet(c, Math.cos(k * 1.047) * 34.5, Math.sin(k * 1.047) * 34.5, 3)
    },
    cup(c, p, s) {
      const full = s.count >= p.n
      if (full) { c.shadowColor = '#ffe08a'; c.shadowBlur = 26 }
      c.beginPath(); c.moveTo(-40, -28); c.lineTo(-31, 34); c.quadraticCurveTo(-30, 43, -20, 43); c.lineTo(20, 43); c.quadraticCurveTo(30, 43, 31, 34); c.lineTo(40, -28); c.closePath()
      c.fillStyle = full ? '#fff0c2' : CREAM; c.fill(); c.shadowBlur = 0; c.lineWidth = 6; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke()
      c.beginPath(); c.moveTo(-37, -10); c.lineTo(37, -10); c.lineWidth = 9; c.strokeStyle = '#d3483f'; c.stroke()
      c.beginPath(); c.roundRect(-46, -36, 92, 13, 6); c.fillStyle = BRASS; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke()
      for (let k = 0; k < p.n; k++) {
        const x = (k - (p.n - 1) / 2) * 25
        c.beginPath(); c.arc(x, 17, 9.5, 0, 7); c.lineWidth = 3.5; c.strokeStyle = INK; c.fillStyle = k < s.count ? '#fff' : 'rgba(12,31,27,.18)'; c.fill(); c.stroke()
      }
    },
  }
  // A coloured button on top of a pipe, with its foot inside where the marble will press it.
  function plunger(c, col, x, on) {
    c.save(); c.translate(x, 0)
    c.beginPath(); c.roundRect(-4, -24, 8, 17, 3); c.fillStyle = CREAM; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke()
    c.beginPath(); c.roundRect(-13, -36, 26, 12, 3); c.fillStyle = BRASS; c.fill(); c.lineWidth = 4; c.stroke()
    badge(c, col, 0, -36, 11, on); c.restore()
  }
  function stick(c, k, knob) {
    c.beginPath(); c.roundRect(-9, 10, 50, 28, 9); c.fillStyle = BRASS; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke()
    c.beginPath(); c.arc(16, 12, 13, Math.PI, 0); c.fillStyle = DARK; c.fill(); c.stroke()
    c.save(); c.translate(16, 12); c.rotate(-0.72 + k * 1.44)
    line(c, (q) => { q.moveTo(0, 0); q.lineTo(0, -34) }, 7, SHINE)
    c.translate(0, -38); c.rotate(0.72 - k * 1.44); knob(c); c.restore()
  }

  const TINTS = ['#ffffff', '#ffd166', '#8ad8ff', '#ffa8c5']
  function marble(c, n, spin, r = 21) {
    c.save()
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.save(); c.clip()
    const g = c.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.1)
    g.addColorStop(0, '#fff'); g.addColorStop(0.5, TINTS[n % 4]); g.addColorStop(1, '#6d8fa5'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r)
    c.rotate(spin); c.globalAlpha = 0.85
    for (const [a, col] of [[0, '#e8443f'], [2.1, '#2f7fd0'], [4.2, '#f0a92e']]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(r * 0.2, -r * 0.8, r * 0.9, -r * 0.7, r, -r * 0.1); c.bezierCurveTo(r * 0.7, -r * 0.4, r * 0.3, -r * 0.3, 0, 0); c.fillStyle = col; c.fill(); c.restore() }
    c.restore()
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.lineWidth = r * 0.17; c.strokeStyle = INK; c.stroke()
    c.beginPath(); c.ellipse(-r * 0.36, -r * 0.42, r * 0.26, r * 0.16, -0.7, 0, 7); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill()
    c.restore()
  }

  // s: k (0 to 1, how far a door has opened or a lever or flipper has swung), on, need (lights, 0 to 1), count, time
  function part(c, p, s) { c.save(); DRAW[p.t](c, p, { k: 0, on: 0, need: 0, btn: 0, count: 0, time: 0, ...s }); c.restore() }
  window.Draw = { part, marble, badge, GLASS, INK, BOARD, BRASS, SHINE, CREAM, DARK, TINTS, mix }
})()
