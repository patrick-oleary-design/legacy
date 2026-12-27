import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import type { Memory, Teller } from './doc/types'
import { Begin } from './home/Begin'
import { Home } from './home/Home'
import { All } from './lenses/All'
import { hour, paint } from './lenses/light'
import { Listen } from './lenses/Listen'
import { Viewer } from './lenses/Viewer'
import { Walk, type Seed } from './lenses/Walk'
import { Compose } from './make/Compose'
import { Join } from './make/Join'
import { Keep } from './make/Keep'
import { Example, Kept, type Legacy } from './safe/legacy'
import * as passes from './safe/passes'
import { stop } from './sound'
import { Do, Link, Sheet, useLegacy } from './ui'
const Room = lazy(() => import('./room/Room').then((m) => ({ default: m.Room })))

type Lens = 'walk' | 'room' | 'listen' | 'all' | 'keep'
const LENSES: [Lens, string][] = [['walk', 'Walk'], ['room', 'Room'], ['listen', 'Listen'], ['all', 'Everything'], ['keep', 'Look after it']]
/** #/id/lens. A secret is only in the address for as long as it takes to read it. */
function route(): { id: string; lens: Lens } | null {
  const [, id, lens] = location.hash.match(/^#\/([\w-]+)(?:\/(\w+))?$/) ?? []
  return id ? { id, lens: LENSES.some(([l]) => l === lens) ? (lens as Lens) : 'walk' } : null
}
export function App() {
  const [at, setAt] = useState(route), [l, setL] = useState<Legacy | null>(null), [wrong, setWrong] = useState(''), [busy, setBusy] = useState(false), [beginning, begin] = useState(false), [landing, land] = useState(false)
  const go = useCallback((id?: string, lens: Lens = 'walk') => { stop(); history.pushState(null, '', id ? `#/${id}/${lens}` : '#/'); setAt(route()) }, [])
  const unlock = useCallback(async (secret: string) => {
    setBusy(true); setWrong('')
    try { const k = await Kept.open(secret); setL(k); history.replaceState(null, '', `#/${k.id}/walk`); setAt(route()); if (k.about?.question && !k.memories.some((m) => m.asked === k.about!.question)) land(true) } catch (e) { setWrong(e instanceof Error && 'status' in e ? e.message : 'That link doesn’t open anything. Check that all of it was copied.'); history.replaceState(null, '', '#/'); setAt(null) }
    setBusy(false)
  }, [])
  useEffect(() => {
    const read = () => {
      const k = location.hash.match(/^#k=([\w-]{20,60})$/)?.[1], f = location.hash.match(/^#begin=([\w-]{8,80})$/)?.[1]
      if (f) { passes.setFounder(f); history.replaceState(null, '', '#/'); begin(true); setAt(null) } else if (k) void unlock(k)
      else setAt(route())
    }
    read()
    addEventListener('hashchange', read); addEventListener('popstate', read)
    return () => { removeEventListener('hashchange', read); removeEventListener('popstate', read) }
  }, [unlock])
  useEffect(() => {
    if (!at || l?.id === at.id) return
    let on = true
    const kept = passes.all().find((x) => x.id === at.id)
    if (at.id !== 'example' && !kept) { go(); return }
    setBusy(true); setWrong('')
    ;(at.id === 'example' ? Example.open() : Kept.open(kept!.secret)).then((x) => { if (on) { l?.close(); setL(x) } }, (e: Error & { status?: number }) => { if (on) { setWrong(e.status === 401 ? `Your link to ${kept?.name ?? 'them'} has been closed by whoever looks after it.` : e.message); go() } }).finally(() => on && setBusy(false))
    return () => { on = false }
  }, [at, l, go])
  useEffect(() => { document.title = at && l ? `${l.person.name}, a Yore Legacy` : 'Yore Legacy' }, [at, l])
  const paste = (u: string) => { const k = u.match(/#(k|begin)=([\w-]{8,80})/); if (!k) setWrong('That doesn’t look like one of our links. It should have #k= in it.'); else location.hash = `${k[1]}=${k[2]}` }
  return (
    <>
      {at && l?.id === at.id ? <Open key={l.id} l={l} lens={at.lens} go={go} landing={landing} landed={() => land(false)} /> : !at ? <><header className="top"><span className="top__who">Yore Legacy</span></header><Home open={(id) => go(id)} begin={() => begin(true)} paste={paste} /></> : null}
      {busy && <p className="busy" role="status">Unlocking…</p>}
      {wrong && !at && <div className="notice" role="alert"><p>{wrong}</p><Link onClick={() => setWrong('')}>All right</Link></div>}
      {beginning && <Begin close={() => begin(false)} then={(k) => { begin(false); setL(k); go(k.id) }} />}
    </>
  )
}

function Open({ l, lens, go, landing, landed }: { l: Legacy; lens: Lens; go: (id?: string, lens?: Lens) => void; landing: boolean; landed: () => void }) {
  useLegacy(l)
  const [view, setView] = useState<{ list: string[]; id: string } | null>(null), [seed, setSeed] = useState<Seed | null>(null), [edit, setEdit] = useState<Memory>(), [menu, setMenu] = useState(false), [by, setBy] = useState<Teller | null>(null), p = l.person
  const to = (x: Lens) => { setMenu(false); if (x !== 'all') setBy(null); go(l.id, x) }, add = (s: Seed = {}) => { stop(); setMenu(false); setSeed(s) }
  const list = view ? view.list.map((id) => l.seen.find((m) => m.id === id)).filter((m): m is Memory => !!m) : [], now = view && list.find((m) => m.id === view.id)
  const open = (ms: Memory[], m: Memory) => setView({ list: ms.map((x) => x.id), id: m.id }), join = seed && l instanceof Kept && (l.sort === 'link' || (l.me && !l.me.relation && !p.self)) ? l : null
  useEffect(() => { if (lens === 'keep') paint(...hour(5, 7)) }, [lens])
  const links = LENSES.filter(([x]) => x !== 'keep' || l.canAdd).map(([x, name]) => [x, x === 'keep' && !l.canKeep ? 'Yours' : name] as const)
  return (
    <>
      <header className={`top ${lens !== 'walk' && lens !== 'room' ? 'is-solid' : ''}`}><button type="button" className="top__who" onClick={() => go()} aria-label={`${p.name}. Back to your people`}>{p.name}</button>
        <nav aria-label="Ways to see it">{links.map(([x, name]) => <Link key={x} on={lens === x} onClick={() => to(x)}>{name}</Link>)}{l.canAdd && !l.as && <Link onClick={() => add()}>Add</Link>}</nav><Link className="top__menu" onClick={() => setMenu(true)}>Menu</Link></header>
      {lens === 'walk' && <Walk l={l} open={open} add={add} go={to} by={(t) => { setBy(t); to('all') }} still={!!(view || seed || edit || menu || landing)} />}
      {lens === 'room' && <Suspense fallback={<p className="busy">Opening the door…</p>}><Room l={l} open={open} add={add} go={to} still={!!(view || seed || edit || menu)} /></Suspense>}
      {lens === 'listen' && <Listen key={l.as?.name ?? ''} l={l} />}
      {lens === 'all' && <All key={by?.id ?? ''} l={l} open={open} from={by} />}
      {lens === 'keep' && <Keep l={l} add={add} walk={() => to('walk')} gone={() => go()} />}
      {l.as && <div className="as" role="status"><span>This is what {l.as.name} sees</span><Link onClick={() => { l.seeAs(null); to('keep') }}>Stop</Link></div>}
      {menu && <Sheet label="Menu" close={() => setMenu(false)} className="menu"><div className="compose__top"><span>{p.name}</span><Link onClick={() => setMenu(false)}>Close</Link></div><ul>{links.map(([x, name]) => <li key={x}><button type="button" className={`quote is-big ${lens === x ? 'is-on' : ''}`} onClick={() => to(x)}>{name}</button></li>)}</ul><div className="row">{l.canAdd && !l.as && <Do onClick={() => add()}>Add a memory</Do>}<Link onClick={() => go()}>Your people</Link></div></Sheet>}
      {now && <Viewer l={l} list={list} m={now} turn={(m) => setView({ list: view.list.includes(m.id) ? view.list : [...view.list, m.id], id: m.id })} close={() => setView(null)} after={(m) => add({ after: m })} edit={(m) => setEdit(m)} />}
      {landing && l.about && <Sheet label="A question for you" close={landed} className="compose landing"><div className="compose__in"><p className="lead">{l.about.from ?? 'Somebody'} would like to ask you something{p.self ? '' : ` about ${p.name}`}.</p><h1 className="quote is-big">{l.about.question}</h1><p>You can write it, or say it out loud. A sentence is plenty. {p.self ? '' : `It goes with everything else people remember about ${p.name}, and it’s only seen by people who’ve been given a link.`}</p><div className="row"><Do onClick={() => { landed(); add({ asked: l.about!.question }) }}>I can answer that</Do><Link onClick={landed}>{`See ${p.name} first`}</Link></div></div></Sheet>}
      {join ? <Join l={join} close={() => setSeed(null)} then={() => setSeed({ ...seed })} /> : seed && <Compose key={`${seed.asked}${seed.after?.id}`} l={l} seed={seed} close={() => setSeed(null)} see={(m) => { setSeed(null); setView({ list: [...(view?.list ?? l.seen.map((x) => x.id)).filter((x) => x !== m.id), m.id], id: m.id }) }} />}
      {edit && <Compose l={l} seed={{}} edit={edit} close={() => setEdit(undefined)} see={() => setEdit(undefined)} />}
    </>
  )
}
