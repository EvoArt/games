// The sums and the made-up numbers. Each puzzle is a function that returns its numbers, with the right settings in `ans`.
;(function (root) {
  const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = (a) => a[int(0, a.length - 1)], sum = (a) => a.reduce((s, v) => s + v, 0)
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]] } return a }
  const r2 = (v, d = 2) => +v.toFixed(d), same = (a, b, e = 1e-9) => Math.abs(a - b) < e, whole = (v, step = 1) => same(v / step, Math.round(v / step), 1e-7)
  const until = (f) => { for (let i = 0; i < 200000; i++) { const v = f(); if (v) return v } throw Error('no puzzle found') }
  const keyed = (name, list) => Object.fromEntries(list.map((v, i) => [name + i, v]))
  // n parts of `total`, each at least `least`
  const parts = (n, total, least = 1) => { const p = Array(n).fill(least); for (let k = total - n * least; k > 0; k--) p[int(0, n - 1)]++; return p }

  // ---------- Distributions ----------
  const phi = (x, m = 0, s = 1) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI))
  // P(Z > x), good to many digits however far out x is
  function above(x) {
    if (x < 0) return 1 - above(-x)
    if (x < 2.5) { let t = x, s = x; for (let k = 1; k < 80; k++) { t *= (x * x) / (2 * k + 1); s += t } return 0.5 - phi(x) * s }
    let c = 0; for (let k = 80; k > 0; k--) c = k / (x + c)
    return phi(x) / (x + c)
  }
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random())
  const lgamma = (z) => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953]; let y = z, s = 1.000000000190015; for (const k of c) s += k / ++y; return -(z + 5.5) + (z + 0.5) * Math.log(z + 5.5) + Math.log((2.5066282746310005 * s) / z) }
  const student = (x, df, m = 0, s = 1) => Math.exp(lgamma((df + 1) / 2) - lgamma(df / 2)) / (Math.sqrt(df * Math.PI) * s) * (1 + ((x - m) / s) ** 2 / df) ** (-(df + 1) / 2)
  // A repeatable source of chance, so that moving a slider changes the answer only because of the slider
  const seeded = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const area = (f, a, b, n = 4000) => { const h = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h); return s * h }
  const ess = (w) => sum(w) ** 2 / sum(w.map((v) => v * v))
  // What a captain would write in the log after these draws: the estimate, its standard error and the effective sample size
  function report(fw, w) { const n = fw.length, m = sum(fw) / n; let v = 0, s1 = 0, s2 = 0, top = 0; for (let i = 0; i < n; i++) { v += (fw[i] - m) ** 2; s1 += w[i]; s2 += w[i] ** 2; top = Math.max(top, w[i]) } const se = Math.sqrt(v / (n - 1) / n); return { est: m, se, rel: m ? se / m : Infinity, ess: (s1 * s1) / s2, mean: s1 / n, top: top / s1, hits: fw.filter((x) => x).length, n } }

  // ========== Home waters: the primer ==========
  function crates() { const trips = shuffle([2, 3, 4, 5]).slice(0, 3), loads = trips.map(() => int(2, 8)); return { trips, piles: trips.map((t, i) => t * loads[i]), ans: keyed('l', loads) } }
  function ratios() { const g = until(() => { const total = pick([5, 10, 20]), g = parts(4, total); return new Set(g).size > 1 && g }), t = sum(g); return { g, ans: keyed('b', g.map((v) => (100 * v) / t)) } }
  const CHAINS = [{ b: 1.1, k: 50, opts: ['1.1', '6', '55', '117'], ans: '117' }, { b: 1.2, k: 30, opts: ['1.2', '7', '36', '237'], ans: '237' }, { b: 0.9, k: 50, opts: ['0.9', '0.45', '0.18', '0.005'], ans: '0.005' }, { b: 0.8, k: 20, opts: ['0.8', '0.4', '0.16', '0.01'], ans: '0.01' }]
  const chain = () => { const c = pick(CHAINS); return { ...c, opts: shuffle(c.opts), ans: { a: c.ans } } }

  const over = (k, n) => { let s = 0; for (let i = 1; i <= n; i++) s += (i / n) ** k / n; return s }
  const slabs = () => { const k = pick([2, 3]); let n = 2; while (over(k, n) - 1 / (k + 1) >= 0.02) n++; return { k, need: n, opts: ['1/2', '1/3', '1/4', '1/5'], ans: { n: n + 4, a: '1/' + (k + 1) } } }
  const height = () => { const w = pick([0.5, 0.25, 0.2, 0.4, 2, 4]); return { w, ans: { h: 1 / w } } }
  const TAILS = [
    { t: '1/x', fin: false, f: (x) => 1 / x, A: (b) => Math.log(b) }, { t: '1/√x', fin: false, f: (x) => x ** -0.5, A: (b) => 2 * (Math.sqrt(b) - 1) }, { t: '1/x<sup>0.9</sup>', fin: false, f: (x) => x ** -0.9, A: (b) => 10 * (b ** 0.1 - 1) },
    { t: '1/x²', fin: true, f: (x) => x ** -2, A: (b) => 1 - 1 / b }, { t: '1/x<sup>1.5</sup>', fin: true, f: (x) => x ** -1.5, A: (b) => 2 * (1 - 1 / Math.sqrt(b)) }, { t: 'e<sup>−x</sup>', fin: true, f: (x) => Math.exp(-x), A: (b) => Math.exp(-1) - Math.exp(-b) }, { t: 'x³e<sup>−x</sup>', fin: true, f: (x) => x ** 3 * Math.exp(-x), A: (b) => 16 * Math.exp(-1) - Math.exp(-b) * (b > 700 ? 0 : b ** 3 + 3 * b * b + 6 * b + 6) },
  ]
  const tails = () => { const list = until(() => { const l = shuffle(TAILS.map((_, i) => i)).slice(0, 4), n = l.filter((i) => TAILS[i].fin).length; return n > 1 && n < 4 && l }); return { list, ans: keyed('t', list.map((i) => TAILS[i].fin)) } }

  function fulcrum() { return until(() => { const p = parts(7, 10, 0).map((v) => v / 10), m = sum(p.map((v, i) => v * i)); return Math.abs(m - 3) > 0.4 && p.filter((v) => v).length > 3 && !same(m, p.indexOf(Math.max(...p)), 0.15) && { p, ans: { x: r2(m, 1) } } }) }
  function worth() { return until(() => { const p = parts(5, 10).map((v) => v / 10), f = shuffle([0, 0, int(2, 6), int(5, 12), int(10, 30)]), m = sum(p.map((v, i) => v * f[i])); return whole(m) && m > 1 && m < 15 && { p, f, ans: { m: Math.round(m) } } }) }
  function steadier() { const n = pick([50, 100, 200]), k = pick([2, 3, 4, 5, 10]), e = pick([0.6, 1.2, 6, 12]); return { n, k, e, goal: r2(e / k, 3), opts: shuffle([n * k, n * k * k, n * 2 * k + n, n * k * k * k]).map(String), ans: { a: String(n * k * k) } } }

  function strip() { const p = until(() => { const q = parts(4, 20, 2).map((v) => v / 20); return Math.max(...q) < 0.6 && q }), edges = p.map((_, i) => sum(p.slice(0, i + 1))), us = []; while (us.length < 3) { const u = int(3, 97) / 100; if (edges.every((e) => Math.abs(e - u) > 0.02) && us.every((v) => Math.abs(v - u) > 0.1)) us.push(u) } return { p, us, ans: keyed('u', us.map((u) => edges.findIndex((e) => u < e))) } }
  const CASTS = [25, 100, 400, 1600, 6400], halfwidth = (s, n) => (2 * s) / Math.sqrt(n)
  function sure() { const s = pick([0.5, 0.4, 0.3]), i = int(1, 3), goal = r2(halfwidth(s, CASTS[i]) * 1.15, 3); return { s, p: { 0.5: 0.5, 0.4: 0.2, 0.3: 0.1 }[s], goal, ans: { a: String(CASTS[i]) } } }
  function empty() { const N = pick([500, 1000, 2000, 5000]); return { N, opts: [N, 10 * N, 100 * N, 1000 * N].map(String), ans: { a: String(100 * N) } } }

  // ========== Deep water: Owen, chapter 9 ==========
  // 9.1 Weights
  function grounds() { return until(() => { const q = parts(4, 10).map((v) => v / 10), w = q.map(() => pick([0.5, 1, 1.5, 2, 3, 4])), p = q.map((v, i) => v * w[i]); return same(sum(p), 1) && new Set(w).size > 2 && { q, w, p: p.map((v) => r2(v)), ans: keyed('w', w) } }) }
  function haul() { return until(() => { const g = grounds(), f = g.q.map(() => int(1, 12)), at = Array.from({ length: 4 }, () => int(0, 3)), m = sum(at.map((i) => f[i] * g.w[i])) / 4; return whole(m) && new Set(at).size > 2 && m < 25 && !same(m, sum(at.map((i) => f[i])) / 4, 0.4) && { ...g, f, at, ans: { m: Math.round(m) } } }) }
  const covers = ({ p, f, q }) => p.every((v, i) => v * f[i] === 0 || q[i] > 0)
  function allowed() {
    const make = (kind) => until(() => { const p = parts(5, 10, 0).map((v) => v / 10), f = p.map(() => pick([0, 1, 2, 4])), q = parts(5, 10, 0).map((v) => v / 10), c = { p, f, q }, gap = q.some((v, i) => !v && (p[i] || f[i])); return p.filter((v) => v).length > 2 && f.filter((v) => v).length > 1 && gap && covers(c) === kind && c })
    const cards = shuffle([make(true), make(false), make(true), make(false)].slice(0, 4))
    return { cards, ans: keyed('t', cards.map(covers)) }
  }
  // 9.1 Spread, the best net, light tails
  const spread = (f, p, q) => { const m = sum(f.map((v, i) => v * p[i])); let s = 0; for (let i = 0; i < f.length; i++) { const a = f[i] * p[i]; if (a) { if (!q[i]) return Infinity; s += (a * a) / q[i] } } return Math.sqrt(Math.max(0, s - m * m)) }
  function shape() { return until(() => { const p = parts(5, 20).map((v) => v / 20), f = shuffle([0, int(1, 4), int(3, 9), int(8, 20), int(15, 40)]), a = p.map((v, i) => v * f[i]), m = sum(a), top = Math.max(...a); return spread(f, p, p) > 0.9 * m && Math.min(...a.filter((v) => v)) / top > 0.08 && { p, f, m, plain: spread(f, p, p), ans: keyed('b', a.map((v) => Math.round((90 * v) / top))) } }) }
  const gain = (c, t) => { const m = above(c); return (m * (1 - m)) / (Math.exp(t * t) * above(c + t) - m * m) }
  function slide() { const c = pick([3, 3.5, 4]); let best = 0; for (let t = 0; t < 70; t++) if (gain(c, t / 10) > gain(c, best)) best = t / 10; return { c, best, goal: 0.9 * gain(c, best), ans: { t: best } } }
  function narrow() { const v = pick([1, 2, 4]), nets = shuffle([pick([0.2, 0.3]), 0.45, pick([0.55, 0.65]), pick([0.8, 1.5])]).map((k) => r2(k * v)); return { v, nets, ans: keyed('t', nets.map((s) => s > v / 2)) } }
  // 9.2 Self-normalised
  function nameless() { return until(() => { const w = Array.from({ length: 4 }, () => int(1, 6)), f = w.map(() => int(0, 12)), m = sum(w.map((v, i) => v * f[i])) / sum(w); return whole(m) && m > 0 && !same(m, sum(f) / 4, 0.3) && new Set(w).size > 2 && { w, f, ans: { m: Math.round(m) } } }) }
  const WHICH = [
    { t: 'Ballast sat on the slide rule. You know the chances only up to a constant.', a: 'self', why: 'The constant is on the top and the bottom, so it cancels.' },
    { t: 'You skip a ground where there are fish, but none of them are worth anything.', a: 'plain', why: 'The plain sum never needed that ground. Dividing by the total weight does, because that total stands in for every fish.' },
    { t: 'You want the chance of something rare, and you know both chances exactly.', a: 'plain', why: 'A good net makes f × w nearly the same every time. Dividing by the total weight brings back some noise.' },
    { t: 'It’s a posterior. Nobody has ever worked out the bottom of Bayes’ rule.', a: 'self', why: 'You only have the chances up to a constant, so divide by the total weight.' },
    { t: 'Every fish is worth exactly 3, and you’d like the answer to be exactly 3.', a: 'self', why: 'A weighted average of threes is 3. The plain sum gives 3 × the average weight, which wobbles.' },
  ]
  const which = () => { const list = until(() => { const l = shuffle(WHICH.map((_, i) => i)).slice(0, 4); return l.some((i) => WHICH[i].a === 'plain') && l }); return { list, ans: keyed('s', list.map((i) => WHICH[i].a)) } }
  const selfSpread = (m, s) => m * (1 - m) * Math.sqrt(1 / s + 1 / (1 - s)), plainSpread = (m, s) => m * Math.sqrt((1 - s) / s)
  const half = () => ({ m: pick([0.01, 0.02, 0.05]), ans: { s: 0.5 } })
  // 9.3 Diagnostics
  function voters() { return until(() => { const w = Array.from({ length: int(4, 6) }, () => pick([1, 1, 1, 2, 2, 3, 4, 5, 6])).sort((a, b) => b - a), e = ess(w); return whole(e, 0.5) && e < w.length - 0.4 && { w, ans: { e } } }) }
  const TWELVE = [[3, 3, 3, 3], [4, 4, 2, 2], [6, 2, 2, 2], [6, 4, 1, 1], [8, 2, 1, 1], [9, 1, 1, 1]]
  const order = () => { const sets = shuffle(TWELVE).slice(0, 4).map(shuffle), rank = [0, 1, 2, 3].sort((a, b) => ess(sets[b]) - ess(sets[a])); return { sets, ans: { o: rank } } }
  const LOGS = [
    { want: 'chance of a fish beyond 4 on either side', rows: ['10,000 casts', 'Effective size 9,870', 'Every cast landed between −3.9 and 3.8'], ok: false, why: 'The weights are lovely and even, because the net never went anywhere difficult. It saw no fish that count.' },
    { want: 'chance of a fish beyond 4', rows: ['10,000 casts, centred on 4', 'Effective size 4', 'Half the casts counted. Error 2% of the answer'], ok: true, why: 'The uneven weights belong to fish that don’t count. The effective size knows nothing about what you’re asking. The error does.' },
    { want: 'average length', rows: ['5,000 casts', 'Effective size 7', 'One fish has 38% of all the weight'], ok: false, why: 'That isn’t an average of 5,000 fish. It’s mostly one fish.' },
    { want: 'average length', rows: ['8,000 casts', 'Effective size 5,100', 'Average weight 1.004. Fish from every ground'], ok: true, why: 'Even weights, an average weight near 1, and nowhere missed. That’s as good as a log gets.' },
    { want: 'average length', rows: ['5,000 casts', 'Effective size 4,200', 'Average weight 0.52'], ok: false, why: 'Weights should average 1. Half of the sea is missing from that log.' },
    { want: 'chance of a fish beyond 4 on either side', rows: ['10,000 casts, all centred on +4', 'Error 2% of the answer', 'No fish from the left at all'], ok: false, why: 'The error can only speak for what was caught. It’s 2% of half the answer.' },
  ]
  const logs = () => { const list = until(() => { const l = shuffle(LOGS.map((_, i) => i)).slice(0, 4); return l.some((i) => LOGS[i].ok) && l }); return { list, ans: keyed('t', list.map((i) => LOGS[i].ok)) } }
  // 9.4 A project that runs late. Jobs are in an order that respects the arrows.
  const JOBS = ['Scrape', 'Paint', 'Nets', 'Engine', 'Rigging', 'Stores', 'Trials'], BEFORE = [[], [0], [0], [0], [1, 2], [3], [4, 5]]
  function finish(t) { const e = []; for (let j = 0; j < t.length; j++) { let s = 0; for (const i of BEFORE[j]) if (e[i] > s) s = e[i]; e[j] = s + t[j] } return e }
  function longest(t) { const e = finish(t), way = [t.length - 1]; while (BEFORE[way[0]].length) way.unshift(BEFORE[way[0]].reduce((a, b) => (e[b] > e[a] ? b : a))); return way }
  const routes = [[0, 1, 4, 6], [0, 2, 4, 6], [0, 3, 5, 6]]
  function yard(margin = 1) { return until(() => { const t = JOBS.map(() => int(1, 6)), l = routes.map((r) => sum(r.map((j) => t[j]))).sort((a, b) => b - a); return l[0] - l[1] >= margin && t }) }
  const critical = () => { const t = yard(); return { t, ans: { j: longest(t) } } }
  // Common random numbers: the same unit times are stretched by whatever the multipliers are.
  function late({ t, due, seed }, k, n = 10000) {
    const u = seeded(seed), fw = [], w = [], x = Array(t.length)
    for (let i = 0; i < n; i++) { let l = 0; for (let j = 0; j < t.length; j++) { const e = -Math.log(1 - u()); x[j] = e * t[j] * k[j]; l += Math.log(k[j]) - e * (k[j] - 1) } const v = Math.exp(l); w.push(v); fw.push(finish(x)[6] > due ? v : 0) }
    return report(fw, w)
  }
  function slow() { return until(() => { const t = yard(3), way = longest(t), d = { t, way, due: 4 * sum(way.map((j) => t[j])), seed: int(1, 1e9) }, on = JOBS.map((_, j) => (way.includes(j) ? 4 : 1)), good = late(d, on), all = late(d, JOBS.map(() => 4)); return good.rel < 0.065 && all.rel > 0.1 && { ...d, goal: 0.075, ans: keyed('k', on) } }) }
  const PCT = { 0.5: '61%', 1: '37%', 1.5: '22%', 2: '14%', 3: '5%' }
  function known() { const m = pick([2, 4, 6]), r = pick([0.5, 1, 1.5, 2, 3]), due = pick([50, 60, 70]); return { m, r, due, s: due - r * m, over: due + int(1, 9), opts: ['0%', '5%', '14%', '22%', '37%', '61%', '100%'], ans: { a: PCT[r], b: '100%' } } }
  // 9.5 Acceptance-rejection
  function cover() { return until(() => { const q = parts(5, 20, 2).map((v) => v / 20), p = parts(5, 20).map((v) => v / 20), c = Math.max(...p.map((v, i) => v / q[i])); return whole(c, 0.25) && c > 1.3 && c < 4 && { p, q, ans: { c } } }) }
  function keep() { const c = pick([1.5, 2, 2.5, 4, 5]), k = pick([20, 40, 60, 80]); return { c, n: c * k, ans: { k } } }
  const KEEP = [
    { t: 'Weighing a fish takes a second. Gutting and grading it takes an hour.', a: 'back', why: 'Throw back the doubtful ones before the slow job, and only grade fish that count fully.' },
    { t: 'You can’t find any c that covers p everywhere, but the weights behave well enough.', a: 'weigh', why: 'No lid, no throwing back. Weights only need a finite spread.' },
    { t: 'The buyer wants a crate of ordinary fish with no weights written on them.', a: 'back', why: 'The fish you keep are an honest sample from p, all counting the same.' },
    { t: 'Everything is quick, and you want the steadiest answer from the casts you’ve made.', a: 'weigh', why: 'Every fish tells you something, so don’t throw any of it away.' },
  ]
  const weighOrBack = () => { const list = shuffle(KEEP.map((_, i) => i)); return { list, ans: keyed('s', list.map((i) => KEEP[i].a)) } }
  // 9.6 Tilting
  const square = () => { const t = int(2, 6); return { t, ans: { a: t, b: (t * t) / 2 } } }
  const choose = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return c }
  const binomial = (n, p) => Array.from({ length: n + 1 }, (_, k) => choose(n, k) * p ** k * (1 - p) ** (n - k))
  const tilt = (p, t) => { const m = p.map((v, k) => v * Math.exp(t * k)), s = sum(m); return m.map((v) => v / s) }, mean = (p) => sum(p.map((v, k) => v * k))
  function deck() { const p = pick([0.1, 0.2, 0.3]), k = pick([5, 6, 7, 8]), t = Math.log((k / (10 - k)) * ((1 - p) / p)); return { p, k, ans: { t: Math.round(t * 20) / 20 } } }
  const ODDS = [[0.1, 0.5], [0.2, 0.5], [0.25, 0.5], [0.05, 0.5], [0.2, 0.8], [0.25, 0.75]]
  const odds = () => { const [p, q] = pick(ODDS); return { p, q, ans: { m: Math.round((q / (1 - q)) * ((1 - p) / p)) } } }
  // 9.7 Peaks: the curve is x^a exp(-bx), which peaks at a/b with curvature -b²/a
  const HILLS = [[9, 3], [16, 4], [4, 1], [9, 1.5], [16, 2], [4, 2]]
  const hill = () => { const [a, b] = pick(HILLS); return { a, b, top: a / b, sd: Math.sqrt(a) / b } }
  const summit = () => { const h = hill(); return { ...h, ans: { x: h.top } } }
  const bell = () => { const h = hill(); return { ...h, ans: { s: h.sd } } }
  const slope = ({ a, b }, x) => a / x - b, hillPdf = ({ a, b }, x) => (x <= 0 ? 0 : Math.exp(a * Math.log(x) - b * x + (a + 1) * Math.log(b) - lgamma(a + 1)))
  const NETS = { same: (h, x) => phi(x, h.top, h.sd), thin: (h, x) => phi(x, h.top, h.sd / 2), fat: (h, x) => student(x, 4, h.top, h.sd), off: (h, x) => student(x, 4, h.top + 5 * h.sd, h.sd) }
  const fat = () => ({ ...hill(), nets: shuffle(Object.keys(NETS)), ans: { a: 'fat' } })
  // 9.8 and 9.9 Processes that stop
  function hurry() { const p = pick([0.1, 0.2, 0.3, 0.5]), lim = 1 - (1 - p) ** 2, list = shuffle([(p + lim) / 2, lim - 0.02, lim + 0.04, Math.min(0.95, lim + 0.2)]).map((v) => r2(v)); return { p, lim, list, ans: keyed('t', list.map((s) => s < lim)) } }
  // Chance of reaching +b before -a, and the second moment of the weights when the up-chance is u instead of p
  function exit(up, down, a, b) { const n = a + b, v = Array(n + 1).fill(0); v[n] = 1; for (let k = 0; k < 20000; k++) { let d = 0; for (let i = 1; i < n; i++) { const x = up * v[i + 1] + down * v[i - 1]; d = Math.max(d, Math.abs(x - v[i])); v[i] = x } if (v[a] > 1e12) return Infinity; if (d < 1e-15) break } return v[a] }
  const walkRel = (d, u, n = 1000) => { const m = exit(d.p, 1 - d.p, d.a, d.b), s = exit((d.p * d.p) / u, (1 - d.p) ** 2 / (1 - u), d.a, d.b); return Math.sqrt(Math.max(0, s / (m * m) - 1) / n) }
  const swap = () => { const p = pick([0.3, 0.35, 0.4]); return { p, a: 3, b: int(5, 6), ans: { u: r2(1 - p) } } }
  function walk(d, u, rnd = Math.random) { const s = [0]; let w = 1; while (s.at(-1) > -d.a && s.at(-1) < d.b) { const up = rnd() < u; w *= up ? d.p / u : (1 - d.p) / (1 - u); s.push(s.at(-1) + (up ? 1 : -1)) } return { s, w, won: s.at(-1) >= d.b } }
  const SWAPS = [[0.4, 2, 3], [0.25, 1, 3], [0.2, 1, 4]]
  const frac = (n, d) => `${n}/${d.toLocaleString('en-GB')}`
  function wins() { return until(() => { const [p, n, d] = pick(SWAPS), b = pick([2, 3, 4]), a = b === 3 ? 2 : 3, ans = frac(n ** b, d ** b), out = { p, n, d, a, b, opts: shuffle([ans, frac(n ** a, d ** a), frac(n, d * b), frac(n ** (a + b), d ** (a + b))]), ans: { a: ans } }; return new Set(out.opts).size === 4 && out }) }
  // 9.11 and 9.12 Mixtures. Fish count beyond c on the right or beyond e on the left.
  function shoals() { const [c, e] = pick([[3, 3.4], [3.2, 3], [3.5, 3.1], [3, 3]]); return { c, e, truth: above(c) + above(e), seed: int(1, 1e9), goal: 0.03, ans: { m0: c, m1: -e } } }
  const counts = (d, x) => x > d.c || x < -d.e
  function twoNets(d, m, n = 10000) { const u = seeded(d.seed), fw = [], w = [], xs = []; for (let i = 0; i < n; i++) { const z = Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()), x = z + m[i % 2], v = phi(x) / (0.5 * phi(x, m[0]) + 0.5 * phi(x, m[1])); xs.push(x); w.push(v); fw.push(counts(d, x) ? v : 0) } return { ...report(fw, w), xs, left: xs.filter((x) => x < -d.e).length, right: xs.filter((x) => x > d.c).length } }
  function whose() { return until(() => { const s = pick([[0.5, 0.5], [0.75, 0.25], [0.2, 0.8]]), q = [int(1, 9) / 10, int(1, 9) / 10], den = s[0] * q[0] + s[1] * q[1], w = pick([0.5, 1, 1.5, 2, 2.5, 3]), p = w * den; return whole(p, 0.05) && p < 1 && q[0] !== q[1] && Math.abs(p / q[0] - w) > 0.2 && Math.abs(p / q[1] - w) > 0.2 && { s, q, p: r2(p), from: int(0, 1), ans: { w } } }) }
  const lid = () => { const c = pick([2, 4, 5, 10, 20]); return { c, ans: { a: 100 / c } } }
  // 9.10 and 9.13
  function lean() { return until(() => { const b = pick([-3, -2, 2, 3]), a = b < 0 ? int(7, 9) : int(2, 4), w = Array.from({ length: 30 }, () => 0.15 + 1.7 * Math.random()), y = w.map((v) => a + b * v + 0.45 * gauss()), mw = sum(w) / 30, my = sum(y) / 30, fit = sum(w.map((v, i) => (v - mw) * (y[i] - my))) / sum(w.map((v) => (v - mw) ** 2)); return Math.abs(mw - 1) > 0.08 && Math.min(...y) > 0.2 && Math.abs(fit - b) < 0.4 && { w, y, truth: a + b, fit, ans: { b: Math.round(fit * 10) / 10 } } }) }
  const leftover = (d, b) => { const e = d.y.map((v, i) => v - b * (d.w[i] - 1)), m = sum(e) / e.length; return { est: m, se: Math.sqrt(sum(e.map((v) => (v - m) ** 2)) / (e.length - 1) / e.length) } }
  function ledger() { return until(() => { const p = parts(5, 10).map((v) => v / 10), f = shuffle([int(2, 9), int(5, 20), -int(2, 9), -int(4, 15), 0]), c = sum(p.map((v, i) => v * Math.max(f[i], 0))), e = sum(p.map((v, i) => v * Math.max(-f[i], 0))); return whole(c, 0.5) && whole(e, 0.5) && c !== e && { p, f, ans: { c: r2(c, 1), d: r2(e, 1) } } }) }
  // 9.14 What if?
  function season() { return until(() => { const old = pick([[0.5, 0.4, 0.1], [0.4, 0.4, 0.2], [0.2, 0.5, 0.3], [0.5, 0.25, 0.25]]), now = parts(3, 20, 2).map((v) => v / 20), w = now.map((v, i) => v / old[i]), n = old.map((v) => 20 * v), f = [int(1, 8), int(1, 12), int(4, 20)], m = sum(n.map((k, i) => k * w[i] * f[i])) / 20; return w.every((v) => whole(v, 0.1)) && new Set(w.map((v) => r2(v))).size > 2 && whole(m) && { old, now, n, f, ans: { m: Math.round(m) } } }) }
  const stretch = () => { const keep = pick([0.5, 0.1, 0.05, 0.01]); return { keep, ans: { t: Math.floor(Math.sqrt(-Math.log(keep)) * 100) / 100 } } }
  function crowd() { return until(() => { const r = pick([0.95, 0.9, 0.8, 0.7, 0.5]), low = pick([0.1, 0.05, 0.01]), x = Math.log(low) / Math.log(r), d = Math.floor(x); return x - d > 0.1 && x - d < 0.9 && d < 50 && { r, low, ans: { d } } }) }

  // ========== The Tail. An ordinary night is a bell curve round the harbour. It has two haunts, each a long way out. ==========
  const WINDS = ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east']
  function hunt() { const i = int(0, 7), j = (i + pick([3, 4, 5])) % 8, c = shuffle([3.9, 4.1]); return { at: [i, j].map((k, n) => { const a = (k * Math.PI) / 4 + (Math.random() - 0.5) * 0.3; return { wind: WINDS[k], u: [Math.cos(a), Math.sin(a)], c: c[n] } }), truth: above(3.9) + above(4.1) } }
  const seen = (d, x, y) => d.at.findIndex((h) => x * h.u[0] + y * h.u[1] > h.c)
  // nets: [{x, y, s, k}] with k its share of the casts, in any units. Share `safe` of them goes to the plain net.
  function trip(d, nets, n, rnd = Math.random) {
    const all = nets.filter((t) => t.k > 0), tot = sum(all.map((t) => t.k)), fish = [], z = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())
    for (let i = 0; i < n; i++) {
      let u = rnd() * tot, t = all[0]; for (const o of all) { t = o; if ((u -= o.k) < 0) break }
      const x = t.x + t.s * z(), y = t.y + t.s * z(), q = sum(all.map((o) => (o.k / tot) * phi(x, o.x, o.s) * phi(y, o.y, o.s)))
      fish.push({ x, y, w: (phi(x) * phi(y)) / q, at: seen(d, x, y) })
    }
    return { ...report(fish.map((f) => (f.at < 0 ? 0 : f.w)), fish.map((f) => f.w)), fish, by: d.at.map((_, k) => fish.filter((f) => f.at === k).length) }
  }

  const P = { int, pick, sum, shuffle, whole, same, r2, phi, above, gauss, student, lgamma, seeded, area, ess, report, crates, ratios, CHAINS, chain, over, slabs, height, TAILS, tails, fulcrum, worth, steadier, strip, CASTS, halfwidth, sure, empty, grounds, haul, covers, allowed, spread, shape, gain, slide, narrow, nameless, WHICH, which, selfSpread, plainSpread, half, voters, TWELVE, order, LOGS, logs, JOBS, BEFORE, routes, finish, longest, critical, late, slow, known, cover, keep, KEEP, weighOrBack, square, binomial, tilt, mean, deck, odds, hill, summit, bell, slope, hillPdf, NETS, fat, hurry, exit, walkRel, swap, walk, wins, shoals, counts, twoNets, whose, lid, lean, leftover, ledger, season, stretch, crowd, hunt, seen, trip }
  if (typeof module !== 'undefined') module.exports = P
  else root.P = P
})(this)
