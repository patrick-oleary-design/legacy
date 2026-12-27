/** How each kind of memory stands on the line. What it says is all in the memory; this is only how it looks from here. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Media, Memory } from '../doc/types'
import type { Legacy } from '../safe/legacy'
import { loudness, now, toggle, useSound } from '../sound'
import { CALM, Link, time, useNear, useUrl, who } from '../ui'

export interface Room { W: number; H: number; top: number; bottom: number; line: number; tall: boolean; /** The person. */ them: number }
/** Where a picture's horizon is taken to be, so that it hangs on the line. */
const HZ = 0.68
export function fit(m: Media, size: number, r: Room) {
  const ratio = (m.width ?? 4) / (m.height ?? 3), cap = r.tall ? 128 : 100
  let h = Math.min((r.line - r.top) / HZ, Math.max(90, r.bottom - cap - r.line) / (1 - HZ)) * size
  if (r.tall) h = Math.min(h, (r.W * 0.84) / ratio)
  h = Math.min(h, (r.W * 0.7) / ratio * (r.tall ? 2 : 1))
  return { w: Math.round(h * ratio), h: Math.round(h), top: Math.round(r.line - HZ * h) }
}
/** As much as fits, to the end of a sentence if there's one, and whether that's all of it. */
export function some(t: string, most: number): [string, boolean] {
  if (t.length <= most * 1.12) return [t, true]
  const cut = t.slice(0, most), stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('.\n'), cut.lastIndexOf('” '), cut.lastIndexOf('?'))
  return [(stop > most * 0.5 ? cut.slice(0, stop + 1) : cut.slice(0, cut.lastIndexOf(' ')) + ' …').trim(), false]
}

export function Said({ m }: { m: Memory }) {
  return <p className="said"><b>{who(m)}</b>{(m.when || m.where) && <span>{[m.when?.text, m.where].filter(Boolean).join('. ')}</span>}</p>
}

