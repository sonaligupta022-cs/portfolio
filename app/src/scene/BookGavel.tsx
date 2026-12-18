import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { pose, type Part } from './pose'

const GRAPHITE = '#2A2C32'
const GRAPHITE_DARK = '#1E2025'
const PAGES = '#A7A49C'
const ACCENT = '#F2A65A'

type Props = { activePart: Part | null }

// ---------- geometry, built once ----------

/** A cover: rounded rectangle extruded with a small bevel, centred. */
function coverGeometry() {
  const w = 1.64, h = 2.16, r = 0.07
  const s = new THREE.Shape()
  s.moveTo(-w / 2 + r, -h / 2)
  s.lineTo(w / 2 - r, -h / 2)
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r)
  s.lineTo(w / 2, h / 2 - r)
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2)
  s.lineTo(-w / 2 + r, h / 2)
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r)
  s.lineTo(-w / 2, -h / 2 + r)
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2)
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 2, curveSegments: 6 })
  g.center()
  return g
}

/** Turned gavel head: a waisted barrel, axis along y. */
function headGeometry() {
  const p: [number, number][] = [
    [0, -0.37], [0.15, -0.37], [0.19, -0.35], [0.2, -0.31], [0.2, -0.22], [0.175, -0.18],
    [0.16, -0.08], [0.155, 0], [0.16, 0.08], [0.175, 0.18], [0.2, 0.22], [0.2, 0.31], [0.19, 0.35], [0.15, 0.37], [0, 0.37],
  ]
  return new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 32)
}

/** Turned handle: tapers from the head, swells to a grip, ends in a knob. Axis along y. */
function handleGeometry() {
  const p: [number, number][] = [
    [0, 0], [0.055, 0], [0.05, 0.12], [0.042, 0.6], [0.05, 1.0], [0.062, 1.18],
    [0.058, 1.26], [0.075, 1.32], [0.07, 1.4], [0.04, 1.44], [0, 1.45],
  ]
  return new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 20)
}

const GEO = {
  cover: coverGeometry(),
  head: headGeometry(),
  handle: handleGeometry(),
  // Curved spine: half a cylinder, flattened, bulging outward (+x).
  spine: new THREE.CylinderGeometry(0.3, 0.3, 2.16, 20, 1, false, 0, Math.PI),
  pages: new THREE.BoxGeometry(1.56, 2.06, 0.46),
}

// ---------- materials, one set for the one object ----------
const graphite = (color: string, roughness = 0.72) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.22, emissive: ACCENT, emissiveIntensity: 0 })
const MAT = {
  covers: graphite(GRAPHITE),
  spine: graphite(GRAPHITE_DARK, 0.6),
  pages: new THREE.MeshStandardMaterial({ color: PAGES, roughness: 0.95, metalness: 0, emissive: ACCENT, emissiveIntensity: 0 }),
  gavel: graphite(GRAPHITE, 0.5),
  accent: new THREE.MeshStandardMaterial({ color: ACCENT, roughness: 0.35, metalness: 0.65 }),
  ribbon: new THREE.MeshStandardMaterial({ color: ACCENT, roughness: 0.6, metalness: 0.2, emissive: ACCENT, emissiveIntensity: 0 }),
  frame: graphite(GRAPHITE_DARK, 0.5),
}

/**
 * A closed minute book (covers, curved spine, page block, ribbon) with a turned
 * gavel in front. Every movable part reads pose.explode each frame.
 */
