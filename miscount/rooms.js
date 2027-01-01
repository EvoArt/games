// Chapter 1: the village, the castle and its puzzles. Every puzzle's sums come from puzzles.js.
const SEALS = ['garden', 'roll', 'lamps', 'party']
const PAGES = {
  levers: { title: 'Multiply the choices', steps: ['Split the job into stages.', 'Count the choices at each stage.', 'If the count at each stage never depends on what came before, multiply.'], sum: '3 levers, 2 ways each: 2 × 2 × 2 = 8', practise: '1.2, 1.3 and 1.11' },
  garden: { title: 'Turn a path into a word', steps: ['Write each route as a string of letters: L for left, U for up.', 'Every shortest route has the same letters in a different order.', 'So only choose which places the U’s go in.', 'That’s “n choose k”: n!/(k!(n − k)!).'], sum: '2 left and 2 up: 4 places, choose 2, so 6 routes', practise: '1.1 and 1.9' },
  roll: { title: 'Overcount, then divide', steps: ['Count as if the order mattered.', 'Take one real answer. Ask how many times you counted it.', 'Check it’s the same for every answer.', 'Divide by it.'], sum: 'Pairs from 4: 4 × 3 = 12 in the book, each written twice, so 6', practise: '1.4, 1.6 and 1.8' },
  lamps: { title: 'Add, take off, put back', steps: ['Add up each set on its own.', 'Take off every overlap of two, because you counted those twice.', 'Put back the overlap of all three, because you’ve now taken it off once too often.'], sum: 'A or B or C = singles − pairs + triple', practise: '1.43, 1.49 and 1.52' },
  party: { title: 'Count the way it doesn’t happen', steps: ['“At least one match” has too many cases. Turn it round.', 'Count the ways with no match: a full choice for the first guest, one fewer for each after.', 'Divide by all the ways.', 'Take it from 1.'], sum: '', practise: '1.25, 1.27 and 1.28' },
  bets: { title: 'Play the average', steps: ['Count the ways to win and divide by all the ways.', 'Multiply by what you get back for each coin.', 'If that’s more than the coin you put in, it’s a good bet. If it isn’t, walk away.', 'Keep your stakes small. A good bet only pays if you’re still there to make it.'], sum: 'A 7 that pays back 7 coins: 6/36 × 7 = 1.17 for every coin. Chapter 4 calls this expected value', practise: '1.29 and 1.33' },
  dice: { title: 'Count squares, not totals', steps: ['List outcomes that really are equally likely. For two dice that’s 36 squares, not 11 totals.', 'Mark the squares you want.', 'Divide by 36.', 'If the question changes, mark them again.'], sum: 'Total 7: 6 of 36. Difference 1: 10 of 36. Bigger one is 6: 11 of 36', practise: '1.29 and 1.36' },
}

