/**
 * Locks and keys. Everything's locked on the device it was made on, so the
 * store only ever has boxes it can't open.
 *
 *  a link      …/#k=SECRET. What's after the # never leaves the browser.
 *  the secret  makes three things: `auth` (shown to the store, which keeps a hash of it),
 *              `wrap` (opens this link's bunch of keys) and `mine` (opens what's only for me).
 *  a circle    has one key: everyone in the circle has it in their bunch.
 *  a memory    has its own key, sealed once for each circle that may read it.
 *  keepers     have a pair of keys, so that anyone can seal something only keepers can open.
 *
 * AES-256-GCM, HKDF-SHA-256 and ECDH P-256, all from the browser itself: no
 * libraries, and nothing unusual, so it can still be opened in fifty years.
 */
export type Bytes = Uint8Array<ArrayBuffer>
const te = new TextEncoder(), td = new TextDecoder()

export const b64 = (b: Bytes) => {
  let s = ''
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000))
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}
export const unb64 = (s: string): Bytes => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
export const random = (n: number): Bytes => crypto.getRandomValues(new Uint8Array(n))
export const newId = () => b64(random(12))
export const newKey = () => b64(random(32))
export const newSecret = () => b64(random(24))

const aes = (key: string) => crypto.subtle.importKey('raw', unb64(key), 'AES-GCM', false, ['encrypt', 'decrypt'])

/** `about` says what it is and whose: a box moved to somewhere it doesn't belong won't open. */
export async function sealBytes(key: string, data: Bytes, about: string): Promise<Bytes> {
  const iv = random(12)
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(about) }, await aes(key), data))
  const out = new Uint8Array(12 + c.length)
  out.set(iv)
  out.set(c, 12)
  return out
}
export async function openBytes(key: string, box: Bytes, about: string): Promise<Bytes> {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.subarray(0, 12), additionalData: te.encode(about) }, await aes(key), box.subarray(12)))
}
export const seal = async (key: string, x: unknown, about: string) => b64(await sealBytes(key, te.encode(JSON.stringify(x)), about))
export const open = async <T>(key: string, box: string, about: string) => JSON.parse(td.decode(await openBytes(key, unb64(box), about))) as T

/** What a link's secret makes. None of them can be turned back into it, or into each other. */
export async function fromSecret(secret: string) {
  const k = await crypto.subtle.importKey('raw', unb64(secret), 'HKDF', false, ['deriveBits'])
  const make = async (what: string) => b64(new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: te.encode('yore-legacy/1'), info: te.encode(what) }, k, 256)))
  const [auth, wrap, mine] = await Promise.all(['auth', 'wrap', 'mine'].map(make))
  return { auth, wrap, mine }
}

/* ——— For keepers only */
export interface Pair { open: JsonWebKey; shut: JsonWebKey }
export async function newPair(): Promise<Pair> {
  const p = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const bare = ({ kty, crv, x, y, d }: JsonWebKey): JsonWebKey => (d ? { kty, crv, x, y, d } : { kty, crv, x, y })
  return { shut: bare(await crypto.subtle.exportKey('jwk', p.publicKey)), open: bare(await crypto.subtle.exportKey('jwk', p.privateKey)) }
}
async function between(open: CryptoKey, shut: CryptoKey) {
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: shut }, open, 256)
  const k = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveBits'])
  return b64(new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: te.encode('yore-legacy/1'), info: te.encode('keepers') }, k, 256)))
}
const EC = { name: 'ECDH', namedCurve: 'P-256' }
export async function sealFor(shut: JsonWebKey, x: unknown, about: string) {
  const once = await crypto.subtle.generateKey(EC, true, ['deriveBits'])
  const key = await between(once.privateKey, await crypto.subtle.importKey('jwk', shut, EC, false, []))
  return `${b64(new Uint8Array(await crypto.subtle.exportKey('raw', once.publicKey)))}.${await seal(key, x, about)}`
}
export async function openFor<T>(open_: JsonWebKey, box: string, about: string) {
  const [once, rest] = box.split('.')
  const key = await between(await crypto.subtle.importKey('jwk', open_, EC, false, ['deriveBits']), await crypto.subtle.importKey('raw', unb64(once), EC, false, []))
  return open<T>(key, rest, about)
}

/** Big things go in parts. Each says which it is, and of how many, so none can be lost or swapped without it showing. */
export const PART = 8_000_000
export const parts = (size: number) => Math.max(1, Math.ceil(size / PART))
