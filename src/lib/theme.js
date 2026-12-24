import { useSyncExternalStore } from 'react'

// Site-wide light/dark theme. The inline script in index.html sets
// <html data-theme> before first paint; this module owns every change after.
const KEY = 'theme'
const META = { light: '#f3efe8', dark: '#121110' }
const listeners = new Set()
const root = () => document.documentElement
// The theme we are switching to while a view transition is still preparing.
let target = null

export const getTheme = () => (root().dataset.theme === 'dark' ? 'dark' : 'light')

export function subscribeTheme(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function apply(theme) {
  target = null
  root().dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META[theme])
  listeners.forEach((fn) => fn(theme))
}

function stored() {
  try {
    const t = localStorage.getItem(KEY)
    return t === 'dark' || t === 'light' ? t : null
  } catch {
    return null
  }
}

/**
 * Switch theme. `origin` ({x, y} in viewport px) grows a circular reveal from
 * that point where the View Transitions API exists; otherwise colours cross-fade.
 */
export function setTheme(theme, { origin, instant = false } = {}) {
  if (theme === (target ?? getTheme())) return
  target = theme
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    /* storage unavailable */
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (instant || reduced) return apply(theme)

  if (document.startViewTransition && origin) {
    const { x, y } = origin
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    root().classList.add('theme-vt')
    const vt = document.startViewTransition(() => apply(theme))
    vt.ready
      .then(() => {
        root().animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 750, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
        )
      })
      .catch(() => {})
    vt.finished.finally(() => root().classList.remove('theme-vt'))
    return
  }

  // Fallback: a short global colour transition.
  root().classList.add('theme-fade')
  apply(theme)
  window.setTimeout(() => root().classList.remove('theme-fade'), 650)
}

export function toggleTheme(opts) {
  const next = (target ?? getTheme()) === 'dark' ? 'light' : 'dark'
  setTheme(next, opts)
  return next
}

// With no saved choice, keep following the OS setting.
if (typeof window !== 'undefined') {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', (e) => {
    if (!stored()) apply(e.matches ? 'dark' : 'light')
  })
}

export const useTheme = () => useSyncExternalStore(subscribeTheme, getTheme, () => 'light')
