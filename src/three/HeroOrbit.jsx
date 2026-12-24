import { useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ICONS } from './ToolIcons'
import { Studio } from './Scene'
import { orbit } from '../lib/orbit'

// The tools of the trade fly out of the laptop on the character's desk, one
// after another, arc to their places around him and float there, leaning away
// from the cursor. The hero draws this twice: a canvas behind the character
// holds the icons that settle behind his shoulders, one in front holds the rest.
// [tool, x, y (fractions of the stage), behind the character, depth, size]
const TOOLS = [
  ['figma', 0.16, 0.5, false, 1.2, 1],
  ['claude', 0.86, 0.4, false, 1.1, 1.05],
  ['blender', 0.08, 0.74, false, 1.4, 1],
  ['framer', 0.94, 0.62, false, 1.3, 0.95],
  ['ps', 0.34, 0.4, true, 0.6, 0.8],
  ['ai', 0.64, 0.36, true, 0.6, 0.8],
  ['cursor', 0.24, 0.9, false, 1.5, 0.9],
  ['pen', 0.92, 0.88, false, 1.5, 0.9],
]
// Where the laptop's screen sits in the hero picture: the tools fly out of it.
const PHONE = [0.78, 0.48]

const easeOut = (t) => 1 - Math.pow(1 - t, 3)
const back = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2)

function Tools({ layer }) {
  const items = useRef([])
  const phone = useRef({ x: 0.56, y: 0.7, n: 0 })
  const { viewport, size, gl } = useThree()

  useFrame((state) => {
    const W = viewport.width
    const H = viewport.height
    const narrow = size.width < 900
    const px = W / size.width
    const iconPx = narrow ? 58 : THREE.MathUtils.clamp(size.width * 0.07, 84, 124)
    const dir = document.documentElement.dir === 'rtl' ? -1 : 1
    const t = state.clock.elapsedTime

    // Find the phone on screen now and then: the picture rises in and drifts.
    if (phone.current.n++ % 15 === 0) {
      const img = document.querySelector('.hero-photo')
      if (img) {
        const c = gl.domElement.getBoundingClientRect()
        const r = img.getBoundingClientRect()
        if (r.width && c.width) {
          phone.current.x = (r.left + r.width * PHONE[0] - c.left) / c.width
          phone.current.y = (r.top + r.height * PHONE[1] - c.top) / c.height
        }
      }
    }
    const toWorld = (fx, fy) => [(fx - 0.5) * W, (0.5 - fy) * H]
    const [sx, sy] = toWorld(phone.current.x, phone.current.y)

    items.current.forEach((g, i) => {
      if (!g) return
      const [, hx, hy, behind, depth, s] = TOOLS[i]
      const fx = narrow ? 0.5 + (hx - 0.5) * 0.92 : hx
      const [tx, ty] = toWorld(dir === 1 ? fx : 1 - fx, hy)
      const k = THREE.MathUtils.clamp(orbit.appear * 2.2 - i * 0.16, 0, 1)
      // Fly out in front of the body; tuck behind only once landed.
      const inFront = !behind || k < 0.92
      g.visible = k > 0 && (layer === 'front' ? inFront : !inFront)
      if (!g.visible) return
      const e = easeOut(k)
      // An arc that rises above the straight line from the phone to home.
      const cx = (sx + tx) / 2
      const cy = Math.max(sy, ty) + H * 0.22
      const u = 1 - e
      const bx = u * u * sx + 2 * u * e * cx + e * e * tx
      const by = u * u * sy + 2 * u * e * cy + e * e * ty
      const bob = Math.sin(t * 0.9 + i * 1.3) * H * 0.012 * e
      g.position.set(
        bx - orbit.px * 0.18 * depth * e,
        by + bob + orbit.py * 0.12 * depth * e,
        behind ? -1 : depth * 0.6,
      )
      g.scale.setScalar(((iconPx * px) / 1.3) * s * (0.15 + 0.85 * back(Math.min(1, k * 1.15))))
      g.rotation.set(
        0.15 + Math.cos(t * 0.6 + i) * 0.12 + orbit.py * 0.25,
        (1 - e) * 7 + Math.sin(t * 0.7 + i * 1.7) * 0.4 + orbit.px * 0.45,
        (1 - e) * 1.5 + Math.sin(t * 0.5 + i) * 0.08,
      )
    })
  })

  return TOOLS.map(([type], i) => {
    const Icon = ICONS[type]
    return (
      <group key={type} ref={(el) => (items.current[i] = el)} scale={0}>
        <Icon />
      </group>
    )
  })
}

export default function HeroOrbit({ layer }) {
  return (
    <Canvas
      className={`hero-orbit hero-orbit-${layer}`}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 10], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 6, 6]} intensity={1.3} />
      <Studio />
      <Tools layer={layer} />
    </Canvas>
  )
}
