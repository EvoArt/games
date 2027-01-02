// Chapter 2: the well and the waterworks under it. Every puzzle's sums come from puzzles.js.
const SEALS = ['mix', 'sieve', 'thin', 'best', 'smooth', 'duck', 'sett', 'mill', 'tree', 'wait']
const PAGES = {
  pump: { title: 'Nothing leaks', steps: ['List the hidden states. The badger is always in exactly one.', 'For each state, share out where it goes next. Every row adds up to 1.', 'A 0 is a pipe that isn’t there. Put one wherever a move can’t happen.', 'A state you can’t leave has a 1 back to itself.', 'Next season depends on this one and nothing earlier. That’s the Markov part.'], sum: 'Well, Sick and Gone: three rows, each adding to 1', code: 'all(sum(A, dims = 2) .≈ 1)' },
  mix: { title: 'Add up the ways in', steps: ['You don’t know which route was taken, so don’t pick one.', 'To find how much is in a state now, take each state it could have come from.', 'Multiply what was there by its pipe, then add.', 'That’s marginalising. Every route is in the total, and nobody had to list them.'], sum: '', code: 'f = A\' * f' },
  sieve: { title: 'What you saw is a sieve', steps: ['Push the water on one season.', 'In each state, let through the chance of seeing what you saw from there.', 'No test? Every state lets everything through. A missing result is a 1, never a 0.', 'What’s left at the end is the chance of the whole row of results. That’s the likelihood.', 'Divide by it to see where the badger probably is.'], sum: '', code: 'f = (A\' * f) .* w[:, t]', meet: 'BadgerInfeR does this for real badgers and imperfect tests' },
  thin: { title: 'Top it up and write it down', steps: ['Every sieve makes the water smaller. After enough of them a computer can’t tell it from nothing.', 'So fill the tank back up after each season.', 'Write down what you had to multiply by, or the likelihood is lost.', 'Keep logs. Multiplying the amounts is adding the logs.'], sum: '', code: 'c = sum(f);  loglik += log(c);  f ./= c' },
  best: { title: 'Keep only the best way in', steps: ['You want the single likeliest route, so don’t add the ways in. Keep the best one.', 'At every state, leave an arrow to where the best one came from.', 'Work in logs, and it’s only adding and comparing.', 'Pick the best finish. Then follow the arrows back.', 'This is Viterbi. Hurrying to the best-looking next step isn’t.'], sum: '', code: 'v[j, t], from[j, t] = findmax(v[:, t-1] .+ logA[:, j]);  v[j, t] += logw[j, t]' },
  smooth: { title: 'Before times after', steps: ['Send water forward from the start. It carries everything seen so far.', 'Send water back from the end. It carries everything seen later.', 'Multiply the two where they meet, and you’ve used every night there is.', 'That gives the best guess for each night. Strung together they might not be a route at all. For a route, use the arrows.'], sum: '', code: 'b = A * (w[:, t+1] .* b);  p = f .* b ./ sum(f .* b)' },
  duck: { title: 'Float a duck back', steps: ['Run the water forward and keep every amount.', 'Draw the last state from the last amounts.', 'Go back one. The odds are the amount that was there, times the pipe to where you are now.', 'Keep going to the start. You’ve drawn one whole route, and it’s always one that could happen.', 'Draw lots, and you can see how sure you are about anything.'], sum: '', code: 'x[t] = sample(1:S, Weights(f[:, t] .* A[:, x[t+1]]))' },
  sett: { title: 'One badger at a time', steps: ['Four badgers that infect each other are one big hidden state: 2⁴ of them each season. Forty would be 2⁴⁰.', 'So hold all but one still, and float a duck for that one. Then do the next.', 'Its chance of falling ill depends on how many others are sick. Don’t count it as its own neighbour.', 'Changing one badger changes the chances for the well ones round it. Multiply those in too.'], sum: '', code: 'others = count(j -> j != i && X[t, j] == SICK, group[i])', meet: 'EpidemicTrajectories.jl does this. It’s called iFFBS' },
  mill: { title: 'Take turns', steps: ['If you knew the routes, the rate would be easy. Count the chances there were, and how many were taken.', 'Only seasons that started well were chances. The last season doesn’t count, because nobody saw what came next.', 'If you knew the rate, the routes would be easy. Float ducks.', 'You know neither, so take turns. Draw one given the other, over and over. That’s Gibbs sampling.'], sum: '', code: 'p = rand(Beta(1 + fell, 1 + stayed));  X = float_back(p)' },
  tree: { title: 'When the river forks', steps: ['A family tree is a chain that splits, so do the same sums from the tips down.', 'Not finding something isn’t the same as it not being there. A poor dig lets some of “it was there” through.', 'Along a branch, add over what might have been at the far end.', 'Where two branches meet, multiply. Both of them happened.', 'Always finish the children before the parent. This is Felsenstein’s pruning.'], sum: '', code: 'L[i] = (P[left] * L[left]) .* (P[right] * L[right])' },
  wait: { title: 'Tanks in a row', steps: ['With one tank, the likeliest wait is always the shortest. It can’t remember how long it’s been.', 'Most illnesses aren’t like that.', 'So split the state into several in a row, all with the same name. It still only remembers one step.', 'The number of tanks is the shortest wait. Tanks divided by the chance of moving on is the average.'], sum: '', code: 'p = k / mean_wait' },
  under: { title: 'Two halves of every beat', steps: ['Predict. Push what you believe along the pipes. It spreads out.', 'Weigh. Multiply by the chance of what you just saw. It gathers in.', 'Seeing nothing where you looked counts as seeing something.', 'Then forget the rest. What you believe now already holds everything that came before.'], sum: 'Predict, weigh, predict, weigh. It works for submarines too', code: 'b = A\' * b;  b .*= w;  b ./= sum(b)' },
}

