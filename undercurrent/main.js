// The title screen, the notebook and the ending.
{
  const { $ } = G
  const make = (tag, text) => Object.assign(document.createElement(tag), { textContent: text })
  function book() {
    const got = Object.keys(PAGES).filter((k) => G.S.done[k])
    $('book-pages').replaceChildren(...(got.length ? got.map((k) => {
      const { title, steps, sum, code, meet } = PAGES[k], a = document.createElement('article'), ol = document.createElement('ol')
      ol.append(...steps.map((s) => make('li', s)))
      a.append(make('h3', title), ol)
      if (G.S.sums?.[k] ?? sum) a.append(make('p', 'Yours: ' + (G.S.sums?.[k] ?? sum) + '.'))
      a.append(make('pre', code))
      if (meet) a.append(make('p', meet + '.'))
      return a
    }) : [make('p', 'Empty so far. You get a page for each puzzle.')]))
    $('book').showModal()
    $('book').scrollTop = 0
  }
  $('notes').onclick = book

  G.finale = () => {
    const s = G.S, m = Math.max(1, Math.round(s.time / 60)), n = (v, w) => `${v} ${w}${v === 1 ? '' : 's'}`
    $('end-text').textContent = `That’s the end of chapter 2. It took you ${n(m, 'minute')}, with ${n(s.wrong, 'wrong answer')} and ${n(s.falls, 'fall')}. Everything you worked out is in the notebook, with the line of Julia that does it. A new game has new numbers.`
    $('end').showModal()
  }

  const kept = G.restore()
  if (kept) { $('go').textContent = kept.done.whole ? 'Back to the village' : 'Carry on'; $('again').hidden = false }
  const begin = async (s) => {
    G.wake()
    $('title').hidden = true
    G.reset(s)
    const room = s?.room ?? 'village'
    // Carry on from the door that leads back towards the village.
    await G.enter(room, room === 'village' ? undefined : ['mix', 'sett'].includes(room) ? 'e' : ['best', 'tree'].includes(room) ? 'w' : 'n')
    if (!s) await G.say(null, 'The village of Naive. The well makes a noise when nobody’s near it.')
    if (!s) G.toast('Tap a place, a person or a door to go there.')
  }
  $('go').onclick = () => begin(kept)
  $('again').onclick = () => begin(null)
  G.start()
}
