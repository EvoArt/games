// The story and the rooms. Each room is one async function that reads from top to bottom.
{
  const E = Engine, $ = (id) => document.getElementById(id)
  const KEY = 'house-always-wins'
  const fresh = () => ({ room: 0, chips: 10, calls: [], guesses: [] })
  let S = fresh()          // the game in progress
  let kept = null          // the game as it stood at the last room door, which is what a reload goes back to
  let begun = 10           // chips at the start of this room

  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
  const pct = (p) => (p > 0 && p < 0.01 ? 'under 1%' : p < 1 && p > 0.99 ? 'over 99%' : Math.round(p * 100) + '%')
  const signed = (v) => { const r = Math.round(v * 10) / 10; return r ? (r < 0 ? '−' : '+') + Math.abs(r) : '0' }
  const raised = (n, k) => n + (k > 1 ? [...String(k)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('') : '')
  const gcd = (a, b) => (b ? gcd(b, a % b) : a)
  const ratio = (a, b) => { const g = gcd(a, b) || 1; return [a / g, b / g] }

  // ---------- Page ----------
  const talk = (lines) => `<div class="talk">${lines.map(([who, t]) => (who ? `<p class="${who}"><b>${who[0] + who.slice(1).toLowerCase()}</b>${t}</p>` : `<p class="n">${t}</p>`)).join('')}</div>`
  const steps = (list) => `<ol class="steps">${list.map((s) => `<li>${s}</li>`).join('')}</ol>`
  const fold = (title, body, open) => `<details${open ? ' open' : ''}><summary>${title}</summary><div>${body}</div></details>`
  const facts = (list) => `<ul class="facts">${list.map((f) => `<li>${f}</li>`).join('')}</ul>`

  function hud() {
    $('hud').hidden = S.room > 6
    $('chips').textContent = S.chips
    $('chips').setAttribute('aria-label', plural(S.chips, 'chip'))
    $('where').textContent = ROOMS[S.room]?.name ?? ''
  }
  // Shows one page of the comic and waits for a button. Anything with data-go counts as one.
  function page({ art, title, body = '', actions = [['on', 'Carry on']], big, hit, ready }) {
    const h = big ? 'h1' : 'h2'
    $('stage').innerHTML = `<figure class="art${hit ? ' hit' : ''}${big ? ' big' : ''}">${art}</figure><section class="panel"><${h} id="title" tabindex="-1">${title}</${h}>${body}<div class="actions">${actions.map(([id, label, sub], i) => `<button type="button" data-go="${id}"${actions.length === 1 || (big && !i) ? ' class="main"' : ''}>${label}${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}</div></section>`
    hud()
    scrollTo(0, 0)
    $('title').focus({ preventScroll: true })
    const slider = $('guess')
    let guess = null
    if (slider) slider.oninput = () => { guess = slider.value / 100; $('guess-out').textContent = slider.value + '%' }
    ready?.()
    return new Promise((done) => {
      $('stage').onclick = (e) => {
        const b = e.target.closest('[data-go]')
        if (b) { $('stage').onclick = null; done({ go: b.dataset.go, guess }) }
      }
    })
  }
  const story = async (panels) => { for (const [title, art, lines] of panels) await page({ title, art, body: talk(lines) }) }
  const slider = (what) => `<div class="guess"><label for="guess"><span>${what} <span style="font-weight:500">(optional)</span></span><output id="guess-out" for="guess">?</output></label><input id="guess" type="range" min="0" max="100" value="50"></div>`
  const hint = (i) => fold('How to work it out', steps(ROOMS[i].card.steps))

  // ---------- Keeping score: the choice and the luck are judged apart ----------
  function settle({ ev, best, got, won, guess, was }) {
    S.chips += got
    const good = best - ev < 0.12 // a near tie counts as right either way
    S.calls.push({ room: S.room, good, ev, best, got })
    if (guess != null) S.guesses.push({ said: guess, was })
    return { good, won }
  }
  function verdict({ good, won, walked }, got, line, guess) {
    const head = walked ? (good ? 'Good call.' : 'That one was worth opening.') : good ? (won ? 'Good call, and it paid.' : 'Good call, bad luck.') : won ? 'Lucky. There was a better call.' : 'There was a better call.'
    const said = guess == null ? '' : ` You guessed ${Math.round(guess * 100)}%.`
    return `<div class="verdict${good ? '' : ' bad'}"><strong>${head}</strong><p>${line}${said}</p>${got === null ? '' : `<p><b>${got ? signed(got) + (Math.abs(got) === 1 ? ' chip' : ' chips') : 'No chips won or lost.'}</b></p>`}</div>`
  }
  const bars = (rows) => `<div class="bars">${rows.map(([name, p, me, shown, col]) => `<div class="${me ? 'me' : ''}"><p><span>${name}</span><span>${shown ?? pct(p)}</span></p><i style="--w:${Math.max(0, Math.min(100, p * 100))}%${col ? `;--c:${col}` : ''}"></i></div>`).join('')}</div>`

  // ---------- 1. The Coat ----------
  function pairs(r, show) {
    let h = '<div class="pairs" role="img" aria-label="The 36 pairs of dice, with the ruled-out ones greyed"><span class="hd"></span>' + [1, 2, 3, 4, 5, 6].map((n) => `<span class="hd">${n}</span>`).join('')
    for (let a = 1; a <= 6; a++) {
      h += `<span class="hd" style="align-self:center">${a}</span>`
      for (let b = 1; b <= 6; b++) h += `<span class="${E.FACTS[r.kind].ok(r.k)([a, b]) ? (a + b >= r.T ? 'hi' : 'lo') : 'out'}${show && a === r.dice[0] && b === r.dice[1] ? ' is' : ''}">${a + b}</span>`
    }
    return h + `</div><p class="key"><span><i style="background:var(--red)"></i>High, ${r.T} or more</span><span><i style="background:#bcd0ff"></i>Low</span><span><i style="background:#efeaf1"></i>Ruled out</span></p>`
  }
  async function coat() {
    await story([['The cloakroom', Art.coat(), [
      [, 'The cloakroom was run by a coat. There was nobody in it.'],
      ['COAT', 'Arms up. Two dice under the hat. If they come to enough, I swing high. If they don’t, I swing low.'],
      ['EYE', 'You get one question a go, and it has to answer truthfully. It’s in the lease.'],
    ]]])
    const kinds = [['left'], ['some'], ['none', 'differ', 'odd']], names = ['First swing', 'Second swing', 'Last swing']
    for (let i = 0; i < 3; i++) {
      const r = E.coatRound(kinds[i])
      const { go, guess } = await page({
        art: Art.coat(), title: names[i],
        body: talk([['DOT', r.ask], ['COAT', r.say]]) + facts([`${r.T} or more in total: it swings high, so duck.`, `Under ${r.T}: it swings low, so jump.`, 'Dodge it for 2 chips. Get hit and lose 2.']) + hint(0) + slider('Chance it swings high'),
        actions: [['high', 'Duck', 'safe if it’s high'], ['low', 'Jump', 'safe if it’s low']],
      })
      const high = r.dice[0] + r.dice[1] >= r.T, won = high === (go === 'high'), pWin = go === 'high' ? r.p : 1 - r.p
      const got = won ? 2 : -Math.min(2, S.chips), v = settle({ ev: 4 * pWin - 2, best: 4 * Math.max(r.p, 1 - r.p) - 2, got, won, guess, was: r.p })
      const both = r.kind === 'some' ? `<p>If you’d asked about the left die alone, only 6 pairs would be left. “At least one” leaves 11, because the ${r.k} can be on either die. The double ${r.k} still only counts once.</p>` : r.kind === 'none' ? '<p>That crosses out a whole row and a whole column, which share a square: 36 − 11 = 25 left.</p>' : ''
      await page({
        art: Art.coat(high ? 'high' : 'low', won ? 'grin' : 'oh', r.dice), title: won ? `It swings ${high ? 'high' : 'low'}, and misses` : `It swings ${high ? 'high' : 'low'}. Ow`, hit: !won,
        body: verdict(v, got, `${r.high} of the ${r.n} pairs still possible make it swing high. That’s ${pct(r.p)}.`, guess)
          + fold('The working', `<p>There are 36 pairs. You know ${r.short}, so ${r.n} are left. Each is as likely as the next.</p>` + pairs(r, true) + `<p>The dice were ${r.dice[0]} and ${r.dice[1]}.</p>` + both, true),
      })
      if (S.chips < 1) return
    }
    await story([['The Coat gives up', Art.coatOff(), [
      [, 'The Coat folded itself over a chair, neatly, the way you do when you want people to notice.'],
      ['COAT', 'Nobody asks a coat a proper question. They just put their arms in.'],
    ]]])
  }

  // ---------- 2. Left luggage ----------
  const heard = (g, q) => (g + q ? `<div class="tally">So far: ${'<span class="hi">growl</span>'.repeat(g)}${'<span>nothing</span>'.repeat(q)}</div>` : '')
  function trunkWorking(one, [m, h], g, q, o) {
    let [a, b] = [1, one - 1]
    let rows = `<span>Before kicking: 1 in ${one}</span><b>${a} : ${b}</b>`
    const [gm, gh] = ratio(m, h), [qm, qh] = ratio(100 - m, 100 - h)
    for (let i = 0; i < g; i++) { rows += `<span>A growl: ${m}% against ${h}%</span><b>× ${gm} : ${gh}</b>`; a *= gm; b *= gh }
    for (let i = 0; i < q; i++) { rows += `<span>Nothing: ${100 - m}% against ${100 - h}%</span><b>× ${qm} : ${qh}</b>`; a *= qm; b *= qh }
    ;[a, b] = ratio(a, b)
    const crowd = 1000 * (1 / one), mm = 1000 * o.mimic, hh = 1000 * o.honest, one1 = (x) => (Math.round(x * 10) / 10).toLocaleString('en-GB')
    return `<h3>With odds</h3><p>Mimic on the left, honest trunk on the right.</p><div class="odds">${rows}<span class="sum">Now</span><b class="sum">${a.toLocaleString('en-GB')} : ${b.toLocaleString('en-GB')}</b></div><p>So the chance it’s a mimic is ${a.toLocaleString('en-GB')} ÷ ${(a + b).toLocaleString('en-GB')}, or ${pct(o.p)}.</p>`
      + (g + q ? `<h3>Or imagine 1,000 trunks</h3><p>${one1(crowd)} are mimics, and about ${one1(mm)} of those would make exactly these noises. Of the ${one1(1000 - crowd)} honest ones, about ${one1(hh)} would too.</p>` + bars([['Mimics', mm / (mm + hh), false, one1(mm), 'var(--red)'], ['Honest trunks', hh / (mm + hh), false, one1(hh)]]) : '')
      + `<h3>Is it worth opening?</h3><p>You win 4 chips or lose 6, so opening pays when the chance of a mimic is under 40%. Here it’s worth ${signed(4 - 10 * o.p)} on average.</p>`
  }
  async function trunks() {
    const noise = E.pick(E.NOISES), racks = E.pick([[10, 2, 4, 10], [10, 4, 2, 4], [4, 10, 2, 10]])
    await story([['Left luggage', Art.luggage(), [
      [, 'Some of the trunks were trunks.'],
      ['EYE', 'And some have eaten a bailiff. Give each one a kick before you put your hand in.'],
      ['DOT', 'And if it growls?'],
      ['EYE', `Mimics growl ${noise[0]} times in 100. But an honest trunk has hinges, and hinges growl too. ${noise[1]} times in 100, I’d say.`],
    ]]])
    for (let i = 0; i < racks.length; i++) {
      const one = racks[i], mimic = E.flip(1 / one)
      let g = 0, q = 0, go, guess
      for (;;) {
        const n = g + q
        ;({ go, guess } = await page({
          art: Art.trunk('shut', 'set', i), title: `Trunk ${i + 1} of ${racks.length}`,
          body: `<p class="lead">The label on the rack says <b>1 in ${one} of these bite</b>.</p>` + heard(g, q) + facts([`A mimic growls ${noise[0]}% of the time. A trunk, ${noise[1]}%.`, 'Open an honest one: win 4 chips. Open a mimic: lose 6.', `Each kick is separate. The first is free, then 1 chip each, up to three.`]) + hint(1) + slider('Chance it’s a mimic'),
          actions: [['open', 'Open it'], ...(n < 3 && (n === 0 || S.chips > 1) ? [['kick', 'Kick it', n ? 'costs 1 chip' : 'free']] : []), ['walk', 'Walk past']],
        }))
        if (go !== 'kick') break
        if (n) S.chips--
        E.flip(noise[mimic ? 0 : 1] / 100) ? g++ : q++
      }
      const o = E.trunkOdds(one, noise, g, q), value = 4 - 10 * o.p, open = go === 'open'
      const got = open ? (mimic ? -Math.min(6, S.chips) : 4) : 0, won = open ? !mimic : mimic
      const v = settle({ ev: open ? value : 0, best: Math.max(0, value), got, won, guess, was: o.p })
      v.walked = !open
      const title = open ? (mimic ? 'It was hungry' : 'Just a trunk, full of chips') : mimic ? 'It licks its lips as you go' : 'You hear chips rattle as you go'
      await page({
        art: Art.trunk(mimic ? 'mimic' : open ? 'open' : 'shut', mimic && open ? 'oh' : won ? 'grin' : 'set', i), title, hit: open && mimic,
        body: verdict(v, got, `The chance of a mimic was ${pct(o.p)}, and opening pays under 40%.`, guess) + (open ? '' : `<p>The Eye had a look through the keyhole. It was ${mimic ? 'a mimic' : 'an honest trunk'}.</p>`) + fold('The working', trunkWorking(one, noise, g, q, o), i === 0),
      })
      if (S.chips < 1) return
    }
  }

  // ---------- 3. The corridor ----------
  const doorRow = (n, states, mine, live) => `<div class="doors" style="--n:${n};--m:${n > 4 ? 3 : n}">${Array.from({ length: n }, (_, d) => {
    const pic = Art.doorIcon(states[d] ?? 'shut', d + 1, d), tag = mine === d ? 'yours' : states[d] === 'goose' ? 'goose' : ''
    return live(d) ? `<button type="button" data-go="${d}" aria-label="Door ${d + 1}${mine === d ? ', yours' : ''}"${mine === d ? ' class="mine"' : ''}>${pic}${tag || '&nbsp;'}</button>` : `<span${mine === d ? ' class="mine"' : ''}>${pic}${tag || '&nbsp;'}</span>`
  }).join('')}</div>`
  async function corridor() {
    await story([['The butler’s corridor', Art.butler(), [
      [, 'Nobody had ever seen the butler’s face. The ceilings were too low.'],
      ['BUTLER', 'One door goes on, miss. The rest are cupboards with a goose in.'],
      ['DOT', 'Why a goose?'],
      ['BUTLER', 'We had a swan. There were complaints.'],
    ]]])
    const last = E.pick([[4, 1], [5, 3], [6, 4]])
    const goes = [{ n: 3, shown: 1, knows: true }, { n: 3, shown: 1, knows: false }, { n: last[0], shown: last[1], knows: true }]
    for (let i = 0; i < 3; i++) {
      const { n, shown, knows } = goes[i], all = [...Array(n).keys()], art = knows ? Art.butler() : Art.draught()
      const first = +(await page({ art: Art.butler(), title: ['Pick a door', 'The butler is at tea', `${n} doors`][i], body: talk([[['BUTLER', 'Three doors. Any you like, miss.'], [, 'There was a card on his chair. Three doors. Choose one, and mind the draught.'], ['BUTLER', 'I’ve had some more put in.']][i]]) + facts(['The right door has 6 chips on the mat.']) + doorRow(n, {}, null, () => true), actions: [] })).go
      // If the wind did it, it could have been any door but yours. It happened to be a goose, so the prize is evenly spread over the doors still shut.
      let prize, open
      if (knows) {
        prize = E.pick(all)
        open = all.filter((d) => d !== first && d !== prize).sort(() => Math.random() - 0.5).slice(0, shown)
      } else {
        open = [E.pick(all.filter((d) => d !== first))]
        prize = E.pick(all.filter((d) => d !== open[0]))
      }
      const states = Object.fromEntries(open.map((d) => [d, 'goose'])), o = E.doorOdds(n, shown, knows)
      const { go, guess } = await page({
        art, title: knows ? 'Not that one, miss' : 'A draught',
        body: talk(knows
          ? [[, `He opened ${open.length === 1 ? 'a door' : `${open.length} doors`}.`], ['BUTLER', `Goose${', goose'.repeat(open.length - 1)}. I know where they all are, miss, and I only ever open a wrong one. One chip if you’d like to change your mind.`]]
          : [[, 'Something cold came down the corridor and blew one of the other doors open. It didn’t look first. It could just as easily have been the right one.'], ['DOT', 'Goose.'], [, 'The sign still said <b>one chip to change your mind</b>.']])
          + facts(['Right door: 6 chips.', 'Staying is free. Changing costs 1 chip.']) + doorRow(n, states, first, (d) => d !== first && states[d] !== 'goose') + '<p>Tap another door to change, or stay where you are.</p>' + hint(2) + slider('Chance your door is right'),
        actions: [['stay', `Stay with door ${first + 1}`]],
      })
      const mine = go === 'stay' ? first : +go, swapped = mine !== first, won = mine === prize
      const evStay = 6 * o.stay, evSwap = 6 * o.swap - 1, got = (won ? 6 : 0) - (swapped ? 1 : 0)
      const v = settle({ ev: swapped ? evSwap : evStay, best: Math.max(evStay, evSwap), got, won, guess, was: o.stay })
      const left = n - 1 - shown, frac = (a, b) => ratio(a, b).join('/')
      const why = knows
        ? `<p>When you picked, your door was right 1 time in ${n}. The butler can always find a goose to show you, so seeing one tells you nothing new about your own door. It stays at 1/${n}.</p><p>The other ${n - 1} doors had ${n - 1}/${n} between them. ${left === 1 ? `All of that is now on the one he left shut.` : `Now that’s shared by the ${left} he left shut, so ${frac(n - 1, n * left)} each.`}</p>`
        : '<p>The wind might have shown you the way out, and it didn’t. That’s a point in your door’s favour, because if you’d picked right, a goose was certain.</p><p>Take 3 goes. In 1 your door is right and you always see a goose. In 2 it’s wrong, and the wind shows a goose in only 1 of them. So it’s 1 against 1: both doors are 1/2.</p>'
      const ends = { ...states, [prize]: 'out', ...(won ? {} : { [mine]: 'goose' }) }
      await page({
        art, title: won ? 'The way on' : 'Goose', hit: !won,
        body: doorRow(n, ends, mine, () => false) + verdict(v, got, `Your first door was right ${pct(o.stay)} of the time${left > 1 ? ', each other one ' : ', the other one '}${pct(o.swap)}. After the 1 chip fee, ${evSwap > evStay ? 'changing was worth it' : 'changing wasn’t worth it'}.`, guess)
          + fold('The working', why + bars([['Stay', evStay / 6, !swapped, `${signed(evStay)} chips`], ['Change', evSwap / 6, swapped, `${signed(evSwap)} chips`]]) + `<p>That’s 6 chips times the chance, less the fee.${knows && evSwap < evStay ? ' Another door really was more likely to be right, but not by enough to pay a chip for.' : ''}</p>`, true),
      })
    }
  }

  // ---------- 4. The back stairs ----------
  const NAMES = { left: 'Green stairs', right: 'Red stairs' }, TINT = { left: 'var(--teal)', right: 'var(--red)' }
  function plate(s, wiped, lit) {
    const cell = (x) => `${x[0]} of ${x[1]}`, row = (name, key, now) => `<tr${now ? ' class="now"' : ''}><td style="text-align:left">${name}</td>${['left', 'right'].map((k) => `<td>${cell(key === 'all' ? E.total(s[k]) : s[k][key])}</td>`).join('')}</tr>`
    return `<table class="plate"><thead><tr><th>Got to the top</th><th><i style="background:${TINT.left}"></i>Green</th><th><i style="background:${TINT.right}"></i>Red</th></tr></thead><tbody>${row('Everyone', 'all')}${wiped ? row('With a lamp', 'lamp', lit) + row('In the dark', 'dark', !lit) : ''}</tbody></table>`
  }
  async function stairs() {
    await story([['The back stairs', Art.stairs(), [
      [, 'There were two staircases. Somebody had kept score on a brass plate.'],
      ['DOT', 'A hundred people went up each. More of them made it up one than the other. Easy.'],
      ['EYE', 'That plate’s filthy, pet. Give it a wipe before you go trusting it.'],
    ]]])
    const E2 = E.stairs(Math.random() < 0.7 ? E.DEPENDS : E.MISLEAD)
    for (const [i, s] of [E.stairs(E.MISLEAD), E2].entries()) {
      const lit = i === 0, key = lit ? 'lamp' : 'dark'
      let wiped = false, go, guess
      for (;;) {
        ;({ go, guess } = await page({
          art: Art.stairs(lit, lit ? 'set' : 'oh'), title: lit ? 'First flight' : 'Second flight, and no lamp',
          body: (lit ? `<p class="lead">You’ve got the lamp from the hall, and it’s lit.</p>` : wiped ? '' : `<p class="lead">Halfway along the landing, something cold came by and blew the lamp out.</p>`) + plate(s, wiped, lit) + (wiped ? '<p>Under the grime, the plate said who had been carrying a lamp.</p>' : '') + facts(['Get to the top: 3 chips from the banister. Fall: lose 3.', 'You’ll do as well as people like you did.']) + hint(3),
          actions: [['left', NAMES.left], ['right', NAMES.right], ...(wiped ? [] : [['wipe', 'Wipe the plate', 'free']])],
        }))
        if (go !== 'wipe') break
        wiped = true
      }
      const p = E.rate(s[go][key]), other = go === 'left' ? 'right' : 'left', po = E.rate(s[other][key]), won = E.flip(p)
      const got = won ? 3 : -Math.min(3, S.chips), v = settle({ ev: 6 * p - 3, best: 6 * Math.max(p, po) - 3, got, won, guess, was: p })
      const T = { left: E.total(s.left), right: E.total(s.right) }, better = p > po ? go : other, worse = better === 'left' ? 'right' : 'left'
      const misled = T[better][0] < T[worse][0]
      const who = lit ? 'with a lamp' : 'in the dark'
      const why = misled
        ? `<p>The ${NAMES[worse].toLowerCase()} look better in total, ${T[worse][0]} against ${T[better][0]}. But ${s[worse].lamp[1]} of their 100 climbers had a lamp, against ${s[better].lamp[1]} on the ${NAMES[better].toLowerCase()}. Lamps do most of the work there, and the total gives the stairs the credit.</p>`
        : `<p>This time the total points the same way as your own row. You still had to look to know that.</p>`
      await page({
        art: Art.stairs(lit, won ? 'grin' : 'oh'), title: won ? 'Up you go' : 'You come down faster than you went up', hit: !won,
        body: verdict(v, got, `For people ${who}, it was ${pct(E.rate(s[better][key]))} on the ${NAMES[better].toLowerCase()} and ${pct(E.rate(s[worse][key]))} on the ${NAMES[worse].toLowerCase()}.`) + fold('The working', plate(s, true, lit) + `<p>You climbed ${who}, so only that row is about you.</p>` + why, true),
      })
      if (S.chips < 1) return
    }
  }

  // ---------- 5. The bailiffs ----------
  async function geese() {
    const G = E.pick(E.GEESE), abel = E.flip(1 / 3), rate = G[abel ? 0 : 1] / 100
    await story([['The bailiffs', Art.geese(), [
      [, 'Three brothers. Same hat, same walk, same mother.'],
      ['BAILIFF', 'Honk.'],
      ['EYE', 'He says you owe for the milk.'],
      ['EYE', `Abel’s the eldest. He pecks high ${G[0]} times in 100. The twins, Bert and Colin, only ${G[1]}. One of the three’s coming for you now, and I can’t tell which.`],
      ['DOT', 'Can we make him go away?'],
      ['EYE', 'If you can say who he is, he has to go home. It’s how you get rid of a goose.'],
    ]]])
    let hi = 0, lo = 0
    const tally = () => (hi + lo ? `<div class="tally">So far: ${'<span class="hi">high</span>'.repeat(hi)}${'<span>low</span>'.repeat(lo)}</div>` : '')
    const rules = `Abel pecks high ${G[0]}% of the time, each twin ${G[1]}%.`
    const working = (o) => {
      let [a, b] = [1, 2], rows = '<span>Before any pecks: 1 of him, 2 of them</span><b>1 : 2</b>'
      const [ha, hb] = ratio(...G), [la, lb] = ratio(100 - G[0], 100 - G[1])
      if (hi) { rows += `<span>${plural(hi, 'high peck')}: ${G[0]}% against ${G[1]}%</span><b>× ${raised(ha, hi)} : ${raised(hb, hi)}</b>`; a *= ha ** hi; b *= hb ** hi }
      if (lo) { rows += `<span>${plural(lo, 'low peck')}: ${100 - G[0]}% against ${100 - G[1]}%</span><b>× ${raised(la, lo)} : ${raised(lb, lo)}</b>`; a *= la ** lo; b *= lb ** lo }
      ;[a, b] = ratio(a, b)
      return `<p>Abel on the left, a twin on the right.</p><div class="odds">${rows}<span class="sum">Now</span><b class="sum">${a.toLocaleString('en-GB')} : ${b.toLocaleString('en-GB')}</b></div><p>So it’s Abel with chance ${pct(o.p)}, and a twin with chance ${pct(1 - o.p)}.</p>`
    }
    for (let i = 1; i <= 5; i++) {
      const o = E.gooseOdds(G, hi, lo)
      const { go, guess } = await page({
        art: Art.goose(), title: `Peck ${i} of 5`,
        body: tally() + facts([rules, 'Dodge it for 1 chip. Get pecked and lose 1.']) + hint(4) + slider('Chance this one is high'),
        actions: [['high', 'Duck', 'safe if it’s high'], ['low', 'Jump', 'safe if it’s low']],
      })
      const high = E.flip(rate), won = high === (go === 'high'), pWin = go === 'high' ? o.high : 1 - o.high
      const got = won ? 1 : -1, v = settle({ ev: 2 * pWin - 1, best: 2 * Math.max(o.high, 1 - o.high) - 1, got, won, guess, was: o.high })
      const work = working(o) + `<p>Next peck high: ${pct(o.p)} × ${G[0]}% for Abel, plus ${pct(1 - o.p)} × ${G[1]}% for a twin. That’s ${pct(o.high)}.</p>`
      high ? hi++ : lo++
      await page({
        art: Art.goose(high ? 'high' : 'low', won ? 'grin' : 'oh'), title: won ? `${high ? 'High' : 'Low'}, and you’re not there` : `${high ? 'High' : 'Low'}. Right on the ${high ? 'ear' : 'shin'}`, hit: !won,
        body: verdict(v, got, `Before that peck, the chance of a high one was ${pct(o.high)}.`, guess) + fold('The working', work, i === 1) + '<p>Now you know a bit more about him.</p>',
      })
      if (S.chips < 1) return
    }
    const o = E.gooseOdds(G, hi, lo)
    const { go, guess } = await page({
      art: Art.goose(), title: 'Who is he?', body: talk([['EYE', 'He’s stopped for breath. Now, pet. Say it like you mean it.']]) + tally() + facts([rules, 'Get it right: 4 chips, and he goes. Get it wrong: lose 4.']) + slider('Chance it’s Abel'),
      actions: [['abel', 'You’re Abel'], ['twin', 'You’re a twin']],
    })
    const won = abel === (go === 'abel'), pWin = go === 'abel' ? o.p : 1 - o.p
    const got = won ? 4 : -Math.min(4, S.chips), v = settle({ ev: 8 * pWin - 4, best: 8 * Math.max(o.p, 1 - o.p) - 4, got, won, guess, was: o.p })
    await page({
      art: won ? Art.goose('mid', 'grin') : Art.goose('low', 'oh'), title: won ? 'He takes off his hat' : 'He’s deeply insulted', hit: !won,
      body: talk([['BAILIFF', 'Honk.'], ['EYE', won ? `${abel ? 'It’s Abel' : 'It’s one of the twins'} all right. He says his mother’s going to hear about this.` : `He says he’s ${abel ? 'Abel' : 'a twin'}, and he’s going home, but only because he’s upset.`]]) + verdict(v, got, `After those five pecks, the chance he was Abel was ${pct(o.p)}.`, guess) + fold('The working', working(o), true),
    })
  }

  // ---------- 6. The table ----------
  // Draws the run of chips. The whole walk is already decided; this only plays it back.
  function drawWalk(path, N, top) {
    const cv = $('walk'), g = cv.getContext('2d'), k = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * k; cv.height = H * k; g.scale(k, k)
    const L = 12, R = 12, y = (v) => H - 30 - (v / N) * (H - 60), x = (i) => L + (i / Math.max(1, path.length - 1)) * (W - L - R)
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches, T = still ? 1 : Math.min(2600, 500 + path.length * 12), t0 = performance.now()
    const frame = (now) => {
      if (!cv.isConnected) return
      const f = still ? 1 : Math.min(1, (now - t0) / T), end = Math.max(1, Math.round(f * (path.length - 1)))
      g.clearRect(0, 0, W, H)
      g.font = '700 14px Nunito, sans-serif'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.setLineDash([5, 5])
      for (const v of [0, N]) { g.beginPath(); g.moveTo(L, y(v)); g.lineTo(W - R, y(v)); g.stroke() }
      g.fillText(`${N} chips: ${top}`, L, y(N) - 9); g.fillText('0 chips: footstool', L, y(0) + 20)
      g.setLineDash([]); g.strokeStyle = '#ffc629'; g.lineWidth = 3; g.lineJoin = 'round'
      g.beginPath(); g.moveTo(x(0), y(path[0])); for (let i = 1; i <= end; i++) g.lineTo(x(i), y(path[i])); g.stroke()
      g.beginPath(); g.arc(x(end), y(path[end]), 6, 0, 7); g.fillStyle = '#fff'; g.fill()
      if (f < 1) requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
  const stakes = (c) => [[1, 'One chip a go'], [5, 'Five a go'], [c, `All ${c} at once`]]
  const formula = (x, N, p) => {
    const r = (1 - p) / p
    return `<p>With one chip a go, let r = (chance you lose a toss) ÷ (chance you win it) = ${Math.round((1 - p) * 100)}/${Math.round(p * 100)} ≈ ${r.toFixed(2)}. From ${x} chips, the chance of reaching ${N} before 0 is (1 − r<sup>${x}</sup>) ÷ (1 − r<sup>${N}</sup>), which is ${pct(E.ruin(x, N, p, 1))}.</p>`
  }
  async function table() {
    const poor = S.chips < 10
    if (poor) S.chips = 10
    await story([['The table', Art.table('smug'), [
      ['HOUSE', 'You’ve been counting. I can always tell. It gets into the carpets.'],
      ['DOT', 'I’d like my gran back.'],
      ['HOUSE', 'Everybody would like something. Sit.'],
      ...(poor ? [[, 'The Eye coughed up the difference, so that you had 10 chips to sit down with. It had been keeping them down the back.']] : []),
    ]]])
    let c = S.chips
    const { go } = await page({
      art: Art.table('smug', 'house'), title: 'The House’s coin',
      body: talk([['HOUSE', `You have ${c} chips. Turn them into ${2 * c} with my coin and you can choose what we play with next. Lose the lot and you’ll make a lovely footstool.`], ['EYE', 'It’s bent. It comes up for you 45 times in 100.'], ['HOUSE', 'It’s <i>nearly</i> fair. Take your time. Play as many goes as you like.']]) + facts(['Even money: win a toss and you gain your stake, lose and it’s gone.', `Play until you have ${2 * c} chips or none.`]) + hint(5),
      actions: stakes(c).map(([s, l], i) => [i, l]),
    })
    const play = async (p, N, i, x, top, art, after) => {
      const list = stakes(x).map(([s, l]) => [l, E.ruin(x, N, p, s)]), path = E.walk(x, N, p, stakes(x)[i][0]), won = path.at(-1) === N
      return { list, path, won, show: (title, body) => page({ art: art(won), title, hit: !won, body: `<canvas id="walk" class="walk" role="img" aria-label="Your chips after each toss"></canvas><p>${plural(path.length - 1, 'toss').replace('tosss', 'tosses')}.</p>` + body, ready: () => drawWalk(path, N, top), actions: [['on', after(won)]] }) }
    }
    {
      const i = +go, { list, won, show } = await play(0.45, 2 * c, i, c, 'you choose the coin', () => Art.table(i === 2 ? 'cross' : 'smug', 'house'), () => 'Carry on')
      S.calls.push({ room: 5, good: i === 2 })
      await show(won ? 'You did it' : 'All gone', verdict({ good: i === 2, won }, null, `All at once gets there ${pct(list[2][1])} of the time. One chip a go, ${pct(list[0][1])}.`)
        + fold('The working', bars(list.map(([l, q], j) => [l, q, j === i])) + '<p>Every toss costs you a bit on average, so the more tosses you play, the surer you are to lose. With a bad coin, play as few as you can.</p>' + formula(c, 2 * c, 0.45), true))
      if (won) c *= 2
      S.chips = c
      await story([won
        ? ['Your choice of coin', Art.table('cross'), [['HOUSE', 'Beginner’s luck. Choose, then. They’re all the same to me.'], [, 'Behind you, a hat stand rattled. There was something in the pocket of its cardigan.'], ['EYE', 'That’s her bus money. She’s had that coin since 1961.']]]
        : ['The hat stand', Art.gran(), [[, 'The room began to go soft at the edges, in the way that upholstery is soft.'], [, `Then the hat stand fell over. ${plural(c, 'chip')} rolled out of the cardigan, and one old coin.`], ['HOUSE', 'That’s not. She hasn’t. I <i>checked</i> those pockets.'], ['EYE', 'Not the one with the hanky in it, you didn’t.']]]])
    }
    let first = true
    for (;;) {
      const N = 4 * c
      const { go } = await page({
        art: Art.table('cross', 'gran'), title: 'Gran’s coin',
        body: talk([['EYE', 'It’s bent as well. But it’s bent our way. 55 times in 100.'], ['HOUSE', `Fine. I’ve ${N - c} chips left, you’ve ${c}. Play me for the lot. And be <i>brave</i> about it. All in. Your grandmother would.`]]) + facts(['Even money again.', `Get to ${N} chips and the House is broke. Get to 0 and you’re a footstool.`]) + hint(5),
        actions: stakes(c).map(([s, l], i) => [i, l]),
      })
      const i = +go, { list, won, show } = await play(0.55, N, i, c, 'the House is broke', (w) => (w ? Art.win() : Art.table('smug', 'gran')), (w) => (w ? 'Carry on' : 'Sit down again'))
      if (first) S.calls.push({ room: 5, good: i === 0 })
      first = false
      await show(won ? 'The House is broke' : 'Not this time', verdict({ good: i === 0, won }, null, `One chip a go breaks the House ${pct(list[0][1])} of the time. All at once, ${pct(list[2][1])}.`)
        + fold('The working', bars(list.map(([l, q], j) => [l, q, j === i])) + '<p>Now every toss earns you a bit on average, and small stakes give that time to add up before bad luck can finish you. That’s how the House has been doing it all along. It was never lucky.</p>' + formula(c, N, 0.55), true) + (won ? '' : talk([['EYE', 'I’ve a few more down the back. Same again, but think about it.']])))
      if (won) { S.chips = N; return }
    }
  }

  // ---------- The rooms, and the card you take away from each ----------
  const ROOMS = [
    { name: 'The cloakroom', run: coat, card: { title: 'Cross out what can’t be', use: 'When you’re told something and asked for a chance', steps: ['List every outcome, all equally likely. For two dice that’s 36 pairs.', 'Cross out the ones that don’t fit what you’ve been told.', 'Count what’s left. That’s your new bottom number.', 'Of those, count the ones you want. That’s the top.'], trap: '“The left one is a 4” leaves 6 pairs. “At least one is a 4” leaves 11.', practise: '2.20 and 2.29' } },
    { name: 'Left luggage', run: trunks, card: { title: 'Multiply the odds', use: 'When a clue might be a false alarm', steps: ['Write the starting odds. 1 in 10 is 1 : 9.', 'For each clue, write how often the bad thing gives it against how often the harmless thing does.', 'Multiply the left sides together, and the right sides.', 'Turn a : b into a chance: a ÷ (a + b).', 'Weigh what you’d win against what you’d lose.'], trap: 'A growl from a rack where mimics are rare is still probably a hinge.', practise: '2.1, 2.14 and 2.26' } },
    { name: 'The corridor', run: corridor, card: { title: 'Ask how you came to see it', use: 'When somebody shows you something', steps: ['Your first pick is right 1 time in n.', 'Ask whether they could have shown you the prize by accident.', 'If they couldn’t, your door stays at 1/n and the rest is shared by the other shut doors.', 'If they could, every shut door is now level.', 'Check the gain is worth the fee.'], trap: 'The same goose means different things from a butler and from a draught.', practise: '2.39 and 2.41' } },
    { name: 'The back stairs', run: stairs, card: { title: 'Compare like with like', use: 'When you’re given a total', steps: ['Ask what about you might matter. Here it was the lamp.', 'Split both records by it.', 'Compare within the row that’s about you.', 'Check who made up each total before you believe it.'], trap: 'One choice can be better in every group and still look worse overall.', practise: '2.55 to 2.57' } },
    { name: 'The bailiffs', run: geese, card: { title: 'Let each clue move you a little', use: 'When you have to guess what happens next', steps: ['Write the odds for who it might be.', 'Multiply by how often each of them would do what you just saw.', 'Turn the odds into chances that add up to 1.', 'For what happens next, average their habits using those chances.', 'Go round again after every clue.'], trap: 'The first peck isn’t a coin toss. There are two twins and only one Abel.', practise: '2.35 and 2.61' } },
    { name: 'The table', run: table, card: { title: 'Bad coin, few bets. Good coin, many', use: 'When you play until somebody’s broke', steps: ['Ask whose side the coin is on.', 'Find r, your chance of losing a toss ÷ your chance of winning one.', 'From x chips, the chance of reaching N before 0 is (1 − rˣ) ÷ (1 − rᴺ).', 'If the coin’s against you, stake big and get out.', 'If it’s for you, stake small and stay.'], trap: 'A casino needs a tiny edge, a deep pocket and your whole evening.', practise: '2.51 and 2.52' } },
  ]
  const card = ({ card: k }, full) => `<p><b>${k.use}</b></p>${steps(k.steps)}<p><b>Watch out:</b> ${k.trap}</p>` + (full ? `<p>To practise this in Show Working, try ${k.practise}.</p>` : '')

  $('book').onclick = () => {
    const got = ROOMS.slice(0, S.room)
    $('notes-body').innerHTML = '<h2>Notebook</h2>' + (got.length ? got.map((r) => `<article><h3>${r.card.title}</h3>${card(r, true)}</article>`).join('') : '<p>Nothing in it yet. You get a page for every room you get through.</p>') + '<article><h3>House rules</h3><p>Every die, goose and coin here is really random, so a good call can lose. You’re marked on the call.</p><p>If you leave, you come back to the start of the room you were in.</p></article>'
    $('notes').showModal()
    $('notes').scrollTop = 0
  }
  $('notes-close').onclick = () => $('notes').close()

  // ---------- The whole evening ----------
  const keep = () => { kept = JSON.parse(JSON.stringify(S)); try { localStorage.setItem(KEY, JSON.stringify(kept)) } catch { /* it still plays without */ } }
  function report() {
    const by = ROOMS.map((r, i) => { const l = S.calls.filter((k) => k.room === i); return [r.name, l.filter((k) => k.good).length, l.length] }).filter((r) => r[2])
    const good = S.calls.filter((k) => k.good).length, bets = S.calls.filter((k) => k.best !== undefined), sum = (k) => bets.reduce((t, b) => t + b[k], 0)
    const [ev, best, got] = [sum('ev'), sum('best'), sum('got')], luck = got - ev
    const miss = S.guesses.length ? S.guesses.reduce((t, g) => t + Math.abs(g.said - g.was), 0) / S.guesses.length : null
    return `<p class="lead"><b>${good} good calls out of ${S.calls.length}.</b></p>` + bars(by.map(([n, a, b]) => [n, a / b, false, `${a} of ${b}`, a === b ? 'var(--teal)' : 'var(--blue)']))
      + `<h3>Skill and luck</h3><p>Up to the last table, choices like yours are worth ${signed(ev)} chips on average. The best ones possible were worth ${signed(best)}. You got ${signed(got)}, so the dice were ${Math.abs(luck) < 3 ? 'about fair to you' : luck > 0 ? 'kind to you' : 'against you'}.</p>`
      + (miss === null ? '' : `<p>When you guessed a chance first, you were ${Math.round(miss * 100)} points out on average, over ${plural(S.guesses.length, 'guess').replace('guesss', 'guesses')}.</p>`)
  }
  async function evening() {
    if (S.room === 0) await story([
      ['Milk', Art.street(), [[, 'On Thursday, Gran popped out for milk.'], [, 'There was a new house at the end of the road. Nobody had seen it being built. It had a sign up.']]],
      ['Nine hands of rummy', Art.gran(), [[, 'By Friday she’d lost nine hands of rummy, and she was a hat stand.'], [, 'It was a nice hat stand. People said so.']]],
      ['The spare', Art.egg(), [[, 'She’d left her other eye at home in the egg cup, to keep an eye on things.'], ['EYE', 'The House always wins, pet. Did you ever ask it how?'], ['DOT', 'How?'], ['EYE', 'It does the sums first.']]],
      ['Wipe your feet', Art.doorstep(), [['HOUSE', 'Come in, come in. And what will you be playing with?'], ['DOT', 'Ten chips. And my gran’s eye.'], ['HOUSE', 'Charming.']]],
    ])
    while (S.room < ROOMS.length) {
      begun = S.chips
      keep()
      const calls = S.calls.length, guesses = S.guesses.length, room = ROOMS[S.room]
      await room.run()
      if (S.chips < 1) {
        S.calls.length = calls; S.guesses.length = guesses; S.chips = Math.max(8, begun)
        await page({ title: 'Footstool', art: Art.broke(), body: talk([[, 'You ran out of chips, and the House has plenty of uses for somebody your height.'], ['EYE', `I’ll say one thing for being a footstool. You find a lot under the sofa. Here’s ${plural(S.chips, 'chip')}. Get up.`]]), actions: [['on', 'Try the room again', 'with new numbers']] })
        continue
      }
      const k = S.calls.slice(calls), good = k.filter((x) => x.good).length
      S.room++
      keep()
      S.room--
      await page({ title: room.card.title, art: [Art.coatOff, Art.luggage, Art.draught, () => Art.stairs(true, 'grin'), Art.geese, Art.win][S.room](), body: `<p class="lead">${good} good ${good === 1 ? 'call' : 'calls'} out of ${k.length}. This page goes in your notebook.</p>` + card(room, true), actions: [['on', S.room === 5 ? 'Find Gran' : 'Next room']] })
      S.room++
    }
    await story([
      ['Ten past four', Art.win(), [[, 'It bet the curtains. It bet the stairs. At ten past four in the morning it bet its own front door, and lost that too.'], ['HOUSE', 'Best of three?'], [, 'All over the building, the furniture stood up and asked what day it was.']]],
      ['Gran', Art.home(), [['GRAN', 'You took your time.'], ['DOT', 'I was doing the sums.'], ['GRAN', 'Good girl. Did you get the milk?'], [, 'The Coat came home with them. Nobody had asked it to, and nobody liked to say.']]],
    ])
    const { go } = await page({ title: 'How you played', art: Art.home(), body: report(), actions: [['again', 'Play again', 'with new numbers'], ['title', 'Finish']] })
    S = fresh(); keep()
    go === 'again' ? evening() : front()
  }
  async function front() {
    const part = S.room > 0 && S.room < ROOMS.length
    $('hud').hidden = true
    const choice = page({ big: true, title: 'The House Always Wins', art: Art.title(), body: '<p class="lead">Your gran went out for milk, lost at cards and was turned into a hat stand. Go in and win her back.</p><p>Six rooms, about twenty minutes. Every die and goose is really random, and the numbers change each time, so you’ll have to work out the odds.</p>', actions: part ? [['go', 'Carry on', ROOMS[S.room].name], ['new', 'Start again']] : [['go', 'Go in']] })
    $('hud').hidden = true
    if ((await choice).go === 'new') S = fresh()
    evening()
  }
  function start() {
    let was = null
    try { was = JSON.parse(localStorage.getItem(KEY)) } catch { /* none kept */ }
    if (was && Array.isArray(was.calls) && Number.isInteger(was.room) && was.room < ROOMS.length) S = { ...fresh(), ...was }
    kept = JSON.parse(JSON.stringify(S))
    front()
  }
  start()
}
