/** Who can see what. If one of these fails, nothing ships. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { after, before, test } from 'node:test'
import { FOUNDER, startStore, theApp } from './_store.mjs'

let store, A, keeper, family, friends
const secretOf = (url) => url.split('#k=')[1]
const memory = (l, more) => ({ id: A.newId(), kind: 'story', media: [], circles: ['everyone'], made: new Date().toISOString(), by: l.me, ...more })
const add = async (l, more, files = new Map()) => { const m = memory(l, more); await l.save({ memory: m, files }); return m }
const sees = async (secret) => (await A.Kept.open(secret)).memories.map((m) => m.text).sort()
const auth = async (s) => ({ authorization: `Bearer ${(await A.fromSecret(s)).auth}`, 'content-type': 'application/json' })

before(async () => {
  store = await startStore(8791)
  A = await theApp(store.base)
  keeper = await A.Kept.begin({ name: 'Test Person', life: 'unsaid', roles: ['friend'], they: 'they' }, { name: 'Kim', relation: 'a friend' }, ['Family', 'Friends'], FOUNDER)
  family = keeper.circles.find((c) => c.name === 'Family').id
  friends = keeper.circles.find((c) => c.name === 'Friends').id
})
after(() => store?.stop())

test('strangers can’t begin one, or read one', async () => {
  await assert.rejects(A.Kept.begin(keeper.person, keeper.me, [], 'guess'), /founder/)
  await assert.rejects(A.Kept.open(A.newSecret()), /closed/)
})

test('a private joke reaches the friends and not the family, who aren’t told there is one', async () => {
  await add(keeper, { text: 'for all' })
  await add(keeper, { text: 'the joke', kind: 'joke', circles: [friends] })
  await add(keeper, { text: 'only me', circles: [] })
  const mum = await keeper.makeLink({ name: 'Mum', role: 'reader', circles: [family] }), mate = await keeper.makeLink({ name: 'Mate', role: 'teller', circles: [friends] })
  assert.deepEqual(await sees(secretOf(mum)), ['for all'])
  assert.deepEqual(await sees(secretOf(mate)), ['for all', 'the joke'])
  assert.deepEqual(await sees(keeper.secret), ['for all', 'only me', 'the joke'])
  const raw = await (await fetch('/api/me', { headers: await auth(secretOf(mum)) })).text()
  assert.ok(!raw.includes(friends), 'nor that there’s a circle they aren’t in')
  assert.deepEqual((await A.Kept.open(secretOf(mum))).circles.map((c) => c.name).sort(), ['Everyone with a link', 'Family'])
})

test('a link for reading can’t write, and a link for adding has to become somebody first', async () => {
  const read = await A.Kept.open(secretOf(await keeper.makeLink({ name: 'R', role: 'reader', circles: [] })))
  await assert.rejects(read.join('Ann', 'a cousin'), /reading/)
  read.me = { id: 'x', name: 'x', relation: 'x' }
  await assert.rejects(add(read, { text: 'no' }), /reading/)
  const t = await A.Kept.open(secretOf(await keeper.makeLink({ name: 'T', role: 'teller', circles: [family] })))
  await assert.rejects(add(t, { by: { id: 'x', name: 'x', relation: 'x' } }), /reading/)
  await t.join('Ann', 'a cousin')
  assert.equal(t.me.name, 'Ann')
  await add(t, { text: 'from Ann', circles: [family] })
  await assert.rejects(t.makeLink({ name: 'x', role: 'reader', circles: [] }), /keeper/)
  await assert.rejects(t.people(), /keeper/)
  await assert.rejects(t.savePerson({ ...t.person, name: 'Changed' }), /keeper/)
  // (somewhere she isn't)
  const id = A.newId()
  const r = await fetch('/api/item', { method: 'POST', headers: await auth(t.secret), body: JSON.stringify({ id, sort: 'memory', circles: [friends], wraps: {}, sealed: 'x', blobs: [] }) })
  assert.equal(r.status, 403)
})

test('what’s only for me isn’t shown to a keeper either', async () => {
  const t = await A.Kept.open(secretOf(await keeper.makeLink({ name: 'S', role: 'teller', circles: [] })))
  await t.join('Sam', 'a neighbour')
  const m = await add(t, { text: 'Sam’s alone', circles: [] })
  assert.ok(!(await sees(keeper.secret)).includes('Sam’s alone'))
  assert.ok((await sees(t.secret)).includes('Sam’s alone'))
  await assert.rejects(keeper.remove(m.id), /Not there/)
})

test('pictures and voices go where their memory goes, sealed, and come back the same', async () => {
  const bytes = new Uint8Array(8_300_000).map((_, i) => (i * 7) % 251), media = { id: A.newId(), type: 'audio/webm', name: 'v', bytes: bytes.length, how: 'captured' }
  const m = await add(keeper, { text: 'voice', kind: 'voice', media: [media], circles: [friends] }, new Map([[media.id, new Blob([bytes])]]))
  const mate = await A.Kept.open(secretOf(await keeper.makeLink({ name: 'M2', role: 'reader', circles: [friends] })))
  assert.deepEqual(new Uint8Array(await (await mate.blob(mate.memories.find((x) => x.id === m.id).media[0])).arrayBuffer()), bytes)
  const mum = await keeper.makeLink({ name: 'Mum2', role: 'reader', circles: [family] })
  assert.equal((await fetch(`/api/blob/${media.id}/0`, { headers: await auth(secretOf(mum)) })).status, 404)
  assert.equal((await fetch(`/api/blob/${media.id}/0`)).status, 401)
  const box = new Uint8Array(await (await fetch(`/api/blob/${media.id}/0`, { headers: await auth(keeper.secret) })).arrayBuffer())
  assert.notDeepEqual(box.subarray(12, 60), bytes.subarray(0, 48))
  await keeper.remove(m.id)
  assert.equal((await fetch(`/api/blob/${media.id}/0`, { headers: await auth(keeper.secret) })).status, 404)
})

test('changing who it’s for, moving someone, and closing a link all take hold', async () => {
  const m = await add(keeper, { text: 'moves' }), url = await keeper.makeLink({ name: 'Dad', role: 'reader', circles: [family] })
  await keeper.save({ memory: { ...m, circles: [friends] }, files: new Map() })
  assert.ok(!(await sees(secretOf(url))).includes('moves'))
  const dad = (await keeper.people()).find((p) => p.card.name === 'Dad')
  assert.equal(dad.url, url)
  await keeper.setCircles(dad.id, [friends])
  assert.ok((await sees(secretOf(url))).includes('moves'))
  await keeper.closePass(dad.id)
  await assert.rejects(A.Kept.open(secretOf(url)), /closed/)
})

test('changing the lock keeps everything, and the old link opens nothing', async () => {
  const t = await A.Kept.open(secretOf(await keeper.makeLink({ name: 'L', role: 'teller', circles: [family] })))
  await t.join('Lou', 'a cousin')
  await add(t, { text: 'Lou’s alone', circles: [] }); await add(t, { text: 'from Lou', circles: [family] })
  const old = t.secret, before = await sees(old)
  await t.becomeMe('Lou', 'his cousin', true)
  assert.notEqual(t.secret, old)
  await assert.rejects(A.Kept.open(old), /closed/)
  assert.deepEqual(await sees(t.secret), before)
  assert.equal((await A.Kept.open(t.secret)).me.relation, 'his cousin')
  assert.ok((await sees(keeper.secret)).includes('from Lou'))
  // (and a keeper can still change what Lou opens)
  await keeper.setCircles((await keeper.people()).find((p) => p.card.name === 'Lou').id, [friends])
  assert.ok((await sees(t.secret)).includes('the joke'))
})

test('a new circle, and a second keeper, whose link only works once', async () => {
  const id = await keeper.addCircle('Work')
  await add(keeper, { text: 'from work', circles: [id] })
  const url = await keeper.makeLink({ name: 'Second', role: 'keeper', circles: [] }), two = await A.Kept.open(secretOf(url))
  await two.join('Jo', 'a sister')
  assert.ok(two.memories.some((m) => m.text === 'from work'))
  assert.ok((await two.people()).length > 3)
  await assert.rejects(A.Kept.open(secretOf(url)), /closed/)
  await keeper.refresh()
  const third = await two.addCircle('School')
  await keeper.refresh()
  assert.ok(keeper.circles.some((c) => c.id === third), 'the other keeper has it too')
})

test('the store itself holds nothing that can be read', async () => {
  await add(keeper, { title: 'Findable words', text: 'Marmalade on the ceiling', where: 'Bradford' })
  const dump = execFileSync('sh', ['-c', `cat $(find ${store.state} -type f)`], { maxBuffer: 1e9 }).toString('latin1')
  for (const s of ['Marmalade', 'Bradford', 'Findable', 'Test Person', 'Kim', 'Family', 'from Ann', 'cousin', keeper.secret]) assert.ok(!dump.includes(s), `found “${s}”`)
})

test('a copy opens without us, and comes back the same', async () => {
  const media = { id: A.newId(), type: 'image/png', name: 'p', bytes: 4, words: 'A dog & a <gate>', how: 'captured' }
  await add(keeper, { text: 'with a picture', media: [media] }, new Map([[media.id, new Blob([new Uint8Array([1, 2, 3, 4])])]]))
  const { file, missing } = await A.makeCopy(keeper, () => {})
  assert.equal(missing, 0)
  const back = await A.readCopy(file)
  assert.deepEqual(back.doc.memories, JSON.parse(JSON.stringify(keeper.memories)))
  assert.deepEqual(new Uint8Array(await back.media(media).arrayBuffer()), new Uint8Array([1, 2, 3, 4]))
  const files = await A.unzip(file)
  assert.match(new TextDecoder().decode(files.get('Read me first.html')), /A dog &amp; a &lt;gate&gt;/)
  // (and other people's software can open it)
  const { writeFileSync, mkdtempSync } = await import('node:fs'), at = `${mkdtempSync('/tmp/yore-zip-')}/c.zip`
  writeFileSync(at, new Uint8Array(await file.arrayBuffer()))
  assert.match(execFileSync('python3', ['-c', 'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); print(z.testzip(), len(z.namelist()))', at]).toString(), /^None \d+/)
})

test('deleting it deletes it', async () => {
  const s = keeper.secret
  await keeper.destroy()
  await assert.rejects(A.Kept.open(s), /closed/)
})
