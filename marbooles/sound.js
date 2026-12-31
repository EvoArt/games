// Every sound is made here. The marble plays the tune: each part it touches is the next note.
(function () {
  let ctx, out, on = localStorage.getItem('marbooles-sound') !== 'off'
  const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27]
  function start() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return }
    const A = window.AudioContext || window.webkitAudioContext
    if (!A) return
    ctx = new A(); out = ctx.createDynamicsCompressor()
    const v = ctx.createGain(); v.gain.value = 0.5; out.connect(v); v.connect(ctx.destination)
    // A little echo, as if in a wooden cabinet.
    const d = ctx.createDelay(); d.delayTime.value = 0.16; const f = ctx.createGain(); f.gain.value = 0.22
    out.connect(d); d.connect(f); f.connect(v); f.connect(d)
  }
  function tone(freq, { at = 0, long = 0.5, loud = 0.3, type = 'sine', to } = {}) {
    if (!on || !ctx) return
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + long)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + long)
    o.connect(g); g.connect(out); o.start(t); o.stop(t + long + 0.02)
  }
  function knock({ at = 0, loud = 0.3, freq = 900, long = 0.05 } = {}) {
    if (!on || !ctx) return
    const n = Math.floor(ctx.sampleRate * long), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; g.gain.value = loud; s.buffer = b; s.connect(f); f.connect(g); g.connect(out); s.start(ctx.currentTime + at)
  }
  const hz = (n) => 262 * 2 ** (n / 12)
  const bar = (n, o = {}) => { tone(hz(n), { long: 0.7, loud: 0.26, ...o }); tone(hz(n) * 4, { long: 0.12, loud: 0.09, ...o }) }
  const S = {
    note: (k) => { bar(SCALE[k % SCALE.length]); knock({ loud: 0.12, freq: 2200 }) },
    fall: () => knock({ loud: 0.05, freq: 2600, long: 0.03 }),
    lever: (up) => { knock({ loud: 0.7, freq: 700, long: 0.07 }); knock({ at: 0.06, loud: 0.5, freq: 1300 }); bar(up ? 12 : 7, { at: 0.03, type: 'triangle' }) },
    master: () => { [0, 7, 12, 19].forEach((n, i) => bar(n, { at: i * 0.045, type: 'triangle' })); knock({ loud: 0.8, freq: 500, long: 0.09 }) },
    dud: () => { knock({ loud: 0.6, freq: 300, long: 0.08 }); tone(150, { long: 0.18, loud: 0.2, type: 'triangle', to: 110 }) },
    turn: () => { tone(180, { at: 0.04, long: 0.3, loud: 0.16, type: 'triangle', to: 420 }); knock({ at: 0.3, loud: 0.5, freq: 600, long: 0.06 }) },
    tunnel: () => { tone(240, { long: 0.3, loud: 0.2, to: 900 }); tone(900, { at: 0.18, long: 0.3, loud: 0.12, to: 300 }) },
    cup: () => [12, 16, 19, 24].forEach((n, i) => bar(n, { at: i * 0.08 })),
    win: () => [0, 7, 12, 16, 19, 24, 28].forEach((n, i) => bar(n, { at: 0.12 + i * 0.09, loud: 0.22 })),
    fail: () => { tone(320, { long: 0.4, loud: 0.2, type: 'triangle', to: 130 }); knock({ loud: 0.5, freq: 400, long: 0.09 }) },
    place: () => { knock({ loud: 0.6, freq: 1100, long: 0.05 }); bar(7, { loud: 0.1, long: 0.2 }) },
    lift: () => knock({ loud: 0.35, freq: 1700, long: 0.03 }),
  }
  window.Sound = new Proxy({ start, get on() { return on }, toggle() { on = !on; localStorage.setItem('marbooles-sound', on ? 'on' : 'off'); return on } }, { get: (t, k) => (k in t ? t[k] : S[k]) })
})()
