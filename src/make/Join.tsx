import { useState } from 'react'
import type { Kept } from '../safe/legacy'
import { Do, Link, Sheet, useTry, Wrong } from '../ui'
import { Field } from './fields'
/** Before somebody adds anything: who they are, so that it's got a name on it. */
export function Join({ l, close, then }: { l: Kept; close: () => void; then: () => void }) {
  const [name, setName] = useState(l.me?.name ?? ''), [rel, setRel] = useState(l.me?.relation ?? ''), { busy, wrong, go } = useTry(), p = l.person
  return (
    <Sheet label="Who’s telling it?" close={close} className="compose">
      <div className="compose__top"><span /><Link onClick={close}>Not now</Link></div>
      <form className="compose__in" onSubmit={(e) => { e.preventDefault(); void go(async () => { await (l.me ? l.becomeMe(name.trim(), rel.trim()) : l.join(name.trim(), rel.trim())); then() }) }}>
        <h2 className="quote">Who’s telling it?</h2>
        <p>What you add has your name on it, so {p.self ? 'they' : `people who come after`} know whose memory it is.</p>
        <Field label="Your name" value={name} set={setName} big autoFocus autoComplete="name" />
        <Field label={p.self ? 'And who are you to them?' : `And who are you to ${p.name}?`} placeholder={p.they === 'she' ? 'her niece, a friend from work' : p.they === 'he' ? 'his niece, a friend from work' : 'a niece, a friend from work'} value={rel} set={setRel} />
        <Wrong>{wrong}</Wrong>
        <div className="row"><Do type="submit" disabled={!name.trim() || !rel.trim() || busy}>{busy ? 'A moment…' : 'That’s me'}</Do></div>
      </form>
    </Sheet>
  )
}
