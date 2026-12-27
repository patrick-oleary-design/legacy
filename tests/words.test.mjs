import assert from 'node:assert/strict'
import { test } from 'node:test'
import { theApp } from './_store.mjs'
const A = await theApp('http://localhost')
test('years, out of the way people say them', () => {
  const p = { born: { text: '1931', from: 1931, to: 1931 } }, w = (s, q = p) => { const x = A.parseWhen(s, q, 2026); return x && [x.from, x.to] }
  assert.deepEqual(w('about 1974'), [1974, 1974])
  assert.deepEqual(w('14 March 1987'), [1987, 1987])
  assert.deepEqual(w('the summer of ’76'), [1976, 1976])
  assert.deepEqual(w('the eighties'), [1980, 1989])
  assert.deepEqual(w('the 1960s'), [1960, 1969])
  assert.deepEqual(w("the 70s"), [1970, 1979])
  assert.deepEqual(w('1958 to 1961'), [1958, 1961])
  assert.deepEqual(w('when she was seven'), [1938, 1938])
  assert.deepEqual(w('in her forties'), [1971, 1980])
  assert.deepEqual(w('every Sunday'), [undefined, undefined])
  assert.deepEqual(w('when she was seven', {}), [undefined, undefined])
  assert.equal(w('  '), undefined)
})
test('a walk goes by the years, or by who they were, and loses nothing', () => {
  const by = { id: 'a', name: 'A', relation: 'a' }, m = (id, x = {}) => ({ id, kind: 'story', media: [], circles: [], made: id, by, ...x })
  const p = { name: 'P', roles: ['son', 'uncle'], they: 'he', life: 'unsaid', born: { text: '', from: 1950, to: 1950 } }
  const ms = [m('1', { when: { text: '', from: 1999 } }), m('2', { as: 'uncle' }), m('3', { when: { text: '', from: 1955 } }), m('4', { after: '1' }), m('5', { after: 'gone' })]
  for (const o of ['years', 'people']) assert.deepEqual(A.chapters(p, ms, [], o).flatMap((c) => c.memories.map((x) => x.id)).sort(), ['1', '2', '3', '4', '5'])
  assert.deepEqual(A.chapters(p, ms, [], 'years').flatMap((c) => c.memories.map((x) => x.id)).slice(0, 3), ['3', '1', '4'])
  assert.deepEqual(A.chapters(p, [], [], 'people').map((c) => c.name), ['A son', 'An uncle'])
})
test('nothing we ask hints that somebody’s died, unless we’ve been told', () => {
  for (const life of ['unsaid', 'living']) for (const they of ['he', 'she', 'they']) {
    const q = A.prompts({ name: 'P', roles: ['uncle'], they, life }), all = [...q.small, ...q.people, ...q.big].map((x) => x.text)
    for (const t of all) assert.doesNotMatch(t, /one more|never met|\b(was|had|were|could) (always|he|she|they|P)\b|undefined|\bdo P\b|them own/i, t)
  }
  const past = A.prompts({ name: 'P', roles: ['uncle'], they: 'he', life: 'passed' })
  assert.ok(past.people.some((x) => x.text === 'What was P like as an uncle?'))
})
