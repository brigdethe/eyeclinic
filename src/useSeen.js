import { useEffect } from 'react'

// Sets `data-seen` on the element once, when it is well onto the screen, for its CSS entrance.
// `inset` is how far up from the bottom that is: less for something at the end of the page,
// which can never rise that high.
export default function useSeen(ref, inset = '22%') {
  useEffect(() => {
    const element = ref.current
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      element.dataset.seen = ''
      observer.disconnect()
    }, { rootMargin: `0px 0px -${inset} 0px` })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, inset])
}
