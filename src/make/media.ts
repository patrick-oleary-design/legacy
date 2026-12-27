/**
 * Getting things in. Photographs are drawn again on the way, at a good size,
 * which leaves behind everything a camera writes into them, like where it was.
 */
import type { Media } from '../doc/types'
import { newId } from '../safe/crypto'
export interface Got { media: Media; blob: Blob }
const SIDE = 2600
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }

export async function picture(f: Blob, name = 'photo'): Promise<Got> {
  let b: ImageBitmap
  try { b = await createImageBitmap(f, { imageOrientation: 'from-image' }) } catch { throw new Error('This browser can’t read that picture. A JPEG or PNG will work.') }
  const k = Math.min(1, SIDE / Math.max(b.width, b.height)), c = canvas(Math.round(b.width * k), Math.round(b.height * k))
  c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height)
  b.close()
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error('That picture wouldn’t save.'))), 'image/jpeg', 0.88))
  return { blob, media: { id: newId(), type: 'image/jpeg', name, bytes: blob.size, width: c.width, height: c.height, how: 'captured' } }
}

/** Phones write where a film was taken near the top or the end of it. The same number of characters, all noughts. */
async function nowhere(f: Blob): Promise<Blob> {
  if (!/mp4|quicktime/.test(f.type)) return f
  let at = 0
  while (at + 16 <= f.size) {
    const h = new DataView(await f.slice(at, at + 16).arrayBuffer()), kind = String.fromCharCode(h.getUint8(4), h.getUint8(5), h.getUint8(6), h.getUint8(7))
    let size = h.getUint32(0)
    if (size === 1) size = Number(h.getBigUint64(8))
    if (size === 0) size = f.size - at
    if (size < 8) return f
    if (kind === 'moov' && size < 4e7) {
      const u = new Uint8Array(await f.slice(at, at + size).arrayBuffer()), s = new TextDecoder('latin1').decode(u)
      for (const m of s.matchAll(/[+-]\d{2,6}\.\d+[+-]\d{3,7}\.\d+(?:[+-]\d+(?:\.\d+)?)?/g)) for (let i = 0; i < m[0].length; i++) if (/\d/.test(m[0][i])) u[m.index + i] = 48
      return new Blob([f.slice(0, at), u, f.slice(at + size)], { type: f.type })
    }
    at += size
  }
  return f
}
export async function film(f: File): Promise<Got> {
  if (f.size > 79e6) throw new Error('That film’s over 80 MB. A shorter piece of it will work.')
  const type = f.type || 'video/mp4', blob = await nowhere(new Blob([f], { type })), u = URL.createObjectURL(blob), v = document.createElement('video')
  const [width, height, seconds] = await new Promise<number[]>((ok) => { v.preload = 'metadata'; v.muted = true; v.onloadedmetadata = () => ok([v.videoWidth || 16, v.videoHeight || 9, Number.isFinite(v.duration) ? v.duration : 0]); v.onerror = () => ok([16, 9, 0]); v.src = u })
  URL.revokeObjectURL(u)
  return { blob, media: { id: newId(), type, name: f.name, bytes: blob.size, width, height, seconds, how: 'captured' } }
}
export async function sound(f: Blob, name = 'recording', known?: number): Promise<Got> {
  if (f.size > 79e6) throw new Error('That recording’s over 80 MB.')
  const u = URL.createObjectURL(f), a = new Audio()
  const seconds = known ?? (await new Promise<number>((ok) => { a.onloadedmetadata = () => ok(Number.isFinite(a.duration) ? a.duration : 0); a.onerror = () => ok(0); a.src = u }))
  URL.revokeObjectURL(u)
  return { blob: f, media: { id: newId(), type: (f.type || 'audio/mpeg').split(';')[0], name, bytes: f.size, seconds, how: 'captured' } }
}
/** Whatever they gave us. */
export async function take(f: File): Promise<Got> {
  if (f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|avif)$/i.test(f.name)) return picture(f, f.name)
  if (f.type.startsWith('video/')) return film(f)
  if (f.type.startsWith('audio/')) return sound(f, f.name)
  throw new Error('That isn’t a picture, a film or a recording.')
}

/** The microphone. MP4 where it can be, because everything plays it. */
export async function record(level: (x: number) => void) {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new Error('This browser can’t record. You can put in a recording you’ve already made.')
  let mic: MediaStream
  try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }) } catch { throw new Error('The microphone’s switched off for this page. You can allow it in the browser’s settings for this site.') }
  const type = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t)), r = new MediaRecorder(mic, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 96000 }), bits: Blob[] = [], from = performance.now()
  const ctx = new AudioContext(), an = ctx.createAnalyser(), d = new Float32Array(1024)
  ctx.createMediaStreamSource(mic).connect(an)
  const t = setInterval(() => { an.getFloatTimeDomainData(d); level(Math.min(1, Math.sqrt(d.reduce((a, x) => a + x * x, 0) / d.length) * 5)) }, 50)
  r.ondataavailable = (e) => e.data.size && bits.push(e.data)
  r.start(1000)
  const end = () => { clearInterval(t); mic.getTracks().forEach((x) => x.stop()); void ctx.close().catch(() => {}) }
  return {
    stop: () => new Promise<Got>((ok, no) => { const secs = (performance.now() - from) / 1000; r.onstop = () => { end(); sound(new Blob(bits, { type: r.mimeType }), 'Recorded here', secs).then(ok, no) }; r.stop() }),
    cancel: () => { r.onstop = null; if (r.state !== 'inactive') r.stop(); end() },
  }
}
