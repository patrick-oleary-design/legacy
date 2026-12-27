import { useState } from 'react'
import type { Person } from '../doc/types'
import { Choose, Field } from '../make/fields'
import { PersonForm } from '../make/PersonForm'
import { Kept, linkTo } from '../safe/legacy'
import * as passes from '../safe/passes'
import { Do, Link, Sheet, useTry, Wrong } from '../ui'
import { Share } from '../make/fields'
export function Begin({ close, then }: { close: () => void; then: (l: Kept) => void }) {
  const [p, set] = useState<Person>({ name: '', life: 'unsaid', they: 'they', roles: [] }), [name, setName] = useState(''), [rel, setRel] = useState(''), [made, setMade] = useState<Kept | null>(null), { busy, wrong, go } = useTry()
  if (made) return <Sheet label="Begun" close={() => then(made)} className="compose"><div className="compose__top"><span /><span /></div><div className="compose__in"><h2 className="quote">{p.self ? 'You’ve begun.' : `${made.person.name}’s begun.`}</h2><p>This is your own link. It’s how you get back in on another phone or computer, and nobody else has it, so nobody can find it for you. Keep it with your passwords.</p><Share url={linkTo(made.secret)} what="Your own link" /><div className="row"><Do onClick={() => then(made)}>I’ve kept it</Do></div></div></Sheet>
  return (
    <Sheet label="Begin" close={close} className="compose"><div className="compose__top"><span /><Link onClick={close}>Close</Link></div>
      <form className="compose__in" onSubmit={(e) => { e.preventDefault(); void go(async () => { const q = { ...p, name: p.name.trim(), ...(p.self ? { life: 'living' as const } : {}) }; setMade(await Kept.begin(q, { name: p.self ? q.name : name.trim(), relation: p.self ? 'myself' : rel.trim() }, ['Family', 'Friends'], passes.founder() ?? '')) }) }}>
        <h2 className="quote">Who would you like to keep?</h2>
        <Choose label="It’s about" of={[{ id: 'them', name: 'Somebody I know' }, { id: 'me', name: 'Me' }]} value={[p.self ? 'me' : 'them']} set={([v]) => set({ ...p, self: v === 'me' || undefined })} />
        <PersonForm p={p} set={set} start />
        {!p.self && <div className="pair"><Field label="Your name" value={name} set={setName} /><Field label={`And who are you to ${p.name.trim() || 'them'}?`} value={rel} set={setRel} placeholder="his niece" /></div>}
        <Wrong>{wrong}</Wrong><div className="row"><Do type="submit" disabled={busy || !p.name.trim() || (!p.self && (!name.trim() || !rel.trim()))}>{busy ? 'Cutting the keys…' : 'Begin'}</Do></div>
      </form></Sheet>
  )
}
