/**
 * The order of a walk: worked out each time, never kept. By the years, if
 * there are enough of them; or by who they were to people, which needs none.
 */
import type { Memory, Person, Question } from './types'
import { middle } from './when'
export type Order = 'years' | 'people'
export interface Chapter { id: string; name: string; under: string; memories: Memory[]; /** Nobody's said anything here yet. */ empty?: string; questions: Question[]; /** How old they are, here. */ age?: [number, number] }
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const words = (p: Person) => p.self
  ? { they: 'I', them: 'me', their: 'my', was: 'am', wasThey: 'am I', name: 'I' }
  : { they: p.they, them: { he: 'him', she: 'her', they: 'them' }[p.they], their: { he: 'his', she: 'her', they: 'their' }[p.they], was: p.life === 'passed' ? (p.they === 'they' ? 'were' : 'was') : p.they === 'they' ? 'are' : 'is', wasThey: '', name: p.name }

/** In order; what one brings back goes straight after it. */
function sorted(ms: Memory[]) {
  const at = (m: Memory) => middle(m.when) ?? 1e6
  const ids = new Set(ms.map((m) => m.id)), top = ms.filter((m) => !m.after || !ids.has(m.after)).sort((a, b) => at(a) - at(b) || a.made.localeCompare(b.made))
  const out: Memory[] = [], seen = new Set<string>()
  const put = (m: Memory) => { if (seen.has(m.id)) return; seen.add(m.id); out.push(m); ms.filter((x) => x.after === m.id).forEach(put) }
  top.forEach(put)
  ms.forEach(put)
  return out
}
/** No two of the same sort together, if it can be helped: for the ones that have no year to go by. */
function mixed(ms: Memory[]) {
  const left = [...ms], out: Memory[] = []
  while (left.length) {
    const last = out.at(-1)?.kind, i = Math.max(0, left.findIndex((m) => m.kind !== last || m.after === out.at(-1)?.id))
    const m = left.splice(i, 1)[0]
    out.push(m)
    for (const x of left.filter((y) => y.after === m.id)) { left.splice(left.indexOf(x), 1); out.push(x) }
  }
  return out
}
export const canYears = (p: Person, ms: Memory[]) => ms.filter((m) => m.when?.from !== undefined).length >= 3 || (p.born?.from !== undefined && ms.some((m) => m.when?.from !== undefined))

export function chapters(p: Person, ms: Memory[], qs: Question[], order: Order): Chapter[] {
  const w = words(p)
  if (order === 'people') {
    const roles = p.roles.length ? p.roles : ['friend']
    const out: Chapter[] = roles.map((r) => ({ id: r, name: `${/^[aeiou]/i.test(r) ? 'An' : 'A'} ${r}`, under: '', memories: mixed(sorted(ms.filter((m) => m.as === r))), questions: [], empty: r }))
    const rest = ms.filter((m) => !m.as || !roles.includes(m.as))
    if (rest.length) out.push({ id: 'always', name: p.self ? 'Myself' : p.name, under: 'To everyone', memories: mixed(sorted(rest)), questions: [] })
    out[out.length - 1].questions = qs
    return out
  }
  const born = p.born?.from, dated = sorted(ms.filter((m) => m.when?.from !== undefined || (m.after && ms.find((x) => x.id === m.after)?.when?.from !== undefined)))
  const undated = ms.filter((m) => !dated.includes(m))
  const out: Chapter[] = []
  const y = (m: Memory): number => middle(m.when) ?? middle(ms.find((x) => x.id === m.after)?.when) ?? 0
  if (born !== undefined) {
    const last = p.died?.from ?? new Date().getFullYear()
    const parts: [string, string, number, number][] = [['young', 'Beginnings', 0, 17], ['out', 'Setting out', 18, 35], ['middle', 'The thick of it', 36, 59], ['later', 'Later on', 60, 130]]
    for (const [id, name, a, b] of parts) {
      const mine = dated.filter((m) => { const g = y(m) - born; return (g >= a || a === 0) && g < b + 1 })
      if (!mine.length) continue
      out.push({ id, name, under: `${born + a} to ${Math.min(last, born + b)}`, memories: mine, questions: [], age: [Math.max(a, 4), Math.min(b, last - born)] })
    }
  } else {
    const tens = [...new Set(dated.map((m) => Math.floor(y(m) / 10) * 10))].sort()
    for (const t of tens) out.push({ id: String(t), name: `The ${t}s`, under: '', memories: dated.filter((m) => Math.floor(y(m) / 10) * 10 === t), questions: [] })
  }
  if (undated.length || qs.length) out.push({ id: 'always', name: 'Always', under: `Whenever you knew ${w.them}`, memories: mixed(sorted(undated)), questions: qs })
  return out
}
