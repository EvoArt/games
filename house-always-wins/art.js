// Every picture in the game, drawn as SVG. Characters stand with their feet at (0,0).
const Art = (() => {
  const INK = '#1d0f1f', RED = '#c8152f', GOLD = '#ffc629', BONE = '#fff6e3', TEAL = '#1f8a8c', MINT = '#8fd6cc', PINK = '#ff9fae', NIGHT = '#241036', SKIN = '#e9a57c', HAIR = '#e8622a', COAT = '#2f5fc4', PLUM = '#7a2f5d', WOOD = '#a8552b'
  let uid = 0

  // Shapes with the ink outline.
  const p = (d, f = 'none', w = 4) => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${w}"/>`
  const c = (x, y, r, f, w = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${INK}" stroke-width="${w}"/>`
  const e = (x, y, rx, ry, f, w = 4) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${INK}" stroke-width="${w}"/>`
  const r = (x, y, w, h, f, s = 4, rx = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" stroke="${INK}" stroke-width="${s}"/>`
  const line = (d, col = INK, w = 4) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/>`
  const spot = (x, y, r, f = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`
  const shade = (d, o = 0.22) => `<path d="${d}" fill="${INK}" opacity="${o}"/>`
  const limb = (d, col, w = 13) => line(d, INK, w + 8) + line(d, col, w)
  const at = (x, y, s, body, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${body}</g>`
  const shadow = (w) => `<ellipse cx="0" cy="2" rx="${w}" ry="${w / 6}" fill="${INK}" opacity=".35"/>`
  const text = (x, y, s, t, f = INK) => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="middle" font-family="'Alfa Slab One',serif">${t}</text>`
  const burst = (x, y, a, b, n, col) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 6.2832, pt = (rad, ang) => `${(x + rad * Math.cos(ang)).toFixed(1)},${(y + rad * Math.sin(ang)).toFixed(1)}`
    return `<path d="M${pt(a, t)}L${pt(b, t - 0.07)}L${pt(b, t + 0.07)}Z" fill="${col}"/>`
  }).join('')

  function scene(label, sky, body) {
    const id = 'g' + uid++
    return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${label}" stroke-linejoin="round" stroke-linecap="round"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient><pattern id="${id}d" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><circle cx="2" cy="2" r="1.1" fill="${INK}" opacity=".2"/></pattern></defs><rect width="400" height="300" fill="url(#${id})"/>${body.replaceAll('DOTS', `url(#${id}d)`)}</svg>`
  }
  const floor = (y, f) => `<rect x="-4" y="${y}" width="408" height="${304 - y}" fill="${f}" stroke="${INK}" stroke-width="4"/>` + [60, 140, 260, 340].map((x) => line(`M${200 + (x - 200) * 0.8},${y}L${200 + (x - 200) * 1.7},304`, INK, 2)).join('')
  const paper = (y, col) => Array.from({ length: 11 }, (_, i) => `<rect x="${i * 40 - 6}" y="0" width="14" height="${y}" fill="${col}" opacity=".6"/>`).join('') + `<rect width="400" height="${y}" fill="DOTS"/>`

  // Dot, about ten, in a blue duffel coat that was bought to last.
  function dot(x, y, s, mood = 'set', arm = 'down') {
    const mouth = {
      set: line('M-8,-99Q0,-101 8,-99', INK, 3.5),
      grin: p('M-12,-104Q0,-101 12,-104Q8,-90 0,-90Q-8,-90 -12,-104Z', '#fff', 3),
      oh: e(0, -97, 5, 6.5, INK, 2),
    }[mood]
    const brow = mood === 'set' ? line('M-19,-125L-6,-121M19,-125L6,-121', INK, 3.5) : line('M-18,-126Q-12,-130 -6,-127M18,-126Q12,-130 6,-127', INK, 3)
    const eyes = mood === 'grin' ? line('M-17,-114Q-12,-120 -7,-114M17,-114Q12,-120 7,-114') : spot(-11, -114, 4.4) + spot(12, -114, 4.4) + spot(-9.5, -115.6, 1.5, '#fff') + spot(13.5, -115.6, 1.5, '#fff')
    const [reach, hx, hy] = { down: ['M22,-74Q34,-56 31,-37', 31, -30], up: ['M20,-72Q38,-82 44,-104', 46, -111], out: ['M20,-70Q38,-66 52,-72', 60, -74] }[arm]
    return at(x, y, s, shadow(36)
      + r(-17, -26, 12, 20, PLUM, 3.5) + r(6, -26, 12, 20, PLUM, 3.5) + p('M-24,0Q-24,-11 -12,-11L-3,-11L-3,0Z', '#fff', 3.5) + p('M4,0L4,-11L13,-11Q24,-11 24,0Z', '#fff', 3.5)
      + limb('M-22,-74Q-34,-56 -31,-37', COAT) + c(-31, -30, 7, SKIN, 3.5)
      + p('M-33,-19Q-30,-62 -19,-84L19,-84Q30,-62 33,-19Q0,-12 -33,-19Z', COAT) + shade('M8,-83L19,-84Q30,-62 32,-20Q22,-17 14,-16.5Z') + line('M0,-82L0,-17', INK, 3) + [-66, -48, -30].map((v) => line(`M-9,${v}L9,${v}`, GOLD, 4.5)).join('')
      + limb(reach, COAT) + c(hx, hy, 8, SKIN, 3.5)
      + p('M-34,-104Q-42,-154 0,-154Q42,-154 34,-104Q38,-90 26,-86L-26,-86Q-38,-90 -34,-104Z', HAIR) + p('M-26,-112Q-26,-88 0,-85Q26,-88 26,-112L26,-122L-26,-122Z', SKIN)
      + `<g opacity=".5">${spot(-17, -104, 4.5, '#d9623f')}${spot(18, -104, 4.5, '#d9623f')}</g>`
      + p('M-29,-116Q-30,-146 0,-147Q30,-146 29,-116Q22,-128 12,-131Q8,-126 -2,-131Q-10,-124 -14,-130Q-24,-126 -29,-116Z', HAIR, 3.5) + line('M-18,-141Q-6,-147 6,-145', '#ffb27a', 3) + eyes + brow + mouth)
  }

  // Gran's spare eye, in its egg cup.
  const eye = (x, y, s, look = 0) => at(x, y, s, p('M-15,-14L15,-14Q15,2 4,6L4,14L13,20L-13,20L-4,14L-4,6Q-15,2 -15,-14Z', '#fff', 3.5) + line('M-13,-7L13,-7', RED, 3)
    + c(0, -28, 20, '#fff') + line('M-17,-22Q-12,-22 -10,-19M17,-34Q12,-33 10,-36', '#e0687a', 1.5) + c(look * 7, -28, 10.5, TEAL, 3) + spot(look * 8.5, -28, 5) + spot(look * 8 - 4, -33, 3, '#fff'))

  const hat = (x, y, s, band = RED) => at(x, y, s, p('M-18,0Q-20,-26 0,-26Q20,-26 18,0Z', '#33203a') + `<rect x="-17" y="-8" width="34" height="7" fill="${band}"/>` + p('M-29,2Q0,8 29,2Q30,-4 20,-3Q0,1 -20,-3Q-30,-4 -29,2Z', '#33203a') + line('M-9,-20Q-3,-23 3,-22', '#8b6c96', 3))
  const glove = (x, y, s, flip) => at(x, y, s, p('M-10,12L-11,-2Q-20,-6 -17,-12Q-12,-14 -8,-8Q-10,-22 -4,-23Q0,-22 0,-13Q3,-24 8,-22Q12,-20 8,-10Q15,-15 16,-9Q14,2 9,12Z', '#fff', 3.5) + line('M-9,7L8,7', INK, 2.5), flip)

  // The Coat. Nobody is in it.
  function coat(x, y, s, swing = 'mid') {
    const [arm, gx, gy] = { mid: ['M44,-120Q78,-96 70,-70', 70, -62], high: ['M-40,-126Q-84,-140 -112,-134', -124, -132], low: ['M-40,-112Q-70,-60 -110,-40', -122, -36] }[swing]
    const purple = '#6a4a86', other = swing === 'mid' ? 'M-44,-120Q-78,-96 -62,-66' : 'M44,-120Q78,-96 62,-66'
    return at(x, y, s, shadow(56) + limb(other, purple, 26) + glove(swing === 'mid' ? -58 : 58, -52, 1.1, swing === 'mid')
      + p('M-46,-138Q0,-152 46,-138L60,-4Q44,2 30,-6Q14,4 0,-5Q-16,4 -30,-6Q-46,2 -60,-4Z', purple) + shade('M20,-144L46,-138L60,-4Q44,2 30,-6Q28,-80 20,-144Z')
      + p('M-22,-146Q0,-154 22,-146L0,-92Z', INK) + p('M-22,-147L-42,-134L-20,-116L-28,-108L-1,-78L0,-92Z', '#87639f', 3.5) + p('M22,-147L42,-134L20,-116L28,-108L1,-78L0,-92Z', '#87639f', 3.5) + line('M0,-78L0,-6', INK, 3)
      + [-64, -40].map((v) => c(-12, v, 5, GOLD, 3) + c(12, v, 5, GOLD, 3)).join('') + limb(arm, purple, 26) + glove(gx, gy, 1.3, swing !== 'mid')
      + `<ellipse cx="-9" cy="-162" rx="5" ry="6.5" fill="${GOLD}" stroke="${INK}" stroke-width="3"/><ellipse cx="9" cy="-162" rx="5" ry="6.5" fill="${GOLD}" stroke="${INK}" stroke-width="3"/>` + hat(0, -176, 1.25))
  }

  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] }
  const die = (x, y, s, n, f = '#fff', turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">` + r(-18, -18, 36, 36, f, 4, 7) + shade('M10,-18Q18,-18 18,-10L18,10Q18,18 10,18L-10,18Q12,12 10,-18Z', 0.14) + (n ? PIPS[n].map(([a, b]) => spot(a * 9.5, b * 9.5, 3.8)).join('') : text(0, 9, 25, '?')) + '</g>'

  function trunk(x, y, s, state = 'shut', tint = WOOD) {
    const mimic = state === 'mimic', open = state === 'open', lift = mimic || open ? -28 : 0
    const teeth = Array.from({ length: 7 }, (_, i) => p(`M${-46 + i * 13},-72L${-33 + i * 13},-72L${-39.5 + i * 13},-60Z`, '#fff', 2.5) + p(`M${-46 + i * 13},-46L${-33 + i * 13},-46L${-39.5 + i * 13},-58Z`, '#fff', 2.5)).join('')
    return at(x, y, s, shadow(56) + (lift ? p('M-46,-44L46,-44L46,-78L-46,-78Z', INK) : '')
      + (open ? burst(0, -52, 10, 76, 14, GOLD) + [-28, -10, 8, 26].map((v, i) => e(v, -50 - (i % 2) * 7, 12, 6, GOLD, 3)).join('') : '')
      + (mimic ? p('M-24,-44Q-20,-62 0,-60Q20,-62 24,-44Z', '#e84a6b', 3) : '')
      + r(-50, -48, 100, 48, tint, 4, 4) + shade('M20,-46L48,-46L48,-2L-46,-2Q20,-6 20,-46Z') + r(-36, -48, 10, 48, GOLD, 3) + r(26, -48, 10, 48, GOLD, 3)
      + r(-9, -46, 18, 18, GOLD, 3.5) + spot(0, -38, 3) + `<path d="M-1.6,-38L1.6,-38L2.5,-31L-2.5,-31Z" fill="${INK}"/>`
      + `<g transform="translate(0 ${lift})">` + p('M-52,-46L-52,-62Q-50,-80 -34,-80L34,-80Q50,-80 52,-62L52,-46Z', tint) + shade('M26,-80L34,-80Q50,-80 52,-62L52,-48L30,-48Z') + line('M-40,-72L10,-72', '#fff', 3)
      + (mimic ? c(-18, -64, 10, '#fff', 3) + c(18, -64, 10, '#fff', 3) + spot(-19, -62, 4.5) + spot(17, -62, 4.5) + line('M-32,-80L-8,-72M32,-80L8,-72', INK, 5) : '') + '</g>' + (mimic ? teeth : ''))
  }

  // A goose. The bailiffs are three of these.
  function goose(x, y, s, pose = 'mid', flip = false, bowler = true) {
    const [neck, hx, hy, tilt] = { mid: ['M22,-62Q52,-84 42,-122', 44, -128, 0], high: ['M24,-64Q56,-92 74,-136', 80, -142, -18], low: ['M26,-56Q62,-66 84,-40', 92, -36, 26] }[pose]
    return at(x, y, s, shadow(48) + limb('M-8,-28L-10,-4M12,-28L12,-4', '#ff8a1f', 3) + p('M-24,0L-10,-9L4,0Z', '#ff8a1f', 3.5) + p('M0,0L12,-9L28,0Z', '#ff8a1f', 3.5)
      + p('M-72,-74Q-46,-64 -30,-76Q0,-92 32,-72Q48,-50 26,-32Q-4,-16 -36,-30Q-60,-44 -72,-74Z', '#fff') + limb(neck, '#fff', 21) + shade('M-60,-52Q-20,-34 36,-50Q30,-30 0,-24Q-40,-24 -60,-52Z', 0.16)
      + p('M4,-80Q34,-84 40,-60Q38,-38 20,-29Q-4,-22 -14,-28Q8,-52 4,-80Z', '#33203a', 3.5) + c(22, -46, 3, GOLD, 2) + c(28, -60, 3, GOLD, 2) + p('M-44,-66Q-16,-78 0,-58Q-18,-38 -44,-48Q-38,-56 -44,-66Z', '#fff', 3.5)
      + `<g transform="translate(${hx} ${hy}) rotate(${tilt})">` + p('M12,-6L44,2L13,10Z', '#ff8a1f', 3.5) + line('M14,3L34,3', INK, 2.5) + e(2, 0, 17, 15, '#fff') + spot(8, -3, 3.6) + line('M-1,-12L13,-7') + (bowler ? hat(0, -11, 0.72, TEAL) : '') + '</g>', flip)
  }

  // The butler, whose head has never been in frame.
  const butler = (x, y, s) => at(x, y, s, shadow(50) + r(-26, -92, 22, 90, '#33203a') + r(4, -92, 22, 90, '#33203a') + p('M-34,0Q-34,-12 -18,-12L-3,-12L-3,0Z', INK) + p('M3,0L3,-12L18,-12Q34,-12 34,0Z', INK)
    + p('M-40,-300L40,-300L46,-96Q24,-84 0,-90Q-24,-84 -46,-96Z', '#4b3354') + p('M-19,-300L19,-300L22,-112L0,-98L-22,-112Z', '#fff') + p('M-20,-205L20,-205L23,-112L0,-98L-23,-112Z', GOLD) + [-186, -162, -138].map((v) => spot(0, v, 4)).join('') + p('M-15,-236L0,-227L15,-236L15,-216L0,-224L-15,-216Z', INK)
    + limb('M40,-240Q76,-190 58,-150', '#4b3354', 22) + glove(56, -136, 1.15) + limb('M-40,-240Q-74,-190 -48,-160L-34,-158', '#4b3354', 22) + glove(-20, -156, 1.1))
  const draught = (x, y, s) => at(x, y, s, p('M-90,-20Q-96,-70 -40,-72Q-20,-104 20,-86Q70,-92 70,-50Q104,-36 84,-10Q60,10 40,-6Q10,14 -20,-2Q-60,16 -90,-20Z', '#d9f1f5') + line('M-60,-30Q-60,-54 -36,-52M34,-66Q56,-66 52,-44M-10,-80Q4,-84 12,-74', '#7bb9c9')
    + c(-32, -46, 8, '#fff', 3) + c(0, -46, 8, '#fff', 3) + spot(-35, -45, 4) + spot(-3, -45, 4) + e(-18, -20, 11, 13, INK, 2) + line('M-108,-60L-150,-68M-112,-36L-166,-38M-108,-12L-148,-6', '#fff', 5))

  function door(x, y, s, state = 'shut', n = '', tint = TEAL) {
    const inside = { goose: `<rect x="-30" y="-114" width="60" height="114" fill="${NIGHT}"/>` + goose(-6, -3, 0.58), out: `<rect x="-30" y="-114" width="60" height="114" fill="${GOLD}"/>` + burst(0, -56, 6, 58, 14, '#fff') + p('M-30,0L-12,-40L12,-40L30,0Z', RED, 3) }[state]
    const leaf = r(-30, -114, 60, 114, tint) + r(-22, -104, 44, 40, 'none', 3) + r(-22, -52, 44, 42, 'none', 3) + shade('M10,-112L28,-112L28,-2L10,-2Z', 0.16) + c(21, -58, 5, GOLD, 3) + (n ? text(0, -75, 27, n, '#fff') : '')
    return at(x, y, s, p('M-38,0L-38,-112Q-38,-126 -24,-126L24,-126Q38,-126 38,-112L38,0Z', PLUM) + (state === 'shut' ? leaf : '<svg x="-30" y="-114" width="60" height="114" viewBox="-30 -114 60 114">' + inside + '</svg>' + `<path d="M-38,0L-38,-112Q-38,-126 -24,-126L24,-126Q38,-126 38,-112L38,0L30,0L30,-114L-30,-114L-30,0Z" fill="${PLUM}" stroke="${INK}" stroke-width="4"/>`))
  }

  // The House itself.
  function house(x, y, s, mood = 'smug') {
    const broke = mood === 'broke', lit = broke ? '#7c6b88' : GOLD
    const lids = { smug: 'M-74,-171L-22,-171L-22,-152L-74,-152ZM74,-171L22,-171L22,-152L74,-152Z', cross: 'M-74,-171L-22,-146L-22,-171ZM74,-171L22,-146L22,-171Z', broke: 'M-74,-142L-22,-171L-74,-171ZM74,-142L22,-171L74,-171Z', keen: '' }[mood]
    const win = (cx) => r(cx - 26, -171, 52, 54, lit) + spot(cx + (broke ? 0 : 3), broke ? -131 : -139, 10) + spot(cx + 7, broke ? -135 : -143, 3, '#fff') + line(`M${cx},-171L${cx},-117M${cx - 26},-144L${cx + 26},-144`, INK, 2)
    const teeth = Array.from({ length: 6 }, (_, i) => { const t = (i + 0.5) / 6, y0 = -76 + 48 * t * (1 - t); return p(`M${-43 + i * 14.4},${y0}l14,0l-2,15l-10,0Z`, '#fff', 2.5) }).join('')
    const mouth = broke ? p('M-34,0L-34,-40Q0,-86 34,-40L34,0Z', INK) + p('M-14,0Q0,-18 14,0Z', '#e84a6b', 3) : p('M-50,-78Q0,-52 50,-78Q48,0 0,0Q-48,0 -50,-78Z', INK) + p('M-30,-8Q0,-36 30,-8Q16,0 0,0Q-16,0 -30,-8Z', '#e84a6b', 3) + teeth
    return at(x, y, s, p('M-98,0L-108,-186L108,-190L96,0Z', '#8c1f3d') + shade('M60,-188L108,-190L96,0L64,0Z', 0.25)
      + [[-94, -20], [-84, -52], [-98, -90], [66, -24], [74, -62], [80, -100]].map(([a, b]) => line(`M${a},${b}l16,0`, '#c8506a', 3)).join('') + win(-48) + win(48) + (lids ? p(lids, '#5d1230') : '') + mouth + c(0, -100, 8, '#f07a90', 3.5)
      + p('M34,-240L34,-292L62,-292L62,-240Z', '#8c1f3d') + p('M28,-290L68,-290L68,-301L28,-301Z', '#33203a') + p('M-128,-184L-84,-250L88,-254L130,-188Z', '#33203a') + shade('M60,-252L88,-254L130,-188L70,-186Z', 0.35) + line('M-94,-216L108,-219M-108,-200L118,-203', '#5c3b66', 3)
      + (broke ? '' : `<path d="M48,-306Q34,-322 50,-334Q66,-346 52,-360" fill="none" stroke="#fff" stroke-width="7" opacity=".55"/>`))
  }

  const specs = (x, y, s) => at(x, y, s, `<g fill="#fff" fill-opacity=".45" stroke="${INK}" stroke-width="4"><circle cx="-13" cy="0" r="11"/><circle cx="13" cy="0" r="11"/></g>` + line('M-2,-2Q0,-5 2,-2M-24,-2L-31,-5M24,-2L31,-5'))
  const pegs = 'M0,-150Q-34,-150 -36,-178M0,-150Q34,-150 36,-178M0,-150L0,-186'
  const stand = (x, y, s) => at(x, y, s, shadow(40) + r(-6, -170, 12, 168, WOOD) + p('M-32,2Q-24,-14 0,-16Q24,-14 32,2Z', WOOD) + limb(pegs, WOOD, 6) + c(0, -186, 9, WOOD) + specs(0, -154, 1.1)
    + p('M-36,-128Q0,-146 36,-128L44,-52Q26,-44 6,-52L0,-124L-6,-52Q-26,-44 -44,-52Z', PINK) + shade('M16,-134L36,-128L44,-52Q34,-47 24,-48Z') + [-108, -90, -72].map((v) => c(11, v, 3.5, GOLD, 2.5)).join('') + r(-32, -84, 17, 17, '#ff7f93', 3))
  const gran = (x, y, s) => at(x, y, s, shadow(42) + r(-18, -20, 13, 18, '#b98a6a', 3.5) + r(5, -20, 13, 18, '#b98a6a', 3.5) + p('M-24,0Q-24,-10 -12,-10L-3,-10L-3,0Z', RED, 3.5) + p('M3,0L3,-10L12,-10Q24,-10 24,0Z', RED, 3.5)
    + p('M-36,-18Q-34,-70 -24,-92L24,-92Q34,-70 36,-18Q0,-8 -36,-18Z', TEAL) + limb('M-26,-80Q-42,-60 -30,-44M26,-80Q42,-60 30,-44', PINK, 16) + c(-26, -40, 8, SKIN, 3.5) + c(26, -40, 8, SKIN, 3.5)
    + p('M-26,-92L-8,-92L-10,-34Q-24,-32 -30,-36Z', PINK, 3.5) + p('M26,-92L8,-92L10,-34Q24,-32 30,-36Z', PINK, 3.5) + c(0, -164, 15, '#f1ecf5') + p('M-32,-118Q-36,-156 0,-156Q36,-156 32,-118Q28,-90 0,-90Q-28,-90 -32,-118Z', '#f1ecf5') + p('M-25,-118Q-24,-142 0,-142Q24,-142 25,-118Q24,-92 0,-91Q-24,-92 -25,-118Z', SKIN, 3.5)
    + spot(-12, -120, 3.6) + line('M8,-121Q13,-117 18,-121', INK, 3.5) + specs(0, -120, 0.92) + p('M-10,-105Q0,-102 10,-105Q6,-95 0,-95Q-6,-95 -10,-105Z', '#fff', 3))

  const chips = (x, y, n, col = RED) => Array.from({ length: n }, (_, i) => e(x, y - i * 8, 19, 8, i % 2 ? '#fff' : col, 3)).join('')
  const lamp = (x, y, s, on = true) => at(x, y, s, (on ? `<circle cx="0" cy="-20" r="70" fill="${GOLD}" opacity=".25"/><circle cx="0" cy="-20" r="42" fill="${GOLD}" opacity=".35"/>` : line('M4,-60Q-4,-72 6,-80Q14,-88 6,-98', '#b9a9c4', 5))
    + line('M-14,-38Q0,-62 14,-38') + r(-13, -36, 26, 32, on ? '#fff3b0' : '#5c4a66', 4, 3) + p('M-17,-36L17,-36L9,-46L-9,-46Z', '#33203a') + r(-17, -5, 34, 8, '#33203a') + (on ? p('M0,-31Q9,-18 0,-9Q-9,-18 0,-31Z', '#ff8a1f', 2.5) : ''))
  function flight(x, dir, tint) {
    let d = `M${x},304`
    for (let i = 0; i < 9; i++) d += `L${x + dir * i * 15},${280 - i * 23}L${x + dir * (i + 1) * 15},${280 - i * 23}`
    return p(d + `L${x + dir * 210},96L${x + dir * 210},304Z`, tint) + Array.from({ length: 9 }, (_, i) => line(`M${x + dir * (i * 15 + 4)},${287 - i * 23}L${x + dir * 210},${287 - i * 23}`, 'rgba(29,15,31,.35)', 6)).join('')
  }

  const moon = spot(330, 58, 30, BONE) + spot(320, 50, 6, '#e6d9c4') + spot(339, 68, 8, '#e6d9c4')
  const stars = [[30, 40], [70, 22], [110, 60], [250, 24], [286, 84], [372, 110], [24, 104], [150, 26]].map(([a, b], i) => spot(a, b, 1.6 + (i % 3) * 0.7, BONE)).join('')
  const terrace = p('M-4,304L-4,190L18,168L44,190L44,178L70,156L96,178L96,304ZM404,304L404,182L382,160L356,182L356,194L330,172L304,194L304,304Z', '#3a1d52') + [[8, 206], [54, 196], [74, 226], [318, 212], [368, 202], [384, 232]].map(([a, b], i) => `<rect x="${a}" y="${b}" width="11" height="14" fill="${i % 2 ? GOLD : '#6b4a7f'}"/>`).join('')
  const road = p('M140,262L260,262L330,304L70,304Z', '#8a7a99')
  const glow = 'rgba(255,198,41,.16)', white = 'rgba(255,255,255,.28)'
  const dodge = (pose, mood) => (mood !== 'grin' ? 0 : pose === 'high' ? 34 : pose === 'low' ? -46 : 0)

  return {
    die, eye,
    doorIcon: (state, n, tint) => `<svg viewBox="-42 -130 84 134" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${door(0, 0, 1, state, n, [TEAL, COAT, PLUM, RED, '#d9772b', '#5b7f2f'][tint % 6])}</svg>`,
    title: () => scene('A grinning house with lit windows for eyes looms over a small girl in a blue coat', ['#6b1d5c', '#e8563f'], stars + moon + burst(200, 190, 60, 360, 26, glow) + terrace + house(200, 268, 0.72) + road + dot(112, 296, 0.62, 'set', 'up') + eye(145, 238, 0.66, 1) + chips(300, 290, 4) + chips(334, 296, 2, TEAL)),
    street: () => scene('A crooked new house at the end of the road, with a sign saying milk and cards', ['#8fd6cc', '#ffd98a'], terrace + house(186, 262, 0.68) + road + line('M288,256L288,298M344,256L344,298', INK, 6) + r(272, 204, 88, 54, BONE) + text(316, 227, 18, 'MILK') + text(316, 249, 18, 'CARDS', RED)),
    gran: () => scene('A hat stand wearing a pink cardigan and a pair of round spectacles', [TEAL, '#125a63'], paper(222, '#2aa5a0') + floor(222, PLUM) + r(40, 46, 82, 98, GOLD) + r(50, 56, 62, 78, '#ffd98a') + house(81, 130, 0.24) + r(288, 60, 70, 84, GOLD) + r(297, 69, 52, 66, MINT) + goose(316, 132, 0.4) + stand(200, 280, 1.22) + p('M256,288L258,262L265,256L265,247L276,247L276,256L283,262L285,288Z', '#fff') + r(258, 268, 27, 10, COAT, 2)),
    egg: () => scene('A glass eye in an egg cup, looking at Dot', ['#ffc629', '#ff9a3d'], burst(262, 150, 70, 460, 22, white) + p('M-4,240L404,240L404,304L-4,304Z', '#fff') + Array.from({ length: 11 }, (_, i) => `<rect x="${i * 40}" y="${i % 2 ? 242 : 273}" width="40" height="31" fill="${RED}"/>`).join('') + dot(110, 338, 1.7, 'oh') + eye(274, 232, 2.7, -1)),
    doorstep: () => scene('Dot stands on the step in front of the house’s open mouth', ['#6b1d5c', RED], burst(200, 150, 30, 420, 24, glow) + house(200, 308, 1.18, 'keen') + dot(200, 298, 0.6)),
    coat: (swing = 'mid', mood = 'set', dice) => scene('The Coat, an empty overcoat with a hat and gloves, faces Dot across the cloakroom', ['#ff9fae', '#f26d7f'], paper(216, '#ffc2ca') + line('M-4,50L404,50', INK, 10) + line('M-4,50L404,50', WOOD) + [18, 62, 368].map((v, i) => line(`M${v + 8},50L${v + 8},70`) + p(`M${v - 14},122L${v - 8},76Q${v + 8},64 ${v + 24},76L${v + 30},122Z`, [TEAL, GOLD, COAT][i])).join('') + floor(216, PLUM) + coat(284, 284, 1.02, swing) + dot(92, 286 + dodge(swing, mood), 0.88, mood) + die(178, 266, 1, dice?.[0], '#fff', -8) + die(222, 274, 1, dice?.[1], GOLD, 9)),
    coatOff: () => scene('The Coat, folded over the back of a chair', ['#ff9fae', '#f26d7f'], paper(216, '#ffc2ca') + floor(216, PLUM) + r(210, 120, 90, 84, GOLD) + line('M216,216L212,284M296,216L300,284', INK, 12) + r(204, 202, 102, 18, GOLD) + p('M196,112Q255,98 316,112L322,196Q300,206 282,196Q258,208 236,196Q214,206 192,196Z', '#6a4a86') + p('M236,108L255,146L274,108Z', INK) + hat(255, 96, 1.3) + dot(106, 288, 1.02, 'grin', 'up') + eye(158, 172, 0.95, 1)),
    luggage: () => scene('A room stacked with trunks, one of which has teeth', ['#ffd35c', '#f2a02c'], paper(212, '#ffe08a') + floor(212, '#b5653a') + trunk(64, 218, 0.95, 'shut', TEAL) + trunk(64, 142, 0.76, 'shut', RED) + trunk(336, 218, 0.95, 'shut', COAT) + trunk(334, 142, 0.74, 'shut', PLUM) + trunk(212, 256, 1.25, 'mimic') + dot(88, 296, 0.74, 'oh') + eye(326, 280, 0.95, -1)),
    trunk: (state = 'shut', mood = 'set', tint = 0) => scene(state === 'mimic' ? 'The trunk opens its eyes and shows its teeth' : state === 'open' ? 'The trunk is open and full of chips' : 'Dot faces a trunk in the luggage room', ['#ffd35c', '#f2a02c'], paper(212, '#ffe08a') + r(-10, 74, 120, 10, WOOD) + r(290, 60, 130, 10, WOOD) + r(8, 38, 44, 36, TEAL) + r(58, 48, 38, 26, RED) + r(304, 22, 50, 38, COAT) + r(360, 34, 44, 26, PLUM) + floor(212, '#b5653a') + trunk(260, 276, 1.5, state, [WOOD, TEAL, PLUM, COAT][tint % 4]) + dot(88, 286, 0.94, mood, state === 'shut' ? 'out' : 'down')),
    butler: () => scene('A butler so tall that his head is above the picture', ['#8fd6cc', '#4fb0ab'], paper(226, '#b8e8e0') + floor(226, RED) + door(54, 226, 1.05, 'shut', '1', COAT) + door(146, 226, 1.05, 'shut', '2', PLUM) + door(352, 226, 1.05, 'shut', '3', TEAL) + butler(256, 286, 1.02) + dot(108, 294, 0.76, 'oh')),
    draught: () => scene('A cold draught with a face has blown a door open', ['#4fb0ab', '#2c7f8a'], paper(226, '#79c9c1') + floor(226, RED) + door(54, 226, 1.05, 'shut', '1', COAT) + door(148, 226, 1.05, 'goose') + door(352, 226, 1.05, 'shut', '3', TEAL) + draught(276, 140, 0.95) + dot(76, 294, 0.76, 'oh')),
    stairs: (on = true, mood = 'set') => scene(on ? 'Two staircases go up into the dark, with Dot holding a lamp between them' : 'Two staircases in the dark. The lamp has gone out', on ? ['#3a1d52', '#a34a5d'] : ['#160a22', '#341a4a'], flight(140, -1, on ? TEAL : '#175a63') + flight(260, 1, on ? RED : '#7d1530') + dot(190, 294, 1, mood, 'out') + lamp(251, 236, 0.9, on)),
    goose: (pose = 'mid', mood = 'set') => scene('A goose in a bowler hat and waistcoat squares up to Dot', ['#b7a4f0', '#8a6fd1'], paper(220, '#cbbcf7') + floor(220, '#4a1d4d') + r(314, 30, 70, 88, GOLD) + r(323, 39, 52, 70, RED) + text(349, 80, 19, 'PAY') + goose(292, 284, 1.2, pose, true) + dot(92, 288 + dodge(pose, mood), 0.9, mood)),
    geese: () => scene('Three identical geese in bowler hats', ['#b7a4f0', '#8a6fd1'], paper(220, '#cbbcf7') + floor(220, '#4a1d4d') + goose(76, 250, 0.92) + goose(306, 250, 0.92) + goose(196, 282, 1.15)),
    table: (mood = 'smug', coin = '') => scene('The House leans over a card table', ['#6b1d5c', RED], burst(200, 130, 40, 420, 24, glow) + house(200, 246, 0.8, mood) + p('M20,304Q30,216 200,212Q370,216 380,304Z', '#12695f') + line('M52,304Q64,234 200,230Q336,234 348,304', '#7fd0bd', 3) + chips(108, 282, 5, COAT) + chips(290, 284, 7) + chips(326, 292, 4, GOLD) + (coin ? c(200, 262, 20, coin === 'gran' ? GOLD : '#d8d2e2') + text(200, 270, 22, coin === 'gran' ? 'G' : 'H') : '')),
    win: () => scene('The House has lost everything and its windows are dark', ['#ffb35c', '#ff8a8a'], burst(200, 150, 40, 420, 26, white) + terrace + house(200, 268, 0.7, 'broke') + road + chips(74, 290, 8) + chips(110, 296, 10, GOLD) + chips(326, 296, 9, TEAL) + chips(290, 298, 5)),
    home: () => scene('Dot, Gran and the Coat walk home at sunrise, with a small sorry house behind them', ['#ffb35c', '#ff8a8a'], burst(320, 80, 30, 460, 26, white) + spot(320, 80, 28, '#fff3b0') + terrace + p('M-4,236L404,236L404,304L-4,304Z', '#8a7a99') + house(242, 238, 0.3, 'broke') + coat(318, 288, 0.8) + gran(204, 292, 1.12) + dot(100, 294, 1.02, 'grin', 'up') + eye(152, 178, 0.9, 1)),
    broke: () => scene('A footstool in a blue duffel coat', ['#3a1d52', PLUM], floor(210, '#4a1d4d') + line('M150,236L142,276M250,236L258,276', INK, 14) + r(130, 190, 140, 46, COAT, 5, 14) + [165, 200, 235].map((v) => line(`M${v},202L${v},224`, GOLD, 6)).join('') + eye(318, 254, 1.5, -1)),
  }
})()
if (typeof module !== 'undefined') module.exports = Art
