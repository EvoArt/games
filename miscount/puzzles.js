// The counting and the chances behind each room. Nothing here draws anything, so it can be tested on its own.
(function (root) {
  const pick = (a) => a[Math.floor(Math.random() * a.length)]
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  const perm = (n, k) => { let v = 1; for (let i = 0; i < k; i++) v *= n - i; return v }
  const choose = (n, k) => perm(n, k) / perm(k, k)

  // Garden: a small one to walk, a big one to count.
  const GARDENS = [[4, 3], [5, 2], [4, 2], [5, 3], [6, 2]]
  // Barracks: crews of k from n, which the Miscount's book lists in every order.
  const CREWS = [[5, 3], [6, 3], [7, 2], [6, 4], [7, 3], [8, 2]]

  // Party: chance that k guests with random birthdays among d days include a match.
  const match = (d, k) => 1 - perm(d, Math.min(k, d + 1)) / d ** Math.min(k, d + 1)
  const smallest = (d) => { let k = 1; while (match(d, k) <= 0.5) k++; return k }

  // Lamps: each lights a rectangle of a 9 by 5 floor. Counts are for the stones lit by every lamp in a set.
  const COLS = 9, ROWS = 5
  function lamps(n) {
    for (;;) {
      const boxes = Array.from({ length: n }, () => { const w = 3 + Math.floor(Math.random() * 4), h = 2 + Math.floor(Math.random() * 3); return { x: Math.floor(Math.random() * (COLS - w + 1)), y: Math.floor(Math.random() * (ROWS - h + 1)), w, h } })
      const f = { boxes, in: (i, x, y) => { const b = boxes[i]; return x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h } }
      const cells = []
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) cells.push([x, y])
      f.all = (set) => cells.filter(([x, y]) => set.every((i) => f.in(i, x, y))).length
      f.any = cells.filter(([x, y]) => boxes.some((_, i) => f.in(i, x, y))).length
      f.singles = boxes.reduce((s, _, i) => s + f.all([i]), 0)
      const twos = n === 2 ? [[0, 1]] : [[0, 1], [0, 2], [1, 2]]
      f.pairs = twos.reduce((s, t) => s + f.all(t), 0)
      f.triple = n === 3 ? f.all([0, 1, 2]) : 0
      if (twos.every((t) => f.all(t) >= 2) && (n === 2 || f.triple >= 1) && f.any < COLS * ROWS && twos.every(([a, b]) => f.all([a, b]) < Math.min(f.all([a]), f.all([b])))) return f
    }
  }

  // The last fight: 36 squares, one for each roll of the red and white dice, and what he reads off them.
  const RULES = [
    { name: 'the total', f: (a, b) => a + b },
    { name: 'the difference', f: (a, b) => Math.abs(a - b) },
    { name: 'the bigger one', f: (a, b) => Math.max(a, b) },
  ]
  const squares = (rule, v) => { let n = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) n += RULES[rule].f(a, b) === v; return n }

  // Gaming room. The board pays `back` coins for each one staked on a total. One price is too kind; the rest are too mean.
  const MEAN = { 1: 30, 2: 15, 3: 10, 4: 8, 5: 6, 6: 5 }, KIND = { 1: 42, 2: 21, 3: 14, 4: 11, 5: 9, 6: 7 }
  function board() {
    // Not on the rarest totals, where even a good price can lose for hundreds of goes.
    const good = 4 + Math.floor(Math.random() * 7)
    return Object.fromEntries(Array.from({ length: 11 }, (_, i) => { const t = i + 2, w = squares(0, t); return [t, (t === good ? KIND : MEAN)[w]] }))
  }
  // What one coin on a total brings back on average.
  const worth = (b, t) => (squares(0, t) / 36) * b[t]
  // The jar: two balls drawn without putting the first back. Even money on same or different.
  const differ = (r, g) => (2 * r * g) / ((r + g) * (r + g - 1))
  function jar() { for (;;) { const r = 2 + Math.floor(Math.random() * 8), g = 2 + Math.floor(Math.random() * 8); if (Math.abs(differ(r, g) - 0.5) >= 0.03) return [r, g] } }

  const P = { board, worth, differ, jar, pick, shuffle, perm, choose, GARDENS, CREWS, match, smallest, COLS, ROWS, lamps, RULES, squares }
  if (typeof module !== 'undefined') module.exports = P
  else root.P = P
})(this)
