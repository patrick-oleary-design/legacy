/**
 * The walk. A life as a line, left to right, from before it's light to when
 * it's all light, with everything anybody's remembered along it.
 *
 * Whoever it's about walks it. At the beginning there's hardly any of them; each
 * memory they pass brings some more, and by the end there's all of them there is.
 * If we know when they were born they're four at one end and eighty at the
 * other. In the light are the people who remember them, and if they've died,
 * that's who they go to.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { cap, canYears, chapters, words, type Order } from '../doc/chapters'
import { prompts, type Prompt } from '../doc/questions'
import type { Memory, Shape, Teller } from '../doc/types'
import { middle } from '../doc/when'
import { ageing, draw, grainsFor, FEW, makeFigure, MOST } from '../dust/figure'
import { Name } from '../dust/Name'
import { Portrait } from '../dust/Portrait'
import type { Legacy } from '../safe/legacy'
import { CALM, Link, useNear, useUrl } from '../ui'
import { hour, paint } from './light'
import { Piece, type Room } from './pieces'
import { STAND, useStrip, type Strip } from './strip'

export interface Seed { asked?: string; as?: string; kind?: Memory['kind']; after?: Memory; question?: string }
interface Props { l: Legacy; open: (list: Memory[], m: Memory) => void; add: (s?: Seed) => void; go: (to: 'room' | 'listen' | 'all') => void; still: boolean; by: (t: Teller) => void }

export function Walk({ l, open, add, go, still, by }: Props) {
  const p = l.person, seen = l.seen, w = words(p), [order, setOrder] = useState<Order>(() => (canYears(p, seen) ? 'years' : 'people'))
  const parts = useMemo(() => chapters(p, seen, l.asked, order), [p, seen, l.asked, order, l.version]) // eslint-disable-line react-hooks/exhaustive-deps
  const list = useMemo(() => parts.flatMap((c) => c.memories), [parts])
  const tellers = useMemo(() => { const t = new Map<string, Teller & { n: number }>(); for (const m of seen) { const x = t.get(m.by.id); if (x) x.n++; else t.set(m.by.id, { ...m.by, n: 1 }) } return [...t.values()].sort((a, b) => b.n - a.n) }, [seen])
  const page = useRef<HTMLDivElement>(null), foot = useRef<HTMLElement>(null), story = useRef<HTMLDivElement>(null), bars = useRef<(HTMLElement | null)[]>([])
  const [r, setRoom] = useState<Room>({ W: 1440, H: 820, top: 96, bottom: 700, line: 440, tall: false, them: 110 }), [at, setAt] = useState(0)
  useLayoutEffect(() => {
    const measure = () => {
      const W = page.current!.clientWidth, H = page.current!.clientHeight, top = (document.querySelector('.top')?.getBoundingClientRect().bottom ?? 70) + H * 0.018, bottom = H - foot.current!.offsetHeight - H * 0.02, tall = W < H * 0.85
      setRoom({ W, H, top, bottom, line: Math.round(top + (bottom - top) * (tall ? 0.55 : 0.56)), tall, them: Math.round(Math.min(H * 0.15, 150)) })
    }
    measure()
    const seen = new ResizeObserver(measure)
    seen.observe(page.current!)
    void document.fonts?.ready.then(() => page.current && measure())
    return () => seen.disconnect()
  }, [])
  // (0 is the beginning, then the chapters, and the last is the light)
  const n = parts.length + 2
  const strip = useStrip(story, !still, `${l.version}${order}${r.W}`, (i, k) => { setAt((was) => (was === i ? was : i)); bars.current.forEach((b, j) => b && (b.style.transform = `scaleX(${j + 1 < i ? 1 : j + 1 > i ? 0 : k.toFixed(4)})`)) })
  const [bg, ink, lit] = hour(at, n)
  useEffect(() => paint(bg, ink, lit), [bg, ink, lit])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (still || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return
      const s = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'PageDown' ? 1.8 : e.key === 'PageUp' ? -1.8 : 0
      if (s) strip.by(s * r.W * 0.42)
      else if (e.key === 'Home') strip.to(0)
      else if (e.key === 'End') strip.to(1e7)
      else return
      e.preventDefault()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [strip, still, r.W])

  const vivid = (grainsFor(seen.length) - FEW) / (MOST - FEW), GAPS = [1, 1.35, 0.8, 1.15], SIZES = [1, 0.8, 0.92, 0.74]
  const asks = useMemo(() => prompts(p), [p])
  // Where there's nothing yet, there's a question
  const waiting = (c: (typeof parts)[number], i: number): Prompt[] => {
    if (c.memories.length > 1 || !l.canAdd || l.as) return []
    const role = asks.people.filter((q) => q.id === `as-${c.empty}`), rest = [...asks.small, ...asks.big, ...asks.people.filter((q) => !q.id.startsWith('as-'))]
    return [...role, rest[(i * 3) % rest.length], rest[(i * 3 + 5) % rest.length]].slice(0, c.memories.length ? 1 : 3)
  }
  const [face] = useUrl(l, p.portrait)
  let k = 0
  const small = Math.max(64, Math.min(r.tall ? r.W / (p.name.length * 0.56) : r.W * 0.17, (r.line - r.top) * 0.62, 260))
  return (
    <div className="walk" ref={page} style={{ '--line': `${r.line}px`, '--them': `${r.them}px` } as CSSProperties}>
      <div className="walk__story" ref={story} tabIndex={-1} {...(still ? { inert: true } : {})}>
        <div className="walk__track">
          <section className="walk__intro" data-chapter style={{ width: r.tall ? r.W * (face ? 1.75 : 1.12) : Math.max(r.W * 0.98, 900) }}>
            {face && <div className="walk__face" style={r.tall ? { left: r.W * 1.02, top: r.line - r.H * 0.36 } : { right: r.W * 0.05, top: r.line - r.H * 0.39 }}><Portrait src={face} vivid={vivid} w={Math.round(r.H * (r.tall ? 0.32 : 0.44))} h={Math.round(r.H * (r.tall ? 0.42 : 0.58))} /></div>}
            <div className="up"><h1><Name vivid={vivid} size={Math.round(small)}>{p.name}</Name></h1></div>
            <div className="down">
              <p className="lead">{roles(p.roles, p.self)}{p.self || !(p.born || p.died) ? '' : ` ${[p.born?.text, p.died?.text].filter(Boolean).join(' to ')}.`}</p>
              {p.line && <p>{p.line}</p>}
              {p.invented && <p className="small">{p.name} is invented, to show what a whole legacy is like. So is everybody who talks about {w.them}, and {w.their} photographs are drawn.</p>}
              {!seen.length && !p.invented && <p>{l.canAdd ? `There’s hardly any of ${p.self ? 'you' : w.them} here yet. Everything somebody remembers brings a little more.` : `Nobody’s added anything you can see yet.`}</p>}
              <Link onClick={() => strip.toChapter(1)}>{p.self ? 'Start walking' : `Walk with ${p.name}`}</Link>
            </div>
          </section>
          {parts.map((c, i) => (
            <section key={c.id} className="walk__chapter" data-chapter aria-label={c.name}>
              <Heading name={c.name} under={c.under} />
              {c.memories.map((m) => { const j = k++; return <Piece key={m.id} l={l} m={m} room={r} gap={m.after && c.memories.some((x) => x.id === m.after) ? 0.55 : GAPS[j % 4]} size={r.tall ? 1 : SIZES[j % 4]} open={() => open(list, m)} before={m.after && c.memories.some((x) => x.id === m.after) ? <p className="small">{m.by.name} remembers it differently</p> : undefined} /> })}
              {waiting(c, i).map((q) => <Open key={q.id} text={q.text} by="Nobody’s said yet" tell={() => add({ asked: q.text, as: c.empty, kind: q.kind })} />)}
              {c.questions.map((q) => <Open key={q.id} text={q.text} by={`${q.by.name} would like to know`} tell={l.canAdd && !l.as ? () => add({ asked: q.text, question: q.id }) : undefined} />)}
            </section>
          ))}
          <End l={l} tellers={p.self ? tellers : tellers.filter((t) => t.name !== p.name)} r={r} strip={strip} add={add} go={go} by={by} />
        </div>
      </div>
      {!CALM && <Walker l={l} strip={strip} r={r} list={list} ages={useAges(p.born?.from, p.died?.from, parts)} ink={ink} lit={lit} bg={bg} />}
      <nav className="walk__foot" ref={foot} aria-label="Along the walk">
        <ol style={{ gridTemplateColumns: `repeat(${parts.length}, 1fr)` }}>
          {parts.map((c, i) => <li key={c.id} className={at === i + 1 ? 'is-here' : ''}><button type="button" aria-current={at === i + 1 || undefined} onClick={() => strip.toChapter(i + 1)}><i aria-hidden><i ref={(b) => void (bars.current[i] = b)} /></i><b>{c.name}</b>{c.under && <span>{c.under}</span>}</button></li>)}
        </ol>
        {canYears(p, seen) && !p.self && p.roles.length > 1 && <button type="button" className="walk__order" onClick={() => { setOrder(order === 'years' ? 'people' : 'years'); strip.to(0) }}>{order === 'years' ? `By who knew ${w.them}` : 'By the years'}</button>}
      </nav>
    </div>
  )
}

export function roles(rs: string[], self?: boolean) {
  if (!rs.length) return ''
  const a = rs.map((r) => `${/^[aeiou]/i.test(r) ? 'an' : 'a'} ${r}`)
  return `${self ? 'I’m ' : ''}${self ? a.join(', ') : cap(a.join(', '))}.`
}

function Heading({ name, under }: { name: string; under: string }) {
  const [ref, near] = useNear<HTMLDivElement>('0px -8% 0px -8%')
  return <div ref={ref} className={`chapter ${near ? 'is-in' : ''}`}><h2 aria-label={name}>{[...name].map((c, i) => <span key={i} aria-hidden style={{ transitionDelay: `${0.04 + i * 0.03}s` }}>{c === ' ' ? '\u00a0' : c}</span>)}</h2>{under && <p>{under}</p>}</div>
}
function Open({ text, by, tell }: { text: string; by: string; tell?: () => void }) {
  const [ref, near] = useNear<HTMLElement>('0px -6% 0px -6%')
  return <article ref={ref} className={`piece is-open ${near ? 'is-in' : ''}`} style={{ '--gap': 1, width: 'min(calc(var(--quote) * 10.5), 78vw)' } as CSSProperties}><div className="up"><h3 className="quote">{text}</h3></div><div className="down"><p>{by}.</p>{tell && <Link onClick={tell}>I can tell you</Link>}</div></article>
}

/* ——— The one who's walking */

