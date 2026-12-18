import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { fx, isPhone, reducedMotion } from './state'
import { useVisible } from './useVisible'

const FOREST = '#0E1B33'
const MINT = '#D4B26A'
const PAPER = '#F8F7F4'
const PAGE = new THREE.PlaneGeometry(1.1, 1.46)

/** A page of a document: paper with a heading bar, ruled text lines and a signature block. */
function usePaperTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 192
    c.height = 256
    const g = c.getContext('2d')!
    // rounded page corners drawn into the texture (transparent outside)
    g.fillStyle = PAPER
    g.beginPath()
    g.roundRect(1, 1, 190, 254, 8)
    g.fill()
    g.fillStyle = '#C9C3B6'
    g.fillRect(20, 24, 92, 9)
    g.fillStyle = '#DDD7CC'
    for (let y = 50; y < 196; y += 12) g.fillRect(20, y, y % 36 === 2 ? 110 : 152, 4)
    g.fillStyle = MINT
    g.fillRect(20, 214, 46, 3)
    g.fillStyle = '#DDD7CC'
    g.fillRect(118, 214, 54, 3)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  }, [])
}

type Sheet = { x: number; y: number; z: number; rx: number; ry: number; rz: number; speed: number; phase: number; s: number }

function makeSheets(n: number): Sheet[] {
  // Deterministic layout: mostly right of the text column and behind it in depth.
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  return Array.from({ length: n }, (_, i) => {
    const deep = i % 3 === 0
    return {
      x: deep ? 0.5 + rnd() * 7 : 1.4 + rnd() * 4.8,
      y: -3.2 + rnd() * 6.4,
      z: deep ? -7 - rnd() * 4 : -1.5 - rnd() * 4.5,
      rx: -0.5 + rnd(),
      ry: -0.7 + rnd() * 1.4,
      rz: -0.4 + rnd() * 0.8,
      speed: 0.08 + rnd() * 0.12,
      phase: rnd() * Math.PI * 2,
      s: 0.75 + rnd() * 0.5,
    }
  })
}

function Sheets({ still }: { still: boolean }) {
  const map = usePaperTexture()
  const sheets = useMemo(() => makeSheets(isPhone() ? 9 : 16), [])
  const group = useRef<THREE.Group>(null)
  const refs = useRef<(THREE.Group | null)[]>([])

  useFrame((state, dt) => {
    const t = still ? 0 : state.clock.elapsedTime * 2 // twice the original drift
    sheets.forEach((s, i) => {
      const m = refs.current[i]
      if (!m) return
      // Drift upward and wrap, swaying like paper in a slow draught.
      const span = 7.2
      const y = ((s.y + 3.6 + t * s.speed) % span) - 3.6
      m.position.set(s.x + Math.sin(t * 0.3 + s.phase) * 0.25, y, s.z)
      m.rotation.set(s.rx + Math.sin(t * 0.4 + s.phase) * 0.18, s.ry + t * s.speed * 0.6, s.rz + Math.cos(t * 0.35 + s.phase) * 0.12)
    })
    // Leaving the hero: the stack lifts and comes toward the camera.
    const g = group.current!
    g.position.z = THREE.MathUtils.damp(g.position.z, fx.heroOut * 3.2, 5, dt)
    g.position.y = THREE.MathUtils.damp(g.position.y, fx.heroOut * 1.4, 5, dt)
    // Camera leans with the pointer.
    const cam = state.camera
    cam.position.x = THREE.MathUtils.damp(cam.position.x, still ? 0 : fx.pointerX * 0.45, 3, dt)
    cam.position.y = THREE.MathUtils.damp(cam.position.y, still ? 0 : -fx.pointerY * 0.3, 3, dt)
    cam.lookAt(0, 0, -3)
  })

  return (
    <group ref={group}>
      {sheets.map((s, i) => (
        <group key={i} ref={(el) => { refs.current[i] = el }} scale={s.s}>
          <mesh geometry={PAGE}>
            <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.28} roughness={0.86} metalness={0} transparent opacity={0.9} alphaTest={0.02} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export default function HeroSheets({ host }: { host: HTMLElement }) {
  const ref = useRef<HTMLElement>(host)
  const visible = useVisible(ref)
  const still = reducedMotion()
  return (
    <Canvas
      dpr={[1, isPhone() ? 1 : 1.5]}
      camera={{ position: [0, 0, 6], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      frameloop={still ? 'demand' : visible ? 'always' : 'never'}
    >
      {/* Distant pages fade into the forest green, so depth reads without blur. */}
      <fog attach="fog" args={[FOREST, 6, 15]} />
      <ambientLight intensity={0.55} />
      {/* window light from the upper right, as in the hero's own lit grid */}
      <directionalLight position={[5, 6, 4]} intensity={1.7} color="#FFF6E6" />
      <directionalLight position={[-4, -2, -3]} intensity={1.2} color={MINT} />
      <Sheets still={still} />
    </Canvas>
  )
}
