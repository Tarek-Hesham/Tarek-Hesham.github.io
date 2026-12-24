import { useRef } from 'react'
import { gsap } from 'gsap'
import { Draggable } from 'gsap/Draggable'
import { useGSAP } from '@gsap/react'
import { useContent } from '../data/content'
import { isTouch, prefersReducedMotion } from '../lib/scroll'
import { SectionLabel } from './ui'

gsap.registerPlugin(Draggable)

const BADGE = {
  en: { kicker: 'Designer ID', tools: ['Figma', 'Blender', 'Claude', 'Framer'], hint: 'Drag me', tap: 'Tap me' },
  ar: { kicker: 'هوية مصمم', tools: ['Figma', 'Blender', 'Claude', 'Framer'], hint: 'اسحبني', tap: 'اضغط عليا' },
}

export default function About() {
  const { about, profile, stats, ui, lang } = useContent()
  const badge = BADGE[lang] ?? BADGE.en
  const root = useRef(null)

  useGSAP(
    () => {
      // Word-by-word light-up, scrubbed with scroll.
      gsap.fromTo(
        '.about-statement .w',
        { opacity: 0.12 },
        {
          opacity: 1,
          stagger: 0.08,
          ease: 'none',
          scrollTrigger: { trigger: '.about-statement', start: 'top 80%', end: 'bottom 45%', scrub: true },
        },
      )

      gsap.utils.toArray('.about-fade').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 60, opacity: 0 },
          { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } },
        )
      })

      const cleanups = []
      // The ID card drops in on its lanyard and swings to rest. It tilts toward
      // the cursor and can be grabbed and swung; it always swings back.
      const hang = root.current.querySelector('.about-badge-hang')
      const card = root.current.querySelector('.about-badge')
      if (hang && card && !prefersReducedMotion) {
        gsap.fromTo(
          hang,
          { yPercent: -70, rotation: -28 },
          {
            yPercent: 0,
            rotation: 0,
            duration: 2.4,
            ease: 'elastic.out(1, 0.32)',
            scrollTrigger: { trigger: hang, start: 'top 85%' },
          },
        )
        if (isTouch) {
          // On touch screens a drag would steal the page's scroll, so a tap
          // swings the card instead, the other way each time.
          let side = 1
          const swing = () => {
            side = -side
            gsap.fromTo(hang, { rotation: 22 * side }, { rotation: 0, duration: 2.2, ease: 'elastic.out(1.1, 0.22)' })
          }
          card.addEventListener('click', swing)
          cleanups.push(() => card.removeEventListener('click', swing))
        } else {
          const [drag] = Draggable.create(hang, {
            type: 'rotation',
            bounds: { minRotation: -45, maxRotation: 45 },
            trigger: card,
            onPress: () => card.classList.add('is-held'),
            onRelease() {
              card.classList.remove('is-held')
              gsap.to(hang, { rotation: 0, duration: 2.2, ease: 'elastic.out(1.1, 0.22)' })
            },
          })
          cleanups.push(() => drag.kill())
          const tiltX = gsap.quickTo(card, 'rotationX', { duration: 0.8, ease: 'power3.out' })
          const tiltY = gsap.quickTo(card, 'rotationY', { duration: 0.8, ease: 'power3.out' })
          const onMove = (e) => {
            const r = card.getBoundingClientRect()
            const x = (e.clientX - r.left) / r.width - 0.5
            const y = (e.clientY - r.top) / r.height - 0.5
            tiltY(x * 22)
            tiltX(y * -18)
            card.style.setProperty('--gx', `${(x + 0.5) * 100}%`)
            card.style.setProperty('--gy', `${(y + 0.5) * 100}%`)
          }
          const onLeave = () => {
            tiltX(0)
            tiltY(0)
          }
          card.addEventListener('pointermove', onMove)
          card.addEventListener('pointerleave', onLeave)
          cleanups.push(() => {
            card.removeEventListener('pointermove', onMove)
            card.removeEventListener('pointerleave', onLeave)
          })
        }
      }

      // Count-up stats.
      gsap.utils.toArray('.stat-value').forEach((el) => {
        const end = Number(el.dataset.value)
        const obj = { v: 0 }
        gsap.to(obj, {
          v: end,
          duration: 2,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 90%' },
          onUpdate: () => (el.textContent = Math.round(obj.v)),
        })
      })
      return () => cleanups.forEach((off) => off())
    },
    { scope: root },
  )

  const initials = `${profile.firstName[0]}${profile.lastName[0]}`

  return (
    <section ref={root} id="about" className="about section">
      <div className="container">
        <SectionLabel index="01">{ui.about.label}</SectionLabel>
        <h2 className="about-statement">
          {about.statement.split(' ').map((w, i) => (
            <span key={i} className="w">
              {w}{' '}
            </span>
          ))}
        </h2>

        <div className="about-grid">
          <div className="about-badge-col">
            <div className="about-badge-hang">
              <span className="about-badge-strap" aria-hidden="true" />
              <figure className="about-badge">
                <span className="about-badge-slot" aria-hidden="true" />
                <div className="about-badge-photo">
                  {profile.portrait ? (
                    <img
                      src={profile.portrait}
                      alt={`${profile.firstName} ${profile.lastName}`}
                      loading="lazy"
                      draggable="false"
                    />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>
                <figcaption className="about-badge-body">
                  <span className="mono about-badge-kicker">{badge.kicker}</span>
                  <span className="about-badge-name">
                    {profile.firstName} {profile.lastName}
                  </span>
                  <span className="mono about-badge-role">{profile.role}</span>
                  <span className="about-badge-tools">
                    {badge.tools.map((t) => (
                      <span key={t} className="mono">
                        {t}
                      </span>
                    ))}
                  </span>
                  <span className="mono about-badge-foot">
                    <span>{profile.location}</span>
                    <span className="about-badge-code" aria-hidden="true" />
                  </span>
                </figcaption>
                <span className="about-badge-glare" aria-hidden="true" />
              </figure>
            </div>
            <span className="mono about-badge-hint" aria-hidden="true">
              {isTouch ? `↻ ${badge.tap}` : `↔ ${badge.hint}`}
            </span>
          </div>

          <div className="about-copy">
            {about.paragraphs.map((p, i) => (
              <p key={i} className="about-fade">
                {p}
              </p>
            ))}
            <dl className="about-details about-fade">
              {about.details.map((d) => (
                <div key={d.label}>
                  <dt className="mono">{d.label}</dt>
                  <dd>{d.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <ul className="stats" aria-label={ui.about.highlights}>
          {stats.map((s) => (
            <li key={s.label} className="stat about-fade">
              <p className="stat-number">
                <span className="stat-value" data-value={s.value}>
                  {s.value}
                </span>
                <span className="stat-suffix">{s.suffix}</span>
              </p>
              <p className="mono stat-label">{s.label}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
