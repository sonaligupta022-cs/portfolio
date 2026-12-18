import { motion } from 'motion/react'
import { Fragment, type ElementType } from 'react'

const ease = [0.22, 1, 0.36, 1] as const

/**
 * Words rise out of a mask once, on load. Works at any line wrap because each
 * word is masked on its own. Screen readers get the plain sentence.
 */
export function RiseText({ text, as: Tag = 'h1', id, delay = 0.15 }: { text: string; as?: ElementType; id?: string; delay?: number }) {
  const words = text.split(' ')
  return (
    <Tag id={id} aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="mask" aria-hidden="true">
            <motion.span
              className="mask__in"
              initial={{ y: '108%' }}
              animate={{ y: '0%' }}
              transition={{ duration: 1.05, ease, delay: delay + i * 0.055 }}
            >
              {w}
            </motion.span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </Tag>
  )
}
