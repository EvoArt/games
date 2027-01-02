// The sixteen ports, and The Tail. Each puzzle says how to make its numbers, how it looks and plays, and what Gran says about it.
const PORTS = (() => {
  const { num, big, pct, tiny, frac, COL, fish, text, rect, line, key, axes, columns, small, wait, sfx, clamp, calm } = U
  const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'], GROUND = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'], ABC = ['A', 'B', 'C', 'D', 'E', 'F'], range = (n) => Array.from({ length: n }, (_, i) => i)
  const near = (a, b, e) => Math.abs(a - b) <= e + 1e-9, w_ = '<i>w</i>', p_ = '<i>p</i>', q_ = '<i>q</i>', f_ = '<i>f</i>'

  // ========== 1 ==========
  const crates = { id: 'crates', make: P.crates, primer: true,
    hints: ['Take one pile at a time. How many trips have you got to shift it?', 'Share the pile out equally over the trips. That’s a division.'],
    play(h, d) {
      h.tell('Three piles of fish, three boats. Each boat makes the number of trips painted on it. How many fish go in each load, so that every pile is shifted exactly?')
      const s = h.svg(360, 190, 'Three piles of fish on a quay'), r = h.row()
      d.trips.forEach((t, i) => h.num('l' + i, { label: `${t} trips`, min: 0, max: 12, into: r }))
      h.draw(() => s.set(d.piles.map((n, i) => { const x = 60 + i * 120, gone = Math.min(n, h.vals['l' + i] * d.trips[i]), over = h.vals['l' + i] * d.trips[i] - n; return range(n).map((k) => fish(x - 42 + (k % 8) * 12, 132 - Math.floor(k / 8) * 17, 11, k < gone ? COL.cream : COL.f, { w: 1, o: k < gone ? 0.35 : 1 })).join('') + text(x, 160, `${n} fish`, 'mid head') + text(x, 178, over > 0 ? `${over} too many` : over ? `${-over} left` : 'all shifted') }).join('') + line(6, 143, 354, 143)))
      h.go('Load up', () => { const i = d.piles.findIndex((n, k) => h.vals['l' + k] * d.trips[k] !== n); if (i < 0) return h.yes(`${d.piles[0]} = (${d.piles[0]} ÷ ${d.trips[0]}) × ${d.trips[0]}. Dividing by the trips and then making that many trips changes nothing. Everything in this game comes from that line.`); h.no(`The ${GROUND[i].toLowerCase()} pile ${h.vals['l' + i] * d.trips[i] > d.piles[i] ? 'ran out before the last trip' : 'isn’t shifted yet'}.`) })
    } }
  const ratios = { id: 'ratios', make: P.ratios, primer: true,
    hints: ['Ratios don’t care about size. Add them all up first.', (d) => `They add to ${P.sum(d.g)}. So the first ground gets ${d.g[0]} parts out of ${P.sum(d.g)}.`],
    play(h, d) {
      h.tell(`Gran’s recipe for a good week’s fishing goes <b>${d.g.join(' : ')}</b>. Turn it into chances. Drag the bars.`)
      const s = h.svg(360, 210, 'Four bars to drag'), g = { from: 180, to: 30, each: 85, L: 10 }
      h.bars(s, { n: 4, max: 100, step: 5, ...g, val: [25, 25, 25, 25], label: (i) => GROUND[i] + ' ground' })
      h.draw(() => { const v = range(4).map((i) => h.vals['b' + i]), t = P.sum(v); s.set(columns({ cols: [{ v, col: COL.p, fmt: (x) => x + '%' }], top: 100, names: d.g.map((x) => `${x} part${x > 1 ? 's' : ''}`), H: 210, T: 30, B: 30, show: [0], thick: 44 }).html + text(350, 16, `Total ${t}%`, 'end')) })
      h.go('That’s it', () => { const v = range(4).map((i) => h.vals['b' + i]), t = P.sum(v); if (t !== 100) return h.no(`Those add to ${t}%. Something has to happen, so chances add to 100%.`); if (v.some((x, i) => x !== d.ans['b' + i])) return h.no('They add to 100%, but they’re not in Gran’s proportions.'); h.yes(`Divide each part by the total, ${P.sum(d.g)}. You’ll often know chances only as a recipe like this, and the total is the hard bit.`) })
    } }
  const chain = { id: 'chain', make: P.chain, primer: true,
    hints: ['Each gear multiplies what came out of the last one. It doesn’t add to it.', 'Use logs. They turn multiplying into adding, so add the same small number over and over, then undo the log.', (d) => `log ${d.b} is ${num(Math.log(d.b), 3)}. ${d.k} of those make ${num(d.k * Math.log(d.b), 2)}. Now raise e to that.`],
    play(h, d) {
      h.tell(`A winch has a handle and <b>${d.k} gears</b> in a row. Each gear turns <b>${d.b}</b> times as fast as whatever drives it. Turn the handle once. How many turns does the last gear make?`)
      const s = h.svg(360, 170, 'A row of gears'); let n = 1
      const show = () => { const m = Math.log(d.b) > 0, all = range(n).map((i) => d.b ** (i + 1)), top = Math.max(1.2, ...all); s.set(all.map((v, i) => rect(12 + (i * 336) / d.k, 140 - (v / top) * 112, 336 / d.k - 1.5, Math.max(1, (v / top) * 112), COL.p)).join('') + line(8, 141, 352, 141) + text(12, 158, 'gear 1', '') + text(348, 158, 'gear ' + d.k, 'end') + (n > 1 ? text(m ? 340 : 345, 20, `gear ${n}: ${num(all.at(-1), m ? 1 : 4)}`, 'end') : text(180, 80, 'Guess first, then set it going'))) }
      show(); h.pick('a', { opts: d.opts, w: 70 })
      h.go('Set it going', async () => {
        if (h.missing('a')) return
        for (n = 2; n <= d.k; n += 2) { show(); await wait(calm ? 5 : 45) } n = d.k; show()
        if (h.vals.a !== d.ans.a) return h.no(h.vals.a === String(Math.round(1 + (d.b - 1) * d.k)) ? 'That’s what you’d get by adding. Gears multiply.' : 'Watch the last gear. Long chains of numbers near 1 don’t stay near 1.')
        h.yes(`${d.b}<sup>${d.k}</sup> ≈ ${d.ans.a}. Later on you’ll multiply a lot of weights together, and this is how they go wrong.`)
      })
    } }

  // ========== 2 ==========
  const slabs = { id: 'slabs', make: P.slabs, primer: true,
    hints: ['More slabs, thinner slabs, less sticking out. Keep going until the extra is under 0.02.', 'For the exact area, which curve has this one as its slope?', (d) => `The slope of x<sup>${d.k + 1}</sup> is ${d.k + 1}x<sup>${d.k}</sup>. So x<sup>${d.k}</sup> comes from x<sup>${d.k + 1}</sup> ÷ ${d.k + 1}.`],
    play(h, d) {
      h.tell(`An integral is an area. Fill under <b>x<sup>${d.k}</sup></b> with slabs until they stick out by less than 0.02. Then pick the exact area.`)
      const f = (x) => x ** d.k, s = h.svg(360, 200, 'Slabs under a curve'), a = axes({ x: [0, 1], top: 1, ticks: [0, 0.5, 1] })
      h.slide('n', { label: 'Slabs', min: 2, max: 60, step: 1, val: 3 }); h.pick('a', { label: 'The exact area', opts: d.opts, w: 60 })
      h.draw(() => { const n = h.vals.n; s.set(range(n).map((i) => { const y = a.Y(f((i + 1) / n)); return rect(a.X(i / n), y, a.X((i + 1) / n) - a.X(i / n), a.base - y, COL.p, `opacity=".55" stroke="${COL.navy}" stroke-width="${n > 30 ? 0.6 : 1.2}"`) }).join('') + a.axis + a.curve(f, COL.navy) + text(22, 24, `Slabs come to ${num(P.over(d.k, n), 3)}`, '')) })
      h.go('Measure it', () => { if (P.over(d.k, h.vals.n) - 1 / (d.k + 1) >= 0.02) return h.no('The slabs still stick out by 0.02 or more. Cut them thinner.'); if (h.missing('a')) return; if (h.vals.a !== d.ans.a) return h.no('The slabs are a little over the true area, and that isn’t a little under them.'); h.yes(`Slice, multiply, add, and the slices get thin. That’s all an integral is, so anything that’s true of long sums is true of these.`) })
    } }
  const height = { id: 'height', make: P.height, primer: true,
    hints: ['The area is width times height, and it has to be 1.', (d) => `The width is ${d.w}. What times ${d.w} is 1?`],
    play(h, d) {
      h.tell(`A net can land anywhere in a stretch <b>${d.w}</b> miles wide, all places alike. How high is its density?`)
      const W = Math.max(1, d.w), s = h.svg(360, 200, 'A box whose area should be 1'), a = axes({ x: [0, W * 1.25], top: 6, ticks: [0, d.w], T: 30 })
      h.slide('h', { label: 'Height', min: 0, max: 6, step: 0.25, val: 1 })
      h.draw(() => { const v = h.vals.h; s.set(a.axis + rect(a.X(0), a.Y(v), a.X(d.w) - a.X(0), a.base - a.Y(v), COL.p, `stroke="${COL.navy}" stroke-width="2"`) + range(7).map((i) => line(10, a.Y(i), 16, a.Y(i), COL.navy, 1)).join('') + text(350, 18, `height ${num(v)}`, 'end')) })
      h.go('Set it', () => { const A = h.vals.h * d.w; if (!near(A, 1, 0.001)) return h.no(`That box has area ${num(A, 3)}. The net has to land somewhere, so the area has to be 1.`); h.yes(d.w < 1 ? `Height ${num(h.vals.h)}, which is more than 1. That’s allowed, because a density isn’t a chance. Its area is.` : `Height ${num(h.vals.h)}. To get a chance, multiply it by a width.`) })
    } }
  const tails = { id: 'tails', make: P.tails, primer: true,
    hints: ['They all get thin in the end. What matters is how fast. Pour, and see which ones stop filling.', 'Powers: 1/x<sup>a</sup> has a finite area past 1 only if a is more than 1.', 'e<sup>−x</sup> beats any power of x in the end.'],
    play(h, d) {
      h.tell('Each trough runs on for ever, and they all get shallow in the end. Which could you fill?')
      const s = h.svg(360, 190, 'How much each trough has taken'), L = d.list.map((i) => P.TAILS[i]), stops = [1, 3, 10, 100, 1000, 1e6]; let n = 0
      h.draw(() => { const b = stops[n], v = L.map((t) => t.A(b)); s.set(columns({ cols: [{ v: v.map((x) => Math.min(x, 12)), col: COL.p }], top: 12, H: 190, thick: 46, T: 34, B: 12 }).html + v.map((x, i) => text(10 + 85 * (i + 0.5), 28, big(x * 100) === '0' ? '0' : x < 100 ? num(x, 2) : big(x))).join('') + text(180, 13, n ? `Poured as far as x = ${big(b)}` : 'Area past x = 1')) })
      h.button('Pour further', (b) => { n = (n + 1) % stops.length; sfx.plop(); h.put('pour', n); b.textContent = n === stops.length - 1 ? 'Empty them' : 'Pour further' }, 'pour')
      h.cards('t', { list: L.map((t) => `<b style="font-size:20px">${t.t}</b>`), opts: [[true, 'Fills'], [false, 'Never']], w: 130 })
      h.go('Sure', () => h.sorted(d.ans, (i) => d.ans['t' + i] ? 'Pour as far as you like. That one levels off.' : 'That one keeps taking more. It’s slow, but it never stops.') && h.yes('An average over an endless range can be infinite even when everything in it looks small. Watch the tails.'))
    } }

  // ========== 3 ==========
  const fulcrum = { id: 'fulcrum', make: P.fulcrum, primer: true,
    hints: ['Heavy bars pull hard, and so do bars that are far out.', 'Multiply each length by its chance and add them up.', (d) => `Start with ${d.p.map((v, i) => [v, i]).filter(([v]) => v).slice(0, 2).map(([v, i]) => `${i} × ${v}`).join(' + ')}, and carry on.`],
    play(h, d) {
      h.tell('Chances for the length of a fish, standing on a plank. Put the post where it balances, then let go.')
      const s = h.svg(360, 210, 'A plank with bars on it'), X = (v) => 30 + v * 50; let tip = 0
      h.slide('x', { label: 'Post', min: 0, max: 6, step: 0.1, val: 3, show: (v) => num(v, 1) })
      const show = () => { const x = X(h.vals.x); s.set(`<g transform="rotate(${tip} ${x} 158)">` + d.p.map((v, i) => rect(X(i) - 14, 150 - v * 200, 28, v * 200, COL.p, `stroke="${COL.navy}" stroke-width="1.5" rx="2"`) + (v ? text(X(i), 144 - v * 200, num(v)) : '')).join('') + `<rect x="8" y="150" width="344" height="7" fill="${COL.navy}"/><g>${d.p.map((_, i) => `<circle cx="${X(i)}" cy="164" r="9" fill="${COL.navy}"/>${text(X(i), 168, i, 'mid pale')}`).join('')}</g></g><path d="M${x} 158L${x - 13} 204H${x + 13}Z" fill="${COL.q}" stroke="${COL.navy}" stroke-width="2"/>`) }
      h.draw(() => { tip = 0; show() })
      h.go('Let go', async () => { const off = d.ans.x - h.vals.x, x = X(h.vals.x), most = (32 / Math.max(x, 360 - x)) * 57, to = clamp(off * 9, -most, most); for (let i = 1; i <= 12; i++) { tip = (to * i) / 12; show(); await wait(calm ? 2 : 22) } if (near(off, 0, 0.1)) return h.yes(`Length times chance, added up, is ${num(d.ans.x, 1)}. That’s the mean, or expectation. It needn’t be a length any fish has.`); h.no(`It tips to the ${off > 0 ? 'right' : 'left'}.`) })
    } }
  const worth = { id: 'worth', make: P.worth, primer: true,
    hints: ['Each ground is worth its price times the chance you end up there.', (d) => 'Grounds worth nothing add nothing. Add up the others: ' + d.p.map((v, i) => [v, d.f[i]]).filter(([, f]) => f).map(([v, f]) => `${v} × ${f}`).join(' + ') + '.'],
    play(h, d) {
      h.tell(`The tide takes your net to one of five grounds. The bars are the chances, ${p_}. The coins are what the catch is worth there, ${f_}. What’s one cast worth, on average?`)
      const s = h.svg(360, 205, 'Chances and prices'), c = columns({ cols: [{ v: d.p, col: COL.p }], top: 0.62, H: 205, show: [0], thick: 40, B: 52 })
      s.set(c.html + d.f.map((v, i) => `<circle cx="${c.mid(i)}" cy="177" r="17" fill="${v ? COL.f : COL.cream}" stroke="${COL.navy}" stroke-width="2"/>${text(c.mid(i), 182, v, 'mid head')}`).join('') + key(12, 14, [[COL.p, 'chance, p'], [COL.f, 'worth, f']]))
      h.num('m', { label: 'A cast is worth', max: 30, into: h.row() })
      h.go('That’s my price', () => { if (h.vals.m === d.ans.m) return h.yes(`You averaged ${f_}, not the grounds: Σ ${f_} × ${p_} = ${d.ans.m}. If ${f_} were 1 for a fish you like and 0 for the rest, this same sum would be a chance.`); h.no(near(h.vals.m, P.sum(d.f) / 5, 0.5) ? 'That counts every ground the same. The tide doesn’t.' : h.vals.m > d.ans.m ? 'Too dear.' : 'Too cheap.') })
    } }
  const steadier = { id: 'steadier', make: P.steadier, primer: true,
    hints: ['Twice as many fish doesn’t halve the error. Errors partly cancel, so you gain less than that.', 'The error of an average goes down with the square root of how many you have.', (d) => `You want it ${d.k} times smaller, so the square root has to be ${d.k} times bigger.`],
    play(h, d) {
      h.tell(`Averaging <b>${d.n}</b> fish gives an error of <b>${d.e} cm</b>. The buyer wants <b>${d.goal} cm</b>. How many fish do you need?`)
      const s = h.svg(360, 170, 'How much averages vary'), a = axes({ x: [-3, 3], top: 1, W: 360, H: 170, ticks: [0], fmt: () => 'truth' })
      h.pick('a', { opts: d.opts.map((o) => [o, big(+o)]), w: 74 })
      h.draw(() => { const v = h.vals.a; s.set(a.axis + a.fill((x) => Math.exp(-0.5 * x * x), COL.p, { o: 0.25 }) + a.curve((x) => Math.exp(-0.5 * x * x), COL.p) + text(16, 20, `averages of ${d.n}`, '') + (v && !h.on() ? a.curve((x) => Math.exp(-0.5 * (x * d.k) ** 2), COL.q) + text(344, 20, `averages of ${big(+v)}`, 'end') : '')) })
      h.go('Order them', async () => { if (h.missing('a')) return; if (h.vals.a !== d.ans.a) return h.no(+h.vals.a === d.n * d.k ? `${d.k} times the fish gets you only √${d.k} times nearer.` : +h.vals.a < +d.ans.a ? 'Not enough to get that close.' : 'That’d do it, but you’d be paying for far more fish than you need.'); await h.yes(`${d.k}² = ${d.k * d.k} times as many. The error is spread ÷ √n. Since n is so dear, this game is about making the spread smaller.`); h.put('a', h.vals.a) })
    } }

  // ========== 4 ==========
  const KINDS = ['Sprat', 'Hake', 'Ling', 'Cod']
  const strip = { id: 'strip', make: P.strip, primer: true,
    hints: ['Measure along the strip from the left until you’ve gone as far as the number.', (d) => 'The joins are at ' + [0, 1, 2].map((i) => num(P.sum(d.p.slice(0, i + 1)))).join(', ') + '.'],
    play(h, d) {
      h.tell('Your machine only gives plain numbers from 0 to 1. Lay the chances end to end, and it can give you fish. Which fish is each number?')
      const s = h.svg(360, 130, 'The chances laid end to end'), X = (v) => 15 + v * 330, tone = ['#0a83a0', '#8fc3c9', '#3f9a9c', '#cfe3da']; let u = null
      const show = () => { let at = 0; s.set(d.p.map((v, i) => { const t = rect(X(at), 52, v * 330, 40, tone[i], `stroke="${COL.navy}" stroke-width="2"`) + text(X(at + v / 2), 70, KINDS[i], i % 2 ? 'mid' : 'mid pale') + text(X(at + v / 2), 84, num(v), i % 2 ? 'mid small' : 'mid small pale'); at += v; return t }).join('') + [0, 0.5, 1].map((v) => line(X(v), 92, X(v), 99) + text(X(v), 112, num(v))).join('') + (u === null ? '' : `<path d="M${X(u)} 52l-8-14h16Z" fill="${COL.q}" stroke="${COL.navy}" stroke-width="2"/>` + text(X(u), 32, num(u)))) }
      show(); h.cards('u', { list: d.us.map((v) => `<b style="font-size:20px">${num(v)}</b>`), opts: KINDS.map((k, i) => [i, k]), w: 300 })
      h.go('Land them', () => { for (const i of [0, 1, 2]) if (h.vals['u' + i] !== d.ans['u' + i]) { u = d.us[i]; break } show(); if (h.sorted(d.ans, (i) => `${num(d.us[i])} is where the red marker is.`)) { u = null; show(); h.yes('A bar twice as long gets hit twice as often, so the fish come out with the right chances. A computer can draw from any distribution by doing this, or something like it.') } })
    } }
  const sure = { id: 'sure', make: P.sure, primer: true,
    hints: ['Two standard errors either side catches the truth about 95% of the time. One standard error is spread ÷ √n.', (d) => `The spread is ${d.s}, so 100 casts would give ± 2 × ${d.s} ÷ 10.`],
    play(h, d) {
      h.tell(`About ${pct(d.p)} of the fish here are red, so each cast counts 1 or 0 with a spread of <b>${d.s}</b>. Buy the fewest casts that will pin it down to <b>± ${d.goal}</b>.`)
      const s = h.svg(360, 150, 'Estimates from your casts'), a = axes({ x: [Math.max(0, d.p - 0.28), Math.min(1, d.p + 0.28)], top: 1, H: 150, ticks: [d.p], fmt: (v) => pct(v) }); let runs = []
      const show = () => s.set(rect(a.X(d.p - d.goal), 14, a.X(d.p + d.goal) - a.X(d.p - d.goal), a.base - 14, COL.f, 'opacity=".4"') + a.axis + runs.map((r, i) => line(a.X(r.m - r.e), 24 + i * 11, a.X(r.m + r.e), 24 + i * 11, COL.q, 3) + `<circle cx="${a.X(r.m)}" cy="${24 + i * 11}" r="4" fill="${COL.navy}"/>`).join(''))
      show(); h.pick('a', { label: 'How many casts?', opts: P.CASTS.map((c) => [c, big(c)]), w: 60 })
      h.go('Cast', async () => {
        if (h.missing('a')) return; const n = +h.vals.a; runs = []
        for (let k = 0; k < 9; k++) { let c = 0; for (let i = 0; i < n; i++) c += Math.random() < d.p; runs.push({ m: c / n, e: P.halfwidth(d.s, n) }); sfx.plop(); show(); await wait(calm ? 5 : 90) }
        if (String(h.vals.a) === d.ans.a) return h.yes(`Nine boats tried it. Each bar is ± ${num(P.halfwidth(d.s, n), 3)}, and about 19 in 20 of them cross the truth. This is simple Monte Carlo: draw from ${p_}, average ${f_}, and say how sure you are.`)
        h.no(n < +d.ans.a ? `Those bars are ± ${num(P.halfwidth(d.s, n), 3)}, which is too wide.` : 'Good and narrow, but fewer casts would have done.')
      })
    } }
  const empty = { id: 'empty', make: P.empty, primer: true,
    hints: ['To know a chance to within about a tenth of itself, you need to see the thing about 100 times. That’s 1 ÷ √100.', (d) => `It turns up once in ${big(d.N)} casts. You want to see it 100 times.`],
    play(h, d) {
      h.tell(`A moonfish turns up once in <b>${big(d.N)}</b> casts. Try 100 casts and read the log. Then say how many you’d need to get the chance right to about a tenth of itself.`)
      const s = h.svg(360, 120, 'The sea, and your net'); let n = 0, hits = 0, now = 0
      const show = () => s.set(range(n ? 100 : 0).map((i) => fish(25 + (i % 20) * 16.3, 20 + Math.floor(i / 20) * 20, 12, i < now ? COL.f : COL.p, { w: 1 })).join('') + text(180, n ? 114 : 64, n ? 'your last 100 casts' : 'No casts yet', n ? 'mid small' : 'mid'))
      const log = () => h.log([['Casts', big(n)], ['Moonfish', hits], ['Estimate', n ? tiny(hits / n) : 'none'], ['Standard error', n ? tiny(Math.sqrt((hits / n) * (1 - hits / n) / n)) : 'none', n && !hits]])
      show(); h.button('Cast 100', () => { now = 0; for (let i = 0; i < 100; i++) now += Math.random() < 1 / d.N; hits += now; n += 100; sfx.plop(); show(); log(); h.note(hits ? 'One turned up at last. You can’t say much from so few, though.' : 'The log says nought, give or take nought. It sounds very sure of itself.') }, 'cast'); log()
      h.pick('a', { label: 'Casts needed', opts: d.opts.map((o) => [o, big(+o)]), w: 76 })
      h.go('Sign for them', () => { if (h.missing('a')) return; if (h.vals.a !== d.ans.a) return h.no(+h.vals.a < +d.ans.a ? `You’d only see ${big(+h.vals.a / d.N)} of them.` : 'That’d be plenty, and then a lot more.'); h.yes(`${big(+d.ans.a)} casts, for one rare fish. The Tail shows itself about one night in 15,000, so the plain way would take 4,000 years. We’d better fish somewhere else.`) })
    } }

  // ========== 5 ==========
  const grounds = { id: 'grounds', make: P.grounds,
    hints: [`You went to some grounds more than you should have. Each of those fish has to count for less.`, `If you went twice as often as you should, each fish counts for half. That’s ${p_} ÷ ${q_}.`, (d) => `The first ground is ${num(d.p[0])} ÷ ${num(d.q[0])}.`],
    play(h, d) {
      h.tell(`The blue bars say where the fish really are, ${p_}. The red bars say where you went, ${q_}. Weight each ground’s fish to put it right.`)
      const s = h.svg(360, 210, 'Where the fish are and where you went'), r = h.row(), top = Math.max(...d.p, ...d.q); let got = null
      const show = () => s.set(columns({ cols: [{ v: d.p, col: COL.p }, { v: got ?? d.q, col: got ? COL.f : COL.q, fmt: (v) => num(v) }], top, names: ABC.slice(0, 4), H: 210, show: [0, 1], T: 40 }).html + key(12, 15, [[COL.p, 'where the fish are, p'], got ? [COL.f, 'your weighed catch'] : [COL.q, 'where you went, q']]))
      d.p.forEach((_, i) => h.num('w' + i, { label: ABC[i], max: 5, step: 0.5, val: 1, into: r })); show()
      h.go('Weigh the catch', async () => {
        const i = d.w.findIndex((w, k) => w !== h.vals['w' + k])
        if (i >= 0) { const v = h.vals['w' + i], now = v * d.q[i]; return h.no(`Ground ${ABC[i]} should carry ${num(d.p[i])} of the catch. You’ve given it ${num(d.q[i])} × ${num(v)} = ${num(now)}.`) }
        const c = [0, 0, 0, 0]; let n = 0
        for (let k = 0; k < 14; k++) { for (let j = 0; j < 40; j++) { let u = Math.random(), g = 0; while ((u -= d.q[g]) > 0 && g < 3) g++; c[g]++; n++ } got = c.map((v, g) => (v * d.w[g]) / n); sfx.plop(); show(); await wait(calm ? 5 : 90) }
        h.yes(`Weight = ${p_} ÷ ${q_}. After ${n} casts from ${q_}, the weighed catch looks like ${p_}. It’s the piles and the trips again, with ${q_} for the trips.`)
      })
    } }
  const haul = { id: 'haul', make: P.haul,
    hints: [`For each fish, multiply what it’s worth by its weight.`, 'Then it’s an ordinary average. Add the four and divide by 4.', (d) => d.at.map((i) => `${d.f[i]} × ${num(d.w[i])}`).join(' + ') + ', all over 4.'],
    play(h, d) {
      h.tell(`Four casts. Each tag shows what the fish is worth, ${f_}, and its ground’s weight, ${w_}. What’s your estimate of the average worth?`)
      h.svg(360, 130, 'Four fish with tags').set(d.at.map((i, k) => { const x = 50 + k * 87; return fish(x, 34, 58, [COL.p, '#8fc3c9', COL.f, COL.q][i]) + text(x, 70, 'ground ' + ABC[i], 'mid small') + `<rect x="${x - 36}" y="78" width="72" height="40" rx="6" fill="${COL.paper}" stroke="${COL.navy}" stroke-width="2"/>` + text(x, 94, `f = ${d.f[i]}`) + text(x, 110, `w = ${num(d.w[i])}`) }).join(''))
      h.num('m', { label: 'Estimate', max: 40, into: h.row() })
      h.go('Write it down', () => { const s = P.sum(d.at.map((i) => d.f[i] * d.w[i])); if (h.vals.m === d.ans.m) return h.yes(`${num(s)} ÷ 4 = ${d.ans.m}. The true average is ${num(P.sum(d.p.map((v, i) => v * d.f[i])), 2)}. Four fish will nearly always miss, but the misses average out to nothing. That’s what unbiased means.`); h.no(h.vals.m === s ? 'That’s the total. It wants dividing by the number of fish.' : near(h.vals.m, P.sum(d.at.map((i) => d.f[i])) / 4, 0.5) ? 'You’ve left out the weights.' : 'Not that. Multiply each pair first, then average the four.') })
    } }
  const allowed = { id: 'allowed', make: P.allowed,
    hints: [`Look for a gap in the red. Then ask what’s on that ground.`, `A gap does no harm if there’s no fish there, or if the fish there are worth nothing. It’s only ${f_} × ${p_} that matters.`],
    play(h, d) {
      h.tell(`Each of these plans skips a ground. You can’t weight a fish you never catch. Which plans still give the right answer on average?`)
      h.cards('t', { list: d.cards.map((c) => small(columns({ cols: [{ v: c.p, col: COL.p }, { v: c.q, col: COL.q }], top: 0.6, W: 220, H: 104, T: 16, B: 30, thick: 14 }).html + c.f.map((v, i) => text(10 + 40 * (i + 0.5), 88, `f=${v}`, 'mid small')).join('') + key(8, 11, [[COL.p, 'p'], [COL.q, 'q']]), 220, 94)), opts: [[true, 'Right'], [false, 'Wrong']] })
      h.go('Inspect them', () => h.sorted(d.ans, (i) => { const c = d.cards[i], k = c.p.findIndex((v, j) => v * c.f[j] && !c.q[j]); return d.ans['t' + i] ? 'Look at what’s in the gap. Nothing there would have added to the answer.' : `The ${GROUND[k].toLowerCase()} ground has fish that are worth something, and the net never goes there.` }) && h.yes(`The rule is ${q_} &gt; 0 wherever ${f_} × ${p_} isn’t 0. Break it and no number of casts will save you, and nothing in your log will look wrong.`))
    } }

  // ========== 6 ==========
  const shape = { id: 'shape', make: P.shape,
    hints: [`It’s no good going where there are fish if they’re worth nothing, or where they’re dear but there aren’t any.`, `Try making the red bars follow ${f_} × ${p_}. Only the shape matters, because they get scaled to add to 1.`, (d) => `${f_} × ${p_} comes to ` + d.p.map((v, i) => num(v * d.f[i])).join(', ') + '.'],
    play(h, d) {
      h.tell(`Now choose ${q_} yourself. Drag the red bars. Get the spread of ${f_} × ${w_} below a tenth of what the plain net gives.`)
      const s = h.svg(360, 220, 'Drag the red bars'), goal = d.plain * 0.1, B = 48
      h.bars(s, { n: 5, max: 100, step: 1, from: 220 - B, to: 34, each: 68, L: 10, val: d.p.map((v) => Math.round((v / Math.max(...d.p)) * 60)), label: (i) => GROUND[i] + ' ground' })
      const q = () => { const v = range(5).map((i) => h.vals['b' + i]), t = P.sum(v) || 1; return v.map((x) => x / t) }
      h.draw(() => {
        const v = range(5).map((i) => h.vals['b' + i]), sd = P.spread(d.f, d.p, q()), c = columns({ cols: [{ v: d.p.map((x) => (x / Math.max(...d.p)) * 60), col: COL.p }, { v, col: COL.q }], top: 100, H: 220, T: 34, B })
        s.set(c.html + d.f.map((x, i) => `<circle cx="${c.mid(i)}" cy="196" r="15" fill="${x ? COL.f : COL.cream}" stroke="${COL.navy}" stroke-width="2"/>` + text(c.mid(i), 201, x, 'mid head')).join('') + key(12, 15, [[COL.p, 'the fish, p'], [COL.q, 'your net, q'], [COL.f, 'worth, f']]))
        h.log([['Spread with the plain net', num(d.plain)], ['Spread with your net', isFinite(sd) ? num(sd) : 'misses fish', sd < goal], ['Get it below', num(goal)]])
      })
      h.go('Use this net', () => { const sd = P.spread(d.f, d.p, q()); if (sd < goal) return h.yes(`Make ${q_} follow ${f_} × ${p_} and every cast gives nearly the same number. Get it exact and there’s no spread at all. You can’t quite do that in real life, since scaling ${f_} × ${p_} needs the answer. You can aim at it.`); if (!isFinite(sd)) return h.no('There’s a ground worth fishing that this net never visits.'); const v = q(), a = d.p.map((x, i) => (x * d.f[i]) / d.m), i = P.pick(range(5).filter((k) => Math.abs(v[k] - a[k]) === Math.max(...range(5).map((j) => Math.abs(v[j] - a[j]))))); h.no(`The ${GROUND[i].toLowerCase()} ground is the furthest out. You go there too ${v[i] > a[i] ? 'often' : 'seldom'} for what it’s worth.`) })
    } }
  const slide = { id: 'slide', make: P.slide,
    hints: ['Leave the net at 0 and it hardly ever gets out there. Send it miles too far and it misses the near edge, where most of what counts is.', 'What counts is biggest right at the edge. Put the middle of the net there, or a hair past it.'],
    play(h, d) {
      h.tell(`A fish counts only if it’s beyond <b>${d.c}</b>. That’s ${f_} = 1 out there and 0 elsewhere. Slide the net so that each cast does the work of at least <b>${big(d.goal)}</b> plain ones.`)
      const s = h.svg(360, 210, 'The sea from harbour to far out'), a = axes({ x: [-3, 9], top: 0.46, H: 210, ticks: [0, d.c, 8], T: 34 }), far = (x) => (x < d.c ? 0 : (P.phi(x) / P.phi(d.c)) * 0.4), seen = []
      h.slide('t', { label: 'Middle of the net', min: 0, max: 7, step: 0.1, val: 0, show: (v) => num(v, 1) })
      h.draw(() => {
        const t = h.vals.t, g = P.gain(d.c, t)
        s.set(rect(a.X(d.c), 24, 346 - a.X(d.c), a.base - 24, COL.f, 'opacity=".18"') + a.fill(far, COL.f, { a: d.c, o: 0.95 }) + a.fill((x) => P.phi(x, t), COL.q, { o: 0.22 }) + a.curve((x) => P.phi(x), COL.p) + a.curve((x) => P.phi(x, t), COL.q) + a.axis + key(10, 15, [[COL.p, 'the fish, p'], [COL.q, 'your net, q'], [COL.f, 'what counts, magnified']]))
        h.log([['Casts that count', pct(P.above(d.c - t), P.above(d.c - t) < 0.01 ? 3 : 0)], ['Each is worth', `${g < 10 ? num(g, 1) : big(g)} plain`, g >= d.goal]])
      })
      h.go('Cast here', () => { const t = h.vals.t, g = P.gain(d.c, t); if (g >= d.goal) return h.yes(`The chance is ${tiny(P.above(d.c))}. Ten thousand casts from here pin it down to about ${num(100 * Math.sqrt((1 - P.above(d.c)) / P.above(d.c) / g / 1e4), 1)}% of itself. The same number of plain casts would expect to catch ${num(1e4 * P.above(d.c), 1)}.`); h.no(t < d.c ? 'Too near. Most casts still come up with nothing that counts.' : 'Too far. You’re past the best of it, and the few fish at the edge carry huge weights.') })
    } }
  const narrow = { id: 'narrow', make: P.narrow,
    hints: [`Far out, ${w_} = ${p_} ÷ ${q_} explodes if ${q_} dies off faster than ${p_}. That might still be survivable, if the explosions are rare enough.`, `The spread is finite if the area under ${p_}² ÷ ${q_} is. Work out how fast that dies off.`, (d) => `${p_}² goes like e<sup>−x²/${d.v}</sup>. Dividing by ${q_} multiplies by e<sup>x²/2s²</sup>. So 2s² has to be bigger than ${d.v}.`],
    play(h, d) {
      h.tell(`You want the average length. The fish have variance <b>${d.v}</b>. All four of these nets have the right middle. Whose estimates have a finite spread?`)
      const X = [-4 * Math.sqrt(d.v), 4 * Math.sqrt(d.v)]
      h.cards('t', { list: d.nets.map((v) => { const a = axes({ x: X, top: P.phi(0, 0, Math.sqrt(Math.min(v, d.v))), W: 200, H: 84, T: 6, B: 6, ticks: [] }); return small(a.fill((x) => P.phi(x, 0, Math.sqrt(d.v)), COL.p, { o: 0.5 }) + a.curve((x) => P.phi(x, 0, Math.sqrt(v)), COL.q) + a.axis, 200, 84) + `variance s² = <b>${num(v)}</b>` }), opts: [[true, 'Finite'], [false, 'Infinite']], w: 150 })
      h.go('Sure', () => h.sorted(d.ans, (i) => d.ans['t' + i] ? 'The weights may be lively, but p² ÷ q still dies off.' : 'Far out, p² ÷ q grows. Sooner or later one fish outweighs all the rest.') && h.yes(`You need s² &gt; ${num(d.v / 2)}, half the fish’s own variance. And to keep every weight below some limit, you need the net at least as wide as the fish. Too wide is a small mistake. Too narrow looks fine, right up until it isn’t.`))
    } }

  // ========== 7 ==========
  const nameless = { id: 'nameless', make: P.nameless,
    hints: ['Multiply each fish’s worth by its weight, and add. Then divide by all of the weight there is.', (d) => `The top is ${d.w.map((w, i) => `${w}×${d.f[i]}`).join(' + ')}. The bottom is ${d.w.join(' + ')}.`],
    play(h, d) {
      h.tell(`Ballast sat on the scales and the label’s come off. You know the weights only up to some constant, so the plain average is no use. Estimate the average worth anyway.`)
      const s = h.svg(360, 120, 'Four fish with weights'); let oz = 1
      const show = () => s.set(d.w.map((w, k) => { const x = 50 + k * 87; return fish(x, 28, 40 + w * 5, COL.p) + `<rect x="${x - 36}" y="64" width="72" height="42" rx="6" fill="${COL.paper}" stroke="${COL.navy}" stroke-width="2"/>` + text(x, 81, `f = ${d.f[k]}`) + text(x, 97, `w = ${w * oz}`) }).join(''))
      show(); h.button('Change the units', () => { oz = oz === 1 ? 16 : 1; sfx.tick(); show(); h.note(oz > 1 ? 'All of the weights are 16 times bigger. Does your answer change?' : 'And back again.') }, 'units')
      h.num('m', { label: 'Estimate', max: 20, into: h.row() })
      h.go('Write it down', () => { const t = P.sum(d.w.map((w, i) => w * d.f[i])); if (h.vals.m === d.ans.m) return h.yes(`${t} ÷ ${P.sum(d.w)} = ${d.ans.m}, in pounds or ounces. Dividing by the total weight cancels whatever constant you don’t know. It’s called self-normalised. It leans very slightly to one side, and that fades as you fish.`); h.no(near(h.vals.m, t / 4, 0.5) ? 'You divided by the number of fish. Try the change of units, and see what that does to your answer.' : 'Not that. Worth times weight, added up, over the total weight.') })
    } }
  const which = { id: 'which', make: P.which,
    hints: ['If you don’t know the constant, you’ve no choice. Divide by the total weight.', `The total weight stands in for every fish in the sea, so the self-normalised one needs ${q_} &gt; 0 wherever ${p_} is. The plain one only cares where ${f_} isn’t 0.`, `A good net makes ${f_} × ${w_} nearly constant, and then the plain average hardly wobbles. The self-normalised one can’t get down to nothing for a rare chance.`],
    play(h, d) {
      h.tell(`Two ways to average. <b>Plain</b>: Σ${f_}${w_} ÷ n. <b>Self-normalised</b>: Σ${f_}${w_} ÷ Σ${w_}. Which suits each job?`)
      h.cards('s', { list: d.list.map((i) => P.WHICH[i].t), opts: [['plain', 'Plain'], ['self', 'Self-normalised']], w: 300 })
      h.go('Sure', () => h.sorted(d.ans, (i) => P.WHICH[d.list[i]].why) && h.yes('If you know both chances properly, try the plain one first. If you only have a recipe, or if f hardly changes, divide by the total weight.'))
    } }
  const half = { id: 'half', make: P.half,
    hints: ['Try a few places. The dots stay where you’ve been.', 'The total weight has to be right as well, and most of the weight is in the ordinary sea.', 'The two halves matter equally. So give them equal casts.'],
    play(h, d) {
      h.tell(`One fish in ${Math.round(1 / d.m)} is a bass. The plain average does best if you go only to the bass rocks. How much time should you spend there if you’re going to <b>divide by the total weight</b>?`)
      const s = h.svg(360, 210, 'Spread against time at the rocks'), top = 4, a = axes({ x: [0, 1], top, ticks: [0, 0.5, 1], fmt: (v) => pct(v), H: 210, T: 34 }), been = new Map()
      h.slide('s', { label: 'Time at the bass rocks', min: 0.02, max: 0.98, step: 0.02, val: 0.9, show: (v) => pct(v) })
      h.draw(() => { const v = h.vals.s; been.set(v, [P.plainSpread(d.m, v) / d.m, P.selfSpread(d.m, v) / d.m]); s.set(a.axis + [...been].map(([x, [b, c]]) => (b < top * 1.1 ? `<rect x="${a.X(x) - 4}" y="${a.Y(b) - 4}" width="8" height="8" fill="${COL.p}" stroke="${COL.cream}"/>` : '') + (c < top * 1.1 ? `<circle cx="${a.X(x)}" cy="${a.Y(c)}" r="4.5" fill="${COL.q}" stroke="${COL.cream}"/>` : '')).join('') + key(10, 15, [[COL.p, 'plain average'], [COL.q, 'self-normalised']]) + text(350, 15, 'lower is better', 'end small')); const [b, c] = been.get(v); h.log([['Plain spread, over the answer', num(b)], ['Self-normalised', num(c)]]) })
      h.go('Do that', () => { if (near(h.vals.s, 0.5, 0.03)) return h.yes('Half and half, however rare the bass. It needs to know the ordinary sea as well as the rocks. Its spread can’t get below about 2 times the answer, while the plain one’s can go to nothing.'); h.no(h.vals.s > 0.5 ? 'You’ve hardly looked at the ordinary sea, so the total weight is shaky.' : 'You’re not seeing enough bass.') })
    } }

  // ========== 8 ==========
  const voters = { id: 'voters', make: P.voters,
    hints: ['If one of them had all the say, it’d be a committee of one. If they all had the same, it’d be a committee of everybody.', 'Add up the weights and square the total. Then divide by the sum of the squared weights.', (d) => `The total is ${P.sum(d.w)}, so the top is ${P.sum(d.w) ** 2}. The bottom is ${d.w.map((v) => v + '²').join(' + ')}.`],
    play(h, d) {
      h.tell(`${GROUND[0] && WORDS[d.w.length][0].toUpperCase() + WORDS[d.w.length].slice(1)} skippers vote, and the numbers are how much say each has. How many skippers with <b>equal</b> say would be just as steady?`)
      const s = h.svg(360, 130, 'Skippers with different amounts of say'), n = d.w.length, each = 340 / n, top = Math.sqrt(Math.max(...d.w)), R = Math.min(38, each / 2 - 3)
      s.set(d.w.map((v, i) => { const r = (R * Math.sqrt(v)) / top, x = 10 + each * (i + 0.5); return `<circle cx="${x}" cy="${112 - r}" r="${r}" fill="${COL.p}" stroke="${COL.navy}" stroke-width="2"/>${text(x, 117 - r, v, 'mid head pale')}` }).join('') + line(8, 113, 352, 113))
      h.num('e', { label: 'Equal skippers', min: 1, max: n, step: 0.5, val: n, show: (v) => num(v, 1), into: h.row() })
      h.go('Count them', () => { const t = P.sum(d.w), b = P.sum(d.w.map((v) => v * v)); if (h.vals.e === d.ans.e) return h.yes(`${t}² ÷ ${b} = ${num(d.ans.e, 1)}. That’s the effective sample size. You paid for ${n} fish and got the steadiness of ${num(d.ans.e, 1)}.`); h.no(h.vals.e === n ? 'Only if they all had the same say.' : h.vals.e > d.ans.e ? 'Fewer than that. The big ones drown out the rest.' : 'More than that. The small ones still help a bit.') })
    } }
  const order = { id: 'order', make: P.order,
    hints: ['They all add to 12, so you only need to look at how unequal they are.', 'Square them and add. A big sum of squares means a small effective size.'],
    play(h, d) {
      h.tell('Four catches, each with 12 stone of weight. Tap them in order, from the largest effective size to the smallest.')
      let way = []
      const box = h.pick('o', { opts: d.sets.map((w, i) => [i, small(columns({ cols: [{ v: w, col: COL.p }], top: 9, W: 150, H: 96, T: 16, B: 6, show: [0], thick: 26 }).html, 150, 96) + `<span data-n="${i}">Tap</span>`]), w: 140 }), tags = () => box.querySelectorAll('button').forEach((b, i) => { const k = way.indexOf(i); b.querySelector('span').textContent = k < 0 ? 'Tap' : GROUND[k]; b.setAttribute('aria-checked', String(k >= 0)) })
      h.draw(() => { const v = h.vals.o; if (v === null || v === undefined || !h.on()) return; h.vals.o = null; const k = way.indexOf(v); if (k >= 0) way = way.slice(0, k); else way.push(v); tags() })
      h.go('That’s the order', () => { if (way.length < 4) return h.note('Tap all four first. Tap one again to take it back.'); const i = way.findIndex((v, k) => v !== d.ans.o[k]); if (i < 0) return h.yes('From the largest down: ' + d.ans.o.map((k) => num(P.ess(d.sets[k]), 1)).join(', ') + '. One heavy fish does more harm than several middling ones.'); way = way.slice(0, i); tags(); h.no(`The ${GROUND[i].toLowerCase()} one’s wrong. Square the weights and see which adds to least.`) })
    } }
  const logs = { id: 'logs', make: P.logs,
    hints: ['Ask what the net could have missed, and whether the log would have said so.', 'An average weight far from 1 is a bad sign. So is one fish with a great share of the weight. But even weights don’t prove you went to the right places.', `Effective size knows nothing about ${f_}. Uneven weights might all be on fish that don’t count.`],
    play(h, d) {
      h.tell('Four skippers have handed in their logs. Whose answer would you trust?')
      h.cards('t', { list: d.list.map((i) => `<b>Wanted: ${P.LOGS[i].want}</b><ul>${P.LOGS[i].rows.map((r) => `<li>${r}</li>`).join('')}</ul>`), opts: [[true, 'Trust it'], [false, 'Don’t']], w: 230 })
      h.go('Sign them off', () => h.sorted(d.ans, (i) => P.LOGS[d.list[i]].why) && h.yes('Diagnostics catch some bad nets, and no number catches all of them. Nothing in a log can tell you about a place you’ve never been.'))
    } }

  // ========== 9 ==========
  const AT = [[38, 100], [130, 38], [130, 100], [130, 162], [222, 69], [222, 162], [318, 100]]
  const yard = (s, d, inside, lit) => s.set(P.BEFORE.flatMap((b, j) => b.map((i) => { const on = lit(i) && lit(j); return line(AT[i][0] + 31, AT[i][1], AT[j][0] - 33, AT[j][1], on ? COL.q : COL.grey, on ? 4 : 2) })).join('') + P.JOBS.map((n, j) => `<g data-k="j" data-v="${j}" role="button" tabindex="0" aria-label="${n}, ${d.t[j]} day${d.t[j] > 1 ? 's' : ''}" style="cursor:pointer"><rect x="${AT[j][0] - 33}" y="${AT[j][1] - 23}" width="66" height="46" rx="8" fill="${lit(j) ? COL.q : COL.paper}" stroke="${COL.navy}" stroke-width="2.5"/>${text(AT[j][0], AT[j][1] - 5, n, lit(j) ? 'mid pale' : 'mid')}${inside(j)}</g>`).join(''))
  const tapJob = (s, f) => { const go = (e) => { const g = e.target.closest?.('[data-k=j]'); if (g && (e.type === 'click' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const j = +g.dataset.v; f(j); s.el.querySelector(`[data-v="${j}"]`)?.focus({ preventScroll: true }) } }; s.el.addEventListener('click', go); s.el.addEventListener('keydown', go) }
  const critical = { id: 'critical', make: P.critical, primer: true,
    hints: ['A job can’t start until everything with an arrow into it is done. So it waits for the slowest.', 'There are three ways through from Scrape to Trials. Add up the days along each.', (d) => 'They come to ' + P.routes.map((r) => P.sum(r.map((j) => d.t[j]))).join(', ') + ' days.'],
    play(h, d) {
      h.tell('The boat’s in for a refit. Jobs wait for the ones with arrows into them. Tap the chain of jobs that decides when it’s finished.')
      const s = h.svg(360, 200, 'Seven jobs joined by arrows'), on = new Set([0]); h.draw(() => yard(s, d, (j) => text(AT[j][0], AT[j][1] + 14, `${d.t[j]} day${d.t[j] > 1 ? 's' : ''}`, on.has(j) ? 'mid pale' : 'mid'), (j) => on.has(j)))
      tapJob(s, (j) => { if (!h.on()) return; on.has(j) ? on.delete(j) : on.add(j); sfx.tick(); h.put('j', [...on]) })
      h.go('That’s the chain', () => { const a = d.ans.j; if (on.size === a.length && a.every((j) => on.has(j))) return h.yes(`${a.map((j) => P.JOBS[j]).join(', ')}: ${P.sum(a.map((j) => d.t[j]))} days. It’s called the critical path. Lose a day on any of these and you lose a day on the boat.`); const ok = P.routes.find((r) => r.length === on.size && r.every((j) => on.has(j))); h.no(ok ? `That’s a way through, and it takes ${P.sum(ok.map((j) => d.t[j]))} days. Another one takes longer.` : 'It has to be one unbroken chain, from Scrape to Trials.') })
    } }
  const slow = { id: 'slow', make: P.slow,
    hints: ['You want late boats to be common in your casts. So make jobs run slower than they really do. The weights put it right.', 'Every job you slow down makes the weights more uneven. So don’t slow a job that isn’t going to make the boat late.', 'Find the critical path again. Slow those jobs to about 4 times, and leave the others at 1.'],
    play(h, d) {
      h.tell(`Now each job’s time is random, and the days are only averages. How likely is it that the boat takes over <b>${d.due} days</b>? Tap jobs to slow them down. Get the error under <b>${pct(d.goal, 1)}</b> of the answer.`)
      const k = P.JOBS.map(() => 1), s = h.svg(360, 200, 'Seven jobs and how much each is slowed'); let r = null
      h.draw(() => { yard(s, d, (j) => text(AT[j][0], AT[j][1] + 14, `${d.t[j]} × ${k[j]}`, k[j] > 1 ? 'mid pale' : 'mid'), (j) => k[j] > 1); h.log(r ? [['Boats that were late', big(r.hits)], ['Chance of being late', tiny(r.est)], ['Error, over the answer', r.hits ? pct(r.rel, 1) : 'can’t say', r.rel < d.goal], ['Effective size', big(r.ess)]] : [['Casts so far', 'none']]) })
      tapJob(s, (j) => { if (!h.on()) return; k[j] = (k[j] % 5) + 1; sfx.tick(); h.put('k', [...k]) })
      h.go('Simulate 10,000 refits', () => { r = P.late(d, k); sfx.plop(); h.put('k', [...k]); if (r.rel < d.goal) return h.yes(`About 1 in ${big(1 / r.est)}. You slowed the jobs that matter and left the rest alone. Look at the effective size, though. It’s small even when the error’s good, because you’ve bent ${k.filter((v) => v > 1).length} things at once.`); h.note(!r.hits ? 'None of them were late, so there’s nothing to go on. Slow something down.' : r.hits < 300 ? `Only ${r.hits} late boats. You need more of them.` : r.rel > 0.12 ? 'Plenty of late boats, but the weights are all over the place. Is every one of those jobs worth slowing?' : 'Getting there.') })
    } }
  const known = { id: 'known', make: P.known, primer: true,
    hints: ['Do Boat B first. When do its trials start, and when’s it due?', 'For waits like this one, the chance of going past t is e<sup>−t ÷ average</sup>.', (d) => `Boat A has ${d.due - d.s} days to spare, and trials average ${d.m}. So it’s e<sup>−${num(d.r)}</sup>.`],
    play(h, d) {
      h.tell(`Only the trials are left. They take a random time, exponential with an average of <b>${d.m} days</b>. The boat’s due on day <b>${d.due}</b>. Don’t simulate the trials. Work out the chance that each boat is late.`)
      const X = (v) => 14 + (v / (d.due * 1.25)) * 332
      h.svg(360, 126, 'Two boats and a deadline').set([['Boat A', d.s, 30], ['Boat B', d.over, 78]].map(([n, v, y]) => rect(X(0), y, X(v) - X(0), 24, COL.p, `stroke="${COL.navy}" stroke-width="2"`) + text(X(0) + 6, y + 16, `${n}: trials start on day ${v}`, 'pale') + `<path d="M${X(v)} ${y + 24}Q${X(v) + 8} ${y} ${X(v + d.m * 3)} ${y + 24}Z" fill="${COL.f}" opacity=".7"/>`).join('') + line(X(d.due), 14, X(d.due), 110, COL.q, 3, 'stroke-dasharray="6 5"') + text(X(d.due), 122, `due, day ${d.due}`))
      for (const [k, n] of [['a', 'Boat A'], ['b', 'Boat B']]) h.pick(k, { label: `${n} is late with chance`, opts: d.opts, w: 76 })
      h.go('Sure', () => { if (h.missing('a', 'b')) return; if (h.vals.b !== d.ans.b) return h.no('Boat B starts its trials after it’s already due.'); if (h.vals.a !== d.ans.a) return h.no(h.vals.a === '0%' || h.vals.a === '100%' ? 'It could go either way.' : 'Not that. How many average trials long is the time it has left?'); h.yes(`${d.ans.a} and 100%. Average those in place of ones and noughts, and the trials can’t add any noise. If you can do part of a sum exactly, don’t roll dice for it.`) })
    } }

  // ========== 10 ==========
  const cover = { id: 'cover', make: P.cover, primer: true,
    hints: ['Raise it until no blue pokes out above the red.', `It’s the biggest ${p_} ÷ ${q_} that decides it. You’ve met that ratio before.`],
    play(h, d) {
      h.tell(`You can only draw from ${q_}, in red. Raise it by a multiple <b>c</b> until it just covers ${p_} everywhere. Don’t go higher than you need to.`)
      const s = h.svg(360, 210, 'The red has to cover the blue'), top = Math.max(...d.q.map((v) => v * d.ans.c * 1.25), ...d.p)
      h.slide('c', { label: 'c', min: 1, max: 5, step: 0.05, val: 1 })
      h.draw(() => { const L = 10, each = 68, H = 210, B = 26, T = 34, Y = (v) => H - B - (Math.min(v, top) / top) * (H - T - B); s.set(d.p.map((v, i) => { const x = L + each * i + 12, r = d.q[i] * h.vals.c; return rect(x, Y(r), 44, H - B - Y(r), COL.q, `opacity=".85" stroke="${COL.navy}" stroke-width="2"`) + rect(x + 11, Y(v), 22, H - B - Y(v), COL.p, `stroke="${COL.navy}" stroke-width="1.5"`) + text(x + 22, H - 9, ABC[i]) }).join('') + line(L, H - B, 350, H - B) + key(12, 15, [[COL.p, 'the fish, p'], [COL.q, 'c × your net, q']])) })
      h.go('Put the lid on', () => { const c = h.vals.c, i = d.p.findIndex((v, k) => v > d.q[k] * c + 1e-9); if (i >= 0) return h.no(`Ground ${ABC[i]} still pokes out.`); if (c > d.ans.c + 0.051) return h.no('That covers it, but there’s room to spare, and you’ll pay for that.'); h.yes(`c = ${num(d.ans.c)}, which is the largest weight. Now keep a fish with chance ${p_} ÷ c${q_} and throw it back otherwise. What you keep is an honest draw from ${p_}.`) })
    } }
  const keep = { id: 'keep', make: P.keep, primer: true,
    hints: ['The red has c times as much area as the blue. What share of the red is blue?', (d) => `You keep 1 in ${num(d.c)}.`],
    play(h, d) {
      h.tell(`With c = <b>${num(d.c)}</b> you throw back every fish that lands in the red but above the blue. You catch <b>${d.n}</b>. About how many do you keep?`)
      const s = h.svg(360, 150, 'Kept fish and thrown-back fish'), cols = d.n > 80 ? 25 : 12, dx = 338 / cols, rows = Math.ceil(d.n / cols), dy = Math.min(dx, 138 / rows); h.slide('k', { label: 'Keep', min: 0, max: d.n, step: 5, val: d.n })
      h.draw(() => s.set(range(d.n).map((i) => `<circle cx="${11 + (i % cols + 0.5) * dx}" cy="${6 + (Math.floor(i / cols) + 0.5) * dy}" r="${Math.min(8, dy * 0.42)}" fill="${i < h.vals.k ? COL.p : COL.cream}" stroke="${COL.navy}" stroke-width="1"/>`).join('')))
      h.go('Sort them', () => { const k = h.vals.k; if (k === d.ans.k) return h.yes(`${d.n} ÷ ${num(d.c)} = ${k}. Throwing back gives you ${k} fish that all count the same. Weighing keeps all ${d.n}, and they count differently. They’re two ways of using the same ratio.`); h.no(k === d.n ? 'Then you’ve thrown nothing back.' : k > d.ans.k ? 'Fewer than that.' : 'You keep more than that.') })
    } }
  const weighOrBack = { id: 'weighOrBack', make: P.weighOrBack,
    hints: ['Throwing back wastes catching. Weighing wastes whatever you do to each fish afterwards.', 'Throwing back needs a lid, c. Weighing doesn’t.'],
    play(h, d) {
      h.tell('Same net, same ratio, two ways to use it. What would you do here?')
      h.cards('s', { list: d.list.map((i) => P.KEEP[i].t), opts: [['weigh', 'Weigh them all'], ['back', 'Throw some back']], w: 300 })
      h.go('Sure', () => h.sorted(d.ans, (i) => P.KEEP[d.list[i]].why) && h.yes('If catching is the dear part, weigh everything. If handling is the dear part, or you need fish that all count the same, throw some back.'))
    } }

  // ========== 11 ==========
  const square = { id: 'square', make: P.square, primer: true,
    hints: ['Multiply out −½(x − a)². You get −½x² + ax − ½a².', (d) => `You need ax to match ${d.t}x. Then add back the ½a² that you didn’t want.`],
    play(h, d) {
      h.tell(`Multiply a bell curve by e<sup>${d.t}x</sup> and see where it goes. Fill in the blanks: <br><b>−½x² + ${d.t}x = −½(x − a)² + b</b>`)
      const s = h.svg(360, 170, 'A bell curve sliding along'), a = axes({ x: [-3, 9], top: 0.45, H: 170, ticks: [0, d.t, 8], T: 16 }); let t = 0
      const show = () => s.set(a.curve((x) => P.phi(x), COL.p, { dash: '5 5' }) + a.fill((x) => P.phi(x, t), COL.q, { o: 0.3 }) + a.curve((x) => P.phi(x, t), COL.q) + a.axis); show()
      const r = h.row(); h.num('a', { label: 'a', max: 12, into: r }); h.num('b', { label: 'b', max: 40, step: 0.5, show: (v) => num(v, 1), into: r })
      h.go('Try it', async () => { const { a: A, b } = h.vals; if (A !== d.ans.a) return h.no(`With a = ${A}, the x term comes out as ${A}x. You want ${d.t}x.`); if (b !== d.ans.b) return h.no(`The x parts match now. At x = 0 the left side is 0, and yours is ${num(b - (A * A) / 2, 1)}.`); for (let i = 0; i <= 20; i++) { t = (d.t * i) / 20; show(); await wait(calm ? 2 : 30) } h.yes(`So multiplying by e<sup>${d.t}x</sup> just slides the bell along to ${d.t}, and the e<sup>${num(d.ans.b, 1)}</sup> gets scaled away. That’s called tilting.`) })
    } }
  const deck = { id: 'deck', make: P.deck,
    hints: ['Tip the deck. Each step to the right gets multiplied by the same amount, so the far end gains the most.', (d) => `You want the middle on the flag, at ${d.k}. The best tilt usually puts the middle of the net on the edge of what you’re after.`],
    play(h, d) {
      h.tell(`Ten crew, and each is seasick with chance <b>${d.p}</b>. You want the chance that <b>${d.k} or more</b> are. Tip the deck until the average slides to ${d.k}.`)
      const s = h.svg(360, 220, 'Bars on a tipping deck'), p = P.binomial(10, d.p), X = (k) => 30 + k * 30
      h.slide('t', { label: 'Tilt, θ', min: 0, max: 5, step: 0.05, val: 0 })
      h.draw(() => { const q = P.tilt(p, h.vals.t), m = P.mean(q); s.set(`<g transform="rotate(${h.vals.t * 2.4} 180 176)">` + q.map((v, k) => rect(X(k) - 11, 170 - v * 330, 22, v * 330, k >= d.k ? COL.f : COL.q, `stroke="${COL.navy}" stroke-width="1.5" rx="2"`)).join('') + `<rect x="8" y="170" width="344" height="24" rx="5" fill="${COL.navy}"/>` + q.map((_, k) => text(X(k), 186, k, 'mid pale')).join('') + line(X(d.k), 170, X(d.k), 36, COL.navy, 2, 'stroke-dasharray="4 4"') + `<path d="M${X(d.k)} 36h20l-5 6 5 6h-20Z" fill="${COL.f}" stroke="${COL.navy}"/><path d="M${X(m)} 195l-8 13h16Z" fill="${COL.p}" stroke="${COL.navy}" stroke-width="2"/></g>`); h.log([['Average', num(m, 1), near(m, d.k, 0.15)], [`Casts with ${d.k} or more`, pct(P.sum(q.slice(d.k)), P.sum(q.slice(d.k)) < 0.01 ? 3 : 0)]]) })
      h.go('Hold her there', () => { const m = P.mean(P.tilt(p, h.vals.t)); if (near(m, d.k, 0.15)) return h.yes(`Every chance got multiplied by e<sup>θx</sup>, then scaled to add to 1. The weight is a constant times e<sup>−θx</sup>, so you can work it out from the total alone. The true chance is ${tiny(P.sum(p.slice(d.k)))}.`); h.no(m < d.k ? 'The average’s still short of the flag.' : 'Too steep. She’s gone past.') })
    } }
  const odds = { id: 'odds', make: P.odds,
    hints: ['Odds are the chance it happens over the chance it doesn’t.', (d) => `The odds start at ${d.p} ÷ ${num(1 - d.p)} and have to end at ${d.q} ÷ ${num(1 - d.q)}. What do you multiply by?`],
    play(h, d) {
      h.tell(`That tilt did something simple to each sailor. It multiplied their <b>odds</b> of being sick by e<sup>θ</sup>. To move the chance from <b>${d.p}</b> to <b>${d.q}</b>, what’s e<sup>θ</sup>?`)
      const s = h.svg(360, 130, 'Two strips, before and after')
      h.num('m', { label: 'Multiply the odds by', min: 1, max: 40, val: 1, into: h.row() })
      h.draw(() => { const o = (h.vals.m * d.p) / (1 - d.p), v = o / (1 + o), bar = (y, x, n) => text(14, y - 5, n, '') + rect(14, y, 332, 26, COL.cream, `stroke="${COL.navy}" stroke-width="2"`) + rect(14, y, 332 * x, 26, y > 60 ? COL.q : COL.p, `stroke="${COL.navy}" stroke-width="2"`); s.set(bar(24, d.p, `Really: ${d.p}`) + bar(84, v, 'Tilted') + line(14 + 332 * d.q, 76, 14 + 332 * d.q, 118, COL.navy, 2, 'stroke-dasharray="4 4"') + text(14 + 332 * d.q, 72, d.q)) })
      h.go('Give them that', () => { if (h.vals.m === d.ans.m) return h.yes(`Times ${d.ans.m}, so θ = log ${d.ans.m} ≈ ${num(Math.log(d.ans.m), 1)}. Tilting a yes-or-no thing gives another yes-or-no thing, and tilting a bell gives a bell. That’s why it’s so handy.`); h.no(near(h.vals.m, d.q / d.p, 0.5) ? 'That’s how much the chance goes up. The odds go up by more.' : h.vals.m < d.ans.m ? 'Not far enough.' : 'Too far.') })
    } }

  // ========== 12 ==========
  const summit = { id: 'summit', make: P.summit, primer: true,
    hints: ['Uphill is where the slope is positive. At the top it’s neither.', (d) => `The slope is ${d.a} ÷ x − ${d.b}. Where’s that 0?`],
    play(h, d) {
      h.tell(`Fog. Somewhere under you is the peak of log ${p_} = ${d.a} log x − ${d.b === 1 ? '' : d.b}x. You can feel the slope where you are. Find the top.`)
      const f = (x) => d.a * Math.log(x) - d.b * x, hi = d.top * 2.2, s = h.svg(360, 190, 'A hill in fog'), m = f(d.top), lo = f(d.top * 0.25), g = (x) => Math.max(0, (f(x) - lo) / (m - lo)), a = axes({ x: [0, hi], top: 1.1, H: 190, ticks: range(7).map((i) => i * (hi > 12 ? 4 : hi > 7 ? 2 : 1)).filter((v) => v <= hi), T: 20 }); let clear = false
      h.slide('x', { label: 'You are at x', min: 0.5, max: Math.floor(hi * 2) / 2, step: 0.1, val: d.top > 3 ? 1 : Math.floor(hi) - 0.5, show: (v) => num(v, 1) })
      h.draw(() => { const x = h.vals.x, e = clear ? hi : hi / 14; s.set(rect(0, 0, 360, a.base, '#cfd8d4') + a.fill(g, COL.p, { a: Math.max(0.01, x - e), b: Math.min(hi, x + e), o: 0.6 }) + a.curve(g, COL.navy, { a: Math.max(0.01, x - e), b: Math.min(hi, x + e) }) + a.axis + `<circle cx="${a.X(x)}" cy="${a.Y(g(x))}" r="7" fill="${COL.q}" stroke="${COL.navy}" stroke-width="2"/>`); h.log([['Slope here', num(P.slope(d, x), 2)]]) })
      h.go('Plant the flag', () => { if (!near(h.vals.x, d.top, 0.051)) return h.no(P.slope(d, h.vals.x) > 0 ? 'The ground still rises to the right of you.' : 'It’s downhill from here. You’ve gone past it.'); h.yes(`The slope is 0 at x = ${num(d.top)}. We worked with log ${p_} because products turn into sums, and the top stays in the same place.`); clear = true; h.put('x', h.vals.x) })
    } }
  const bell = { id: 'bell', make: P.bell,
    hints: ['Sharp bend, narrow bell. Gentle bend, wide bell.', 'A bell with spread s bends by −1/s² at the top of its log. Match that.', (d) => `1/s² = ${num((d.b * d.b) / d.a, 2)}. Turn it over and take the square root.`],
    play(h, d) {
      h.tell(`At the top, x = ${num(d.top)}, the log curve bends by <b>−${num((d.b * d.b) / d.a, 2)}</b>. That’s its second derivative. Give the red bell the same bend.`)
      const s = h.svg(360, 200, 'A bell to fit on a peak'), a = axes({ x: [0, d.top * 2.4], top: P.phi(0, 0, d.sd) * 1.25, ticks: [0, d.top, d.top * 2], T: 30 })
      h.slide('s', { label: 'Spread, s', min: 0.2, max: 4, step: 0.05, val: d.sd > 1.5 ? 0.6 : 2.6 })
      h.draw(() => { const v = h.vals.s; s.set(a.fill((x) => P.hillPdf(d, x), COL.p, { o: 0.4 }) + a.curve((x) => P.hillPdf(d, x), COL.p) + a.curve((x) => P.phi(x, d.top, v), COL.q) + a.axis + key(12, 15, [[COL.p, 'the real thing, p'], [COL.q, 'your bell, q']])); h.log([['Your bell bends by', '−' + num(1 / (v * v), 2), near(v, d.sd, 0.051)]]) })
      h.go('Fit it', () => { if (near(h.vals.s, d.sd, 0.051)) return h.yes(`s = 1 ÷ √${num((d.b * d.b) / d.a, 2)} = ${num(d.sd)}. Near its top, almost any smooth hill looks like a bell. With several unknowns the bend is a grid of numbers, called the Hessian, and you do the same with that.`); h.no(h.vals.s < d.sd ? 'Too sharp at the top.' : 'Too flat at the top.') })
    } }
  const fat = { id: 'fat', make: P.fat,
    hints: [`Pick each net and read down the log. You want ${w_} to stay sensible all the way out.`, 'A bell dies off very fast. A t curve has heavier tails, so it’s never caught out. But it still needs to be in the right place.'],
    play(h, d) {
      h.tell(`Now use it as a net. ${p_} is that lopsided hill, with a longer tail on the right. Pick the net you’d trust.`)
      const names = { same: 'The bell you fitted', thin: 'A bell half as wide', fat: 't, same middle and scale', off: 't, a long way right' }, s = h.svg(360, 180, 'The hill and your net'), a = axes({ x: [0, d.top + 10 * d.sd], top: P.phi(0, 0, d.sd) * 1.9, H: 180, ticks: [0, d.top, Math.round(d.top + 8 * d.sd)], T: 26 })
      h.pick('a', { opts: d.nets.map((n) => [n, names[n]]), w: 150 })
      const w = (n, x) => { const v = P.hillPdf(d, x) / P.NETS[n](d, x); return v > 1e5 ? 'over 100,000' : v >= 10 ? big(v) : num(v, 2) }
      h.draw(() => { const n = h.vals.a; s.set(a.fill((x) => P.hillPdf(d, x), COL.p, { o: 0.4 }) + a.curve((x) => P.hillPdf(d, x), COL.p) + (n ? a.curve((x) => P.NETS[n](d, x), COL.q) : '') + a.axis + key(12, 14, [[COL.p, 'the fish, p'], [COL.q, 'your net, q']])); h.log([0, 3, 6, 9].map((k) => [k ? `Weight ${k} spreads right of the top` : 'Weight at the top', n ? w(n, d.top + k * d.sd) : '?'])) })
      h.go('Use this net', () => { if (h.missing('a')) return; if (h.vals.a === 'fat') return h.yes('Right middle, right scale, heavy tails. The t gives away a little at the top, and in return no fish can ever sink you.'); h.no({ same: 'Lovely near the top. Look at the weights further out. One fish from there would swamp the rest.', thin: 'It’s too narrow, and the weights run away even sooner.', off: 'Its tails are fine, but it’s in the wrong place. The fish at the top get big weights, and there are lots of them.' }[h.vals.a]) })
    } }

  // ========== 13 ==========
  const hurry = { id: 'hurry', make: P.hurry, primer: true,
    hints: ['Each extra failure multiplies the weight by (1 − p) ÷ (1 − s). That’s more than 1, so long waits get heavy.', 'Long waits are also rare. The spread is a geometric series, and it’s finite only if each term is smaller than the last.', (d) => `You need ${num(1 - d.p)}² to be less than 1 − s. ${num(1 - d.p)}² is ${num((1 - d.p) ** 2)}.`],
    play(h, d) {
      h.tell(`You cast until you get a crab, which has chance <b>${d.p}</b> each time. To save time you bait the net, so the chance goes up to <b>s</b>, and you weight the whole run. How far can you push s before the weights’ spread is infinite?`)
      const s = h.svg(360, 120, 'A run of casts'); s.set(range(7).map((i) => `<circle cx="${30 + i * 48}" cy="46" r="17" fill="${i < 6 ? COL.cream : COL.q}" stroke="${COL.navy}" stroke-width="2.5"/>` + text(30 + i * 48, 50, i < 6 ? 'no' : 'crab', i < 6 ? 'mid' : 'mid small pale') + text(30 + i * 48, 84, i < 6 ? '× ' + num(1 - d.p) : '× ' + d.p, 'mid')).join('') + text(180, 106, 'chance of this run, multiplied together', 'mid small'))
      h.cards('t', { list: d.list.map((v) => `s = <b>${num(v)}</b>`), opts: [[true, 'Finite'], [false, 'Infinite']], w: 140 })
      h.go('Sure', () => h.sorted(d.ans, (i) => d.ans['t' + i] ? 'The long runs are rare enough there. Check the ratio of one term to the next.' : 'Too keen. Once in a while there’s a long run anyway, and its weight is enormous.') && h.yes(`s has to stay below ${num(d.lim)}. When you don’t know how long a run will be, multiply the weights for the casts you made and then stop.`))
    } }
  const swap = { id: 'swap', make: P.swap,
    hints: ['Push harder and more of them make it. But look at how much the winners’ weights vary.', `An up multiplies the weight by ${p_} ÷ u, and a down by (1 − ${p_}) ÷ (1 − u). When do an up and a down cancel?`, (d) => `Swap the two chances over. Up becomes ${num(1 - d.p)}.`],
    play(h, d) {
      h.tell(`Walking home along the harbour wall. Each step is up with chance <b>${d.p}</b>. Home is <b>${d.b}</b> up, and the sea is <b>${d.a}</b> down. Hardly anybody makes it. Simulate with a better chance, chosen so that <b>every walk that gets home weighs the same</b>.`)
      const s = h.svg(360, 220, 'Walks between the sea and home'), seed = P.int(1, 1e9), Y = (v) => 190 - ((v + d.a) / (d.a + d.b)) * 160, X = (i) => 14 + i * 8.2
      h.slide('u', { label: 'Chance of a step up', min: 0.1, max: 0.9, step: 0.05, val: d.p })
      h.draw(() => {
        const r = P.seeded(seed), all = range(400).map(() => P.walk(d, h.vals.u, r)), won = all.filter((w) => w.won), ws = won.map((w) => w.w), lo = Math.min(...ws), hi = Math.max(...ws)
        s.set(rect(0, Y(-d.a), 360, 40, COL.p, 'opacity=".5"') + rect(0, 0, 360, Y(d.b), COL.f, 'opacity=".45"') + text(10, 20, 'home', 'head') + text(10, 212, 'the sea', 'head') + line(0, Y(0), 360, Y(0), COL.grey, 1.5, 'stroke-dasharray="4 5"') + all.slice(0, 14).map((w, k) => `<path d="M${w.s.slice(0, 42).map((v, i) => `${X(i)} ${(Y(v) + (k % 7) - 3).toFixed(1)}`).join('L')}" fill="none" stroke="${w.won ? COL.q : COL.navy}" stroke-width="2" opacity="${w.won ? 0.9 : 0.35}" stroke-linejoin="round"/>`).join(''))
        h.log([['Walks that get home', `${won.length} of 400`], ['Their weights', !won.length ? 'none' : hi - lo < 1e-9 ? `all ${num(lo, 3)}` : `${lo < 0.001 ? 'nearly 0' : num(lo, 3)} to ${num(hi, 3)}`, won.length > 0 && hi - lo < 1e-9]])
      })
      h.go('Walk like that', () => { if (near(h.vals.u, d.ans.u, 0.001)) return h.yes(`Swap the odds. Then an up and a down cancel, so the weight only remembers that you ended ${d.b} up. It doesn’t matter how you wandered.`); h.no(near(h.vals.u, d.p, 0.001) ? 'They do all weigh the same, since you haven’t changed anything. But it isn’t a better chance, and hardly anybody gets home. There’s another setting.' : h.vals.u < d.p ? 'That makes it even harder to get home.' : 'Two walks that got home can still weigh different amounts.') })
    } }
  const wins = { id: 'wins', make: P.wins,
    hints: ['Every extra down is matched by an extra up, and together they’re worth 1. So cross them out.', (d) => `That leaves ${WORDS[d.b]} ups, each worth ${num(d.p, 2)} ÷ ${num(1 - d.p, 2)}.`],
    play(h, d) {
      h.tell(`Another wall. Steps go up with chance <b>${d.p}</b> and you simulate with <b>${num(1 - d.p)}</b>. Home is <b>${d.b}</b> up and the sea is <b>${d.a}</b> down. What does every walk that gets home weigh?`)
      h.svg(360, 110, 'An up and a down cancel').set([['↑', `${num(d.p)} ÷ ${num(1 - d.p)}`, 70, COL.q], ['↓', `${num(1 - d.p)} ÷ ${num(d.p)}`, 180, COL.p], ['↑↓', 'together: 1', 290, COL.f]].map(([a, t, x, c]) => `<circle cx="${x}" cy="44" r="27" fill="${c}" stroke="${COL.navy}" stroke-width="2.5"/>` + text(x, 52, a, 'mid head', 'style="font-size:24px"') + text(x, 94, t)).join(''))
      h.pick('a', { opts: d.opts, w: 76 })
      h.go('Weigh it', () => { if (h.missing('a')) return; if (h.vals.a !== d.ans.a) return h.no('Count only the steps that don’t cancel. How far up do you end?'); const v = P.exit(d.p, 1 - d.p, d.a, d.b), w = (d.p / (1 - d.p)) ** d.b; h.yes(`(${d.n}/${d.d})<sup>${d.b}</sup> = ${d.ans.a}. About ${pct(v / w)} of the new walks get home, so the real chance is ${num(v / w, 3)} × ${d.ans.a} ≈ ${num(v, 4)}. Insurers use this to work out their chance of going bust.`) })
    } }

  // ========== 14 ==========
  const shoals = { id: 'shoals', make: P.shoals,
    hints: ['Look at the last two lines of the log. Where’s the other shoal?', (d) => `Put one net by each edge, at about ${num(d.c)} and ${num(-d.e)}.`],
    play(h, d) {
      h.tell(`Fish count if they’re beyond <b>${num(d.c)}</b> or below <b>${num(-d.e)}</b>. Half of your casts use each net. The last skipper put both on the right, and was very pleased with the error. Fix it, and keep the error below <b>${pct(d.goal)}</b>.`)
      const s = h.svg(360, 190, 'The sea with a shoal at each end'), a = axes({ x: [-7, 7], top: 0.5, H: 190, ticks: [-d.e, 0, d.c], T: 28, fmt: (v) => num(v) }); let r = null
      const log = () => h.log([['Estimate', r ? tiny(r.est) : '?'], ['Error, over the answer', r ? (r.hits ? pct(r.rel, 1) : 'can’t say') : '?'], ['Caught beyond the left edge', r ? big(r.left) : '?', r && !r.left], ['Caught beyond the right edge', r ? big(r.right) : '?', r && !r.right]])
      h.slide('m0', { label: 'First net', min: -6, max: 6, step: 0.1, val: d.c, show: (v) => num(v, 1) }); h.slide('m1', { label: 'Second net', min: -6, max: 6, step: 0.1, val: d.c, show: (v) => num(v, 1) })
      h.draw(() => { const { m0, m1 } = h.vals, n = 56, bins = Array(n).fill(0); r?.xs.forEach((x) => { const i = Math.floor(((x + 7) / 14) * n); if (bins[i] >= 0) bins[i]++ }); s.set(rect(a.X(-7), 22, a.X(-d.e) - a.X(-7), a.base - 22, COL.f, 'opacity=".25"') + rect(a.X(d.c), 22, a.X(7) - a.X(d.c), a.base - 22, COL.f, 'opacity=".25"') + bins.map((v, i) => { const x = -7 + (i * 14) / n, y = v / 1e4 / (14 / n); return v ? rect(a.X(x), a.Y(y), 332 / n - 1, a.base - a.Y(y), COL.navy, 'opacity=".3"') : '' }).join('') + a.curve((x) => P.phi(x), COL.p) + a.curve((x) => 0.5 * P.phi(x, m0) + 0.5 * P.phi(x, m1), COL.q) + a.axis + key(10, 14, [[COL.p, 'the fish, p'], [COL.q, 'both nets, q'], [COL.f, 'counts']])) ; log() })
      h.go('Cast 10,000', () => { r = P.twoNets(d, [h.vals.m0, h.vals.m1]); sfx.plop(); h.put('m0', h.vals.m0); if (!r.left || !r.right) return h.no(`No fish at all from the ${r.left ? 'right' : 'left'}. The error looks fine because it only knows about the fish you caught.`); if (r.rel < d.goal) return h.yes(`${tiny(r.est)}, and the truth is ${tiny(d.truth)}. The first skipper had a small error round the wrong number. If something can go wrong in two ways, send a net to each.`); h.note(`You’ve got both sides now, but the error’s ${pct(r.rel, 1)}. Move the nets closer to the edges.`) })
    } }
  const whose = { id: 'whose', make: P.whose,
    hints: ['What was the chance of this fish turning up on your deck at all, whichever net it was?', (d) => `That’s ${d.s[0]} × ${d.q[0]} + ${d.s[1]} × ${d.q[1]}. It goes under ${p_}.`],
    play(h, d) {
      h.tell(`A fish comes up in net ${ABC[d.from]}. Net A makes <b>${pct(d.s[0])}</b> of the casts and net B <b>${pct(d.s[1])}</b>. The bars show how likely each would be to land this fish. What does it weigh?`)
      const c = columns({ cols: [{ v: [d.p, d.q[0], d.q[1]], col: COL.p }], top: Math.max(d.p, ...d.q), names: ['p', 'net A', 'net B'], W: 250, H: 160, show: [0], thick: 44, T: 24 }); h.svg(360, 160, 'Three chances for one fish').set(c.html.replace(new RegExp(COL.p, 'g'), (m, i) => (c.html.slice(0, i).split(COL.p).length === 1 ? COL.p : COL.q)) + fish(302, 70, 76, COL.f) + text(302, 110, `came up in ${ABC[d.from]}`))
      h.num('w', { label: 'Weight', max: 8, step: 0.5, into: h.row() })
      h.go('Weigh it', () => { const v = h.vals.w, den = d.s[0] * d.q[0] + d.s[1] * d.q[1]; if (v === d.ans.w) return h.yes(`${num(d.p)} ÷ ${num(den)} = ${num(v)}. It’d weigh the same out of the other net. A fish doesn’t remember who caught it, so use the whole mixture underneath.`); h.no(near(v, d.p / d.q[d.from], 0.25) ? `That’s as if net ${ABC[d.from]} were the only one. The other could have caught it too.` : 'Not that. Average the two nets’ chances, by how often each is used.') })
    } }
  const lid = { id: 'lid', make: P.lid,
    hints: ['If a share α of your casts are plain, then q is at least α × p everywhere.', (d) => `So no weight is above 1 ÷ α. You want that to be ${d.c}.`],
    play(h, d) {
      h.tell(`This clever net is narrow, and the weights run away in the tails. Mix in some plain casts as a safety net. What’s the least you need, to be sure that no fish weighs more than <b>${d.c}</b>?`)
      const s = h.svg(360, 190, 'Weights with and without a safety net'), a = axes({ x: [-4, 5], top: d.c * 1.5, H: 190, ticks: [-3, 0, 2, 5], T: 20 }), q = (x) => P.phi(x, 2, 0.6)
      h.slide('a', { label: 'Plain casts', min: 1, max: 80, step: 1, val: 1, show: (v) => v + '%' })
      h.draw(() => { const al = h.vals.a / 100; s.set(a.curve((x) => P.phi(x) / q(x), COL.grey, { dash: '4 5', w: 2 }) + a.curve((x) => P.phi(x) / (al * P.phi(x) + (1 - al) * q(x)), COL.q) + line(14, a.Y(d.c), 346, a.Y(d.c), COL.navy, 2) + text(344, a.Y(d.c) - 6, `no heavier than ${d.c}`, 'end') + a.axis + text(a.X(2), a.base - 22, 'net is here', 'mid small')) })
      h.go('Rig it', () => { const v = h.vals.a; if (v === d.ans.a) return h.yes(`1 ÷ ${d.c} = ${pct(1 / d.c)}. With a share α of plain casts, no weight can go above 1 ÷ α. So if your clever net turns out to be stupid, you’ve only lost some of the trip.`); h.no(v < d.ans.a ? `A fish could still weigh nearly ${num(100 / v, 1)}.` : 'That’s safe, but you’re spending more plain casts than you have to.') })
    } }

  // ========== 15 ==========
  const lean = { id: 'lean', make: P.lean,
    hints: ['Turn the line until it runs through the cloud.', 'You’re after the smallest error in the log. That happens when the line is the least-squares fit.'],
    play(h, d) {
      h.tell(`Each dot is a cast: its weight ${w_} across, ${f_} × ${w_} up. This net reaches everywhere, so the weights should average <b>1</b>, and these don’t. Lay the line along the dots and read it off at ${w_} = 1.`)
      const s = h.svg(360, 220, 'A cloud of dots and a line'), top = Math.max(...d.y) * 1.1, a = axes({ x: [0, 2], top, ticks: [0, 1, 2], H: 220, T: 14 }), mw = P.sum(d.w) / 30, my = P.sum(d.y) / 30, plain = P.leftover(d, 0)
      h.slide('b', { label: 'Slope of the line, β', min: -5, max: 5, step: 0.1, val: 0, show: (v) => num(v, 1) })
      h.draw(() => { const b = h.vals.b, g = (x) => my + b * (x - mw), o = P.leftover(d, b), lo = b ? [(0 - my) / b + mw, (top - my) / b + mw].sort((x, y) => x - y) : [0, 2]; s.set(a.axis + line(a.X(1), 14, a.X(1), a.base, COL.grey, 2, 'stroke-dasharray="4 5"') + d.w.map((w, i) => `<circle cx="${a.X(w)}" cy="${a.Y(d.y[i])}" r="4.5" fill="${COL.p}" stroke="${COL.cream}" stroke-width="1"/>`).join('') + line(a.X(Math.max(0, lo[0])), a.Y(g(Math.max(0, lo[0]))), a.X(Math.min(2, lo[1])), a.Y(g(Math.min(2, lo[1]))), COL.q, 3) + `<circle cx="${a.X(1)}" cy="${a.Y(g(1))}" r="7" fill="${COL.f}" stroke="${COL.navy}" stroke-width="2"/>`); h.log([['Plain estimate', `${num(plain.est)} ± ${num(2 * plain.se)}`], ['Read off at w = 1', `${num(o.est)} ± ${num(2 * o.se)}`, near(b, d.fit, 0.25)]]) })
      h.go('Read it off', () => { if (near(h.vals.b, d.fit, 0.25)) return h.yes(`The truth is ${num(d.truth)}. This lot of casts happened to be ${mw > 1 ? 'heavy' : 'light'}, and you knew it, so you corrected for it. The weight is a control variate: something that moves with your answer, and whose average you know.`); h.no('The dots don’t lie along that line yet.') })
    } }
  const ledger = { id: 'ledger', make: P.ledger, primer: true,
    hints: ['Do the grounds above the line first, and pretend the others are worth 0. Worth times chance, added up.', (d) => 'Income: ' + d.p.map((v, i) => [v, d.f[i]]).filter(([, f]) => f > 0).map(([v, f]) => `${v} × ${f}`).join(' + ') + '. Costs: ' + d.p.map((v, i) => [v, -d.f[i]]).filter(([, f]) => f > 0).map(([v, f]) => `${v} × ${f}`).join(' + ') + '.'],
    play(h, d) {
      h.tell(`Some grounds pay and some cost you gear. One net can’t follow ${f_} × ${p_} when it changes sign. So split it in two. What are the average income and the average cost?`)
      const s = h.svg(360, 210, 'Grounds that pay and grounds that cost'), m = Math.max(...d.f.map(Math.abs)), mid = 104, k = 64 / m
      s.set(d.f.map((v, i) => { const x = 10 + 68 * (i + 0.5); return rect(x - 20, v > 0 ? mid - v * k : mid, 40, Math.abs(v) * k, v > 0 ? COL.p : COL.q, `stroke="${COL.navy}" stroke-width="2"`) + text(x, v >= 0 ? mid - v * k - 5 : mid - v * k + 14, num(v)) + text(x, 200, 'p = ' + num(d.p[i])) }).join('') + line(8, mid, 352, mid))
      const r = h.row(); h.num('c', { label: 'Income', max: 30, step: 0.5, show: (v) => num(v, 1), into: r }); h.num('d', { label: 'Cost', max: 30, step: 0.5, show: (v) => num(v, 1), into: r })
      h.go('Settle up', () => { for (const [x, n] of [['c', 'income'], ['d', 'cost']]) if (h.vals[x] !== d.ans[x]) return h.no(h.vals[x] === -d.ans[x] ? 'Write the cost as a positive number.' : `The ${n} isn’t right. ${h.vals[x] > d.ans[x] ? 'Too much.' : 'Too little.'}`); h.yes(`${num(d.ans.c, 1)} − ${num(d.ans.d, 1)} = ${num(d.ans.c - d.ans.d, 1)}. Now send one net after the income and another after the cost. Each job has one sign, so each can have a perfect net, and you take one answer from the other.`) })
    } }

  // ========== 16 ==========
  const season = { id: 'season', make: P.season, hints: ['Same trick as ever. New chance over old chance gives the weight.', (d) => 'The weights are ' + d.now.map((v, i) => num(v / d.old[i])).join(', ') + '.', (d) => `There are 20 fish. Add up ${d.n.map((n, i) => `${num(n)} × ${num(d.now[i] / d.old[i])} × ${d.f[i]}`).join(' + ')}, and divide by 20.`],
    play(h, d) {
      h.tell('You caught 20 fish last year. Next year the mix will change. Without leaving the harbour, estimate what the average fish will be worth.')
      const c = columns({ cols: [{ v: d.old, col: COL.q }, { v: d.now, col: COL.p }], top: Math.max(...d.old, ...d.now), names: KINDS.slice(0, 3), H: 216, show: [0, 1], thick: 30, T: 38, B: 64 }); h.svg(360, 216, 'Last year and next year').set(c.html + d.n.map((n, i) => text(c.mid(i), 186, `caught ${n}`) + text(c.mid(i), 204, `worth ${d.f[i]} each`)).join('') + key(12, 15, [[COL.q, 'last year'], [COL.p, 'next year']]))
      h.num('m', { label: 'Worth next year', max: 30, into: h.row() })
      h.go('Forecast', () => { const was = P.sum(d.n.map((n, i) => n * d.f[i])) / 20; if (h.vals.m === d.ans.m) return h.yes(`${d.ans.m}, from fish you caught under a different sea. Last year’s chances are ${q_} and next year’s are ${p_}. One set of casts can answer a whole row of “what if” questions.`); h.no(near(h.vals.m, was, 0.5) ? 'That’s last year’s average.' : h.vals.m > d.ans.m ? 'Too much.' : 'Too little.') })
    } }
  const stretch = { id: 'stretch', make: P.stretch, primer: true,
    hints: ['For a bell moved along by θ, you keep a share e<sup>−θ²</sup> of your casts.', (d) => `Solve e<sup>−θ²</sup> = ${d.keep}. So θ² = ${num(-Math.log(d.keep), 2)}.`],
    play(h, d) {
      h.tell(`You’ve 100 casts from the red bell. You’d like to reuse them for one that’s moved along by θ. How far can you go and still have at least <b>${big(100 * d.keep)}</b> casts’ worth?`)
      const s = h.svg(360, 220, 'Two bells and your casts'), a = axes({ x: [-3, 6], top: 0.42, H: 150, ticks: [0], T: 10 })
      h.slide('t', { label: 'Move along by θ', min: 0, max: 3, step: 0.01, val: 0 })
      h.draw(() => { const k = 100 * Math.exp(-(h.vals.t ** 2)); s.set(a.fill((x) => P.phi(x), COL.q, { o: 0.3 }) + a.curve((x) => P.phi(x), COL.q) + a.curve((x) => P.phi(x, h.vals.t), COL.p) + a.axis + range(100).map((i) => { const v = clamp(k - i, 0, 1); return `<circle cx="${19 + (i % 25) * 13.4}" cy="${172 + Math.floor(i / 25) * 13}" r="4.6" fill="${v ? COL.f : COL.cream}" fill-opacity="${v || 1}" stroke="${COL.navy}"/>` }).join('')) })
      h.go('That’s as far as I’d go', () => { const t = h.vals.t, k = Math.exp(-t * t); if (k < d.keep - 1e-9) return h.no(`Too far. That leaves ${num(100 * k, 1)} casts’ worth.`); if (t < d.ans.t - 0.05) return h.no(`You’ve still got ${num(100 * k, 0)} left, so you can go further.`); h.yes(`θ = ${num(d.ans.t)}. A little way is nearly free, and then it drops off a cliff. “What if” works for small ifs.`) })
    } }
  const crowd = { id: 'crowd', make: P.crowd, primer: true,
    hints: ['The shares multiply, like the gears on the winch.', (d) => `Keep going: ${d.r}, ${num(d.r ** 2, 3)}, ${num(d.r ** 3, 3)}... Or divide the logs: log ${d.low} ÷ log ${d.r} is ${num(Math.log(d.low) / Math.log(d.r), 1)}.`],
    play(h, d) {
      h.tell(`Changing one thing about the sea lets you keep <b>${pct(d.r)}</b> of your casts. You want to change several at once, independently. How many can you change and still keep at least <b>${pct(d.low)}</b>?`)
      const s = h.svg(360, 170, 'What is left after each change'); h.num('d', { label: 'Things changed', min: 1, max: 60, val: 1, into: h.row() })
      h.draw(() => { const n = h.vals.d, w = Math.min(40, 330 / n); s.set(range(n).map((i) => rect(15 + i * w, 144 - d.r ** (i + 1) * 124, w - Math.min(3, w / 4), d.r ** (i + 1) * 124, COL.p, `stroke="${COL.navy}"`)).join('') + line(12, 145, 348, 145) + text(15, 161, 'share of casts left', '')) })
      h.go('That many', () => { const n = h.vals.d; if (n === d.ans.d) return h.yes(`${d.r}<sup>${n}</sup> = ${pct(d.r ** n, 1)}, and one more would be too many. Every dimension takes its cut. It’s why importance sampling is hard when there are hundreds of unknowns.`); h.no(n > d.ans.d ? `That leaves ${pct(d.r ** n, 1)}.` : `You’d still have ${pct(d.r ** n, 1)}. You can change more than that.`) })
    } }

  // ========== The Tail ==========
  const hunt = { id: 'hunt', make: P.hunt,
    hints: [(d) => `I saw it once myself, out to the ${d.at[0].wind}. A long way out. Nobody believed me.`, 'Put a net where you get a few sightings. Then shift it until the net sits right on the edge of where they start.', 'If it’s all too shaky, have a look at how wide your nets are. About 1 is right, the same as the sea’s own.', (d) => `Old Pike always swore it was the ${d.at[1].wind}. We never spoke after that. Perhaps we should have.`],
    play(h, d) {
      h.tell('Most nights the fish keep near the harbour, in the middle of the chart. The Tail turns up a long way out, about one night in 15,000. Drag the nets and cast. Get the error under <b>5%</b> of the answer, then radio the harbour office.')
      const s = h.svg(360, 360, 'A chart of the sea round the harbour. Nets A and B can be dragged'), k = 30, X = (v) => 180 + v * k, Y = (v) => 180 - v * k, n = 4000, hid = U.el('div', { class: 'bars' }); let r = null, trips = 0, hold = null
      const two = U.el('div', { class: 'row' })
      for (const [c, v, t] of [['ax', 0, 'Net A, east'], ['ay', 1.5, 'Net A, north'], ['bx', 0, 'Net B, east'], ['by', -1.5, 'Net B, north']]) { const i = U.el('input', { type: 'range', min: -6, max: 6, step: 0.1, 'data-k': c, 'aria-label': t }); i.value = v; h.vals[c] = v; i.oninput = () => h.on() && h.put(c, +i.value); hid.append(i); h[c] = i }
      U.$('scene').append(hid); h.log([['Trips so far', 'none']])
      h.button('Radio the harbour office', office, 'office'); U.$('controls').append(two); two.style.flexWrap = 'nowrap'; two.style.gap = '18px'
      h.slide('as', { label: 'Net A, width', min: 0.4, max: 2.5, step: 0.1, val: 1, show: (v) => num(v, 1), into: two }); h.slide('bs', { label: 'Net B, width', min: 0.4, max: 2.5, step: 0.1, val: 1, show: (v) => num(v, 1), into: two })
      h.slide('safe', { label: 'Share of plain casts', min: 0, max: 60, step: 5, val: 10, show: (v) => v + '%' })
      const net = (c, t) => `<circle cx="${X(h.vals[c + 'x'])}" cy="${Y(h.vals[c + 'y'])}" r="${2 * k * h.vals[c + 's']}" fill="${COL.q}" fill-opacity=".1" stroke="${COL.q}" stroke-width="2.5" stroke-dasharray="7 5"/><circle cx="${X(h.vals[c + 'x'])}" cy="${Y(h.vals[c + 'y'])}" r="14" fill="${COL.q}" stroke="${COL.navy}" stroke-width="2.5"/>${text(X(h.vals[c + 'x']), Y(h.vals[c + 'y']) + 5, t, 'mid head pale')}`
      h.draw(() => {
        s.set(rect(0, 0, 360, 360, '#a9cfcb') + [1, 2, 3].map((v) => `<circle cx="180" cy="180" r="${v * k}" fill="${COL.p}" opacity=".16"/>`).join('') + (r ? r.fish.filter((f, i) => f.at < 0 && i % 5 === 0).map((f) => `<circle cx="${X(f.x).toFixed(1)}" cy="${Y(f.y).toFixed(1)}" r="1.4" fill="${COL.navy}" opacity=".35"/>`).join('') + r.fish.filter((f) => f.at >= 0).slice(0, 700).map((f) => `<circle cx="${X(f.x).toFixed(1)}" cy="${Y(f.y).toFixed(1)}" r="2.6" fill="#f3b73b" stroke="${COL.navy}" stroke-width=".7"/>`).join('') : '') + `<path d="M172 184v-9l8-7 8 7v9Z" fill="${COL.cream}" stroke="${COL.navy}" stroke-width="2"/>` + net('a', 'A') + net('b', 'B') + [['N', 180, 16], ['S', 180, 352], ['W', 12, 184], ['E', 348, 184]].map(([t, x, y]) => text(x, y, t, 'mid head')).join(''))
        h.log(r ? [['Sightings', big(r.hits)], ['Chance each night', r.hits ? `1 in ${big(1 / r.est)}` : 'can’t say'], ['Error, over the answer', r.hits ? pct(r.rel, 1) : 'can’t say', r.rel < 0.05], ['Effective size', big(r.ess)]] : [['Trips so far', 'none']])
      })
      h.drag(s, (x, y, what) => { if (what === 'up') { hold = null; return } const px = (x - 180) / k, py = (180 - y) / k; if (what === 'down') { const g = (c) => Math.hypot(h.vals[c + 'x'] - px, h.vals[c + 'y'] - py); hold = g('a') < g('b') ? 'a' : 'b' } if (!hold) return; for (const [c, v] of [['x', px], ['y', py]]) { h.vals[hold + c] = +clamp(v, -6, 6).toFixed(1); h[hold + c].value = h.vals[hold + c] } h.put(hold + 'x', h.vals[hold + 'x']) })
      h.go('Cast 4,000', () => { const v = h.vals, rest = (100 - v.safe) / 2; r = P.trip(d, [{ x: 0, y: 0, s: 1, k: v.safe }, { x: v.ax, y: v.ay, s: v.as, k: rest }, { x: v.bx, y: v.by, s: v.bs, k: rest }], n); trips++; sfx.plop(); h.put('safe', v.safe); h.note(!r.hits ? 'Nothing. The log would say the chance is nought.' : r.hits < 100 ? 'Yellow dots! Something huge went past. Shift a net towards them.' : r.rel < 0.05 ? 'That’s a good, steady number. But has anything been missed?' : 'Lots of sightings. The error still wants bringing down.') })
      function office() { if (!r || !r.hits) return h.note('You’ve nothing to report yet.'); if (r.rel >= 0.05) return h.no(`“An error of ${pct(r.rel, 1)}? Come back when it’s under 5%.”`); const i = r.by.findIndex((v) => v < 60); if (i >= 0) return h.no(`“That’s odd. We had a postcard from a man who saw it to the <b>${d.at[i].wind}</b>. Does your number know about that?”`); h.trips = trips; h.est = r.est; h.yes(`“One night in ${big(1 / r.est)}, give or take ${pct(2 * r.rel)}. We’ll put that on the chart.” Gran’s gone very quiet on the radio.`) }
    } }

  const ref = (owen, primer, ex) => ({ owen, primer, ex })
  return [
    { name: 'Swap Quay', at: [13, 17], topic: 'Algebra you’ll need', say: 'Gran has a fish to catch that hardly anybody’s seen. Before that, you’ll need some sums. This one’s about dividing by something and then multiplying by it again.', stages: [crates, ratios, chain], ...ref('', '1 to 18'),
      steps: [`You can divide by anything that isn’t 0, as long as you multiply by it again.`, 'A recipe in ratios turns into chances when you divide by the total.', 'Long products explode or vanish. Add logs instead.'], sum: `a = ${frac('a', 'q')} × q`, code: 'p = g ./ sum(g)              # a recipe into chances\nw = exp(sum(logp .- logq))   # a long product, done with logs' },
    { name: 'Slab Sound', at: [38, 12], topic: 'Areas and densities', say: 'The chance of landing somewhere is an area. Some areas go on for ever and still add up to something.', stages: [slabs, height, tails], ...ref('', '19 to 34'),
      steps: ['An integral is thin slabs, added up.', 'A density can be higher than 1. The area under all of it is 1.', 'A tail has a finite area only if it dies off fast enough. 1/x doesn’t, and 1/x² does.'], sum: `∫ ${p_}(x) dx = 1`, code: 'using QuadGK\nquadgk(x -> x^2, 0, 1)[1]        # 1/3\nquadgk(x -> x^-2, 1, Inf)[1]     # 1, even though it never ends' },
    { name: 'Balance Point', at: [66, 12.5], topic: 'Averages and spread', say: 'Everything you’ll be asked for is an average of something. Even a chance.', stages: [fulcrum, worth, steadier], ...ref('', '41 to 58'),
      steps: ['The mean is where the chances balance.', `To average something that depends on the fish, add up ${f_} × ${p_}.`, 'A chance is the average of a thing that’s 1 or 0.', 'The error of an average is spread ÷ √n. Ten times better costs 100 times as much.'], sum: `E(${f_}) = <span class="sum">Σ</span> ${f_}(x) ${p_}(x)`, code: 'mu = sum(f .* p)\nsigma = sqrt(sum((f .- mu).^2 .* p))\nse = sigma / sqrt(n)' },
    { name: 'Plain Net', at: [87, 19], topic: 'Simple Monte Carlo', say: 'The honest way to fish. Go where the fish are, as often as they’re there, and count.', stages: [strip, sure, empty], ...ref('', '60 to 76'),
      steps: [`Draw from ${p_}, work out ${f_} each time, and average.`, 'Give or take 2 standard errors covers the truth about 95% of the time.', 'To get a rare chance right to a tenth, you need to see it about 100 times.', 'If you’ve seen none, the log says 0 ± 0. Don’t believe it.'], sum: `μ̂ = ${frac('1', 'n')} <span class="sum">Σ</span> ${f_}(X<sub>i</sub>), &nbsp; X<sub>i</sub> ~ ${p_}`, code: 'x = rand(p, n)\ny = f.(x)\nmean(y), std(y) / sqrt(n)' },
    { name: 'The Weigh House', at: [68, 27], topic: 'The basic trick', say: 'Here’s where it starts. Fish wherever you like. Then make each fish count for more or less, to put it right.', stages: [grounds, haul, allowed], ...ref('9.1', '4, 86, 90', '9.1, 9.2'),
      steps: [`Draw from ${q_}, where you like.`, `Give each fish the weight ${w_} = ${p_} ÷ ${q_}.`, `Average ${f_} × ${w_}. It’s right on average for any ${q_} that reaches everywhere ${f_} × ${p_} isn’t 0.`, `If ${q_} also reaches everywhere ${p_} does, the weights should average 1. Check.`], sum: `μ̂ = ${frac('1', 'n')} <span class="sum">Σ</span> ${f_}(X<sub>i</sub>) ${frac(p_ + '(X<sub>i</sub>)', q_ + '(X<sub>i</sub>)')}, &nbsp; X<sub>i</sub> ~ ${q_}`, code: 'x = rand(q, n)\nw = exp.(logpdf.(p, x) .- logpdf.(q, x))\ny = f.(x) .* w\nmean(y), std(y) / sqrt(n), mean(w)   # the last should be near 1, if q > 0 wherever p is' },
    { name: 'Best Net', at: [43, 24], topic: 'Choosing q', say: 'Any net gives the right answer on average. Some take a week and some take a thousand years.', stages: [shape, slide, narrow], ...ref('9.1', '59, 87, 88, 89', '9.3 to 9.7, 9.9'),
      steps: [`The best ${q_} follows |${f_}| × ${p_}.`, 'For something rare, put the net on the edge of it.', 'Wide is safer than narrow. Light tails can make the spread infinite, and the log won’t say so.'], sum: `σ<sup>2</sup> = <span class="sum">∫</span> ${frac(`(${f_}${p_})<sup>2</sup>`, q_)} dx − μ<sup>2</sup>`, code: '# P(Z > 4), with the net moved to 4\nx = rand(Normal(4, 1), 10^4)\ny = (x .> 4) .* exp.(-4 .* x .+ 8)\nmean(y)          # 3.17e-5, to about 2%' },
    { name: 'No Labels', at: [18, 29], topic: 'Self-normalised', say: 'Ballast has sat on the scales and nobody knows what the numbers mean any more. It turns out you can manage.', stages: [nameless, which, half], ...ref('9.2', '18, 73, 92', '9.8, 9.14 to 9.16'),
      steps: [`If ${p_} or ${q_} is known only up to a constant, divide by the total weight.`, `Then ${q_} has to reach everywhere that ${p_} does.`, 'It’s slightly biased, and that fades with n.', 'For a rare chance it wants half of its casts in the ordinary sea, and it can’t beat a good plain estimate.'], sum: `μ̃ = ${frac(`<span>Σ ${f_}(X<sub>i</sub>) ${w_}<sub>i</sub></span>`, `<span>Σ ${w_}<sub>i</sub></span>`)}`, code: 'logw = logp.(x) .- logpdf.(q, x)     # logp can be missing its constant\nw = exp.(logw .- maximum(logw))\nsum(f.(x) .* w) / sum(w)' },
    { name: 'Committee Rock', at: [34, 38], topic: 'Diagnostics', say: 'How much do you trust a log? These rocks are covered in boats whose skippers trusted theirs.', stages: [voters, order, logs], ...ref('9.3', '54, 55, 68, 93', '9.11, 9.17, 9.18'),
      steps: ['The effective size is how many equal fish would be as steady.', 'If it’s small, be careful. If it’s big, you might still have missed somewhere.', `It doesn’t know about ${f_}. Look at the error of ${f_} × ${w_} too.`], sum: `n<sub>e</sub> = ${frac(`(Σ ${w_}<sub>i</sub>)<sup>2</sup>`, `Σ ${w_}<sub>i</sub><sup>2</sup>`)}`, code: 'ness = sum(w)^2 / sum(abs2, w)\nmaximum(w) / sum(w)      # the share of the heaviest fish\nmean(w)                  # should be near 1, if q > 0 wherever p is' },
    { name: 'The Shipyard', at: [60, 41], topic: 'A worked example', say: 'The boat needs a refit. Will it be done in time? Owen’s chapter has a software project that goes the same way.', stages: [critical, slow, known], ...ref('9.4', '60, 80', '9.13, 9.20, 9.22'),
      steps: ['Find out what makes the rare thing happen, and bend only that.', 'Everything you bend makes the weights more uneven.', 'If one step can be worked out exactly, don’t simulate it.'], sum: `${w_} = <span class="sum">Π</span> k<sub>j</sub> e<sup>−E<sub>j</sub>(k<sub>j</sub> − 1)</sup>, &nbsp; T<sub>j</sub> = θ<sub>j</sub>k<sub>j</sub>E<sub>j</sub>`, code: 'E = randexp(n, 7)                     # the same draws for every try\nT = E .* (theta .* k)\'\nlogw = sum(log.(k)\' .- E .* (k .- 1)\', dims = 2)' },
    { name: 'Throwback Bay', at: [85, 47], topic: 'Or throw some back', say: 'They don’t weigh anything here. They look at the same ratio you do, and throw some of the fish back.', stages: [cover, keep, weighOrBack], ...ref('9.5', '77'),
      steps: [`Find c so that c × ${q_} covers ${p_}.`, `Keep each fish with chance ${p_} ÷ c${q_}. You keep about 1 in c.`, 'Weigh them all if catching costs the most. Throw some back if handling does.'], sum: `keep with chance ${frac(p_ + '(x)', 'c ' + q_ + '(x)')}`, code: 'x = rand(q, n)\nkept = x[rand(n) .< pdf.(p, x) ./ (c .* pdf.(q, x))]' },
    { name: 'The Tilting Deck', at: [64, 54], topic: 'Exponential tilting', say: 'Tip the deck and everything slides one way. It’s the tidiest way there is to make a new net from an old one.', stages: [square, deck, odds], ...ref('9.6', '8, 16, 65, 66', '9.4, 9.5'),
      steps: [`Multiply ${p_} by e<sup>θx</sup> and scale it to add to 1.`, 'A bell slides along. A yes-or-no chance has its odds multiplied by e<sup>θ</sup>.', 'Tilt until the average sits on the edge of what you’re after.', 'The weight depends only on the total.'], sum: `${q_}(x) ∝ ${p_}(x) e<sup>θx</sup>, &nbsp; ${w_}(x) = E<sub>p</sub>(e<sup>θX</sup>) e<sup>−θx</sup>`, code: 'theta = log((k / (n - k)) * ((1 - p) / p))   # puts the average on k\nx = rand(Binomial(n, k / n), m)\nw = (1 - p + p * exp(theta))^n .* exp.(-theta .* x)' },
    { name: 'Peak Island', at: [37, 52], topic: 'Modes and Hessians', say: 'For a posterior, nobody tells you where the fish are. So climb to the top and have a look around.', stages: [summit, bell, fat], ...ref('9.7', '21 to 23, 39, 63, 82 to 84'),
      steps: [`Find the top of log ${p_}, where the slope is 0.`, 'The bend there tells you the spread.', 'Put a t there with that middle and scale. Its tails are heavier, so it’s a bit wider than the bell.'], sum: `s = ${frac('1', '√(−ℓ″(x̂))')}, &nbsp; ℓ = log ${p_}`, code: 'using Optim, ForwardDiff\nxhat = optimize(x -> -logp(x), x0, LBFGS()).minimizer\nS = inv(-ForwardDiff.hessian(logp, xhat))\nq = MvTDist(4, xhat, Matrix(Symmetric(S)))' },
    { name: 'The Walk Home', at: [13, 48], topic: 'Walks that stop', say: 'It’s a narrow wall, it’s windy, and you’ve been at the Anchor since six. What are the chances?', stages: [hurry, swap, wins], ...ref('9.8, 9.9', '14, 66, 85', '9.12, 9.24'),
      steps: ['Multiply the weights of the steps you took, and stop when the walk stops.', 'If it drifts the wrong way, turn the drift round.', 'Swap the odds, and the weight depends only on where you ended.', 'Push too hard and rare long runs carry huge weights.'], sum: `P(home) = P̃(home) × <span style="font-size:1.5em;vertical-align:middle">(</span>${frac('p', '1 − p')}<span style="font-size:1.5em;vertical-align:middle">)</span><sup>b</sup>`, code: 'function walk(p, a, b)               # steps go up with chance 1 - p\n    s = 0\n    while -a < s < b\n        s += rand() < 1 - p ? 1 : -1\n    end\n    s >= b ? (p / (1 - p))^b : 0.0\nend\nmean(walk(0.4, 3, 6) for _ in 1:10^5)' },
    { name: 'Two Shoals', at: [20, 66], topic: 'Mixtures', say: 'The last skipper here had a tiny error and half of the answer. Don’t be like him.', stages: [shoals, whose, lid], ...ref('9.11, 9.12', '64, 78, 94', '9.25, 9.26, 9.28'),
      steps: ['If there are several ways for it to happen, send a net to each.', `Whichever net caught the fish, put the whole mixture under ${p_}. With fixed numbers from each net, that’s called the balance heuristic.`, 'Mix in a share α of plain casts, and no weight goes above 1 ÷ α.'], sum: `${w_}(x) = ${frac(p_ + '(x)', `Σ α<sub>j</sub> ${q_}<sub>j</sub>(x)`)} ≤ ${frac('1', 'α<sub>plain</sub>')}`, code: 'q = MixtureModel([p, Normal(4, 1), Normal(-4, 1)], [0.1, 0.45, 0.45])\nx = rand(q, n)\nw = pdf.(p, x) ./ pdf.(q, x)          # never above 10' },
    { name: 'Credit and Debt', at: [47, 68], topic: 'Control variates and signs', say: 'The accountant lives here. Use what you already know, and keep money in and money out on separate pages.', stages: [lean, ledger], ...ref('9.10, 9.13', '9, 40, 81', '9.10, 9.27, 9.29'),
      steps: [`If ${q_} reaches everywhere ${p_} does, ${w_} averages 1. Fit a line of ${f_}${w_} on ${w_} and read it at 1.`, 'The best slope is the least-squares one.', `If ${f_} changes sign, split it into a positive part and a negative part, with a net for each.`], sum: `μ̂ = ${frac('1', 'n')} <span class="sum">Σ</span> [ ${f_}<sub>i</sub>${w_}<sub>i</sub> − β(${w_}<sub>i</sub> − 1) ]`, code: 'y = f.(x) .* w\nbeta = cov(y, w) / var(w)\nmean(y .- beta .* (w .- 1))' },
    { name: 'What If', at: [74, 66], topic: 'Reusing a catch', say: 'The last port. They never go out at all. They just keep weighing the same fish for different seas.', stages: [season, stretch, crowd], ...ref('9.14', '91, 95', '9.31, 9.32'),
      steps: [`Weigh an old catch by new chance ÷ old chance.`, 'It works for small changes. Past that, you’re down to a handful of fish.', 'Every extra thing you change takes its share.'], sum: `μ̂(θ) = ${frac('1', 'n')} <span class="sum">Σ</span> ${f_}(X<sub>i</sub>) ${frac(p_ + '(X<sub>i</sub>; θ)', p_ + '(X<sub>i</sub>; θ<sub>0</sub>)')}`, code: 'whatif(theta) = mean(f.(x) .* exp.(logpdf.(Normal(theta, 1), x) .- logpdf.(Normal(0, 1), x)))\nwhatif.(0:0.1:1)' },
    { name: 'The Tail', at: [52, 88], topic: 'The one that got away', say: 'This is it. Gran saw it once, forty years ago, and nobody believed her. Find out how often it comes.', stages: [hunt], ...ref('all of chapter 9', '86 to 95'), last: true,
      steps: ['Go and look where you haven’t been.', 'Put a net on the edge of each place it turns up, and keep some plain casts.', 'Weigh with the whole mixture. Read the error, and the effective size.', 'Then ask what you might have missed.'], sum: `${w_} = ${frac(p_, `α₀${p_} + α₁${q_}₁ + α₂${q_}₂`)}`, code: 'q = MixtureModel([MvNormal(zeros(2), I), MvNormal(a, I), MvNormal(b, I)], [0.1, 0.45, 0.45])\nX = rand(q, n)\nw = exp.(logpdf(p, X) .- logpdf(q, X))' },
  ]
})()
