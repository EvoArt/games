// Finds every way to solve a level. It follows the marble, and only when it reaches an empty square
// does it decide what to put there, so parts the marble would never touch are never tried.
(function () {
  const E = typeof module !== 'undefined' ? require('./engine.js') : window.Engine

  function chipChoices(b) {
    const open = b.gates.map((g, n) => (g.kind ? -1 : n)).filter((n) => n >= 0)
    const out = [], seen = new Set()
    ;(function pick(k, left, got) {
      if (k === open.length) { const s = JSON.stringify(got); if (!seen.has(s)) { seen.add(s); out.push({ ...got }) } return }
      left.forEach((c, j) => {
        if (E.GATES[c].inputs === b.gates[open[k]].in.length) pick(k + 1, left.filter((_, m) => m !== j), { ...got, [open[k]]: c })
      })
    })(0, b.chips, {})
    return out
  }

  // { solutions: [{ placed, chips, parts }], par, done }. `done` is false if it gave up early.
  function solve(b, { most = 500, budget = 3e6 } = {}) {
    const solutions = []
    let work = 0, done = true
    const left = {}
    for (const c of b.tray) left[c] = (left[c] || 0) + 1
    const choices = []
    for (const c of Object.keys(left)) (/[<>]$/.test(c) ? [c.slice(0, -1) + '>', c.slice(0, -1) + '<'] : [c]).forEach((as) => choices.push([c, as]))
    const total = b.drops.length

    for (const chips of chipChoices(b)) {
      const parts = b.fixed.slice(), set = b.fixed.map((p) => !!p), placed = {}
      const memo = {}
      const lit = (src) => (memo[src] !== undefined ? memo[src] : (memo[src] = E.lights(b, src, chips)))
      const go = (m, x, y, going, src, tips, filled, steps) => {
        for (;;) {
          if (solutions.length >= most || ++work > budget) { done = false; return }
          if (x < 0 || x >= b.w || y >= b.h || steps++ > 300) return
          const i = y * b.w + x
          if (!set[i]) {
            set[i] = true
            go(m, x, y, going, src, tips, filled, steps)
            for (const [c, as] of choices) if (left[c]) {
              left[c]--; parts[i] = E.part(as); placed[i] = as
              go(m, x, y, going, src, tips, filled, steps)
              left[c]++; parts[i] = null; delete placed[i]
            }
            set[i] = false
            return
          }
          const p = parts[i]
          const r = E.pass(b, p, going, src, lit(src), tips.includes(i), lit)
          if (r.stop) return
          if (r.cup) {
            const n = filled.filter((q) => q === i).length
            if (n >= p.n) return
            filled = [...filled, i]
            if (++m === total) {
              if (b.cups.reduce((s, c) => s + b.fixed[c].n, 0) === total) solutions.push({ placed: { ...placed }, chips, parts: Object.keys(placed).length })
              return
            }
            x = b.drops[m]; y = 0; going = 'D'; steps = 0
            continue
          }
          if (r.src !== undefined) src = r.src
          if (r.tip) tips = tips.includes(i) ? tips.filter((q) => q !== i) : [...tips, i]
          if (r.warp) { x = b.twin[i] % b.w; y = Math.floor(b.twin[i] / b.w) }
          x += E.DX[r.out]; y += E.DY[r.out]; going = r.out
        }
      }
      go(0, b.drops[0], 0, 'D', b.start, [], [], 0)
    }
    return { solutions, par: Math.min(...solutions.map((s) => s.parts)), done, work }
  }

  const api = { solve }
  if (typeof module !== 'undefined') module.exports = api
  else window.Solver = api
})()
