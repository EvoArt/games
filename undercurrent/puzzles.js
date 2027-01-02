// The sums behind each room. Nothing here draws anything, so it can be tested on its own.
(function (root) {
  const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
  const pick = (a) => a[int(0, a.length - 1)]
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]] } return a }
  const sum = (a) => a.reduce((s, v) => s + v, 0)
  const scale = (a) => { const s = sum(a); return s ? a.map((v) => v / s) : a }
  const best = (a) => a.indexOf(Math.max(...a))
  const draw = (w) => { let u = Math.random() * sum(w); for (let i = 0; i < w.length; i++) if ((u -= w[i]) < 0) return i; return w.reduce((m, v, i) => (v > 0 ? i : m), 0) }

  // ---------- Hidden Markov models. A[i][j] is the chance of i then j, and w[t][s] the chance of what was seen at t from state s. ----------
  const push = (f, A) => A[0].map((_, j) => sum(f.map((v, i) => v * A[i][j])))
  function forward(start, A, w) { const f = [start.map((v, s) => v * w[0][s])]; for (let t = 1; t < w.length; t++) f.push(push(f[t - 1], A).map((v, s) => v * w[t][s])); return f }
  function backward(A, w) { const b = [A.map(() => 1)]; for (let t = w.length - 1; t > 0; t--) b.unshift(A.map((row) => sum(row.map((a, j) => a * w[t][j] * b[0][j])))); return b }
  // Cheapest route, with costs added up. step(i, j) is Infinity where there is no pipe.
  function cheapest(cost, step) {
    const n = cost[0].length, total = [cost[0].slice()], from = [Array(n).fill(null)]
    for (let t = 1; t < cost.length; t++) {
      const ways = cost[t].map((c, j) => total[t - 1].map((v, i) => v + step(i, j) + c))
      from.push(ways.map((w) => w.indexOf(Math.min(...w)))); total.push(ways.map((w) => Math.min(...w)))
    }
    const end = total.at(-1).indexOf(Math.min(...total.at(-1))), path = [end]
    for (let t = cost.length - 1; t > 0; t--) path.unshift(from[t][path[0]])
    return { total, from, path, end }
  }
  // One whole route, drawn from the last season back to the first.
  function floatBack(f, A) { const x = [draw(f.at(-1))]; for (let t = f.length - 2; t >= 0; t--) x.unshift(draw(f[t].map((v, i) => v * A[i][x[0]]))); return x }

  // ---------- Pump house: a table of chances in quarters, over Well, Sick and Gone ----------
  function pump() { const a = int(1, 2), b = int(1, 2), c = int(0, 1); return { a, b, c, table: [[4 - a, a, 0], [c, 4 - b - c, b], [0, 0, 4]] } }

  // ---------- Mixing room: 64 buckets start in Well. What is in Sick after each season? ----------
  const MIXES = [[1, 1], [1, 2], [2, 1]]
  function mix([a, c] = pick(MIXES)) {
    const A = [[(4 - a) / 4, a / 4], [c / 4, (4 - c) / 4]], flow = [[64, 0]]
    for (let t = 0; t < 3; t++) flow.push(push(flow[t], A))
    return { a, c, A, flow }
  }

  // ---------- Sieve room: three seasons, one positive, one negative and one with no test ----------
  const TESTS = [[8, 1], [7, 1], [7, 2], [6, 2], [6, 1]]
  const plate = ({ se, fp }, s, o) => (o === '?' ? 10 : o === '+' ? (s ? se : fp) : s ? 10 - se : 10 - fp)
  function sieve() {
    const [se, fp] = pick(TESTS), q = { se, fp, seen: shuffle(['+', '−', '?']), plates: shuffle([10, se, 10 - se, fp, 10 - fp]) }
    return { ...q, f: forward([0.75, 0.25], [[0.75, 0.25], [0, 1]], q.seen.map((o) => [0, 1].map((s) => plate(q, s, o) / 10))) }
  }

  const posterior = ({ f }) => f[2][1] / (f[2][0] + f[2][1])

  // ---------- The long pipe: each sieve lets through a half, a quarter, an eighth or a sixteenth ----------
  const FLOAT = 6   // the smallest amount that can be read is a half, this many times over
  function thin() { for (;;) { const k = Array.from({ length: 6 }, () => int(1, 4)), s = sum(k); if (s >= 11 && s <= 20 && new Set(k).size > 2) return k } }
  // What each pump writes down, and where the water got too low to read, if it did.
  function pour(k, on) { const slate = []; let low = 0; for (let i = 0; i < k.length; i++) { low += k[i]; if (low > FLOAT) return { slate, lost: i, left: low }; if (on[i]) { slate.push(low); low = 0 } else slate.push(null) } return { slate, lost: -1, left: low } }

  // ---------- Burrows: three of them over four nights. Costs are halvings, so less is likelier. ----------
  // The ways out of a burrow come to less than 1, because it might sleep elsewhere. The rest of the chance is that.
  const stepper = ({ flat, slant }) => (i, j) => (i === j ? flat : Math.abs(i - j) === 1 ? slant : Infinity)
  function burrows() {
    for (;;) {
      const flat = int(1, 2), slant = int(3, 4), step = stepper({ flat, slant }), cost = Array.from({ length: 4 }, () => [0, 1, 2].map(() => int(0, 6)))
      const v = cheapest(cost, step)
      let clear = true
      for (let t = 1; t < 4; t++) for (let j = 0; j < 3; j++) { const w = [0, 1, 2].map((i) => v.total[t - 1][i] + step(i, j)).filter(isFinite).sort((a, b) => a - b); if (w[0] === w[1]) clear = false }
      if (new Set(v.total[3]).size < 3) clear = false
      if (!clear) continue
      // Always stepping to whatever is cheapest next has to go wrong, or there would be nothing to learn.
      let at = cost[0].indexOf(Math.min(...cost[0])), spent = cost[0][at]
      const greedy = [at]
      for (let t = 1; t < 4; t++) { const w = [0, 1, 2].map((j) => step(at, j) + cost[t][j]); at = w.indexOf(Math.min(...w)); spent += Math.min(...w); greedy.push(at) }
      if (spent <= Math.min(...v.total[3]) + 1) continue
      if (v.total.every((row, t) => row.indexOf(Math.min(...row)) === v.path[t])) continue
      return { flat, slant, cost, greedy, spent, ...v }
    }
  }

  // ---------- Lamps: what came before times what came after. No pipe joins burrows 1 and 3. ----------
  const DENS = [[0.5, 0.5, 0], [0.25, 0.5, 0.25], [0, 0.5, 0.5]]
  // What was seen each night, in fifths. Found by trying thousands: the likeliest burrow each night, strung together, is a walk nobody could make.
  const NIGHTS = ['411 215 234 052', '411 315 024 433', '114 512 505 512', '311 415 011 354', '113 313 202 530', '511 214 022 113', '315 411 512 115', '055 415 312 502', '235 313 522 240', '114 302 540 545', '113 412 552 341', '235 312 421 244', '225 312 403 452', '533 421 313 215', '403 054 213 512', '435 215 513 551']
  function lamps(nights = pick(NIGHTS)) {
    const w = nights.split(' ').map((r) => [...r].map((v) => v / 5)), f = forward([1 / 3, 1 / 3, 1 / 3], DENS, w), b = backward(DENS, w)
    const nine = (r) => r.map((v) => Math.round((9 * v) / Math.max(...r))), picks = f.map((r, t) => best(r.map((v, s) => v * b[t][s])))
    const route = cheapest(w.map((r) => r.map((x) => -Math.log2(x))), (i, j) => -Math.log2(DENS[i][j])).path
    return { w, f, b, F: f.map(nine), B: b.map(nine), pick: picks, jump: picks.findIndex((s, t) => t && DENS[picks[t - 1]][s] === 0), route }
  }

  // ---------- Duck: amounts of water going forward, then odds for floating back. Well, Sick, and Sick never gets better. ----------
  const gcd = (a, b) => (b ? gcd(b, a % b) : a)
  const lowest = ([a, b]) => { const g = gcd(a, b) || 1; return [a / g, b / g] }
  function duck() {
    for (;;) {
      const a = int(1, 3), f = Array.from({ length: 3 }, () => [int(1, 6), int(1, 6)]), A = [[(4 - a) / 4, a / 4], [0, 1]]
      const odds = [lowest(f[2]), lowest([f[1][0] * a, f[1][1] * 4]), [1, 0]]
      if (Math.max(...odds.flat()) > 9 || f[1][0] === f[1][1] || f[2][0] === f[2][1]) continue
      return { a, f, A, odds }
    }
  }

  // ---------- Sett: four badgers, four seasons, and one of them being worked out while the others hold still ----------
  function sett() {
    for (;;) {
      const x = Array.from({ length: 4 }, () => { const r = [int(0, 2) ? 0 : 1]; for (let t = 1; t < 4; t++) r.push(r[t - 1] ? (int(0, 4) ? 1 : 0) : int(0, 2) ? 0 : 1); return r }), me = int(0, 3)
      const others = [0, 1, 2].map((t) => x.reduce((s, r, i) => s + (i !== me && r[t]), 0)), touched = x.map((r, i) => i !== me && !r[1])
      const n = touched.filter(Boolean).length
      if (new Set(others).size < 2 || !x[me].slice(0, 3).includes(1) || x[me][1] || n < 1 || n > 2) continue
      return { x, me, others, touched }
    }
  }

  // ---------- Mill: count the chances there were to fall ill, and how many were taken ----------
  const counts = (x) => { let fell = 0, stayed = 0; for (const r of x) for (let t = 1; t < r.length; t++) if (!r[t - 1]) r[t] ? fell++ : stayed++; return { fell, stayed } }
  function mill() {
    for (;;) {
      const x = Array.from({ length: 3 }, () => { const r = [int(0, 5) ? 0 : 1]; for (let t = 1; t < 6; t++) r.push(r[t - 1] ? (int(0, 2) ? 1 : 0) : int(0, 2) ? 0 : 1); return r }), c = counts(x)
      if (c.fell < 2 || c.stayed < 3 || c.fell === c.stayed || !x.some((r) => !r[5]) || !x.some((r) => r.join('').includes('11'))) continue
      return { x, ...c }
    }
  }
  const beta = (a, b) => { const g = (k) => { let s = 0; for (let i = 0; i < k; i++) s -= Math.log(1 - Math.random()); return s }, u = g(a); return u / (u + g(b)) }
  // Badgers with a true chance of falling ill, seen only through a test. Then the two halves of a Gibbs sampler for that chance.
  function colony(rate = 0.25, n = 12, T = 8, se = 0.8, fp = 0.1) {
    const y = Array.from({ length: n }, () => { let s = 0; return Array.from({ length: T }, (_, t) => { if (t && !s && Math.random() < rate) s = 1; return Math.random() < (s ? se : fp) ? 1 : 0 }) })
    const w = y.map((r) => r.map((o) => (o ? [fp, se] : [1 - fp, 1 - se])))
    return { rate, y, paths: (p) => { const A = [[1 - p, p], [0, 1]]; return w.map((r) => floatBack(forward([1, 0], A, r), A)) }, draw: (x) => { const c = counts(x); return beta(1 + c.fell, 1 + c.stayed) } }
  }

  // ---------- Tree: four diggings. `q` is how often a dig finds the stripe when it is there, in quarters. ----------
  const SHAPES = [{ kids: [[0, 1], [2, 3], [4, 5]], at: [[72, 96], [168, 96], [120, 132]] }, { kids: [[0, 1], [4, 2], [5, 3]], at: [[72, 88], [108, 112], [150, 136]] }]
  const LOSE = 0.25, GAIN = 0.05, GROW = [[1 - GAIN, GAIN], [LOSE, 1 - LOSE]]   // without, with
  function tree() {
    const digs = shuffle([{ q: 4, found: false }, { q: int(1, 2), found: false }, { q: 3, found: true }, { q: int(2, 3), found: true }])
    return { ...pick(SHAPES), digs, weight: digs.map((d) => (d.found ? d.q : 4 - d.q)), up: digs.map((d) => [d.found ? 0 : 1, (d.found ? d.q : 4 - d.q) / 4]) }
  }
  const climb = (v) => GROW.map((row) => row[0] * v[0] + row[1] * v[1])
  // Every node's pair of numbers, tips first. The root is last.
  function prune(kids, up) { const v = up.map((u) => [...u]); for (const [a, b] of kids) { const l = climb(v[a]), r = climb(v[b]); v.push([l[0] * r[0], l[1] * r[1]]) } return v }
  const whole = (kids, up) => sum(prune(kids, up).at(-1)) / 2
  // Chance that a tip has the stripe, given everything dug up.
  const has = (kids, up, i) => whole(kids, up.map((u, j) => (j === i ? [0, u[1]] : u))) / whole(kids, up)

  // ---------- Waiting room: tanks in a row, each letting go of q quarters a season ----------
  const WAITS = [[2, 1], [3, 2], [2, 2], [4, 2], [3, 3]]
  const choose = (n, k) => { let v = 1; for (let i = 0; i < k; i++) v = (v * (n - i)) / (i + 1); return v }
  const waiting = (k, q, t) => (t < k ? 0 : choose(t - 1, k - 1) * (q / 4) ** k * (1 - q / 4) ** (t - k))
  const wait1 = (k, q) => { let t = 0; while (k) { t++; if (Math.random() < q / 4) k-- } return t }

  // ---------- The Undercurrent: six pools in a ring ----------
  const POOLS = 6, SPLASH = { '-1': 0.25, 0: 0.5, 1: 0.25 }
  const DRIFT = [{ '-1': 0.25, 0: 0.5, 1: 0.25 }, { '-1': 0.25, 0: 0.5, 1: 0.25 }, { 0: 0.25, 1: 0.5, 2: 0.25 }]
  const ring = (i) => ((i % POOLS) + POOLS) % POOLS
  const predict = (b, move) => b.map((_, j) => sum(Object.entries(move).map(([d, p]) => p * b[ring(j - d)])))
  const weigh = (b, seen) => (seen === null ? b : scale(b.map((v, i) => v * (SPLASH[i - seen] ?? SPLASH[i - seen + POOLS] ?? SPLASH[i - seen - POOLS] ?? 0))))
  const sendOff = (kernel, i) => { const k = Object.keys(kernel); return ring(i + +k[draw(Object.values(kernel))]) }

  const P = { NIGHTS, int, pick, shuffle, sum, scale, best, draw, push, forward, backward, cheapest, floatBack, pump, MIXES, mix, TESTS, plate, sieve, posterior, FLOAT, thin, pour, stepper, burrows, DENS, lamps, lowest, duck, sett, counts, mill, beta, colony, SHAPES, GROW, tree, climb, prune, whole, has, WAITS, waiting, wait1, POOLS, SPLASH, DRIFT, ring, predict, weigh, sendOff }
  if (typeof module !== 'undefined') module.exports = P
  else root.P = P
})(this)
