// The chart, the log book and what is kept between visits.
;(() => {
  const { $, el, fish, COL, sfx } = U, KEY = 'weigh-anchor-1', N = PORTS.length - 1
  let S = { stars: {}, at: 0, time: 0, music: true, sound: true }, here = 0, t0 = 0, run = null
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.stars) S = { ...S, ...s } } catch { /* starts afresh */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* plays on without */ } }
  const ready = () => PORTS.slice(0, N).every((_, i) => S.stars[i]), next = () => { const i = PORTS.findIndex((_, k) => !S.stars[k]); return i < 0 ? N : i }
  const stars = (n) => `<span class="stars" role="img" aria-label="${n} out of 3">${[1, 2, 3].map((k) => `<svg viewBox="-12 -7 24 14">${fish(0, 0, 21, k <= n ? '#f3b73b' : COL.cream, { w: 1.6 })}</svg>`).join('')}</span>`
  const show = (id) => { for (const k of ['title', 'chart', 'port']) $(k).hidden = k !== id; scrollTo(0, 0) }

  // ---------- The chart ----------
  const Y = 1.1   // the chart is a little taller than it is wide
  function drawSea() {
    const wave = (x, y, c) => `<path d="M${x} ${y}q4-3.4 8 0t8 0" fill="none" stroke="${c}" stroke-width="1.1" stroke-linecap="round"/>`, pts = PORTS.map((p) => [p.at[0], p.at[1] * Y])
    const way = pts.slice(0, ready() ? N + 1 : N).map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = pts[i - 1]; return `Q${(a + x) / 2 + (y - b) * 0.18} ${(b + y) / 2 - (x - a) * 0.1} ${x} ${y}` }).join('')
    const land = `<g fill="${COL.cream}" stroke="${COL.navy}" stroke-width=".8" stroke-linejoin="round"><path d="M-2-2H102V6Q93 5 90 12Q84 15 78 9Q72 4 64 6Q56 8 52 5Q45 1 38 4Q30 7 25 6Q19 5 12 8Q5 9 4 18Q2 26-2 27Z"/><path d="M102 30Q94 31 93 38Q92 44 95 48Q98 54 102 56Z"/><path d="M-2 40Q5 41 6 47Q8 54 5 60Q4 68-2 70Z"/><path d="M31 54q6-6 12-1 4 4 0 8-7 3-12-1-3-3 0-6Z"/><path d="M29 39q5-3 8 0 1 4-4 5-6-1-4-5Z"/></g>`
    $('sea').innerHTML = `<svg viewBox="0 0 100 ${100 * Y}" aria-hidden="true">${land}${[[8, 37], [24, 21], [78, 38], [72, 38], [84, 62], [6, 82], [34, 82], [76, 86], [60, 78], [20, 96], [84, 100]].map(([x, y], i) => wave(x, y, i % 2 ? '#3f9a9c' : '#8fbfb8')).join('')}<path d="${way}" fill="none" stroke="${COL.navy}" stroke-width=".9" stroke-dasharray="1 2.2" stroke-linecap="round"/><g font-size="4.4" style="font:400 4.4px Caprasimo,serif"><text x="66" y="${20.6 * Y}" text-anchor="middle" style="font:inherit">Home waters</text><text x="55" y="${34.6 * Y}" text-anchor="middle" style="font:inherit">Deep water</text></g>${ready() ? `<image href="tail.png" x="18" y="${79.5 * Y}" width="42" height="21" opacity=".9"/>` : ''}</svg>`
    PORTS.forEach((p, i) => { if (i === N && !ready()) return; const b = el('button', { type: 'button', 'data-port': i, class: (S.stars[i] ? 'done ' : '') + (i === next() ? 'next ' : '') + (i === here ? 'on' : ''), 'aria-label': `${i < N ? i + 1 + '. ' : ''}${p.name}${S.stars[i] ? ', done' : ''}`, style: `left:${p.at[0]}%;top:${p.at[1]}%` }, `<b>${i < N ? i + 1 : '?'}</b>`); b.onclick = () => choose(i); $('sea').append(b) })
    boat ??= el('img', { class: 'boat', src: 'boat.png', alt: '' }); $('sea').append(boat); moor()
  }
  let boat = null
  const moor = () => { boat.style.left = PORTS[here].at[0] + '%'; boat.style.top = PORTS[here].at[1] + '%' }
  function choose(i) { const from = PORTS[here].at[0]; boat.classList.toggle('back', PORTS[i].at[0] < from); if (i !== here) sfx.tick(); here = S.at = i; save(); document.querySelectorAll('#sea button').forEach((b) => b.classList.toggle('on', +b.dataset.port === i)); moor(); card() }
  function card() {
    const p = PORTS[here], n = Object.keys(S.stars).length
    $('card').innerHTML = `<small>${here < N ? (here < 4 ? 'Home waters' : `Owen ${p.owen}`) + ' · ' : ''}${p.topic}</small><h2>${p.name}</h2><p>${n ? '' : ''}${p.say}</p>${S.stars[here] ? `<p>${stars(S.stars[here])}</p>` : ''}<button id="land" class="big" type="button">${S.stars[here] ? 'Go again, with new numbers' : here === N ? 'Go after it' : 'Drop anchor'}</button>`
    $('land').onclick = () => land(here)
  }
  function chart() { run = null; here = S.at in PORTS && (S.at < N || ready()) ? S.at : next(); show('chart'); drawSea(); card() }

  // ---------- In port ----------
  function land(i) {
    const p = PORTS[i]; let k = 0, wrong = 0
    show('port'); $('port-name').textContent = p.name
    const go = () => {
      $('pips').innerHTML = p.stages.length > 1 ? p.stages.map((_, j) => `<i class="${j < k ? 'on' : j === k ? 'now' : ''}"></i>`).join('') : ''; $('pips').setAttribute('aria-label', `Puzzle ${k + 1} of ${p.stages.length}`); scrollTo(0, 0)
      run = { port: i, k, ...wrap(p.stages[k]) }
      run.stage = U.stage(run.def, { last: k === p.stages.length - 1, onWrong: () => wrong++, onDone: () => { sfx.tick(); if (++k < p.stages.length) go(); else done(i, wrong, run.stage.h) } })
    }
    go(); WA.wrong = () => wrong
  }
  // Hints may be made from the numbers, so give each the numbers it was made with.
  const wrap = (def) => ({ def: { ...def, hints: (d) => def.hints.map((x) => (typeof x === 'function' ? x(d) : x)) } })
  function done(i, wrong, h) {
    const n = wrong === 0 ? 3 : wrong < 3 ? 2 : 1, first = !S.stars[i]; S.stars[i] = Math.max(n, S.stars[i] ?? 0); S.time += performance.now() - t0; t0 = performance.now(); if (first && next() !== i) S.at = next(); save()
    $('page-title').textContent = PORTS[i].name; $('page-stars').innerHTML = `${stars(n)} ${wrong ? `${wrong} wrong turn${wrong > 1 ? 's' : ''}` : 'Not one wrong turn'}`; $('page-body').innerHTML = sheet(PORTS[i]); sfx.seal()
    $('page').onclose = () => { chart(); if (i === N) ending(h); else if (first && ready()) U.sfx.radio() }; $('page').showModal(); $('page').scrollTop = 0
  }
  const sheet = (p) => `<div class="sheet"><ol>${p.steps.map((s) => `<li>${s}</li>`).join('')}</ol><p class="formula">${p.sum}</p><pre>${p.code.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre><p class="ref">${p.owen ? `Owen, ${p.owen === 'all of chapter 9' ? p.owen : 'section ' + p.owen}. ` : ''}Primer entries ${p.primer}.${p.ex ? ` To go further, try Owen’s exercises ${p.ex}.` : ''}</p></div>`
  function ending(h) {
    const m = Math.max(1, Math.round(S.time / 60000)), all = Object.values(S.stars).reduce((a, b) => a + b, 0)
    $('end-text').innerHTML = `<p>It came up alongside on the way home, had a look at you, had a longer look at Ballast, and went down again.</p><p>About one night in ${U.big(1 / h.est)}. You worked that out in ${h.trips} trip${h.trips > 1 ? 's' : ''}. Waiting to see it a hundred times would have taken ${U.big(100 / h.est / 365)} years.</p><p>${all} fish out of ${3 * PORTS.length}, in ${m} minute${m > 1 ? 's' : ''} at sea. The log book has everything you worked out. The chapter itself is free to read: <a href="https://artowen.su.domains/mc/">Art Owen’s Monte Carlo book</a>, chapter 9.</p>`
    $('end').showModal()
  }

  // ---------- Buttons ----------
  const labels = () => { $('music').textContent = 'Music ' + (S.music ? 'on' : 'off'); $('sound').textContent = 'Sound ' + (S.sound ? 'on' : 'off'); U.silence(!S.sound); U.music(S.music) }
  $('go').onclick = () => { U.wake(); labels(); t0 = performance.now(); chart() }
  $('again').onclick = () => { if (!confirm('Start again? This wipes the log book.')) return; S = { ...S, stars: {}, at: 0, time: 0 }; save(); $('go').click() }
  $('back').onclick = () => { S.at = here; chart() }
  $('music').onclick = () => { S.music = !S.music; save(); labels() }
  $('sound').onclick = () => { S.sound = !S.sound; save(); labels() }
  $('notes').onclick = () => { const l = PORTS.map((p, i) => (S.stars[i] ? `<h3>${i < N ? i + 1 + '. ' : ''}${p.name}</h3>${stars(S.stars[i])}${sheet(p)}` : '')).join(''); $('book-pages').innerHTML = l || '<p>Nothing in it yet. Each port you finish adds a page.</p>'; $('book').showModal(); $('book').scrollTop = 0 }
  if (Object.keys(S.stars).length) { $('go').textContent = 'Carry on'; $('again').hidden = false }
  window.WA = { get run() { return run }, get S() { return S }, N }
})()
