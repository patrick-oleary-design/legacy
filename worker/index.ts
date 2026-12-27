/**
 * The store. It keeps locked boxes and hands them to whoever holds the right
 * pass. It can't open any of them: names, words, pictures and voices are all
 * sealed on the person's own device first (src/safe/crypto.ts).
 *
 * What it does know is in docs/PRIVACY.md. In short: how many boxes, how big,
 * when, and which of them each pass may ask for.
 */
interface Env { DB: D1Database; MEDIA: KVNamespace; ASSETS: Fetcher; FOUNDER: string }
type Role = 'keeper' | 'teller' | 'reader'
interface Pass { id: string; legacy_id: string; role: Role; sort: 'link' | 'person'; circles: string; grant_: string; card: string; escrow: string; about: string | null; parent: string | null; created: number; seen: number | null }
interface Item { id: string; legacy_id: string; pass_id: string; sort: string; circles: string; wraps: string; sealed: string; blobs: string; created: number; changed: number }
interface Blob_ { id: string; legacy_id: string; pass_id: string; item_id: string | null; parts: number; bytes: number }

/** Free-plan sized. Everything's one legacy's, but for a part's size. */
const MOST = { bytes: 250e6, blob: 80e6, part: 8.1e6, text: 300_000, items: 3000, passes: 300 }

/** How big a sealed part is: as src/safe/crypto.ts cuts them. */
const PART = 8_000_028

class No extends Error { constructor(public status: number, message: string) { super(message) } }
const no = (status: number, message: string): never => { throw new No(status, message) }
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' } })
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('')

const ID = /^[A-Za-z0-9_-]{8,40}$/
const id = (x: unknown): string => (typeof x === 'string' && ID.test(x) ? x : no(400, 'That isn’t an id'))
const text = (x: unknown, most = MOST.text): string => (typeof x === 'string' && x.length <= most ? x : no(400, 'Missing, or too long'))
const ids = (x: unknown, most = 40): string[] => (Array.isArray(x) && x.length <= most ? [...new Set(x.map(id))] : no(400, 'Not a list of ids'))
const oneOf = <T extends string>(x: unknown, of: readonly T[]): T => (of.includes(x as T) ? (x as T) : no(400, 'Not one of those'))
const list = (s: string): string[] => JSON.parse(s)

async function who(req: Request, env: Env): Promise<Pass> {
  const token = req.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_-]{40,50})$/)?.[1]
  if (!token) return no(401, 'No pass')
  const p = await env.DB.prepare('SELECT * FROM passes WHERE auth = ?').bind(await hash(token)).first<Pass>()
  return p ?? no(401, 'This link has been closed')
}
/** Yours, or in a circle you're in. A keeper is in every circle, but nobody else's "only me" is ever in one. */
const sees = (p: Pass, i: Pick<Item, 'pass_id' | 'circles'>) => i.pass_id === p.id || list(i.circles).some((c) => list(p.circles).includes(c))
const passOut = (p: Pass) => ({ id: p.id, role: p.role, sort: p.sort, circles: list(p.circles), grant: p.grant_, about: p.about, parent: p.parent })
/** `mine` instead of whose it is: a memory says who told it, inside. */
const itemOut = (i: Item, p: Pass) => ({ id: i.id, sort: i.sort, mine: i.pass_id === p.id, circles: list(i.circles), wraps: JSON.parse(i.wraps), sealed: i.sealed, created: i.created, changed: i.changed })

async function dropBlobs(env: Env, blobs: Pick<Blob_, 'id' | 'parts' | 'bytes' | 'legacy_id'>[]) {
  for (const b of blobs) for (let n = 0; n < b.parts; n++) await env.MEDIA.delete(`${b.legacy_id}/${b.id}/${n}`)
  if (blobs.length)
    await env.DB.batch(blobs.flatMap((b) => [env.DB.prepare('DELETE FROM blobs WHERE id = ?').bind(b.id), env.DB.prepare('UPDATE legacies SET bytes = MAX(0, bytes - ?) WHERE id = ?').bind(b.bytes, b.legacy_id)]))
}
/** These are this item's now, and any it used to have aren't. */
async function claim(env: Env, p: Pass, item: string, now: string[]) {
  const had = (await env.DB.prepare('SELECT * FROM blobs WHERE item_id = ? AND legacy_id = ?').bind(item, p.legacy_id).all<Blob_>()).results
  for (const b of now.filter((x) => !had.some((h) => h.id === x))) {
    const r = await env.DB.prepare('UPDATE blobs SET item_id = ? WHERE id = ? AND legacy_id = ? AND pass_id = ? AND item_id IS NULL').bind(item, b, p.legacy_id, p.id).run()
    if (!r.meta.changes) no(400, 'That picture or recording didn’t arrive')
  }
  await dropBlobs(env, had.filter((h) => !now.includes(h.id)))
}

