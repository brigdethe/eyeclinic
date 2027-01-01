// This controller starts only when the component mounts, and disposes all work.
export function mountInteractiveEye(root) {
  const svg = root.querySelector('svg')
  const contact = root.querySelector('a')
  const art = root.querySelector('[data-eye-art]')
  const gaze = root.querySelector('[data-eye-gaze]')
  const lid = root.querySelector('[data-eye-lid]')
  const clip = root.querySelector('[data-eye-clip]')
  const rays = root.querySelector('[data-eye-rays]')
  const dot = root.querySelector('[data-eye-dot]')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController()
  const options = { signal: events.signal }
  const nextBlinkDelay = () => 8000 + Math.random() * 5000
  const blinkCloseMs = 220, blinkOpenMs = 380
  let targetX = 0, targetY = 0, x = 0, y = 0
  let hovered = false, focused = false, active = false
  let opening = 1, visibility = 1, previous = 0, frame = 0
  let blinkStart = 0, nextBlink = performance.now() + nextBlinkDelay()

  function outline(amount) {
    const arc = 45 * amount
    return `M50 110 C72 ${110 - arc} 128 ${110 - arc} 150 110 C128 ${110 + arc} 72 ${110 + arc} 50 110 Z`
  }

  function requestFrame() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw)
  }

  function updateActive() {
    active = hovered || focused
    root.dataset.active = String(active)
    requestFrame()
  }

  function resetGaze() {
    targetX = 0
    targetY = 0
    requestFrame()
  }

  function follow(event) {
    const rect = svg.getBoundingClientRect()
    const dx = event.clientX - (rect.left + rect.width / 2)
    const dy = event.clientY - (rect.top + rect.height * 0.55)
    const distance = Math.hypot(dx, dy)
    const reach = 12 * Math.tanh(distance / 200)
    targetX = distance ? dx / distance * reach : 0
    targetY = distance ? dy / distance * reach : 0
    requestFrame()
  }

  function draw(now) {
    frame = 0
    const dt = Math.min((now - (previous || now)) / 1000, 0.05)
    previous = now
    const ease = reducedMotion.matches ? 1 : 1 - Math.exp(-dt * 13)
    x += (targetX - x) * ease
    y += (targetY - y) * ease
    opening += ((active ? 0 : 1) - opening) * ease
    visibility += ((active ? 0 : 1) - visibility) * (reducedMotion.matches ? 1 : 1 - Math.exp(-dt * 10))
    let blink = 1
    if (!reducedMotion.matches && !active) {
      if (!blinkStart && now >= nextBlink) blinkStart = now
      if (blinkStart) {
        const elapsed = now - blinkStart
        blink = elapsed < blinkCloseMs
          ? 0.5 + 0.5 * Math.cos(Math.PI * elapsed / blinkCloseMs)
          : 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, (elapsed - blinkCloseMs) / blinkOpenMs))
        if (elapsed >= blinkCloseMs + blinkOpenMs) {
          blinkStart = 0
          nextBlink = now + nextBlinkDelay()
        }
      }
    } else {
      blinkStart = 0
      nextBlink = now + nextBlinkDelay()
    }
    const shape = outline(Math.max(0.015, opening * blink))
    lid.setAttribute('d', shape)
    clip.setAttribute('d', shape)
    gaze.setAttribute('transform', `translate(${x.toFixed(3)} ${y.toFixed(3)})`)
    art.style.opacity = visibility.toFixed(3)
    rays.style.opacity = opening.toFixed(3)
    dot.style.opacity = opening.toFixed(3)
    if (!reducedMotion.matches || Math.abs(x - targetX) + Math.abs(y - targetY) > 0.001) requestFrame()
  }

  window.addEventListener('pointermove', follow, { ...options, passive: true })
  document.documentElement.addEventListener('pointerleave', resetGaze, options)
  window.addEventListener('blur', () => { hovered = false; resetGaze(); updateActive() }, options)
  contact.addEventListener('pointerenter', () => { hovered = true; updateActive() }, options)
  contact.addEventListener('pointerleave', () => { hovered = false; updateActive() }, options)
  contact.addEventListener('focus', () => { focused = true; updateActive() }, options)
  contact.addEventListener('blur', () => { focused = false; updateActive() }, options)
  contact.addEventListener('pointerdown', event => { if (event.pointerType === 'touch') follow(event) }, options)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0 }
    else { previous = 0; nextBlink = performance.now() + nextBlinkDelay(); requestFrame() }
  }, options)
  reducedMotion.addEventListener('change', requestFrame, options)
  requestFrame()

  return () => {
    events.abort()
    cancelAnimationFrame(frame)
    root.dataset.active = 'false'
  }
}
