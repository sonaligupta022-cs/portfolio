import { useEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { useReducedMotion } from 'motion/react'
import * as THREE from 'three'
import { BookGavel } from './BookGavel'
import { pose, type Part } from './pose'

const ACCENT = '#F2A65A'
const PHONE_MAX = 760

// Pointer position in -1..1, read by the rig for the lean.
const pointer = { x: 0, y: 0 }

function useWindowPointer() {
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])
}

function Rig({ activePart, still }: { activePart: Part | null; still: boolean }) {
  const root = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  useWindowPointer()

  useFrame((state, dt) => {
    const { width, height } = state.viewport
    const phone = state.size.width < PHONE_MAX
    const t = state.clock.elapsedTime

    // Desktop: the object sits right of the text column. Phones: the canvas
    // is only the top stage, so the object is centred in it, below the header.
    let x: number, y: number, s: number
    if (phone) {
      x = 0
      y = -height * 0.08
      s = pose.scale * Math.min((width * 0.7) / 2.4, (height * 0.62) / 2.6)
    } else {
      x = (pose.x / 1.75) * width * 0.24
      y = (pose.y / 0.62) * height * 0.2
      s = pose.scale * Math.min(height / 4.4, width / 8.5)
    }

    const float = still ? 0 : Math.sin(t * 0.8) * 0.06
    const sway = still ? 0 : Math.sin(t * 0.25) * 0.1
    const leanX = still ? 0 : pointer.y * 0.12
    const leanY = still ? 0 : pointer.x * 0.22

    const g = root.current!
    g.position.x = THREE.MathUtils.damp(g.position.x, x, 4, dt)
    g.position.y = THREE.MathUtils.damp(g.position.y, y + float, 4, dt)
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, s, 4, dt))

    const sp = spin.current!
    sp.rotation.y = THREE.MathUtils.damp(sp.rotation.y, pose.rotY + pose.turn + sway + leanY, 4, dt)
    sp.rotation.x = THREE.MathUtils.damp(sp.rotation.x, pose.rotX + leanX, 4, dt)
  })

  return (
    <group ref={root}>
      <group ref={spin}>
        <BookGavel activePart={activePart} />
      </group>
      {/* Soft contact shadow under the object; it follows position and scale, not rotation. */}
      <ContactShadows position={[0, -1.5, 0]} scale={5} blur={2.6} far={2.4} opacity={0.65} resolution={256} color="#000000" />
    </group>
  )
}

export default function Scene({ activePart }: { activePart: Part | null }) {
  const reduced = useReducedMotion() ?? false
  return (
    <Canvas
      className="scene"
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 7], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      {/* Studio reflections from two soft panels and an amber strip: built here, no HDR download. */}
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.4} position={[-4, 3, 4]} scale={[5, 3, 1]} />
        <Lightformer form="rect" intensity={0.5} position={[4, -1, 3]} scale={[3, 3, 1]} />
        <Lightformer form="rect" intensity={2.2} color={ACCENT} position={[3, 1, -5]} scale={[1, 6, 1]} />
      </Environment>
      <ambientLight intensity={0.15} />
      {/* soft key light */}
      <directionalLight position={[-4, 5, 5]} intensity={1.6} />
      {/* accent rim light from behind */}
      <directionalLight position={[4, 2, -5]} intensity={2.6} color={ACCENT} />
      <Rig activePart={activePart} still={reduced} />
    </Canvas>
  )
}
