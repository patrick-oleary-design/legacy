/** One memory, by itself, with room to look at it. */
import { useEffect, useRef, useState } from 'react'
import type { Memory } from '../doc/types'
import { EVERYONE, type Legacy } from '../safe/legacy'
import { stop } from '../sound'
import { Link, Sheet, useTry, useUrl, who, Wrong } from '../ui'
import { Disc, Joke, Voice } from './pieces'

export const forWhom = (l: Legacy, m: Memory) => (!m.circles.length ? 'Only you can see this' : m.circles.includes(EVERYONE) ? 'Everyone with a link can see this' : `Only ${m.circles.map((c) => l.circles.find((x) => x.id === c)?.name).filter(Boolean).join(' and ')} can see this`)

function Pic({ l, m }: { l: Legacy; m: Memory }) {
  const pic = m.media.find((x) => /^(image|video)\//.test(x.type))!, [u, failed] = useUrl(l, pic), film = pic.type.startsWith('video/')
  return (
    <figure className="viewer__pic" style={{ '--ratio': (pic.width ?? 4) / (pic.height ?? 3) } as React.CSSProperties}>
      {u && (film ? <video src={u} controls autoPlay playsInline onPlay={stop} aria-label={pic.words} /> : <img src={u} alt={pic.words || m.title || ''} />)}
      {failed && <p>This one hasn’t come through. Try again in a minute.</p>}
    </figure>
  )
}
export function Viewer({ l, list, m, turn, close, after, edit }: { l: Legacy; list: Memory[]; m: Memory; turn: (m: Memory) => void; close: () => void; after: (m: Memory) => void; edit: (m: Memory) => void }) {
  const i = list.findIndex((x) => x.id === m.id), swipe = useRef<{ x: number; y: number } | null>(null), [sure, ask] = useState(false), { busy, wrong, go } = useTry()
  const step = (d: number) => { const n = list[i + d]; if (n) { stop(); turn(n) } }
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { ask(false); box.current?.scrollTo(0, 0) }, [m.id])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (/^(VIDEO|AUDIO|INPUT)$/.test((e.target as HTMLElement).tagName)) return; if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1) }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const pic = m.media.some((x) => /^(image|video)\//.test(x.type)), sound = m.media.find((x) => x.type.startsWith('audio/')), before = m.after ? l.seen.find((x) => x.id === m.after) : undefined, next = l.seen.filter((x) => x.after === m.id), mine = l.isMine(m)
  const vw = Math.min(520, innerWidth - 150)
  return (
    <Sheet label={m.title || `From ${m.by.name}`} close={() => { stop(); close() }} className="viewer">
      <div className="viewer__top"><p>{i + 1} of {list.length}</p><Link onClick={() => { stop(); close() }}>Back</Link></div>
      <div className={`viewer__in ${pic ? 'has-pic' : ''}`} key={m.id} ref={box} onPointerDown={(e) => { swipe.current = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY } : null }} onPointerUp={(e) => { const s = swipe.current; if (s && Math.abs(e.clientX - s.x) > 60 && Math.abs(e.clientY - s.y) < 50) step(e.clientX < s.x ? 1 : -1) }}>
        {pic && <Pic l={l} m={m} />}
        <div className="viewer__words">
          {m.asked && <p className="small">{m.asked}</p>}
          {m.kind === 'song' && <Disc l={l} m={m} r={Math.min(130, innerWidth * 0.3)} whole />}
          {m.kind === 'saying' ? <h2 className="quote is-big">“{m.text}”</h2> : m.title && m.kind !== 'joke' ? <h2 className="quote">{m.title}</h2> : null}
          {m.kind === 'joke' && <>{m.title && <p className="small">{m.title}</p>}<h2 className="quote">{m.text}</h2><Joke m={m} /></>}
          {m.kind === 'song' && m.more && <p className="small">{m.more}</p>}
          {sound && m.kind !== 'song' && <Voice l={l} media={sound} w={vw} h={120} />}
          {sound?.words && m.kind !== 'song' && <p className="viewer__said">{sound.words}</p>}
          {m.text && !['saying', 'joke'].includes(m.kind) && <div className={m.kind === 'detail' ? 'note' : 'prose'}>{m.text.split(/\n{2,}/).map((t, k) => <p key={k}>{t}</p>)}</div>}
          {m.kind === 'saying' && m.more && <p>{m.more}</p>}
          <p className="said"><b>{who(m)}</b><span>{[m.when?.text, m.where].filter(Boolean).join('. ')}</span></p>
          {(before || next.length > 0) && <ul className="viewer__also">{before && <li><Link onClick={() => turn(before)}>{`What ${before.by.name} said`}</Link></li>}{next.map((x) => <li key={x.id}><Link onClick={() => turn(x)}>{`What ${x.by.name} remembers`}</Link></li>)}</ul>}
          {l.canAdd && !l.as && (
            <div className="viewer__do">
              <p className="small">{forWhom(l, m)}.</p>
              <Link onClick={() => after(m)}>{mine ? 'Add to this' : 'This brings something back'}</Link>
              {mine && <Link onClick={() => edit(m)}>Change it</Link>}
              {(mine || l.canKeep) && !l.example && !sure && <Link onClick={() => ask(true)}>Take it out</Link>}
              {sure && <p className="viewer__sure" role="alert">Take it out for good? There’s no getting it back. <Link disabled={busy} onClick={() => void go(async () => { await l.remove(m.id); stop(); close() })}>Yes, take it out</Link><Link onClick={() => ask(false)}>No</Link></p>}
              <Wrong>{wrong}</Wrong>
            </div>
          )}
        </div>
      </div>
      <div className="viewer__foot"><Link disabled={i <= 0} onClick={() => step(-1)}>Before</Link><Link disabled={i >= list.length - 1} onClick={() => step(1)}>After</Link></div>
    </Sheet>
  )
}
