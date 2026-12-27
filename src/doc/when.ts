import type { Person, When } from './types'
/**
 * "The summer of '76", "about 1974", "the eighties", "when he was six", "14 March 1987".
 * Whatever they say is kept word for word; this only finds the years in it.
 */
const TENS: Record<string, number> = { twenties: 20, thirties: 30, forties: 40, fifties: 50, sixties: 60, seventies: 70, eighties: 80, nineties: 90 }
const SMALL: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }
export function parseWhen(text: string, person?: Pick<Person, 'born'>, now = new Date().getFullYear()): When | undefined {
  const t = text.trim(), l = t.toLowerCase().replaceAll('’', "'")
  if (!t) return undefined
  const span = (from: number, to = from): When => ({ text: t, from, to })
  // (the nearest one that's already happened)
  const century = (yy: number) => (2000 + yy <= now ? 2000 + yy : 1900 + yy)
  const range = l.match(/\b(1[89]\d\d|20\d\d)\s*(?:-|–|to|and|until)\s*(1[89]\d\d|20\d\d)\b/)
  if (range) return span(+range[1], +range[2])
  const decade = l.match(/\b(1[89]\d|20\d)0'?s\b/)
  if (decade) return span(+decade[1] * 10, +decade[1] * 10 + 9)
  const year = l.match(/\b(1[89]\d\d|20\d\d)\b/)
  if (year) return span(+year[1])
  const tens = l.match(/\b(twenties|thirties|forties|fifties|sixties|seventies|eighties|nineties)\b/)
  // ("in his forties" is an age, and "the forties" isn't)
  const his = /\b(his|her|their|my)\s+(early |mid |late |mid-)?(teens|twenties|thirties|forties|fifties|sixties|seventies|eighties|nineties)\b/.exec(l)
  const born = person?.born?.from
  if (his) {
    if (!born) return { text: t }
    const a = his[3] === 'teens' ? 13 : TENS[his[3]]
    return span(born + a, born + a + (his[3] === 'teens' ? 6 : 9))
  }
  if (tens) return span(1900 + TENS[tens[1]], 1909 + TENS[tens[1]])
  const short = l.match(/'(\d\d)(s)?\b/) ?? l.match(/\b([2-9]0)(s)\b/)
  if (short) { const y = century(+short[1]); return short[2] ? span(y, y + 9) : span(y) }
  const age = l.match(/\b(?:was|were|aged?|about|when)\s+(?:about |only |nearly |around )?(\d{1,2}|[a-z]+)\b/g)?.map((m) => m.split(' ').pop()!).map((w) => SMALL[w] ?? (/^\d+$/.test(w) ? +w : NaN)).find((n) => n > 0 && n < 110)
  if (age && born && /\b(he|she|they|i|aged?)\b/.test(l)) return span(born + age)
  if (born && /\b(baby|little|small|child|a boy|a girl|a kid|kids)\b/.test(l) && /\b(he|she|they|i)\b/.test(l)) return span(born + 3, born + 11)
  return { text: t }
}
export const middle = (w?: When) => (w?.from === undefined ? undefined : (w.from + (w.to ?? w.from)) / 2)
