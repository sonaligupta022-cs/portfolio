import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { fx, isPhone } from './state'
import { useVisible } from './useVisible'

/* Footer globe: a dotted navy globe on the ivory footer, turning slowly. Arcs carry pulses from
   Gurugram to the places the work reaches (the group's subsidiaries and the ICSI years), and each
   city sends out a ripple when a pulse lands. Drawn in the theme navy with normal blending. */

const NAVY = new THREE.Color('#16284A')
const STEEL = new THREE.Color('#3E5C91')
const HOME: [number, number] = [28.46, 77.03] // Gurugram
const PLACES: [number, number][] = [
  [52.37, 4.9],   // Netherlands
  [51.51, -0.13], // United Kingdom
  [50.11, 8.68],  // Germany
  [25.2, 55.27],  // Dubai
  [25.32, 83.01], // Varanasi
]

function toVec(lat: number, lon: number, r: number) {
  const phi = THREE.MathUtils.degToRad(90 - lat), th = THREE.MathUtils.degToRad(lon + 180)
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th))
}

/* back-facing parts fade, so the sphere reads as solid */
const facing = /* glsl */ `
float facing(vec3 p) {
  vec3 n = normalize(mat3(modelViewMatrix) * p);
  return smoothstep(-0.25, 0.45, n.z);
}
`

