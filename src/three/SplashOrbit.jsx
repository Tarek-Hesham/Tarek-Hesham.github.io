import { useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ICONS } from './ToolIcons'
import { Studio } from './Scene'
import { splash } from '../lib/splash'

// On the loading screen the tools burst out from behind the character and
// circle him on a tilted ring, passing behind and in front of him, then scatter
// outwards as the screen breaks. Drawn twice, like the hero: one canvas behind
// the character holds the far half of the ring, one in front the near half.
const TOOLS = ['figma', 'claude', 'blender', 'framer', 'ps', 'ai', 'pen', 'cursor']
const backOut = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2)

function Ring({ layer }) {
  const items = useRef([])
  const box = useRef({ x: 0.3, y: 0.55, w: 0.4, h: 0.8, n: 0 })
  const { viewport, size, gl } = useThree()

  useFrame((state) => {
    const W = viewport.width
    const H = viewport.height
    const px = W / size.width
    const t = state.clock.elapsedTime
    if (box.current.n++ % 15 === 0) {
      const img = document.querySelector('.pl-char')
      if (img) {
        const c = gl.domElement.getBoundingClientRect()
        const r = img.getBoundingClientRect()
        if (r.width && c.width) {
          box.current.x = (r.left + r.width / 2 - c.left) / c.width
          box.current.y = (r.top + r.height * 0.42 - c.top) / c.height
          box.current.w = r.width / c.width
        }
      }
    }
    const cx = (box.current.x - 0.5) * W
    const cy = (0.5 - box.current.y) * H
    const narrow = size.width < 760
    const rx = Math.min(box.current.w * W * (narrow ? 0.5 : 0.72), W * 0.42)
    const ry = rx * 0.22
    const iconPx = narrow ? 52 : THREE.MathUtils.clamp(size.width * 0.06, 70, 110)
    const n = TOOLS.length
    items.current.forEach((g, i) => {
      if (!g) return
      const k = THREE.MathUtils.clamp(splash.appear * 1.6 - i * 0.07, 0, 1)
      const a = t * 0.55 + (i / n) * Math.PI * 2
      const s = Math.sin(a)
      const c = Math.cos(a)
      g.visible = k > 0 && (layer === 'front' ? s > 0 : s <= 0)
      if (!g.visible) return
      // Out from the middle, then flung far away as the screen breaks.
      const spread = backOut(k) * (1 + splash.out * 3)
      const front = (s + 1) / 2
      g.position.set(cx + rx * c * spread, cy - ry * s * spread + 0.12 * rx * c, s * 1.5)
      g.scale.setScalar(((iconPx * px) / 1.3) * (0.6 + front * 0.5) * Math.min(1, k * 1.4))
      g.rotation.set(0.2 + Math.cos(t + i) * 0.15, -c * 0.8 + t * 0.6 + i, Math.sin(t * 0.7 + i) * 0.1)
    })
  })

  return TOOLS.map((type, i) => {
    const Icon = ICONS[type]
    return (
      <group key={type} ref={(el) => (items.current[i] = el)} scale={0}>
        <Icon />
      </group>
    )
  })
}

export default function SplashOrbit({ layer }) {
  return (
    <Canvas
      className={`pl-orbit pl-orbit-${layer}`}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 10], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.4} />
      <directionalLight position={[4, 6, 6]} intensity={1.4} />
      <Studio />
      <Ring layer={layer} />
    </Canvas>
  )
}
