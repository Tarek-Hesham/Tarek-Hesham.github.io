import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useContent } from '../data/content'
import { prefersReducedMotion } from '../lib/scroll'
import { toggleTheme, useTheme } from '../lib/theme'

const CORD = 44 // resting cord length below the shade, px
const MAX_PULL = 90 // rubber-band limit
const THRESHOLD = 38 // pull past this to switch

// A pendant lamp hanging in the top corner. Pull its cord (drag, click, tap,
// Enter or Space) to switch between light (lamp off) and dark (lamp on).
export default function ThemeLamp({ ready = true }) {
  const { ui, dir } = useContent()
  const theme = useTheme()
  const rig = useRef(null)
  const line = useRef(null)
  const bead = useRef(null)
  const state = useRef({ v: 0, dragging: false, moved: false, startY: 0, suppressClick: false })

  const render = () => {
    const { v } = state.current
    line.current?.setAttribute('y2', String(CORD + v))
    bead.current?.setAttribute('transform', `translate(0 ${v})`)
  }

  // The lamp belongs to the top of the page: once the reader scrolls on, it
  // pulls up out of the way so it never hangs over the content.
  const root = useRef(null)
  useEffect(() => {
    // Checked every frame: smooth scrolling does not always fire scroll events.
    let away = null
    const check = () => {
      const next = window.scrollY > window.innerHeight * 0.55
      if (next === away || !root.current) return
      away = next
      root.current.classList.toggle('is-away', next)
    }
    gsap.ticker.add(check)
    return () => gsap.ticker.remove(check)
  }, [])

  // Drop in from the ceiling once the loader opens.
  useEffect(() => {
    if (!ready || !rig.current) return
    if (prefersReducedMotion) return void gsap.set(rig.current, { autoAlpha: 1, yPercent: 0 })
    gsap.fromTo(rig.current, { yPercent: -100, autoAlpha: 1 }, { yPercent: 0, duration: 1.1, delay: 0.9, ease: 'expo.out' })
  }, [ready])

  const release = () => {
    const s = state.current
    gsap.killTweensOf(s)
    if (prefersReducedMotion) {
      s.v = 0
      return render()
    }
    gsap.to(s, { v: 0, duration: 1.3, ease: 'elastic.out(1, 0.28)', onUpdate: render })
  }

  const swing = () => {
    if (prefersReducedMotion || !rig.current) return
    const sign = dir === 'rtl' ? -1 : 1
    gsap.fromTo(
      rig.current,
      { rotation: 6 * sign },
      { rotation: 0, duration: 2.4, ease: 'elastic.out(1, 0.16)', overwrite: 'auto' },
    )
  }

  const fire = () => {
    const box = bead.current?.getBoundingClientRect()
    const origin = box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : undefined
    const next = toggleTheme({ origin })
    if (next === 'dark' && !prefersReducedMotion && rig.current) {
      rig.current.classList.remove('is-flicker')
      void rig.current.offsetWidth
      rig.current.classList.add('is-flicker')
    }
    swing()
  }

  const onPointerDown = (e) => {
    if (e.button !== 0) return
    const s = state.current
    gsap.killTweensOf(s)
    s.dragging = true
    s.moved = false
    s.startY = e.clientY - s.v
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const onPointerMove = (e) => {
    const s = state.current
    if (!s.dragging) return
    const dy = e.clientY - s.startY
    if (Math.abs(dy) > 5) s.moved = true
    s.v = dy > 0 ? MAX_PULL * (1 - Math.exp(-dy / MAX_PULL)) : 0
    render()
  }

  const endDrag = (cancelled) => {
    const s = state.current
    if (!s.dragging) return
    s.dragging = false
    if (s.moved) {
      // Swallow the click that follows this drag (if the browser sends one).
      s.suppressClick = true
      window.setTimeout(() => (s.suppressClick = false), 0)
      if (!cancelled && s.v >= THRESHOLD) fire()
      release()
    }
  }

  // Click, tap and keyboard (Enter/Space) all arrive here; drags are handled above.
  const onClick = () => {
    const s = state.current
    if (s.suppressClick) {
      s.suppressClick = false
      return
    }
    // Switch right away (rapid clicks never get lost), and play a quick tug on the cord.
    fire()
    if (prefersReducedMotion) return
    gsap.killTweensOf(s)
    gsap.to(s, { v: THRESHOLD + 6, duration: 0.14, ease: 'power2.out', onUpdate: render, onComplete: release })
  }

  return (
    <div ref={root} className="theme-lamp" data-theme-state={theme}>
      <div ref={rig} className="lamp-rig" style={{ visibility: 'hidden' }}>
        <div className="lamp-flip">
          <span className="lamp-wire" aria-hidden="true" />
          <span className="lamp-light" aria-hidden="true" />
          <svg className="lamp-body" viewBox="0 0 64 52" width="64" height="52" aria-hidden="true">
            <circle className="lamp-halo" cx="32" cy="43" r="14" />
            <circle className="lamp-bulb" cx="32" cy="42" r="6.5" />
            <rect className="lamp-cap" x="28.5" y="0" width="7" height="8" rx="1.5" />
            <path
              className="lamp-shade"
              d="M24.5 7.5h15c3.2 0 5.4 1.6 6.6 4.6L59 39.6H5L17.9 12.1c1.2-3 3.4-4.6 6.6-4.6z"
            />
            <path className="lamp-shade-shine" d="M22.5 13.5 13 34" />
            <ellipse className="lamp-rim" cx="32" cy="39.6" rx="27" ry="2.6" />
          </svg>
          <button
            type="button"
            className="lamp-cord"
            aria-pressed={theme === 'dark'}
            aria-label={ui.theme.label}
            data-cursor={ui.theme.cursor}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => endDrag(false)}
            onPointerCancel={() => endDrag(true)}
            onLostPointerCapture={() => endDrag(true)}
            onClick={onClick}
          >
            <svg viewBox={`0 0 28 ${CORD + 16}`} width="28" height={CORD + 16} aria-hidden="true">
              <line ref={line} className="lamp-cord-line" x1="14" y1="0" x2="14" y2={CORD} />
              <g ref={bead}>
                <circle className="lamp-bead" cx="14" cy={CORD + 5} r="5" />
                <circle className="lamp-bead-shine" cx="12.4" cy={CORD + 3.4} r="1.4" />
              </g>
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
