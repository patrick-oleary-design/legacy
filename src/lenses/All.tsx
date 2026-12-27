/** Everything at once, in words and pictures. The plainest way in, and the quickest to find something with. */
import { useEffect, useState } from 'react'
import { canYears, chapters } from '../doc/chapters'
import type { Kind, Memory, Teller } from '../doc/types'
import type { Legacy } from '../safe/legacy'
import { Link, useLegacy, useNear, useUrl, who } from '../ui'
import { hour, paint } from './light'
import { Play, some } from './pieces'
const MANY: Record<Kind, string> = { story: 'Stories', photo: 'Photos', film: 'Films', voice: 'Voices', saying: 'Sayings', joke: 'Jokes', song: 'Songs', detail: 'Small things' }

function Card({ l, m, open }: { l: Legacy; m: Memory; open: () => void }) {
  const pic = m.media.find((x) => /^(image|video)\//.test(x.type)), [ref, near] = useNear<HTMLLIElement>('600px'), [u] = useUrl(l, pic, near), film = pic?.type.startsWith('video/')
  return (
    <li ref={ref} className={`card is-${m.kind}`}><button type="button" onClick={open}>
      {pic && <span className="card__pic" style={{ aspectRatio: `${pic.width ?? 4} / ${pic.height ?? 3}` }}>{u && (film ? <video src={`${u}#t=0.9`} muted playsInline preload="metadata" /> : <img src={u} alt={pic.words ?? ''} />)}{film && <i className="photo__play"><Play /></i>}</span>}
      {['voice', 'song'].includes(m.kind) && <i className="card__play"><Play /></i>}
      {m.asked && <span className="small">{m.asked}</span>}
      {(m.title || ['saying', 'joke', 'detail'].includes(m.kind)) && <b className={m.kind === 'detail' ? 'note' : 'quote'}>{m.kind === 'saying' ? `“${m.text}”` : m.kind === 'joke' || m.kind === 'detail' ? m.text : m.title}</b>}
      {m.text && !['saying', 'joke', 'detail'].includes(m.kind) && <span>{some(m.text, 190)[0]}</span>}
      <span className="said"><b>{who(m)}</b><span>{m.when?.text}</span></span>
    </button></li>
  )
}
export function All({ l, open, from }: { l: Legacy; open: (list: Memory[], m: Memory) => void; from: Teller | null }) {
  useLegacy(l)
  const [kind, setKind] = useState<Kind | null>(null), [by, setBy] = useState<string | null>(from?.id ?? null), seen = l.seen, p = l.person
  useEffect(() => paint(...hour(5, 7)), [])
  const list = chapters(p, seen, [], canYears(p, seen) ? 'years' : 'people').flatMap((c) => c.memories).filter((m) => (!kind || m.kind === kind) && (!by || m.by.id === by)), tellers = [...new Map(seen.map((m) => [m.by.id, m.by])).values()], kinds = (Object.keys(MANY) as Kind[]).filter((k) => seen.some((m) => m.kind === k)), t = tellers.find((x) => x.id === by)
  return (
    <main className="all"><header><h1 className="quote is-big">{t ? `What ${t.name} kept` : 'Everything'}</h1>
      <div className="all__by" role="group" aria-label="What kind"><Link on={!kind} onClick={() => setKind(null)}>All of it</Link>{kinds.map((k) => <Link key={k} on={kind === k} onClick={() => setKind(kind === k ? null : k)}>{MANY[k]}</Link>)}</div>
      {tellers.length > 1 && <div className="all__by" role="group" aria-label="Who from"><Link on={!by} onClick={() => setBy(null)}>From everyone</Link>{tellers.map((x) => <Link key={x.id} on={by === x.id} onClick={() => setBy(by === x.id ? null : x.id)}>{x.name}</Link>)}</div>}</header>
      {list.length ? <ul className="cards">{list.map((m) => <Card key={m.id} l={l} m={m} open={() => open(list, m)} />)}</ul> : <p>{seen.length ? 'Nothing like that yet.' : 'There’s nothing here yet.'}</p>}
    </main>
  )
}
