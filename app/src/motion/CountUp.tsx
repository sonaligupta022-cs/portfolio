import { useEffect, useRef } from 'react'
import { animate, useInView, useReducedMotion } from 'motion/react'

/** A figure that rolls up from zero the first time it is seen. */
export function CountUp({ value, prefix = '', suffix = '', duration = 1.6 }: { value: number; prefix?: string; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.6 })
  const reduced = useReducedMotion()
  const final = `${prefix}${value.toLocaleString('en-IN')}${suffix}`

  useEffect(() => {
    const el = ref.current
    if (!el || !seen || reduced) return
    const controls = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => { el.textContent = `${prefix}${Math.round(v).toLocaleString('en-IN')}${suffix}` },
    })
    return () => controls.stop()
  }, [seen, reduced, value, prefix, suffix, duration])

  // Server/no-JS and reduced motion show the final figure; the roll starts from 0 when seen.
  return <span ref={ref} className="count" aria-label={final}>{seen && !reduced ? `${prefix}0${suffix}` : final}</span>
}
