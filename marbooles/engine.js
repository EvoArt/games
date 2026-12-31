// The rules: what a marble does in each square, and what the switches do. No drawing here.
// Works in the browser (window.Engine) and in Node (require).
(function () {
  const COLOURS = ['r', 'b', 'g', 'v'] // red, blue, green, violet. A set of lights is a bit mask in this order.
  const bit = (c) => 1 << COLOURS.indexOf(c)
  const DOWN = 'D', RIGHT = 'R', LEFT = 'L'
  const DX = { D: 0, R: 1, L: -1 }, DY = { D: 1, R: 0, L: 0 }

  const GATES = {
    not: { inputs: 1, f: (a) => !a },
    and: { inputs: 2, f: (a, b) => a && b },
    or: { inputs: 2, f: (a, b) => a || b },
    nand: { inputs: 2, f: (a, b) => !(a && b) },
    nor: { inputs: 2, f: (a, b) => !(a || b) },
    xor: { inputs: 2, f: (a, b) => a !== b },
  }

  // Codes used in levels.js. A capital D or F is in its usual position, a small one is the other way round.
  //   .  empty      #  wall        >  <  ramp to the right or left     =  pipe     +  crossing
  //   Lr lever (flips red)         Lr&b lever that works only while blue is on     M  master lever
  //   Dr trapdoor, open while red is on (dr: shut while red is on)
  //   Fr flipper, leans left while red is off and right while it is on (fr: the other way)
  //   Br pipe with a red button inside, which works like a lever
  //   Sr turning pipe: flat while red is off, upright while it is on (sr: the other way)
  //   Sr*b> the same with a blue button in the middle. Sr-b> has the button at one end, the end that swings down.
  //         > means the right-hand end swings down, < the left-hand end
  //   T> T< tipper, tips over after each marble     O1 tunnel (they come in pairs)     U U2 cup for 1 or 2 marbles
  const cache = {}
  function part(code) {
    if (cache[code]) return cache[code]
    const k = code[0]
    let p
    if (code === '#') p = { t: 'wall' }
    else if (code === '>' || code === '<') p = { t: 'ramp', right: code === '>' }
    else if (code === '=') p = { t: 'pipe' }
    else if (code === '+') p = { t: 'cross' }
    else if (code === 'M') p = { t: 'master' }
    else if (k === 'L') p = { t: 'lever', c: code[1], needs: code[2] === '&' ? code[3] : null }
    else if (k === 'D' || k === 'd') p = { t: 'door', c: code[1], inv: k === 'd' }
    else if (k === 'F' || k === 'f') p = { t: 'flipper', c: code[1], inv: k === 'f' }
    else if (k === 'B') p = { t: 'button', btn: code[1] }
    else if (k === 'S' || k === 's') p = { t: 'turner', c: code[1], inv: k === 's', at: code[2] === '*' ? 'middle' : code[2] === '-' ? 'end' : null, btn: code[2] ? code[3] : null, right: code[4] !== '<' }
    else if (k === 'T') p = { t: 'tipper', right: code[1] === '>' }
    else if (k === 'O') p = { t: 'tunnel', id: code.slice(1) }
    else if (k === 'U') p = { t: 'cup', n: +(code[1] || 1) }
    if (!p || (p.c && !COLOURS.includes(p.c)) || (p.needs && !COLOURS.includes(p.needs)) || (p.btn && !COLOURS.includes(p.btn))) throw new Error('Unknown part ' + code)
    p.code = code
    return (cache[code] = Object.freeze(p))
  }

  // Reads a level from levels.js once, into squares numbered along each row.
  function read(level) {
    const rows = level.map.trim().split('\n').map((l) => l.trim().split(/\s+/))
    const w = rows[0].length, h = rows.length
    if (rows.some((r) => r.length !== w)) throw new Error(level.name + ': rows are not the same length')
    const fixed = rows.flat().map((c) => (c === '.' ? null : part(c)))
    const twin = {}
    fixed.forEach((p, i) => { if (p && p.t === 'tunnel') twin[i] = fixed.findIndex((q, j) => j !== i && q && q.t === 'tunnel' && q.id === p.id) })
    const gates = (level.gates || []).map((g) => { const [ins, out, kind] = g.split(/\s*->\s*|\s*:\s*/); return { in: ins.split(''), out, kind: kind === '?' ? null : kind } })
    const driven = gates.reduce((m, g) => m | bit(g.out), 0)
    const used = new Set()
    const note = (p) => { if (p && p.c) used.add(p.c); if (p && p.needs) used.add(p.needs); if (p && p.btn) used.add(p.btn) }
    const tray = (level.tray || '').split(/\s+/).filter(Boolean)
    fixed.forEach(note); tray.map(part).forEach(note)
    gates.forEach((g) => { g.in.forEach((c) => used.add(c)); used.add(g.out) })
    const colours = COLOURS.filter((c) => used.has(c))
    return {
      level, w, h, fixed, twin, gates, driven, colours, tray,
      chips: (level.chips || '').split(/\s+/).filter(Boolean),
      drops: level.drops.map((x) => x - 1),
      start: [...(level.on || '')].reduce((m, c) => m | bit(c), 0),
      sources: colours.reduce((m, c) => m | bit(c), 0) & ~driven,
      cups: fixed.map((p, i) => (p && p.t === 'cup' ? i : -1)).filter((i) => i >= 0),
    }
  }

  // Which lights are on, once every gate has worked out its answer. An empty socket gives off.
  function lights(b, src, chips) {
    let on = src & ~b.driven
    b.gates.forEach((g, n) => {
      const kind = g.kind || (chips && chips[n])
      if (kind && GATES[kind].f(...g.in.map((c) => !!(on & bit(c))))) on |= bit(g.out)
    })
    return on
  }

  const leansRight = (p, on, tipped) =>
    p.t === 'flipper' ? !!(on & bit(p.c)) !== p.inv : p.t === 'tipper' ? p.right !== tipped : p.right
  const isOpen = (p, on) => !!(on & bit(p.c)) !== p.inv

  const isUpright = (p, on) => !!(on & bit(p.c)) !== p.inv

  // One marble enters one square. Gives the way it leaves, or why it stops, and anything it changes.
  // `lit` says which lights would be on after a change, for a pipe that turns with the marble inside.
  function pass(b, p, going, src, on, tipped, lit) {
    if (!p) return { out: DOWN }
    switch (p.t) {
      case 'wall': return { stop: 'wall' }
      case 'ramp': case 'flipper': case 'tipper': {
        const right = leansRight(p, on, tipped)
        const tip = p.t === 'tipper'
        if (going === DOWN) return { out: right ? RIGHT : LEFT, tip }
        // Behind the ramp it drops underneath. Against the slope it rolls back.
        if ((going === RIGHT) === right) return { out: DOWN }
        return { out: right ? RIGHT : LEFT, back: true, tip }
      }
      case 'pipe': return going === DOWN ? { stop: 'pipe' } : { out: going }
      case 'cross': return { out: going }
      case 'door': return isOpen(p, on) ? { out: DOWN } : going === DOWN ? { stop: 'door' } : { out: going }
      case 'lever': {
        const works = !p.needs || !!(on & bit(p.needs))
        return { out: DOWN, src: works ? src ^ bit(p.c) : src, dud: !works }
      }
      case 'button': return going === DOWN ? { stop: 'pipe' } : { out: going, src: src ^ bit(p.btn) }
      case 'turner': {
        const up = isUpright(p, on), low = p.right ? RIGHT : LEFT
        if (up !== (going === DOWN)) return { stop: up ? 'side' : 'pipe' }
        if (!p.btn) return { out: going }
        const next = src ^ bit(p.btn), turns = isUpright(p, lit(next)) !== up
        // A button at the far end is only reached on the way out, so the marble gets away before the pipe turns.
        const far = p.at === 'end' && (up || going === low)
        if (!turns) return { out: going, src: next, held: true }
        if (far) return { out: going, src: next, far }
        return { out: up ? low : DOWN, src: next, caught: true }
      }
      case 'master': return { out: DOWN, src: src ^ b.sources }
      case 'tunnel': return { out: DOWN, warp: true }
      case 'cup': return { cup: true }
    }
  }

  // Drops every marble in turn. `placed` maps a square to a part code, `chips` a socket to a gate.
  // `steps` is everything that happened, for the view to act out.
  function run(b, placed, chips) {
    const parts = b.fixed.map((p, i) => p || (placed && placed[i] ? part(placed[i]) : null))
    let src = b.start
    const tips = new Set(), filled = {}, marbles = []
    for (const col of b.drops) {
      const steps = [], seen = new Set()
      marbles.push(steps)
      let x = col, y = 0, going = DOWN
      const end = (why, extra) => ({ ok: false, why, marble: marbles.length - 1, marbles, src, ...extra })
      for (;;) {
        const i = y * b.w + x, p = parts[i]
        const key = i + going + src + ',' + [...tips].sort()
        if (seen.has(key)) return end('loop', { at: i })
        seen.add(key)
        const on = lights(b, src, chips)
        const r = pass(b, p, going, src, on, tips.has(i), (s) => lights(b, s, chips))
        const step = { i, going, out: r.out, back: !!r.back, caught: !!r.caught, held: !!r.held, far: !!r.far, stop: r.stop, dud: !!r.dud, on }
        steps.push(step)
        if (r.stop) return end(r.stop, { at: i, part: p })
        if (r.cup) {
          filled[i] = (filled[i] || 0) + 1
          if (filled[i] > p.n) return end('full', { at: i })
          step.cup = true
          break
        }
        if (r.src !== undefined) src = r.src
        if (r.tip) { tips.has(i) ? tips.delete(i) : tips.add(i); step.tip = true }
        step.after = lights(b, src, chips)
        if (r.warp) { step.to = b.twin[i]; x = step.to % b.w; y = Math.floor(step.to / b.w) }
        x += DX[r.out]; y += DY[r.out]; going = r.out
        if (x < 0 || x >= b.w || y >= b.h) return end('out', { at: i, going })
      }
    }
    return { ok: b.cups.every((i) => filled[i] === part(b.fixed[i].code).n), why: 'home', marbles, src }
  }

  const api = { COLOURS, GATES, bit, part, read, lights, leansRight, isOpen, isUpright, pass, run, DX, DY }
  if (typeof module !== 'undefined') module.exports = api
  else window.Engine = api
})()
