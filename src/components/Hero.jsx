import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { useContent } from '../data/content'
import { isTouch, scrollToTarget } from '../lib/scroll'
import { splitGlyphs } from '../lib/text'
import { Magnetic, RollText } from './ui'
import HeroContours from './HeroContours'
import { bindOrbit, resetOrbit, startOrbit } from '../lib/orbit'
import { handoff } from '../lib/handoff'

const HeroOrbit = lazy(() => import('../three/HeroOrbit'))

// The first intro plays after the preloader; later ones (coming back from a
// case study) wait for the curtain to start lifting.
let introPlayed = false

function Glyphs({ text }) {
  return splitGlyphs(text).map((c, i) => (
    <span key={i} className="hero-char-mask">
      <span className="hero-char">{c}</span>
    </span>
  ))
}

// The portrait stands behind the name, with two coloured echoes of its
// silhouette behind it. The figure drifts and turns a little with the cursor
// while the echoes split apart the other way, and a band of light sweeps across
// it as it arrives and whenever the cursor comes back to the hero.
function HeroFigure({ src }) {
  const wrap = useRef(null)

  useEffect(() => {
    const el = wrap.current
    if (!el || isTouch || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const fig = el.querySelector('.hero-figure')
    const hero = el.closest('.hero')
    const moveX = gsap.quickTo(fig, 'x', { duration: 1.2, ease: 'power3.out' })
    const moveY = gsap.quickTo(fig, 'y', { duration: 1.2, ease: 'power3.out' })
    const turn = gsap.quickTo(fig, 'rotateY', { duration: 1.2, ease: 'power3.out' })
    const echoes = gsap.utils.toArray('.hero-echo', el).map((e, i) => ({
      k: i === 0 ? 1 : -1,
      x: gsap.quickTo(e, 'xPercent', { duration: 1.6, ease: 'power3.out' }),
      y: gsap.quickTo(e, 'yPercent', { duration: 1.6, ease: 'power3.out' }),
    }))
    const onMove = (e) => {
      const x = e.clientX / window.innerWidth - 0.5
      const y = e.clientY / window.innerHeight - 0.5
      moveX(x * -22)
      moveY(y * -12)
      turn(x * 7)
      echoes.forEach((m) => {
        m.x(x * 9 * m.k)
        m.y(y * 3 * m.k)
      })
    }
    let last = 0
    const onEnter = () => {
      const now = performance.now()
      if (now - last < 2500) return
      last = now
      gsap.fromTo(
        el.querySelector('.hero-figure-shine'),
        { '--shine': '-40%' },
        { '--shine': '140%', duration: 1.4, ease: 'power2.inOut' },
      )
    }
    window.addEventListener('pointermove', onMove)
    hero?.addEventListener('pointerenter', onEnter)
    return () => {
      window.removeEventListener('pointermove', onMove)
      hero?.removeEventListener('pointerenter', onEnter)
    }
  }, [])

  return (
    <span ref={wrap} className="hero-photo-wrap" style={{ '--src': `url(${src})` }} aria-hidden="true">
      <span className="hero-echo hero-echo-1" />
      <span className="hero-echo hero-echo-2" />
      <span className="hero-figure">
        <img className="hero-photo" src={src} alt="" decoding="async" />
        <span className="hero-figure-shine" />
      </span>
    </span>
  )
}

function LocalTime({ timezone, lang }) {
  const [time, setTime] = useState('')
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: timezone,
    })
    const update = () => setTime(fmt.format(new Date()))
    update()
    const id = setInterval(update, 15000)
    return () => clearInterval(id)
  }, [timezone, lang])
  return <span>{time}</span>
}

