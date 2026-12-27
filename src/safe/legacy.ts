/**
 * One person's legacy, open. Two kinds, that work the same way to everything
 * that shows them: Kept, from the store, where everything goes out sealed; and
 * Example, which is only a copy (docs/FORMAT.md) read off the page, where what
 * you add stays in this tab.
 */
import { FORMAT, type Circle, type Doc, type Media, type Memory, type Person, type Question, type Teller } from '../doc/types'
import { fromSecret, newId, newKey, newPair, newSecret, open, openBytes, openFor, PART, parts, seal, sealBytes, sealFor, type Bytes } from './crypto'
import * as passes from './passes'

export const EVERYONE = 'everyone'
export type Role = 'keeper' | 'teller' | 'reader'
/** A bunch of keys: what a pass opens. */
interface Grant { v: 1; keys: Record<string, { name: string; key: string }>; shut: JsonWebKey; open?: JsonWebKey; me?: { name: string; relation: string } }
export interface About { question?: string; from?: string }
export interface Card { name: string; relation?: string }
export interface Someone { id: string; role: Role; sort: 'link' | 'person'; circles: string[]; card: Card; created: number; seen: number | null; me: boolean; url?: string }
export interface Draft { memory: Memory; files: Map<string, Blob> }

export class Refused extends Error { constructor(public status: number, message: string) { super(message) } }

export abstract class Legacy {
  abstract readonly id: string
  person!: Person
  memories: Memory[] = []
  questions: Question[] = []
  circles: Circle[] = []
  me: Teller | null = null
  role: Role = 'reader'
  about: About | null = null
  example = false
  /** Seeing it as somebody else would: only what's for these circles. */
  as: { circles: string[]; name: string } | null = null
  version = 0
  private told = new Set<() => void>()
  subscribe = (f: () => void) => (this.told.add(f), () => void this.told.delete(f))
  protected tell() { this.version++; this.told.forEach((f) => f()) }

  get canAdd() { return this.role !== 'reader' }
  get canKeep() { return this.role === 'keeper' }
  isMine(m: { by: Teller }) { return !!this.me && m.by.id === this.me.id }
  /** What there is to see just now. */
  get seen() { return this.as ? this.memories.filter((m) => m.circles.some((c) => this.as!.circles.includes(c))) : this.memories }
  get asked() { return this.as ? this.questions.filter((q) => q.circles.some((c) => this.as!.circles.includes(c))) : this.questions }
  seeAs(as: Legacy['as']) { this.as = as; this.tell() }

  /** Somewhere to show it from. The same one each time. */
  private urls = new Map<string, Promise<string>>()
  url(m: Media): Promise<string> {
    let u = this.urls.get(m.id)
    if (!u) this.urls.set(m.id, (u = this.blob(m).then((b) => URL.createObjectURL(b))))
    u.catch(() => this.urls.delete(m.id))
    return u
  }
  close() { for (const u of this.urls.values()) void u.then((x) => x.startsWith('blob:') && URL.revokeObjectURL(x), () => {}); this.urls.clear() }

  abstract blob(m: Media): Promise<Blob>
  abstract save(d: Draft): Promise<void>
  abstract remove(id: string): Promise<void>
  abstract ask(text: string, circles: string[]): Promise<void>
  abstract savePerson(p: Person, portrait?: Blob): Promise<void>
  abstract join(name: string, relation: string): Promise<void>
  doc(): Doc { return { format: FORMAT, saved: new Date().toISOString(), person: this.person, circles: this.circles, memories: this.seen, questions: this.asked } }
}

/* ——————————————————————————————— From the store */

interface ItemOut { id: string; sort: 'memory' | 'question'; mine: boolean; circles: string[]; wraps: Record<string, string>; sealed: string }
interface PassOut { id: string; role: Role; sort: 'link' | 'person'; circles: string[]; grant: string; about: string | null }

