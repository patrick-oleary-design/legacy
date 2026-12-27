/**
 * The room. Everything in it holds a kind of memory: records are songs, the
 * telephone's voices, the television's films. What nobody's brought anything
 * to is only a haze of where it would be, and it comes together when they do.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Memory } from '../doc/types'
import { FEW, grainsFor, MOST } from '../dust/figure'
import { Disc, Joke, Voice } from '../lenses/pieces'
import { hour, paint } from '../lenses/light'
import type { Seed } from '../lenses/Walk'
import type { Legacy } from '../safe/legacy'
import { stop, useSound } from '../sound'
import { CALM, Link, useLegacy, who } from '../ui'
import { makePoints, matrix } from './points'
import { B, FRAMES, HOURS, THINGS, WALL, type Thing, type V3 } from './scene'

const SEED = { songs: 'song', films: 'film', voices: 'voice', stories: 'story', photos: 'photo', small: 'detail' } as const
const START: { eye: V3; yaw: number; pitch: number } = { eye: [0.25, 1.52, 1.75], yaw: 0.06, pitch: -0.16 }
/** Turned to look at something, from somewhere. */
const facing = (e: V3, a: V3) => { const x = a[0] - e[0], y = a[1] - e[1], z = a[2] - e[2]; return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) } }
const near = (a: number, b: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d }

