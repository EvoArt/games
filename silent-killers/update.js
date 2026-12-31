// Keeps a copy of the game for offline play, and says when a newer one has
// arrived. Without this the saved copy opens first and nothing shows that it
// is old until the game is next opened.
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker
  addEventListener('load', () => sw.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    // A game left open, as phones do, looks again when it comes back into view.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}) })
  }))
  // Not fired on a first visit, only when a new copy replaces an old one.
  sw.addEventListener('controllerchange', () => {
    if (document.getElementById('update')) return
    const bar = document.createElement('div')
    bar.id = 'update'
    bar.style.cssText = 'position:fixed;z-index:9;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;width:max-content;max-width:calc(100vw - 16px);font:16px sans-serif;border:1px solid #8fe3c8;border-radius:4px;overflow:hidden;box-shadow:0 2px 12px #000a'
    const button = (text, style, act) => {
      const b = document.createElement('button')
      b.textContent = text
      b.style.cssText = 'border:0;padding:12px 14px;font:inherit;cursor:pointer;' + style
      b.onclick = act
      bar.append(b)
    }
    button('New version ready. Tap to update (restarts the mission)', 'background:#8fe3c8;color:#10202a;text-align:left', () => location.reload())
    button('Later', 'background:#16262e;color:#ece4cc', () => bar.remove())
    document.body.append(bar)
  })
}
