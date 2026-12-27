/** One thing plays at a time. Whoever's drawing asks how loud it is just now. */
import { useSyncExternalStore } from 'react'
import type { Media } from './doc/types'
import type { Legacy } from './safe/legacy'

const told = new Set<() => void>()
let el: HTMLAudioElement | null = null
let state = { id: '', on: false, waiting: false, failed: '' }
const tell = (s: Partial<typeof state>) => { state = { ...state, ...s }; told.forEach((f) => f()) }
let ended: (() => void) | null = null

export function stop() { el?.pause(); ended = null; tell({ on: false, waiting: false }) }
export async function play(l: Legacy, m: Media, then?: () => void) {
  if (!el) {
    el = new Audio()
    el.addEventListener('ended', () => { tell({ on: false }); const f = ended; ended = null; f?.() })
    el.addEventListener('pause', () => state.on && !el!.ended && tell({ on: false }))
    el.addEventListener('playing', () => tell({ on: true, waiting: false }))
  }
  ended = then ?? null
  if (state.id === m.id && el.src && !el.ended) return void el.play().catch(() => tell({ on: false }))
  el.pause()
  tell({ id: m.id, on: false, waiting: true, failed: '' })
  try {
    const u = await l.url(m)
    if (state.id !== m.id) return
    el.src = u
    await el.play()
  } catch (e) {
    if (state.id === m.id) tell({ on: false, waiting: false, failed: e instanceof Error && e.name !== 'NotAllowedError' ? 'That won’t play here.' : '' })
  }
}
export const toggle = (l: Legacy, m: Media) => (state.id === m.id && state.on ? stop() : void play(l, m))
export const now = () => ({ id: state.id, on: state.on, at: el?.currentTime ?? 0 })
export const seek = (s: number) => { if (el) el.currentTime = s }
export const useSound = () => useSyncExternalStore((f) => (told.add(f), () => void told.delete(f)), () => state)

/** How loud it is, all the way along: `n` numbers from 0 to 1. */
const peaks = new Map<string, Promise<number[]>>()
export function loudness(l: Legacy, m: Media, n = 180): Promise<number[]> {
  let p = peaks.get(m.id)
  if (!p) {
    p = (async () => {
      const c = new OfflineAudioContext(1, 1, 22050), d = (await c.decodeAudioData(await (await l.blob(m)).arrayBuffer())).getChannelData(0), k = Math.floor(d.length / n)
      const out = Array.from({ length: n }, (_, i) => { let s = 0; for (let j = i * k; j < (i + 1) * k; j += 7) s += d[j] * d[j]; return Math.sqrt((s * 7) / k) })
      const top = Math.max(...out, 0.001)
      return out.map((x) => (x / top) ** 0.8)
    })()
    p.catch(() => peaks.delete(m.id))
    peaks.set(m.id, p)
  }
  return p
}
