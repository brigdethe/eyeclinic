import { useEffect, useState } from 'react'

// For a row of cards that scrolls sideways. `ends` says whether there is nothing more to see
// at its start and end, and `step(1)` or `step(-1)` moves it by one card.
export default function useCarousel(ref) {
  const [ends, setEnds] = useState({ start: true, end: false })

  useEffect(() => {
    const cards = ref.current
    const check = () => {
      const start = cards.scrollLeft < 4
      // By the last card's own place, as cards still gliding in make the row seem longer.
      const end = cards.lastElementChild.getBoundingClientRect().right < cards.getBoundingClientRect().right + 4
      setEnds((old) => (old.start === start && old.end === end ? old : { start, end }))
    }
    const observer = new ResizeObserver(check)
    observer.observe(cards)
    cards.addEventListener('scroll', check, { passive: true })
    return () => {
      observer.disconnect()
      cards.removeEventListener('scroll', check)
    }
  }, [ref])

  const step = (direction) => {
    const [first, second] = ref.current.children
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    ref.current.scrollBy({
      left: direction * (second.offsetLeft - first.offsetLeft),
      behavior: calm ? 'auto' : 'smooth',
    })
  }

  return { ends, step }
}
