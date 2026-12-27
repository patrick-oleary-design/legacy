import { useState } from 'react'
import type { Person, Shape } from '../doc/types'
import { parseWhen } from '../doc/when'
import { Choose, Field, Standing } from './fields'
const ROLES = ['mother', 'father', 'daughter', 'son', 'sister', 'brother', 'grandmother', 'grandfather', 'aunt', 'uncle', 'wife', 'husband', 'partner', 'cousin', 'friend', 'neighbour', 'teacher', 'colleague']
/** Who it's about. Nothing here has to be known. */
export function PersonForm({ p, set, start }: { p: Person; set: (p: Person) => void; /** The first time: only what's needed. */ start?: boolean }) {
  const up = (x: Partial<Person>) => set({ ...p, ...x }), [born, setBorn] = useState(p.born?.text ?? ''), [died, setDied] = useState(p.died?.text ?? ''), [other, setOther] = useState(''), s = p.shape ?? {}, shape = (x: Partial<Shape>) => up({ shape: { ...s, ...x } }), roles = [...new Set([...ROLES, ...p.roles])]
  return (
    <>
      <Field label={p.self ? 'What do people call you?' : 'What do people call them?'} value={p.name} set={(name) => up({ name })} big autoFocus={start} />
      {!start && <Field label="Their whole name, if it’s different" value={p.full ?? ''} set={(full) => up({ full: full || undefined })} />}
      {!p.self && <Choose label="Say" of={[{ id: 'he', name: 'he' }, { id: 'she', name: 'she' }, { id: 'they', name: 'they' }]} value={[p.they]} set={([they]) => up({ they })} />}
      {!p.self && <Choose label="Are they still living?" of={[{ id: 'living', name: 'Yes' }, { id: 'passed', name: 'They’ve died' }, { id: 'unsaid', name: 'I’d rather not say' }]} value={[p.life]} set={([life]) => up({ life, ...(life === 'passed' ? {} : { died: undefined }) })} />}
      <Choose many label={p.self ? 'Who are you, to people?' : 'Who are they to people? Everyone who adds something says which.'} of={roles.map((r) => ({ id: r, name: r }))} value={p.roles} set={(roles_) => up({ roles: roles_ })} />
      <div className="pair"><Field label="Something else?" placeholder="godfather, goalkeeper" value={other} set={setOther} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); const o = other.trim().toLowerCase(); if (o) up({ roles: [...new Set([...p.roles, o])] }); setOther('') } }} onBlur={() => { const o = other.trim().toLowerCase(); if (o) up({ roles: [...new Set([...p.roles, o])] }); setOther('') }} /><span /></div>
      <div className="pair"><Field label={p.self ? 'When were you born?' : 'When were they born?'} note="A year will do. With one, they grow up as you walk." value={born} set={(t) => { setBorn(t); up({ born: parseWhen(t) }) }} />{p.life === 'passed' && !p.self && <Field label="When did they die?" value={died} set={(t) => { setDied(t); up({ died: parseWhen(t) }) }} />}</div>
      {!start && <Field label="A sentence that couldn’t be about anybody else" value={p.line ?? ''} set={(line) => up({ line: line || undefined })} lines={2} />}
      {!start && (
        <div className="dress">
          <Standing shape={s} memories={60} tall={230} turn={0.45} />
          <div>
            <Choose label="How would you know them from across the road? Their hair" of={[{ id: 'short', name: 'short' }, { id: 'bob', name: 'to the jaw' }, { id: 'long', name: 'long' }, { id: 'none', name: 'not much' }]} value={[s.hair ?? 'short']} set={([hair]) => shape({ hair })} />
            <Choose many label="And" of={[{ id: 'coat', name: 'a coat' }, { id: 'skirt', name: 'a skirt' }, { id: 'hat', name: 'a cap' }, { id: 'stick', name: 'a stick' }]} value={(['coat', 'skirt', 'hat', 'stick'] as const).filter((k) => s[k])} set={(v) => shape({ coat: v.includes('coat'), skirt: v.includes('skirt'), hat: v.includes('hat'), stick: v.includes('stick') })} />
            <Choose label="They’re" of={[{ id: '0', name: 'slight' }, { id: '0.5', name: 'in between' }, { id: '1', name: 'broad' }]} value={[String(s.build ?? 0.5)]} set={([b]) => shape({ build: Number(b) })} />
          </div>
        </div>
      )}
    </>
  )
}
