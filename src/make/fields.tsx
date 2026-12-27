import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { EVERYONE, type Legacy } from '../safe/legacy'
import { draw, grainsFor, makeFigure, MOST } from '../dust/figure'
import type { Shape } from '../doc/types'
import { CALM } from '../ui'

export function Field({ label, note, value, set, big, lines, ...p }: { label: string; note?: string; value: string; set: (s: string) => void; big?: boolean; lines?: number } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const id = useId(), ref = useRef<HTMLTextAreaElement>(null)
  // (as tall as what's in it)
  useEffect(() => { const e = ref.current; if (e) { e.style.height = 'auto'; e.style.height = `${e.scrollHeight + 2}px` } }, [value])
  return <div className={`field ${big ? 'is-big' : ''}`}><label htmlFor={id}>{label}</label>{lines ? <textarea id={id} ref={ref} rows={lines} value={value} onChange={(e) => set(e.target.value)} placeholder={p.placeholder} autoFocus={p.autoFocus} maxLength={20000} /> : <input id={id} type="text" autoComplete="off" maxLength={300} value={value} onChange={(e) => set(e.target.value)} {...p} />}{note && <p className="small">{note}</p>}</div>
}
/** One of a few, or some of a few. */
export function Choose<T extends string>({ label, of, value, set, many }: { label: string; of: { id: T; name: ReactNode }[]; value: T[]; set: (v: T[]) => void; many?: boolean }) {
  const name = useId()
  return <fieldset className="choose"><legend>{label}</legend><div>{of.map((o) => <label key={o.id} className={value.includes(o.id) ? 'is-on' : ''}><input type={many ? 'checkbox' : 'radio'} name={name} checked={value.includes(o.id)} onChange={() => set(many ? (value.includes(o.id) ? value.filter((x) => x !== o.id) : [...value, o.id]) : [o.id])} /><span>{o.name}</span></label>)}</div></fieldset>
}

/** Who it's for. The people are what matters, so it says who that is, in words, every time it changes. */
export function Audience({ l, value, set, people }: { l: Legacy; value: string[]; set: (c: string[]) => void; /** Who has which circles, if we're allowed to know. */ people?: { name: string; circles: string[]; me: boolean }[] }) {
  const circles = l.circles.filter((c) => c.id !== EVERYONE), all = value.includes(EVERYONE), name = useId()
  const reach = people?.filter((p) => !p.me && p.circles.some((c) => value.includes(c))).map((p) => p.name)
  const row = (on: boolean, pick: () => void, title: string, under: string, type = 'radio') => <label className={`who ${on ? 'is-on' : ''}`} key={title}><input type={type} name={type === 'radio' ? name : undefined} checked={on} onChange={pick} /><span><b>{title}</b>{under}</span></label>
  return (
    <fieldset className="audience"><legend>Who’s it for?</legend>
      {row(all, () => set([EVERYONE]), 'Everyone with a link', l.person.self ? 'Anyone you’ve given one to.' : `Anyone who’s been given a link to ${l.person.name}.`)}
      {circles.map((c) => row(!all && value.includes(c.id), () => { const now = value.filter((x) => x !== EVERYONE); set(now.includes(c.id) ? now.filter((x) => x !== c.id) : [...now, c.id]) }, c.name, `Only people in ${c.name}. Nobody else is told it’s here.`, 'checkbox'))}
      {row(!value.length, () => set([]), 'Only me', 'Not even whoever looks after this can see it.')}
      <p className="audience__so" aria-live="polite">{!value.length ? 'Nobody else will see this.' : reach ? (reach.length ? `Just now that’s ${list(reach)}.` : 'Nobody else has a link yet, so just now that’s only you.') : ''}{value.length > 0 && !all && !l.canKeep ? ' Whoever looks after this can see it too.' : ''}</p>
    </fieldset>
  )
}
export const list = (x: string[]) => (x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} and ${x.at(-1)}`)

/** Somebody, standing. `fresh`: some of them has only just arrived. */
export function Standing({ shape, memories, tall = 200, fresh = 0, turn = 0.75, age = 45 }: { shape?: Shape; memories: number; tall?: number; fresh?: number; turn?: number; age?: number }) {
  const ref = useRef<HTMLCanvasElement>(null), key = JSON.stringify(shape ?? {}), now = useRef({ memories, fresh })
  now.current = { memories, fresh }
  const w = Math.round(tall * 1.5), h = Math.round(tall * 1.22)
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1), f = makeFigure(JSON.parse(key) as Shape)
    c.width = w * dpr; c.height = h * dpr
    let raf = 0, last = 0, n = grainsFor(Math.max(0, now.current.memories - now.current.fresh)), glow = now.current.fresh ? 1 : 0
    const from = n
    const step = (ms: number) => {
      raf = CALM ? 0 : requestAnimationFrame(step)
      if (!CALM && ms - last < 32) return
      last = ms
      const want = Math.min(MOST, grainsFor(now.current.memories)), css = getComputedStyle(c)
      n += (want - n) * (CALM ? 1 : 0.018)
      if (n > want - 6) glow = Math.max(0, glow - 0.003)
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
      draw(g, f, { x: w * 0.5, y: h - 5, tall, age, phase: 0, go: 0, turn, t: ms / 1000, grains: n, ink: css.color, bright: css.color === 'rgb(255, 255, 255)', lit: glow > 0 ? { colour: css.getPropertyValue('--lit'), from: want - (want - from) * Math.min(1, glow * 2), to: 1e9 } : undefined })
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [key, tall, w, h, turn, age])
  return <canvas ref={ref} className="standing" style={{ width: w, height: h }} aria-hidden />
}
/** A thing to copy, or send on. */
export function Share({ url, what }: { url: string; what: string }) {
  const [done, set] = useState(false)
  return <div className="share"><input readOnly value={url} aria-label={what} onFocus={(e) => e.target.select()} /><button type="button" className="do" onClick={() => void (navigator.clipboard?.writeText(url).then(() => set(true)) ?? Promise.reject(new Error())).catch(() => set(false))}>{done ? 'Copied' : 'Copy'}</button>{'share' in navigator && <button type="button" className="do is-plain" onClick={() => void navigator.share({ url }).catch(() => {})}>Send</button>}</div>
}
