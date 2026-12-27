import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { Media, Memory } from './doc/types'
import type { Legacy } from './safe/legacy'

export const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches
export const useLegacy = (l: Legacy) => useSyncExternalStore(l.subscribe, () => l.version)

/** The one kind of button: words, with a line under them that draws itself. */
export function Link({ children, className = '', on, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) {
  return <button type="button" className={`link ${on ? 'is-on' : ''} ${className}`} aria-current={on || undefined} {...p}><span>{children}</span></button>
}
/** And the one that's the thing to do. */
export const Do = ({ children, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" className={`do ${className}`} {...p}>{children}</button>

/** A picture or a film, once it's here. `near`: it's worth fetching. */
export function useUrl(l: Legacy, m: Media | undefined, near = true) {
  const [u, set] = useState<string | null>(null), [failed, fail] = useState(false)
  useEffect(() => {
    if (!m || !near) return
    let on = true
    set(null); fail(false)
    l.url(m).then((x) => on && set(x), () => on && fail(true))
    return () => { on = false }
  }, [l, m?.id, near]) // eslint-disable-line react-hooks/exhaustive-deps
  return [u, failed] as const
}
export function useNear<T extends Element>(margin = '60%') {
  const ref = useRef<T>(null), [near, set] = useState(false)
  useEffect(() => {
    const o = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && (set(true), o.disconnect()), { rootMargin: margin })
    o.observe(ref.current!)
    return () => o.disconnect()
  }, [margin])
  return [ref, near] as const
}

/** Something over everything else. Escape closes it, and what had the keyboard gets it back. */
export function Sheet({ children, close, label, className = '' }: { children: ReactNode; close: () => void; label: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null), shut = useRef(close)
  shut.current = close
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null, el = ref.current!
    // What's behind it is out of reach, however you're reaching
    const behind = [...el.parentElement!.children, ...document.querySelectorAll('.top')].filter((x): x is HTMLElement => x instanceof HTMLElement && !x.contains(el) && !x.classList.contains('sheet') && !x.inert)
    behind.forEach((x) => (x.inert = true))
    el.focus()
    const key = (e: KeyboardEvent) => {
      // (only the top one)
      if ([...document.querySelectorAll('.sheet')].at(-1) !== el) return
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); shut.current() }
      if (e.key === 'Tab') {
        const all = [...el.querySelectorAll<HTMLElement>('button:not(:disabled), [href], input:not([hidden]), textarea, select, audio, video, [tabindex="0"]')].filter((x) => x.offsetParent !== null)
        if (!all.length) return
        const a = document.activeElement
        if (e.shiftKey && (a === all[0] || a === el)) { e.preventDefault(); all.at(-1)!.focus() } else if (!e.shiftKey && a === all.at(-1)) { e.preventDefault(); all[0].focus() }
      }
    }
    addEventListener('keydown', key, true)
    return () => { removeEventListener('keydown', key, true); behind.forEach((x) => (x.inert = false)); was?.focus?.() }
  }, [])
  return <div ref={ref} className={`sheet ${className}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>{children}</div>
}

export const who = (m: Memory) => [m.by.name, m.by.relation].filter(Boolean).join(', ')
export const time = (s = 0) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`
/** Do something that might not work, and say so if it doesn't. */
export function useTry() {
  const [busy, setBusy] = useState(false), [wrong, setWrong] = useState('')
  const go = useCallback(async (f: () => Promise<unknown>) => {
    setBusy(true); setWrong('')
    try { await f(); return true } catch (e) { setWrong(e instanceof Error ? e.message : 'That didn’t work.'); return false } finally { setBusy(false) }
  }, [])
  return { busy, wrong, go, setWrong }
}
export const Wrong = ({ children }: { children: string }) => (children ? <p className="wrong" role="alert">{children}</p> : null)
