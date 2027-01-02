// What every puzzle is built from: pictures, controls, sound, and the cat.
const U = (() => {
  const $ = (id) => document.getElementById(id)
  const el = (tag, attrs = {}, html) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); if (html !== undefined) e.innerHTML = html; return e }
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), fix = (v, step) => +(Math.round(v / step) * step).toFixed(6)

  // ---------- Numbers as people write them ----------
  const num = (v, d = 2) => String(+v.toFixed(d)).replace('-', '−')
  const big = (v) => Math.round(v).toLocaleString('en-GB'), pct = (v, d = 0) => num(100 * v, d) + '%'
  const tiny = (v) => { if (!v) return '0'; if (v >= 0.001) return String(+v.toPrecision(3)); const e = Math.floor(Math.log10(v)); return `${(v / 10 ** e).toFixed(2)} × 10<sup>−${-e}</sup>` }
  const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`

  // ---------- Sound ----------
  let ac = null, mute = false, tune = null, playing = true
  function beep(notes, len = 0.08, type = 'triangle', vol = 0.1) { if (mute || !ac) return; notes.forEach((f, i) => { if (!f) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + i * len; o.type = type; o.frequency.value = f; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0008, t + len * 1.9); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len * 2) }) }
  const sfx = { tick: () => beep([660], 0.03, 'triangle', 0.05), plop: () => beep([300, 190], 0.04), good: () => beep([392, 494, 587, 784], 0.1), bad: () => beep([233, 196], 0.14, 'sawtooth', 0.04), seal: () => beep([392, 392, 494, 587, 494, 587, 784], 0.13), radio: () => beep([880, 0, 880], 0.05, 'square', 0.025) }
  const wake = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume() } catch { /* silent then */ } }
  // A slow shanty in six-eight. The chords go round, and the tune picks its next note from them.
  const ROUND = [[196, 247, 294], [165, 196, 247], [131, 165, 196], [147, 185, 220]]
  let bar = 0, last = 1
  function verse() {
    if (!playing || mute || !ac || document.hidden) return
    const c = ROUND[bar++ % 4], t0 = ac.currentTime + 0.05, play = (f, at, len, vol, type) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = f; v.gain.setValueAtTime(0, t0 + at); v.gain.linearRampToValueAtTime(vol, t0 + at + 0.03); v.gain.exponentialRampToValueAtTime(0.0006, t0 + at + len); o.connect(v).connect(ac.destination); o.start(t0 + at); o.stop(t0 + at + len + 0.05) }
    play(c[0] / 2, 0, 1, 0.05, 'triangle'); play(c[2] / 2, 1.02, 0.9, 0.035, 'triangle')
    for (const b of [0.34, 0.68, 1.36, 1.7]) { play(c[1], b, 0.25, 0.012, 'triangle'); play(c[2], b, 0.25, 0.012, 'triangle') }
    for (const b of [0, 0.68, 1.02, 1.7]) if (Math.random() < 0.8) { last = clamp(last + P.pick([-1, 0, 1, 1]), 0, 2); play(c[last] * 2, b, 0.5, 0.022, 'sine') }
  }
  const music = (on) => { playing = on; clearInterval(tune); if (on) tune = setInterval(verse, 2040) }
  const silence = (on) => { mute = on }

  // ---------- Pictures ----------
  const COL = { p: '#0a83a0', q: '#cf4527', f: '#dfa01c', navy: '#12304a', cream: '#f5ead3', paper: '#fdf6e6', grey: '#8c9796', good: '#3b7d4f' }
  const fish = (x, y, len, col, { flip, edge = COL.navy, w = 1.5, o = 1 } = {}) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(flip ? -1 : 1) * (len / 20)} ${len / 20})" opacity="${o}"><path d="M-10 0Q-3-7 5-1.5L10-6V6L5 1.5Q-3 7-10 0Z" fill="${col}" stroke="${edge}" stroke-width="${(w * 20) / len}" stroke-linejoin="round"/><circle cx="-5.6" cy="-1" r="1" fill="${edge}"/></g>`
  const text = (x, y, s, cls = 'mid', more = '') => `<text x="${x}" y="${y}" class="${cls}" ${more}>${s}</text>`
  const rect = (x, y, w, h, fill, more = '') => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" fill="${fill}" ${more}/>`
  const line = (x1, y1, x2, y2, col = COL.navy, w = 2, more = '') => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" fill="none" ${more}/>`
  const key = (x, y, items) => { let at = x; return items.map(([c, s]) => { const t = `<rect x="${at}" y="${y - 9}" width="10" height="10" rx="2" fill="${c}" stroke="${COL.navy}"/>${text(at + 14, y, s, 'small')}`; at += 26 + s.length * 6; return t }).join('') }
  // A chart with a number line along the bottom. Draw on it with curves and shaded areas.
  function axes({ x, top, W = 360, H = 200, L = 14, R = 14, T = 24, B = 24, ticks, fmt = num }) {
    const X = (v) => L + ((v - x[0]) / (x[1] - x[0])) * (W - L - R), Y = (v) => H - B - (clamp(v, 0, top * 1.2) / top) * (H - T - B), base = H - B
    const pts = (f, a, b) => Array.from({ length: 161 }, (_, i) => { const v = a + ((b - a) * i) / 160; return `${X(v).toFixed(1)} ${Y(f(v)).toFixed(1)}` }).join('L')
    return {
      X, Y, base, W, H, back: (px) => x[0] + ((px - L) / (W - L - R)) * (x[1] - x[0]),
      axis: line(L, base, W - R, base) + ticks.map((t) => line(X(t), base, X(t), base + 4, COL.navy, 1.5) + text(X(t), base + 16, fmt(t))).join(''),
      curve: (f, col, { a = x[0], b = x[1], w = 3, dash } = {}) => `<path d="M${pts(f, a, b)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`,
      fill: (f, col, { a = x[0], b = x[1], o = 0.35 } = {}) => `<path d="M${X(a)} ${base}L${pts(f, a, b)}L${X(b)} ${base}Z" fill="${col}" opacity="${o}"/>`,
    }
  }
  // Columns standing side by side. `cols` is a list of lists, one list for each colour.
  function columns({ cols, top, names, W = 360, H = 200, T = 30, B = 26, L = 10, show, thick = 24 }) {
    const n = cols[0].v.length, each = (W - 2 * L) / n, m = cols.length, w = Math.min(thick, (each - 10) / m), base = H - B, Y = (v) => base - (v / top) * (base - T)
    return { base, each, L, Y, mid: (i) => L + each * (i + 0.5), html: line(L, base, W - L, base) + cols.map((c, k) => c.v.map((v, i) => { const x = L + each * (i + 0.5) - (m * (w + 2) - 2) / 2 + k * (w + 2); return rect(x, Y(v), w, base - Y(v), c.col, `rx="2" stroke="${COL.navy}" stroke-width="1.5"`) + (show?.includes(k) ? text(x + w / 2, Y(v) - 4, c.fmt ? c.fmt(v) : num(v)) : '') }).join('')).join('') + (names ?? []).map((s, i) => text(L + each * (i + 0.5), base + 16, s)).join('') }
  }
  const small = (svg, W, H) => `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${svg}</svg>`

  // ---------- One puzzle ----------
  const mood = (m) => { $('cat').dataset.mood = m }
  const words = (html) => { $('words').innerHTML = html; if (html) $('talk').scrollIntoView({ block: 'nearest' }) }
  function stage(def, { onWrong, onDone, last }) {
    const d = def.make(), vals = {}, inputs = {}, hints = typeof def.hints === 'function' ? def.hints(d) : def.hints
    let asked = 0, over = false, redraw = () => {}
    $('scene').replaceChildren(); $('controls').replaceChildren(); $('do').hidden = true; mood('calm'); words('')
    const changed = () => { redraw(); if (!over && $('cat').dataset.mood === 'alarmed') mood('calm') }
    const put = (k, v, quiet) => { vals[k] = v; inputs[k]?.(v); if (!quiet) changed() }
    const spot = (o) => o.into ?? $('controls')
    const h = {
      d, vals, put, on: () => !over,
      tell(html) { $('tell').innerHTML = (def.primer ? '<span class="tag">From the primer</span>' : '') + html },
      draw(f) { redraw = f; f() },
      svg(W = 360, H = 200, label = '') { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); $('scene').append(s); return { el: s, W, H, set: (html) => { s.innerHTML = html }, at: (e) => { const m = s.getScreenCTM(); return [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d] } } },
      // Calls f(x, y, 'down' | 'move' | 'up') while somebody drags on the picture
      drag(svg, f) { const s = svg.el; s.classList.add('drag'); let on = false; s.addEventListener('pointerdown', (e) => { if (over) return; on = true; try { s.setPointerCapture(e.pointerId) } catch { /* a made-up pointer */ } f(...svg.at(e), 'down') }); s.addEventListener('pointermove', (e) => on && f(...svg.at(e), 'move')); for (const t of ['pointerup', 'pointercancel']) s.addEventListener(t, (e) => { if (on) f(...svg.at(e), 'up'); on = false }) },
      row() { const r = el('div', { class: 'row' }); $('controls').append(r); return r },
      num(k, { label, min = 0, max = 99, step = 1, val = min, show = num, ...o }) {
        const b = el('div', { class: 'num', role: 'group', 'aria-label': label }, `<span>${label}</span>`), out = el('output'), go = (s) => { if (over) return; put(k, fix(clamp(vals[k] + s * step, min, max), step)); sfx.tick() }
        for (const [s, t, a] of [[-1, '−', 'less'], [0], [1, '+', 'more']]) { if (!s) { b.append(out); continue } const x = el('button', { type: 'button', 'aria-label': `${label}: ${a}`, 'data-k': k, 'data-s': s }, t); let first, rep; const stop = () => { clearTimeout(first); clearInterval(rep) }; x.onclick = () => go(s); x.onpointerdown = () => { stop(); first = setTimeout(() => (rep = setInterval(() => go(s), 70)), 420) }; x.onpointerup = x.onpointerleave = x.onpointercancel = stop; b.append(x) }
        inputs[k] = (v) => { out.innerHTML = show(v) }; spot(o).append(b); put(k, val, true); return h
      },
      slide(k, { label, min, max, step, val, show = num, ...o }) {
        const b = el('label', { class: 'slide' }, `<span>${label}</span>`), out = el('output'), i = el('input', { type: 'range', min, max, step, 'data-k': k }); i.oninput = () => { if (over) { i.value = vals[k]; return } put(k, +i.value) }
        b.append(out, i); inputs[k] = (v) => { i.value = v; out.innerHTML = show(v) }; spot(o).append(b); put(k, val, true); return h
      },
      // Bars you drag up and down. They also answer to the arrow keys, through inputs nobody sees.
      bars(svg, { n, max = 100, step = 1, from, to, each, L, val = [], label = (i) => 'Bar ' + (i + 1) }) {
        const box = el('div', { class: 'bars' })
        for (let j = 0; j < n; j++) { const k = 'b' + j, i = el('input', { type: 'range', min: 0, max, step, 'data-k': k, 'aria-label': label(j) }); i.oninput = () => { if (over) { i.value = vals[k]; return } put(k, +i.value) }; inputs[k] = (v) => { i.value = v }; box.append(i); put(k, val[j] ?? 0, true) }
        $('scene').append(box); let j = 0
        h.drag(svg, (x, y, what) => { if (what === 'up') return; if (what === 'down') j = clamp(Math.floor((x - L) / each), 0, n - 1); const v = fix(clamp(((from - y) / (from - to)) * max, 0, max), step); if (v !== vals['b' + j]) put('b' + j, v) })
      },
      // One choice out of several
      pick(k, { label = '', opts, w, ...o }) {
        const b = el('fieldset', { class: 'opts', role: 'radiogroup' }, label && `<legend>${label}</legend>`); if (w) b.style.setProperty('--w', w + 'px')
        for (const x of opts) { const [v, t] = Array.isArray(x) ? x : [x, x]; const c = el('button', { type: 'button', role: 'radio', 'aria-checked': 'false', 'data-k': k, 'data-v': v }, t); c.onclick = () => { if (!over) { put(k, v); sfx.tick() } }; b.append(c) }
        inputs[k] = (v) => b.querySelectorAll('button').forEach((c) => c.setAttribute('aria-checked', String(c.dataset.v === String(v)))); spot(o).append(b); put(k, null, true); return b
      },
      // Cards that each get one of the same few answers. Keys are name0, name1 and so on.
      cards(name, { list, opts, w }) {
        const all = el('div', { class: 'cards' }); if (w) all.style.setProperty('--w', w + 'px'); $('controls').append(all)
        const cards = list.map((html, i) => { const k = name + i, c = el('div', { class: 'card' }, `<div>${html}</div>`), s = el('div', { class: 'seg', role: 'radiogroup' }); for (const [v, t] of opts) { const x = el('button', { type: 'button', role: 'radio', 'aria-checked': 'false', 'data-k': k, 'data-v': String(v) }, t); x.onclick = () => { if (over) return; put(k, v); c.classList.remove('bad'); sfx.tick() }; s.append(x) } inputs[k] = (v) => s.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x.dataset.v === String(v)))); c.append(s); all.append(c); vals[k] = null; return c })
        // Finds the first card that is wrong or blank. Marks it, and says what is wrong with it.
        h.sorted = (ans, why) => { for (let i = 0; i < list.length; i++) { if (vals[name + i] === ans[name + i]) continue; cards[i].classList.add('bad'); cards[i].scrollIntoView?.({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); if (vals[name + i] === null) { h.note('That one’s still blank.'); return false } h.no(why(i)); return false } cards.forEach((c) => c.classList.add('good')); return true }
        return cards
      },
      log(rows) { let b = $('controls').querySelector('.log'); if (!b) { b = el('div', { class: 'log' }); $('controls').append(b) } b.innerHTML = rows.map(([a, v, hot]) => `<span>${a}</span><b class="${hot ? 'hot' : ''}">${v}</b>`).join('') },
      button(label, f, id) { const b = el('button', { type: 'button', 'data-do': id }, label); b.onclick = () => over || f(b); h.row().append(b); return b },
      go(label, f) { const b = $('do'); b.textContent = label; b.hidden = false; b.disabled = false; b.onclick = async () => { if (over || b.disabled) return; b.disabled = true; try { await f() } finally { if (!over) b.disabled = false } } },
      note(html) { words(html) },
      no(html) { onWrong(); mood('alarmed'); sfx.bad(); words(html) },
      async yes(html) { if (over) return; over = true; mood('pleased'); sfx.good(); words(html); const b = $('do'); b.hidden = false; b.disabled = false; b.textContent = last ? 'Done here' : 'Next'; b.onclick = () => { b.onclick = null; onDone() } },
      missing: (...ks) => { if (ks.some((k) => vals[k] === null)) { words('You haven’t picked one yet.'); return true } return false },
    }
    $('ask').onclick = () => { if (over || !hints.length) return; sfx.radio(); mood('calm'); words('<b>Gran:</b> ' + hints[Math.min(asked, hints.length - 1)]); asked++ }
    def.play(h, d)
    return { d, h, def, get over() { return over }, hints }
  }

  return { $, el, wait, calm, clamp, num, big, pct, tiny, frac, sfx, wake, music, silence, COL, fish, text, rect, line, key, axes, columns, small, stage, mood, words }
})()
