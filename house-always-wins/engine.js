// The maths behind each room. Nothing here touches the page, so it can be tested on its own.
(function (root) {
  const pick = (a) => a[Math.floor(Math.random() * a.length)]
  const flip = (p) => Math.random() < p
  const PAIRS = []
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) PAIRS.push([a, b])

  // Room 1: two hidden dice, one true answer, and a blow that is high if the total reaches T.
  const FACTS = {
    left: { ask: (k) => `Is the left one a ${k}?`, say: 'It is.', short: (k) => `the left die is a ${k}`, ok: (k) => ([a]) => a === k, ks: [1, 2, 3, 4, 5, 6] },
    some: { ask: (k) => `Is there a ${k} in there at all?`, say: 'At least one.', short: (k) => `at least one die is a ${k}`, ok: (k) => ([a, b]) => a === k || b === k, ks: [1, 2, 3, 4, 5, 6] },
    none: { ask: (k) => `Any ${k === 6 ? 'sixes' : k + 's'}?`, say: 'None.', short: (k) => `neither die is a ${k}`, ok: (k) => ([a, b]) => a !== k && b !== k, ks: [1, 2, 5, 6] },
    differ: { ask: () => 'Are they the same as each other?', say: 'They are not.', short: () => 'the dice don’t match', ok: () => ([a, b]) => a !== b, ks: [0] },
    odd: { ask: () => 'Is the total odd?', say: 'It is.', short: () => 'the total is odd', ok: () => ([a, b]) => (a + b) % 2 === 1, ks: [0] },
  }
  function coatOdds(kind, k, T) {
    const left = PAIRS.filter(FACTS[kind].ok(k))
    const high = left.filter(([a, b]) => a + b >= T).length
    return { left, high, n: left.length, p: high / left.length }
  }
  function coatRound(kinds) {
    for (;;) {
      const kind = pick(kinds), k = pick(FACTS[kind].ks), T = pick([6, 7, 8, 9])
      const o = coatOdds(kind, k, T)
      if (o.p < 0.2 || o.p > 0.8 || Math.abs(o.p - 0.5) < 0.04) continue
      return { kind, k, T, ...o, dice: pick(o.left), ask: FACTS[kind].ask(k), say: FACTS[kind].say, short: FACTS[kind].short(k) }
    }
  }

  // Room 2: is the trunk a mimic? `one in` prior, growl rates, and the noises heard so far.
  const NOISES = [[80, 20], [90, 30], [80, 40], [60, 20]]
  function trunkOdds(oneIn, [m, h], growls, quiets) {
    const mimic = (1 / oneIn) * (m / 100) ** growls * (1 - m / 100) ** quiets
    const honest = (1 - 1 / oneIn) * (h / 100) ** growls * (1 - h / 100) ** quiets
    return { mimic, honest, p: mimic / (mimic + honest) }
  }

  // Room 3: n doors, `shown` wrong ones opened. If the host knows, your first door keeps its 1/n.
  // If the doors blew open by chance, every door still shut is equally likely.
  function doorOdds(n, shown, knows) {
    const others = n - 1 - shown
    return knows ? { stay: 1 / n, swap: (n - 1) / n / others } : { stay: 1 / (n - shown), swap: 1 / (n - shown) }
  }

  // Room 4: records of two staircases, [reached the top, climbed], with a lamp and without.
  const MISLEAD = [
    { a: { lamp: [18, 20], dark: [32, 80] }, b: { lamp: [56, 80], dark: [4, 20] } },
    { a: { lamp: [27, 30], dark: [28, 70] }, b: { lamp: [56, 80], dark: [4, 20] } },
    { a: { lamp: [19, 20], dark: [36, 80] }, b: { lamp: [60, 80], dark: [5, 20] } },
  ]
  const DEPENDS = [
    { a: { lamp: [45, 50], dark: [10, 50] }, b: { lamp: [35, 50], dark: [25, 50] } },
    { a: { lamp: [76, 80], dark: [6, 20] }, b: { lamp: [24, 40], dark: [36, 60] } },
    { a: { lamp: [40, 50], dark: [20, 50] }, b: { lamp: [54, 60], dark: [8, 40] } },
  ]
  const total = (s) => [s.lamp[0] + s.dark[0], s.lamp[1] + s.dark[1]]
  const rate = ([x, n]) => x / n
  function stairs(list) {
    const t = pick(list)
    return flip(0.5) ? { left: t.a, right: t.b } : { left: t.b, right: t.a }
  }

  // Room 5: one goose in three is Abel, who pecks high more often than the twins.
  const GEESE = [[80, 30], [90, 40], [75, 25]]
  function gooseOdds([a, b], highs, lows) {
    const abel = (1 / 3) * (a / 100) ** highs * (1 - a / 100) ** lows
    const twin = (2 / 3) * (b / 100) ** highs * (1 - b / 100) ** lows
    const p = abel / (abel + twin)
    return { abel, twin, p, high: p * (a / 100) + (1 - p) * (b / 100) }
  }

  // Room 6: chance of getting from x chips to N before 0, staking up to s a go at even money.
  function ruin(x, N, p, s) {
    const r = (1 - p) / p
    if (s === 1) return p === 0.5 ? x / N : (1 - r ** x) / (1 - r ** N)
    const w = Array.from({ length: N + 1 }, (_, i) => i / N)
    for (let k = 0; k < 20000; k++) {
      let d = 0
      for (let i = 1; i < N; i++) {
        const b = Math.min(s, i, N - i), v = p * w[i + b] + (1 - p) * w[i - b]
        d = Math.max(d, Math.abs(v - w[i])); w[i] = v
      }
      if (d < 1e-13) break
    }
    return w[x]
  }
  function walk(x, N, p, s) {
    const path = [x]
    while (x > 0 && x < N) { const b = Math.min(s, x, N - x); x += flip(p) ? b : -b; path.push(x) }
    return path
  }

  const E = { pick, flip, PAIRS, FACTS, coatOdds, coatRound, NOISES, trunkOdds, doorOdds, MISLEAD, DEPENDS, total, rate, stairs, GEESE, gooseOdds, ruin, walk }
  if (typeof module !== 'undefined') module.exports = E
  else root.Engine = E
})(this)