/** How old they are, all the way along: from what's there. */
function useAges(born: number | undefined, died: number | undefined, parts: ReturnType<typeof chapters>) {
  return useMemo(() => {
    if (born === undefined) return null
    const last = (died ?? new Date().getFullYear()) - born, out = new Map<string, number>()
    let age = 4
    for (const c of parts) for (const m of c.memories) { const y = middle(m.when); if (c.age && y !== undefined) age = Math.max(age, Math.min(last, Math.max(4, y - born))); else if (!c.age) age += (Math.min(45, last) - age) * 0.3; out.set(m.id, age) }
    return out
  }, [born, died, parts])
}
function Walker({ l, strip, r, list, ages, ink, lit, bg }: { l: Legacy; strip: Strip; r: Room; list: Memory[]; ages: Map<string, number> | null; ink: string; lit: string; bg: string }) {
  const ref = useRef<HTMLCanvasElement>(null), wide = r.them * 9, high = Math.round(r.them * 2.3), below = 30, passed = l.person.life === 'passed'
  const now = useRef({ r, list, ages, ink, lit, bg, passed }), shape = JSON.stringify(l.person.shape ?? {}), figure = useMemo(() => makeFigure(JSON.parse(shape) as Shape), [shape])
  now.current = { r, list, ages, ink, lit, bg, passed }
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1)
    c.width = wide * dpr; c.height = high * dpr
    let raf = 0, last = performance.now(), phase = 0, go = 0, way = 1, grains = 0, age = now.current.ages ? 4 : 45, fresh = 0, was = 0
    const step = (ms: number) => {
      raf = requestAnimationFrame(step)
      const dt = Math.min(0.05, (ms - last) / 1000), n = strip.now, s = now.current, x = n.pos + s.r.W * STAND
      last = ms
      const near = 1 - Math.exp(-dt * 2.4), i = n.marks.filter((m) => m < x).length, T = s.list.length
      grains += (FEW + (grainsFor(T) - FEW) * (T ? i / T : 0) - grains) * near
      if (i > was) fresh = 1
      was = i
      fresh = Math.max(0, fresh - dt * 0.28)
      const want = s.ages ? (i ? s.ages.get(s.list[Math.min(i, T) - 1]?.id) ?? 4 : (s.ages.values().next().value ?? 4)) : 45
      age += (want - age) * (1 - Math.exp(-dt * 1.5))
      const a = ageing(age), pace = Math.min(1, Math.abs(n.speed) / 50)
      go += (pace - go) * (1 - Math.exp(-7 * dt))
      if (Math.abs(n.speed) > 12) way = Math.sign(n.speed)
      phase = (phase + dt * Math.min(1.5, 0.62 + Math.abs(n.speed) / 1500) * go * a.pace) % 1
      const gone = s.passed && T ? Math.max(0, Math.min(1, (x - n.end.x - s.r.W * 0.62) / (s.r.W * 0.42))) : 0
      const x0 = x - wide / 2, y0 = s.r.line - (high - below)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, wide, high)
      const each = T ? (grainsFor(T) - FEW) / T : 0, bright = s.ink === '#ffffff'
      draw(g, figure, { x: wide / 2, y: high - below, tall: s.r.them, age, phase, go, way, t: ms / 1000, grains, gone, ink: s.ink, bright, lit: fresh > 0 ? { colour: s.lit, from: grains - Math.max(60, each) * Math.min(1, fresh * 1.6), to: 1e9 } : undefined, turn: 0.32 + 0.5 * (1 - go),
        over: { ink: '#fffaf2', page: s.bg, boxes: [...n.photos, ...n.names].filter((b) => b.x1 > x0 && b.x0 < x0 + wide).map((b) => [b.x0 - x0, b.y0 - y0, b.x1 - x0, b.y1 - y0, b.words]) } })
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [strip, figure, wide, high])
  return <canvas ref={ref} className="walk__them" aria-hidden style={{ width: wide, height: high, left: r.W * STAND - wide / 2, top: r.line - (high - below) }} />
}

