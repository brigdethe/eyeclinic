// No scene is downloaded or created until the first desktop hover/focus.
export function mountStatCard(root) {
  const desktop = matchMedia('(min-width: 1200px)')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController()
  const options = { signal: events.signal }
  let scene
  let loading = false
  let disposed = false
  let hovered = false
  let focused = false
  let visible = true
  let stopTimer
  const pointer = { x: 0.5, y: 0.5 }

  const active = () => visible && desktop.matches && (hovered || focused) && !document.hidden
  const update = async () => {
    if (disposed) return
    const showing = active()
    root.toggleAttribute('data-active', showing)
    clearTimeout(stopTimer)
    if (!showing) {
      // Keep drawing through the fade out, then stop spending GPU time.
      stopTimer = setTimeout(() => scene?.stop(), 450)
      return
    }
    if (!scene && !loading) {
      loading = true
      try {
        const { createLiquidScene } = await import('./liquidScene.js')
        if (disposed || !active()) return
        scene = createLiquidScene(root.querySelector('.stat-card__surface'), pointer)
      } catch {
        // A solid token-colour surface remains readable without WebGL.
      } finally {
        loading = false
      }
    }
    if (disposed || !active()) return
    scene?.start(reduced.matches)
  }

  root.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return
    hovered = true
    update()
  }, options)
  root.addEventListener('pointerleave', () => { hovered = false; update() }, options)
  root.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return
    const bounds = root.getBoundingClientRect()
    pointer.x = (event.clientX - bounds.left) / bounds.width
    pointer.y = 1 - (event.clientY - bounds.top) / bounds.height
  }, options)
  root.addEventListener('focus', () => { focused = true; update() }, options)
  root.addEventListener('blur', () => { focused = false; update() }, options)
  desktop.addEventListener('change', update, options)
  reduced.addEventListener('change', update, options)
  document.addEventListener('visibilitychange', update, options)

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  })
  observer.observe(root)

  return () => {
    disposed = true
    events.abort()
    observer.disconnect()
    clearTimeout(stopTimer)
    scene?.dispose()
    root.removeAttribute('data-active')
  }
}
