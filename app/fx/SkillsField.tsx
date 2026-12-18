import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { fx, isPhone, reducedMotion } from './state'
import { useVisible } from './useVisible'

const vert = /* glsl */ `
uniform float uTime;
varying float vFade;
void main() {
  vec3 p = position;
  // two slow crossing swells, like a ruled ledger breathing
  p.y = sin(p.x * 0.45 + uTime * 0.5) * 0.35 + cos(p.z * 0.6 + uTime * 0.35) * 0.3;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float d = -mv.z;
  gl_PointSize = clamp(26.0 / d, 1.0, 4.0);
  vFade = smoothstep(22.0, 6.0, d) * smoothstep(0.0, 4.0, d);
}
`
const frag = /* glsl */ `
uniform vec3 uColor;
varying float vFade;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  if (dot(c, c) > 0.25) discard;
  gl_FragColor = vec4(uColor, vFade * 0.7);
}
`

function Field({ still }: { still: boolean }) {
  const mat = useRef<THREE.ShaderMaterial>(null)
  const geo = useMemo(() => {
    const cols = isPhone() ? 60 : 110, rows = 46, gap = 0.36
    const pos = new Float32Array(cols * rows * 3)
    let k = 0
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        pos[k++] = (i - cols / 2) * gap
        pos[k++] = 0
        pos[k++] = -j * gap
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [])
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uColor: { value: new THREE.Color('#D4B26A') } }), [])

  useFrame((state, dt) => {
    if (!still && mat.current) mat.current.uniforms.uTime.value += dt
    const cam = state.camera
    cam.position.x = THREE.MathUtils.damp(cam.position.x, still ? 0 : fx.pointerX * 0.8, 2, dt)
    cam.lookAt(0, 0, -6)
  })

  return (
    <points geometry={geo}>
      <shaderMaterial ref={mat} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} transparent depthWrite={false} />
    </points>
  )
}

export default function SkillsField({ host }: { host: HTMLElement }) {
  const ref = useRef<HTMLElement>(host)
  const visible = useVisible(ref)
  const still = reducedMotion()
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 2.4, 3], fov: 55 }}
      gl={{ antialias: false, alpha: true }}
      frameloop={still ? 'demand' : visible ? 'always' : 'never'}
    >
      <Field still={still} />
    </Canvas>
  )
}
