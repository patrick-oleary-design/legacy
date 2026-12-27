/** Everybody you've got, standing on the same line. */
import { useEffect, useRef, useState } from 'react'
import type { Shape } from '../doc/types'
import { draw, grainsFor, makeFigure } from '../dust/figure'
import { hour, paint } from '../lenses/light'
import * as passes from '../safe/passes'
import { CALM, Link } from '../ui'
type One = { id: string; name: string; under: string; shape?: Shape; memories: number; go: () => void }
export function Home({ open, begin, paste }: { open: (id: string) => void; begin: () => void; paste: (url: string) => void }) {
  const mine = passes.all(), [link, setLink] = useState<string | null>(null)
  const people: One[] = [...mine.map((k) => ({ id: k.id, name: k.name, under: k.memories ? `${k.memories} ${k.memories === 1 ? 'memory' : 'memories'}` : 'Just begun', shape: k.shape, memories: k.memories, go: () => open(k.id) })), { id: 'example', name: 'Edie', under: 'Invented, as an example', shape: { hair: 'bob', coat: true }, memories: 28, go: () => open('example') }, ...(passes.founder() ? [{ id: 'new', name: 'Someone else', under: 'Begin', memories: -7, go: begin }] : [])]
  const ref = useRef<HTMLCanvasElement>(null), box = useRef<HTMLUListElement>(null), key = people.map((x) => x.id + x.memories).join()
  useEffect(() => paint(...hour(0, 7)), [])
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1), us = people.map((p, i) => ({ ...p, f: makeFigure(p.shape ?? {}, undefined, i + 3), n: 0 }))
    let raf = 0, last = 0, w = 0, h = 0
    const size = () => { const b = box.current!; w = b.scrollWidth; h = b.querySelector('i')!.offsetHeight + 5; c.width = w * dpr; c.height = h * dpr; c.style.width = `${w}px`; c.style.height = `${h}px` }
    const seen = new ResizeObserver(size)
    seen.observe(box.current!); size()
    const step = (ms: number) => {
      raf = CALM && ms > 3000 ? 0 : requestAnimationFrame(step)
      if (ms - last < 32) return
      last = ms
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
      const li = [...box.current!.children] as HTMLElement[]
      us.forEach((u, i) => { const el = li[i]; if (!el) return; u.n += ((u.memories < 0 ? 190 : grainsFor(u.memories)) - u.n) * 0.03; draw(g, u.f, { x: el.offsetLeft + el.offsetWidth * 0.5, y: h - 6, tall: (h - 6) / 1.33, age: 45, phase: 0, go: 0, turn: 0.6 + 0.25 * Math.sin(i * 2.1), t: ms / 1000 + i * 5, grains: u.n, ink: '#ffffff', bright: true, wind: u.memories < 0 ? 2.5 : 1 }) })
    }
    raf = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(raf); seen.disconnect() }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <main className="home">
      <header><h1 className="quote is-big">{mine.length ? 'Your people' : 'Keep the people who made you.'}</h1><p>{mine.length ? 'As clear as they’ve been remembered.' : 'Yore Legacy is a private place to keep somebody: what they said, how they sounded, the photo everybody’s got a different story about. The people who knew them put it in, and it’s only for the people they give it to.'}</p></header>
      <div className="home__line"><div className="home__scroll"><canvas ref={ref} aria-hidden /><ul ref={box}>{people.map((p) => <li key={p.id}><button type="button" onClick={p.go}><i aria-hidden /><b>{p.name}</b><span>{p.under}</span></button></li>)}</ul></div></div>
      <footer>{link === null ? <Link onClick={() => setLink('')}>I’ve been sent a link</Link> : <form onSubmit={(e) => { e.preventDefault(); paste(link) }}><label>Paste it here <input value={link} onChange={(e) => setLink(e.target.value)} autoFocus autoComplete="off" /></label><button className="do" type="submit">Open it</button></form>}<p className="small">Everything’s locked on the device it’s made on. We can’t read any of it.</p></footer>
    </main>
  )
}