export function BookGavel({ activePart }: Props) {
  const front = useRef<THREE.Group>(null)
  const back = useRef<THREE.Group>(null)
  const spine = useRef<THREE.Group>(null)
  const ribbon = useRef<THREE.Mesh>(null)
  const gavel = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const handle = useRef<THREE.Group>(null)

  useFrame((_, dt) => {
    const e = pose.explode
    front.current!.position.z = 0.27 + 0.85 * e
    back.current!.position.z = -0.27 - 0.85 * e
    spine.current!.position.x = 0.8 + 0.6 * e
    ribbon.current!.position.y = -1.2 - 0.35 * e
    gavel.current!.position.set(0.05, -0.8 - 0.3 * e, 0.72 + 0.75 * e)
    head.current!.position.x = -0.62 - 0.45 * e
    handle.current!.position.x = -0.62 + 0.3 * e

    // Light up the part named by the hovered label.
    const damp = (m: THREE.MeshStandardMaterial, p: Part, peak: number) => {
      m.emissiveIntensity = THREE.MathUtils.damp(m.emissiveIntensity, activePart === p ? peak : 0, 8, dt)
    }
    damp(MAT.covers, 'covers', 0.24)
    damp(MAT.spine, 'spine', 0.4)
    damp(MAT.pages, 'pages', 0.24)
    damp(MAT.gavel, 'gavel', 0.24)
    damp(MAT.ribbon, 'ribbon', 0.7)
  })

  return (
    <group>
      {/* Front cover: blind-stamped title rules and a seal ring */}
      <group ref={front}>
        <mesh geometry={GEO.cover} material={MAT.covers} />
        <mesh material={MAT.accent} position={[-0.06, 0.62, 0.036]}>
          <boxGeometry args={[0.92, 0.04, 0.01]} />
        </mesh>
        <mesh material={MAT.accent} position={[-0.06, 0.51, 0.036]}>
          <boxGeometry args={[0.52, 0.018, 0.01]} />
        </mesh>
        <mesh material={MAT.accent} position={[-0.06, -0.14, 0.036]}>
          <torusGeometry args={[0.21, 0.014, 6, 48]} />
        </mesh>
        <mesh material={MAT.accent} position={[-0.06, -0.14, 0.036]}>
          <torusGeometry args={[0.15, 0.007, 6, 40]} />
        </mesh>
      </group>

      {/* Back cover: inset frame and a short foot rule, so the back view has detail */}
      <group ref={back} rotation={[0, Math.PI, 0]}>
        <mesh geometry={GEO.cover} material={MAT.covers} />
        <mesh material={MAT.accent} position={[0.06, -0.84, 0.036]}>
          <boxGeometry args={[0.34, 0.026, 0.01]} />
        </mesh>
        {([[0, 0.92, 1.3, 0.012], [0, -0.66, 1.3, 0.012], [-0.65, 0.13, 0.012, 1.59], [0.65, 0.13, 0.012, 1.59]] as const).map(([x, y, w, h]) => (
          <mesh key={`${x}${y}`} material={MAT.frame} position={[x, y, 0.036]}>
            <boxGeometry args={[w, h, 0.012]} />
          </mesh>
        ))}
      </group>

      {/* Curved spine with two raised bands */}
      <group ref={spine}>
        <mesh geometry={GEO.spine} material={MAT.spine} scale={[0.32, 1, 1]} />
        {[0.74, -0.74].map((y) => (
          <mesh key={y} material={MAT.accent} position={[0, y, 0]} scale={[0.33, 1, 1.01]}>
            <cylinderGeometry args={[0.3, 0.3, 0.035, 20, 1, false, 0, Math.PI]} />
          </mesh>
        ))}
      </group>

      {/* Page block and ribbon marker */}
      <mesh geometry={GEO.pages} material={MAT.pages} position={[-0.02, 0, 0]} />
      <mesh ref={ribbon} material={MAT.ribbon} position={[0.36, -1.2, 0.12]}>
        <boxGeometry args={[0.07, 0.42, 0.008]} />
      </mesh>

      {/* Gavel */}
      <group ref={gavel} rotation={[0.18, -0.25, 0.3]}>
        <group ref={head} position={[-0.62, 0, 0]}>
          <mesh geometry={GEO.head} material={MAT.gavel} rotation={[Math.PI / 2, 0, 0]} />
          {[0.265, -0.265].map((z) => (
            <mesh key={z} material={MAT.accent} position={[0, 0, z]}>
              <torusGeometry args={[0.2, 0.012, 6, 40]} />
            </mesh>
          ))}
        </group>
        <group ref={handle} position={[-0.62, 0, 0]}>
          <mesh geometry={GEO.handle} material={MAT.gavel} rotation={[0, 0, -Math.PI / 2]} position={[0.15, 0, 0]} />
          <mesh material={MAT.accent} position={[1.44, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.062, 0.01, 6, 24]} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
