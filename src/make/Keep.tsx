/** Looking after it: who can see it, what's been asked, and making sure it outlasts everything else. */
import { useCallback, useEffect, useState } from 'react'
import { cap } from '../doc/chapters'
import { makeCopy } from '../doc/copy'
import { prompts } from '../doc/questions'
import type { Person } from '../doc/types'
import type { Seed } from '../lenses/Walk'
import { count } from '../lenses/Walk'
import { EVERYONE, Kept, linkTo, type Legacy, type Role, type Someone } from '../safe/legacy'
import * as passes from '../safe/passes'
import { Do, Link, Sheet, useLegacy, useTry, Wrong } from '../ui'
import { Choose, Field, Share, Standing } from './fields'
import { picture, type Got } from './media'
import { Join } from './Join'
import { PersonForm } from './PersonForm'

const CAN: Record<Role, string> = { reader: 'can read', teller: 'can read and add', keeper: 'looks after it' }

export function Keep({ l, add, gone, walk }: { l: Legacy; add: (s?: Seed) => void; gone: () => void; walk: () => void }) {
  useLegacy(l)
  const p = l.person, kept = l instanceof Kept ? l : null, [people, setPeople] = useState<Someone[] | null>(null), [sheet, open] = useState<'link' | 'person' | 'ask' | 'circle' | 'me' | null>(null), [asked, ask] = useState<string>(), { busy, wrong, go } = useTry()
  const load = useCallback(() => { if (kept?.canKeep) void kept.people().then(setPeople, () => {}) }, [kept])
  useEffect(load, [load])
  const [saving, save] = useState(''), [ending, end] = useState(''), tellers = new Set(l.memories.map((m) => m.by.id)).size, mine = l.memories.filter((m) => l.isMine(m)).length
  const download = () => go(async () => {
    save('Gathering it up…')
    const { file, missing } = await makeCopy(l, (i, n) => save(`Unlocking ${i} of ${n}…`)), a = document.createElement('a')
    a.href = URL.createObjectURL(file); a.download = `${p.name.replace(/[^\p{L}\p{N} _-]/gu, '')}.yore.zip`; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60000)
    save(missing ? `Saved, but ${missing} of the pictures or recordings wouldn’t come. Try again before you rely on it.` : 'Saved. It isn’t locked, so keep it where you’d keep a photo album.')
  })
  const name = (c: string) => l.circles.find((x) => x.id === c)?.name ?? ''
  return (
    <main className="keep">
      <header className="keep__head"><Standing shape={p.shape} memories={l.memories.length} tall={Math.min(230, innerHeight * 0.28)} />
        <div><h1 className="quote is-big">{p.self ? 'You, so far' : `${p.name}, so far`}</h1><p>{l.memories.length ? `${l.memories.length === 1 ? 'One memory' : `${l.memories.length} memories`}, from ${count(tellers)}${mine && tellers > 1 ? `. ${mine === 1 ? 'One of them is' : `${mine} of them are`} yours` : ''}.` : 'Nothing yet. The first one’s the hardest, so make it a small one.'}</p>
          {l.example && <p className="small">This is an example. You can press anything: what you change stays on this page, and goes when you close it.</p>}
          <div className="row"><Do onClick={() => add()}>{p.self ? 'Add something' : 'Add a memory'}</Do><Link onClick={() => open('ask')}>Ask a question</Link></div></div></header>

      {l.canKeep && (
        <section><h2 className="quote">Who’s here</h2>
          <p>Each person has a link of their own. It’s the key as well as the address, so give each one to one person, and don’t post it anywhere.</p>
          {people && <ul className="people">{people.map((x) => <Row key={x.id} x={x} l={kept!} name={name} load={load} walk={walk} self={() => open('me')} />)}</ul>}
          {l.example && <ul className="people">{([['Ruth', 'her daughter', ['Family']], ['Maureen', 'her friend', ['Friends']], ['Somebody from the chapel', '', []]] as const).map(([n, r, c]) => <li key={n}><div><b>{n}{r && `, ${r}`}</b><span>{c.length ? `In ${c[0]}` : 'Sees what everyone sees'}</span></div><Link onClick={() => { l.seeAs({ name: n, circles: [EVERYONE, ...l.circles.filter((x) => (c as readonly string[]).includes(x.name)).map((x) => x.id)] }); walk() }}>{`See it as ${n.split(' ')[0]}`}</Link></li>)}</ul>}
          {kept && <div className="row"><Do onClick={() => { ask(undefined); open('link') }}>Invite someone</Do><Link onClick={() => open('circle')}>Make another circle</Link></div>}
          <p className="small">Circles: {l.circles.filter((c) => c.id !== EVERYONE).map((c) => c.name).join(', ') || 'none yet'}. A circle is who a private memory is for. People outside it aren’t told there’s anything there.</p>
        </section>
      )}
      <section><h2 className="quote">Questions</h2>
        <p>{p.self ? 'Things worth answering.' : l.canKeep && kept ? `Ask somebody one thing. They get a link that opens on the question, and they can write the answer or just say it.` : `Things nobody’s answered yet.`}</p>
        <ul className="asks">{[...l.questions.map((q) => ({ id: q.id, text: q.text, by: q.by.name, own: l.isMine(q) })), ...prompts(p).people.concat(prompts(p).small).filter((q) => !l.memories.some((m) => m.asked === q.text)).slice(0, 5).map((q) => ({ id: q.id, text: q.text, by: '', own: false }))].map((q) => <li key={q.id}><p className="note">{q.text}</p><div className="row">{q.by && <span className="small">{q.by} asked</span>}<Link onClick={() => add({ asked: q.text, question: q.by ? q.id : undefined, as: q.id.startsWith('as-') ? q.id.slice(3) : undefined })}>Answer it</Link>{kept?.canKeep && !p.self && <Link onClick={() => { ask(q.text); open('link') }}>Ask someone</Link>}{q.by && (q.own || l.canKeep) && <Link onClick={() => void go(() => l.remove(q.id))}>Take it down</Link>}</div></li>)}</ul>
      </section>
      {l.canKeep && <section><h2 className="quote">{p.self ? 'About you' : `About ${p.name}`}</h2><p>{[p.full, p.born?.text && `born ${p.born.text}`, p.died?.text && `died ${p.died.text}`, p.roles.join(', ')].filter(Boolean).map((x) => `${cap(x!)}.`).join(' ') || 'Only a name, so far.'}</p><div className="row"><Link onClick={() => open('person')}>Change this, or put in a portrait</Link></div></section>}
      <section><h2 className="quote">So that it lasts</h2>
        <p>A copy is everything you can see here, as ordinary files: a page any browser can open, the words as plain text, and the pictures and recordings as themselves. It doesn’t need us, or a password. Take one now and then, and give one to somebody else.</p>
        <div className="row"><Do disabled={busy} onClick={() => void download()}>Take a copy</Do>{saving && <p role="status">{saving}</p>}</div>
        {kept && <><h3>Your way back in</h3><p>This is your own link{l.me ? `, as ${l.me.name}` : ''}. It opens this on another phone or computer. Nobody can get it back for you if it’s lost, because nobody else has it, so keep it with your passwords.</p><Share url={linkTo(kept.secret)} what="Your own link" /><Lock l={kept} />{l.canKeep && people && people.filter((x) => x.role === 'keeper' && x.sort === 'person').length < 2 && <p>You’re the only one who looks after this. If you lose your link, or something happens to you, nobody can invite anyone or change who’s here. <Link onClick={() => { ask(undefined); open('link') }}>Give somebody else the keys</Link></p>}</>}
      </section>
      {kept && <section className="keep__end"><h2 className="quote">Leaving</h2><div className="row"><Link onClick={() => { passes.forget(l.id); gone() }}>Forget it on this device</Link>{l.canKeep && <Link onClick={() => end(ending ? '' : ' ')}>Delete all of it</Link>}</div>
        {ending && <form onSubmit={(e) => { e.preventDefault(); void go(async () => { await kept.destroy(); gone() }) }}><p>This deletes every memory, picture and recording of {p.name}, from everybody, for good. Take a copy first. To do it, type {p.name}.</p><Field label={`Type ${p.name}`} value={ending.trimStart()} set={(s) => end(s || ' ')} /><Do type="submit" disabled={busy || ending.trim() !== p.name}>Delete all of it</Do></form>}</section>}
      <Wrong>{wrong}</Wrong>
      {sheet === 'link' && kept && <Invite l={kept} question={asked} close={() => { open(null); load() }} />}
      {sheet === 'me' && kept && <Join l={kept} close={() => open(null)} then={() => { open(null); load() }} />}
      {sheet === 'person' && <About l={l} close={() => open(null)} />}
      {sheet === 'ask' && <Ask l={l} close={() => open(null)} />}
      {sheet === 'circle' && kept && <NewCircle l={kept} close={() => { open(null); load() }} />}
    </main>
  )
}