/* ——— The light, and who's in it */

const SHE = /\b(daughter|sister|mother|mum|niece|aunt|auntie|wife|grandmother|gran|nan|granddaughter|girlfriend)\b/i, HE = /\b(son|brother|father|dad|nephew|uncle|husband|grandfather|grandad|grandson|boyfriend)\b/i
export function likely(t: Teller): { shape: Shape; age: number; who: number } {
  const h = [...t.id + t.name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), she = SHE.test(t.relation) || (!HE.test(t.relation) && h % 2 === 0)
  return { who: h % 97, age: /grand(son|daughter|child)/i.test(t.relation) ? 24 : 34 + (h % 38), shape: { hair: she ? (h % 3 ? 'bob' : 'long') : 'short', coat: h % 5 < 2, build: 0.3 + ((h >> 3) % 5) / 10 } }
}
function End({ l, tellers, r, strip, add, go, by }: { l: Legacy; tellers: (Teller & { n: number })[]; r: Room; strip: Strip; add: Props['add']; go: Props['go']; by: Props['by'] }) {
  const p = l.person, w = words(p), step = r.tall ? 104 : 150, from = r.W * (r.tall ? 1.02 : 0.95), wide = tellers.length ? Math.max(r.W * 0.5, tellers.length * step) : 0, sun = from * 0.78, glow = Math.min(sun * 0.98, Math.max(r.W, r.H) * 0.56), ref = useRef<HTMLCanvasElement>(null), high = Math.round(r.them * 1.9)
  const now = useRef({ strip, from, r })
  now.current = { strip, from, r }
  const key = tellers.map((t) => t.id + t.n).join()
  useEffect(() => {
    if (!ref.current) return
    const c = ref.current, g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1), most = Math.max(1, ...tellers.map((t) => t.n)), us = tellers.map((t) => { const k = likely(t); return { ...k, n: 520 + 1000 * (t.n / most), f: makeFigure(k.shape, 1600, k.who) } })
    c.width = wide * dpr; c.height = high * dpr
    let raf = 0, here = CALM ? 1 : 0, last = 0
    const step_ = (ms: number) => {
      raf = requestAnimationFrame(step_)
      if (ms - last < 32) return
      last = ms
      const s = now.current, x = s.strip.now.pos + s.r.W, x0 = s.strip.now.end.x + s.from
      if (x < x0 - 200) return
      here += (Math.max(0, Math.min(1, (x - x0) / (s.r.W * 0.7))) - here) * 0.05
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, wide, high)
      us.forEach((u, i) => { const k = Math.max(0, Math.min(1, here * (us.length + 1.5) - i)); draw(g, u.f, { x: step * (i + 0.5), y: high - 6, tall: r.them * 0.97, age: u.age, phase: 0, go: 0, way: -1, turn: 0.75 + 0.3 * Math.sin(i * 2.4), t: ms / 1000 + i * 3, grains: 120 + u.n * k, ink: getComputedStyle(c).color, lit: { colour: getComputedStyle(c).getPropertyValue('--lit'), from: 120 + u.n * 0.72, to: 1e9 }, wind: 0.3 }) })
    }
    raf = requestAnimationFrame(step_)
    return () => cancelAnimationFrame(raf)
  }, [key, wide, high, step, r.them]) // eslint-disable-line react-hooks/exhaustive-deps
  const passed = p.life === 'passed', nobody = !tellers.length
  return (
    <section className="walk__end" data-chapter data-end style={{ width: tellers.length ? from + wide + r.W * (r.tall ? 0.24 : 0.16) : r.W * 1.02, background: `radial-gradient(circle ${Math.round(glow)}px at ${Math.round(sun)}px ${r.line}px, #fff1c6, #fff8e600)` }}>
      <div className="up" style={{ left: r.W * 0.12, width: 'min(calc(var(--quote) * 13), 78vw)' }}>
        <h2 className="quote">{nobody ? 'The path goes on from here. It’s made of what people remember.' : p.self ? `This far, and still walking.` : passed ? `Carried by ${count(tellers.length)}.` : `This far, and still going.`}</h2>
      </div>
      <div className="down" style={{ left: r.W * 0.12, width: 'min(25em, 78vw)' }}>
        <p>{nobody ? '' : passed ? `Everything here is something somebody kept. What ${w.they} gave them, they’ve still got, and most of it’s been passed on.` : `Everything here is something somebody noticed. There’ll be more.`}</p>
        <div className="walk__next">
          {l.canAdd && !l.as && <Link onClick={() => add()}>{p.self ? 'Add something' : `Add what you remember`}</Link>}
          <Link onClick={() => go('room')}>Go into the room</Link>
          <Link onClick={() => go('listen')}>Sit and listen</Link>
          <Link onClick={() => strip.to(0, 2.2)}>Walk back</Link>
        </div>
      </div>
      {tellers.length > 0 && <div className="walk__us" style={{ left: from, width: wide, top: r.line - high + 6 }}>
        <canvas ref={ref} style={{ width: wide, height: high }} aria-hidden />
        <ul>{tellers.map((t) => <li key={t.id} style={{ width: step }}><button type="button" onClick={() => by(t)}><b>{t.name}</b><span>{t.relation}</span></button></li>)}</ul>
      </div>}
    </section>
  )
}
const NUM = ['nobody', 'one person', 'two people', 'three people', 'four people', 'five people', 'six people', 'seven people', 'eight people', 'nine people', 'ten people']
export const count = (n: number) => NUM[n] ?? `${n} people`
