// node --test : checks every formula against a simulation that plays the room out from its rules.
const test = require('node:test'), assert = require('node:assert/strict')
const E = require('./engine.js')
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) < tol, `${msg}: ${a} against ${b}`)
const die = () => 1 + Math.floor(Math.random() * 6)
const N = 400000

test('coat: the odds match rolling two dice and keeping the rolls that fit the answer', () => {
  for (const [kind, k, T] of [['left', 5, 8], ['some', 4, 8], ['some', 3, 7], ['none', 6, 7], ['differ', 0, 8], ['odd', 0, 8]]) {
    let n = 0, h = 0
    for (let i = 0; i < N; i++) { const a = die(), b = die(); if (E.FACTS[kind].ok(k)([a, b])) { n++; h += a + b >= T } }
    near(E.coatOdds(kind, k, T).p, h / n, 0.012, kind)
  }
  assert.deepEqual([E.coatOdds('some', 4, 8).high, E.coatOdds('some', 4, 8).n], [5, 11])
  assert.deepEqual([E.coatOdds('some', 3, 7).high, E.coatOdds('some', 3, 7).n], [6, 11])
})
test('coat: every round has a better side, and its dice fit the answer', () => {
  for (const kinds of [['left'], ['some'], ['none', 'differ', 'odd']]) for (let i = 0; i < 2000; i++) {
    const r = E.coatRound(kinds)
    assert.ok(Math.abs(r.p - 0.5) >= 0.04 && E.FACTS[r.kind].ok(r.k)(r.dice))
  }
})
test('trunks: the odds match a store room full of them', () => {
  for (const [one, noise, g, q] of [[10, [80, 20], 1, 0], [2, [90, 30], 1, 1], [4, [80, 40], 2, 0], [4, [60, 20], 0, 1]]) {
    let n = 0, m = 0
    for (let i = 0; i < N; i++) {
      const mimic = Math.random() < 1 / one, p = noise[mimic ? 0 : 1] / 100
      let ok = true
      for (let j = 0; j < g + q; j++) if (Math.random() < p !== j < g) ok = false
      if (ok) { n++; m += mimic }
    }
    near(E.trunkOdds(one, noise, g, q).p, m / n, 0.02, `one in ${one}`)
  }
})
test('doors: a host who knows, and a draught that does not', () => {
  for (const [n, shown] of [[3, 1], [4, 1], [5, 3], [6, 4]]) for (const knows of [true, false]) {
    let games = 0, stay = 0, swap = 0
    for (let i = 0; i < N; i++) {
      const prize = Math.floor(Math.random() * n), mine = 0
      let rest = [...Array(n).keys()].filter((d) => d !== mine && !(knows && d === prize))
      rest.sort(() => 0); for (let j = rest.length - 1; j > 0; j--) { const r = Math.floor(Math.random() * (j + 1)); [rest[j], rest[r]] = [rest[r], rest[j]] }
      const open = rest.slice(0, shown)
      if (open.includes(prize)) continue
      games++; stay += prize === mine
      const shut = [...Array(n).keys()].filter((d) => d !== mine && !open.includes(d))
      swap += shut[Math.floor(Math.random() * shut.length)] === prize
    }
    const o = E.doorOdds(n, shown, knows)
    near(o.stay, stay / games, 0.01, `stay ${n} ${knows}`); near(o.swap, swap / games, 0.01, `swap ${n} ${knows}`)
  }
})
test('stairs: the misleading plates mislead, and whole numbers of people climb', () => {
  for (const { a, b } of E.MISLEAD) {
    assert.ok(E.rate(a.lamp) > E.rate(b.lamp) && E.rate(a.dark) > E.rate(b.dark))
    assert.ok(E.rate(E.total(a)) < E.rate(E.total(b)))
  }
  for (const { a, b } of E.DEPENDS) assert.ok((E.rate(a.lamp) - E.rate(b.lamp)) * (E.rate(a.dark) - E.rate(b.dark)) < 0)
  for (const { a, b } of [...E.MISLEAD, ...E.DEPENDS]) for (const s of [a, b]) {
    assert.equal(E.total(s)[1], 100)
    assert.ok(Math.abs(E.rate(a.dark) - E.rate(b.dark)) >= 0.1)
  }
})
test('geese: the next peck and the name', () => {
  for (const g of E.GEESE) for (const [hi, lo] of [[0, 0], [1, 0], [2, 1], [1, 3]]) {
    let n = 0, abel = 0, high = 0
    for (let i = 0; i < N; i++) {
      const is = Math.random() < 1 / 3, p = g[is ? 0 : 1] / 100
      let ok = true
      for (let j = 0; j < hi + lo; j++) if (Math.random() < p !== j < hi) ok = false
      if (ok) { n++; abel += is; high += Math.random() < p }
    }
    const o = E.gooseOdds(g, hi, lo)
    near(o.p, abel / n, 0.025, 'name'); near(o.high, high / n, 0.025, 'next')
  }
})
test('table: the formula, the solver and playing it out agree', () => {
  for (const [x, N, p] of [[20, 40, 0.45], [20, 80, 0.55], [10, 40, 0.55]]) for (const s of [1, 5, x]) {
    let win = 0
    const games = s === 1 ? 6000 : 30000
    for (let i = 0; i < games; i++) win += E.walk(x, N, p, s).at(-1) === N
    near(E.ruin(x, N, p, s), win / games, 0.02, `x=${x} N=${N} p=${p} s=${s}`)
  }
  // The two lessons hold for any number of chips a player can bring.
  for (let c = 10; c <= 80; c++) {
    assert.ok(E.ruin(c, 2 * c, 0.45, c) > E.ruin(c, 2 * c, 0.45, 5) && E.ruin(c, 2 * c, 0.45, 5) > E.ruin(c, 2 * c, 0.45, 1))
    assert.ok(E.ruin(c, 4 * c, 0.55, c) < E.ruin(c, 4 * c, 0.55, 5) && E.ruin(c, 4 * c, 0.55, 5) < E.ruin(c, 4 * c, 0.55, 1))
  }
})
