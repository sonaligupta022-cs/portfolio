// Shared, mutable pose written by GSAP ScrollTrigger (scrub) and read every
// frame by the 3D scene. Plain object: no React re-renders while scrolling.
export type Pose = {
  rotY: number
  rotX: number
  explode: number
  x: number
  y: number
  scale: number
  /** extra yaw added while the career chapters are pinned */
  turn: number
}

const TAU = Math.PI * 2

// One pose per section, in page order.
export const POSES: Omit<Pose, 'turn'>[] = [
  /* hero        */ { rotY: -0.65, rotX: 0.12, explode: 0, x: 1.75, y: 0, scale: 1.15 },
  /* record      */ { rotY: -1.5, rotX: 0.05, explode: 0, x: 1.75, y: 0, scale: 1.0 },
  /* practice    */ { rotY: -0.45, rotX: 0.28, explode: 1, x: 1.6, y: 0, scale: 0.82 },
  /* career      */ { rotY: -0.9, rotX: 0.16, explode: 0, x: 1.75, y: 0, scale: 0.95 },
  /* work        */ { rotY: -Math.PI, rotX: 0.1, explode: 0, x: 1.75, y: 0, scale: 1.0 },
  /* credentials */ { rotY: -TAU + 0.55, rotX: 0.1, explode: 0, x: 1.75, y: 0, scale: 0.95 },
  /* contact     */ { rotY: -TAU, rotX: 0.08, explode: 0, x: 0, y: 0.62, scale: 0.6 },
]

export const pose: Pose = { ...POSES[0], turn: 0 }

export type Part = 'covers' | 'spine' | 'pages' | 'gavel' | 'ribbon'
