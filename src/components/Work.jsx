import { useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { useContent } from '../data/content'
import { isTouch, prefersReducedMotion, scrollToTarget } from '../lib/scroll'
import { openProject } from '../lib/transitions'
import ProjectModal from './ProjectModal'
import { RollText, Scramble } from './ui'

const pad = (n) => String(n).padStart(2, '0')

// One case study as a 3D file folder: a back panel with a tab, the cover tucked inside
// as a sheet, and a front flap. Hover/focus tilts the flap open and slides the sheet up.
function Folder({ project: p, index, total, ui }) {
  const shell = useRef(null)
  const img = useRef(null)
  const video = useRef(null)
  const tilt = useRef(null)

  useGSAP(
    () => {
      if (isTouch || prefersReducedMotion) return
      tilt.current = {
        x: gsap.quickTo(shell.current, 'rotateY', { duration: 0.8, ease: 'power3.out' }),
        y: gsap.quickTo(shell.current, 'rotateX', { duration: 0.8, ease: 'power3.out' }),
      }
    },
    { scope: shell },
  )

  const open = (e) => {
    e.preventDefault()
    openProject(p, img.current)
  }
  // Hover: warm up the hi-res cover and play the motion preview on the sheet.
  const enter = () => {
    const pre = new Image()
    pre.src = p.cover
    if (isTouch || !video.current) return
    video.current.play().catch(() => {})
  }
  const move = (e) => {
    if (!tilt.current) return
    const r = e.currentTarget.getBoundingClientRect()
    tilt.current.x(((e.clientX - r.left) / r.width - 0.5) * 10)
    tilt.current.y(-((e.clientY - r.top) / r.height - 0.5) * 8)
  }
  const leave = () => {
    video.current?.pause()
    tilt.current?.x(0)
    tilt.current?.y(0)
  }

  return (
    <li className="folder-item" style={{ '--folder': p.color }}>
      <a
        href={`/work/${p.slug}`}
        className="folder"
        onClick={open}
        onPointerEnter={enter}
        onPointerMove={move}
        onPointerLeave={leave}
        onFocus={enter}
        onBlur={leave}
        data-cursor={ui.work.cursor}
        aria-label={`${p.title} — ${ui.work.viewCase}`}
      >
        <span ref={shell} className="folder-3d">
          <span className="folder-back" aria-hidden="true">
            <span className="folder-tab">
              <span className="mono folder-num">{pad(index + 1)}</span>
              <span className="folder-name">{p.title}</span>
            </span>
          </span>
          <span className="folder-sheet">
            <img ref={img} className="folder-img" src={p.cardCover} alt="" decoding="async" loading={index < 3 ? 'eager' : 'lazy'} />
            {p.preview && !isTouch && (
              <video
                ref={video}
                className="folder-video"
                src={p.preview}
                muted
                loop
                playsInline
                preload="none"
                aria-hidden="true"
                // Shown only while actually playing, so a loading clip never covers the cover.
                onPlaying={(e) => e.currentTarget.classList.add('is-playing')}
                onPause={(e) => e.currentTarget.classList.remove('is-playing')}
              />
            )}
          </span>
          <span className="folder-front">
            <span className="mono folder-meta">
              <span>
                {pad(index + 1)}/{pad(total)}
              </span>
              <span>
                {p.category} — {p.year}
              </span>
            </span>
            <span className="folder-title">{p.title}</span>
            <span className="folder-tagline">{p.tagline}</span>
            <span className="mono folder-cta" aria-hidden="true">
              {ui.work.viewCase} <span className="folder-cta-arrow">↗</span>
            </span>
          </span>
        </span>
      </a>
    </li>
  )
}

// The case studies as a drawer of folders standing in perspective.
// Each row tips up out of the drawer as it scrolls into view.
function FolderCabinet({ projects, ui }) {
  const root = useRef(null)

  useGSAP(
    () => {
      if (prefersReducedMotion) return
      // Folders start lying back in the drawer and stand up. The untransformed list items
      // are the triggers, so the tilt never skews where each row starts.
      const items = gsap.utils.toArray('.folder-item', root.current)
      const folders = (list) => list.map((li) => li.firstElementChild)
      gsap.set(folders(items), { rotateX: 70, y: 40, opacity: 0, transformOrigin: '50% 100%' })
      ScrollTrigger.batch(items, {
        start: 'top 90%',
        once: true,
        onEnter: (batch) =>
          gsap.to(folders(batch), {
            rotateX: 0,
            y: 0,
            opacity: 1,
            duration: 1.2,
            stagger: 0.09,
            ease: 'expo.out',
            // Flat folders drop their transform so the hover tilt works in a clean 3D context.
            onComplete() {
              gsap.set(this.targets(), { clearProps: 'transform,opacity' })
            },
          }),
      })
    },
    { scope: root, dependencies: [projects.length], revertOnUpdate: true },
  )

  return (
    <ol ref={root} className="folder-cabinet">
      {projects.map((p, i) => (
        <Folder key={p.id} project={p} index={i} total={projects.length} ui={ui} />
      ))}
    </ol>
  )
}

export default function Work() {
  const { projects, archive, profile, ui } = useContent()
  const root = useRef(null)
  const [active, setActive] = useState(null)
  const opener = useRef(null)

  useGSAP(
    () => {
      gsap.fromTo(
        '.work-intro-title .mask > span',
        { yPercent: 110 },
        { yPercent: 0, stagger: 0.1, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.work-head', start: 'top 75%' } },
      )

      gsap.utils.toArray('.archive-row').forEach((row) => {
        gsap.fromTo(
          row,
          { y: 40, opacity: 0 },
          { y: 0, opacity: 1, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: row, start: 'top 92%' } },
        )
      })
    },
    { scope: root },
  )

  const openArchive = (i, el) => {
    opener.current = el
    setActive(i)
  }
  const close = () => {
    setActive(null)
    opener.current?.focus()
  }

  return (
    <section ref={root} id="work" className="work section theme-ink is-sheet">
      <div className="container">
        <div className="work-head">
          <p className="mono">
            <Scramble text={ui.work.label} />
          </p>
          <h2 className="work-intro-title">
            <span className="mask">
              <span>{ui.work.title1}</span>
            </span>
            <span className="mask">
              <span className="accent-italic">{ui.work.title2}</span>
            </span>
          </h2>
          <div className="work-head-side">
            <p className="work-intro-copy">{ui.work.intro}</p>
            <p className="mono work-count">
              {pad(projects.length)} {ui.work.count}
            </p>
          </div>
        </div>

        <FolderCabinet projects={projects} ui={ui} />

        <div className="archive">
          {/* The smaller-projects list only shows when there is something in it. */}
          {archive.length > 0 && <p className="mono archive-label">{ui.work.more}</p>}
          <ul>
            {archive.map((p, i) => (
              <li key={p.id}>
                <button
                  className="archive-row"
                  style={{ '--accent': p.color }}
                  onClick={(e) => openArchive(i, e.currentTarget)}
                  data-cursor={ui.work.cursor}
                >
                  <span className="mono archive-index">{pad(projects.length + i + 1)}</span>
                  <span className="archive-title">{p.title}</span>
                  <span className="mono archive-cat">{p.category}</span>
                  <span className="mono archive-year">{p.year}</span>
                  <span className="archive-arrow" aria-hidden="true">
                    ↗
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {/* Closing band for the work section: the next step, plus a direct line. */}
          <div className="work-outro">
            <div>
              <p className="mono work-outro-label">{ui.work.outroLabel}</p>
              <a
                href="#contact"
                className="work-outro-link"
                onClick={(e) => {
                  e.preventDefault()
                  scrollToTarget('#contact')
                }}
              >
                <RollText>{ui.work.outroLink}</RollText>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
            <div className="work-outro-side">
              {profile.available && (
                <span className="status">
                  <span className="status-dot" /> {profile.availability}
                </span>
              )}
              <a href={`mailto:${profile.email}`} className="work-outro-mail">
                <RollText>{profile.email}</RollText>
              </a>
            </div>
          </div>
        </div>
      </div>

      {active !== null && <ProjectModal project={archive[active]} index={projects.length + active} onClose={close} ui={ui.modal} />}
    </section>
  )
}
