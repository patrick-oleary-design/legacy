/**
 * The colour of the page, from before it's light until it's all light. A walk
 * starts at night, whoever it's about, and goes towards the morning.
 */
export const HOURS: [page: string, ink: string, lit: string][] = [
  ['#0f1627', '#ffffff', '#ffb27a'],
  ['#1c2847', '#ffffff', '#ffb27a'],
  ['#3f426b', '#ffffff', '#ffc394'],
  ['#efc3a2', '#17191f', '#a3300f'],
  ['#f3e2c8', '#17191f', '#a3300f'],
  ['#eaefee', '#17191f', '#a3300f'],
  ['#ffffff', '#17191f', '#a3300f'],
]
/** The `i`th of `n` stretches (the first's the beginning, and the last's the light). */
export const hour = (i: number, n: number) => HOURS[n <= 1 ? 0 : Math.round((Math.max(0, Math.min(n - 1, i)) / (n - 1)) * (HOURS.length - 1))]
export function paint(page: string, ink: string, lit: string) {
  const r = document.documentElement.style
  r.setProperty('--page', page); r.setProperty('--ink', ink); r.setProperty('--lit', lit)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', page)
}