const ROOMS = (() => {
  const { T, W, H, VW, p, sfx, say, talk, toast, wait, add, drop, puff, npc, sign, pillar, bell, lock, chest, enemy, foes, at, near, rect, box, txt, td, tt } = G
  const S = () => G.S, R = () => G.R
  const word = (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] ?? n

  // A page of the notebook, shown when a puzzle is finished.
  async function page(key, extra) {
    const k = PAGES[key]
    S().done[key] = true
    G.save()
    G.$('page-title').textContent = k.title
    G.$('page-steps').replaceChildren(...k.steps.map((s) => Object.assign(document.createElement('li'), { textContent: s })))
    G.$('page-sum').textContent = extra ?? k.sum
    G.$('page').showModal()
    await new Promise((ok) => G.$('page').addEventListener('close', ok, { once: true }))
  }
  async function seal(key, extra) {
    sfx.seal()
    for (let i = 0; i < 5; i++) puff(p.x + G.rnd(-20, 20), p.y + G.rnd(-20, 10), '#fee761', 8)
    if (!S().seals.includes(key)) S().seals.push(key)
    p.hp = S().max
    G.save()
    await wait(700)
    await page(key, extra)
    await say('Other you', S().seals.length === 4 ? 'That’s all four seals. The door in the middle of the castle will have to open now.' : `That’s ${word(S().seals.length)} of the four seals.`)
  }
  function wrong(n = 2) {
    S().wrong++
    sfx.bad()
    for (let i = 0; i < n; i++) { const a = G.rnd(0, 6.28); enemy('ghost', Math.max(24, Math.min(VW - 24, p.x + Math.cos(a) * 62)), Math.max(44, Math.min(H * T - 28, p.y + Math.sin(a) * 52))) }
  }
  const lineUp = (pts, col, w = 2) => { const g = G.g; g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }

  // ---------- The village ----------
  const town = {
    ' ': [[['t', 0]], false], '.': [[['t', 0]], false], ',': [[['t', 1]], false], f: [[['t', 2]], false], o: [[['t', 43]], false],
    T: [[['t', 0], ['t', 16]], true], P: [[['t', 0], ['t', 28]], true], B: [[['t', 0], ['t', 5]], true], M: [[['t', 0], ['t', 29]], true], w: [[['t', 0], ['t', 104]], true],
    '#': [[['t', 126]], true], '=': [[['t', 100]], true], D: [[['d', 45]], true],
    1: [[['t', 52]], true], 2: [[['t', 53]], true], 3: [[['t', 54]], true], 4: [[['t', 64]], true], 5: [[['t', 67]], true], 6: [[['t', 66]], true], 7: [[['t', 72]], true], 8: [[['t', 85]], true], 9: [[['t', 75]], true],
    a: [[['t', 48]], true], b: [[['t', 49]], true], c: [[['t', 50]], true], d: [[['t', 60]], true], e: [[['t', 63]], true], g: [[['t', 62]], true], h: [[['t', 76]], true], i: [[['t', 89]], true], j: [[['t', 79]], true],
  }
  const village = {
    name: 'The village', theme: 'town', start: [7, 9], legend: town,
    map: ['===============', '#######D#######', 'T..,...o...,..T', 'P123...o...abcP', 'T456.,.o.f.degT', 'T789...o...hijT', 'P.f....o..,...P', 'T,..w..o......T', 'T......o....f.T', 'P..,...o.,....P', 'T.f....o...M..T', 'TB...f.o.....BT', 'TPTTPTTPTTPTTPT'],
    exits: { n: { to: 'levers', open: () => S().done.count } },
    setup() {
      const whole = S().done.whole
      npc(8, 3, 100, whole ? [['The Count', 'You did it. I’ve been round twice and got the same number both times. You’ve no idea what that means to me.'], ['The Count', 'My brother’s in the pantry, counting beans. He seems happier.']] : count)
      const pair = (x, y, i, lines, sheet) => { npc(x, y, i, whole ? lines[1] : lines[0]); if (!whole) npc(x + 1, y, i, lines[0], { tint: 'ghost' }) }
      pair(2, 7, 86, [[['Baker', 'There are two of me now.'], ['Other baker', 'There are two of me now.'], ['Baker', 'We’ve only the one apron.']], [['Baker', 'Just the one of me, thanks. I’ve had enough of my own opinions.']]])
      pair(10, 8, 88, [[['Smith', 'He ate my dinner.'], ['Other smith', 'It was my dinner. I’m you.'], ['Smith', 'That’s what he keeps saying.']], [['Smith', 'I sort of miss him. He laughed at my jokes.']]])
      pair(4, 10, 85, [[['Child', 'I’m winning at hide and seek.'], ['Other child', 'I’m not.']], [['Child', 'Now I have to find myself on my own.']]])
      sign(9, 11, [['Sign', 'Welcome to Naive. Population 40.'], ['Sign', 'Somebody has crossed out 40 and written 80.']])
    },
  }
  async function count() {
    if (S().done.count) return talk([['The Count', 'The gate’s open. Four seals, and then my brother. Do mind the levers.']])
    await talk([
      ['The Count', 'I’m the Count. I count. It’s the whole job.'],
      ['The Count', 'My brother is not a careful man. Last night he counted everybody in the kingdom, and he counted them twice.'],
      ['You', 'So he got the wrong number.'],
      ['The Count', 'No. The number was right by the time he’d finished. There are twice as many of us. The extra ones are ghosts.'],
      ['The Count', 'He’s shut himself in the castle behind four seals. If you see something counted twice, divide. Go on, it’s open.'],
    ])
    S().done.count = true
    sfx.door(); G.save()
  }

  // ---------- The gatehouse: three levers, eight settings ----------
  const levers = {
    name: 'The gatehouse', exits: { s: { to: 'village' }, w: { to: 'games' }, n: { to: 'hall', open: () => S().done.levers } },
    setup(r) {
      r.seen = new Set(S().done.levers ? [0, 1, 2, 3, 4, 5, 6, 7] : [])
      r.arms = [[4, 6], [7, 5], [10, 6]].map(([x, y]) => add({
        ...at(x, y), solid: true, on: false,
        hit(e) { e.on = !e.on; sfx.hit(); note(r) },
        draw(e) { box(e.x - 7, e.y - 1, 14, 9, '#5a6988', '#262b44'); rect(e.x - 5, e.y + 1, 10, 2, '#181425'); lineUp([[e.x, e.y + 2], [e.x + (e.on ? 6 : -6), e.y - 9]], '#262b44', 4); lineUp([[e.x, e.y + 2], [e.x + (e.on ? 6 : -6), e.y - 9]], '#c0cbdc', 2); rect(e.x + (e.on ? 4 : -9), e.y - 13, 5, 5, e.on ? '#fee761' : '#e8434f') },
      }))
      sign(2, 8, [['Sign', 'GAMING ROOM. Your money cheerfully accepted.']])
      sign(4, 10, [['Sign', 'This gate opens for anybody who has seen every setting of the levers.'], ['Sign', 'Hit a lever to throw it. A tap will do.']])
      if (S().done.levers) bonus(r)
      else setTimeout(() => R() === r && note(r), 0)
    },
    async arrive(r) {
      if (S().done.met) return
      const him = add({ ...at(7, 3), draw: (e) => td(84, e.x - 8, e.y - 9 + Math.round(Math.sin(R().t * 4))) })
      await talk([['The Miscount', 'Who’s this? Hold still, I’m counting. One.'], ['The Miscount', '…Where was I? One. And two.']])
      sfx.boom(); puff(p.x - 14, p.y, '#8be9fd', 20)
      S().done.met = true
      p.trail = [[p.x - 14, p.y]]
      G.save()
      await talk([['The Miscount', 'Two of you. Dear me, it’s getting crowded.']])
      puff(him.x, him.y, '#b55088', 18); drop(him)
      await talk([['Other you', 'Oh. Hello.'], ['You', 'Hello.'], ['Other you', 'I know everything you know, but I’ve got nothing to do except think. If you’re stuck, ask me.']])
      toast('Tap a lever to throw it. Ask for a hint.')
    },
    floor(r) {
      for (let v = 0; v < 8; v++) {
        const x = v < 4 ? 32 + v * 19 : 134 + (v - 4) * 19, on = r.seen.has(v)
        box(x, 19, 16, 10, on ? '#fee761' : '#262b44', '#181425')
        for (let i = 0; i < 3; i++) if (on) lineUp([[x + 4 + i * 4, 26.5], [x + 4 + i * 4 + (v >> (2 - i) & 1 ? 1.5 : -1.5), 21.5]], v >> (2 - i) & 1 ? '#a22633' : '#262b44', 1.4)
      }
    },
    hints: (r) => (S().done.levers ? (r.chest?.open ? [] : lines('torch', [`Two choices for each torch, and there are ${word(S().torches)} of them.`, `Double it once for every torch. ${Array(S().torches).fill(2).join(' × ')}.`])) : lines('levers', ['Eight little windows over the gate. One lights up each time you find a new setting.', 'Go round in a pattern. If you only ever throw one lever at a time, you can see all eight without repeating.', 'Right, middle, right, left, right, middle, right.'])),
  }
  const lines = (key, list) => Object.assign(list, { key })
  async function note(r) {
    const v = r.arms.reduce((s, e) => s * 2 + e.on, 0)
    if (S().done.levers) return
    if (r.seen.has(v)) return
    r.seen.add(v); sfx.tick()
    if (r.seen.size < 8) return
    sfx.good(); G.busy = true
    await wait(500); G.busy = false
    await page('levers')
    await say('Other you', 'Two ways for the first, and for each of those two for the second, and for each of those two for the third. Eight.')
    bonus(r)
  }
  function bonus(r) {
    r.chest = chest(11, 9, S().done.torch)
    sign(9, 9, [['Sign', `A chest. The number is the settings you could make with ${word(S().torches)} torches, each lit or not.`], ['Sign', 'Hit a stone to turn its number. Hit the bell when you’re sure.']])
    if (S().done.torch) return
    r.lock = lock(10, 10, (n) => {
      if (r.chest.open) return
      if (n !== 2 ** S().torches) { toast(n === 2 * S().torches ? 'That’s adding. Each torch doubles it.' : n < 2 ** S().torches ? 'The chest rattles. More than that.' : 'The chest rattles. Fewer than that.'); return wrong(1) }
      r.chest.open = S().done.torch = true; S().max++; p.hp = S().max
      sfx.good(); puff(r.chest.x, r.chest.y, '#fee761', 16); toast('An extra heart'); G.save()
    })
  }

  // ---------- The gaming room: one good bet on every table, if you count ----------
  const BX = 20, BY = 36, BW = 25, BH = 23
  const spot = (t) => ({ x: BX + ((t - 2) % 6) * BW, y: BY + Math.floor((t - 2) / 6) * BH })
  const SAME = { x: 20, y: 160, w: 40, h: 22 }, DIFF = { x: 64, y: 160, w: 56, h: 22 }
  const on = (q, o, w, h) => q.x > o.x && q.x < o.x + w && q.y > o.y && q.y < o.y + h
  const bet = (q = { x: p.x, y: p.y + 2 }) => { for (let t = 2; t <= 12; t++) if (on(q, spot(t), BW, BH)) return t; return on(q, SAME, SAME.w, SAME.h) ? 'same' : on(q, DIFF, DIFF.w, DIFF.h) ? 'different' : null }
  const games = {
    name: 'The gaming room', exits: { e: { to: 'levers' } },
    setup(r) {
      r.board = P.board(); r.left = 20; r.jar = P.jar()
      r.stake = pillar(10, 7, 1, 9, 1)
      r.ten = add({ ...at(12, 7), solid: true, on: false, hit(e) { e.on = !e.on; sfx.hit(); toast(e.on ? 'Ten goes at a time' : 'One go at a time') }, draw(e) { box(e.x - 7, e.y - 1, 14, 9, '#5a6988', '#262b44'); lineUp([[e.x, e.y + 2], [e.x + (e.on ? 6 : -6), e.y - 9]], '#262b44', 4); lineUp([[e.x, e.y + 2], [e.x + (e.on ? 6 : -6), e.y - 9]], '#c0cbdc', 2); txt(e.on ? '×10' : '×1', e.x, e.y + 13, 8, '#fff', 'center', '#262b44') } })
      npc(7, 6, 111, [['Croupier', 'Go and stand on a number. Tap it again, or press the sword button, to bet. Two dice. If they come to your number, you get back what it says for every coin.'], ['Croupier', 'Or there’s the jar. Two balls out, neither goes back. Same colour or different, even money. What could be fairer?'], ['Croupier', 'The stone sets your stake. The lever’s for people in a hurry.'], ['Croupier', 'I change the prices now and then. Keeps it fresh.']])
      const sell = (tx, i, sheet, price, what, have, give) => add({ ...at(tx, 10), solid: true, async talk() {
        if (have()) return say('Shopkeeper', 'You’ve already got that.')
        if (S().coins < price) return say('Shopkeeper', `${what} ${word(price)} coins. You’ve got ${S().coins}.`)
        S().coins -= price; give(); sfx.seal(); G.save(); await say('Shopkeeper', 'Pleasure. No refunds.')
      }, draw(e) { box(e.x - 8, e.y - 1, 16, 9, '#b86f50'); if (!have()) { (sheet === 'd' ? td : tt)(i, e.x - 8, e.y - 14); txt(price, e.x, e.y + 13, 9, '#fee761', 'center', '#262b44') } } })
      sell(9, 115, 'd', 30, 'A red potion. It gets you up again, once.', () => S().potion, () => (S().potion = true))
      sell(11, 105, 't', 50, 'A bigger bag. It holds a fourth bomb. You’ll want that upstairs.', () => S().bag > 3, () => S().bag++)
      sell(13, 66, 'd', 60, 'A leather shield. That’s another heart, that is.', () => S().shield, () => { S().shield = true; S().max++; p.hp = S().max })
      if (!S().done.chips) { S().done.chips = true; r.hello = true }
    },
    async arrive(r) { if (r.hello) await talk([['Other you', 'He’s written all the prices on the floor. I think he’s got one of them wrong.']]) },
    square(r, x, y) { const b = bet({ x, y }); if (b === null) return null; const o = b === 'same' ? SAME : b === 'different' ? DIFF : { ...spot(b), w: BW, h: BH }; return { key: b, x: o.x + o.w / 2, y: o.y + o.h / 2 } },
    a(r) {
      const b = bet()
      if (b === null) return false
      if (!r.spin) play(r, b)
      return true
    },
    floor(r) {
      const here = bet()
      for (let t = 2; t <= 12; t++) { const { x, y } = spot(t); box(x, y, BW - 1, BH - 1, here === t ? '#fee761' : '#265c42', '#181425'); txt(t, x + 12, y + 7.5, 11, here === t ? '#3f2832' : '#fff'); txt('pays ' + r.board[t], x + 12, y + 16.5, 7, here === t ? '#3f2832' : '#a7f070') }
      for (const [o, name] of [[SAME, 'same'], [DIFF, 'different']]) { box(o.x, o.y, o.w, o.h, here === name ? '#fee761' : '#265c42', '#181425'); txt(name, o.x + o.w / 2, o.y + 8, 9, here === name ? '#3f2832' : '#fff'); txt('pays 2', o.x + o.w / 2, o.y + 16, 7, here === name ? '#3f2832' : '#a7f070') }
      box(20, 118, 100, 38, '#c0cbdc', '#262b44'); box(24, 114, 92, 6, '#8b9bb4', '#262b44')
      const [a, b] = r.jar
      for (let i = 0; i < a + b; i++) { const x = 28 + (i % 9) * 10, y = 125 + Math.floor(i / 9) * 11, out = r.pair?.includes(i); if (out && r.spin) continue; rect(x, y, 8, 8, i < a ? '#e8434f' : '#3e8948'); rect(x + 1, y + 1, 3, 2, 'rgba(255,255,255,.55)') }
      txt(`${a} red, ${b} green`, 70, 150, 8, '#262b44')
      // The purse over time: what the long run looks like from inside.
      const run = S().bets.run, lo = Math.min(-5, ...run), hi = Math.max(5, ...run), y = (v) => 86 - ((v - lo) / (hi - lo)) * 42
      box(178, 36, 46, 56, '#181425', '#8b9bb4'); rect(180, y(0), 42, 1, '#5a6988')
      lineUp(run.map((v, i) => [181 + (i / Math.max(1, run.length - 1)) * 40, y(v)]), '#fee761', 1.3)
      txt((S().bets.won < 0 ? '−' : '+') + Math.abs(S().bets.won), 201, 41, 8, '#fff')
      txt('stake', 168, 103, 8, '#fff', 'center', '#262b44')
    },
    top(r) {
      if (!r.show) return
      const { x, y } = r.show
      if (r.show.dice) r.show.dice.forEach((n, i) => { box(x + i * 18, y, 16, 16, i ? '#fff' : '#e8434f', '#181425'); txt(r.spin ? 1 + Math.floor(r.t * 19 + i * 3) % 6 : n, x + 8 + i * 18, y + 8, 11, i ? '#262b44' : '#fff') })
      else r.show.balls.forEach((c, i) => { rect(x + i * 14, y, 11, 11, '#181425'); rect(x + 1 + i * 14, y + 1, 9, 9, r.spin ? '#8b9bb4' : c ? '#e8434f' : '#3e8948') })
    },
    hints(r) {
      const t = bet()
      if (typeof t === 'number') { const w = P.squares(0, t); return lines('t' + t + r.board[t], [`Out of the 36 squares, how many come to ${t}? Then times what it pays back.`, `${w} in 36, and it pays back ${r.board[t]}. That’s ${w * r.board[t]} coins back for every 36 you put in. ${w * r.board[t] > 36 ? 'That’s the one he’s got wrong.' : 'He keeps the difference.'}`]) }
      const [a, b] = r.jar
      return lines('jar' + a + b, ['For the board, count squares for each total and multiply by what it pays. You want more than 36.', `For the jar, there are ${P.choose(a + b, 2)} pairs of balls in there. ${a} × ${b} of them are one of each.`, 'A quick way for the jar: take one colour from the other and square it. If that’s less than the number of balls, bet on different. If it’s more, bet on same.', 'And don’t stake it all. Even a good bet loses most of the time on some of those numbers.'])
    },
  }
  async function play(r, b) {
    const goes = r.ten.on ? 10 : 1, stake = r.stake.val, board = typeof b === 'number'
    if (S().coins < stake) {
      if (S().coins > 0) return toast('That’s more than you’ve got. Lower the stake.')
      S().coins = 5
      return void talk([['Croupier', 'Cleaned out? Sweep the floor, then, and here’s five.']])
    }
    r.spin = true
    let net = 0, n = 0, last
    const [a, g] = r.jar
    for (; n < goes && S().coins >= stake; n++) {
      if (board) last = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]
      else { const i = Math.floor(Math.random() * (a + g)); let j = Math.floor(Math.random() * (a + g - 1)); if (j >= i) j++; r.pair = [i, j]; last = [i < a, j < a] }
      const back = board ? (last[0] + last[1] === b ? r.board[b] : 0) : (last[0] === last[1]) === (b === 'same') ? 2 : 0
      const d = stake * (back - 1)
      net += d; S().coins += d; S().bets.won += d; S().bets.n++
      S().bets.run.push(S().bets.won); if (S().bets.run.length > 120) S().bets.run.shift()
      if (board) r.left--
    }
    r.show = board ? { ...{ x: 150 - 24, y: 62 }, dice: last } : { x: 124, y: 126, balls: last }
    sfx.tick()
    await wait(550)
    r.spin = false
    net > 0 ? sfx.good() : sfx.hit()
    const sum = `${net < 0 ? '−' : '+'}${Math.abs(net)}`
    toast(goes > 1 ? `${n} goes: ${sum}` : board ? `${last[0] + last[1]}. ${sum}` : `${last[0] === last[1] ? 'Same' : 'Different'}. ${sum}`)
    G.save()
    await wait(goes > 1 ? 300 : 120)
    if (R() !== r) return
    if (!board) { r.jar = P.jar(); r.pair = null; r.show = null }
    if (r.left <= 0) { r.left = 20; r.board = P.board(); toast('The croupier rubs out his prices and starts again.') }
    if (!S().done.bets && S().bets.won >= 25) { await page('bets'); await say('Croupier', 'I don’t understand it. It was working yesterday.') }
  }

  // ---------- The hall ----------
  const hall = {
    name: 'The great hall', legend: { c: [[['d', 82]], true], k: [[['d', 63]], true], t: [[['d', 65]], true] },
    map: ['', '', '', '', '   c       c   ', '', '', '', '   t       t   ', '', '  c         c  ', '', ''].map((s) => s.padEnd(15)),
    exits: { s: { to: 'levers' }, w: { to: 'garden' }, e: { to: 'roll' }, n: { to: 'keep', open: () => S().seals.length === 4 } },
    setup(r) {
      if (!S().done.whole) { enemy('slime', 90, 90); enemy('slime', 150, 100); enemy('bat', 120, 60) }
      sign(5, 3, () => talk(S().seals.length === 4 ? [['Sign', 'Four seals set. Mind your head, and his.']] : [['Sign', 'His lordship is behind four seals. The garden and what’s beyond it are to the west. The barracks and what’s beyond them are to the east.']]))
      if (!S().done.whole) npc(9, 3, 96, [['Guard', 'I’m not letting anybody through until those four stones are lit.'], ['Other guard', 'Me neither.'], ['Guard', 'You’d think two of us would be quicker.']])
      r.rug = true
    },
    floor() {
      rect(98, 34, 44, 158, '#a22633'); rect(101, 34, 1, 158, '#feae34'); rect(138, 34, 1, 158, '#feae34')
      SEALS.forEach((s, i) => { const x = 72 + i * 14 + (i > 1 ? 44 : 0); box(x, 18, 11, 11, S().seals.includes(s) ? '#fee761' : '#262b44', '#181425') })
    },
    hints: () => lines('hall' + S().seals.length, S().seals.length === 4 ? ['North. I’ll be right behind you. I haven’t got much choice.'] : ['Each puzzle gives you one seal. They’re little squares at the top, next to your hearts.', 'You can do the west side or the east side first.']),
  }

  // ---------- The garden: walk every route, then count a bigger one ----------
  const NX = [8, 5, 2], NY = [10, 7, 4]
  const hedge = (() => {
    const rows = Array.from({ length: H }, () => Array(W).fill(' '))
    for (let y = 3; y <= 11; y++) for (let x = 1; x <= 9; x++) rows[y][x] = 'h'
    for (const y of NY) for (let x = 2; x <= 8; x++) rows[y][x] = 'g'
    for (const x of NX) for (let y = 4; y <= 10; y++) rows[y][x] = 'g'
    rows[10][9] = 'g'
    return rows.map((r) => r.join(''))
  })()
  const garden = {
    name: 'The garden', map: hedge, legend: { h: [[['t', 0], ['t', 5]], true], g: [[['t', 25]], false] },
    exits: { e: { to: 'hall' }, n: { to: 'lamps', open: () => S().done.garden } },
    setup(r) {
      r.found = []; r.route = null; r.node = null
      sign(11, 9, [['Sign', 'Go in at the bottom right. Come out at the flower. Only ever walk left or up.'], ['Sign', 'The hedge would like to see every way there is, once each. Six of them.']])
      if (S().done.six) { r.found = ['LLUU', 'LULU', 'LUUL', 'ULLU', 'ULUL', 'UULL']; bigger(r) }
    },
    // Null for anywhere outside the hedge, where walking is as usual.
    maze(goal) {
      const tile = (o) => [Math.floor(o.x / T), Math.floor((o.y + 3) / T)], inside = ([x, y]) => x > 0 && x < 9 && y > 3 && y < 11, mid = ([x, y]) => ({ x: x * T + 8, y: y * T + 8 })
      const from = tile(p), to = tile(goal)
      if (!inside(to)) return null
      if (!inside(from)) return { goal: mid([NX[0], NY[0]]) }
      const seen = new Map([[from.join(), null]]), list = [from]
      for (const c of list) for (const [i, j] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) { const n = [c[0] + i, c[1] + j]; if (inside(n) && !seen.has(n.join()) && !R().solid[n[1] * W + n[0]]) { seen.set(n.join(), c); list.push(n) } }
      const far = ([x, y]) => Math.hypot(x - to[0], y - to[1]), end = list.reduce((m, c) => (far(c) < far(m) ? c : m)), steps = []
      for (let c = end; c; c = seen.get(c.join())) steps.unshift(c)
      if (steps.length < 2) return { list: [mid(from)] }
      const flat = steps[1][1] === from[1]
      let k = 1
      while (steps[k + 1] && (flat ? steps[k + 1][1] === from[1] : steps[k + 1][0] === from[0])) k++
      const m = mid(from)
      return { list: [flat ? { x: p.x, y: m.y } : { x: m.x, y: p.y }, mid(steps[k])] }
    },
    update(r) {
      if (S().done.garden && !r.route) return
      const tx = Math.floor(p.x / T), ty = Math.floor((p.y + 3) / T), i = NX.indexOf(tx), j = NY.indexOf(ty)
      if (tx > 8) { r.route = null; r.node = null; return }
      if (i < 0 || j < 0 || (r.node && r.node[0] === i && r.node[1] === j)) return
      if (!i && !j) { r.route = ''; r.pts = [[0, 0]]; r.node = [0, 0]; return }
      if (r.route === null || !r.node) return
      const di = i - r.node[0], dj = j - r.node[1]
      r.node = [i, j]
      if (di + dj !== 1 || di < 0 || dj < 0) { r.route = null; r.node = null; toast('Only left and up. Go back to the start.'); sfx.bad(); return }
      r.route += di ? 'L' : 'U'; r.pts.push([i, j]); sfx.tick()
      if (i === 2 && j === 2) finish(r)
    },
    floor(r) {
      tt(2, NX[2] * T, NY[2] * T)
      if (r.route !== null && r.pts) lineUp(r.pts.map(([i, j]) => [NX[i] * T + 8, NY[j] * T + 8]), '#e8434f', 3)
      for (let k = 0; k < 6; k++) {
        const x = 17 + (k > 4 ? 114 : k * 18), w = r.found[k]
        box(x, 17, 15, 14, w ? '#fee761' : '#262b44', '#181425')
        if (w) { let a = x + 11.5, b = 27.5; const pts = [[a, b]]; for (const c of w) { c === 'L' ? (a -= 4) : (b -= 3.6); pts.push([a, b]) } lineUp(pts, '#a22633', 1.5) }
      }
    },
    hints(r) {
      const [a, b] = S().garden
      if (S().done.garden) return []
      if (!S().done.six) return lines('six', ['Lamps on the wall show the ways you’ve found. Try never to walk one twice, because the hedge counts that against you.', 'Think of each way as a word with two L’s and two U’s. LLUU, LULU…', 'LLUU, LULU, LUUL, ULLU, ULUL, UULL.'])
      return lines('big', [`Don’t walk it. Every way is a word with ${word(a)} L’s and ${word(b)} U’s.`, `${a + b} letters. Once you know which places hold the U’s, you know the whole word. So choose ${b} places from ${a + b}.`, `${Array.from({ length: b }, (_, i) => a + b - i).join(' × ')}, divided by ${Array.from({ length: b }, (_, i) => b - i).join(' × ')}, because swapping two U’s changes nothing.`])
    },
  }
  async function finish(r) {
    G.busy = true
    const w = r.route
    await wait(350)
    G.halt()
    Object.assign(p, at(10, 10)); p.trail = []
    r.route = null; r.node = null
    G.busy = false
    if (r.found.includes(w)) { toast('The hedge has counted that one already.'); return wrong(1) }
    r.found.push(w); sfx.good()
    if (r.found.length < 6 || S().done.six) return
    S().done.six = true; G.save()
    await wait(600)
    await talk([['Other you', 'Six. And there’s a much bigger garden on the other side of this wall, look. I’m not walking that.']])
    bigger(r)
  }
  function bigger(r) {
    const [a, b] = S().garden, n = P.choose(a + b, b)
    add({ x: 200, y: 64, draw() { const c = 9, w = a * c, h = b * c, x = 208 - w / 2 - 8, y = 48; box(x - 6, y - 6, w + 12, h + 12, '#63c74d', '#265c42'); for (let i = 0; i <= a; i++) rect(x + i * c - 1, y - 1, 2, h + 2, '#e4a672'); for (let j = 0; j <= b; j++) rect(x - 1, y + j * c - 1, w + 2, 2, '#e4a672'); rect(x - 2, y - 2, 4, 4, '#fee761'); rect(x + w - 2, y + h - 2, 4, 4, '#e8434f') } })
    sign(13, 9, [['Sign', `The big garden. From the red corner to the gold one is ${word(a)} left and ${word(b)} up.`], ['Sign', 'How many ways, only ever walking left or up?']])
    if (S().done.garden) return
    r.lock = lock(11, 7, async (v) => {
      if (S().done.garden) return
      if (v !== n) { toast(v === P.perm(a + b, b) ? 'You’ve counted each way more than once.' : v === a * b ? 'That’s how many squares it has.' : v < n ? 'More ways than that.' : 'Fewer ways than that.'); return wrong() }
      S().done.garden = true
      await seal('garden', `${a} left and ${b} up: ${a + b} places, choose ${b}, so ${n} ways`)
    })
  }

  // ---------- The barracks: strike out what was written twice ----------
  const GUARDS = [87, 96, 98, 100], NAMES = ['Ann', 'Bob', 'Cat', 'Dev']
  const roll = {
    name: 'The barracks', exits: { w: { to: 'hall' }, n: { to: 'party', open: () => S().done.roll } },
    setup(r) {
      sign(2, 10, [['Sign', 'NIGHT WATCH. Two guards a night. Here is every pair, by order of the Miscount.'], ['Sign', 'Somebody has scratched underneath: Ann and Bob is the SAME as Bob and Ann. Please cross out the extras.']])
      if (S().done.pairs) return crews(r)
      post(r)
    },
    hints(r) {
      const [n, k] = S().crew
      if (S().done.roll) return []
      if (!S().done.pairs) return lines('pairs', ['Twelve cards. He’s written every pair both ways round. Hit one of each.', 'Four guards for the first place, three for the second. That’s his twelve. The real number is half of it.'])
      const p1 = P.perm(n, k), kf = P.perm(k, k)
      return lines('crews', [`Think of one crew. In how many orders could he have written its ${word(k)} names?`, `${word(k)[0].toUpperCase() + word(k).slice(1)} names go in ${Array.from({ length: k }, (_, i) => k - i).join(' × ')} = ${kf} orders. So each crew is in his book ${kf} times.`, `${p1} lines in the book, divided by ${kf}.`])
    },
  }
  function post(r) {
    const all = []
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a !== b) all.push([a, b])
    r.cards = P.shuffle(all).map(([a, b], i) => add({
      x: 48 + (i % 4) * 48, y: 52 + Math.floor(i / 4) * 34, w: 36, h: 24, pair: [a, b].sort().join(''), a, b,
      hit(e) { if (r.fixing || foes()) return; puff(e.x, e.y, '#ead4aa', 14); sfx.hit(); drop(e); r.cards = r.cards.filter((c) => c !== e); check(r) },
      draw(e) { box(e.x - 19, e.y - 13, 38, 27, '#ead4aa'); td(GUARDS[a], e.x - 17, e.y - 12); td(GUARDS[b], e.x + 1, e.y - 12); txt(NAMES[a], e.x - 9, e.y + 9, 7, '#3f2832'); txt(NAMES[b], e.x + 9, e.y + 9, 7, '#3f2832') },
    }))
  }
  async function check(r) {
    const left = new Set(r.cards.map((c) => c.pair))
    if (left.size < 6) {
      r.fixing = true
      toast('That was the last card for that pair.')
      wrong()
      await wait(1100)
      if (R() !== r) return
      r.cards.forEach(drop); post(r); r.fixing = false
      return
    }
    if (r.cards.length > 6) return
    r.fixing = true; sfx.good(); S().done.pairs = true; G.save()
    await wait(700)
    const [n, k] = S().crew
    await talk([['Other you', 'Twelve in the book, and each pair in there twice. So six.'], ['Other you', `There’s another page. Crews of ${word(k)} from ${word(n)} guards. He’s got ${P.perm(n, k)} lines. I’m not hitting all those.`]])
    if (R() !== r) return
    r.cards.forEach(drop); crews(r)
  }
  function crews(r) {
    const [n, k] = S().crew, lines = P.perm(n, k), real = P.choose(n, k)
    add({ x: 120, y: 30, draw() { box(58, 42, 124, 52, '#ead4aa'); txt(`Crews of ${k} from ${n}`, 120, 52, 10, '#3f2832'); for (let i = 0; i < n; i++) td(GUARDS[i % 4], 120 - n * 7 + i * 14 - 1, 58, { tint: i > 3 ? 'dark' : 'plain' }); txt(`Lines in the book: ${lines}`, 120, 84, 10, '#a22633') } })
    sign(5, 8, [['Sign', `The Miscount has written down every crew of ${word(k)}, in every order. ${lines} lines.`], ['Sign', 'How many crews are there really?']])
    if (S().done.roll) return
    r.lock = lock(7, 8, async (v) => {
      if (S().done.roll) return
      if (v !== real) { toast(v === lines ? 'That’s the Miscount’s number.' : lines / k === v ? `He wrote each crew more than ${word(k)} times.` : v < real ? 'More crews than that.' : 'Fewer crews than that.'); return wrong() }
      S().done.roll = true
      await seal('roll', `${lines} lines, each crew written ${P.perm(k, k)} times, so ${real} crews`)
    })
  }

  // ---------- The lamp room: the wall only counts what every lit lamp agrees on ----------
  const GLASS = [['Red', '#e8434f'], ['Blue', '#0095e9'], ['Green', '#3e8948']]
  const lampRoom = {
    name: 'The lamp room', exits: { s: { to: 'garden' } },
    setup(r) {
      r.stage = S().done.two ? 3 : 2
      r.f = P.lamps(r.stage)
      sign(3, 11, [['Sign', 'Each lamp shines on some of the stones. The wall counts the stones that EVERY lit lamp is shining on.'], ['Sign', 'Answer the bell: how many stones get light from at least one of them?']])
      set(r)
    },
    floor(r) {
      const lit = r.on
      for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) {
        const hit = lit.length && lit.every((i) => r.f.in(i, x, y))
        box(49 + x * 16, 40 + y * 16, 14, 14, hit ? (lit.length > 1 ? '#fee761' : GLASS[lit[0]][1]) : '#5a6988', '#3a4466')
        if (hit) rect(51 + x * 16, 42 + y * 16, 10, 2, 'rgba(255,255,255,.5)')
      }
      box(64, 18, 112, 12, '#181425', '#262b44')
      txt(lit.length ? `${lit.map((i) => GLASS[i][0]).join(', ').replace(/, (?=[^,]*$)/, ' and ')}: ${r.f.all(lit)}` : 'No lamps lit', 120, 24, 9, '#fee761')
    },
    hints(r) {
      if (S().done.lamps) return []
      return r.stage === 2 ? lines('two', ['Light red alone, then blue alone, and write down both numbers.', 'If you add them, a stone in both lights gets counted twice. That’s his sort of mistake.', 'Red, plus blue, take off the ones in both.'])
        : lines('three', ['Three on their own, three pairs, and all three together. Seven numbers. Write them down.', 'Add the three singles. Take off the three pairs.', 'A stone in all three was added three times and taken off three times, so it’s not in there at all. Put those back.'])
    },
  }
  function set(r) {
    r.on = []; r.gear?.forEach(drop)
    r.gear = Array.from({ length: r.stage }, (_, i) => add({
      ...at(2 + i * 2, 9), solid: true,
      hit() { r.on = r.on.includes(i) ? r.on.filter((k) => k !== i) : [...r.on, i].sort(); sfx.hit() },
      draw(e) { const on = r.on.includes(i); if (on) { G.g.globalAlpha = 0.35; rect(e.x - 9, e.y - 15, 18, 20, GLASS[i][1]); G.g.globalAlpha = 1 } box(e.x - 6, e.y - 12, 12, 13, on ? GLASS[i][1] : '#3a4466', '#181425'); if (on) rect(e.x - 3, e.y - 9, 3, 5, '#fff'); box(e.x - 7, e.y + 1, 14, 6, '#8b9bb4', '#262b44'); rect(e.x - 3, e.y + 3, 6, 2, GLASS[i][1]) },
    }))
    if (S().done.lamps) return
    const L = lock(10, 9, async (v) => {
      if (S().done.lamps || r.wait) return
      const f = r.f
      if (v !== f.any) { toast(v === f.singles ? 'You’ve counted the overlaps more than once.' : r.stage === 3 && v === f.singles - f.pairs ? 'Now the ones in all three are missing.' : v < f.any ? 'More stones than that.' : 'Fewer stones than that.'); return wrong() }
      if (r.stage === 2) {
        r.wait = true; sfx.good(); S().done.two = true; G.save()
        await talk([['Other you', `${f.all([0])} and ${f.all([1])} is ${f.singles}, less the ${f.pairs} in both. ${f.any}.`], ['Other you', 'Oh, there’s a third one coming up through the floor.']])
        if (R() !== r) return
        r.stage = 3; r.f = P.lamps(3); r.wait = false; set(r); sfx.door()
        return
      }
      S().done.lamps = true
      await seal('lamps', `${f.singles} − ${f.pairs} + ${f.triple} = ${f.any}`)
    })
    r.gear.push(L.tens, L.ones, L.bell)
    r.lock = L
  }

  // ---------- The party: how many guests before two share a birthday? ----------
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const party = {
    name: 'The party', exits: { s: { to: 'roll' } },
    setup(r) {
      const d = S().days, names = d === 12 ? MONTHS : DAYS, unit = d === 12 ? 'month' : 'day of the week'
      r.tally = {}; r.guests = []
      r.stones = names.map((name, i) => { const a = (i / d) * 6.2832 - 1.5708; return { name, x: 120 + Math.cos(a) * 88, y: 88 + Math.sin(a) * 42 } })
      sign(2, 10, [['Sign', `Guests come at random. Each goes and stands on the ${unit} they were born${d === 12 ? '' : ' on'}. If two land on the same stone they get talking and go home happy.`], ['Sign', 'Anybody left on their own takes it out on the host. That’s you.'], ['Sign', 'Set the number. TRY it as often as you like. Ring ANSWER with the smallest party where a match is more likely than not.']])
      r.n = pillar(5, 10, 2, 9, 1)
      r.try = bell(7, 9, () => invite(r), { col: '#c0cbdc', dark: '#5a6988', label: 'TRY' })
      if (!S().done.party) r.ans = bell(11, 10, () => answer(r), { label: 'ANSWER' })
    },
    floor(r) {
      for (const s of r.stones) { box(s.x - 10, s.y - 8, 20, 17, s.lit > r.t ? '#fee761' : '#8b9bb4', '#3a4466'); txt(s.name, s.x, s.y + 0.5, 8, '#262b44') }
      const rows = Object.entries(r.tally)
      txt(rows.length ? 'Matches: ' + rows.map(([k, [m, n]]) => `${k}: ${m}/${n}`).slice(-4).join('  ') : `${S().days} stones. Will any two guests share?`, 120, 24, 9, '#fff', 'center', '#262b44')
    },
    hints() {
      const d = S().days, k = P.smallest(d)
      return S().done.party ? [] : lines('party', ['You could TRY it lots of times and keep score, but that’s a lot of ghosts. Work out the chance that nobody matches instead.', `The first guest can have any of the ${d}. The second has ${d - 1} left if they’re not to match, the third ${d - 2}, and so on, each out of ${d}.`, `Keep multiplying: ${d - 1}/${d} × ${d - 2}/${d} × … Stop as soon as it drops below a half, and count your guests. The first one counts too.`, `With ${word(k - 1)} guests, no match has chance ${(1 - P.match(d, k - 1)).toFixed(2)}. See what one more does.`])
    },
  }
  async function invite(r) {
    if (r.guests.length || foes()) { toast('See to the last lot first.'); return }
    const k = r.n.val, looks = P.shuffle([85, 86, 87, 88, 98, 99, 100, 111, 112])
    r.guests = Array.from({ length: k }, (_, i) => { const s = P.pick(r.stones); return add({ x: 120, y: 88, s, i: looks[i], w8: 0.15 * i, update(e, dt) { if ((e.w8 -= dt) > 0) return; const same = r.guests.filter((o) => o.s === s).indexOf(e); e.x += (s.x + same * 7 - e.x) * Math.min(1, dt * 5); e.y += (s.y - 7 - e.y) * Math.min(1, dt * 5) }, draw: (e) => e.w8 <= 0 && td(looks[i], e.x - 8, e.y - 8, { tint: 'ghost', alpha: 0.9 }) }) })
    await wait(1100 + k * 150)
    if (R() !== r) return
    const by = new Map()
    for (const e of r.guests) by.set(e.s, [...(by.get(e.s) ?? []), e])
    const matched = [...by.values()].some((l) => l.length > 1), t = (r.tally[k] ??= [0, 0])
    t[1]++; if (matched) t[0]++
    for (const [s, l] of by) {
      if (l.length > 1) { s.lit = r.t + 1.6; puff(s.x, s.y - 6, '#ff9fae', 14); l.forEach(drop) } else { drop(l[0]); enemy('ghost', s.x, s.y - 7, { i: l[0].i }) }
    }
    r.guests = []
    matched ? sfx.heart() : sfx.bad()
  }
  async function answer(r) {
    if (S().done.party) return
    if (r.guests.length || foes()) { toast('See to the last lot first.'); return }
    const d = S().days, k = P.smallest(d), v = r.n.val, pc = (x) => Math.round(P.match(d, x) * 100) + '%'
    if (v !== k) { toast(v < k ? `With ${v}, a match is still less likely than not.` : 'It’s more likely than not, but a smaller party would do.'); return wrong() }
    S().done.party = true
    await seal('party', `${d} to choose from: ${k - 1} guests match ${pc(k - 1)} of the time, ${k} guests ${pc(k)}. With 365 days it takes 23`)
  }

  // ---------- The keep: 36 squares, one for every roll ----------
  const C = 22, OX = 60, OY = 60, SAY = ['total', 'difference', 'bigger one'], HP = [4, 5, 5]
  const cell = (x, y) => { const a = Math.floor((x - OX) / C) + 1, b = Math.floor((y - OY) / C) + 1; return a >= 1 && a <= 6 && b >= 1 && b <= 6 ? [a, b] : null }
  const keep = {
    name: 'The keep', exits: { s: { to: 'hall', open: () => S().done.whole || !S().done.keepIn } }, b: 'Think',
    // Only the board can be stood on once the fight begins.
    wall: (r, x, y) => r.on && !(x > OX + 4 && x < OX + 6 * C - 4 && y > OY + 3 && y < OY + 6 * C - 4),
    setup(r) {
      S().done.keepIn = false
      Object.assign(r, { on: false, rule: Math.min(S().rule, 2), hp: 0, stock: S().bag, bombs: [], shots: [], state: 'rest', clock: 1.6, seen: {}, rolls: 0 })
      r.hp = HP[r.rule]
      r.him = add({ x: 120, y: 26, flash: 0, update(e, dt) { e.flash = Math.max(0, e.flash - dt) }, draw(e) { if (r.gone) return; box(e.x - 12, 8, 24, 26, '#733e39'); td(84, e.x - 8, e.y - 9 + Math.round(Math.sin(r.t * 4)), { tint: e.flash ? 'flash' : 'plain' }) } })
    },
    async arrive(r) {
      if (S().done.whole) return
      S().done.keepIn = true
      Object.assign(p, { x: OX + C * 3, y: OY + C * 5.5, dir: [0, -1], trail: [] })
      r.on = true
      if (r.rule === 0 && !S().done.keepTalk) {
        S().done.keepTalk = true
        await talk([
          ['The Miscount', 'Ah. Both of you.'],
          ['The Miscount', 'Two dice, one red and one white. I add them up, and every square with that total goes off. There are eleven totals, so it could be anything!'],
          ['Other you', 'It could. But look how many squares have each one on.'],
          ['Other you', 'He’s out of reach of your sword. Put bombs down instead. When a square goes off, a bomb on it goes off at him. You’ve got a few, and they come back.'],
          ['You', 'And we stand somewhere else.'],
        ])
      } else await talk([['The Miscount', `Back again? I’m calling the ${SAY[r.rule]}.`]])
      toast('Tap a square to go there. Tap your own for a bomb.')
    },
    square(r, x, y) { const c = r.on && cell(x, y); return c ? { key: c.join(), x: OX + (c[0] - 0.5) * C, y: OY + (c[1] - 0.5) * C } : null },
    a(r) {
      if (!r.on || r.over) return !!r.on
      const c = cell(p.x, p.y + 2)
      if (!c || r.state === 'blast') return true
      const i = r.bombs.findIndex(([a, b]) => a === c[0] && b === c[1])
      if (i >= 0) { r.bombs.splice(i, 1); r.stock++; sfx.tick() } else if (r.stock > 0) { r.bombs.push(c); r.stock--; sfx.hit() } else toast('They’re all down. Stand on one to pick it up.')
      return true
    },
    update(r, dt) {
      if (!r.on || r.over) return
      const f = P.RULES[r.rule].f
      r.shots = r.shots.filter((s) => {
        s.t += dt * 1.9
        if (s.t < 1) return true
        r.hp--; r.him.flash = 0.25; sfx.boom(); puff(120, 26, '#feae34', 12); r.back = 0.9
        return false
      })
      if (r.hp <= 0 && !r.shots.length) return void beaten(r)
      if ((r.clock -= dt) > 0) return
      const pace = Math.max(0.55, 0.95 - r.rolls * 0.02)
      if (r.state === 'rest') { r.state = 'roll'; r.clock = 0.7; r.dice = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]; sfx.tick() }
      else if (r.state === 'roll') { r.state = 'warn'; r.clock = pace; r.v = f(...r.dice); r.seen[r.v] = (r.seen[r.v] ?? 0) + 1; r.rolls++; sfx.page() }
      else if (r.state === 'warn') {
        r.state = 'blast'; r.clock = 0.35; sfx.boom()
        const c = cell(p.x, p.y + 2)
        if (c && f(...c) === r.v) G.hurt(null)
        r.bombs = r.bombs.filter((b) => { if (f(...b) !== r.v) return true; r.shots.push({ x: OX + (b[0] - 0.5) * C, y: OY + (b[1] - 0.5) * C, t: 0 }); r.stock++; return false })
      } else { r.state = 'rest'; r.clock = Math.max(0.7, 1.15 - r.rolls * 0.02) }
    },
    floor(r) {
      rect(16, 32, 208, 160, '#262b44')
      const f = P.RULES[r.rule].f, big = r.rule === 0
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) {
        const x = OX + (a - 1) * C, y = OY + (b - 1) * C, v = f(a, b), hot = r.v === v && (r.state === 'warn' || r.state === 'blast')
        box(x, y, C, C, hot ? (r.state === 'blast' ? '#fff' : Math.sin(r.t * 26) > -0.3 ? '#e8434f' : '#feae34') : (a + b) % 2 ? '#8b9bb4' : '#a3b1c6', '#5a6988')
        txt(v, x + C / 2, y + C / 2, 11, hot ? '#fff' : '#3a4466')
      }
      for (let i = 1; i <= 6; i++) { txt(i, OX + (i - 0.5) * C, OY - 6, 8, '#ff8a93'); txt(i, OX - 6, OY + (i - 0.5) * C, 8, '#fff') }
      for (const [a, b] of r.bombs) tt(105, OX + (a - 0.5) * C - 8, OY + (b - 0.5) * C - 9)
    },
    top(r) {
      if (!r.on || r.gone) return
      const show = (x, n, col, ink) => { box(x, 10, 18, 18, col, '#181425'); const q = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n]; q.forEach((k) => rect(x + 4 + (k % 3) * 4, 14 + Math.floor(k / 3) * 4, 2, 2, ink)) }
      const d = r.state === 'roll' ? [1 + Math.floor(r.t * 17) % 6, 1 + Math.floor(r.t * 23) % 6] : r.dice ?? [6, 6]
      show(150, d[0], '#e8434f', '#fff'); show(172, d[1], '#fff', '#262b44')
      if (r.dice && r.state !== 'roll') txt(r.v ?? '', 206, 19, 15, '#fee761', 'center', '#262b44')
      txt(SAY[r.rule], 60, 14, 9, '#fff', 'center', '#262b44')
      for (let i = 0; i < HP[r.rule]; i++) box(38 + i * 9, 21, 8, 6, i < r.hp ? '#b55088' : '#262b44', '#181425')
      for (let i = 0; i < r.stock; i++) tt(105, 205, 60 + i * 17)
      // What has come up so far. It fills in the shape of the board.
      const vals = [...Array(13).keys()].filter((v) => P.squares(r.rule, v))
      vals.forEach((v, i) => { const y = 62 + i * 11; txt(v, 23, y, 8, '#c0cbdc'); rect(29, y - 3, Math.min(18, (r.seen[v] ?? 0) * 3), 6, r.v === v ? '#fee761' : '#0095e9') })
      for (const s of r.shots) { const x = s.x + (120 - s.x) * s.t, y = s.y + (26 - s.y) * s.t - Math.sin(s.t * 3.14) * 26; tt(105, x - 8, y - 8) }
    },
    hints: (r) => (S().done.whole ? [] : lines('keep' + r.rule, [
      ['Count the squares with each total on. There’s one 2 and one 12. How many 7s?', 'Six of the 36 squares are 7s, and no total has more. Bombs on 7s. Stand near a corner with a 2 or a 12.'],
      ['He’s changed the question, so count again. The dice haven’t changed, but the squares have.', 'A difference of 1 is on ten squares, and 0 only on six. A 5 is on two. That’s where to stand.'],
      ['The bigger of the two. One square is a 1. How many are 6s?', 'Eleven are 6s: a whole row and a whole column, less the corner they share. Stand near the 1.'],
    ][r.rule])),
  }
  async function beaten(r) {
    r.over = true; r.state = 'rest'; r.v = undefined
    r.stock = S().bag; r.bombs = []
    p.inv = 1
    if (r.rule < 2) {
      sfx.good()
      p.hp = Math.min(S().max, p.hp + 2)
      await wait(600)
      await talk(r.rule === 0
        ? [['The Miscount', 'Lucky! That was luck! Right. No more adding. I’ll take one from the other. That’ll be a fresh start.'], ['Other you', 'Same 36 squares. Look what’s written on them now.']]
        : [['The Miscount', 'Fine. Fine! Whichever die is BIGGER. Nobody can plan for that.'], ['Other you', 'Go on. Which number’s on the most squares?']])
      Object.assign(r, { rule: r.rule + 1, over: false, clock: 1.6, dice: null, seen: {}, rolls: 0 })
      r.hp = HP[r.rule]; S().rule = r.rule; G.save()
      return
    }
    G.busy = true; sfx.boom()
    for (let i = 0; i < 6; i++) { puff(120 + G.rnd(-14, 14), 26 + G.rnd(-10, 10), G.rnd(0, 1) < 0.5 ? '#feae34' : '#b55088', 14); await wait(160) }
    G.busy = false
    await talk([
      ['The Miscount', 'I only wanted it to come out right. I’d get to the end and think, did I do the baker? So I’d do the baker again.'],
      ['Other you', 'You can count everybody twice. It’s all right, as long as you know you did. You just divide by two.'],
      ['The Miscount', 'By two. Everybody?'],
      ['Other you', 'Everybody.'],
      ['The Miscount', 'That’s… oh. That’s a lot less work.'],
    ])
    r.gone = true; puff(120, 26, '#b55088', 20)
    await page('dice')
    await talk([
      ['You', 'Everybody means you as well.'],
      ['Other you', 'I know. I can do sums.'],
      ['Other you', 'If we swapped places, nobody could tell. Not even us. So there was only ever one of us.'],
      ['You', 'I’ll miss asking you things.'],
      ['Other you', 'You were only ever asking yourself.'],
    ])
    puff(p.x - 10, p.y, '#8be9fd', 26); sfx.seal()
    S().done.whole = true; p.hp = S().max; G.save()
    await wait(1500)
    await say(null, 'The castle is very quiet. You can hear one pair of footsteps.')
    r.on = false; Object.assign(p, at(7, 11), { trail: [] })
    await G.enter('village', 'n')
    await say('The Count', 'Forty! Forty. I’ve been round twice. FORTY.')
    G.finale()
  }

  return { village, levers, games, hall, garden, roll, lamps: lampRoom, party, keep }
})()
