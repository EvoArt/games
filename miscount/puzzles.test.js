// node --test
const test = require('node:test'), assert = require('node:assert/strict')
const P = require('./puzzles.js')
const walks = (a, b) => (a && b ? walks(a - 1, b) + walks(a, b - 1) : 1)
const subsets = (n, k) => { let c = 0; for (let m = 0; m < 2 ** n; m++) c += m.toString(2).split('1').length - 1 === k; return c }

test('garden: the formula agrees with walking every route', () => {
  assert.equal(walks(2, 2), 6)
  for (const [a, b] of P.GARDENS) { assert.equal(P.choose(a + b, b), walks(a, b)); assert.ok(walks(a, b) < 100) }
})
test('barracks: the formula agrees with listing the crews', () => {
  for (const [n, k] of P.CREWS) { assert.equal(P.choose(n, k), subsets(n, k)); assert.ok(P.choose(n, k) < 100 && P.perm(n, k) !== P.choose(n, k)) }
})
test('party: the chance agrees with throwing parties, and the smallest size is right', () => {
  for (const d of [7, 12]) for (const k of [2, 3, 4, 5, 6]) {
    let m = 0
    for (let i = 0; i < 200000; i++) m += new Set(Array.from({ length: k }, () => Math.floor(Math.random() * d))).size < k
    assert.ok(Math.abs(m / 200000 - P.match(d, k)) < 0.006, `${d} ${k}`)
  }
  assert.deepEqual([P.smallest(7), P.smallest(12), P.smallest(365)], [4, 5, 23])
  assert.equal(P.match(7, 9), 1)
})
test('lamps: add the singles, take off the pairs, put back the triple', () => {
  for (const n of [2, 3]) for (let i = 0; i < 3000; i++) { const f = P.lamps(n); assert.equal(f.any, f.singles - f.pairs + f.triple); assert.ok(f.any > 5 && f.any < 45 && f.singles !== f.any) }
})
test('dice: the likeliest squares are the ones the hints name', () => {
  assert.equal(P.squares(0, 7), 6); assert.equal(P.squares(1, 1), 10); assert.equal(P.squares(2, 6), 11)
  for (const [r, best, lo, hi] of [[0, 7, 2, 12], [1, 1, 0, 5], [2, 6, 1, 6]]) {
    let sum = 0
    for (let v = lo; v <= hi; v++) { sum += P.squares(r, v); if (v !== best) assert.ok(P.squares(r, v) < P.squares(r, best)) }
    assert.equal(sum, 36)
  }
})
test('gaming room: one good price on every board, and the jar agrees with drawing from it', () => {
  const seen = new Set()
  for (let i = 0; i < 2000; i++) {
    const b = P.board(), good = Object.keys(b).filter((t) => P.worth(b, +t) > 1)
    assert.equal(good.length, 1); seen.add(good[0])
    for (const t of Object.keys(b)) { const w = P.worth(b, +t); assert.ok(w > 1.1 ? w < 1.3 : w < 0.9, t + ' is worth ' + w) }
  }
  assert.equal(seen.size, 7)
  for (const [r, g] of [[3, 3], [9, 2], [6, 4], [2, 5]]) {
    let d = 0
    for (let i = 0; i < 200000; i++) { const n = r + g, a = Math.floor(Math.random() * n); let c = Math.floor(Math.random() * (n - 1)); if (c >= a) c++; d += (a < r) !== (c < r) }
    assert.ok(Math.abs(d / 200000 - P.differ(r, g)) < 0.006)
    assert.equal(P.differ(r, g) > 0.5, (r - g) ** 2 < r + g) // the short cut given in the last hint
  }
})
