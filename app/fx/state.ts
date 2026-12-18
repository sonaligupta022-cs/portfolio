/** Shared values written by scroll and pointer handlers, read by the 3D scenes each frame. */
export const fx = {
  /** 0 while the hero fills the screen, 1 once it has scrolled away */
  heroOut: 0,
  pointerX: 0,
  pointerY: 0,
}

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const isPhone = () => matchMedia('(max-width: 760px)').matches

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') ?? c.getContext('webgl'))
  } catch {
    return false
  }
}
