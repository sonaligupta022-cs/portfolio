import { useEffect, useState, type RefObject } from 'react'

/** True while the element is on screen, so a canvas can stop rendering when it is not. */
export function useVisible(ref: RefObject<HTMLElement | null>, margin = '100px') {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, margin])
  return visible
}
