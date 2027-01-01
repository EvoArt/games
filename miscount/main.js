// The title screen, the notebook and the ending.
{
  const { $ } = G
  function book() {
    const got = Object.keys(PAGES).filter((k) => G.S.done[k] || (k === 'dice' && G.S.done.whole))
    $('book-pages').replaceChildren(...(got.length ? got.map((k) => {
      const { title, steps, practise } = PAGES[k], a = document.createElement('article')
      const make = (tag, text) => Object.assign(document.createElement(tag), { textContent: text })
      const ol = document.createElement('ol')
      ol.append(...steps.map((s) => make('li', s)))
      a.append(make('h3', title), ol, make('p', `Practise it in Show Working: ${practise}.`))
      return a
    }) : [Object.assign(document.createElement('p'), { textContent: 'Empty so far. You get a page for each puzzle.' })]))
    $('book').showModal()
    $('book').scrollTop = 0
  }
  $('notes').onclick = book

  G.finale = () => {
    const s = G.S, m = Math.max(1, Math.round(s.time / 60)), n = (v, w) => `${v} ${w}${v === 1 ? '' : 's'}`
    $('end-text').textContent = `That’s the end of chapter 1. It took you ${n(m, 'minute')}, with ${n(s.wrong, 'wrong answer')} and ${n(s.falls, 'fall')}. A new game has new numbers.`
    $('end').showModal()
  }

  const kept = G.restore()
  if (kept) { $('go').textContent = kept.done.whole ? 'Back to the village' : 'Carry on'; $('again').hidden = false }
  const begin = async (s) => {
    G.wake()
    $('title').hidden = true
    G.reset(s)
    const room = s?.room ?? 'village'
    await G.enter(room, room === 'village' ? undefined : room === 'garden' || room === 'games' ? 'e' : room === 'roll' ? 'w' : 's')
    if (!s) await G.say(null, 'The village of Naive. Everybody here seems to have somebody with them.')
    if (!s) G.toast('Tap a place, a person or a door to go there.')
  }
  $('go').onclick = () => begin(kept)
  $('again').onclick = () => begin(null)
  G.start()
}