async function call<T>(auth: string, method: string, path: string, body?: unknown, more: Record<string, string> = {}): Promise<T> {
  const raw = body instanceof Uint8Array
  let r: Response
  try {
    r = await fetch(`/api/${path}`, { method, headers: { ...(auth ? { authorization: `Bearer ${auth}` } : {}), ...(body && !raw ? { 'content-type': 'application/json' } : {}), ...more }, body: body === undefined ? undefined : raw ? (body as Bytes) : JSON.stringify(body), cache: 'no-store', credentials: 'omit' })
  } catch {
    throw new Refused(0, 'There’s no connection just now.')
  }
  if (!r.ok) throw new Refused(r.status, ((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? 'Something went wrong.')
  return (await r.json()) as T
}

export const linkTo = (secret: string) => `${location.origin}/#k=${secret}`

export class Kept extends Legacy {
  readonly id: string
  private keys!: Awaited<ReturnType<typeof fromSecret>>
  private grant!: Grant
  private passId = ''
  sort: 'link' | 'person' = 'link'
  private rev = 0
  bytes = 0
  private itemKeys = new Map<string, string>()
  private mediaKeys = new Map<string, string>()
  private constructor(id: string, public secret: string) { super(); this.id = id }

  static async open(secret: string) {
    const keys = await fromSecret(secret)
    const r = await call<{ legacy: { id: string } }>(keys.auth, 'GET', 'me')
    const l = new Kept(r.legacy.id, secret)
    l.keys = keys
    await l.take(r as never)
    return l
  }
  async refresh() { await this.take(await call(this.keys.auth, 'GET', 'me')); this.tell() }

  private async take(r: { legacy: { id: string; person: string; rev: number; bytes?: number }; pass: PassOut; items: ItemOut[] }) {
    const { legacy: l, pass: p } = r
    this.grant = await open<Grant>(this.keys.wrap, p.grant, `grant:${p.id}`)
    this.passId = p.id
    this.sort = p.sort
    this.role = p.role
    this.rev = l.rev
    this.bytes = l.bytes ?? 0
    this.circles = Object.entries(this.grant.keys).map(([id, k]) => ({ id, name: k.name }))
    this.me = p.sort === 'person' && this.grant.me ? { id: p.id, ...this.grant.me } : null
    this.about = p.about ? await open<About>(this.keys.wrap, p.about, `about:${p.id}`) : null
    this.person = await open<Person>(this.grant.keys[EVERYONE].key, l.person, `person:${l.id}`)
    if (this.person.portrait) this.mediaKeys.set(this.person.portrait.id, this.grant.keys[EVERYONE].key)
    const memories: Memory[] = [], questions: Question[] = []
    await Promise.all(r.items.map(async (i, n) => {
      try {
        const at = i.mine && i.wraps.mine ? 'mine' : i.circles.find((c) => i.wraps[c] && this.grant.keys[c])
        if (!at) return
        const key = await open<string>(at === 'mine' ? this.keys.mine : this.grant.keys[at].key, i.wraps[at], `key:${i.id}`)
        const x = await open<Memory | Question>(key, i.sealed, `item:${i.id}`)
        this.itemKeys.set(i.id, key)
        if (i.sort === 'question') questions[n] = { ...(x as Question), id: i.id, circles: i.circles }
        else {
          const m = { ...(x as Memory), id: i.id, circles: i.circles }
          for (const f of m.media) this.mediaKeys.set(f.id, key)
          memories[n] = m
        }
      } catch { /* one box that won't open doesn't spoil the rest */ }
    }))
    this.memories = memories.filter(Boolean)
    this.questions = questions.filter(Boolean)
    this.remember()
  }
  private remember() {
    passes.keep({ id: this.id, secret: this.secret, name: this.person.name, shape: this.person.shape, memories: this.memories.length, self: this.person.self, role: this.role })
  }

  async blob(m: Media) {
    const key = this.mediaKeys.get(m.id)
    if (!key) throw new Error('No key for that')
    const n = parts(m.bytes)
    const got = await Promise.all(Array.from({ length: n }, async (_, i) => {
      for (let go = 0; ; go++) {
        const r = await fetch(`/api/blob/${m.id}/${i}`, { headers: { authorization: `Bearer ${this.keys.auth}` }, credentials: 'omit' }).catch(() => null)
        if (r?.ok) return openBytes(key, new Uint8Array(await r.arrayBuffer()), `media:${m.id}:${i}/${n}`)
        // (just after it's been sent, it can take a moment to reach this side of the world)
        if (go >= 4) throw new Refused(r?.status ?? 0, 'That hasn’t arrived yet. Try again in a minute.')
        await new Promise((f) => setTimeout(f, 700 * 2 ** go))
      }
    }))
    return new Blob(got, { type: m.type })
  }
  private async send(m: Media, data: Blob, key: string) {
    const n = parts(data.size)
    await call(this.keys.auth, 'POST', 'blob', { id: m.id, parts: n, bytes: data.size + n * 28 })
    for (let i = 0; i < n; i++) {
      const part = new Uint8Array(await data.slice(i * PART, (i + 1) * PART).arrayBuffer())
      await call(this.keys.auth, 'PUT', `blob/${m.id}/${i}`, await sealBytes(key, part, `media:${m.id}:${i}/${n}`))
    }
    this.mediaKeys.set(m.id, key)
  }
  private async wraps(id: string, key: string, circles: string[]) {
    const w: Record<string, string> = { mine: await seal(this.keys.mine, key, `key:${id}`) }
    for (const c of circles) w[c] = await seal(this.grant.keys[c].key, key, `key:${id}`)
    return w
  }

  async save({ memory: m, files }: Draft) {
    const was = this.itemKeys.get(m.id), key = was ?? newKey()
    for (const f of m.media) { const b = files.get(f.id); if (b) await this.send(f, b, key) }
    const { circles, ...inside } = m
    const body = { id: m.id, sort: 'memory', circles, wraps: await this.wraps(m.id, key, circles), sealed: await seal(key, inside, `item:${m.id}`), blobs: m.media.map((f) => f.id) }
    await call(this.keys.auth, was ? 'PUT' : 'POST', was ? `item/${m.id}` : 'item', body)
    this.itemKeys.set(m.id, key)
    this.memories = was ? this.memories.map((x) => (x.id === m.id ? m : x)) : [...this.memories, m]
    this.remember()
    this.tell()
  }
  async remove(id: string) {
    await call(this.keys.auth, 'DELETE', `item/${id}`)
    this.memories = this.memories.filter((m) => m.id !== id)
    this.questions = this.questions.filter((q) => q.id !== id)
    this.remember()
    this.tell()
  }
  async ask(text: string, circles: string[]) {
    const id = newId(), key = newKey(), q: Question = { id, text, by: this.me!, circles, made: new Date().toISOString() }
    const { circles: _, ...inside } = q
    await call(this.keys.auth, 'POST', 'item', { id, sort: 'question', circles, wraps: await this.wraps(id, key, circles), sealed: await seal(key, inside, `item:${id}`), blobs: [] })
    this.questions = [...this.questions, q]
    this.tell()
  }
  async savePerson(p: Person, portrait?: Blob) {
    const key = this.grant.keys[EVERYONE].key
    if (portrait && p.portrait) await this.send(p.portrait, portrait, key)
    const r = await call<{ rev: number }>(this.keys.auth, 'PUT', 'person', { person: await seal(key, p, `person:${this.id}`), rev: this.rev, blobs: p.portrait ? [p.portrait.id] : [] })
    this.rev = r.rev
    this.person = p
    this.remember()
    this.tell()
  }

  /** A shared link becomes somebody: a pass of their own, that opens the same circles, and that only they have. */
  async join(name: string, relation: string) {
    const secret = newSecret(), keys = await fromSecret(secret), id = newId()
    const grant: Grant = { ...this.grant, me: { name, relation } }
    await call(this.keys.auth, 'POST', 'pass', {
      id, sort: 'person', auth: keys.auth, grant: await seal(keys.wrap, grant, `grant:${id}`),
      card: await sealFor(this.grant.shut, { name, relation } satisfies Card, `card:${id}`), escrow: await sealFor(this.grant.shut, { wrap: keys.wrap }, `escrow:${id}`),
      // (the question comes with them)
      about: this.about ? await seal(keys.wrap, this.about, `about:${id}`) : null,
    })
    this.secret = secret
    this.keys = keys
    await this.refresh()
  }

  /** Say who you are again, or `lock`: a new secret, after which the old link opens nothing. */
  async becomeMe(name: string, relation: string, lock = false) {
    const secret = lock ? newSecret() : this.secret, keys = lock ? await fromSecret(secret) : this.keys, id = this.passId, wraps: Record<string, string> = {}
    if (lock) { await this.refresh(); for (const [i, k] of this.itemKeys) wraps[i] = await seal(keys.mine, k, `key:${i}`) }
    const grant: Grant = { ...this.grant, me: { name, relation } }
    await call(this.keys.auth, 'PUT', 'me', { ...(lock ? { auth: keys.auth, wraps } : {}), grant: await seal(keys.wrap, grant, `grant:${id}`), card: await sealFor(this.grant.shut, { name, relation } satisfies Card, `card:${id}`), escrow: await sealFor(this.grant.shut, { wrap: keys.wrap }, `escrow:${id}`) })
    this.secret = secret
    this.keys = keys
    await this.refresh()
  }

  static async begin(person: Person, me: { name: string; relation: string }, circles: string[], founder: string) {
    const id = newId(), pass = newId(), secret = newSecret(), keys = await fromSecret(secret), pair = await newPair()
    const grant: Grant = { v: 1, keys: { [EVERYONE]: { name: 'Everyone with a link', key: newKey() } }, ...pair, me }
    for (const name of circles) grant.keys[newId()] = { name, key: newKey() }
    await call('', 'POST', 'legacy', {
      id, person: await seal(grant.keys[EVERYONE].key, person, `person:${id}`),
      pass: { id: pass, auth: keys.auth, circles: Object.keys(grant.keys), grant: await seal(keys.wrap, grant, `grant:${pass}`), card: await sealFor(pair.shut, me satisfies Card, `card:${pass}`), escrow: await sealFor(pair.shut, { wrap: keys.wrap }, `escrow:${pass}`) },
    }, { 'x-founder': founder })
    return Kept.open(secret)
  }

  /* ——— Keepers */
  async makeLink(o: { name: string; role: Role; circles: string[]; about?: About }) {
    const secret = newSecret(), keys = await fromSecret(secret), id = newId(), { shut } = this.grant
    const circles = o.role === 'keeper' ? Object.keys(this.grant.keys) : [...new Set([EVERYONE, ...o.circles])]
    const grant: Grant = { v: 1, keys: Object.fromEntries(circles.map((c) => [c, this.grant.keys[c]])), shut, ...(o.role === 'keeper' ? { open: this.grant.open } : {}) }
    await call(this.keys.auth, 'POST', 'pass', {
      id, sort: 'link', role: o.role, circles, auth: keys.auth, grant: await seal(keys.wrap, grant, `grant:${id}`),
      card: await sealFor(shut, { name: o.name } satisfies Card, `card:${id}`), escrow: await sealFor(shut, { wrap: keys.wrap, secret }, `escrow:${id}`),
      about: o.about ? await seal(keys.wrap, o.about, `about:${id}`) : null,
    })
    return linkTo(secret)
  }
  private async allPasses() {
    const l = await call<(PassOut & { card: string; escrow: string; created: number; seen: number | null; me: boolean })[]>(this.keys.auth, 'GET', 'passes')
    return Promise.all(l.map(async (p) => ({ ...p, card: await openFor<Card>(this.grant.open!, p.card, `card:${p.id}`), escrow: await openFor<{ wrap: string; secret?: string }>(this.grant.open!, p.escrow, `escrow:${p.id}`) })))
  }
  async people(): Promise<Someone[]> {
    return (await this.allPasses()).map(({ id, role, sort, circles, card, created, seen, me, escrow }) => ({ id, role, sort, circles, card, created, seen, me, ...(escrow.secret ? { url: linkTo(escrow.secret) } : {}) }))
  }
  private async regrant(p: { id: string; grant: string; escrow: { wrap: string } }, circles: string[]) {
    const g = await open<Grant>(p.escrow.wrap, p.grant, `grant:${p.id}`)
    g.keys = Object.fromEntries(circles.map((c) => [c, this.grant.keys[c]]))
    await call(this.keys.auth, 'PUT', `pass/${p.id}`, { circles, grant: await seal(p.escrow.wrap, g, `grant:${p.id}`) })
  }
  async setCircles(who: string, circles: string[]) {
    const p = (await this.allPasses()).find((x) => x.id === who)
    if (p) await this.regrant(p, [...new Set([EVERYONE, ...circles])])
  }
  async addCircle(name: string) {
    const id = newId()
    this.grant.keys[id] = { name, key: newKey() }
    for (const p of await this.allPasses()) if (p.role === 'keeper') await this.regrant(p, Object.keys(this.grant.keys))
    await this.refresh()
    return id
  }
  closePass = (id: string) => call(this.keys.auth, 'DELETE', `pass/${id}`)
  async leave() { await this.closePass(this.passId); passes.forget(this.id) }
  async destroy() { await call(this.keys.auth, 'DELETE', 'legacy'); passes.forget(this.id) }
}

/* ——————————————————————————————— From a copy */

export class Example extends Legacy {
  readonly id = 'example'
  example = true
  private files = new Map<string, Blob>()
  private constructor(private base: string) { super() }
  static async open(base = '/example/') {
    const l = new Example(base), d = (await (await fetch(`${base}legacy.json`)).json()) as Doc
    Object.assign(l, { person: d.person, circles: d.circles, memories: d.memories, questions: d.questions, role: 'keeper', me: { id: 'visitor1', name: 'You', relation: 'a visitor' } satisfies Teller })
    return l
  }
  /** Media in a copy is under its id, with what it's called (src/doc/copy.ts). */
  async blob(m: Media) {
    const b = this.files.get(m.id)
    if (b) return b
    const r = await fetch(`${this.base}media/${fileOf(m)}`)
    if (!r.ok) throw new Refused(r.status, 'That isn’t here.')
    return r.blob()
  }
  url(m: Media) { return this.files.has(m.id) ? super.url(m) : Promise.resolve(`${this.base}media/${fileOf(m)}`) }
  async save({ memory: m, files }: Draft) {
    files.forEach((b, id) => this.files.set(id, b))
    this.memories = this.memories.some((x) => x.id === m.id) ? this.memories.map((x) => (x.id === m.id ? m : x)) : [...this.memories, m]
    this.tell()
  }
  async remove(id: string) { this.memories = this.memories.filter((m) => m.id !== id); this.questions = this.questions.filter((q) => q.id !== id); this.tell() }
  async ask(text: string, circles: string[]) { this.questions = [...this.questions, { id: newId(), text, by: this.me!, circles, made: new Date().toISOString() }]; this.tell() }
  async savePerson(p: Person, portrait?: Blob) { if (portrait && p.portrait) this.files.set(p.portrait.id, portrait); this.person = p; this.tell() }
  async join() { /* nobody to join */ }
}

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/webm': 'weba', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' }
export const fileOf = (m: Media) => `${m.id}.${EXT[m.type.split(';')[0]] ?? 'bin'}`