export default function Hero({ ready }) {
  const { profile, ui, lang } = useContent()
  const root = useRef(null)

  useEffect(() => bindOrbit(root.current), [])
  useEffect(() => {
    if (!ready) resetOrbit()
  }, [ready])

  // Intro, once the preloader lifts.
  useGSAP(
    () => {
      if (!ready) {
        gsap.set('.hero-char', { yPercent: 115, rotate: 6 })
        gsap.set('.hero-reveal', { opacity: 0 })
        gsap.set('.hero-line', { scaleX: 0 })
        gsap.set('.hero-photo-wrap', { y: 140, autoAlpha: 0 })
        gsap.set('.hero-photo', {
          clipPath: 'inset(100% 0% 0% 0%)',
          scale: 1.08,
        })
        gsap.set('.hero-echo', { autoAlpha: 0 })
        return
      }
      const delay = introPlayed ? 1.1 : 0
      introPlayed = true
      gsap
        .timeline({ delay, defaults: { ease: 'expo.out' } })
        .fromTo('.hero-char', { yPercent: 115, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 1.6, stagger: 0.045 })
        .fromTo(
          '.hero-reveal',
          { yPercent: 100, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 1.2, stagger: 0.08 },
          0.5,
        )
        .fromTo('.hero-line', { scaleX: 0 }, { scaleX: 1, duration: 1.4 }, 0.6)
        // The portrait rises and unveils from the bottom up, then light sweeps across it.
        .fromTo(
          '.hero-photo-wrap',
          { y: 140, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 1.8, ease: 'power3.out' },
          0.1,
        )
        .fromTo(
          '.hero-photo',
          { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.08 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            scale: 1,
            duration: 1.9,
            ease: 'expo.out',
          },
          0.2,
        )
        // The echoes burst out of the figure and settle as a thin split either side.
        .fromTo(
          '.hero-echo-1',
          { x: 0, autoAlpha: 0, scale: 1 },
          {
            keyframes: [
              { x: -150, autoAlpha: 1, scale: 1.06, duration: 0.5, ease: 'power3.out' },
              { x: -9, scale: 1, duration: 1.4, ease: 'elastic.out(1, 0.6)' },
            ],
          },
          0.9,
        )
        .fromTo(
          '.hero-echo-2',
          { x: 0, autoAlpha: 0, scale: 1 },
          {
            keyframes: [
              { x: 150, autoAlpha: 1, scale: 1.06, duration: 0.5, ease: 'power3.out' },
              { x: 9, scale: 1, duration: 1.4, ease: 'elastic.out(1, 0.6)' },
            ],
          },
          0.95,
        )
        .fromTo(
          '.hero-figure-shine',
          { '--shine': '-40%' },
          { '--shine': '140%', duration: 1.6, ease: 'power2.inOut' },
          1.1,
        )
        // The tools grow in and start circling, once the loading screen's
        // frames have folded away.
        .add(() => {
          handoff.floats = false
          startOrbit()
        }, 1.3)
    },
    { scope: root, dependencies: [ready] },
  )

  // Scroll-out parallax + letters that jump when the cursor touches them.
  useGSAP(
    (ctx, contextSafe) => {
      const st = {
        trigger: root.current,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      }
      const dir = document.documentElement.dir === 'rtl' ? -1 : 1
      gsap.to('.hero-title-1', {
        xPercent: -14 * dir,
        ease: 'none',
        scrollTrigger: st,
      })
      gsap.to('.hero-title-2', {
        xPercent: 10 * dir,
        ease: 'none',
        scrollTrigger: st,
      })
      // The name is blended with what is behind it, so it can't fade or sit in a
      // transformed parent: only the small print fades out.
      gsap.to(['.hero-top', '.hero-line', '.hero-bottom'], {
        yPercent: 40,
        opacity: 0,
        ease: 'none',
        scrollTrigger: st,
      })
      gsap.to('.hero-photo-wrap', {
        yPercent: 12,
        scale: 1.04,
        ease: 'none',
        scrollTrigger: st,
      })

      if (isTouch) return
      const masks = gsap.utils.toArray('.hero-char-mask', root.current)
      const handlers = masks.map((mask) => {
        const glyph = mask.firstElementChild
        const onEnter = contextSafe(() => {
          if (gsap.isTweening(glyph)) return
          gsap
            .timeline()
            .to(glyph, {
              yPercent: -22,
              scaleY: 1.08,
              duration: 0.25,
              ease: 'power2.out',
            })
            .to(glyph, {
              yPercent: 0,
              scaleY: 1,
              duration: 0.9,
              ease: 'elastic.out(1, 0.35)',
            })
        })
        mask.addEventListener('pointerenter', onEnter)
        return () => mask.removeEventListener('pointerenter', onEnter)
      })
      return () => handlers.forEach((off) => off())
    },
    { scope: root },
  )

  return (
    <section ref={root} id="top" className="hero">
      <HeroContours />
      <div className="hero-stage">
        <Suspense fallback={null}>
          <HeroOrbit layer="back" />
        </Suspense>
        {profile.heroPhoto && <HeroFigure src={profile.heroPhoto} />}
        <Suspense fallback={null}>
          <HeroOrbit layer="front" />
        </Suspense>
      </div>
      <div className="hero-inner container">
        <div className="hero-head">
          <div className="hero-top">
            <p className="mono hero-reveal">
              {ui.hero.portfolio} ©{new Date().getFullYear()}
            </p>
            <p className="mono hero-reveal">
              {profile.location} — <LocalTime timezone={profile.timezone} lang={lang} />
            </p>
          </div>

          <h1 className="hero-title" aria-label={`${profile.firstName} ${profile.lastName}`}>
            <span className="hero-title-1" aria-hidden="true">
              <Glyphs text={profile.firstName} />
            </span>
            <span className="hero-title-2" aria-hidden="true">
              <Glyphs text={profile.lastName} />
            </span>
          </h1>
        </div>

        <div className="hero-line" />

        <div className="hero-bottom">
          <div className="hero-role">
            <p className="mono hero-reveal">{ui.hero.roleLabel}</p>
            <p className="hero-reveal hero-role-text">{profile.role}</p>
            <p className="hero-reveal hero-role-detail">{profile.roleDetail}</p>
          </div>
          <p className="hero-tagline hero-reveal">{profile.tagline}</p>
          <div className="hero-actions hero-reveal">
            <div className="hero-status">
              {profile.available && (
                <span className="status">
                  <span className="status-dot" /> {profile.availability}
                </span>
              )}
              {profile.cv && (
                <a href={profile.cv} className="hero-cv" download>
                  <RollText>{ui.hero.downloadCv}</RollText>
                </a>
              )}
            </div>
            <Magnetic>
              <a
                href="#work"
                className="btn btn-circle"
                data-cursor={ui.hero.cursor}
                onClick={(e) => {
                  e.preventDefault()
                  scrollToTarget('#work')
                }}
              >
                <RollText>{ui.hero.viewWork}</RollText>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path d="M12 4v16m0 0-6-6m6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              </a>
            </Magnetic>
          </div>
        </div>
      </div>
      <div className="hero-scroll mono" aria-hidden="true">
        <span>{ui.hero.scroll}</span>
        <span className="hero-scroll-line" />
      </div>
    </section>
  )
}
