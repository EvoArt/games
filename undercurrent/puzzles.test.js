// node --test
const test = require('node:test'), assert = require('node:assert/strict')
const P = require('./puzzles.js')
const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`)
const routes = (n, T) => (T ? routes(n, T - 1).flatMap((r) => Array.from({ length: n }, (_, s) => [...r, s])) : [[]])
const chance = (x, start, A, w) => x.reduce((p, s, t) => p * (t ? A[x[t - 1]][s] : start[s]) * w[t][s], 1)
const many = (n, f) => { for (let i = 0; i < n; i++) f(i) }

test('forward, backward and the cheapest route agree with listing every route', () => many(60, () => {
  const n = P.int(2, 3), T = P.int(2, 5), start = P.scale(Array.from({ length: n }, Math.random)), A = Array.from({ length: n }, () => P.scale(Array.from({ length: n }, Math.random))), w = Array.from({ length: T }, () => Array.from({ length: n }, Math.random))
  const all = routes(n, T).map((x) => ({ x, p: chance(x, start, A, w) })), f = P.forward(start, A, w), b = P.backward(A, w), total = P.sum(all.map((r) => r.p))
  near(P.sum(f[T - 1]), total)
  for (let t = 0; t < T; t++) for (let s = 0; s < n; s++) near(f[t][s] * b[t][s], P.sum(all.filter((r) => r.x[t] === s).map((r) => r.p)))
  const v = P.cheapest(w.map((r, t) => r.map((x, s) => -Math.log(x) - (t ? 0 : Math.log(start[s])))), (i, j) => -Math.log(A[i][j]))
  assert.deepEqual(v.path, all.reduce((m, r) => (r.p > m.p ? r : m)).x)
}))
test('floating back gives whole routes as often as it should', () => {
  const A = [[0.7, 0.3], [0, 1]], w = [[0.9, 0.2], [0.1, 0.8], [0.9, 0.2], [0.1, 0.8]], start = [0.8, 0.2], f = P.forward(start, A, w), got = {}, N = 200000
  many(N, () => { const k = P.floatBack(f, A).join(''); got[k] = (got[k] ?? 0) + 1 })
  const total = P.sum(f[3])
  for (const x of routes(2, 4)) near((got[x.join('')] ?? 0) / N, chance(x, start, A, w) / total, 0.006)
})
test('pump: every row is a full tank and the last one never empties', () => many(300, () => { const { table } = P.pump(); for (const r of table) { assert.equal(P.sum(r), 4); assert.ok(r.every((v) => v >= 0)) } assert.deepEqual(table[2], [0, 0, 4]) }))
test('mix: whole buckets in two digits, and the same as adding up every route', () => {
  for (const m of P.MIXES) { const { flow, A } = P.mix(m); for (let t = 1; t < 4; t++) { const s = flow[t][1]; assert.ok(Number.isInteger(s) && s > 9 && s < 64); near(64 * P.sum(routes(2, t).map((x) => [0, ...x]).filter((x) => x.at(-1) === 1).map((x) => x.reduce((p, v, i) => (i ? p * A[x[i - 1]][v] : 1), 1))), s) } }
})
test('sieve: the right plates are told apart', () => many(300, () => { const s = P.sieve(); assert.equal(new Set(s.plates).size, 5); assert.ok(!s.plates.includes(0)); for (const o of s.seen) for (const x of [0, 1]) assert.ok(s.plates.includes(P.plate(s, x, o))) }))
test('long pipe: no pumps loses the water, all of them never do, and the slate adds up', () => many(2000, () => {
  const k = P.thin(), all = P.pour(k, Array(6).fill(true)), none = P.pour(k, Array(6).fill(false))
  assert.equal(all.lost, -1); assert.equal(P.sum(all.slate), P.sum(k)); assert.ok(none.lost >= 0); assert.ok(P.sum(k) > 9 && P.sum(k) < 21)
}))
test('sieve: the buckets on show give the same percentage as the exact sum', () => many(300, () => { const s = P.sieve(), b = s.f[2].map((v) => Math.round(v * 10000)); assert.equal(Math.round(100 * b[1] / (b[0] + b[1])), Math.round(100 * P.posterior(s))) }))
test('burrows: the chances out of each burrow come to at most 1', () => many(300, () => { const b = P.burrows(), step = P.stepper(b); for (const i of [0, 1, 2]) assert.ok(P.sum([0, 1, 2].map((j) => 2 ** -step(i, j))) <= 1) }))
test('burrows: no ties, and being greedy costs more', () => many(300, () => {
  const b = P.burrows(), step = P.stepper(b), price = (x) => P.sum(x.map((s, t) => b.cost[t][s] + (t ? step(x[t - 1], s) : 0))), all = routes(3, 4).map(price)
  assert.equal(price(b.path), Math.min(...all)); assert.equal(all.filter((c) => c === price(b.path)).length, 1); assert.ok(price(b.greedy) > price(b.path)); assert.ok(Math.max(...b.total[3]) < 60)
}))
test('lamps: the numbers on the floor give the true answer, which no badger could walk', () => P.NIGHTS.forEach((nights) => {
  const l = P.lamps(nights), all = routes(3, 4).map((x) => ({ x, p: chance(x, [1 / 3, 1 / 3, 1 / 3], P.DENS, l.w) }))
  l.pick.forEach((s, t) => { const m = [0, 1, 2].map((k) => P.sum(all.filter((r) => r.x[t] === k).map((r) => r.p))); assert.equal(P.best(m), s); assert.equal(P.best(l.F[t].map((v, k) => v * l.B[t][k])), s) })
  assert.ok(l.jump > 0 && l.F.some((r, t) => P.best(r) !== l.pick[t]))
  assert.equal(chance(l.pick, [1, 1, 1], P.DENS, l.w), 0); assert.ok(chance(l.route, [1, 1, 1], P.DENS, l.w) > 0)
}))
test('duck: the odds fit on the stones and differ from the water alone', () => many(500, () => { const d = P.duck(); for (const o of d.odds) assert.ok(o.every((v) => Number.isInteger(v) && v >= 0 && v < 10)); near(d.odds[1][0] * d.f[1][1] * d.A[1][1], d.odds[1][1] * d.f[1][0] * d.A[0][1]); assert.notDeepEqual(d.odds[1], P.lowest(d.f[1])) }))
test('sett: counting yourself gives the wrong answer', () => many(500, () => { const s = P.sett(); assert.notDeepEqual(s.others, [0, 1, 2].map((t) => P.sum(s.x.map((r) => r[t])))); assert.ok(!s.touched[s.me]) }))
// The chance of everybody's history, changed in one place. Only the badgers the room names have a different next step.
test('sett: only the well ones have a different next step', () => many(200, () => {
  const s = P.sett(), step = (x, i, t) => { const k = P.sum(x.map((r, j) => (j !== i ? r[t] : 0))), p = x[i][t] ? 0.2 : 0.1 + 0.2 * k; return x[i][t + 1] === (x[i][t] ? 0 : 1) ? p : 1 - p }
  const y = s.x.map((r) => [...r]); y[s.me][1] = 1 - y[s.me][1]
  for (let i = 0; i < 4; i++) if (i !== s.me) assert.equal(Math.abs(step(s.x, i, 1) - step(y, i, 1)) > 1e-12, s.touched[i])
}))
test('mill: the counts fit on a stone, and the sampler finds the rate', () => {
  many(500, () => { const m = P.mill(); assert.ok(m.fell < 10 && m.stayed < 15) })
  let s = 0, n = 0
  many(40, () => { const c = P.colony(0.25, 40); let p = 0.9; for (let i = 0; i < 120; i++) { p = c.draw(c.paths(p)); if (i >= 20) { s += p; n++ } } })
  near(s / n, 0.25, 0.02)
})
test('tree: pruning agrees with adding up every ancestor, and sums to one over every digging', () => {
  for (const { kids } of P.SHAPES) {
    const list = (up) => P.sum(routes(2, 7).map((z) => 0.5 * P.sum([1]) * kids.reduce((p, [a, b], i) => p * P.GROW[z[4 + i]][z[a]] * P.GROW[z[4 + i]][z[b]], 1) * up.reduce((p, u, i) => p * u[z[i]], 1)))
    many(30, () => { const t = P.tree(); near(P.whole(kids, t.up), list(t.up)); t.digs.forEach((d, i) => d.found && near(P.has(kids, t.up, i), 1)) })
    let all = 0
    const q = [0.5, 1, 0.25, 0.75]
    for (const o of routes(2, 4)) all += P.whole(kids, o.map((f, i) => (f ? [0, q[i]] : [1, 1 - q[i]])))
    near(all, 1)
  }
})
test('waiting room: the curve is what the tanks do', () => { for (const [k, q] of P.WAITS) { let m = 0; const N = 60000, h = {}; many(N, () => { const t = P.wait1(k, q); m += t; h[t] = (h[t] ?? 0) + 1 }); near(m / N, (4 * k) / q, 0.08); for (let t = 1; t < 9; t++) near((h[t] ?? 0) / N, P.waiting(k, q, t), 0.01) } assert.equal(new Set(P.WAITS.map(String)).size, P.WAITS.length) })
test('undercurrent: following the sums beats following the bubbles, in every phase', () => {
  for (const [phase, move] of P.DRIFT.entries()) {
    const run = (clever) => { let hit = 0, hurt = 0, x = 0, b = Array(6).fill(1 / 6); const N = 30000
      many(N, () => {
        x = P.sendOff(move, x); b = P.predict(b, move)
        const seen = phase === 2 && Math.random() < 0.34 ? null : P.sendOff(P.SPLASH, x); b = P.weigh(b, seen); near(P.sum(b), 1, 1e-6)
        const order = clever ? [0, 1, 2, 3, 4, 5].sort((i, j) => b[j] - b[i]) : seen === null ? P.shuffle([0, 1, 2, 3, 4, 5]) : [seen, ...P.shuffle([0, 1, 2, 3, 4, 5].filter((i) => i !== seen))]
        const down = order.slice(0, 2), me = order[5]; if (down.includes(x)) hit++; if (me === x) hurt++
        b = down.includes(x) || me === x ? b.map((_, i) => +(i === x)) : P.scale(b.map((v, i) => (down.includes(i) || i === me ? 0 : v)))
      }); return [hit / N, hurt / N] }
    const [a, b] = [run(true), run(false)]
    console.log(`phase ${phase}: sums hit ${a[0].toFixed(2)} hurt ${a[1].toFixed(3)}, bubbles hit ${b[0].toFixed(2)} hurt ${b[1].toFixed(3)}`)
    assert.ok(a[0] > b[0] + 0.05 && a[1] < 0.03)
  }
})
