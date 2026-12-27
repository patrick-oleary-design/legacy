/** Putting something in. Start with what it is, not with a form. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { cap, words } from '../doc/chapters'
import { prompts } from '../doc/questions'
import type { Kind, Memory } from '../doc/types'
import { parseWhen } from '../doc/when'
import type { Seed } from '../lenses/Walk'
import { newId } from '../safe/crypto'
import { EVERYONE, Kept, type Legacy } from '../safe/legacy'
import { Voice } from '../lenses/pieces'
import { CALM, Do, Link, Sheet, time, useTry, who, Wrong } from '../ui'
import { Audience, Choose, Field, Standing } from './fields'
import { record, take, type Got } from './media'

const WAYS = (they: string, them: string): { kind: Kind; name: string; under: string }[] => [
  { kind: 'story', name: 'Write it down', under: 'A story, or a few lines' },
  { kind: 'voice', name: 'Say it out loud', under: 'Record it now, as you’d tell it' },
  { kind: 'photo', name: 'A photo', under: 'And what was going on' },
  { kind: 'film', name: 'A film', under: 'Even a few seconds' },
  { kind: 'saying', name: they === 'I' ? 'Something I say' : `Something ${they}’d say`, under: `In ${them === 'me' ? 'my' : them === 'him' ? 'his' : them} own words` },
  { kind: 'joke', name: 'A joke', under: 'The good one, or the bad one' },
  { kind: 'song', name: 'A song', under: `One that’s ${them === 'me' ? 'mine' : them === 'him' ? 'his' : them === 'her' ? 'hers' : 'theirs'}` },
  { kind: 'detail', name: 'One small thing', under: 'These matter more than you’d think' },
]
const WORDS: Record<Kind, { main: string; hint: string; go: string }> = {
  story: { main: 'What happened?', hint: 'Start anywhere. You can come back and change it.', go: 'Add this story' }, voice: { main: 'What’s said, for anyone who can’t hear it', hint: 'You can leave this out.', go: 'Add this recording' },
  photo: { main: 'What’s going on in it?', hint: 'Who’s there, who took it, what happened next.', go: 'Add this photo' }, film: { main: 'What’s going on in it?', hint: '', go: 'Add this film' },
  saying: { main: 'The words', hint: '', go: 'Add this saying' }, joke: { main: 'How it starts', hint: '', go: 'Add this joke' }, song: { main: 'Why this one?', hint: '', go: 'Add this song' }, detail: { main: 'What was it?', hint: '“Two sugars, stirred four times.”', go: 'Add this' },
}
const ACCEPT: Partial<Record<Kind, string>> = { photo: 'image/*', film: 'video/*', voice: 'audio/*', song: 'audio/*' }

export function Compose({ l, seed, edit, close, see }: { l: Legacy; seed: Seed; edit?: Memory; close: () => void; see: (m: Memory) => void }) {
  const p = l.person, w = words(p), asks = useMemo(() => prompts(p), [p]), deck = useMemo(() => { const all = [...asks.small, ...asks.people, ...asks.big], done = new Set(l.memories.map((m) => m.asked)); return all.filter((q) => !done.has(q.text)) }, [asks, l])
  const [turned, turn] = useState(() => Math.floor(Math.random() * 7)), some = [0, 1, 2].map((i) => deck[(turned * 3 + i * 5) % Math.max(1, deck.length)]).filter((q, i, a) => q && a.indexOf(q) === i)
  const [kind, setKind] = useState<Kind | null>(edit?.kind ?? (seed.asked ? null : seed.kind) ?? null), [asked, setAsked] = useState(edit?.asked ?? seed.asked), [as, setAs] = useState(edit?.as ?? seed.as ?? '')
  const [title, setTitle] = useState(edit?.title ?? ''), [text, setText] = useState(edit?.text ?? ''), [more, setMore] = useState(edit?.more ?? ''), [when, setWhen] = useState(edit?.when?.text ?? ''), [where, setWhere] = useState(edit?.where ?? ''), [said, setSaid] = useState(edit?.media[0]?.words ?? '')
  const first = l.circles.length > 1 && seed.after && !seed.after.circles.includes(EVERYONE) ? seed.after.circles.filter((c) => l.circles.some((x) => x.id === c)) : [EVERYONE]
  const [circles, setCircles] = useState<string[]>(edit?.circles ?? first), [got, setGot] = useState<Got | null>(null), [kept, keep] = useState(edit?.media ?? []), [people, setPeople] = useState<{ name: string; circles: string[]; me: boolean }[]>(), [done, finish] = useState<Memory | null>(null)
  const { busy, wrong, go, setWrong } = useTry(), id = useRef(edit?.id ?? newId())
  useEffect(() => { if (l.canKeep && l instanceof Kept) void l.people().then((x) => setPeople(x.map((s) => ({ name: s.card.name, circles: s.circles, me: s.me }))), () => {}) }, [l])
  const url = useMemo(() => (got ? URL.createObjectURL(got.blob) : ''), [got])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  const file = (f?: File) => f && void go(async () => setGot(await take(f)))

  const year = parseWhen(when, p), needs = kind && ['photo', 'film', 'voice'].includes(kind), ready = !!kind && (needs ? !!(got || kept.length) : kind === 'song' ? !!title.trim() : kind === 'joke' ? !!(text.trim() && more.trim()) : !!text.trim())
  const touched = !!(text || title || got || more), [leave, setLeave] = useState(false), out = () => (touched && !done && !edit && !leave ? setLeave(true) : close())
  const save = () => go(async () => {
    const t = (s: string) => s.trim() || undefined, media = (got ? [got.media] : kept).map((m) => (m.type.startsWith('image/') && !said ? m : { ...m, words: t(said) }))
    const m: Memory = { id: id.current, kind: kind!, title: t(title), text: t(text), more: t(more), media, when: year, where: t(where), as: as || undefined, by: edit?.by ?? l.me!, after: edit?.after ?? seed.after?.id, asked, circles, made: edit?.made ?? new Date().toISOString(), ...(edit ? { changed: new Date().toISOString() } : {}) }
    await l.save({ memory: m, files: got ? new Map([[got.media.id, got.blob]]) : new Map() })
    if (edit) close()
    else finish(m)
  })

  if (done) return (
    <Sheet label="Added" close={close} className="compose is-done">
      <div className="compose__top"><span /><Link onClick={close}>Close</Link></div>
      <div className="compose__done"><Standing shape={p.shape} memories={l.memories.length} fresh={1} tall={Math.min(300, innerHeight * 0.36)} /><h2 className="quote">There’s a bit more of {p.self ? 'you' : p.name} now.</h2>
        <p>{!circles.length ? 'Only you can see it.' : circles.includes(EVERYONE) ? 'Everyone with a link can see it.' : `Only ${circles.map((c) => l.circles.find((x) => x.id === c)?.name).join(' and ')} can see it.`}{l.example ? ` ${p.name}’s only an example, so it’ll be gone when you close this page.` : ''}</p>
        <div className="row"><Do onClick={() => see(done)}>See it</Do><Link onClick={() => { finish(null); setKind(null); setAsked(undefined); setTitle(''); setText(''); setMore(''); setGot(null); keep([]); setSaid(''); setWhen(''); setWhere(''); id.current = newId(); turn(turned + 1) }}>Add something else</Link></div></div>
    </Sheet>
  )
  return (
    <Sheet label={edit ? 'Change it' : `Add to ${p.name}`} close={out} className="compose">
      <div className="compose__top">{kind && !edit ? <Link onClick={() => { setKind(null); setGot(null); setWrong('') }}>Back</Link> : <span />}<Link onClick={out}>{edit ? 'Leave it as it was' : 'Close'}</Link></div>
      {leave && <div className="compose__leave" role="alert"><p>You haven’t added this yet. If you close it now it’s gone.</p><div className="row"><Link onClick={close}>Close it</Link><Link onClick={() => setLeave(false)}>Carry on</Link></div></div>}
      <div className="compose__in">
        {asked ? <><p className="small">{seed.question || !l.about?.from ? 'The question' : `${l.about.from} would like to know`}</p><h2 className="quote">{asked}</h2></> : seed.after ? <><p className="small">After what {seed.after.by.name} said</p><h2 className="quote">What did it bring back?</h2></> : <h2 className="quote">{edit ? 'Change it' : p.self ? 'What would you like to put in?' : `What do you remember about ${p.name}?`}</h2>}
        {!kind ? (
          <>
            <ul className="ways">{WAYS(w.they, w.them).filter((x) => !asked || ['story', 'voice', 'photo', 'detail'].includes(x.kind)).map((x) => <li key={x.kind}><button type="button" onClick={() => setKind(x.kind)}><b>{x.name}</b><span>{x.under}</span></button></li>)}</ul>
            {!asked && !seed.after && some.length > 0 && <div className="deck"><h3>Or answer one of these</h3><ul>{some.map((q) => <li key={q.id}><button type="button" className="note" onClick={() => { setAsked(q.text); if (q.kind) setKind(q.kind); if (q.id.startsWith('as-')) setAs(q.id.slice(3)) }}>{q.text}</button></li>)}</ul><Link onClick={() => turn(turned + 1)}>Ask me something else</Link></div>}
          </>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); if (ready && !busy) void save() }}>
            {kind === 'voice' && <Recorder l={l} got={got} set={setGot} kept={!!kept.length && !got} />}
            {(kind === 'photo' || kind === 'film') && (
              <label className={`drop ${got || kept.length ? 'is-full' : ''}`} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); file(e.dataTransfer.files[0]) }}>
                <input type="file" accept={ACCEPT[kind]} onChange={(e) => file(e.target.files?.[0])} />
                {got ? (got.media.type.startsWith('video/') ? <video src={url} muted playsInline controls /> : <img src={url} alt="The one you chose" />) : null}
                <span>{busy ? 'Reading it…' : got || kept.length ? 'Choose another' : kind === 'photo' ? 'Choose a photo, or take one' : 'Choose a film, up to 80 MB'}</span>
              </label>
            )}
            {['story', 'photo', 'film', 'voice'].includes(kind) && !(kind === 'photo') && <Field label="A title, if it has one" value={title} set={setTitle} big={kind === 'story'} />}
            {kind === 'song' && <><Field label="What’s it called?" value={title} set={setTitle} big autoFocus /><Field label="Who’s it by?" value={more} set={setMore} /></>}
            {kind === 'voice' ? <Field label={WORDS.voice.main} note={WORDS.voice.hint} value={said} set={setSaid} lines={2} /> : <Field key={kind} label={WORDS[kind].main} note={WORDS[kind].hint} value={text} set={setText} lines={kind === 'story' ? 7 : 2} big={['saying', 'joke', 'detail'].includes(kind)} autoFocus={['story', 'saying', 'joke', 'detail'].includes(kind)} />}
            {kind === 'joke' && <Field label="How it ends" value={more} set={setMore} lines={2} big />}
            {kind === 'saying' && <Field label="When would you hear it?" value={more} set={setMore} />}
            {kind === 'song' && <label className="drop is-small"><input type="file" accept="audio/*" onChange={(e) => file(e.target.files?.[0])} /><span>{got ? `${got.media.name}, ${time(got.media.seconds)}. Choose another` : 'Put in a recording, if you’ve got one: them singing it is best'}</span></label>}
            <div className="pair"><Field label="When was it?" value={when} set={setWhen} placeholder={p.born ? `“1974”, “when ${w.they} ${p.they === 'they' && !p.self ? 'were' : 'was'} six”` : '“1974”, “the eighties”'} note={when && year ? (year.from === undefined ? 'Kept in your words. There’s no year in it, so it goes with the things that were always true.' : `That goes at ${year.from}${year.to !== year.from ? ` to ${year.to}` : ''}.`) : undefined} /><Field label="Where?" value={where} set={setWhere} /></div>
            {p.roles.length > 1 && !p.self && <Choose label={`Who was ${w.they} to you in this?`.replace('was they', 'were they')} of={[...p.roles.map((r) => ({ id: r, name: cap(r) })), { id: '', name: 'None of those' }]} value={[as]} set={([v]) => setAs(v)} />}
            <Audience l={l} value={circles} set={setCircles} people={people} />
            <Wrong>{wrong}</Wrong>
            <div className="row"><Do type="submit" disabled={!ready || busy}>{busy ? 'Locking it up…' : edit ? 'Save it' : WORDS[kind].go}</Do><p className="small">{l.me ? `From ${who({ by: l.me } as Memory)}` : ''}</p></div>
          </form>
        )}
      </div>
    </Sheet>
  )
}

function Recorder({ l, got, set, kept }: { l: Legacy; got: Got | null; set: (g: Got | null) => void; kept: boolean }) {
  const [on, setOn] = useState(false), [secs, setSecs] = useState(0), rec = useRef<Awaited<ReturnType<typeof record>> | null>(null), level = useRef<number[]>([]), ref = useRef<HTMLCanvasElement>(null), { busy, wrong, go } = useTry()
  useEffect(() => () => rec.current?.cancel(), [])
  useEffect(() => {
    if (!on) return
    const t0 = performance.now(), t = setInterval(() => setSecs((performance.now() - t0) / 1000), 200), c = ref.current!, g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight, r = Float32Array.from({ length: 4000 }, Math.random)
    c.width = W * dpr; c.height = H * dpr
    let raf = 0
    const step = () => {
      raf = requestAnimationFrame(step)
      const lv = level.current, n = Math.floor(W / 4), css = getComputedStyle(c)
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = css.getPropertyValue('--lit')
      for (let i = 0; i < n; i++) { const v = lv[lv.length - n + i] ?? 0; for (let k = 0; k < 3 + v * 22; k++) { const a = r[(i * 31 + k * 7) % 4000], b = r[(i * 17 + k * 13) % 4000] * 2 - 1; g.globalAlpha = 0.4 + 0.6 * a; g.fillRect(i * 4 + a * 4, H / 2 + b * (0.03 + v) * H * 0.48, 1.8, 1.8) } }
    }
    if (!CALM) step()
    return () => { clearInterval(t); cancelAnimationFrame(raf) }
  }, [on])
  const start = () => go(async () => { level.current = []; rec.current = await record((x) => level.current.push(x)); setSecs(0); set(null); setOn(true) })
  const end = () => go(async () => { setOn(false); const g = await rec.current!.stop(); rec.current = null; set(g) })
  // (played back from here: it hasn't been anywhere yet)
  const here = useMemo(() => (got ? ({ blob: async () => got.blob, url: async () => URL.createObjectURL(got.blob) } as unknown as Legacy) : null), [got])
  return (
    <div className="recorder">
      {got && here ? <Voice l={here} media={got.media} w={Math.min(420, innerWidth - 150)} h={96} /> : <div className="recorder__live"><button type="button" className={`round ${on ? 'is-rec' : ''}`} disabled={busy} onClick={on ? end : start} aria-label={on ? 'Stop recording' : 'Start recording'}><i /></button>{on ? <canvas ref={ref} aria-hidden /> : <p>{kept ? 'There’s a recording here already. Record another, or leave it.' : 'Press, and tell it the way you’d tell it across a table.'}</p>}</div>}
      <p className="small" aria-live="off">{on ? time(secs) : got ? <Link onClick={() => { set(null) }}>Do it again</Link> : <label className="link"><input type="file" accept="audio/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void go(async () => set(await take(f))) }} /><span>Or put in one you’ve got</span></label>}</p>
      <Wrong>{wrong}</Wrong>
      {!l.example && !got && !on && <p className="small">It’s locked on this device before it goes anywhere.</p>}
    </div>
  )
}
