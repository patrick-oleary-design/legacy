import { useEffect, useRef } from 'react'
import { CALM } from '../ui'
/** A photograph of them, in dust. A few grains of a face to begin with, and then more of it. */
export function Portrait({ src, vivid, w, h }: { src: string; vivid: number; w: number; h: number }) {
  const ref = useRef<HTMLCanvasElement>(null), clear = useRef(vivid)
  clear.current = vivid
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1), img = new Image()
    let raf = 0, over = false
    c.width = w * dpr; c.height = h * dpr
    img.onload = () => {
      if (over) return
      const W = 240, H = Math.round((W * h) / w), o = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!, k = Math.max(W / img.naturalWidth, H / img.naturalHeight)
      o.canvas.width = W; o.canvas.height = H
      // (faces are near the top of photographs)
      o.drawImage(img, (W - img.naturalWidth * k) / 2, (H - img.naturalHeight * k) * 0.3, img.naturalWidth * k, img.naturalHeight * k)
      const d = o.getImageData(0, 0, W, H).data, L = new Float32Array(W * H)
      for (let i = 0; i < L.length; i++) L[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]
      const s = [...L].sort((a, b) => a - b), lo = s[Math.floor(s.length * 0.03)], hi = s[Math.floor(s.length * 0.97)] || 255
      const N = 17000, r = Float32Array.from({ length: N * 3 }, Math.random)
      // Pale grains for what's light, on a dark page; dark ones for what's dark, on a light one
      const spread = (dark: boolean) => {
        const sum = new Float32Array(W * H), at = new Float32Array(N * 2)
        let t = 0
        for (let i = 0; i < L.length; i++) { const v = Math.max(0, Math.min(1, (L[i] - lo) / (hi - lo))), x = ((i % W) / W - 0.5) * 2, y = (Math.floor(i / W) / H - 0.5) * 2, edge = Math.max(0, 1 - (x * x * 0.95 + y * y * 0.9) ** 2.2); t += ((dark ? v : 1 - v) ** 2.1 + 0.004) * edge; sum[i] = t }
        for (let i = 0; i < N; i++) { const z = Math.random() * t; let a = 0, b = sum.length - 1; while (a < b) { const m = (a + b) >> 1; if (sum[m] < z) a = m + 1; else b = m } at[i * 2] = (((a % W) + Math.random()) / W) * w; at[i * 2 + 1] = ((Math.floor(a / W) + Math.random()) / H) * h }
        return at
      }
      const both = { dark: null as Float32Array | null, light: null as Float32Array | null }
      let v = 0, last = 0
      const step = (ms: number) => {
        raf = CALM ? 0 : requestAnimationFrame(step)
        if (!CALM && ms - last < 33) return
        last = ms
        const ink = getComputedStyle(c).color, dark = ink === 'rgb(255, 255, 255)', at = dark ? (both.dark ??= spread(true)) : (both.light ??= spread(false)), t = ms / 1000
        v += (clear.current - v) * (CALM ? 1 : 0.03)
        const n = Math.round(N * (0.05 + 0.95 * v)), loose = 0.2 - 0.15 * v
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.fillStyle = ink
        for (let i = 0; i < n; i++) {
          const a = r[i * 3], q = r[i * 3 + 1], z = r[i * 3 + 2]
          let x = at[i * 2] + Math.sin(t * 0.9 + a * 40) * 0.6, y = at[i * 2 + 1] + Math.cos(t * 0.8 + q * 40) * 0.6, o_ = 0.4 + 0.55 * a
          if (z < loose) { const k_ = (t * (0.04 + 0.06 * a) + q) % 1; x += k_ * k_ * w * 0.3; y -= k_ * h * 0.08; o_ *= Math.min(1, k_ * 8) * (1 - k_) }
          const e = (w / 300) * (0.8 + 0.8 * q)
          g.globalAlpha = o_; g.fillRect(x, y, e, e)
        }
      }
      raf = requestAnimationFrame(step)
    }
    img.src = src
    return () => { over = true; cancelAnimationFrame(raf) }
  }, [src, w, h])
  return <canvas ref={ref} style={{ width: w, height: h }} aria-hidden />
}
