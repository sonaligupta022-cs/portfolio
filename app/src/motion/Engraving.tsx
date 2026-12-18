import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'

type Props = { src: string; alt: string; focusY?: number }

const INK = 'rgba(237, 232, 224, 0.94)'

/**
 * A photograph re-drawn as an engraving on the dark page: diagonal lines that
 * swell in the light parts of the picture and thin to nothing in the shadows,
 * bending slightly over the forms. Drawn once into a 2D canvas (no WebGL, no
 * frames at rest), redrawn only when the frame changes size.
 */
export function Engraving({ src, alt, focusY = 0.3 }: Props) {
  const frame = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = frame.current!
    const cv = canvas.current!
    const img = new Image()
    img.decoding = 'async'
    img.src = src
    let raf = 0

    const draw = () => {
      if (!img.complete || !img.naturalWidth) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const W = Math.round(el.clientWidth * dpr)
      const H = Math.round(el.clientHeight * dpr)
      if (!W || !H) return
      cv.width = W
      cv.height = H

      // Sample the photo, cover-fitted, into a small luminance grid.
      const sw = 160, sh = Math.round((160 * H) / W)
      const off = document.createElement('canvas')
      off.width = sw; off.height = sh
      const o = off.getContext('2d', { willReadFrequently: true })!
      const scale = Math.max(sw / img.naturalWidth, sh / img.naturalHeight)
      const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale
      o.filter = 'blur(0.6px)'
      o.drawImage(img, (sw - dw) / 2, (sh - dh) * focusY, dw, dh)
      const px = o.getImageData(0, 0, sw, sh).data
      const lum = new Float32Array(sw * sh)
      for (let i = 0; i < sw * sh; i++) {
        const l = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255
        lum[i] = Math.min(1, Math.max(0, (l - 0.5) * 1.35 + 0.52))
      }
      const at = (x: number, y: number) => {
        const ix = Math.min(sw - 1, Math.max(0, Math.floor((x / W) * sw)))
        const iy = Math.min(sh - 1, Math.max(0, Math.floor((y / H) * sh)))
        return lum[iy * sw + ix]
      }

      const c = cv.getContext('2d')!
      c.clearRect(0, 0, W, H)
      c.fillStyle = INK
      const pitch = 4.6 * dpr
      const step = 1.5 * dpr
      const a = (-32 * Math.PI) / 180
      const ax = Math.cos(a), ay = Math.sin(a) // along the line
      const cx = -ay, cy = ax // across
      const D = Math.hypot(W, H) / 2 + pitch
      const mx = W / 2, my = H / 2

      for (let k = -D; k <= D; k += pitch) {
        let top: number[] = []
        let bot: number[] = []
        const flush = () => {
          if (top.length > 3) {
            c.beginPath()
            c.moveTo(top[0], top[1])
            for (let i = 2; i < top.length; i += 2) c.lineTo(top[i], top[i + 1])
            for (let i = bot.length - 2; i >= 0; i -= 2) c.lineTo(bot[i], bot[i + 1])
            c.closePath()
            c.fill()
          }
          top = []; bot = []
        }
        for (let t = -D; t <= D; t += step) {
          let x = mx + ax * t + cx * k
          let y = my + ay * t + cy * k
          if (x < 0 || y < 0 || x > W || y > H) { flush(); continue }
          const l = at(x, y)
          // bend over the forms, fade out at the frame's edge
          const bend = (l - 0.5) * pitch * 0.55
          x += cx * bend; y += cy * bend
          const edge = Math.min(1, x / (W * 0.06), (W - x) / (W * 0.06), y / (H * 0.05), (H - y) / (H * 0.05))
          const w = pitch * 0.5 * Math.pow(l, 1.25) * Math.max(0, edge)
          if (w < 0.12 * dpr) { flush(); continue }
          top.push(x + cx * w, y + cy * w)
          bot.push(x - cx * w, y - cy * w)
        }
        flush()
      }
    }

    const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw) }
    img.onload = schedule
    const ro = new ResizeObserver(schedule)
    ro.observe(el)
    return () => { ro.disconnect(); cancelAnimationFrame(raf); img.onload = null }
  }, [src, focusY])

  return (
    // The figure is watched (never clipped itself); the plate inside is wiped in from the top.
    <motion.figure ref={frame} className="engraving" initial="hidden" whileInView="shown" viewport={{ once: true, amount: 0.35 }}>
      <motion.div
        className="engraving__plate"
        variants={{ hidden: { clipPath: 'inset(0% 0% 100% 0%)' }, shown: { clipPath: 'inset(0% 0% 0% 0%)' } }}
        transition={{ duration: 1.4, ease: [0.65, 0, 0.35, 1] }}
      >
        <canvas ref={canvas} role="img" aria-label={alt} />
      </motion.div>
    </motion.figure>
  )
}