function useNarrow() {
  const [n, set] = useState(() => innerWidth < 760)
  useEffect(() => { const f = () => set(innerWidth < 760); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  return n
}
export function Room({ l, open, add, go, still }: { l: Legacy; open: (list: Memory[], m: Memory) => void; add: (s?: Seed) => void; go: (x: 'walk' | 'listen') => void; still: boolean }) {
  useLegacy(l)
  const seen = l.seen, p = l.person, of = useMemo(() => Object.fromEntries(THINGS.map((t) => [t.id, t.kinds ? seen.filter((m) => t.kinds!.includes(m.kind)) : []])) as Record<string, Memory[]>, [seen]), vivid = (grainsFor(seen.length) - FEW) / (MOST - FEW)
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), labels = useRef<Record<string, HTMLElement | null>>({}), [at, setAt] = useState<string | null>(null), [light, setLight] = useState(0), [lamp, setLamp] = useState(true), [broken, setBroken] = useState(false), [ready, setReady] = useState(false), sound = useSound(), thing = THINGS.find((t) => t.id === at), photos = of.photos
  const cam = useRef({ eye: [...START.eye] as V3, yaw: START.yaw, pitch: START.pitch, to: null as null | { eye: V3; yaw: number; pitch: number }, hover: -1, keys: new Set<string>() })
  const now = useRef({ of, vivid, light, lamp, still, at, spin: false, film: 0, photos })
  now.current = { of, vivid, light, lamp, still, at, spin: sound.on && of.songs.some((m) => m.media.some((f) => f.id === sound.id)), film: of.films.length ? 1 : 0, photos }
  useEffect(() => { paint(...hour(0, 7)); return stop }, [])

  const use = (t: Thing) => {
    if (t.id === 'lamp') return setLamp((x) => !x)
    if (t.id === 'window') return setLight((x) => { const n = (x + 1) % HOURS.length; setLamp(n !== 2); return n })
    if (t.id === 'door') return go('walk')
    if (t.id === 'paper') return add()
    stop()
    const c = cam.current, eye = t.eye!, tall = innerWidth < innerHeight * 0.85, f = t.id === 'chair' ? { yaw: -0.52, pitch: -0.02 } : facing(eye, t.at)
    // (what's said about it is at the side, or on a phone underneath, so it's looked at a little off the middle)
    c.to = { eye, yaw: near(c.yaw, f.yaw - (tall || t.id === 'chair' ? 0 : 0.24)), pitch: f.pitch - (tall ? 0.3 : 0) }
    setAt(t.id)
  }
  const back = () => { stop(); setAt(null); const c = cam.current; c.to = { eye: START.eye, yaw: near(c.yaw, START.yaw), pitch: START.pitch } }
  const act = useRef({ use, back, open })
  act.current = { use, back, open }

  useEffect(() => {
    const c = canvas.current!, g = makePoints(c)
    if (!g) { setBroken(true); return }
    const phone = innerWidth < 760 || (navigator.hardwareConcurrency ?? 4) < 4, form = Array.from({ length: 16 }, () => 0.15), mixed = { lamp: [0, 0, 0] as V3, sky: [0, 0, 0] as V3, sun: [0, 0, 0] as V3, out: [0, 0, 0] as V3 }
    let raf = 0, last = performance.now(), spin = 0, over = false, shown = -1
    void g.load('a', '/room/room-1.bin', phone ? 1.42 : 1.42).then(() => { if (over) return; setReady(true); if (!phone) void g.load('b', '/room/room-2.bin', 1).then(() => !over && g.own('a', 1)) }, () => setBroken(true))
    const ease = (a: number, b: number, k: number) => a + (b - a) * k
    const step = (ms: number) => {
      raf = requestAnimationFrame(step)
      const s = now.current, cm = cam.current, dt = Math.min(0.05, (ms - last) / 1000), w = box.current!.clientWidth, h = box.current!.clientHeight
      last = ms
      if (s.still && s.at !== null) { /* something's open over it */ }
      if (cm.to) { const k = CALM ? 1 : 1 - Math.exp(-dt * 2.9); for (let i = 0; i < 3; i++) cm.eye[i] = ease(cm.eye[i], cm.to.eye[i], k); cm.yaw = ease(cm.yaw, cm.to.yaw, k); cm.pitch = ease(cm.pitch, cm.to.pitch, k); if (Math.hypot(...cm.eye.map((x, i) => x - cm.to!.eye[i])) + Math.abs(cm.yaw - cm.to.yaw) < 0.004) cm.to = null }
      const K = cm.keys, f = (K.has('w') || K.has('arrowup') ? 1 : 0) - (K.has('s') || K.has('arrowdown') ? 1 : 0), r = (K.has('d') ? 1 : 0) - (K.has('a') ? 1 : 0), q = (K.has('arrowleft') ? 1 : 0) - (K.has('arrowright') ? 1 : 0)
      if ((f || r || q) && !s.still) {
        cm.to = null; cm.yaw += q * dt * 1.5
        const v = 1.35 * dt, x = cm.eye[0] + (-Math.sin(cm.yaw) * f + Math.cos(cm.yaw) * r) * v, z = cm.eye[2] + (-Math.cos(cm.yaw) * f - Math.sin(cm.yaw) * r) * v
        cm.eye[1] = ease(cm.eye[1], 1.52, 0.08)
        // (round the furniture, not through it)
        const free = (x: number, z: number) => x > -2 && x < 2.02 && z > -1.45 && z < 1.85 && Math.hypot(x + 0.92, z + 0.42) > 0.52 && Math.hypot(x + 1.72, z + 0.42) > 0.36 && Math.hypot(x - 1.88, z + 0.62) > 0.5 && Math.hypot(x - 2.02, z - 0.38) > 0.36 && !(x < -1.1 && z > 0.6 && z < 1.65)
        if (free(x, z)) { cm.eye[0] = x; cm.eye[2] = z } else if (free(x, cm.eye[2])) cm.eye[0] = x; else if (free(cm.eye[0], z)) cm.eye[2] = z; else if (!free(cm.eye[0], cm.eye[2])) { cm.eye[0] = x; cm.eye[2] = z }
      }
      const want = (i: number) => { for (const t of THINGS) if (t.kinds && t.parts.includes(i)) return s.of[t.id].length ? 1 : 0; return i === B.SHELL ? 0.55 + 0.45 * s.vivid : i === B.OTHER ? 0.42 + 0.58 * s.vivid : i === B.CHAIR ? 0.6 + 0.4 * s.vivid : 1 }
      for (let i = 0; i < 16; i++) form[i] = ease(form[i], want(i), CALM ? 1 : 0.022)
      const H = HOURS[s.light], tw = (a: V3, b: V3, k = 1) => { for (let i = 0; i < 3; i++) a[i] = ease(a[i], b[i] * k, 0.05) }
      tw(mixed.lamp, s.lamp ? (H.lamp[0] ? H.lamp : HOURS[0].lamp) : [0, 0, 0]); tw(mixed.sky, H.sky); tw(mixed.sun, H.sun); tw(mixed.out, H.out)
      if (s.spin) spin += dt * 3.5
      const v = set.current
      if (v && v.readyState >= 2 && v.videoWidth) { if (v.currentTime !== shown) { shown = v.currentTime; g.show(v) } } else if (shown >= 0) { shown = -1; g.show(null) }
      const m = g.draw({ eye: cm.eye, yaw: cm.yaw, pitch: cm.pitch, t: CALM ? 0 : ms / 1000, form, hover: cm.hover, film: s.film, spin, ...mixed, page: [0.032, 0.042, 0.07] }, w, h)
      for (const t of THINGS) {
        const el = labels.current[t.id]
        if (!el) continue
        const [x, y, z] = t.label, W = m[3] * x + m[7] * y + m[11] * z + m[15], sx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / W, sy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / W, on = W > 0.2 && Math.abs(sx) < 0.96 && Math.abs(sy) < 0.94 && !s.at
        if (on) { const half = el.offsetWidth / 2 + 8; el.style.transform = `translate(${Math.max(half, Math.min(w - half, ((sx + 1) / 2) * w)).toFixed(1)}px, ${Math.max(118, ((1 - sy) / 2) * h).toFixed(1)}px) translate(-50%, -100%)` }
        el.classList.toggle('is-off', !on)
      }
    }
    raf = requestAnimationFrame(step)

    const pick = (x: number, y: number): { t: Thing | null; photo: number } => {
      const w = box.current!.clientWidth, h = box.current!.clientHeight, cm = cam.current, m = matrix(cm.eye, cm.yaw, cm.pitch, w, h), nx = (x / w) * 2 - 1, ny = 1 - (y / h) * 2, cy = Math.cos(cm.yaw), sy = Math.sin(cm.yaw), cp = Math.cos(cm.pitch), sp = Math.sin(cm.pitch), f = m[5] / cp, a = (f * h) / w
      const vx = nx / a, vy = ny / f, d: V3 = [cy * vx + sy * sp * vy - sy * cp, cp * vy + sp, -sy * vx + cy * sp * vy - cy * cp], n = Math.hypot(...d)
      for (let i = 0; i < 3; i++) d[i] /= n
      let best: Thing | null = null, far = 1e9
      for (const t of THINGS) { const q = t.at.map((v, i) => v - cm.eye[i]), b = q[0] * d[0] + q[1] * d[1] + q[2] * d[2], c2 = q[0] ** 2 + q[1] ** 2 + q[2] ** 2 - b * b; if (b > 0 && c2 < t.r * t.r && b - t.r < far) { far = b - t.r; best = t } }
      let photo = -1
      if (d[2] < 0) { const k = (WALL - cm.eye[2]) / d[2], px = cm.eye[0] + k * d[0], py = cm.eye[1] + k * d[1]; photo = FRAMES.findIndex(([fx, fy, fw, fh]) => Math.abs(px - fx) < fw / 2 + 0.03 && py > fy - 0.03 && py < fy + fh + 0.03) }
      return { t: best, photo }
    }
    let from: { x: number; y: number; yaw: number; pitch: number; far: boolean } | null = null
    const xy = (e: PointerEvent) => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] as const }
    const down = (e: PointerEvent) => { const [x, y] = xy(e); from = { x, y, yaw: cam.current.yaw, pitch: cam.current.pitch, far: false }; c.setPointerCapture(e.pointerId) }
    const move = (e: PointerEvent) => {
      const [x, y] = xy(e), cm = cam.current
      if (from) { if (Math.hypot(x - from.x, y - from.y) > 7) from.far = true; if (from.far) { cm.to = null; const k = 2.1 / c.clientHeight; cm.yaw = from.yaw + (x - from.x) * k; cm.pitch = Math.max(-1.1, Math.min(0.9, from.pitch + (y - from.y) * k)) } return }
      const { t } = pick(x, y)
      cm.hover = t && !now.current.at ? t.parts[0] : -1
      c.style.cursor = t ? 'pointer' : 'grab'
    }
    const up = (e: PointerEvent) => {
      const f = from, [x, y] = xy(e)
      from = null
      if (!f || f.far) return
      const { t, photo } = pick(x, y), ph = now.current.photos
      if (photo >= 0 && ph[photo] && (t?.id === 'photos' || now.current.at === 'photos')) return act.current.open(ph, ph[photo])
      if (t && t.id !== now.current.at) act.current.use(t)
    }
    const key = (e: KeyboardEvent) => { if (now.current.still || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement).tagName)) return; const k = e.key.toLowerCase(); if (k === 'escape' && now.current.at) { act.current.back(); return } if (/^([wasd]|arrow\w+)$/.test(k)) { if (now.current.at) setAt(null); cam.current.keys.add(k); e.preventDefault() } }, off = (e: KeyboardEvent) => cam.current.keys.delete(e.key.toLowerCase()), none = () => cam.current.keys.clear()
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); addEventListener('keydown', key); addEventListener('keyup', off); addEventListener('blur', none)
    points.current = g
    return () => { over = true; cancelAnimationFrame(raf); removeEventListener('keydown', key); removeEventListener('keyup', off); removeEventListener('blur', none); g.end() }
  }, [])
  const points = useRef<ReturnType<typeof makePoints>>(null)
  // The photographs go up on the wall
  useEffect(() => {
    let on = true
    photos.slice(0, FRAMES.length).forEach((m, i) => { const f = m.media.find((x) => x.type.startsWith('image/')); if (f) void l.url(f).then((u) => { const img = new Image(); img.onload = () => on && points.current?.hang(i, img); img.src = u }, () => {}) })
    return () => { on = false }
  }, [l, photos])

  const items = thing ? of[thing.id] : [], narrow = useNarrow(), things = THINGS.filter((t) => t.id !== 'paper' || (l.canAdd && !l.as)), called = (t: Thing) => (t.kinds ? (of[t.id].length ? t.name : t.none) : t.id === 'window' ? HOURS[(light + 1) % 3].name : t.id === 'lamp' ? (lamp ? 'Lamp off' : 'Lamp on') : t.name)
  // What's on. It goes off when you walk away
  const [on, setOn] = useState<string | null>(null), set = useRef<HTMLVideoElement | null>(null)
  useEffect(() => { setOn(at === 'films' ? of.films[0]?.id ?? null : null) }, [at]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const f = of.films.find((m) => m.id === on)?.media.find((x) => x.type.startsWith('video/'))
    if (!f || still) return
    let live = true
    const v = document.createElement('video')
    v.playsInline = true; v.loop = true
    void l.url(f).then((u) => { if (!live) return; v.src = u; set.current = v; void v.play().catch(() => { v.muted = true; void v.play().catch(() => {}) }) }, () => {})
    return () => { live = false; v.pause(); v.removeAttribute('src'); set.current = null }
  }, [on, still, l]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <main className={`room ${at ? 'is-at' : ''}`} ref={box}>
      <canvas ref={canvas} aria-hidden />
      <h1 className="hidden">{p.name}’s room</h1>
      {broken && <div className="room__sorry"><p className="quote">This browser can’t draw the room.</p><Link onClick={() => go('walk')}>Go for a walk instead</Link></div>}
      {!broken && !narrow && things.map((t) => <button key={t.id} type="button" ref={(e) => void (labels.current[t.id] = e)} className={`tag ${t.kinds && !of[t.id].length ? 'is-none' : ''} ${ready ? '' : 'is-off'}`} onClick={() => use(t)} onPointerEnter={() => (cam.current.hover = t.parts[0])} onPointerLeave={() => (cam.current.hover = -1)} tabIndex={at ? -1 : 0} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible') && e.currentTarget.classList.contains('is-off')) { const c = cam.current, f = facing(c.eye, t.at); c.to = { eye: [...c.eye], yaw: near(c.yaw, f.yaw), pitch: f.pitch } } }}>{called(t)}</button>)}
      {!broken && narrow && !at && ready && <nav className="room__list" aria-label="In the room">{things.map((t) => <button key={t.id} type="button" className={t.kinds && !of[t.id].length ? 'is-none' : ''} onClick={() => use(t)}>{called(t)}</button>)}</nav>}
      {!at && ready && <p className="room__how small">{matchMedia('(hover: none)').matches ? 'Drag to look round. Tap anything.' : 'Drag to look round, W A S D to walk, and press anything.'}</p>}
      {thing && (
        <section className="shelf" aria-label={thing.name}>
          <div className="shelf__top"><h2 className="quote">{thing.id === 'chair' ? (p.self ? 'Sit a while' : `Sit with ${p.name}`) : thing.name}</h2><Link onClick={back}>Step back</Link></div>
          {thing.id === 'chair' ? <><p>There’s nothing you have to do here.</p><div className="row"><Link onClick={() => go('listen')}>Listen for a bit</Link>{l.canAdd && !l.as && <Link onClick={() => add()}>Something’s come back to me</Link>}</div></> : (
            <>
              <ul>{items.map((m) => {
                const s = m.media.find((x) => x.type.startsWith('audio/'))
                return <li key={m.id}>{m.kind === 'song' ? <div className="shelf__song"><Disc l={l} m={m} r={44} whole /><div><b className="note">{m.title}</b><p className="said">{who(m)}</p><Link onClick={() => open(items, m)}>Why this one</Link></div></div>
                  : m.kind === 'voice' && s ? <><b className="note">{m.title}</b><Voice l={l} media={s} w={Math.min(250, innerWidth - 170)} h={64} /><p>{s.words}</p><p className="said">{who(m)}</p></>
                  : m.kind === 'joke' ? <><p className="note">{m.text}</p><Joke m={m} /><p className="said">{who(m)}</p></>
                  : m.kind === 'saying' || m.kind === 'detail' ? <><p className="note">{m.kind === 'saying' ? `“${m.text}”` : m.text}</p><p className="said">{who(m)}</p></>
                  : m.kind === 'film' ? <><b className="note">{m.title || m.text || 'A film'}</b><p className="said"><b>{who(m)}</b>{m.when?.text}</p><div className="row"><Link onClick={() => setOn(on === m.id ? null : m.id)}>{on === m.id ? 'Switch it off' : 'Put it on'}</Link><Link onClick={() => open(items, m)}>Watch it properly</Link></div></>
                  : <button type="button" onClick={() => open(items, m)}><b className="note">{m.title || m.text}</b><span className="said"><b>{who(m)}</b>{m.when?.text}</span></button>}</li>
              })}</ul>
              {!items.length && <p>{thing.none}. {l.canAdd && !l.as ? 'It’s waiting for somebody.' : ''}</p>}
              {l.canAdd && !l.as && <Link onClick={() => add({ kind: SEED[thing.id as keyof typeof SEED] })}>{items.length ? 'Add another' : 'Bring the first one'}</Link>}
            </>)}
        </section>
      )}
    </main>
  )
}
