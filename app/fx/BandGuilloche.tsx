import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { fx, isPhone } from './state'
import { useVisible } from './useVisible'

/* Guilloché: the engraved, interwoven line rosettes of share certificates, banknotes and seals.
   Each rosette is a band of closed curves whose phases step from line to line, so they weave
   into moiré. The weave turns slowly, a glint of gold travels round it, and lines brighten
   near the cursor. Every curve is computed in the vertex shader from its angle and index. */
const vert = /* glsl */ `
uniform float uTime;
uniform float uR0;
uniform float uR1;
uniform float uPetals;
uniform float uDir;
uniform vec3 uPointer;   // pointer in world space
attribute float aT;      // 0..1 around the curve
attribute float aI;      // 0..1 across the band of curves
varying float vT;
varying float vI;
varying float vNear;

void main() {
  float th = aT * 6.2831853;
  float ph = aI * 5.4 + uTime * 0.22 * uDir;
  float R = mix(uR0, uR1, aI);
  float w = (uR1 - uR0);
  float r = R
    + w * 0.26 * sin(uPetals * th + ph)
    + w * 0.12 * sin((uPetals * 0.5 + 1.0) * th - ph * 0.7 + uTime * 0.12);
  vec3 p = vec3(r * cos(th), r * sin(th), sin(uPetals * th + ph) * w * 0.05);
  vec4 world = modelMatrix * vec4(p, 1.0);
  vNear = exp(-pow(distance(world.xy, uPointer.xy), 2.0) * 0.55);
  vT = aT;
  vI = aI;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`
const frag = /* glsl */ `
uniform float uTime;
uniform float uDir;
uniform float uAlpha;
uniform vec3 uGold;
uniform vec3 uSteel;
varying float vT;
varying float vI;
varying float vNear;
void main() {
  float th = vT * 6.2831853;
  // a glint of light travels round the rosette
  float glint = pow(0.5 + 0.5 * cos(th - uTime * 0.45 * uDir), 28.0);
  // the band is brightest at its middle lines, like a worn engraving
  float edge = 1.0 - pow(abs(vI - 0.5) * 2.0, 2.0);
  vec3 col = mix(uSteel, uGold, 0.45 + 0.55 * edge);
  float a = uAlpha * (0.35 + 0.65 * edge) * (1.0 + glint * 2.5 + vNear * 2.0);
  col = mix(col, vec3(1.0, 0.95, 0.84), glint * 0.5);
  gl_FragColor = vec4(col, a);
}
`

type RosetteProps = {
  still: boolean
  position: [number, number, number]
  tilt: [number, number]
  r0: number
  r1: number
  petals: number
  lines: number
  dir: 1 | -1
  alpha: number
  spin: number
}

function Rosette({ still, position, tilt, r0, r1, petals, lines, dir, alpha, spin }: RosetteProps) {
  const mesh = useRef<THREE.LineSegments>(null)
  const mat = useRef<THREE.ShaderMaterial>(null)
  const geo = useMemo(() => {
    const seg = isPhone() ? 520 : 900
    const n = isPhone() ? Math.ceil(lines * 0.6) : lines
    const t = new Float32Array(n * seg * 2), idx = new Float32Array(n * seg * 2)
    let k = 0
    for (let i = 0; i < n; i++)
      for (let j = 0; j < seg; j++) {
        t[k] = j / seg; idx[k++] = i / (n - 1)
        t[k] = (j + 1) / seg; idx[k++] = i / (n - 1)
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * seg * 2 * 3), 3))
    g.setAttribute('aT', new THREE.BufferAttribute(t, 1))
    g.setAttribute('aI', new THREE.BufferAttribute(idx, 1))
    return g
  }, [lines])
  const uniforms = useMemo(() => ({
    uTime: { value: 6 },
    uR0: { value: r0 },
    uR1: { value: r1 },
    uPetals: { value: petals },
    uDir: { value: dir },
    uAlpha: { value: alpha },
    uPointer: { value: new THREE.Vector3(99, 99, 0) },
    uGold: { value: new THREE.Color('#E2C383') },
    uSteel: { value: new THREE.Color('#5B76A8') },
  }), [r0, r1, petals, dir, alpha])
  const aim = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, dt) => {
    // update the material's own uniforms: the scene renders those, not the object passed in
    if (!mat.current || !mesh.current) return
    const u = mat.current.uniforms
    if (!still) {
      u.uTime.value += dt
      mesh.current.rotation.z += dt * spin * dir
    }
    // pointer projected onto the plane z = 0, eased
    aim.set(fx.pointerX, -fx.pointerY, 0.5).unproject(state.camera).sub(state.camera.position).normalize()
    const d = -state.camera.position.z / aim.z
    const tx = state.camera.position.x + aim.x * d, ty = state.camera.position.y + aim.y * d
    u.uPointer.value.x += (tx - u.uPointer.value.x) * 0.08
    u.uPointer.value.y += (ty - u.uPointer.value.y) * 0.08
  })

  return (
    <lineSegments ref={mesh} geometry={geo} position={position} rotation={[tilt[0], tilt[1], 0]} frustumCulled={false}>
      <shaderMaterial ref={mat} vertexShader={vert} fragmentShader={frag} uniforms={uniforms}
        transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </lineSegments>
  )
}

function Rig({ still }: { still: boolean }) {
  useFrame((state, dt) => {
    const cam = state.camera
    cam.position.x = THREE.MathUtils.damp(cam.position.x, still ? 0 : fx.pointerX * 0.7, 2, dt)
    cam.position.y = THREE.MathUtils.damp(cam.position.y, still ? 0 : -fx.pointerY * 0.45, 2, dt)
    cam.lookAt(0, 0, 0)
  })
  return null
}

/** Reduced motion, kept live: a mid-session OS change takes effect without a reload. */
function useReducedMotion() {
  const mq = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)'), [])
  const [still, setStill] = useState(mq.matches)
  useEffect(() => {
    const on = (e: MediaQueryListEvent) => setStill(e.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [mq])
  return still
}

export default function BandGuilloche({ host }: { host: HTMLElement }) {
  const ref = useRef<HTMLElement>(host)
  const visible = useVisible(ref)
  const still = useReducedMotion()
  const phone = isPhone()
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 9], fov: 50 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      frameloop={still ? 'demand' : visible ? 'always' : 'never'}
    >
      <Rig still={still} />
      {/* the great seal: a wide band, off to the right and leaning back */}
      <Rosette still={still} position={phone ? [1.6, 2.6, -1] : [7.4, 0.8, -1]} tilt={[-0.25, -0.35]}
        r0={3.1} r1={4.6} petals={18} lines={28} dir={1} alpha={0.07} spin={0.035} />
      {/* its inner ring, turning the other way */}
      <Rosette still={still} position={phone ? [1.6, 2.6, -1] : [7.4, 0.8, -1]} tilt={[-0.25, -0.35]}
        r0={1.5} r1={2.6} petals={12} lines={20} dir={-1} alpha={0.06} spin={0.05} />
      {/* a smaller seal low on the left, deeper in the room */}
      <Rosette still={still} position={phone ? [-2.2, -5, -3] : [-8.6, -4.4, -3]} tilt={[0.3, 0.35]}
        r0={1.8} r1={2.9} petals={14} lines={18} dir={-1} alpha={0.05} spin={0.03} />
    </Canvas>
  )
}
