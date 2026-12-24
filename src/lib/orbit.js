import { gsap } from 'gsap'
import { prefersReducedMotion } from './scroll'

// Shared by the two hero canvases (one behind the character, one in front):
// how far the tool icons have flown out of the phone, and where the cursor is.
export const orbit = { appear: 0, px: 0, py: 0 }

export function startOrbit() {
  if (prefersReducedMotion) {
    orbit.appear = 1
    return
  }
  gsap.fromTo(orbit, { appear: 0 }, { appear: 1, duration: 2.6, ease: 'none', overwrite: true })
}

export function resetOrbit() {
  gsap.killTweensOf(orbit)
  orbit.appear = 0
}

// The icons lean away from the cursor, each by its own depth.
export function bindOrbit() {
  if (prefersReducedMotion) return () => {}
  const onMove = (e) => {
    orbit.px = (e.clientX / window.innerWidth) * 2 - 1
    orbit.py = (e.clientY / window.innerHeight) * 2 - 1
  }
  window.addEventListener('pointermove', onMove)
  return () => window.removeEventListener('pointermove', onMove)
}