function Row({ x, l, name, load, walk, self }: { self: () => void; x: Someone; l: Kept; name: (c: string) => string; load: () => void; walk: () => void }) {
  const [more, show] = useState(false), [sure, ask] = useState(false), { busy, wrong, go } = useTry(), rest = x.circles.filter((c) => c !== EVERYONE)
  return (
    <li><div><b>{x.card.name}{x.card.relation && `, ${x.card.relation}`}{x.me && ' (you)'}</b><span>{x.sort === 'link' ? 'A link that ' : ''}{CAN[x.role]}{x.role !== 'keeper' ? `, and sees what ${rest.length ? `${rest.map(name).join(' and ')} see` : 'everyone sees'}` : ''}. {x.me ? '' : x.seen ? `Last here ${new Date(x.seen).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}.` : 'Not opened yet.'}</span></div>
      {x.me && <Link onClick={() => self()}>Change</Link>}
      {!x.me && <Link aria-expanded={more} onClick={() => show(!more)}>{more ? 'Done' : 'Change'}</Link>}
      {more && <div className="people__more">{x.url && <Share url={x.url} what={`The link for ${x.card.name}`} />}
        {x.role !== 'keeper' && l.circles.length > 1 && <Choose many label="Circles" of={l.circles.filter((c) => c.id !== EVERYONE).map((c) => ({ id: c.id, name: c.name }))} value={rest} set={(c) => void go(async () => { await l.setCircles(x.id, c); load() })} />}
        <div className="row"><Link onClick={() => { l.seeAs({ name: x.card.name, circles: x.circles }); walk() }}>{`See it as ${x.card.name}`}</Link>{!sure ? <Link onClick={() => ask(true)}>{x.sort === 'link' ? 'Close this link' : 'Take away their key'}</Link> : <><span>{x.sort === 'link' ? 'It’ll stop working at once.' : 'They won’t be able to open it. What they’ve added stays.'}</span><Link disabled={busy} onClick={() => void go(async () => { await l.closePass(x.id); load() })}>Yes, do that</Link></>}</div><Wrong>{wrong}</Wrong></div>}
    </li>
  )
}

