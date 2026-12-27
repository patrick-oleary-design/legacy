/**
 * Sit and listen. The same memories with nothing to look at: voices and songs
 * as they are, and everything else read out. It's here because some people
 * can't see a screen, and to keep us honest: if it can be heard as well as
 * walked through, it can go into whatever comes next.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { canYears, chapters } from '../doc/chapters'
import type { Memory } from '../doc/types'
import { FEW, grainsFor, MOST } from '../dust/figure'
import { Portrait } from '../dust/Portrait'
import { Standing } from '../make/fields'
import type { Legacy } from '../safe/legacy'
import { play, stop, useSound } from '../sound'
import { Link, useUrl, who } from '../ui'
import { hour, paint } from './light'
import { Play } from './pieces'

/** What's said for each, and what's shown while it is. */
export function spoken(m: Memory): string[] {
  const pic = m.media.find((x) => /^(image|video)\//.test(x.type)), at = [m.when?.text, m.where].filter(Boolean).join(', ')
  return [`From ${m.by.name}, ${m.by.relation}${at ? `. ${at}` : ''}.`, m.asked, m.title, pic?.words && `${pic.type.startsWith('video/') ? 'A film' : 'A photograph'}. ${pic.words}`, ...(m.text ?? '').split(/\n{2,}/), m.kind === 'song' ? m.more && `By ${m.more}.` : m.more].filter((x): x is string => !!x)
}
/** Only voices that live on this device: some browsers send what's read out to a company to be spoken, and these words aren't theirs. */
function reader(): SpeechSynthesisVoice | null {
  const v = typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices().filter((x) => x.localService)
  return v.find((x) => x.lang === 'en-GB') ?? v.find((x) => x.lang.startsWith('en')) ?? null
}
export function Listen({ l }: { l: Legacy }) {
  const p = l.person, seen = l.seen, list = useMemo(() => chapters(p, seen, [], canYears(p, seen) ? 'years' : 'people').flatMap((c) => c.memories), [p, seen]), [i, setI] = useState(0), [on, setOn] = useState(false), [line, setLine] = useState(0), m = list[i], lines = m ? spoken(m) : [], clip = m?.media.find((x) => x.type.startsWith('audio/')), s = useSound(), turn = useRef(0), [src] = useUrl(l, p.portrait)
  useEffect(() => { paint(...hour(1, 7)); return () => { turn.current++; stop(); if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel() } }, [])
  useEffect(() => { if (typeof speechSynthesis !== 'undefined') speechSynthesis.getVoices() }, [])
  useEffect(() => {
    if (!on || !m) return
    const me = ++turn.current, still = () => me === turn.current, wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)), next = () => { if (still()) { if (i < list.length - 1) { setLine(0); setI(i + 1) } else { setOn(false); setI(0); setLine(0) } } }
    void (async () => {
      // (a recording says who it is first, and then it's left to speak)
      for (let k = line; k < (clip ? 1 : lines.length); k++) {
        if (!still()) return
        setLine(k)
        const v = reader()
        if (v) await new Promise<void>((done) => { const u = new SpeechSynthesisUtterance(lines[k]); u.voice = v; u.rate = 0.92; u.onend = u.onerror = () => done(); speechSynthesis.speak(u) })
        else await wait(900 + lines[k].length * 62)
        await wait(k ? 420 : 700)
      }
      if (!still()) return
      if (clip) { setLine(1); void play(l, clip, () => void wait(1200).then(next)) } else { await wait(1300); next() }
    })()
    return () => { turn.current++; stop(); if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel() }
  }, [on, i]) // eslint-disable-line react-hooks/exhaustive-deps
  const go = (d: number) => { stop(); setLine(0); setI(Math.max(0, Math.min(list.length - 1, i + d))) }, vivid = (grainsFor(seen.length) - FEW) / (MOST - FEW), size = Math.min(innerHeight * 0.36, innerWidth * 0.62, 400)
  return (
    <main className="listen">
      <div className="listen__them">{src ? <Portrait src={src} vivid={vivid} w={Math.round(size * 0.8)} h={Math.round(size)} /> : <Standing shape={p.shape} memories={seen.length} tall={Math.round(size * 0.88)} turn={0.55} />}</div>
      {m ? <><div className="listen__now" aria-live="off"><p className="small">{who(m)}</p><p className="quote" key={`${i}.${line}`}>{!on && line === 0 ? m.title || (m.kind === 'saying' ? `“${m.text}”` : lines[1] ?? lines[0]) : clip && line ? m.title || 'Listen' : lines[line]}</p></div>
        <div className="listen__do"><Link disabled={!i} onClick={() => go(-1)}>Before</Link><button type="button" className="round is-big" onClick={() => setOn(!on)} aria-label={on ? 'Stop' : 'Listen'} aria-busy={s.waiting}><Play on={on} /></button><Link disabled={i >= list.length - 1} onClick={() => go(1)}>After</Link></div>
        <p className="small">{i + 1} of {list.length}</p></> : <div className="listen__now"><p className="quote">There’s nothing to listen to yet.</p></div>}
    </main>
  )
}
