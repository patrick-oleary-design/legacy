import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react'
import { CALM } from '../ui'
/** Going along a long line: the wheel, a drag, a swipe, the arrow keys. From The Quiet Places’ Photo Journal. */
export const STAND = 0.5
type Box = { x0: number; x1: number; y0: number; y1: number; words?: boolean }
export interface Now { pos: number; target: number; mine: boolean; speed: number; pull: number; photos: Box[]; names: Box[]; marks: number[]; ends: { x: number; w: number }[]; end: { x: number; w: number } }
export interface Strip { by: (px: number) => void; to: (px: number, pull?: number) => void; toChapter: (i: number) => void; now: Now }
export function useStrip(ref: RefObject<HTMLDivElement | null>, live: boolean, again: unknown, told: (chapter: number, through: number) => void): Strip {
  const now = useRef<Now>({ pos: 0, target: 0, speed: 0, mine: false, pull: 7, photos: [], names: [], marks: [], ends: [], end: { x: 1e9, w: 1 } }), tell = useRef(told), on = useRef(live)
  tell.current = told; on.current = live
  const to = useCallback((px: number, pull = 7) => { const n = now.current, el = ref.current; if (!el) return; n.target = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, px)); n.pull = pull; n.mine = true }, [ref])
  useEffect(() => {
    const el = ref.current!, n = now.current
    const measure = () => {
      if (!el.offsetWidth) return
      const x0 = el.getBoundingClientRect().left - el.scrollLeft, box = (e: Element) => { const b = e.getBoundingClientRect(); return { x0: b.left - x0, x1: b.right - x0, y0: b.top, y1: b.bottom } }
      n.ends = [...el.querySelectorAll('[data-chapter]')].map(box).map((b) => ({ x: b.x0, w: b.x1 - b.x0 }))
      n.photos = [...el.querySelectorAll('[data-over]')].map(box)
      // (a name's box, but only as tall as its letters)
      n.names = [...el.querySelectorAll<HTMLElement>('.chapter h2')].map((e) => { const b = box(e), h = parseFloat(getComputedStyle(e).fontSize); return { ...b, y0: b.y0 - h * 0.72, y1: b.y0 + h * 0.02, words: true } })
      n.marks = [...el.querySelectorAll('[data-memory]')].map(box).map((b) => b.x0 + Math.min(120, (b.x1 - b.x0) * 0.3))
      const e = el.querySelector('[data-end]')
      if (e) { const b = box(e); n.end = { x: b.x0, w: b.x1 - b.x0 } }
    }
    measure()
    const later = setTimeout(measure, 600), seen = new ResizeObserver(measure)
    seen.observe(el.firstElementChild!)
    void document.fonts?.ready.then(measure)
    return () => { clearTimeout(later); seen.disconnect() }
  }, [ref, again])
  useEffect(() => {
    const el = ref.current!, n = now.current
    const wheel = (e: WheelEvent) => { if (e.ctrlKey) return; e.preventDefault(); const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 32 : 1); to((n.mine ? n.target : n.pos) + d * 1.15, 9) }
    let from: { x: number; pos: number; far: boolean } | null = null
    const down = (e: PointerEvent) => { if (e.pointerType !== 'touch' && e.button === 0) from = { x: e.clientX, pos: n.pos, far: false } }
    const move = (e: PointerEvent) => { if (!from) return; const d = e.clientX - from.x; if (!from.far && Math.abs(d) < 7) return; from.far = true; el.classList.add('is-dragged'); to(from.pos - d * 1.15, 16) }
    const up = () => { if (from?.far) setTimeout(() => el.classList.remove('is-dragged'), 0); from = null }
    const click = (e: MouseEvent) => { if (el.classList.contains('is-dragged')) { e.preventDefault(); e.stopPropagation() } }
    const scroll = () => { if (Math.abs(el.scrollLeft - n.pos) > 2.5) { n.pos = n.target = el.scrollLeft; n.mine = false } }
    el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); el.addEventListener('click', click, true); el.addEventListener('scroll', scroll, { passive: true })
    let raf = 0, last = performance.now(), was = n.pos
    const step = (t: number) => {
      raf = requestAnimationFrame(step)
      const dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000))
      last = t
      if (!on.current) { n.speed = 0; return }
      if (n.mine) { n.pos += (n.target - n.pos) * (CALM ? 1 : 1 - Math.exp(-dt * n.pull)); if (Math.abs(n.target - n.pos) < 0.4) { n.pos = n.target; n.mine = false } el.scrollLeft = n.pos } else n.pos = el.scrollLeft
      n.speed += ((n.pos - was) / dt - n.speed) * (1 - Math.exp(-dt * 12)); was = n.pos
      const x = n.pos + el.clientWidth * STAND
      let i = 0
      n.ends.forEach((s, k) => { if (x >= s.x) i = k })
      const s = n.ends[i]
      if (s) tell.current(i, Math.max(0, Math.min(1, (x - s.x) / s.w)))
    }
    raf = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(raf); el.removeEventListener('wheel', wheel); el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); el.removeEventListener('click', click, true); el.removeEventListener('scroll', scroll) }
  }, [ref, to])
  return useMemo(() => ({ by: (px) => to((now.current.mine ? now.current.target : now.current.pos) + px, 5), to: (px, p = 3.4) => to(px, p), toChapter: (i) => to((now.current.ends[i]?.x ?? 0) - (ref.current?.clientWidth ?? 0) * (i ? 0.12 : 1), 3.4), now: now.current }), [to, ref])
}
