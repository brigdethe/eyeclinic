import { useEffect } from 'react'

const FROM = 1 // Where on the screen a word starts to sharpen, from the top.
const TO = 0.78 // And where it is sharp: low enough to read it as it arrives.
const GLIDE = 6 // How quickly it catches up with the scroll. Lower is softer.

// Sharpens the FocusText words inside `ref` as they rise up the screen, left to right along
// each line, like the hero's statement but without the eye. Anything marked `focus-mark`
// gets the same `--focus`. `ref` must be positioned.
export default function useFocusOnRise(ref) {
  useEffect(() => {
    const block = ref.current
    const words = [...block.querySelectorAll('.focus-word, .focus-mark')]
    const shown = words.map(() => 0)
    let frame = 0
    let last = 0

    const draw = (now) => {
      const seconds = Math.min(Math.max(now - last, 0) / 1000, 0.05)
      const ease = 1 - Math.exp(-seconds * GLIDE)
      last = now
      const screen = window.innerHeight
      const box = block.getBoundingClientRect()
      let settled = true
      words.forEach((word, i) => {
        const y = (box.top + word.offsetTop + word.offsetHeight / 2) / screen
        const late = (word.offsetLeft / box.width) * 0.05
        const t = Math.min(Math.max((FROM - y - late) / (FROM - TO), 0), 1)
        const goal = t * t * (3 - 2 * t)
        shown[i] += (goal - shown[i]) * ease
        if (Math.abs(goal - shown[i]) < 0.002) shown[i] = goal
        else settled = false
        word.style.setProperty('--focus', shown[i].toFixed(3))
      })
      frame = settled ? 0 : requestAnimationFrame(draw)
    }
    const start = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }

    // Only listen while the block is near the screen.
    const observer = new IntersectionObserver(([entry]) => {
      window.removeEventListener('scroll', start)
      if (entry.isIntersecting) window.addEventListener('scroll', start, { passive: true })
      start()
    }, { rootMargin: '20%' })
    observer.observe(block)
    window.addEventListener('resize', start)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', start)
      window.removeEventListener('resize', start)
      cancelAnimationFrame(frame)
    }
  }, [ref])
}
