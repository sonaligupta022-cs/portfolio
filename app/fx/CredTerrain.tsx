import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { fx, isPhone } from './state'
import { useVisible } from './useVisible'

/* Wave grid terrain: a gold wireframe surface rolling toward the viewer, receding into navy.
   Lines are built as true grid segments (no triangle diagonals), displaced in the vertex shader. */
const vert = /* glsl */ `
uniform float uTime;
uniform vec2 uPointer;   // pointer on the surface, in world x / z
varying float vFade;
varying float vCrest;

float h(vec2 p, float t) {
  float z = p.y + t * 1.6;                       // the swell travels toward the camera
  float v = sin(p.x * 0.32 + z * 0.22) * 0.75
          + sin(p.x * 0.71 - z * 0.37 + 1.3) * 0.35
          + sin(z * 0.55 + p.x * 0.12) * 0.30
          + sin(p.x * 1.3 + z * 0.9 + t) * 0.08;
  // ripple rings spread from the cursor
  float d = length(p - uPointer);
  v += sin(d * 2.6 - t * 3.2) * exp(-d * 0.38) * 0.45;
  return v;
}

void main() {
  vec3 p = position;
  float y = h(p.xz, uTime);
  // keep the surface low under the panels and let it rise toward the horizon
  p.y = y * mix(0.55, 1.25, smoothstep(2.0, -26.0, p.z)) - 1.6;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float d = -mv.z;
  vFade = smoothstep(42.0, 10.0, d) * smoothstep(1.0, 4.5, d);
  vCrest = smoothstep(0.2, 1.3, y);
}
`
const frag = /* glsl */ `
uniform vec3 uGold;
uniform vec3 uSteel;
varying float vFade;
varying float vCrest;
void main() {
  vec3 col = mix(uSteel, uGold, 0.35 + vCrest * 0.65);
  float a = vFade * (0.32 + vCrest * 0.68);
  gl_FragColor = vec4(col, a);
}
`

function Terrain({ still }: { still: boolean }) {
  const mat = useRef<THREE.ShaderMaterial>(null)
  const geo = useMemo(() => {
    const cols = isPhone() ? 70 : 120, rows = isPhone() ? 56 : 90
    const x0 = -26, x1 = 26, z0 = 4, z1 = -40
    const X = (i: number) => x0 + ((x1 - x0) * i) / cols
    const Z = (j: number) => z0 + ((z1 - z0) * j) / rows
    const pts: number[] = []
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i < cols; i++) pts.push(X(i), 0, Z(j), X(i + 1), 0, Z(j))
    for (let i = 0; i <= cols; i++)
      for (let j = 0; j < rows; j++) pts.push(X(i), 0, Z(j), X(i), 0, Z(j + 1))
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    return g
  }, [])
  const uniforms = useMemo(() => ({
    uTime: { value: 4 },
    uPointer: { value: new THREE.Vector2(6, -8) },
    uGold: { value: new THREE.Color('#E2C383') },
    uSteel: { value: new THREE.Color('#5B76A8') },
  }), [])

  useFrame((state, dt) => {
    // update the material's own uniforms: the scene renders those, not the object passed in
    if (!mat.current) return
    const u = mat.current.uniforms
    if (!still) u.uTime.value += dt
    // eased pointer follow, mapped onto the surface ahead of the camera
    const tx = still ? 6 : fx.pointerX * 14, tz = still ? -8 : -6 - (fx.pointerY + 1) * 6
    u.uPointer.value.x += (tx - u.uPointer.value.x) * 0.05
    u.uPointer.value.y += (tz - u.uPointer.value.y) * 0.05
    const cam = state.camera
    cam.position.x = THREE.MathUtils.damp(cam.position.x, still ? 0 : fx.pointerX * 1.2, 2, dt)
    cam.position.y = THREE.MathUtils.damp(cam.position.y, still ? 3.4 : 3.4 - fx.pointerY * 0.4, 2, dt)
    cam.lookAt(0, -2.2, -10)
  })

  return (
    <lineSegments geometry={geo} frustumCulled={false}>
      <shaderMaterial ref={mat} vertexShader={vert} fragmentShader={frag} uniforms={uniforms}
        transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </lineSegments>
  )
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

export default function CredTerrain({ host }: { host: HTMLElement }) {
  const ref = useRef<HTMLElement>(host)
  const visible = useVisible(ref)
  const still = useReducedMotion()
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 3.4, 6], fov: 58, far: 80 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      frameloop={still ? 'demand' : visible ? 'always' : 'never'}
    >
      <Terrain still={still} />
    </Canvas>
  )
}
