/** The people whose legacies this device can open. The secrets stay in this browser: anyone who can use it can open them, so there's a way to forget one. */
import type { Shape } from '../doc/types'
export interface Kept { id: string; secret: string; name: string; shape?: Shape; memories: number; self?: boolean; role: 'keeper' | 'teller' | 'reader' }
const AT = 'yore.passes', FOUNDER = 'yore.founder'
const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const set = (k: string, v: string | null) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch { /* private browsing: it lasts as long as the tab */ } }
let kept: Kept[] | null = null
export const all = (): Kept[] => {
  if (!kept) try { kept = JSON.parse(get(AT) ?? '[]') as Kept[] } catch { kept = [] }
  return kept
}
export const keep = (k: Kept) => {
  const l = all(), i = l.findIndex((x) => x.id === k.id)
  kept = i < 0 ? [...l, k] : l.map((x, n) => (n === i ? k : x))
  set(AT, JSON.stringify(kept))
}
export const forget = (id: string) => { kept = all().filter((x) => x.id !== id); set(AT, JSON.stringify(kept)) }
let code: string | null = null
export const founder = () => code ?? get(FOUNDER)
export const setFounder = (c: string) => { code = c; set(FOUNDER, c) }
