// The screens and the controls. The rules are in engine.js and the drawing in draw.js and view.js.
(function () {
  const E = window.Engine, D = window.Draw, $ = (id) => document.getElementById(id)
  const CHAPTERS = window.LEVELS, ALL = CHAPTERS.flatMap((c) => c.levels)
  const name = (c) => D.GLASS[c].name, Cap = (s) => s[0].toUpperCase() + s.slice(1)

  // ---- What is saved: solved levels, by name so that the order can change, and the builds.
  let save = { done: {}, builds: {}, last: null }
  try { save = { ...save, ...JSON.parse(localStorage.getItem('marbooles')) } } catch (e) { /* a fresh start */ }
  const keep = () => { try { localStorage.setItem('marbooles', JSON.stringify(save)) } catch (e) { /* private window */ } }

  const view = new window.BoardView($('board')), demo = new window.BoardView($('demo'))
  let b, index = 0, placed = {}, chips = {}, past = [], armed = null, drag = null, state = 'build', fast = false

  // ---- What each part is called and does.
  function about(p) {
    const n = p.c && name(p.c)
    switch (p.t) {
      case 'wall': return 'A block. A marble that lands on it stops.'
      case 'ramp': return 'A ramp. It turns a falling marble to one side.'
      case 'pipe': return 'A pipe. It carries a marble sideways without letting it fall.'
      case 'cross': return 'A crossing. Marbles go straight through it, sideways or down.'
      case 'lever': return p.needs ? `A locked lever. It switches ${n}, but only while ${name(p.needs)} is on.` : `A lever. Each marble that passes switches ${n}: on, then off, then on.`
      case 'button': return `A pipe with a ${name(p.btn)} button inside. Each marble that rolls through switches ${name(p.btn)}.`
      case 'turner': return `A turning pipe: ${p.inv ? 'upright' : 'flat'} while ${n} is off, ${p.inv ? 'flat' : 'upright'} while ${n} is on.` + (!p.btn ? '' : p.at === 'middle' ? ` Its middle button switches ${name(p.btn)}. If the pipe turns, the marble turns with it.` : ` Its end button switches ${name(p.btn)}. If the pipe turns, a marble going in past the button is caught. One coming out past it gets away.`)
      case 'master': return 'The master lever. It switches every colour at once, except a colour that comes out of a gate.'
      case 'door': return `A trapdoor. It is ${p.inv ? 'shut' : 'open'} while ${n} is on. While it is shut, marbles can roll across it.`
      case 'flipper': return `A flipper. It leans ${p.inv ? 'left' : 'right'} while ${n} is on, and ${p.inv ? 'right' : 'left'} while ${n} is off.`
      case 'tipper': return 'A tipper. After each marble it tips over, so the next one goes the other way.'
      case 'tunnel': return 'A tunnel. The marble drops out of its twin.'
      case 'cup': return p.n > 1 ? `A cup. It needs ${p.n} marbles.` : 'A cup. It needs one marble.'
    }
  }
  const turns = (code) => (/[<>]$/.test(code) ? code.slice(0, -1) + (code.endsWith('>') ? '<' : '>') : null)
  const kind = (code) => code.replace(/<$/, '>') // both ways round are the same part in the tray

  function left() {
    const n = {}
    b.tray.forEach((c) => { n[kind(c)] = (n[kind(c)] || 0) + 1 })
    Object.values(placed).forEach((c) => n[kind(c)]--)
    return n
  }
  const chipsLeft = () => { const a = b.chips.slice(); Object.values(chips).forEach((c) => a.splice(a.indexOf(c), 1)); return a }

  // ---- Words under the board.
  function say(html, bad) { $('say').innerHTML = html; $('say').className = bad ? 'bad' : '' }
  const intro = () => line(b.level.say || 'Get every marble into a cup.')
  const line = (s, bad) => say(`<p>${s}</p>`, bad)

  // ---- Little pictures.
  function picture(canvas, draw, scale = 1) {
    const r = 2; canvas.width = canvas.height = 100 * r * 0.8
    const c = canvas.getContext('2d'); c.scale(r * 0.8 * scale, r * 0.8 * scale); c.translate(50 / scale, 50 / scale); draw(c)
  }
  const iconState = (p) => ({ k: p.t === 'lever' || p.t === 'master' ? 0.15 : p.t === 'tipper' ? 1 : p.t === 'flipper' ? +E.leansRight(p, view.on, false) : p.t === 'door' ? +E.isOpen(p, view.on) : p.t === 'turner' ? +E.isUpright(p, view.on) : 0, on: 0.75, need: 0.75, btn: 0.75 })
  function lampPicture(canvas, c, on) { picture(canvas, (q) => D.badge(q, c, 0, 0, 30, on ? 1 : 0)) }

  const SHAPES = {
    not: '<path d="M8 19H16M16 5V33L44 19Z"/><circle cx="49" cy="19" r="4.5"/>',
    and: '<path d="M4 12H14M4 26H14M14 4V34H28A15 15 0 0 0 28 4ZM43 19H56"/>',
    nand: '<path d="M4 12H14M4 26H14M14 4V34H26A15 15 0 0 0 26 4Z"/><circle cx="46" cy="19" r="4.5"/>',
    or: '<path d="M4 12H15M4 26H15M11 4Q21 19 11 34Q35 35 46 19Q35 3 11 4ZM46 19H56"/>',
    nor: '<path d="M4 12H15M4 26H15M11 4Q21 19 11 34Q33 35 43 19Q33 3 11 4Z"/><circle cx="48" cy="19" r="4.5"/>',
    xor: '<path d="M2 12H13M2 26H13M6 4Q16 19 6 34M14 4Q24 19 14 34Q37 35 47 19Q37 3 14 4ZM47 19H56"/>',
  }
  const RULE = {
    not: (a, o) => `NOT: ${o} is always the opposite of ${a}.`,
    and: (a, o, c) => `AND: ${o} is on only when ${a} and ${c} are both on.`,
    or: (a, o, c) => `OR: ${o} is on when ${a} or ${c} is on, or both.`,
    nand: (a, o, c) => `NAND: ${o} is on unless ${a} and ${c} are both on.`,
    nor: (a, o, c) => `NOR: ${o} is on only when ${a} and ${c} are both off.`,
    xor: (a, o, c) => `XOR: ${o} is on when exactly one of ${a} and ${c} is on.`,
  }
  function table(g, n) {
    const k = g.kind || chips[n]
    if (!k) return `<p>An empty socket. Tap it to fit a gate: ${b.chips.map((c) => c.toUpperCase()).join(', ')}.</p>`
    const rows = E.GATES[k].inputs === 1 ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]]
    const now = g.in.map((c) => +!!(view.on & E.bit(c))).join()
    return `<p>${Cap(RULE[k](name(g.in[0]), name(g.out), g.in[1] && name(g.in[1])))}</p><table>${[...g.in, g.out].map((c, j) => `<tr class="${j === g.in.length ? 'out' : ''}"><th><canvas data-c="${c}"></canvas></th>${rows.map((r) => `<td class="${r.join() === now ? 'live' : ''}">${[...r, +E.GATES[k].f(...r.map(Boolean))][j] ? 'on' : 'off'}</td>`).join('')}</tr>`).join('')}</table>`
  }
  let showing = null
  function showGate(n) { showing = n; say(table(b.gates[n], n)); $('say').querySelectorAll('canvas').forEach((k) => lampPicture(k, k.dataset.c, true)) }

  let wired = ''
  function wires() {
    const key = [view.on, JSON.stringify(chips), index, state].join()
    if (key === wired) return
    wired = key
    const box = $('wires'), focus = document.activeElement && document.activeElement.dataset.wire
    box.textContent = ''
    const lamp = (c, tap) => {
      const on = !!(view.on & E.bit(c)), el = document.createElement(tap ? 'button' : 'span'), pic = document.createElement('canvas')
      lampPicture(pic, c, on); el.append(pic)
      if (tap) {
        el.className = 'lamp'; el.dataset.wire = 'lamp' + c; if (tap === 'word') el.append(on ? 'on' : 'off'); el.setAttribute('aria-label', `${name(c)} is ${on ? 'on' : 'off'}. Try switching it.`)
        el.disabled = state !== 'build'; el.style.opacity = 1
        el.onclick = () => { view.peek ^= E.bit(c); window.Sound.start(); window.Sound.lever(!on); if (showing === null) { if (view.peek) line('Just trying it out. When you drop the marble, every light goes back to how it was.'); else intro() } }
      } else el.title = name(c)
      return el
    }
    // A light that feeds a gate is shown there, so it only gets a place of its own if none does.
    b.colours.filter((c) => b.sources & E.bit(c) && !b.gates.some((g) => g.in.includes(c))).forEach((c) => box.append(lamp(c, 'word')))
    b.gates.forEach((g, n) => {
      const row = document.createElement('div'), k = g.kind || chips[n], btn = document.createElement('button')
      row.className = 'gate'; g.in.forEach((c) => row.append(lamp(c, b.sources & E.bit(c) ? 'dot' : null)))
      btn.innerHTML = k ? `<svg viewBox="0 0 58 38">${SHAPES[k]}</svg>${k.toUpperCase()}` : 'Fit a gate'
      btn.dataset.wire = 'gate' + n
      if (!g.kind) {
        btn.className = 'socket'
        btn.disabled = state !== 'build'
        btn.onclick = () => {
          const spare = [...new Set(chipsLeft())].filter((c) => E.GATES[c].inputs === g.in.length), order = [...new Set(b.chips)], from = chips[n] ? order.indexOf(chips[n]) : -1
          const next = order.slice(from + 1).find((c) => spare.includes(c) && c !== chips[n])
          change(() => { if (next) chips[n] = next; else delete chips[n] }); window.Sound.start(); window.Sound.place(); wires(); showGate(n)
        }
      } else btn.onclick = () => showGate(n)
      row.append(btn, lamp(g.out)); box.append(row)
    })
    if (focus) { const el = box.querySelector(`[data-wire="${focus}"]`); if (el) el.focus() }
    if (showing !== null) showGate(showing)
  }

  function tray() {
    const box = $('tray'), n = left()
    box.textContent = ''
    Object.keys(n).forEach((code, k) => {
      const el = document.createElement('button'), pic = document.createElement('canvas'), count = document.createElement('span'), p = E.part(code)
      picture(pic, (c) => D.part(c, p, iconState(p))); count.textContent = n[code]
      el.append(pic, count); el.disabled = !n[code] || state !== 'build'; el.className = armed === code ? 'armed' : ''
      el.setAttribute('aria-label', `${about(p)} ${n[code]} left. Key ${k + 1}.`); el.dataset.code = code
      el.onpointerdown = (e) => { if (!el.disabled) lift(e, code, -1) }
      el.onclick = (e) => { if (e.detail === 0) arm(code) } // from the keyboard
      box.append(el)
    })
    $('undo').disabled = !past.length || state !== 'build'
    $('clear').disabled = state !== 'build' || !(Object.keys(placed).length + Object.keys(chips).length)
    $('hint').disabled = state !== 'build'
  }
  function arm(code) { armed = armed === code ? null : code; showing = null; if (armed) line(about(E.part(code)) + ' Tap a square to put it there.'); tray() }

  // ---- Changing the build.
  function change(f) {
    past.push(JSON.stringify([placed, chips])); f()
    save.builds[b.level.name] = [placed, chips]; keep(); fresh()
  }
  function fresh() { view.placed = placed; view.chips = chips; view.ghosts = []; view.wrong = -1; tray() }
  const free = (i) => i >= 0 && !b.fixed[i]

  function put(i, code, from) {
    if (!free(i)) { if (i >= 0) line('That square is taken. Parts go in empty squares.'); return false }
    if (from < 0 && !left()[kind(code)] && kind(placed[i] || '') !== kind(code)) return false
    change(() => { const was = placed[i]; if (from >= 0) { delete placed[from]; if (was && from !== i) placed[from] = was } placed[i] = code })
    window.Sound.place(); intro(); return true
  }
  function turn(i) { const t = turns(placed[i]); if (t) { change(() => { placed[i] = t }); window.Sound.lift() } return t }

  // ---- Dragging, or tapping a part and then a square.
  const ghost = $('ghost')
  function lift(e, code, from) {
    window.Sound.start()
    drag = { code, from, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', moved: false, id: e.pointerId }
    e.preventDefault()
  }
  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return
      drag.moved = true; armed = null; showing = null; window.Sound.lift()
      const p = E.part(drag.code); picture(ghost, (c) => D.part(c, p, iconState(p))); ghost.style.width = ghost.style.height = view.size + 'px'; ghost.hidden = false
      if (drag.from >= 0) view.lifted = drag.from
    }
    // A finger hides what is under it, so the part floats a little above.
    const y = e.clientY - (drag.touch ? view.size * 0.6 : 0)
    ghost.style.transform = `translate(${e.clientX - view.size / 2}px,${y - view.size / 2}px)`
    drag.over = view.at(e.clientX, y); view.aim = free(drag.over) ? drag.over : -1
  })
  function letGo(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return
    const d = drag; drag = null; ghost.hidden = true; view.aim = -1; view.lifted = -1
    if (cancelled) return
    if (d.moved) {
      if (d.over >= 0) put(d.over, d.code, d.from)
      else if (d.from >= 0) { change(() => { delete placed[d.from] }); window.Sound.lift() }
      return
    }
    if (d.from < 0) return arm(d.code)
    const p = E.part(d.code)
    line(about(p) + (turn(d.from) ? ' Tap to turn it.' : '') + ' Drag it off the board to put it back.')
  }
  addEventListener('pointerup', (e) => letGo(e)); addEventListener('pointercancel', (e) => letGo(e, true))

  $('board').addEventListener('pointerdown', (e) => {
    window.Sound.start(); view.cursor = -1
    if (state === 'over') { rebuild(); return }
    if (state !== 'build') return
    const i = view.at(e.clientX, e.clientY)
    if (i < 0) return
    if (armed && !b.fixed[i] && !placed[i]) { const code = armed; armed = null; put(i, code, -1); return }
    if (placed[i]) { showing = null; lift(e, placed[i], i) } else if (b.fixed[i]) { showing = null; line(about(b.fixed[i])) }
  })

  // ---- Dropping the marbles.
  function drop() {
    window.Sound.start()
    if (state === 'run' || state === 'over') return rebuild()
    state = 'run'; armed = null; showing = null; view.ghosts = []; view.wrong = -1; view.cursor = -1
    const run = E.run(b, placed, chips)
    line(b.drops.length > 1 ? 'Here they come ...' : 'Here it comes ...')
    $('drop').textContent = 'Stop'; $('drop').classList.add('stop'); tray()
    view.act(run, { fast: () => (fast ? 3 : 1), say: (s, x) => window.Sound[s](x), done: () => (run.ok ? win() : lose(run)) })
  }
  function rebuild() {
    const trail = view.trail; view.stop(); view.trail = trail; state = 'build'
    $('drop').textContent = b.drops.length > 1 ? 'Drop the marbles' : 'Drop the marble'; $('drop').classList.remove('stop'); tray()
  }
  function why(run) {
    const p = run.part, who = b.drops.length > 1 ? 'Marble ' + (run.marble + 1) : 'The marble', x = run.at % b.w
    const text = {
      wall: 'stopped against a block.', pipe: 'landed on top of a pipe. A pipe only takes marbles from the side.',
      door: p && p.t === 'door' ? `stopped on a shut trapdoor, because ${name(p.c)} was ${p.inv ? 'on' : 'off'}.` : '',
      side: 'ran into the side of a pipe that was standing upright.',
      loop: 'is going round and round for ever.', full: 'reached a cup that was already full.',
      out: run.going === 'D' ? 'missed the cup and fell out of the bottom.' : `rolled off the ${x === 0 ? 'left' : 'right'} side.`,
    }[run.why]
    const dud = run.marbles[run.marble].find((s) => s.dud), q = dud && view.part(dud.i)
    return `${who} ${text}${q ? ` The locked ${name(q.c)} lever did nothing, because ${name(q.needs)} was off.` : ''}`
  }
  function lose(run) {
    state = 'over'; window.Sound.fail(); $('drop').textContent = 'Back to building'
    say(`<p>${why(run)}</p><p>The dots show the way it went.</p>`, true)
  }
  function win() {
    state = 'over'; window.Sound.win(); save.done[b.level.name] = 1; keep()
    $('drop').textContent = 'Back to building'; line('Home!')
    const last = index === ALL.length - 1, all = ALL.every((l) => save.done[l.name])
    $('won').querySelector('h2').textContent = all && last ? 'Every marble is home' : ['Home!', 'In the cup!', 'Plop!', 'Got it!'][index % 4]
    $('won').querySelector('p').textContent = b.level.won || (last ? 'That was the last level.' : '')
    $('next').textContent = last ? 'See all the levels' : 'Next level'
    setTimeout(() => { if (state === 'over' && !$('play').hidden) $('won').showModal() }, 900)
  }

  // ---- A hint: the solution nearest to what is already on the board.
  function hint() {
    showing = null; armed = null; tray()
    b.solved = b.solved || window.Solver.solve(b, { most: 300, budget: 1.5e6 }).solutions
    const same = (s) => Object.keys(placed).reduce((n, i) => n + (s.placed[i] === placed[i] ? 1 : kind(s.placed[i] || '') === kind(placed[i]) ? 0.5 : 0), 0) + Object.keys(chips).filter((n) => s.chips[n] === chips[n]).length
    const best = b.solved.slice().sort((x, y) => same(y) - same(x) || x.parts - y.parts)[0]
    if (!best) return line('No hint for this one, sorry.')
    view.ghosts = []; view.wrong = -1
    const bad = Object.keys(placed).find((i) => best.placed[i] !== placed[i])
    if (bad !== undefined) { view.wrong = +bad; return line(kind(best.placed[bad] || '') === kind(placed[bad]) ? 'This one needs turning round.' : 'This one is in the wrong place.') }
    const missing = Object.keys(best.placed).find((i) => !placed[i])
    if (missing !== undefined) { view.ghosts = [{ i: +missing, code: best.placed[missing] }]; return line('Try this here.') }
    const gate = Object.keys(best.chips).find((n) => chips[n] !== best.chips[n])
    if (gate !== undefined) return line(`The gate that lights ${name(b.gates[gate].out)} should be ${best.chips[gate].toUpperCase()}.`)
    line('Everything is in place. Drop the marble!')
  }

  // ---- Screens.
  function open(n) {
    index = n; b = E.read(ALL[n]); save.last = ALL[n].name; keep()
    const old = save.builds[ALL[n].name]
    placed = {}; chips = {}; past = []; armed = null; showing = null; state = 'build'; wired = ''
    if (old) { // an old build is only used if it still fits the level
      const n2 = b.tray.map(kind)
      if (Object.entries(old[0]).every(([i, c]) => { const k = n2.indexOf(kind(c)); if (k < 0 || b.fixed[i] !== null) return false; n2.splice(k, 1); return true })) [placed, chips] = old
      if (Object.entries(chips).some(([k, c]) => !b.gates[k] || b.gates[k].kind || !b.chips.includes(c))) chips = {}
    }
    $('home').hidden = true; $('play').hidden = false; $('play').classList.toggle('wired', b.gates.length > 0)
    $('name').textContent = `${n + 1}. ${ALL[n].name}`
    view.cursor = -1; view.set(b, placed, chips); rebuild(); view.trail = null; fresh(); wires(); intro(); requestAnimationFrame(() => view.fit())
  }
  function home() {
    if ($('won').open) $('won').close()
    $('play').hidden = true; $('home').hidden = false; $('chapters').textContent = ''
    // Everything up to three levels past the ones you have solved is open, so that nobody gets stuck.
    let n = 0, gaps = 0
    const next = ALL.findIndex((l) => !save.done[l.name])
    for (const ch of CHAPTERS) {
      const box = document.createElement('section'), row = document.createElement('div')
      box.innerHTML = `<h3>${ch.name}</h3><p>${ch.about}</p>`
      for (const l of ch.levels) {
        const at = n++, el = document.createElement('button'), done = save.done[l.name]
        el.textContent = at + 1; el.className = (done ? 'done ' : '') + (at === next ? 'now' : ''); el.disabled = !done && gaps >= 4; if (!done) gaps++
        el.setAttribute('aria-label', `Level ${at + 1}, ${l.name}${done ? ', solved' : ''}`); el.title = l.name; el.onclick = () => open(at); row.append(el)
      }
      box.append(row); $('chapters').append(box)
    }
    $('go').textContent = next < 0 ? 'Play again' : next === 0 ? 'Play' : `Carry on: level ${next + 1}`
    $('go').onclick = () => open(Math.max(0, next))
    show()
  }
  // The machine on the front page plays one of the levels by itself.
  function show() {
    const pick = ALL.find((l) => l.name === window.DEMO) || ALL[0], d = E.read(pick), s = window.Solver.solve(d, { most: 1 }).solutions[0]
    demo.set(d, s.placed, s.chips)
    const again = () => { if (!$('home').hidden) demo.act(E.run(d, s.placed, s.chips), { done: () => setTimeout(() => { if (!$('home').hidden) { demo.stop(); demo.trail = null; setTimeout(again, 700) } }, 1300) }) }
    clearTimeout(show.t); show.t = setTimeout(again, 700)
  }

  $('back').onclick = home; $('drop').onclick = drop; $('hint').onclick = hint
  $('undo').onclick = () => { if (!past.length) return; [placed, chips] = JSON.parse(past.pop()); save.builds[b.level.name] = [placed, chips]; keep(); fresh() }
  $('clear').onclick = () => change(() => { placed = {}; chips = {} })
  $('speed').onclick = () => { fast = !fast; $('speed').setAttribute('aria-pressed', fast) }
  const soundName = () => {
    $('sound').innerHTML = `<svg viewBox="0 0 32 26"><path d="M3 9H9L17 3V23L9 17H3Z"/>${window.Sound.on ? '<path d="M21 8Q25 13 21 18M25 4Q32 13 25 22"/>' : '<path d="M22 9L30 17M30 9L22 17"/>'}</svg>`
    $('sound').setAttribute('aria-label', window.Sound.on ? 'Sound is on' : 'Sound is off')
  }
  $('sound').onclick = () => { window.Sound.toggle(); window.Sound.start(); soundName() }
  $('next').onclick = () => { $('won').close(); index === ALL.length - 1 ? home() : open(index + 1) }
  $('stay').onclick = () => $('won').close()

  addEventListener('keydown', (e) => {
    if ($('play').hidden || $('won').open || e.ctrlKey && e.key !== 'z') return
    if (e.ctrlKey) { $('undo').click(); e.preventDefault(); return }
    const onButton = document.activeElement && document.activeElement.tagName === 'BUTTON', step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -b.w, ArrowDown: b.w }[e.key]
    if (e.key === ' ' && !onButton) { drop(); e.preventDefault(); return }
    if (state !== 'build') return
    if (step) {
      const i = view.cursor < 0 ? 0 : view.cursor, x = i % b.w
      if (!(step === -1 && x === 0) && !(step === 1 && x === b.w - 1) && b.fixed[i + step] !== undefined) view.cursor = view.cursor < 0 ? 0 : i + step
      else view.cursor = i
      const p = view.part(view.cursor); if (p) { showing = null; line(about(p)) }
      e.preventDefault()
    }
    if (view.cursor < 0) return
    const codes = Object.keys(left())
    if (codes[+e.key - 1]) { window.Sound.start(); put(view.cursor, codes[+e.key - 1], -1) }
    if (e.key === 'Enter' && !onButton && placed[view.cursor]) turn(view.cursor)
    if ((e.key === 'Delete' || e.key === 'Backspace') && placed[view.cursor]) change(() => { delete placed[view.cursor] })
  })
  new ResizeObserver(() => view.fit()).observe($('board')); new ResizeObserver(() => demo.fit()).observe($('demo'))

  let last = performance.now()
  ;(function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now
    if (!$('play').hidden) { view.tick(dt); wires() } else if (demo.b) demo.tick(dt)
    requestAnimationFrame(frame)
  })(last)

  soundName(); home()
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js')
})()