const ROOMS = (() => {
  const { T, W, H, VW, p, sfx, say, talk, toast, wait, add, drop, puff, npc, sign, pillar, bell, lock, enemy, foes, at, rect, box, txt, td, tt, spr, pic } = G
  const S = () => G.S, R = () => G.R
  const INK = '#181425', SLATE = '#262b44', STEEL = '#5a6988', PALE = '#c0cbdc', GOLD = '#fee761', RED = '#e8434f', WATER = '#0095e9', FOAM = '#2ce8f5', DEEP = '#124e58'
  const STATE = [['Well', 'W', '#63c74d'], ['Sick', 'S', '#f77622'], ['Gone', 'G', '#8b9bb4']]
  const word = (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] ?? n
  const Word = (n) => String(word(n)).replace(/^./, (c) => c.toUpperCase())
  const pct = (v) => Math.round(v * 100) + '%'
  const lines = (key, list) => Object.assign(list, { key })

  // ---------- Pages, seals and mistakes ----------
  async function page(key, extra) {
    const k = PAGES[key]
    S().done[key] = true
    if (extra) (S().sums ??= {})[key] = extra
    G.save()
    G.$('page-title').textContent = k.title
    G.$('page-steps').replaceChildren(...k.steps.map((s) => Object.assign(document.createElement('li'), { textContent: s })))
    G.$('page-sum').textContent = extra ?? k.sum
    G.$('page-code').textContent = k.code
    G.$('page').showModal()
    G.$('page').scrollTop = 0
    await new Promise((ok) => G.$('page').addEventListener('close', ok, { once: true }))
  }
  async function seal(key, extra) {
    sfx.seal()
    for (let i = 0; i < 5; i++) puff(p.x + G.rnd(-20, 20), p.y + G.rnd(-20, 10), FOAM, 8)
    if (!S().seals.includes(key)) S().seals.push(key)
    const n = S().seals.length
    if (n === 3 || n === 6) S().max++
    p.hp = S().max
    G.save()
    await wait(700)
    await page(key, extra)
    await say('Brock', n === 10 ? 'That’s ten. I’ve been counting lights, because they stay put. The door at the bottom will open now.' : n === 3 ? 'The door on the right of the hall has opened. I heard it just now, or I wouldn’t know.' : n === 6 ? 'Six lights. That’s the way down open.' : 'Another light’s come on.')
  }
  function wrong(n = 1) {
    S().wrong++
    sfx.bad()
    for (let i = 0; i < n; i++) { const a = G.rnd(0, 6.28); enemy('drip', Math.max(24, Math.min(VW - 24, p.x + Math.cos(a) * 62)), Math.max(44, Math.min(H * T - 28, p.y + Math.sin(a) * 52))) }
  }

  // ---------- Pipes and tanks ----------
  function line(pts, col, w = 2, dash) { const g = G.g; g.strokeStyle = col; g.lineWidth = w; g.lineCap = dash ? 'butt' : 'round'; g.lineJoin = 'round'; if (dash) { g.setLineDash(dash); g.lineDashOffset = -R().t * 18 } g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); if (dash) g.setLineDash([]) }
  function pipe(a, b, { w = 4, col = WATER, wet = true } = {}) { line([a, b], INK, w + 3); line([a, b], wet ? col : STEEL, w); if (wet) line([a, b], 'rgba(255,255,255,.45)', Math.max(1, w / 3), [3, 7]) }
  function tank(x, y, w, h, level, { num, col = STEEL, label, water = WATER } = {}) {
    box(x - w / 2, y - h / 2, w, h, SLATE, col)
    const k = Math.round(Math.max(0, Math.min(1, level)) * (h - 2))
    if (k) { rect(x - w / 2 + 1, y + h / 2 - 1 - k, w - 2, k, water); rect(x - w / 2 + 1, y + h / 2 - 1 - k, w - 2, 1, FOAM) }
    if (num !== undefined) txt(num, x, y + 0.5, 10, '#fff', 'center', INK)
    if (label) txt(label, x - w / 2 - 7, y, 10, col, 'center', INK)
  }
  const board = (x, y, w, h) => box(x, y, w, h, '#1b2438', INK)
  const slate = (s, x, y, w, col = '#fff', size = 8.5) => { box(x, y, w, 14, INK, STEEL); txt(s, x + w / 2, y + 7, size, col) }
  // A number on a stone that knocks go round, with words instead of digits if asked.
  const stone = (x, y, val, max, min = 0, label) => { const e = pillar(0, 0, val, max, min), d = e.draw; Object.assign(e, { x, y }); e.draw = (o) => { d(o); if (label) txt(label, o.x, o.y + 13, 8, '#fff', 'center', INK) }; return e }
  const ring = (x, y, f, o) => Object.assign(bell(0, 0, f, o), { x, y })
  const post = (x, y, text) => Object.assign(sign(0, 0, text), { x, y })
  function lever(x, y, { on = false, label, change }) {
    return add({ x, y, solid: true, on, hit(e) { e.on = !e.on; sfx.hit(); change?.(e) }, draw(e) { box(e.x - 7, e.y - 1, 14, 9, STEEL, SLATE); line([[e.x, e.y + 2], [e.x + (e.on ? 6 : -6), e.y - 9]], SLATE, 4); line([[e.x, e.y + 2], [e.x + (e.on ? 6 : -6), e.y - 9]], PALE, 2); rect(e.x + (e.on ? 4 : -9), e.y - 13, 5, 5, e.on ? FOAM : RED); const t = typeof label === 'function' ? label(e) : label; if (t) txt(t, e.x, e.y + 13, 8, '#fff', 'center', INK) } })
  }
  const clear = (r) => { r.gear?.forEach(drop); r.gear = [] }

  // ---------- The village ----------
  const town = {
    ' ': [[['t', 0]], false], '.': [[['t', 0]], false], ',': [[['t', 1]], false], f: [[['t', 2]], false], o: [[['t', 43]], false],
    T: [[['t', 0], ['t', 16]], true], P: [[['t', 0], ['t', 28]], true], B: [[['t', 0], ['t', 5]], true], M: [[['t', 0], ['t', 29]], true], w: [[['t', 0], ['t', 104]], true],
    '#': [[['t', 126]], true], '=': [[['t', 100]], true], D: [[['d', 45]], true],
    1: [[['t', 52]], true], 2: [[['t', 53]], true], 3: [[['t', 54]], true], 4: [[['t', 64]], true], 5: [[['t', 67]], true], 6: [[['t', 66]], true], 7: [[['t', 72]], true], 8: [[['t', 85]], true], 9: [[['t', 75]], true],
    a: [[['t', 48]], true], b: [[['t', 49]], true], c: [[['t', 50]], true], d: [[['t', 60]], true], e: [[['t', 63]], true], g: [[['t', 62]], true], h: [[['t', 76]], true], i: [[['t', 89]], true], j: [[['t', 79]], true],
  }
  const village = {
    name: 'The village', theme: 'town', start: [7, 8], legend: town,
    map: ['===============', '#######D#######', 'T.f,.......,..T', 'P123...,...abcP', 'T456.,...f.degT', 'T789...w...hijT', 'P.....ooo..,..P', 'T,..f.ooo.....T', 'T.....,o....f.T', 'P..,...o.,....P', 'T.f........M..T', 'TB...f...,...BT', 'TPTTPTTPTTPTTPT'],
    exits: {},
    setup() {
      const whole = S().done.whole
      add({ ...at(7, 5), talk: () => (S().done.count ? G.enter('pump', 'n') : say(null, 'The well. You can hear water, a long way down. You can’t see any.')) })
      npc(9, 7, 100, whole ? [['The Count', 'It’s coming up full again. Forty buckets. I did them twice, and then I stopped, because I’m not my brother.']] : count)
      npc(3, 7, 86, whole ? [['Baker', 'She had eleven loaves. I’m not complaining. She said thank you to every one.']] : [['Baker', 'I heard it at night. A sort of a slosh, and then another slosh, further left.'], ['Baker', 'So it moves. And it doesn’t move far.']])
      npc(11, 9, 88, whole ? [['Smith', 'She’s in my forge. It’s warm. I work round her.']] : [['Smith', 'I lowered a lamp down. I lowered it down on the left, and the bubbles came up on the right.'], ['Smith', 'So I know one place it wasn’t. I’ve told everybody and nobody’s impressed.']])
      npc(4, 10, 85, whole ? [['Child', 'The little one forgot my name, so I told him again. He said it was nice to hear it twice.']] : [['Child', 'If you can’t see it, how do you know it’s there?'], ['You', 'The bubbles.'], ['Child', 'That’s just bubbles.']])
      if (whole) {
        add({ ...at(5, 4), w: 26, solid: true, talk: () => talk([['Brock’s mother', 'I knew he’d be about one step from wherever he last was. So I kept looking there.'], ['Brock’s mother', 'You were doing the same, from the other side. No wonder it took so long.']]), draw: (e) => { rect(e.x - 11, e.y + 6, 22, 3, 'rgba(0,0,0,.25)'); pic('mother', 64, 0, 32, 32, e.x - 16, e.y - 24) } })
        add({ ...at(7, 4), solid: true, talk: () => talk([['Brock', 'Hello. Have we met?'], ['You', 'Yes.'], ['Brock', 'I thought so. I was happy to see you one step ago, and I can’t think why else I would be.']]), draw: (e) => spr('badger', 0, e.x - 8, e.y - 9 - (Math.sin(R().t * 5) > 0.7 ? 1 : 0)) })
      }
    },
  }
  async function count() {
    if (S().done.count) return talk([['The Count', 'Down the well. Mind the third rung. There isn’t one.']])
    await talk([
      ['The Count', 'You again. And just the one of you, I see. Good.'],
      ['The Count', 'It’s the well. There’s water in it, but the buckets come up empty. Something has got into the waterworks.'],
      ['You', 'What is it?'],
      ['The Count', 'Nobody’s seen it. We’ve seen bubbles. They come up roughly where it is, but it’s moved by the time you look.'],
      ['The Count', 'I count things I can see. This isn’t my department. My brother says it’s his, and he’s gone down with a pencil.'],
      ['The Count', 'So that’s two things to bring back.'],
    ])
    S().done.count = true
    sfx.door(); G.save()
    toast('Climb down the well.')
  }

  // ---------- The pump house: a table of chances that doesn't leak ----------
  const pumpHouse = {
    name: 'The pump house', exits: { n: { to: 'village', from: 'well' }, s: { to: 'hall', open: () => S().done.pump } },
    setup(r) {
      const done = S().done.pump, q = S().pump, first = [[2, 1, 0], [1, 1, 1], [1, 0, 2]]
      r.cells = q.table.map((row, i) => row.map((v, j) => pillar(5 + j * 3, 5 + i * 2, done ? v : first[i][j], 4)))
      const say4 = (n) => (n === 1 ? 'one is' : `${word(n)} are`)
      r.clues = [`Of every four badgers that are well, ${say4(q.a)} sick by next season.`, 'Nobody goes from well to gone. You have to be sick first.', `Of every four that are sick, ${say4(q.b)} gone by next season${q.c ? ', and one gets better' : ', and none get better'}.`, 'Gone is gone.']
      sign(2, 11, [['Sign', 'Each row is a tank. It has four buckets to pour every season, and each stone says how many go where.'], ...r.clues.map((c) => ['Sign', c]), ['Sign', 'Hit a stone to turn it. Hit the bell to start the pumps.']])
      if (!done) ring(200, 184, () => run(r), { label: 'START' })
    },
    async arrive(r) {
      if (S().done.met) return
      const him = add({ ...at(10, 3), draw: (e) => spr('badger', 0, e.x - 8, e.y - 9, { flip: true }) })
      await talk([
        ['Badger', 'Hello. Have we met?'], ['You', 'No.'],
        ['Badger', 'I wouldn’t know, you see. I only remember where I was one step ago.'],
        ['You', 'Where were you one step ago?'], ['Badger', 'Here.'],
        ['Badger', 'I’m Brock. It’s on my collar. I’m looking for somebody, and I think it’s important.'],
        ['You', 'Who?'], ['Badger', 'It must have been more than one step ago.'],
      ])
      S().done.met = true; drop(him); p.trail = [[him.x, him.y]]; G.save()
      await talk([['Brock', 'I’m good with pipes, though. A pipe only cares what’s in the tank now. It doesn’t ask how it got there.'], ['Brock', 'These pumps won’t start. The numbers are wrong. There’s a sign.']])
      toast('Tap a stone to turn it. Ask Brock for a hint.')
    },
    floor(r) {
      board(20, 46, 200, 126)
      txt('goes to', 44, 57, 8, PALE)
      STATE.forEach(([name, , col], j) => txt(name, 88 + j * 48, 57, 10, col))
      STATE.forEach(([name, , col], i) => {
        const y = 88 + i * 32, n = r.cells[i].reduce((s, e) => s + e.val, 0), ok = n === 4
        box(24, y - 11, 42, 20, SLATE, col); txt(name, 45, y - 1, 10, col)
        for (let k = 0; k < 4; k++) box(195 + k * 6, y - 7, 5, 8, k < n ? (ok ? WATER : n > 4 ? RED : WATER) : SLATE, INK)
        txt(ok ? 'full' : n < 4 ? 'leaks' : 'too many', 207, y + 7, 8, ok ? '#a7f070' : '#ff8a93')
        if (n < 4) rect(217, y - 2 + ((r.t * 22 + i * 5) % 14), 1, 3, FOAM)
      })
    },
    hints(r) {
      if (S().done.pump) return []
      const q = S().pump
      return lines('pump', ['There’s a sign at the bottom left. Each row has to pour out all four buckets, no more and no fewer.', `First row. ${Word(q.a)} to Sick and none to Gone. The rest have to go somewhere, so they stay in Well.`, `Second row. ${q.c ? 'One' : 'None'} to Well and ${word(q.b)} to Gone. The rest stay.`, 'The last row is none, none and four. Nobody comes back from Gone.'])
    },
  }
  async function run(r) {
    if (S().done.pump) return
    const t = S().pump.table, v = r.cells.map((row) => row.map((e) => e.val)), leak = v.findIndex((row) => P.sum(row) !== 4)
    if (leak >= 0) { const n = P.sum(v[leak]); toast(n < 4 ? `${STATE[leak][0]} pours out ${word(n)} of its four buckets. Some of your badgers have vanished.` : `${STATE[leak][0]} pours out ${word(n)} buckets, and it only has four.`); return wrong() }
    if (v[2][2] !== 4) { toast('Somebody has come back from Gone.'); return wrong() }
    if (v[0][2]) { toast('That lets a well badger go straight to Gone.'); return wrong() }
    const bad = v.findIndex((row, i) => row.some((x, j) => x !== t[i][j]))
    if (bad >= 0) { toast(`Nothing leaks, but the ${STATE[bad][0]} row doesn’t match the sign.`); return wrong() }
    sfx.good(); await wait(500)
    await page('pump')
    await talk([['Brock', 'There they go. Every drop goes somewhere, and no drop goes to two places.'], ['You', 'So the water’s how likely it is.'], ['Brock', 'Is it? I thought it was water.']])
    sfx.door()
  }

  // ---------- The two halls ----------
  const halls = (def) => ({ legend: { c: [[['d', 82]], true], k: [[['d', 63]], true], t: [[['d', 65]], true], r: [[['d', 42]], false] }, ...def })
  function pool(x, y, w, h) { box(x, y, w, h, DEEP, INK); for (let i = 0; i < 5; i++) { const a = (i * 37 + R().t * 7) % (w - 14); rect(x + 3 + a, y + 5 + ((i * 13) % Math.max(1, h - 9)), 9, 1, 'rgba(44,232,245,.35)') } }
  const hall = halls({
    name: 'The cistern',
    map: ['', '', '', '  c         c  ', '', '', '', '', '', '', '  c         c  ', '', ''].map((s) => s.padEnd(15)),
    exits: { n: { to: 'pump' }, w: { to: 'mix' }, e: { to: 'best', open: () => S().done.thin }, s: { to: 'deep', open: () => S().seals.length >= 6 } },
    wall: (r, x, y) => (Math.abs(x - 120) > 20 && Math.abs(x - 120) < 76) && (Math.abs(y - 76) < 18 || Math.abs(y - 144) < 18),
    setup() {
      sign(5, 3, () => talk([['Sign', 'WATERWORKS. Left: water going forward. Right: coming back. Down: staff and badgers only.'], ['Sign', S().done.thin ? S().seals.length < 6 ? 'The way down opens when there are six lights.' : 'Six lights. Mind the step.' : 'Finish the left side before you start the right. It won’t make sense the other way round.']]))
      if (!S().done.whole) { enemy('slime', 60, 110); enemy('bat', 180, 110) }
    },
    floor() { for (const [x, y] of [[48, 60], [144, 60], [48, 128], [144, 128]]) pool(x, y, 48, 32) },
    hints: () => lines('hall' + S().seals.length, [S().seals.length >= 6 ? 'Down. There’s something large down there. I don’t remember how I know.' : S().done.thin ? 'Right. The water comes back that way.' : 'Left first. The sign says so, and I trust signs. They stay written down.', 'The little lights along the top are for the rooms you’ve finished.']),
  })
  const deep = halls({
    name: 'The deep hall',
    map: ['', '', '', '', '  t         t  ', '', '', '', '  t         t  ', '', '', '', ''].map((s) => s.padEnd(15)),
    exits: { n: { to: 'hall' }, w: { to: 'sett' }, e: { to: 'tree' }, s: { to: 'under', open: () => S().seals.length >= 10 } },
    setup() {
      if (!S().done.whole) { enemy('spider', 60, 150); enemy('bat', 180, 70) }
      sign(5, 10, () => talk(S().seals.length >= 10 ? [['Sign', 'Ten lights. Please don’t tap the glass.']] : [['Sign', 'Left: animals that catch things from each other. Right: animals that are related. Ten lights for the door at the bottom.']]))
    },
    async arrive() {
      if (S().done.felt) return
      S().done.felt = true; G.save()
      await talk([['Brock', 'Did you feel that? Something went under the floor.'], ['You', 'Which way?'], ['Brock', 'It was on the left. Now I only remember that it’s on the right.']])
    },
    floor(r) {
      box(56, 52, 128, 116, DEEP, INK)
      if (!S().done.whole) { const x = 120 + Math.sin(r.t * 0.5) * 42, y = 112 + Math.sin(r.t * 0.83) * 28, g = G.g; g.fillStyle = 'rgba(12,20,40,.55)'; g.beginPath(); g.ellipse(x, y, 20, 13, 0, 0, 7); g.fill() }
      for (let i = 0; i <= 8; i++) { rect(56 + i * 16, 52, 1, 116, '#3a6a78'); if (i < 8) rect(56, 52 + i * 16, 128, 1, '#3a6a78') }
    },
    hints: () => lines('deep' + S().seals.length, S().seals.length >= 10 ? ['Down. Stay close to me. I’ll stay close to you, one step behind.'] : ['Two rooms on the left and two on the right. Either side first.']),
  })

  // ---------- The mixing room: add up the ways in ----------
  const MX = [40, 88, 136, 184], MY = [60, 100]
  const mixing = {
    name: 'The mixing room', exits: { e: { to: 'hall' }, s: { to: 'sieve', open: () => S().done.mix } },
    setup(r) {
      r.m = P.mix(S().mix); r.n = S().done.mix ? 4 : 1
      sign(12, 9, [['Sign', 'Sixty-four buckets go into Well at the start. Every season the water splits between the two tanks.'], ['Sign', `Out of four buckets in Well, ${word(r.m.a)} go${r.m.a === 1 ? 'es' : ''} to Sick. Out of four in Sick, ${word(r.m.c)} go${r.m.c === 1 ? 'es' : ''} back to Well.`], ['Sign', 'The bell wants to know how much is in Sick.']])
      npc(10, 10, 84, () => talk(S().done.mix ? [['The Miscount', 'If I’d done twenty seasons my way it’d be a million routes. Yours is forty sums.'], ['The Miscount', 'I do like a long list, though.']] : [['The Miscount', 'Oh, it’s you. I’m listing every route the water could take. Well-Well-Well, Well-Well-Sick…'], ['You', 'How many are there?'], ['The Miscount', 'Two after one season, four after two, eight after three. I’m doing twenty seasons, so a million and a bit. I’ve brought sandwiches.']]))
      if (!S().done.mix) r.lock = lock(2, 10, (v) => mixed(r, v))
    },
    async arrive(r) { if (!S().done.mix && !S().done.list) { S().done.list = true; await talk([['Brock', 'It’s him. He’s been writing since I came in. That might have been just now.'], ['Brock', 'You don’t need the routes. Work out one season, and use it to get the next.']]) } },
    floor(r) {
      board(18, 42, 204, 100)
      const { a, c, flow } = r.m
      for (let t = 0; t < 3; t++) for (const i of [0, 1]) for (const j of [0, 1]) { const wet = t + 1 < r.n, w = i ? (j ? 4 - c : c) : j ? a : 4 - a; pipe([MX[t] + 13, MY[i]], [MX[t + 1] - 13, MY[j]], { w: w + 0.5, wet }) }
      for (let t = 0; t < 4; t++) for (const s of [0, 1]) { const known = t < r.n; tank(MX[t], MY[s], 26, 22, known ? flow[t][s] / 64 : 0, { num: known ? flow[t][s] : t === r.n && s ? '?' : '', col: STATE[s][2], label: t ? '' : STATE[s][1] }) }
      txt(`Well: ${4 - a} of 4 stay, ${a} to Sick`, 120, 123, 8.5, STATE[0][2]); txt(`Sick: ${4 - c} of 4 stay, ${c} to Well`, 120, 134, 8.5, STATE[1][2])
      slate(S().done.mix ? 'Every route, added up, and never listed' : `How much is in Sick after season ${r.n}?`, 24, 17, 192, GOLD)
    },
    hints(r) {
      if (S().done.mix) return []
      const [w, s] = r.m.flow[r.n - 1], { a, c } = r.m
      return lines('mix' + r.n, [`Two pipes come into that tank. One’s from Well, with ${w} in it. The other’s from Sick, with ${s}.`, `${Word(a)} quarter${a > 1 ? 's' : ''} of ${w}, and ${word(4 - c)} quarters of ${s}. Then add.`, `${(w * a) / 4} and ${(s * (4 - c)) / 4}.`])
    },
  }
  async function mixed(r, v) {
    if (S().done.mix || r.hold) return
    const { flow, a, c } = r.m, [w, s] = flow[r.n - 1], x = flow[r.n][1]
    if (v !== x) { toast(v === flow[r.n][0] ? 'That’s what’s in Well.' : s && v === (w * a) / 4 ? 'That’s only what came from Well. Some was in Sick already.' : s && v === (s * (4 - c)) / 4 ? 'That’s only what stayed in Sick. Some came across.' : v < x ? 'More than that.' : 'Less than that.'); return wrong() }
    sfx.good(); r.n++
    if (r.n < 4) return toast(`${x}. The rest is in Well.`)
    r.hold = true; await wait(700)
    await talk([['The Miscount', `I’ve done the eight routes for three seasons. The ones that end in Sick come to… ${x}. How did you get that so fast?`], ['You', 'I never asked how the water got there. I only added up what came in.'], ['Brock', 'That’s how I do everything.']])
    S().done.mix = true
    await seal('mix', `After three seasons: ${(w * a) / 4} came from Well and ${(s * (4 - c)) / 4} stayed in Sick, so ${x} of 64`)
    sfx.door()
  }

  // ---------- The sieve room: what you saw ----------
  const SX = [56, 120, 184], SY = [84, 132]
  const sieveRoom = {
    name: 'The sieve room', exits: { n: { to: 'mix' }, s: { to: 'thin', open: () => S().done.sieve } },
    setup(r) {
      const q = S().sieve, list = [0, ...q.plates], done = S().done.sieve
      r.poured = done ? 3 : 0
      r.plates = SX.map((x, t) => SY.map((y, s) => add({
        x, y, w: 18, solid: true, i: done ? list.indexOf(P.plate(q, s, q.seen[t])) : 0, get val() { return list[this.i] },
        hit(e) { if (r.poured) return; e.i = (e.i + 1) % list.length; sfx.tick() },
        draw(e) { const v = list[e.i]; box(e.x - 11, e.y - 11, 22, 20, v === 0 ? '#3f2832' : '#8b9bb4', STATE[s][2]); for (let k = 0; k < 10; k++) rect(e.x - 9 + (k % 5) * 4, e.y + 2 + Math.floor(k / 5) * 3, 2, 2, k < v ? FOAM : INK); txt(v === 10 ? 'open' : v === 0 ? 'shut' : v, e.x, e.y - 4, v === 10 || v === 0 ? 8 : 11, '#fff', 'center', INK) },
      })))
      post(40, 176, [['Sign', 'Three seasons, and what the test said in each. The test makes mistakes.'], ['Sign', `If a badger’s sick, the test says + ${word(q.se)} times in ten. If it’s well, it still says + ${word(q.fp)} time${q.fp > 1 ? 's' : ''} in ten.`], ['Sign', 'In one season nobody had a test kit. That’s the question mark.'], ['Sign', 'Each plate lets through so many in ten. Give every tank the chance of seeing THAT result from THERE.']])
      if (!done) ring(200, 176, () => pourSieve(r), { label: 'POUR' })
    },
    floor(r) {
      const q = S().sieve
      slate(`Sick: + ${q.se} in 10`, 20, 17, 86, STATE[1][2]); slate(`Well: + ${q.fp} in 10`, 134, 17, 86, STATE[0][2])
      board(18, 46, 204, 106)
      for (let t = 0; t < 2; t++) { const wet = r.poured > t; pipe([SX[t] + 12, 84], [SX[t + 1] - 12, 84], { w: 4, wet }); pipe([SX[t] + 12, 84], [SX[t + 1] - 12, 132], { w: 2, wet }); pipe([SX[t] + 12, 132], [SX[t + 1] - 12, 132], { w: 5, wet }) }
      for (const s of [0, 1]) { txt(STATE[s][1], 30, SY[s], 12, STATE[s][2], 'center', INK); pipe([20, SY[s] + 12], [44, SY[s] + 12], { w: s ? 2 : 4 }) }
      q.seen.forEach((o, t) => { const c = o === '+' ? RED : o === '−' ? '#3e8948' : STEEL; box(SX[t] - 15, 50, 30, 15, c, INK); txt(o === '?' ? 'no test' : o, SX[t], 57.5, o === '?' ? 8 : 15) })
      for (let t = 0; t < r.poured; t++) for (const s of [0, 1]) slate(Math.round(q.f[t][s] * 10000), SX[t] - 14, SY[s] + 10, 28, FOAM)
    },
    hints(r) {
      if (S().done.sieve) return []
      const q = S().sieve, t = q.seen.findIndex((o, k) => [0, 1].some((s) => r.plates[k][s].val !== P.plate(q, s, o)))
      if (t < 0) return lines('pour', ['That looks right to me. Ring the bell.'])
      const o = q.seen[t], n = ['first', 'second', 'third'][t]
      return o === '?' ? lines('s?' + t, [`Nobody tested in the ${n} season. So what has it told you about the badger?`, 'Nothing. So it shouldn’t hold any water back. Leave both plates open.'])
        : lines('s' + o + t, [`Look at the ${n} season. Pretend the badger’s well. How often would you see that? Now pretend it’s sick.`, o === '+' ? `A well badger gets a + ${word(q.fp)} in ten, and a sick one ${word(q.se)} in ten. Those are your plates.` : `The test says + or −. If a sick badger gets + ${word(q.se)} times in ten, it gets − the other ${word(10 - q.se)}. A well one gets − ${word(10 - q.fp)} times.`])
    },
  }
  async function pourSieve(r) {
    if (r.poured) return
    const q = S().sieve
    for (let t = 0; t < 3; t++) for (const s of [0, 1]) {
      const v = r.plates[t][s].val, o = q.seen[t], x = P.plate(q, s, o)
      if (v === x) continue
      toast(v === 0 ? o === '?' ? 'No test isn’t the same as impossible. That plate’s shut.' : `The ${STATE[s][0]} plate in season ${t + 1} is shut, so nobody there could get a ${o}.` : o === '?' ? `Season ${t + 1} had no test, so it can’t hold anything back.` : v === 10 - x && o !== '?' ? `Season ${t + 1} came up ${o}. That plate’s for the other result.` : `Season ${t + 1}: how often would a ${STATE[s][0].toLowerCase()} badger get a ${o}?`)
      return wrong()
    }
    for (let i = 1; i <= 3; i++) { r.poured = i; sfx.page(); await wait(650) }
    if (R() !== r) return
    const [w, s] = q.f[2].map((v) => Math.round(v * 10000)), all = w + s, sick = P.posterior(q)
    await talk([['Brock', `I put ten thousand buckets in the top. ${w} came out of Well and ${s} out of Sick.`], ['You', `So ${all} badgers in ten thousand would have given us that row of results.`], ['Brock', `And of those ${all}, ${s} are sick. That’s ${pct(sick)}.`], ['You', 'The ones that got stopped don’t matter. They’re not our badger.']])
    S().done.sieve = true
    await seal('sieve', `${w} + ${s} = ${all} in ten thousand is the likelihood. ${s} ÷ ${all} = ${pct(sick)} is the chance it’s sick now`)
    sfx.door()
  }

  // ---------- The long pipe: running out of numbers ----------
  const PX = [34, 62, 90, 150, 178, 206]
  const longPipe = {
    name: 'The long pipe', exits: { n: { to: 'sieve' } },
    setup(r) {
      const k = S().thin
      r.out = null; r.shown = 0
      r.pumps = PX.map((x) => lever(x, 104, { on: S().done.thin, label: (e) => (e.on ? 'pump' : 'off'), change: () => { r.out = null } }))
      post(200, 184, [['Sign', 'A long record has a lot of sieves. Each of these lets through a half, a quarter, an eighth or a sixteenth.'], ['Sign', 'The gauge can’t read less than 1/64. Under that it thinks the pipe’s dry.'], ['Sign', 'A pump fills the pipe back up, and writes on its slate how many times it had to double it.'], ['Sign', 'The bell on the right wants the whole pipe. How many halvings, from end to end?']])
      ring(40, 160, () => pourThin(r), { label: 'POUR', col: PALE, dark: STEEL })
      if (S().done.thin) { r.out = P.pour(k, Array(6).fill(true)); r.shown = 6 } else r.lock = lock(7, 9, (v) => thinned(r, v))
    },
    floor(r) {
      board(18, 44, 204, 46)
      const k = S().thin, o = r.out
      let low = 0
      for (let i = 0; i < 6; i++) {
        const x = PX[i], from = i ? PX[i - 1] + 2 : 20, here = o && i < r.shown, gone = o && o.lost >= 0 && i >= o.lost
        // Before the sieve, then after it.
        const h = here && !(o.lost >= 0 && i > o.lost) ? Math.max(1, 18 * 2 ** -low) : 0
        box(from, 54, x - from, 20, SLATE, STEEL); if (h) rect(from + 1, 73 - h, x - from - 2, h, WATER)
        if (here) { low += k[i]; if (r.pumps[i].on && !gone) low = 0 }
        box(x - 2, 51, 5, 26, '#b86f50', INK); for (let j = 0; j < 4; j++) rect(x - 1, 54 + j * 6, 3, 2, INK)
        if (here && !gone && o.slate[i] !== null) slate(o.slate[i], x - 11, 76, 22, GOLD, 10)
        if (here && i === o?.lost) txt('dry', x, 84, 10, '#ff8a93', 'center', INK)
      }
      box(208, 54, 13, 20, SLATE, STEEL)
      if (o && r.shown === 6 && o.lost < 0) { const h = Math.max(1, 18 * 2 ** -low); rect(209, 73 - h, 11, h, WATER); if (low) txt('?', 214, 64, 10, GOLD, 'center', INK) }
      slate('1/64 is the least', 20, 17, 88, PALE); slate('it can read', 132, 17, 88, PALE)
      if (!S().done.thin) txt('halvings, end to end', 136, 172, 8, '#fff', 'center', INK)
    },
    hints(r) {
      if (S().done.thin) return []
      const o = r.out
      if (!o || r.shown < 6) return lines('thin0', ['Ring POUR and see how far it gets.'])
      if (o.lost >= 0) return lines('thin1', ['It ran dry. There was still some in there, but too little to read. Turn on a pump before that point.', 'There’s no prize for using fewer pumps. Turn them all on and pour again.'])
      if (o.slate[5] === null) return lines('thin2', ['It got to the end, but the last stretch hasn’t been written down. Turn the last pump on.'])
      return lines('thin3', ['Each slate says how many times that pump had to double the water. The full pipe at the end tells you nothing. The slates tell you everything.', 'Three halvings and then two more is five halvings. So add the slates up.', `${o.slate.filter((v) => v !== null).join(' + ')}.`])
    },
  }
  async function pourThin(r) {
    if (r.pouring) return
    r.pouring = true; r.out = P.pour(S().thin, r.pumps.map((e) => e.on)); r.shown = 0
    for (let i = 1; i <= 6; i++) { await wait(230); if (R() !== r) return; if (!r.out) break; r.shown = i; if (i - 1 === r.out.lost) { sfx.hurt(); break } sfx.tick() }
    r.pouring = false
    if (!r.out) return
    if (r.out.lost >= 0) { r.shown = 6; toast('The gauge says dry. That isn’t true, but it’s the best it can do.') }
    else toast(r.out.slate[5] === null ? 'Something came out of the end, but nobody wrote down how much.' : 'The pipe’s full at the end, and the slates are written.')
  }
  async function thinned(r, v) {
    if (S().done.thin) return
    const n = P.sum(S().thin)
    if (v !== n) { toast(v === 0 ? 'It looks full because you filled it. What did the slates say?' : r.out?.lost >= 0 ? 'The gauge lost track. Get the water to the end first.' : v < n ? 'More halvings than that.' : 'Fewer halvings than that.'); return wrong() }
    S().done.thin = true
    r.pumps.forEach((e) => { e.on = true }); r.out = P.pour(S().thin, Array(6).fill(true)); r.shown = 6
    await seal('thin', `${S().thin.join(' + ')} = ${n} halvings. That’s 1 in ${(2 ** n).toLocaleString('en-GB')}, and nobody had to hold a number that small`)
    await talk([['Brock', 'So small numbers go on the slate as big ones, and likelier means fewer.'], ['You', 'That’s a log. A computer’s gauge gives up at about a thousand and seventy halvings.'], ['Brock', 'I’d have given up before that.']])
    sfx.door()
  }

  // ---------- The burrows: Viterbi ----------
  const VX = [44, 92, 140, 188], VY = [56, 96, 136]
  const warren = {
    name: 'The burrows', exits: { w: { to: 'hall' }, s: { to: 'smooth', open: () => S().done.best } },
    setup(r) {
      const b = (r.b = S().burrows), step = (r.step = P.stepper(b)), done = S().done.best
      r.bad = null; r.rope = done ? b.path : null
      r.way = VX.map((_, t) => VY.map((_, s) => (done && t ? b.from[t][s] : null)))
      r.total = (t, s) => { if (!t) return b.cost[0][s]; const i = r.way[t][s]; if (i === null) return null; const v = r.total(t - 1, i); return v === null ? null : v + step(i, s) + b.cost[t][s] }
      VX.forEach((x, t) => VY.forEach((y, s) => add({
        x, y, w: 18, solid: true, t, s,
        hit(e) { if (r.rope) return; if (!t) return toast('That’s the first night. Nothing comes before it.'); const ways = [0, 1, 2].filter((i) => isFinite(step(i, s))), k = ways.indexOf(r.way[t][s]); r.way[t][s] = ways[(k + 1) % ways.length]; if (r.bad === e) r.bad = null; sfx.tick() },
        draw(e) { const v = r.total(t, s), on = r.rope?.[t] === s; box(x - 12, y - 12, 24, 23, on ? '#a22633' : '#733e39', r.bad === e ? RED : on ? GOLD : INK); txt(v ?? '·', x, y + 3.5, 13, v === null ? '#c28569' : '#fff', 'center', INK); txt('+' + b.cost[t][s], x, y - 7, 8, '#ead4aa') },
      })))
      if (!done) VY.forEach((y, s) => add({ x: 214, y, w: 10, h: 12, solid: true, hit() { haul(r, s) }, draw(e) { rect(e.x - 3, e.y - 10, 2, 18, '#733e39'); rect(e.x - 1, e.y - 10, 8, 7, GOLD); rect(e.x - 1, e.y - 4, 8, 1, '#d9902f') } }))
      post(56, 176, [['Sign', 'A badger slept in one of three burrows each night, for four nights. Nobody saw it. They saw paw prints.'], ['Sign', 'Some nights it goes off and sleeps somewhere else. Not these four.'], ['Sign', 'The little number on a burrow is how many halvings those prints cost if the badger was in there. Less is likelier.'], ['Sign', `Staying put costs ${word(b.flat) === 'no' ? 'nothing' : word(b.flat)}. Moving to the next burrow costs ${word(b.slant)}. It never skips one.`], ['Sign', 'Hit a burrow to choose where the badger came from. The big number is the total so far. Make every one as small as you can.'], ['Sign', 'Then hit the flag where the best route ends.']])
      post(184, 176, [['Sign', 'In the left rooms you added up every way in. Here you keep one way in and throw the rest out.']])
    },
    floor(r) {
      board(18, 38, 204, 116)
      slate(`Straight pipe ${r.b.flat}. Slanting pipe ${r.b.slant}. Less is likelier.`, 24, 17, 192, GOLD)
      for (let t = 1; t < 4; t++) for (let s = 0; s < 3; s++) for (let i = 0; i < 3; i++) if (Math.abs(i - s) < 2) line([[VX[t - 1] + 12, VY[i]], [VX[t] - 12, VY[s]]], STEEL, 2)
      for (let t = 1; t < 4; t++) for (let s = 0; s < 3; s++) { const i = r.way[t][s]; if (i !== null) { const a = [VX[t - 1] + 13, VY[i]], b = [VX[t] - 13, VY[s]]; pipe(a, b, { w: 3, col: r.rope ? STEEL : WATER, wet: !r.rope }) } }
      if (r.rope) line(r.rope.map((s, t) => [VX[t], VY[s]]), GOLD, 3)
    },
    hints(r) {
      if (S().done.best) return []
      const b = r.b
      for (let t = 1; t < 4; t++) for (let s = 0; s < 3; s++) if (r.way[t][s] !== b.from[t][s]) return lines(`v${t}${s}`, [`Night ${word(t + 1)}, ${['top', 'middle', 'bottom'][s]} burrow. Hit it to try each way in. Keep the one with the smallest total.`, `The ways in cost ${[0, 1, 2].filter((i) => Math.abs(i - s) < 2).map((i) => `${b.total[t - 1][i]} + ${r.step(i, s)}`).join(', or ')}. Its own ${b.cost[t][s]} is the same whichever you pick.`])
      return lines('vend', ['All the arrows are right. Now find the smallest total on the last night, and hit the flag next to it.'])
    },
  }
  async function haul(r, end) {
    const b = r.b
    if (r.rope) return
    for (let t = 1; t < 4; t++) for (let s = 0; s < 3; s++) if (r.way[t][s] !== b.from[t][s]) {
      r.bad = R().ents.find((e) => e.t === t && e.s === s && e.w === 18)
      toast(r.way[t][s] === null ? 'The burrow marked in red has no way in yet.' : 'There’s a cheaper way into the one marked in red.')
      return wrong()
    }
    if (end !== b.end) { toast('There’s a better place to finish than that.'); return wrong() }
    r.rope = b.path; sfx.good(); await wait(900)
    await talk([['Brock', 'You pulled the rope and it came all the way back to the first night.'], ['You', `The best route costs ${b.total[3][b.end]}. If you hurry to the cheapest burrow each night, you pay ${b.spent}.`], ['Brock', 'I never know if I’ve hurried.']])
    S().done.best = true
    await seal('best', `Best route: burrows ${b.path.map((s) => s + 1).join(', ')}, costing ${b.total[3][b.end]} halvings. Grabbing the cheapest each night: ${b.greedy.map((s) => s + 1).join(', ')}, costing ${b.spent}`)
    sfx.door()
  }

  // ---------- The lamp gallery: forward times backward ----------
  const LX = [50, 98, 146, 194], LY = [52, 71, 90]
  const gallery = {
    name: 'The lamp gallery', exits: { n: { to: 'best' }, s: { to: 'duck', open: () => S().done.smooth } },
    setup(r) {
      const l = (r.l = P.lamps(S().night)), done = S().done.smooth
      r.ask = done ? 3 : 0
      r.stones = LX.map((x, t) => stone(x, 126, done ? l.pick[t] + 1 : 1, 3, 1))
      post(184, 172, [['Sign', 'Four more nights, three burrows. Blue water ran forward from the first night. Pink water ran back from the last.'], ['Sign', 'Blue knows everything up to that night. Pink knows everything after it.'], ['Sign', 'Turn each stone to the burrow where the badger most likely was THAT night, using both.'], ['Sign', 'As before, a badger can’t get from burrow 1 to burrow 3 in one night.']])
      if (!done) r.gear = [ring(56, 172, () => lit(r), { label: 'LIGHT' })]
    },
    floor(r) {
      const { F, B } = r.l
      board(18, 40, 204, 68)
      slate('blue × pink', 20, 17, 86, GOLD); slate(r.ask === 0 || r.ask === 3 ? 'night by night' : r.ask === 1 ? 'for one night?' : 'for a route?', 134, 17, 86, GOLD)
      LX.forEach((x, t) => LY.forEach((y, s) => {
        const on = r.stones[t].val === s + 1
        box(x - 22, y - 8, 44, 17, on ? (r.ask ? '#a22633' : STEEL) : SLATE, on ? GOLD : INK)
        txt(F[t][s], x - 11, y + 0.5, 11, '#73c8ff', 'center', INK); txt('×', x, y + 0.5, 8, PALE); txt(B[t][s], x + 11, y + 0.5, 11, '#ff9fce', 'center', INK)
      }))
      LY.forEach((y, s) => txt(s + 1, 23, y + 0.5, 9, PALE))
      if (r.ask) { const j = r.l.jump, x = (LX[j] + LX[j - 1]) / 2; line([[LX[j - 1] + 10, LY[r.l.pick[j - 1]]], [LX[j] - 10, LY[r.l.pick[j]]]], RED, 2); txt('✗', x, LY[1], 15, RED, 'center', INK) }
    },
    hints(r) {
      if (r.ask === 3) return []
      if (r.ask === 1) return lines('q1', ['“Where was it on that one night?” The lamps were lit by asking exactly that, for each night.'])
      if (r.ask === 2) return lines('q2', ['The lamps have a jump in them that no badger can make. The rope was a whole route.'])
      const t = r.stones.findIndex((e, k) => e.val - 1 !== r.l.pick[k])
      if (t < 0) return lines('light', ['I’d ring the bell.'])
      return lines('l' + t, [`Look down the column for night ${word(t + 1)}. Multiply each blue by its pink. The biggest wins.`, `${r.l.F[t].map((v, s) => `${v} × ${r.l.B[t][s]} = ${v * r.l.B[t][s]}`).join(', ')}.`])
    },
  }
  async function lit(r) {
    const l = r.l, t = r.stones.findIndex((e, k) => e.val - 1 !== l.pick[k])
    if (t >= 0) { const v = r.stones[t].val - 1; toast(v === P.best(l.F[t]) ? `Night ${t + 1}: that’s the best on blue alone. What happened afterwards?` : v === P.best(l.B[t]) ? `Night ${t + 1}: that’s the best on pink alone.` : `Night ${t + 1}: there’s a bigger one in that column.`); return wrong() }
    sfx.good(); r.ask = 1; clear(r)
    r.stones.forEach((e) => { e.hit = () => toast('The lamps are lit.') })
    await talk([['Brock', 'They’re lit. Let me walk it. First night, second night…'], ['Brock', `I can’t get from burrow ${l.pick[l.jump - 1] + 1} to burrow ${l.pick[l.jump] + 1} in one night. There’s no pipe.`], ['You', 'But each one’s the best guess for its own night.'], ['Brock', 'Then it’s four good answers to four questions. It isn’t a walk.'], ['Brock', 'So. You’ve got lamps here, and you had a rope upstairs. Somebody asks where the badger was on the second night, and nothing else. Which do you show them?']])
    if (R() !== r) return
    const pick = (i) => () => answer(r, i)
    r.gear = [ring(72, 172, pick('lamps'), { label: 'LAMPS' }), ring(128, 172, pick('rope'), { label: 'ROPE', col: PALE, dark: STEEL })]
    toast('Where was it on one night? Lamps or rope?')
  }
  async function answer(r, a) {
    if (r.busy || r.ask > 2) return
    if (a !== (r.ask === 1 ? 'lamps' : 'rope')) { toast(r.ask === 1 ? 'The rope’s the best whole route. Its second night might not be the best second night.' : 'Nobody could walk the lamps. Look at the red line.'); return wrong() }
    r.busy = true; sfx.good()
    if (r.ask === 1) { r.ask = 2; await say('Brock', 'Somebody else wants to draw one line on a map, from the first night to the last. What do you give them?'); toast('One whole route. Lamps or rope?'); r.busy = false; return }
    r.ask = 3; clear(r); S().done.smooth = true
    await seal('smooth', `Night by night: ${r.l.pick.map((s) => s + 1).join(', ')}. Best whole route: ${r.l.route.map((s) => s + 1).join(', ')}`)
    sfx.door()
  }

  // ---------- The duck pond: drawing a whole route ----------
  const DX = [56, 120, 184], DY = [60, 100]
  const DUCK = ['..yy..', '..ykoo', 'y.yy..', 'yyyyy.', '.yyyy.']
  const duckAt = (x, y) => DUCK.forEach((row, j) => [...row].forEach((c, i) => c !== '.' && rect(Math.round(x) - 3 + i, Math.round(y) - 3 + j, 1, 1, c === 'y' ? GOLD : c === 'o' ? '#f77622' : INK)))
  const duckPond = {
    name: 'The duck pond', exits: { n: { to: 'smooth' } },
    setup(r) {
      const done = S().done.duck
      r.d = S().duck; r.k = done ? 3 : 0; r.at = [null, 0, 1]   // the duck finishes in Sick, and was in Well before that
      r.ducks = done ? Array.from({ length: 14 }, () => ({ x: P.floatBack(r.d.f, r.d.A), o: G.rnd(0, 6) })) : []
      r.stones = [stone(72, 160, 0, 9, 0, 'Well'), stone(112, 160, 0, 9, 0, 'Sick')]
      post(200, 184, [['Sign', 'The water has been run forward, and every tank is marked with how much was in it.'], ['Sign', 'Now a duck floats back from the end to the start. At each step it picks a tank, and you set the odds.'], ['Sign', 'Three to two is the same as six to four. The stones only care about the shares.'], ['Sign', 'Sick ones never get better in this pond. There’s no pipe from Sick to Well.']])
      if (!done) ring(160, 160, () => float(r), { label: 'FLOAT' })
    },
    floor(r) {
      const { a, f } = r.d, wet = true
      board(18, 42, 204, 78)
      for (let t = 0; t < 2; t++) { pipe([DX[t] + 13, 60], [DX[t + 1] - 13, 60], { w: 5 - a, wet }); pipe([DX[t] + 13, 60], [DX[t + 1] - 13, 100], { w: a + 1, wet }); pipe([DX[t] + 13, 100], [DX[t + 1] - 13, 100], { w: 5, wet }); const x = (DX[t] + DX[t + 1]) / 2; txt(`${4 - a}/4`, x, 51, 8, '#fff', 'center', INK); txt(`${a}/4`, x + 11, 76, 8, '#fff', 'center', INK); txt('all', x, 110, 8, '#fff', 'center', INK) }
      DX.forEach((x, t) => DY.forEach((y, s) => tank(x, y, 26, 22, f[t][s] / 8, { num: f[t][s], col: STATE[s][2], label: t ? '' : STATE[s][1] })))
      if (r.k > 0 && r.k < 3) { const t = 3 - r.k; duckAt(DX[t] + 9, DY[r.at[t]] - 9 + Math.sin(r.t * 4)) }
      for (const d of r.ducks) { const u = 2 - ((r.t * 0.5 + d.o) % 2.4), t = Math.max(0, Math.min(1, Math.floor(u))), k = Math.max(0, Math.min(1, u - t)); duckAt(DX[t] + (DX[t + 1] - DX[t]) * k, DY[d.x[t]] + (DY[d.x[t + 1]] - DY[d.x[t]]) * k + Math.sin(r.t * 3 + d.o)) }
      slate(r.k > 2 ? 'every route here' : r.k ? `season ${4 - r.k}: ${STATE[r.at[3 - r.k]][0]}` : 'the duck starts', 20, 17, 88, GOLD); slate(r.k > 2 ? 'could happen' : r.k ? `season ${3 - r.k}: ? to ?` : 'at season 3: ? to ?', 132, 17, 88, GOLD)
      if (r.got) txt(`200 ducks: ${r.got[0]} came from Well, ${r.got[1]} from Sick`, 120, 127, 8.5, '#fff', 'center', INK)
    },
    hints(r) {
      const { a, f } = r.d
      if (r.k > 2) return []
      return lines('duck' + r.k, [
        ['Nothing comes after season three. So the odds are just how much water got to each tank.', `${f[2][0]} to ${f[2][1]}.`],
        [`The duck’s in Sick at season three. At season two there was ${f[1][0]} in Well and ${f[1][1]} in Sick. But how much of each went the duck’s way?`, `From Well, ${a} quarter${a > 1 ? 's' : ''} of ${f[1][0]} went to Sick. From Sick, all four quarters of ${f[1][1]}. Work in quarters.`, `${f[1][0] * a} to ${f[1][1] * 4}${f[1][0] * a === r.d.odds[1][0] ? '' : `, which is ${r.d.odds[1].join(' to ')}`}.`],
        ['The duck’s in Well at season two. Which tanks have a pipe to Well?', 'There’s no pipe from Sick to Well. So it doesn’t matter how much was in Sick. Anything to none.'],
      ][r.k])
    },
  }
  async function float(r) {
    if (r.k > 2 || r.busy) return
    const [w, s] = r.stones.map((e) => e.val), o = r.d.odds[r.k], t = 2 - r.k, f = r.d.f[t]
    if (w + s === 0) return toast('None to none. The duck just sits there.')
    if (w * o[1] !== s * o[0]) { toast(r.k === 2 ? 'Some ducks got stuck. Nothing flows from Sick to Well.' : r.k && w * f[1] === s * f[0] ? 'That’s how much water was there. How much of it went the duck’s way?' : r.k ? 'Multiply each tank by its pipe to where the duck is now.' : 'Read the two tanks at season 3.'); return wrong() }
    r.busy = true; sfx.good()
    const q = o[0] / (o[0] + o[1]), n = Array.from({ length: 200 }, () => Math.random() < q).filter(Boolean).length
    r.got = [n, 200 - n]
    r.k++
    await wait(900)
    if (r.k === 1) await say('Brock', 'That’s most of them sorted. Follow the one that came out of Sick. Where was it the season before?')
    if (r.k === 2) await say('Brock', 'This one came from Well. Where was it before that? There’s a trick to this one.')
    r.stones.forEach((e) => { e.val = 0 }); r.busy = false; r.got = r.k > 2 ? null : r.got
    if (r.k < 3) return
    r.ducks = Array.from({ length: 14 }, () => ({ x: P.floatBack(r.d.f, r.d.A), o: G.rnd(0, 6) }))
    await wait(1400)
    await talk([['Brock', 'Look at them all. They don’t agree with each other.'], ['You', 'They’re not meant to. Where they agree, we’re sure. Where they don’t, we aren’t.'], ['Brock', 'And each one only had to look one step along. I could be a duck.']])
    S().done.duck = true
    await seal('duck', `In Sick at season 3, so the odds for season 2 are ${r.d.f[1][0]} × ${r.d.a} to ${r.d.f[1][1]} × 4, or ${r.d.odds[1].join(' to ')}`)
    sfx.door()
  }

  // ---------- The sett: badgers that infect each other ----------
  const CX = [72, 104, 136, 168], CY = [46, 67, 88, 109], WHO = ['Nettle', 'Dock', 'Moss', 'Sedge']
  const cellAt = (x, y, s, { edge = INK, w = 28 } = {}) => { box(x - w / 2, y - 9, w, 18, s ? '#8a3f14' : '#265c42', edge); txt(s ? 'S' : 'W', x, y + 0.5, 11, STATE[s][2], 'center', INK) }
  const settRoom = {
    name: 'The sett', exits: { e: { to: 'deep' }, s: { to: 'mill', open: () => S().done.sett } },
    setup(r) {
      const q = (r.q = S().sett), done = S().done.sett, me = WHO[q.me]
      r.two = S().done.press; r.marks = new Set(done ? q.touched.flatMap((v, i) => (v ? [i] : [])) : [])
      r.cells = WHO.map((_, i) => add({ x: CX[1], y: CY[i], w: 28, h: 18, off: !r.two || done, hit() { if (this.off) return; if (i === q.me) return toast(`${me} is the one you’re changing. Who else does it matter to?`); r.marks.has(i) ? r.marks.delete(i) : r.marks.add(i); sfx.tick() } }))
      r.stones = [0, 1, 2].map((t) => stone(CX[t] + 16, 142, r.two ? q.others[t] : 0, 4))
      if (r.two) r.stones.forEach((e) => { e.hit = () => toast('Those are right already.') })
      post(40, 172, [['Sign', 'Four badgers in one sett. This is a guess at who was sick in each of four seasons.'], ['Sign', `We’re about to throw out our guess for ${me} and draw a new one. The other three hold still.`], ['Sign', `The more sick neighbours a badger has, the likelier it is to fall ill. So under each gap, set how many OTHERS were sick at the start of it.`]])
      if (!done) ring(200, 142, () => pressed(r), { label: 'CHECK' })
    },
    floor(r) {
      const { x, me } = r.q
      board(18, 34, 172, 92)
      slate(S().done.sett ? 'one badger at a time' : r.two ? `If ${WHO[me]} changed in season 2, whose next step changes?` : `Redrawing ${WHO[me]}. How many others are sick?`, 20, 17, 200, GOLD)
      WHO.forEach((n, i) => { txt(n, 38, CY[i], 9, i === me ? GOLD : '#fff'); x[i].forEach((s, t) => { if (t) line([[CX[t - 1] + 14, CY[i]], [CX[t] - 14, CY[i]]], STEEL, 2); cellAt(CX[t], CY[i], s, { edge: i === me ? GOLD : r.marks.has(i) && t === 1 ? FOAM : INK }); if (r.marks.has(i) && t === 1) { box(CX[t] - 15, CY[i] - 10, 30, 2, FOAM, FOAM); box(CX[t] - 15, CY[i] + 8, 30, 2, FOAM, FOAM) } }) })
      if (!r.two) txt('sick others', 38, 143, 8, '#fff', 'center', INK)
      r.stones.forEach((e, t) => line([[CX[t] + 16, 126], [CX[t] + 16, 130]], GOLD, 1))
    },
    hints(r) {
      const { me, x, touched } = r.q
      if (S().done.sett) return []
      if (!r.two) return lines('sett1', [`For each gap, look at the column on its left. Count the S’s.`, `Don’t count ${WHO[me]}. You can’t catch it from yourself.`, `${r.q.others.join(', ')}.`])
      return lines('sett2', [`Say ${WHO[me]} had been sick in season two after all. Who could have caught it from ${WHO[me]} by season three?`, `Only somebody who was still well in season two. The sick ones have already got it.`, `${WHO.filter((_, i) => touched[i]).join(' and ')}. Hit ${touched.filter(Boolean).length > 1 ? 'them' : 'that one'} in the season two column.`])
    },
  }
  async function pressed(r) {
    const { x, me, others, touched } = r.q
    if (S().done.sett || r.busy) return
    if (!r.two) {
      const t = r.stones.findIndex((e, k) => e.val !== others[k])
      if (t >= 0) { toast(r.stones[t].val === others[t] + x[me][t] && x[me][t] ? `You’ve counted ${WHO[me]} as a neighbour of itself.` : `Look again at season ${t + 1}. How many others are sick?`); return wrong() }
      r.busy = true; sfx.good(); S().done.press = true; G.save()
      await talk([['You', `That’s what ${WHO[me]} was up against. Now we can float a duck for it.`], ['Brock', 'But the others were looking at it as well. If you change it, doesn’t that change what they were up against?'], ['You', 'It does. Somebody’s next step would have to be worked out again.']])
      if (R() !== r) return
      r.two = true; r.busy = false; r.cells.forEach((c) => { c.off = false }); r.stones.forEach((e) => { e.hit = () => toast('Those are right already.') })
      return toast('Hit everybody it matters to, in the season 2 column.')
    }
    const extra = [...r.marks].find((i) => !touched[i]), miss = touched.findIndex((v, i) => v && !r.marks.has(i))
    if (extra !== undefined) { toast(`${WHO[extra]} is sick in season 2 already. It can’t catch it again.`); return wrong() }
    if (miss >= 0) { toast('There’s a well one you’ve missed.'); return wrong() }
    r.busy = true; sfx.good(); r.cells.forEach((c) => { c.off = true }); S().done.sett = true
    await wait(500)
    await seal('sett', `Redrawing ${WHO[me]}: sick others ${others.join(', ')}. Its own next steps, times ${WHO.filter((_, i) => touched[i]).join(' and ')}’s`)
    sfx.door()
  }

  // ---------- The mill: Gibbs ----------
  const BINS = 24
  const millRoom = {
    name: 'The mill', exits: { n: { to: 'sett' } },
    setup(r) {
      r.q = S().mill; r.gear = []
      post(200, 184, [['Sign', 'Three badgers, and say we know exactly what happened to them. What’s the chance of falling ill in a season?'], ['Sign', 'FELL: how many times did a well one turn sick? STAYED: how many times did a well one stay well?'], ['Sign', 'Getting better is somebody else’s job.']])
      if (S().done.counted) return grind(r)
      r.stones = [stone(56, 144, 0, 15, 0, 'FELL'), stone(104, 144, 0, 15, 0, 'STAYED')]
      r.gear = [...r.stones, ring(152, 144, () => counted(r), { label: 'CHECK' })]
    },
    floor(r) {
      if (!r.c) {
        board(18, 42, 204, 68)
        r.q.x.forEach((row, i) => row.forEach((s, t) => { const x = 46 + t * 30, y = 55 + i * 21; if (t) line([[x - 16, y], [x - 13, y]], PALE, 2); cellAt(x, y, s, { w: 24 }) }))
        slate('count the chances', 20, 17, 88, GOLD); slate('and who took them', 132, 17, 88, GOLD)
        return
      }
      const { c } = r
      slate(`rate now: ${r.p.toFixed(2)}`, 20, 17, 88, GOLD); slate(`turns: ${r.n}`, 132, 17, 88, GOLD)
      board(18, 42, 84, 86); board(106, 42, 116, 86)
      c.y.forEach((row, i) => row.forEach((o, t) => { const s = r.x?.[i][t]; box(23 + t * 9, 45 + i * 6.7, 8, 6, s === undefined ? SLATE : s ? '#f77622' : '#3e8948', INK); if (o) rect(26 + t * 9, 47 + i * 6.7, 2, 2, '#fff') }))
      const top = Math.max(6, ...r.bars)
      r.bars.forEach((v, i) => { const h = Math.round((v / top) * 62); rect(110 + i * 4.5, 114 - h, 4, h, WATER) })
      rect(108, 114, 112, 1, PALE); txt('0', 111, 121, 8, PALE); txt('chance of falling ill', 160, 121, 8, PALE); txt('0.6', 213, 121, 8, PALE)
      if (S().done.mill) { const x = 110 + (c.rate / 0.6) * BINS * 4.5; rect(x, 46, 1, 68, GOLD); txt('truth', x + 3, 50, 8, GOLD, 'left') }
    },
    hints(r) {
      if (S().done.mill) return []
      if (r.c) return lines('grind', ['PATHS draws what might have happened, if the rate’s right. RATE draws a rate, if the paths are right.', 'Neither’s right to begin with. They put each other right. So hit one, then the other.'])
      return lines('mill', ['Go along each row and look at pairs next to each other. You only want the pairs that start with W.', 'W then S is one that fell. W then W is one that stayed. Skip any pair that starts with S. And a W at the end of a row has nothing after it.', `${r.q.fell} fell, and ${r.q.stayed} stayed.`])
    },
  }
  async function counted(r) {
    if (r.busy) return
    const { x, fell, stayed } = r.q, [a, b] = r.stones.map((e) => e.val), wells = x.flat().filter((s) => !s).length
    if (a !== fell || b !== stayed) { toast(a === fell && (b === wells || b === wells - fell) ? 'You’ve counted a well season with nothing after it. Count steps, not seasons.' : a !== fell ? 'Count the places where a W is followed by an S.' : 'Count the places where a W is followed by another W.'); return wrong() }
    r.busy = true; sfx.good(); S().done.counted = true; G.save(); await wait(500)
    await talk([['You', `${fell} out of ${fell + stayed}. So about ${pct(fell / (fell + stayed))}.`], ['Brock', 'About?'], ['You', 'It’s only three badgers. So draw a rate that fits, don’t just take the middle one.'], ['Brock', 'But we don’t know what happened. We only ever have tests.'], ['You', 'If we had the rate, we could float ducks and get paths. If we had the paths, we could count and get a rate.'], ['Brock', 'So start with a daft guess, and keep swapping.']])
    if (R() !== r) return
    r.busy = false; grind(r)
  }
  function grind(r) {
    clear(r)
    Object.assign(r, { c: P.colony(), p: 0.9, x: null, n: 0, last: 'rate', bars: Array(BINS).fill(0) })
    const turn = (what) => () => {
      if (r.auto) return
      if (r.last === what) return toast(what === 'rate' ? 'The paths haven’t changed since you last did that. Draw new ones.' : 'The rate hasn’t changed since you last did that. Draw a new one.')
      r.last = what; sfx.hit(); spin(r, what)
      if (r.n >= 4 && what === 'rate' && !S().done.mill) done(r)
    }
    r.gear = [ring(56, 152, turn('paths'), { label: 'PATHS' }), ring(152, 152, turn('rate'), { label: 'RATE', col: PALE, dark: STEEL })]
    if (S().done.mill) { for (let i = 0; i < 400; i++) { spin(r, 'paths'); spin(r, 'rate') } } else toast('Hit PATHS, then RATE, and keep taking turns.')
  }
  function spin(r, what) { if (what === 'paths') { r.x = r.c.paths(r.p); return } r.p = r.c.draw(r.x); r.n++; if (r.n > 3) r.bars[Math.min(BINS - 1, Math.floor((r.p / 0.6) * BINS))]++ }
  async function done(r) {
    r.auto = true
    await say('Brock', 'I’ve got the idea. You rest your arm, and I’ll do a few hundred.')
    for (let i = 0; i < 60; i++) { for (let j = 0; j < 8; j++) { spin(r, 'paths'); spin(r, 'rate') } if (i % 6 === 0) sfx.tick(); await wait(35); if (R() !== r) return }
    S().done.mill = true
    await wait(600)
    await talk([['Brock', 'It started at 0.9. It didn’t stay there long.'], ['You', 'We threw away the first few turns, because they still remembered the daft guess.'], ['Brock', 'I only ever remember the last turn. Is that bad?'], ['You', 'It’s exactly what you need here.']])
    await seal('mill', `${r.q.fell} fell and ${r.q.stayed} stayed, so draw the rate from Beta(1 + ${r.q.fell}, 1 + ${r.q.stayed}). Then draw the paths again`)
    sfx.door(); r.auto = false
  }

  // ---------- The family tree: pruning ----------
  const TX = [48, 96, 144, 192]
  const treeRoom = {
    name: 'The roots', exits: { w: { to: 'deep' }, s: { to: 'wait', open: () => S().done.tree } },
    setup(r) {
      const q = (r.q = S().tree), fin = S().done.tree
      r.v = P.prune(q.kids, q.up); r.weighed = fin || S().done.dug; r.ok = new Set(fin ? [4, 5, 6] : [])
      r.stones = TX.map((x, i) => stone(x, 64, r.weighed ? q.weight[i] : 0, 4))
      if (r.weighed) r.stones.forEach((e) => { e.hit = () => {} })
      r.pos = [...TX.map((x) => [x, 74]), ...q.at]
      q.at.forEach(([x, y], k) => add({ x, y, solid: true, w: 12, h: 10, hit() { join(r, k) }, draw() { const on = r.ok.has(4 + k); box(x - 7, y - 7, 14, 14, on ? WATER : '#733e39', on ? FOAM : INK); txt(on ? '×' : '?', x, y, 11, '#fff', 'center', INK); if (on) bars(x + 9, y + 6, r.v[4 + k]) } }))
      r.op = lever(56, 156, { on: fin, label: (e) => (e.on ? 'multiply' : 'add') })
      post(88, 184, [['Sign', 'Four kinds of badger, dug up in four places. Did each kind have a stripe?'], ['Sign', 'At the top it says whether we found one, and how often a dig like that finds a stripe when there IS one.'], ['Sign', 'On each stone, set how many times in four we’d see THAT, if the stripe was there all along. Then ring WEIGH.']])
      post(152, 184, [['Sign', 'Then hit the joints in the roots, from the tips to the oldest. The lever says what a joint does with the two branches that meet there.']])
      if (!r.weighed) r.bell = ring(200, 156, () => weighIn(r), { label: 'WEIGH' })
    },
    floor(r) {
      const { q } = r
      for (const [k, [a, b]] of q.kids.entries()) for (const c of [a, b]) { const from = r.pos[c], to = q.at[k], on = r.weighed && (c < 4 || r.ok.has(c)) && r.ok.has(4 + k); line([from, [from[0], (from[1] + to[1]) / 2], to], INK, 8); line([from, [from[0], (from[1] + to[1]) / 2], to], on ? WATER : '#733e39', 5); if (on) line([from, [from[0], (from[1] + to[1]) / 2], to], 'rgba(255,255,255,.4)', 1.5, [3, 7]) }
      q.digs.forEach((d, i) => { box(TX[i] - 23, 17, 46, 30, d.found ? '#265c42' : '#3f2832', INK); txt(d.found ? 'found' : 'not found', TX[i], 26, 9, '#fff'); txt(d.q === 4 ? 'never misses' : `finds ${d.q} in 4`, TX[i], 38, 8, PALE) })
      if (r.ok.size) { txt('grey: without', 200, 112, 8, PALE, 'center', INK); txt('blue: with', 200, 121, 8, FOAM, 'center', INK) }
    },
    hints(r) {
      const { q } = r
      if (S().done.tree) return []
      if (!r.weighed) { const i = r.stones.findIndex((e, k) => e.val !== q.weight[k]); if (i < 0) return lines('weigh', ['Those look right. Ring WEIGH.']); const d = q.digs[i], n = ['first', 'second', 'third', 'last'][i]; return lines('dig' + i, [`The ${n} dig. Pretend the stripe was there. Would you have ${d.found ? 'found' : 'missed'} it?`, d.found ? `It finds ${word(d.q)} in four, and we did find it. ${d.q}.` : d.q === 4 ? 'That dig never misses. If it had been there we’d have seen it. None in four.' : `It finds ${word(d.q)} in four, so it misses ${word(4 - d.q)}. We missed it. ${4 - d.q}.`]) }
      return lines('join' + r.op.on + r.ok.size, [r.op.on ? 'Start with a joint that has two tips above it. Then work down.' : 'Two branches meet at a joint. Both of them happened. What do you do with two things that both happened?', r.op.on ? 'Any joint, as long as everything above it is running.' : 'You add when it’s one or the other. You multiply when it’s both. Throw the lever.'])
    },
  }
  function bars(x, y, [without, withit]) { const m = Math.max(without, withit) || 1; rect(x - 1, y - 15, 13, 16, INK); rect(x, y - Math.round((without / m) * 14), 5, Math.round((without / m) * 14), PALE); rect(x + 6, y - Math.round((withit / m) * 14), 5, Math.round((withit / m) * 14), FOAM) }
  function weighIn(r) {
    const { q } = r, i = r.stones.findIndex((e, k) => e.val !== q.weight[k])
    if (r.weighed) return
    if (i >= 0) { const d = q.digs[i], v = r.stones[i].val, n = ['first', 'second', 'third', 'last'][i]; toast(!d.found && v === 0 ? `The ${n} dig misses some. Not finding it doesn’t mean it wasn’t there.` : !d.found && v === d.q ? `That’s how often the ${n} dig finds one. We didn’t find one.` : `The ${n} stone: if the stripe was there, how often would we see this?`); return wrong() }
    r.weighed = true; S().done.dug = true; sfx.good(); drop(r.bell); r.stones.forEach((e) => { e.hit = () => {} }); G.save()
    toast('Now the joints. Start from the tips.')
  }
  async function join(r, k) {
    const { q } = r, node = 4 + k
    if (r.ok.has(node)) return
    if (!r.weighed) return toast('Nothing’s coming down the roots yet. Set the stones first.')
    if (q.kids[k].some((c) => c > 3 && !r.ok.has(c))) { toast('One of its branches isn’t running yet. Children before parents.'); return wrong() }
    if (!r.op.on) { toast('Adding is for one or the other. Both of these branches happened.'); return wrong() }
    r.ok.add(node); sfx.good(); puff(q.at[k][0], q.at[k][1], FOAM, 12)
    if (r.ok.size < 3 || S().done.tree) return
    S().done.tree = true
    const root = P.scale(r.v[6])[1], i = q.digs.findIndex((d) => !d.found && d.q < 4), h = P.has(q.kids, q.up, i), n = ['first', 'second', 'third', 'last'][i]
    await wait(900)
    await talk([['Brock', `So the oldest one had a stripe. ${pct(root)}, going by the water.`], ['You', `And the ${n} dig didn’t find one, but there’s still ${/^8|^1[18]$/.test(String(Math.round(h * 100))) ? 'an' : 'a'} ${pct(h)} chance it was there and we missed it.`], ['Brock', 'If you’d written it down as “hasn’t got one”, you’d be sure and you might be wrong.'], ['Brock', 'I’ve got a stripe. I suppose somebody gave it to me.']])
    await seal('tree', `The oldest had it: ${pct(root)}. Not found in the ${n} dig, but there anyway: ${pct(h)}`)
    sfx.door()
  }

  // ---------- The waiting room: several tanks with one name ----------
  const waitRoom = {
    name: 'The waiting room', exits: { n: { to: 'tree' } },
    setup(r) {
      const [k, q] = (r.q = S().wait), done = S().done.wait
      r.h = null
      r.goal = Array.from({ length: 16 }, (_, i) => P.waiting(k, q, i + 1))
      r.stones = [stone(56, 144, done ? k : 1, 5, 1, 'TANKS'), stone(104, 144, done ? q : 2, 4, 1, 'LEAK')]
      if (!done) ring(152, 144, () => tryWait(r), { label: 'TRY' })
      post(200, 184, [['Sign', 'How long is a badger ill for? The gold line is what really happens.'], ['Sign', `Nobody gets better in less than ${word(k)} seasons. On average it takes ${word((4 * k) / q)}.`], ['Sign', 'TANKS is how many tanks the water goes through, one after another. LEAK is how many quarters leave a tank each season.'], ['Sign', 'TRY it as often as you like. It sends four hundred badgers through.']])
    },
    async arrive() { if (!S().done.wait && !S().done.sat) { S().done.sat = true; await talk([['Brock', 'I don’t like this room. How long have we been waiting?'], ['You', 'We’ve just got here.'], ['Brock', 'That’s the trouble. It always feels like that.']]) } },
    floor(r) {
      board(18, 42, 204, 72)
      const Y = 102, top = Math.max(...r.goal, ...(r.h ?? [])), h = (v) => Math.round((v / top) * 50)
      for (let i = 0; i < 16; i++) { const x = 24 + i * 12; if (r.h) rect(x + 1, Y - h(r.h[i]), 10, h(r.h[i]), WATER); rect(x, Y - h(r.goal[i]), 12, 2, GOLD); if (i && r.goal[i] !== r.goal[i - 1]) { const a = Y - h(r.goal[i - 1]), b = Y - h(r.goal[i]); rect(x, Math.min(a, b), 1, Math.abs(a - b) + 2, GOLD) } txt(i + 1, x + 6, 108, 7.5, PALE) }
      const n = r.stones[0].val, q = r.stones[1].val
      for (let i = 0; i < n; i++) { const x = 120 - (n - 1) * 16 + i * 32; if (i < n - 1) pipe([x + 10, 178], [x + 22, 178], { w: q }); tank(x, 178, 20, 16, 0.75, { num: 'S', col: STATE[1][2] }) }
      slate(`shortest: ${r.q[0]}`, 20, 17, 88, GOLD); slate(`average: ${(4 * r.q[0]) / r.q[1]}`, 132, 17, 88, GOLD)
    },
    hints(r) {
      const [k, q] = r.q
      return S().done.wait ? [] : lines('wait', ['With one tank, some of the water’s always out after one season. Look where the gold line starts.', `Water has to spend at least a season in each tank. So if nobody’s better before season ${word(k)}, that’s how many tanks.`, `Each tank takes ${(4 / q) % 1 ? (4 / q).toFixed(2) : word(4 / q)} seasons on average, if ${word(q)} quarter${q > 1 ? 's leave' : ' leaves'} each time. ${Word(k)} of those make ${word((4 * k) / q)}.`])
    },
  }
  async function tryWait(r) {
    if (r.busy) return
    const [k, q] = r.q, [a, b] = r.stones.map((e) => e.val)
    r.busy = true; r.h = Array(16).fill(0)
    for (let i = 0; i < 20; i++) { for (let j = 0; j < 20; j++) { const t = P.wait1(a, b); if (t <= 16) r.h[t - 1] += 1 / 400 } if (i % 4 === 0) sfx.tick(); await wait(30); if (R() !== r) return }
    r.busy = false
    if (a !== k || b !== q) return toast(a < k ? 'Some of them got better too soon.' : a > k ? 'They’re all stuck in there too long at the start.' : b > q ? 'They start at the right time, but they’re out too quickly.' : 'They start at the right time, but they take too long.')
    sfx.good(); S().done.wait = true; r.busy = true
    await wait(700)
    await talk([['Brock', `So it’s ${word(k)} tanks, and ${k === 2 ? 'they’re both' : 'they’re all'} called Sick.`], ['You', 'It looks as if the badger remembers how long it’s been ill. It only ever knows which tank it’s in.'], ['Brock', 'Could I do that? Have more places to be, and then I’d remember more?'], ['You', 'That’s all remembering is, I think.']])
    await seal('wait', `${k} tanks, each letting go of ${q}/4 a season: never less than ${k}, and ${(4 * k) / q} on average`)
    sfx.door(); r.busy = false
  }

  // ---------- The Undercurrent: six pools in a ring, and something in one of them ----------
  const N = P.POOLS, BX = 24, BW = 32, BY = 112, BH = 44, LIVES = [3, 4, 4], THINK = [8, 11, 12], LAMPS = 2
  const poolAt = (x, y) => (y > BY - 4 && y < BY + BH + 4 ? Math.max(0, Math.min(N - 1, Math.floor((x - BX) / BW))) : null)
  const SHOW = ['where I think it is now', 'where I think it was going', 'where I think it was']
  const MOVES = ['stays 2 in 4, left 1, right 1', 'stays 2 in 4, left 1, right 1', 'right 1: 2 in 4. right 2: 1. stays: 1']
  const under = {
    name: 'The undercurrent', exits: { n: { to: 'deep', open: () => S().done.whole || !S().done.in } },
    wall: (r, x, y) => r.on && !(x > BX + 4 && x < BX + N * BW - 4 && y > BY + 2 && y < BY + BH - 4),
    setup(r) {
      S().done.in = false
      r.rule = Math.min(S().rule, 2)
      Object.assign(r, { on: false, hp: LIVES[r.rule], lamps: [], state: 'rest', clock: 1, x: P.int(0, N - 1), b: Array(N).fill(1 / N), seen: null, show: null, up: 0, turns: 0 })
    },
    async arrive(r) {
      if (S().done.whole) return
      S().done.in = true; r.alone = false
      Object.assign(p, { x: BX + BW * 3, y: BY + 26, dir: [0, -1], trail: [] })
      r.on = true
      if (r.rule === 0 && !S().done.underTalk) {
        S().done.underTalk = true; G.save()
        await talk([
          ['Brock', 'It’s in one of these six pools. They’re joined up in a ring, so the last one goes round to the first.'],
          ['You', 'Which one is it in?'],
          ['Brock', 'I can’t see. But I know how it moves, and I can see bubbles. They come up over it half the time, and one pool to either side the rest.'],
          ['Brock', 'I’ll keep a bar over every pool for how likely it is. I only remember the last set of bars. I think that’s all I need.'],
          ['You', 'I’ve got two lamps. If I drop one where it is, it’ll have to come up.'],
          ['Brock', 'Put them where the bars are high. Stand where they’re low. It’s big, and it comes up fast.'],
        ])
      } else await talk([['Brock', 'Here again? I thought it felt familiar. That’s new.']])
      toast('Tap a pool to go there. Tap your own for a lamp.')
    },
    square(r, x, y) { const i = r.on ? poolAt(x, y) : null; return i === null ? null : { key: i, x: BX + (i + 0.5) * BW, y: BY + 26 } },
    a(r) {
      if (!r.on || r.over) return !!r.on
      const i = poolAt(p.x, p.y)
      if (i === null || r.state !== 'think') return true
      if (r.lamps.includes(i)) { r.lamps = r.lamps.filter((k) => k !== i); sfx.tick() } else if (r.lamps.length < LAMPS) { r.lamps.push(i); sfx.hit(); if (r.lamps.length === LAMPS) r.clock = Math.min(r.clock, 3) } else toast('Both lamps are down. Stand on one to pick it up.')
      return true
    },
    update(r, dt) {
      if (!r.on || r.over) return
      r.up = Math.max(0, r.up - dt)
      if ((r.clock -= dt) > 0) return
      if (r.state === 'rest') {
        const move = P.DRIFT[r.rule]
        r.x = P.sendOff(move, r.x)
        const pred = P.predict(r.b, move)
        r.seen = r.rule === 2 && Math.random() < 0.34 ? null : P.sendOff(P.SPLASH, r.x)
        r.post = P.weigh(pred, r.seen)
        r.show = [r.post, pred, r.b][r.rule]
        r.state = 'think'; r.clock = r.long = THINK[r.rule]; r.turns++; r.found = null
        if (r.seen !== null) { sfx.page(); puff(BX + (r.seen + 0.5) * BW, BY + 20, FOAM, 10) }
      } else if (r.state === 'think') {
        const me = poolAt(p.x, p.y), hit = r.lamps.includes(r.x), under = me === r.x
        r.state = 'rest'; r.clock = hit || under ? 1.9 : 1.3; r.long = 0
        if (hit || under) { r.up = 1.5; r.found = r.x; sfx.boom(); puff(BX + (r.x + 0.5) * BW, BY + 16, FOAM, 20); r.b = r.b.map((_, i) => +(i === r.x)) } else { sfx.swing(); r.b = P.scale(r.post.map((v, i) => (r.lamps.includes(i) || i === me ? 0 : v))); if (!S().done.missed) { S().done.missed = true; toast('Nothing there. That’s worth knowing too.') } }
        r.lit = r.lamps; r.lamps = []
        if (under) G.hurt(null)
        if (hit && --r.hp <= 0) void surfaced(r)
      }
    },
    floor(r) {
      rect(16, 32, 208, 160, '#0d2b3a')
      for (let i = 0; i < N; i++) {
        const x = BX + i * BW
        box(x, BY, BW, BH, i % 2 ? '#17606c' : DEEP, INK)
        for (let k = 0; k < 3; k++) rect(x + 4 + ((k * 11 + r.t * 6) % 20), BY + 8 + k * 13, 6, 1, 'rgba(44,232,245,.35)')
        txt(i + 1, x + 5, BY + BH - 6, 8, '#73c8c8')
      }
      for (let k = 0; k < 3; k++) { const y = BY + 12 + k * 10; line([[BX - 1, y], [BX - 5, y]], FOAM, 1); line([[BX + N * BW + 1, y], [BX + N * BW + 5, y]], FOAM, 1) }
      if (r.state === 'think' && r.seen !== null) { const x = BX + (r.seen + 0.5) * BW; for (let k = 0; k < 7; k++) { const a = (r.t * 1.4 + k * 0.37) % 1; box(x - 11 + ((k * 7) % 20), BY + 34 - a * 28, k % 3 ? 4 : 5, k % 3 ? 4 : 5, '#bdf6ff', WATER) } }
      for (const i of r.lamps) { const x = BX + (i + 0.5) * BW; G.g.globalAlpha = 0.35 + Math.sin(r.t * 8) * 0.08; rect(x - 13, BY + 3, 26, BH - 6, GOLD); G.g.globalAlpha = 1; box(x - 4, BY + 27, 8, 10, GOLD, INK); rect(x - 2, BY + 24, 4, 3, INK) }
      if (r.on && r.show) {
        r.show.forEach((v, i) => { const h = Math.round(v * 46), x = BX + i * BW + 7; rect(x, 104 - 46, 18, 46, '#14384a'); if (h) { rect(x, 104 - h, 18, h, WATER); rect(x, 104 - h, 18, 1, FOAM) } if (v > 0.004) txt(Math.round(v * 100), x + 9, 104 - Math.min(40, h) - 5, 8, '#fff', 'center', INK) })
        txt(SHOW[r.rule], 120, 49, 9, GOLD, 'center', INK)
      }
      if (r.long) { rect(24, 160, 192, 4, INK); rect(24, 160, Math.max(0, (r.clock / r.long) * 192), 4, r.clock < 2 ? RED : GOLD) }
      if (r.on) { txt(`It moves: ${MOVES[r.rule]}`, 120, 171, 8, '#fff', 'center', INK); txt(r.state === 'think' && r.seen === null ? 'No bubbles this time' : 'Bubbles: over it 2 in 4, left 1, right 1', 120, 181, 8, r.state === 'think' && r.seen === null ? GOLD : PALE, 'center', INK) }
    },
    top(r) {
      if (!r.on) return
      for (let i = 0; i < LIVES[r.rule]; i++) box(24 + i * 9, 20, 8, 7, i < r.hp ? '#b55088' : SLATE, INK)
      for (let i = 0; i < LAMPS - r.lamps.length; i++) { box(192 + i * 13, 18, 8, 10, GOLD, INK); rect(194 + i * 13, 16, 4, 2, INK) }
      if (r.up > 0 && r.found !== null) { const h = Math.min(1, (1.5 - r.up) * 6, r.up * 4), x = BX + (r.found + 0.5) * BW; pic('mother', r.over ? 64 : 32, 0, 32, Math.ceil(32 * h) || 1, x - 16, BY + 30 - 32 * h) }
      else if (r.state === 'rest' && r.lit?.length && r.turns) for (const i of r.lit) txt('no', BX + (i + 0.5) * BW, BY + 20, 10, PALE, 'center', INK)
    },
    hints: (r) => (S().done.whole ? [] : lines('under' + r.rule, [
      ['I’ve done it all for you. The bars already know about the bubbles. Lamps on the two highest, and you on the lowest.', 'If it isn’t where you put the lamps, that changes the bars as well. It has to be somewhere else.'],
      ['I’ve moved the bars along, but I haven’t looked at the bubbles yet. You do that part.', 'Double the bar under the bubbles. Leave the ones on either side as they are. Everything else goes to nothing, because bubbles never come up that far away. Then see which two are biggest.'],
      ['These bars are where it was, before it moved. Shift them along yourself. Mostly one to the right, sometimes two, and sometimes not at all.', 'Then the bubbles, if there are any. If there aren’t, it’s the same as no test. Just use where you’d shifted them to.'],
    ][r.rule])),
  }
  async function surfaced(r) {
    r.over = true; p.inv = 2
    if (r.rule < 2) {
      await wait(1300)
      p.hp = Math.min(S().max, p.hp + 2)
      await talk(r.rule === 0
        ? [['Brock', 'It’s got a white face. Did you see? I saw it just now.'], ['Brock', 'I’m getting tired, though. I can work out where it’s going, but you’ll have to do the bubbles.'], ['You', 'You predict, and I’ll weigh.']]
        : [['Brock', 'It’s stopped going back and forth. It’s all one way now, round to the right. It’s looking for something.'], ['Brock', 'I can tell you where it was. You’ll have to move it along.'], ['You', 'That’s all right. I only need the last one.']])
      if (R() !== r) return
      r.rule++; S().rule = r.rule; G.save()
      Object.assign(r, { over: false, hp: LIVES[r.rule], clock: 1, state: 'rest', show: null, lit: [] })
      return
    }
    G.busy = true
    for (let i = 0; i < 6; i++) { puff(BX + (r.x + 0.5) * BW + G.rnd(-14, 14), BY + 16 + G.rnd(-10, 10), FOAM, 14); await wait(150) }
    G.busy = false; r.up = 1e9
    await talk([
      [null, 'It comes up, and it doesn’t go down again. It’s a badger. It’s the biggest badger you’ve ever seen.'],
      ['Badger', 'I lost my son down here. I can’t see in this water. I only ever heard him, one tank over, and by the time I got there he’d moved.'],
      ['Badger', 'So I kept going where he was likeliest to be next.'],
      ['You', 'Brock. One step ago, were you frightened?'],
      ['Brock', 'Yes. And then she talked, and I’m not.'],
      ['Brock', 'I don’t remember her. I’m sorry. I don’t remember anything before just now.'],
      ['Brock’s mother', 'You don’t have to. Whatever I did is in how you turned out. You say sorry to people. I know where that came from.'],
      ['Brock', 'So it’s all still in there.'],
      ['You', 'Everything that matters about before is in now. That’s how it works.'],
    ])
    await page('under')
    await talk([['Brock', 'Will you remind me of this? Every so often?'], ['Brock’s mother', 'Every step, if you like.']])
    sfx.seal()
    S().done.whole = true; S().done.in = false; p.hp = S().max; G.save()
    r.on = false; r.up = 0; Object.assign(p, at(7, 3), { trail: [] })
    await wait(900)
    await G.enter('village', 'well')
    await talk([['The Count', 'One of you. One little badger. One very big badger. And my brother, with a list.'], ['The Miscount', 'I got to four hundred and six. Then it occurred to me I could just add them up as I went.']])
    G.finale()
  }

  return { village, pump: pumpHouse, hall, mix: mixing, sieve: sieveRoom, thin: longPipe, best: warren, smooth: gallery, duck: duckPond, deep, sett: settRoom, mill: millRoom, tree: treeRoom, wait: waitRoom, under }
})()