export function Photo({ l, m, media, w, h, open, still }: { l: Legacy; m: Memory; media: Media; w: number; h: number; open: () => void; still?: boolean }) {
  const [ref, near] = useNear<HTMLButtonElement>('0px 120% 0px 120%'), [u, failed] = useUrl(l, media, near), [here, set] = useState(false), film = media.type.startsWith('video/')
  return (
    <button type="button" ref={ref} className={`photo ${here ? 'is-here' : ''} ${still ? 'is-still' : ''}`} data-over style={{ width: w, height: h }} onClick={open} aria-label={`${film ? 'Play the film' : 'Look closer'}: ${media.words || m.title || m.text || 'untitled'}`}>
      {u && (film ? <video src={`${u}#t=0.9`} muted playsInline preload="metadata" onLoadedData={() => set(true)} /> : <img src={u} alt="" draggable={false} decoding="async" onLoad={() => set(true)} />)}
      {film && <i className="photo__play" aria-hidden><Play /></i>}
      {failed && <em>This one hasn’t come through.</em>}
    </button>
  )
}
export const Play = ({ on }: { on?: boolean }) => <svg viewBox="0 0 24 24" aria-hidden>{on ? <path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" /> : <path d="M8 4.6v14.8L20 12z" />}</svg>

/** A voice, in dust, along the line: louder is taller. What's been said already is lit. */
export function Voice({ l, media, w, h, className = '' }: { l: Legacy; media: Media; w: number; h: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null), [box, near] = useNear<HTMLDivElement>('0px 80% 0px 80%'), s = useSound(), on = s.id === media.id && s.on, waiting = s.id === media.id && s.waiting
  useEffect(() => {
    if (!near) return
    const c = ref.current!, g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1), n = 180
    c.width = w * dpr; c.height = h * dpr
    let loud: number[] = Array.from({ length: n }, () => 0.04), here = false, raf = 0, last = 0
    void loudness(l, media, n).then((x) => { loud = x; here = true }, () => {})
    const grains = Math.round(w * 4.2), r = Float32Array.from({ length: grains * 3 }, Math.random), up = new Float32Array(n)
    const draw = (ms: number) => {
      raf = requestAnimationFrame(draw)
      if (ms - last < (now().on ? 15 : 45)) return
      last = ms
      const t = ms / 1000, p = now(), mine = p.id === media.id, k = mine && media.seconds ? p.at / media.seconds : 0
      for (let i = 0; i < n; i++) up[i] += ((here ? loud[i] : 0.04) - up[i]) * 0.08
      const css = getComputedStyle(c), ink = css.color, lit = css.getPropertyValue('--lit')
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
      for (let i = 0; i < grains; i++) {
        const x = r[i * 3], j = Math.min(n - 1, Math.floor(x * n)), q = r[i * 3 + 1] * 2 - 1, z = r[i * 3 + 2], near_ = mine && p.on ? Math.exp(-((((x - k) * w) / 16) ** 2)) : 0
        const a = 0.02 + up[j] * (0.86 + (mine && p.on ? 0.14 * Math.sin(t * 13 + j) : 0)) + near_ * 0.1
        const y = h / 2 + q * Math.abs(q) ** 0.35 * a * h * 0.48 + (CALM ? 0 : Math.sin(t * 1.2 + z * 40) * 0.6)
        g.globalAlpha = 0.35 + 0.65 * z; g.fillStyle = mine && x < k ? lit : ink
        const d = 1.2 + 1.1 * z + near_ * 1.4
        g.fillRect(x * w, y, d, d)
      }
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [near, w, h, l, media])
  return (
    <div ref={box} className={`voice ${className}`} style={{ width: w + 96 }}>
      <button type="button" className="round" onClick={() => toggle(l, media)} aria-label={on ? 'Pause' : `Listen, ${time(media.seconds)}`} aria-busy={waiting}><Play on={on} /></button>
      <canvas ref={ref} style={{ width: w, height: h }} aria-hidden />
    </div>
  )
}

/** A record, half of it over the horizon. It goes round if there's something to hear. */
export function Disc({ l, m, r, whole }: { l: Legacy; m: Memory; r: number; whole?: boolean }) {
  const s = useSound(), media = m.media.find((x) => x.type.startsWith('audio/')), on = !!media && s.id === media.id && s.on
  return (
    <button type="button" className={`disc ${on ? 'is-on' : ''} ${whole ? 'is-whole' : ''}`} style={{ width: r * 2, height: whole ? r * 2 : r }} disabled={!media} onClick={() => media && toggle(l, media)} aria-label={media ? `${on ? 'Stop' : 'Play'} ${m.title ?? 'the song'}` : `${m.title ?? 'A song'}: there’s no recording`}>
      <svg viewBox="-100 -100 200 200" style={{ width: r * 2, height: r * 2 }} aria-hidden>
        <circle r="99" fill="#14151a" />
        {Array.from({ length: 13 }, (_, i) => <circle key={i} r={94 - i * 4.1} fill="none" stroke="#fff" strokeOpacity={[4, 9].includes(i) ? 0.3 : 0.1} strokeWidth=".7" />)}
        <path d="M0 0 L-52 -84 A99 99 0 0 1 -22 -96 Z M0 0 L52 84 A99 99 0 0 1 22 96 Z" fill="#fff" opacity=".09" />
        <circle r="35" className="disc__label" /><circle r="29" fill="none" stroke="#14151a" strokeOpacity=".35" strokeWidth=".8" />
        <path id={`arc-${m.id}`} d="M-22.5 0 A22.5 22.5 0 0 1 22.5 0" fill="none" /><text className="disc__text"><textPath href={`#arc-${m.id}`} startOffset="50%" textAnchor="middle">{(m.more ?? '').slice(0, 22)}</textPath></text>
        <circle r="3" fill="#fff" />
      </svg>
    </button>
  )
}

export function Joke({ m, open: from = false }: { m: Memory; open?: boolean }) {
  const [told, tell] = useState(from)
  return told ? <p className="joke__end" aria-live="polite">{m.more}</p> : <Link onClick={() => tell(true)}>Go on, then</Link>
}

/** One memory, standing on the line. */
export function Piece({ l, m, room: r, gap, size, open, before }: { l: Legacy; m: Memory; room: Room; gap: number; size: number; open: () => void; before?: ReactNode }) {
  const [ref, near] = useNear<HTMLElement>('0px -6% 0px -6%'), pic = m.media.find((x) => /^(image|video)\//.test(x.type)), sound = m.media.find((x) => x.type.startsWith('audio/'))
  const cls = `piece is-${m.kind} ${near ? 'is-in' : ''}`, base = { '--gap': gap } as CSSProperties
  if (pic && m.kind !== 'story' && m.kind !== 'song') {
    const b = fit(pic, size, r), [t] = some([m.title, m.text].filter(Boolean).join('. '), r.tall ? 150 : 120 + b.w / 5)
    return <figure ref={ref} className={cls} data-memory={m.id} style={{ ...base, width: Math.max(b.w, 270), paddingTop: b.top }}><Photo l={l} m={m} media={pic} w={b.w} h={b.h} open={open} /><figcaption>{before}{t && <p>{t}</p>}<Said m={m} /></figcaption></figure>
  }
  const up = (x: ReactNode) => <div className="up">{x}</div>, down = (x: ReactNode) => <div className="down">{x}</div>
  let a: ReactNode, b: ReactNode, w: string
  switch (m.kind) {
    case 'voice': {
      const vw = r.tall ? Math.min(250, r.W - 150) : 400
      w = `${vw + 96}px`
      return <article ref={ref} className={cls} data-memory={m.id} style={{ ...base, width: w }}>{up(<>{before}{m.asked && <p className="small">{m.asked}</p>}<h3 className="quote"><button type="button" onClick={open}>{m.title || 'In their own voice'}</button></h3></>)}
        {sound && <div className="on-line" style={{ top: r.line }}><Voice l={l} media={sound} w={vw} h={Math.min(150, (r.line - r.top) * 0.42)} /></div>}<div className="down is-clear"><p>{some(sound?.words ?? m.text ?? '', 170)[0]}</p><Said m={m} /></div></article>
    }
    case 'song': {
      const R = Math.min(r.tall ? 108 : 150, (r.line - r.top) * 0.44)
      return <article ref={ref} className={cls} data-memory={m.id} style={{ ...base, width: r.tall ? '78vw' : '30em' }}><div className="up" style={{ bottom: r.H - r.line + R + 26 }}>{before}<h3 className="quote"><button type="button" onClick={open}>{m.title}</button></h3></div><div className="on-line is-sunk" style={{ top: r.line - R }}><Disc l={l} m={m} r={R} /></div>{down(<><p>{some(m.text ?? '', 240)[0]}</p><Said m={m} /></>)}</article>
    }
    case 'saying': a = <blockquote className="quote is-big"><button type="button" onClick={open}>“{m.text}”</button></blockquote>; b = <>{m.more && <p>{m.more}</p>}<Said m={m} /></>; w = `min(calc(var(--big) * ${Math.max(6, Math.min(9.5, (m.text?.length ?? 0) / 4)).toFixed(1)}), 84vw)`; break
    case 'joke': a = <>{before}{m.title && <p className="small">{m.title}</p>}<h3 className="quote">{m.text}</h3></>; b = <><Joke m={m} /><Said m={m} /></>; w = 'min(calc(var(--quote) * 13), 82vw)'; break
    case 'detail': a = <>{before}{m.asked && <p className="small">{m.asked}</p>}<p className="note"><button type="button" onClick={open}>{m.text}</button></p></>; b = <Said m={m} />; w = 'min(17em, 76vw)'; break
    default: {
      const [t, all] = some(m.text ?? '', r.tall ? Math.max(170, (r.bottom - r.line - 130) * 1.25) : Math.max(230, (r.bottom - r.line - 96) * 3.3))
      a = <>{before}{m.asked && <p className="small">{m.asked}</p>}<h3 className="quote"><button type="button" onClick={open}>{m.title || some(m.text ?? '', 50)[0]}</button></h3></>
      b = <><div className={`tale ${t.length > 260 && !r.tall ? 'is-two' : ''}`}><p>{t}</p></div><div className="tale__end"><Said m={m} />{(!all || pic || sound) && <Link onClick={open}>{pic ? 'See it all' : 'Read on'}</Link>}</div></>
      w = t.length > 260 && !r.tall ? 'min(46em, 80vw)' : 'min(25em, 80vw)'
    }
  }
  return <article ref={ref} className={cls} data-memory={m.id} style={{ ...base, width: w }}>{up(a)}{down(b)}</article>
}
