import { useEffect, useRef } from 'react'
/** A name, in dust: as clear as the person is. Faint when nobody's said much, and nearly solid when they have. */
export function Name({ children, vivid, size, className = '' }: { children: string; /** 0 to 1 */ vivid: number; size: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null), clear = useRef(vivid)
  clear.current = vivid
  useEffect(() => {
    const c = ref.current!, calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0, over = false
    void document.fonts.load(`600 ${size}px 'Brygada 1918 Variable'`).then(() => {
      if (over) return
      const dpr = Math.min(2, devicePixelRatio || 1), font = `600 ${size}px 'Brygada 1918 Variable', serif`, pad = Math.ceil(size * 0.22)
      const o = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
      o.font = font
      const w = Math.ceil(o.measureText(children).width) + pad * 2, h = Math.ceil(size * 1.28)
      o.canvas.width = w; o.canvas.height = h
      o.font = font
      o.fillText(children, pad, size * 0.96)
      const d = o.getImageData(0, 0, w, h).data, full: number[] = []
      for (let i = 3; i < d.length; i += 4) if (d[i] > 128) full.push((i - 3) / 4)
      c.width = w * dpr; c.height = h * dpr
      c.style.width = `${w}px`; c.style.height = `${h}px`; c.style.marginLeft = `${-pad}px`
      const g = c.getContext('2d')!, most = Math.min(15000, Math.round(full.length / 2.1)), at = new Float32Array(most * 2), s = Float32Array.from({ length: most * 3 }, Math.random)
      for (let i = 0; i < most; i++) { const p = full[Math.floor(Math.random() * full.length)]; at[i * 2] = (p % w) + Math.random(); at[i * 2 + 1] = Math.floor(p / w) + Math.random() }
      let v = 0, last = 0
      const grain = Math.max(1.1, size / 88)
      const step = (ms: number) => {
        raf = calm ? 0 : requestAnimationFrame(step)
        // (it's slow, so it can be drawn slowly)
        if (!calm && ms - last < 33) return
        last = ms
        if (!calm && (c.getBoundingClientRect().right < 0 || c.getBoundingClientRect().left > innerWidth)) return
        const t = ms / 1000
        v += (clear.current - v) * (calm ? 1 : 0.045)
        const n = Math.round(most * (0.075 + 0.925 * v ** 1.15)), loose = 0.26 - 0.2 * v
        g.setTransform(dpr, 0, 0, dpr, 0, 0)
        g.clearRect(0, 0, w, h)
        g.fillStyle = getComputedStyle(c).color
        for (let i = 0; i < n; i++) {
          const r = s[i * 3], q = s[i * 3 + 1], z = s[i * 3 + 2]
          let x = at[i * 2] + Math.sin(t * 1.1 + r * 40) * 0.5, y = at[i * 2 + 1] + Math.cos(t * 0.9 + q * 40) * 0.5, a = 0.55 + 0.45 * r
          if (z < loose) { const k = (t * (0.05 + 0.08 * r) + q) % 1; x += k * k * size * 0.5; y -= k * size * 0.2 * (0.3 + r); a *= Math.min(1, k * 8) * (1 - k) }
          const e = grain * (0.75 + 0.75 * q)
          g.globalAlpha = a
          g.fillRect(x, y, e, e)
        }
      }
      step(performance.now())
    })
    return () => { over = true; cancelAnimationFrame(raf) }
  }, [children, size])
  return <canvas ref={ref} className={`name ${className}`} role="img" aria-label={children} />
}
