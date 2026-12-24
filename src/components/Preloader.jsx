import { lazy, Suspense, useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { useContent } from '../data/content'
import { prefersReducedMotion } from '../lib/scroll'
import { splash } from '../lib/splash'

const SplashOrbit = lazy(() => import('../three/SplashOrbit'))

// Loading screen as a fighting-game player select. The character slides in
// over a slash of colour and speed lines, the name slams in, the bar fills as
// the page loads, and the tools burst out from behind the character and circle
// him. At 100 the screen asks to PRESS START, flashes, and breaks into slanted panels that fly apart to
// open the site, where the same character is waiting.
const COPY = {
  en: {
    loading: 'Loading portfolio',
    start: 'Press start',
  },
  ar: {
    loading: 'جاري تحميل البورتفوليو',
    start: 'اضغط ابدأ',
  },
}

export default function Preloader({ onReveal, onComplete }) {
  const { profile, ui, lang } = useContent()
  const root = useRef(null)
  const count = useRef(null)
  const t = COPY[lang] ?? COPY.en

  useGSAP(
    () => {
      const el = root.current
      const counter = { v: 0 }
      const paint = (v) => {
        if (count.current) count.current.textContent = `${String(Math.round(v)).padStart(3, '0')}%`
      }

      if (prefersReducedMotion) {
        gsap
          .timeline({ onComplete })
          .to(counter, { v: 100, duration: 0.4, onUpdate: () => paint(counter.v) })
          .call(onReveal)
          .to(el, { autoAlpha: 0, duration: 0.4 })
        return
      }

      const dir = document.documentElement.dir === 'rtl' ? -1 : 1
      const tl = gsap.timeline()
      tl.fromTo('.pl-lines', { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0)
        .fromTo('.pl-slash', { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: 'expo.out' }, 0.05)
        .fromTo(
          '.pl-char',
          { xPercent: 30 * dir, autoAlpha: 0, filter: 'blur(14px) brightness(2)' },
          { xPercent: 0, autoAlpha: 1, filter: 'blur(0px) brightness(1)', duration: 1, ease: 'expo.out' },
          0.2,
        )
        // The name slams in, one word after the other, and the screen shakes.
        .fromTo(splash, { appear: 0, out: 0 }, { appear: 1, duration: 1.6, ease: 'none' }, 0.45)
        .fromTo(
          '.pl-name > span',
          { scale: 2.6, autoAlpha: 0 },
          { scale: 1, autoAlpha: 1, duration: 0.42, ease: 'power4.in', stagger: 0.16 },
          0.45,
        )
        .fromTo('.pl-game-shake', { x: 0 }, { x: 10, duration: 0.05, yoyo: true, repeat: 5, ease: 'none' }, 0.87)
      tl.to(counter, { v: 100, duration: 2.3, ease: 'power1.inOut', onUpdate: () => paint(counter.v) }, 0.1)
        .fromTo('.pl-xp-fill', { scaleX: 0 }, { scaleX: 1, duration: 2.3, ease: 'power1.inOut' }, 0.1)
        // PRESS START blinks, then a flash and the screen breaks open.
        .set('.pl-load', { autoAlpha: 0 }, 2.45)
        .fromTo(
          '.pl-start',
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.01, yoyo: true, repeat: 3, repeatDelay: 0.14 },
          2.45,
        )
        .set('.pl-start', { autoAlpha: 0 }, 3.05)
        .fromTo('.pl-flash', { opacity: 0 }, { opacity: 1, duration: 0.06, yoyo: true, repeat: 1 }, 3.05)
        .add(() => onReveal(), 3.15)
        // The screen breaks into slanted panels that fly apart.
        .to(splash, { out: 1, duration: 0.6, ease: 'power3.in' }, 3.15)
        .to('.pl-game-shake', { scale: 1.15, autoAlpha: 0, duration: 0.45, ease: 'power2.in' }, 3.15)
        .to(
          '.pl-shard',
          { yPercent: (i) => (i % 2 ? 120 : -120), duration: 0.8, ease: 'power3.in', stagger: 0.05 },
          3.2,
        )
        .add(() => onComplete(), 4.1)

      // While it waits: the lines rush past and the character breathes.
      gsap.to('.pl-lines', { backgroundPositionX: `${-600 * dir}px`, duration: 1.4, ease: 'none', repeat: -1 })
      gsap.to('.pl-char-float', { y: -8, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 })
    },
    { scope: root },
  )

  return (
    <div ref={root} className="preloader pl-game" role="status" aria-label={ui.loading}>
      {/* The backdrop is cut into four slanted panels that fly apart at the end. */}
      <div className="pl-shards" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="pl-shard" style={{ '--i': i }} />
        ))}
      </div>
      <div className="pl-game-shake" aria-hidden="true">
        <div className="pl-lines" />
        <div className="pl-slash" />
        <Suspense fallback={null}>
          <SplashOrbit layer="back" />
        </Suspense>
        {(profile.playerPhoto ?? profile.heroPhoto) && (
          <div className="pl-char-float">
            <img className="pl-char" src={profile.playerPhoto ?? profile.heroPhoto} alt="" decoding="async" />
          </div>
        )}

        <Suspense fallback={null}>
          <SplashOrbit layer="front" />
        </Suspense>
        <div className="pl-panel">
          <p className="pl-name">
            <span>{profile.firstName}</span>
            <span>{profile.lastName}</span>
          </p>
        </div>

        <div className="pl-xp">
          <span className="pl-xp-fill" />
        </div>
        <p className="pl-load mono">
          <span>{t.loading}</span>
          <span ref={count} className="pl-count">
            000%
          </span>
        </p>
        <p className="pl-start">{t.start}</p>
      </div>
      <div className="pl-flash" aria-hidden="true" />
    </div>
  )
}