const dotVert = /* glsl */ `
uniform float uPx;
attribute float aSeed;
varying float vA;
${facing}
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uPx * (0.8 + aSeed * 0.5);
  vA = facing(position) * (0.35 + aSeed * 0.35);
}
`
const dotFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uAlpha;
varying float vA;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  if (dot(c, c) > 0.25) discard;
  gl_FragColor = vec4(uColor, vA * uAlpha);
}
`

const arcVert = /* glsl */ `
attribute float aT;
varying float vT;
varying float vF;
${facing}
void main() {
  vT = aT;
  vF = facing(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const arcFrag = /* glsl */ `
uniform float uTime;
uniform float uOffset;
uniform vec3 uColor;
uniform vec3 uPulse;
uniform float uAlpha;
varying float vT;
varying float vF;
void main() {
  float head = fract(uTime * 0.22 + uOffset) * 1.4 - 0.2;   // pulse travels home -> place
  float d = vT - head;
  float pulse = smoothstep(-0.16, 0.0, d) * (1.0 - smoothstep(0.0, 0.015, d));
  vec3 col = mix(uColor, uPulse, pulse);
  gl_FragColor = vec4(col, vF * uAlpha * (0.5 + pulse * 0.5));
}
`

const ringVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const ringFrag = /* glsl */ `
uniform float uTime;
uniform float uOffset;
uniform vec3 uColor;
uniform float uAlpha;
uniform float uFace;
varying vec2 vUv;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  float t = fract(uTime * 0.22 + uOffset - 0.86);             // ripple when the pulse lands
  float ring = smoothstep(0.08, 0.0, abs(r - t)) * (1.0 - t);
  float core = smoothstep(0.22, 0.12, r);
  gl_FragColor = vec4(uColor, (ring * 0.7 + core * 0.9) * uAlpha * uFace);
}
`

function Globe({ still }: { still: boolean }) {
  const R = 2.1
  const group = useRef<THREE.Group>(null)
  const { gl } = useThree()
  const phone = isPhone()

  const dots = useMemo(() => {
    const n = phone ? 1400 : 2600
    const pos = new Float32Array(n * 3), seed = new Float32Array(n)
    const g = Math.PI * (3 - Math.sqrt(5))
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = g * i
      pos.set([Math.cos(th) * r * R, y * R, Math.sin(th) * r * R], i * 3)
      seed[i] = Math.random()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    return geo
  }, [phone])

  const arcs = useMemo(() => PLACES.map(([lat, lon], k) => {
    const a = toVec(HOME[0], HOME[1], R), b = toVec(lat, lon, R)
    const mid = a.clone().add(b).multiplyScalar(0.5)
    const lift = R + a.distanceTo(b) * 0.38
    mid.setLength(lift)
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
    const seg = 80, pts = curve.getPoints(seg)
    const pos = new Float32Array(pts.length * 3), t = new Float32Array(pts.length)
    pts.forEach((p, i) => { pos.set([p.x, p.y, p.z], i * 3); t[i] = i / seg })
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aT', new THREE.BufferAttribute(t, 1))
    const mat = new THREE.ShaderMaterial({
      vertexShader: arcVert, fragmentShader: arcFrag, transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uOffset: { value: k / PLACES.length }, uColor: { value: STEEL }, uPulse: { value: NAVY }, uAlpha: { value: 0.95 } },
    })
    return { line: new THREE.Line(geo, mat), mat, end: b, offset: k / PLACES.length }
  }), [])

  const dotUniforms = useMemo(() => ({ uColor: { value: NAVY }, uAlpha: { value: 0.8 }, uPx: { value: 2.4 * gl.getPixelRatio() } }), [gl])
  const time = useRef(3)
  const mats = useRef<THREE.ShaderMaterial[]>([])
  const rings = useRef<(THREE.Mesh | null)[]>([])
  const v = useMemo(() => new THREE.Vector3(), [])
  const faceY = useMemo(() => {
    const c = toVec(HOME[0], HOME[1], 1).add(toVec(50, 8, 1)).multiplyScalar(0.5)
    return -Math.atan2(c.x, c.z)
  }, [])

  useFrame((state, dt) => {
    if (!still) time.current += dt
    mats.current.forEach((m) => { if (m?.uniforms.uTime) m.uniforms.uTime.value = time.current })
    arcs.forEach((a) => { a.mat.uniforms.uTime.value = time.current })
    const g = group.current!
    // tuck the globe into the top-right corner of the footer, whatever its shape
    const vw = state.viewport.width, vh = state.viewport.height
    const s = phone ? 0.62 : 1
    g.scale.setScalar(s)
    g.position.set(vw / 2 - R * s * (phone ? 0.75 : 1.12), vh / 2 - R * s * (phone ? 0.95 : 1.12), 0)
    // a slow turn, plus a lean toward the cursor
    // face the region between Gurugram and Europe, swaying gently either side of it
    g.rotation.y = faceY + (still ? 0 : Math.sin(time.current * 0.12) * 0.3)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, 0.22 + (still ? 0 : fx.pointerY * 0.1), 2, dt)
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, -0.18 + (still ? 0 : fx.pointerX * 0.06), 2, dt)
    // markers face the viewer and fade on the far side
    rings.current.forEach((m) => {
      if (!m) return
      m.lookAt(state.camera.position)
      m.getWorldPosition(v)
      const n = v.sub(g.position).normalize()
      ;(m.material as THREE.ShaderMaterial).uniforms.uFace.value = THREE.MathUtils.smoothstep(n.z, -0.1, 0.4)
    })
  })

  const reg = (m: THREE.ShaderMaterial | null) => { if (m && !mats.current.includes(m)) mats.current.push(m) }

  return (
    <group ref={group} rotation={[0.22, 0, -0.18]}>
      <points geometry={dots} frustumCulled={false}>
        <shaderMaterial vertexShader={dotVert} fragmentShader={dotFrag} uniforms={dotUniforms} transparent depthWrite={false} />
      </points>
      {arcs.map((a, i) => (
        <group key={i}>
          <primitive object={a.line} />
          <mesh ref={(m) => { rings.current[i] = m }} position={a.end.clone().multiplyScalar(1.01)}>
            <planeGeometry args={[0.5, 0.5]} />
            <shaderMaterial ref={reg} vertexShader={ringVert} fragmentShader={ringFrag} transparent depthWrite={false}
              uniforms={{ uTime: { value: 0 }, uOffset: { value: a.offset }, uColor: { value: NAVY }, uAlpha: { value: 0.85 }, uFace: { value: 1 } }} />
          </mesh>
        </group>
      ))}
      {/* home: Gurugram, a steady marker */}
      <mesh position={toVec(HOME[0], HOME[1], R * 1.01)}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshBasicMaterial color={NAVY} />
      </mesh>
    </group>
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

export default function FooterGlobe({ host }: { host: HTMLElement }) {
  const ref = useRef<HTMLElement>(host)
  const visible = useVisible(ref)
  const still = useReducedMotion()
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 10], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      frameloop={still ? 'demand' : visible ? 'always' : 'never'}
    >
      <Globe still={still} />
    </Canvas>
  )
}