function Invite({ l, question, close }: { l: Kept; question?: string; close: () => void }) {
  const p = l.person, [name, setName] = useState(''), [role, setRole] = useState<Role>('teller'), [circles, setCircles] = useState<string[]>([]), [q, setQ] = useState(question ?? ''), [url, setUrl] = useState(''), { busy, wrong, go } = useTry(), them = name.trim() || 'them'
  return (
    <Sheet label="Invite someone" close={close} className="compose"><div className="compose__top"><span /><Link onClick={close}>{url ? 'Done' : 'Close'}</Link></div>
      {url ? <div className="compose__in"><h2 className="quote">Here’s {them === 'them' ? 'their' : `${them}’s`} link</h2><p>Send it to {them} yourself, however you usually talk. It’s only for {them}: whoever has it can {role === 'reader' ? 'read' : role === 'keeper' ? 'look after everything, once' : 'read and add'}.{q.trim() ? ' It opens on your question.' : ''}</p><Share url={url} what="The link" /></div> : (
        <form className="compose__in" onSubmit={(e) => { e.preventDefault(); void go(async () => setUrl(await l.makeLink({ name: name.trim(), role, circles, about: q.trim() ? { question: q.trim(), from: l.me?.name } : undefined }))) }}>
          <h2 className="quote">{question ? 'Who would know?' : `Who else knew ${p.self ? 'you' : p.name}?`}</h2>
          <Field label="Who’s it for?" value={name} set={setName} big autoFocus />
          <Choose label={`What can ${them} do?`} of={[{ id: 'teller', name: 'Read, and add their own' }, { id: 'reader', name: 'Only read' }, { id: 'keeper', name: 'Look after it with you' }]} value={[role]} set={([r]) => setRole(r)} />
          {role !== 'keeper' && l.circles.length > 1 && <Choose many label={`Which circles is ${them} in? Without one, they see what everyone sees.`} of={l.circles.filter((c) => c.id !== EVERYONE).map((c) => ({ id: c.id, name: c.name }))} value={circles} set={setCircles} />}
          {role !== 'reader' && <Field label="Ask them something, if you like" note="One thing. Small questions get longer answers." value={q} set={setQ} lines={2} />}
          <Wrong>{wrong}</Wrong><div className="row"><Do type="submit" disabled={!name.trim() || busy}>{busy ? 'Cutting a key…' : 'Make the link'}</Do></div>
        </form>)}
    </Sheet>
  )
}
function Ask({ l, close }: { l: Legacy; close: () => void }) {
  const [q, setQ] = useState(''), { busy, wrong, go } = useTry()
  return <Sheet label="Ask a question" close={close} className="compose"><div className="compose__top"><span /><Link onClick={close}>Close</Link></div><form className="compose__in" onSubmit={(e) => { e.preventDefault(); void go(async () => { await l.ask(q.trim(), [EVERYONE]); close() }) }}><h2 className="quote">What would you like to know?</h2><p>It stands on the walk until somebody answers it.</p><Field label="Your question" value={q} set={setQ} lines={2} big autoFocus /><Wrong>{wrong}</Wrong><div className="row"><Do type="submit" disabled={!q.trim() || busy}>Ask everyone</Do></div></form></Sheet>
}
function Lock({ l }: { l: Kept }) {
  const [sure, ask] = useState(false), [done, set] = useState(false), { busy, wrong, go } = useTry()
  return <><div className="row">{!sure ? <Link onClick={() => { ask(true); set(false) }}>Change the lock</Link> : <><span>You’ll get a new link, and the old one will stop working everywhere, your other devices too.</span><Link disabled={busy} onClick={() => void go(async () => { await l.becomeMe(l.me!.name, l.me!.relation, true); ask(false); set(true) })}>{busy ? 'Changing it…' : 'Change it'}</Link><Link onClick={() => ask(false)}>Leave it</Link></>}{done && <p role="status">That’s your new link, above. Keep this one.</p>}</div><Wrong>{wrong}</Wrong></>
}
function NewCircle({ l, close }: { l: Kept; close: () => void }) {
  const [n, setN] = useState(''), { busy, wrong, go } = useTry()
  return <Sheet label="Make a circle" close={close} className="compose"><div className="compose__top"><span /><Link onClick={close}>Close</Link></div><form className="compose__in" onSubmit={(e) => { e.preventDefault(); void go(async () => { await l.addCircle(n.trim()); close() }) }}><h2 className="quote">Another circle</h2><p>People from work. The five-a-side. The cousins.</p><Field label="What’s it called?" value={n} set={setN} big autoFocus /><Wrong>{wrong}</Wrong><div className="row"><Do type="submit" disabled={!n.trim() || busy}>{busy ? 'Cutting a key…' : 'Make it'}</Do></div></form></Sheet>
}
function About({ l, close }: { l: Legacy; close: () => void }) {
  const [p, set] = useState<Person>(l.person), [got, setGot] = useState<Got | null>(null), { busy, wrong, go } = useTry()
  return <Sheet label={`About ${p.name}`} close={close} className="compose"><div className="compose__top"><span /><Link onClick={close}>Leave it as it was</Link></div><form className="compose__in" onSubmit={(e) => { e.preventDefault(); void go(async () => { await l.savePerson({ ...p, name: p.name.trim(), ...(got ? { portrait: got.media } : {}) }, got?.blob); close() }) }}><h2 className="quote">{p.self ? 'About you' : `About ${l.person.name}`}</h2>
    <label className="drop is-small"><input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) void go(async () => setGot(await picture(f, 'portrait'))) }} /><span>{got ? 'Got it. Choose another' : p.portrait ? 'Change the portrait' : 'Put in a portrait. It’s shown in dust, and gets clearer as people add things. A face against something plain works best'}</span></label>
    {p.portrait && !got && <Link onClick={() => set({ ...p, portrait: undefined })}>Take the portrait out</Link>}
    <PersonForm p={p} set={set} /><Wrong>{wrong}</Wrong><div className="row"><Do type="submit" disabled={!p.name.trim() || busy}>{busy ? 'Locking it up…' : 'Save it'}</Do></div></form></Sheet>
}