async function api(req: Request, env: Env, path: string[]): Promise<Response> {
  const at = `${req.method} ${path[0]}${path.length > 1 ? '/*' : ''}${path.length > 2 ? '/*' : ''}`
  const body = async () => {
    if (Number(req.headers.get('content-length') ?? 0) > 2 * MOST.text) no(413, 'Too long')
    return (await req.json().catch(() => no(400, 'Not JSON'))) as Record<string, unknown>
  }
  const now = Date.now()

  if (at === 'POST legacy') {
    const code = req.headers.get('x-founder') ?? ''
    if (!env.FOUNDER || (await hash(code)) !== env.FOUNDER) no(403, 'Beginning a new legacy needs a founder’s link while this is a prototype')
    const b = await body(), l = id(b.id), k = b.pass as Record<string, unknown>
    await env.DB.batch([
      env.DB.prepare('INSERT INTO legacies (id, person, created) VALUES (?, ?, ?)').bind(l, text(b.person), now),
      env.DB.prepare("INSERT INTO passes (id, legacy_id, auth, role, sort, circles, grant_, card, escrow, created) VALUES (?, ?, ?, 'keeper', 'person', ?, ?, ?, ?, ?)")
        .bind(id(k.id), l, await hash(text(k.auth, 60)), JSON.stringify(ids(k.circles)), text(k.grant), text(k.card), text(k.escrow), now),
    ])
    return json({ ok: true }, 201)
  }

  const p = await who(req, env)
  const keeper = () => p.role === 'keeper' || no(403, 'Only a keeper can do that')
  /** Someone in particular, who may add. (A shared link joins first, and becomes someone.) */
  const teller = () => (p.sort === 'person' && p.role !== 'reader') || no(403, 'This link is for reading')
  const within = (c: string[]) => (c.every((x) => list(p.circles).includes(x)) ? c : no(403, 'You aren’t in that circle'))

  switch (at) {
    case 'GET me': {
      const l = await env.DB.prepare('SELECT person, rev, bytes FROM legacies WHERE id = ?').bind(p.legacy_id).first<{ person: string; rev: number; bytes: number }>()
      const items = (await env.DB.prepare('SELECT * FROM items WHERE legacy_id = ? ORDER BY created').bind(p.legacy_id).all<Item>()).results
      if (!p.seen || now - p.seen > 3600e3) await env.DB.prepare('UPDATE passes SET seen = ? WHERE id = ?').bind(now, p.id).run()
      // (what someone can't see, they aren't told about either)
      return json({ legacy: { id: p.legacy_id, person: l!.person, rev: l!.rev, ...(p.role === 'keeper' ? { bytes: l!.bytes } : {}) }, pass: passOut(p), items: items.filter((i) => sees(p, i)).map((i) => itemOut(i, p)) })
    }

    // Your own name; or a new lock on your own door, and the old link stops working
    case 'PUT me': {
      if (p.sort !== 'person') no(403, 'Only for somebody’s own link')
      const b = await body(), mine = (await env.DB.prepare('SELECT id, wraps FROM items WHERE legacy_id = ? AND pass_id = ?').bind(p.legacy_id, p.id).all<Item>()).results, fresh = (b.wraps ?? {}) as Record<string, string>
      if (b.auth && mine.some((i) => typeof fresh[i.id] !== 'string')) no(409, 'Something new’s been added since. Try that again')
      await env.DB.batch([
        env.DB.prepare('UPDATE passes SET grant_ = ?, card = ?, escrow = ?, about = NULL, auth = ? WHERE id = ?').bind(text(b.grant), text(b.card, 8000), text(b.escrow, 8000), b.auth ? await hash(text(b.auth, 60)) : (await env.DB.prepare('SELECT auth FROM passes WHERE id = ?').bind(p.id).first<{ auth: string }>())!.auth, p.id),
        ...(b.auth ? mine.map((i) => env.DB.prepare('UPDATE items SET wraps = ? WHERE id = ?').bind(JSON.stringify({ ...JSON.parse(i.wraps), mine: text(fresh[i.id], 500) }), i.id)) : []),
      ])
      return json({ ok: true })
    }

    case 'PUT person': {
      keeper()
      const b = await body()
      await claim(env, p, `person:${p.legacy_id}`, ids(b.blobs))
      const r = await env.DB.prepare('UPDATE legacies SET person = ?, rev = rev + 1 WHERE id = ? AND rev = ?').bind(text(b.person), p.legacy_id, Number(b.rev)).run()
      if (!r.meta.changes) no(409, 'Somebody else changed this a moment ago')
      return json({ rev: Number(b.rev) + 1 })
    }

    case 'POST item': {
      teller()
      const b = await body(), circles = within(ids(b.circles)), blobs = ids(b.blobs), i = id(b.id)
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM items WHERE legacy_id = ?').bind(p.legacy_id).first<{ n: number }>()
      if (n!.n >= MOST.items) no(413, 'This legacy is full')
      if (await env.DB.prepare('SELECT 1 FROM items WHERE id = ?').bind(i).first()) no(409, 'Already there')
      await claim(env, p, i, blobs)
      await env.DB.prepare('INSERT INTO items (id, legacy_id, pass_id, sort, circles, wraps, sealed, blobs, created, changed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(i, p.legacy_id, p.id, oneOf(b.sort, ['memory', 'question']), JSON.stringify(circles), JSON.stringify(b.wraps ?? {}).slice(0, 20_000), text(b.sealed), JSON.stringify(blobs), now, now).run()
      return json({ created: now }, 201)
    }
    case 'PUT item/*': {
      teller()
      const b = await body(), i = await env.DB.prepare('SELECT * FROM items WHERE id = ? AND legacy_id = ?').bind(id(path[1]), p.legacy_id).first<Item>()
      if (!i || i.pass_id !== p.id) return no(404, 'Not yours to change')
      const circles = within(ids(b.circles)), blobs = ids(b.blobs)
      await claim(env, p, i.id, blobs)
      await env.DB.prepare('UPDATE items SET circles = ?, wraps = ?, sealed = ?, blobs = ?, changed = ? WHERE id = ?').bind(JSON.stringify(circles), JSON.stringify(b.wraps ?? {}).slice(0, 20_000), text(b.sealed), JSON.stringify(blobs), now, i.id).run()
      return json({ changed: now })
    }
    case 'DELETE item/*': {
      const i = await env.DB.prepare('SELECT * FROM items WHERE id = ? AND legacy_id = ?').bind(id(path[1]), p.legacy_id).first<Item>()
      if (!i || !sees(p, i)) return no(404, 'Not there')
      if (i.pass_id !== p.id) keeper()
      await claim(env, p, i.id, [])
      await env.DB.prepare('DELETE FROM items WHERE id = ?').bind(i.id).run()
      return json({ ok: true })
    }

    // Pictures, films and voices: in parts, each one sealed
    case 'POST blob': {
      teller()
      const b = await body(), parts = Number(b.parts), bytes = Number(b.bytes)
      if (!(bytes >= 1 && bytes <= MOST.blob && parts === Math.ceil(bytes / PART))) no(413, 'That’s too big: 80 MB at most')
      // (anything that was never finished, a day later)
      await dropBlobs(env, (await env.DB.prepare('SELECT * FROM blobs WHERE legacy_id = ? AND item_id IS NULL AND created < ?').bind(p.legacy_id, now - 864e5).all<Blob_>()).results)
      const r = await env.DB.prepare('UPDATE legacies SET bytes = bytes + ? WHERE id = ? AND bytes + ? <= ?').bind(bytes, p.legacy_id, bytes, MOST.bytes).run()
      if (!r.meta.changes) no(413, 'This legacy’s store is full')
      await env.DB.prepare('INSERT INTO blobs (id, legacy_id, pass_id, parts, bytes, created) VALUES (?, ?, ?, ?, ?, ?)').bind(id(b.id), p.legacy_id, p.id, parts, bytes, now).run()
      return json({ ok: true }, 201)
    }
    case 'PUT blob/*/*': {
      const b = await env.DB.prepare('SELECT * FROM blobs WHERE id = ? AND legacy_id = ?').bind(id(path[1]), p.legacy_id).first<Blob_>(), n = Number(path[2])
      if (!b || b.pass_id !== p.id || b.item_id || !(n >= 0 && n < b.parts && Number.isInteger(n))) return no(404, 'Not expecting that')
      const size = Number(req.headers.get('content-length') ?? 0)
      if (!size || size > Math.min(MOST.part, b.bytes)) no(413, 'Too big a part')
      await env.MEDIA.put(`${p.legacy_id}/${b.id}/${n}`, req.body!)
      return json({ ok: true })
    }
    case 'GET blob/*/*': {
      const b = await env.DB.prepare('SELECT * FROM blobs WHERE id = ? AND legacy_id = ?').bind(id(path[1]), p.legacy_id).first<Blob_>()
      if (!b?.item_id) return no(404, 'Not there')
      if (!b.item_id.startsWith('person:')) {
        const i = await env.DB.prepare('SELECT pass_id, circles FROM items WHERE id = ?').bind(b.item_id).first<Item>()
        if (!i || !sees(p, i)) no(404, 'Not there')
      }
      const s = await env.MEDIA.get(`${p.legacy_id}/${b.id}/${Number(path[2])}`, 'stream')
      if (!s) return no(404, 'Not here yet')
      return new Response(s, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } })
    }

    // Links, and people
    case 'POST pass': {
      const b = await body(), joining = b.sort === 'person' && p.sort === 'link'
      if (!joining) keeper()
      if (joining && p.role === 'reader') no(403, 'This link is for reading')
      const circles = joining ? list(p.circles) : within(ids(b.circles)), role = joining ? p.role : oneOf(b.role, ['keeper', 'teller', 'reader'] as const)
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM passes WHERE legacy_id = ?').bind(p.legacy_id).first<{ n: number }>()
      if (n!.n >= MOST.passes) no(413, 'Too many links')
      await env.DB.prepare('INSERT INTO passes (id, legacy_id, auth, role, sort, circles, grant_, card, escrow, about, parent, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id(b.id), p.legacy_id, await hash(text(b.auth, 60)), role, joining ? 'person' : 'link', JSON.stringify(circles), text(b.grant), text(b.card, 8000), text(b.escrow, 8000), b.about == null ? null : text(b.about, 8000), p.id, now).run()
      // (the keys are only handed over once)
      if (joining && role === 'keeper') await env.DB.prepare('DELETE FROM passes WHERE id = ?').bind(p.id).run()
      return json({ ok: true }, 201)
    }
    case 'GET passes': {
      keeper()
      const all = (await env.DB.prepare('SELECT * FROM passes WHERE legacy_id = ? ORDER BY created').bind(p.legacy_id).all<Pass>()).results
      return json(all.map((x) => ({ ...passOut(x), card: x.card, escrow: x.escrow, created: x.created, seen: x.seen, me: x.id === p.id })))
    }
    case 'PUT pass/*': {
      keeper()
      const b = await body()
      const r = await env.DB.prepare('UPDATE passes SET circles = ?, grant_ = ? WHERE id = ? AND legacy_id = ?').bind(JSON.stringify(ids(b.circles)), text(b.grant), id(path[1]), p.legacy_id).run()
      if (!r.meta.changes) no(404, 'Not there')
      return json({ ok: true })
    }
    case 'DELETE pass/*': {
      const x = id(path[1])
      if (x !== p.id) keeper()
      if (x === p.id && p.role === 'keeper' && (await env.DB.prepare("SELECT COUNT(*) AS n FROM passes WHERE legacy_id = ? AND role = 'keeper' AND sort = 'person'").bind(p.legacy_id).first<{ n: number }>())!.n < 2) no(409, 'You’re the only keeper')
      await env.DB.prepare('DELETE FROM passes WHERE id = ? AND legacy_id = ?').bind(x, p.legacy_id).run()
      return json({ ok: true })
    }

    case 'DELETE legacy': {
      keeper()
      await dropBlobs(env, (await env.DB.prepare('SELECT * FROM blobs WHERE legacy_id = ?').bind(p.legacy_id).all<Blob_>()).results)
      await env.DB.batch(['items', 'passes', 'blobs'].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE legacy_id = ?`).bind(p.legacy_id)).concat(env.DB.prepare('DELETE FROM legacies WHERE id = ?').bind(p.legacy_id)))
      return json({ ok: true })
    }
  }
  return no(404, 'Nothing there')
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req)
    // Only this site's own pages: a pass is a header and never a cookie, so there's nothing for another site to borrow either
    const from = req.headers.get('origin')
    if (from && from !== url.origin) return json({ error: 'Not from there' }, 403)
    try {
      return await api(req, env, url.pathname.slice(5).split('/').filter(Boolean))
    } catch (e) {
      if (e instanceof No) return json({ error: e.message }, e.status)
      console.error(e instanceof Error ? e.message : 'failed')
      return json({ error: 'Something went wrong here. Nothing was lost.' }, 500)
    }
  },
} satisfies ExportedHandler<Env>
