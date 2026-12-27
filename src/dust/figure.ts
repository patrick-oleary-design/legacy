/**
 * Somebody, in dust, walking.
 *
 * Not anyone in particular's scan, and not a drawing: a skeleton with a real
 * gait, and grains that each belong to one bone. So the same person can be
 * four, or forty, or eighty-eight; stand, walk, or stop; and be a few hundred
 * grains or a few thousand. How many there are is the point: every memory
 * brings some. Nobody's there until somebody remembers them.
 */
import type { Shape } from '../doc/types'

/** Seen from the side: x is forwards, y is up, z is towards us. A grown-up is 1 tall. */
const THIGH = 0.245, SHANK = 0.246, SPINE = 0.288, UPPER = 0.18, FORE = 0.15
/* eslint-disable no-multi-spaces */
const enum B { spine, head, legL, legR, shinL, shinR, footL, footR, armL, armR, foreL, foreR, coat, stick }
const BONES = 14
export const MOST = 3600

export interface Figure {
  n: number
  /** per grain: bone, along, forwards, sideways, tone */
  bone: Uint8Array; at: Float32Array; tone: Float32Array; seed: Float32Array
  shape: Shape
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const smooth = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k) }
/** A number between numbers, evenly spread. */
const along = (p: number[], t: number) => { const f = clamp(t) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)); return mix(p[i], p[i + 1], f - i) }

/** (the same person every time: not Math.random) */
function rng(s: number) { return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0), ((s ^ (s >>> 13)) >>> 0) / 4294967296) }

export function makeFigure(shape: Shape = {}, n = MOST, who = 7): Figure {
  const r = rng(who * 7919 + 13)
  const build = 1 + ((shape.build ?? 0.5) - 0.5) * 0.5
  // [bone, how much of them, how it's shaped]
  type Part = [B, number, (o: number[]) => void]
  const LX = 0.62, LY = 0.6, LZ = 0.5
  const limb = (bone: B, share: number, len: number, fx: number[], fz: number[], o: { from?: number; back?: number[]; dark?: number } = {}): Part => [bone, share, (out) => {
    const t = r(), a = r() * Math.PI * 2, q = Math.sqrt(r()) , cx = Math.cos(a), cz = Math.sin(a)
    out[0] = (o.from ?? 0) + t * len
    out[1] = cx * q * along(fx, t) + (o.back ? along(o.back, t) : 0)
    out[2] = cz * q * along(fz, t)
    out[3] = clamp(0.34 + 0.72 * (cx * LX * q + cz * LZ * q) - (o.dark ?? 0))
  }]
  const ball = (bone: B, share: number, c: [number, number, number], s: [number, number, number], dark = 0, keep: (a: number, b: number, c: number) => boolean = () => true): Part => [bone, share, (out) => {
    for (;;) {
      const a = r() * 2 - 1, b = r() * 2 - 1, z = r() * 2 - 1, d = a * a + b * b + z * z
      if (d > 1 || !keep(a, b, z)) continue
      out[0] = c[0] + a * s[0]; out[1] = c[1] + b * s[1]; out[2] = c[2] + z * s[2]
      out[3] = clamp(0.4 + 0.66 * (a * LY + b * LX + z * LZ) - dark)
      return
    }
  }]
  const trousers = !shape.skirt, cloth = 0.06
  const parts: Part[] = [
    limb(B.spine, 17, SPINE + 0.035, [0.078, 0.071, 0.074, 0.087, 0.08, 0.045].map((x) => x * build), [0.09, 0.08, 0.085, 0.098, 0.104, 0.05].map((x) => x * mix(1, build, 0.6)), { from: -0.02, back: [-0.012, 0, 0.004, 0.006, -0.004, -0.004], dark: shape.coat ? cloth : 0 }),
    ball(B.spine, 2.4, [SPINE - 0.016, -0.004, 0], [0.03, 0.05, 0.112], shape.coat ? cloth : 0),
    // The neck, and a head with a front to it
    limb(B.head, 1.5, 0.06, [0.034, 0.03], [0.034, 0.031], { from: -0.012, dark: 0.1 }),
    ball(B.head, 7, [0.112, 0.004, 0], [0.066, 0.055, 0.047]),
    ball(B.head, 1.4, [0.07, 0.02, 0], [0.024, 0.029, 0.029]),
    ball(B.head, 0.16, [0.098, 0.056, 0], [0.012, 0.008, 0.007]),
    ...(['L', 'R'] as const).flatMap((s): Part[] => {
      const L = s === 'L'
      return [
        limb(L ? B.legL : B.legR, 7, THIGH, trousers ? [0.074, 0.066, 0.055, 0.05] : [0.066, 0.056, 0.044, 0.04], trousers ? [0.064, 0.06, 0.052, 0.048] : [0.056, 0.05, 0.04, 0.038], { dark: L ? 0 : 0.12, back: [0, 0.004, 0.002, 0] }),
        limb(L ? B.shinL : B.shinR, 5, SHANK * (trousers ? 0.97 : 1), trousers ? [0.05, 0.049, 0.045, 0.044] : [0.04, 0.042, 0.028, 0.022], trousers ? [0.048, 0.046, 0.043, 0.042] : [0.036, 0.038, 0.026, 0.022], { dark: L ? 0 : 0.12, back: [0, -0.007, -0.005, 0] }),
        // (a foot is along its own length: from the heel to the toe)
        [L ? B.footL : B.footR, 2.6, (out) => { const t = r(), h = mix(0.05, 0.018, smooth(0.15, 0.85, t)); out[0] = -0.04 + t * 0.158; out[1] = r() * h; out[2] = (r() - 0.5) * 0.058; out[3] = clamp(0.2 + t * 0.35 - (L ? 0 : 0.08)) }],
        limb(L ? B.armL : B.armR, 3.4, UPPER, [0.041, 0.037, 0.032], [0.038, 0.034, 0.031], { dark: L ? 0 : 0.14 }),
        limb(L ? B.foreL : B.foreR, 2.4, FORE, [0.033, 0.028, 0.024], [0.032, 0.027, 0.023], { dark: L ? 0 : 0.14 }),
        ball(L ? B.foreL : B.foreR, 0.9, [FORE + 0.036, 0.004, 0], [0.043, 0.021, 0.015], L ? -0.12 : 0),
      ]
    }),
  ]
  const hair = shape.hair ?? 'short'
  if (hair !== 'none') {
    parts.push(ball(B.head, 3.4, [0.119, -0.006, 0], [0.069, 0.06, 0.052], 0.2, (a, b, z) => a * a + b * b + z * z > 0.62 && a > 0.1 - 0 + b * 1.1))
    if (hair === 'bob') parts.push(ball(B.head, 3, [0.085, -0.026, 0], [0.062, 0.044, 0.056], 0.2, (_, b) => b < 0.5))
    if (hair === 'long') parts.push(ball(B.head, 3, [0.085, -0.026, 0], [0.062, 0.042, 0.052], 0.2, (_, b) => b < 0.5), limb(B.spine, 2.6, 0.13, [0.03, 0.036], [0.05, 0.05], { from: SPINE - 0.1, back: [-0.085, -0.055], dark: 0.2 }))
  }
  if (shape.hat) parts.push(ball(B.head, 2.6, [0.164, -0.004, 0], [0.026, 0.066, 0.056], 0.22), ball(B.head, 0.9, [0.15, 0.058, 0], [0.008, 0.034, 0.042], 0.25))
  if (shape.coat) parts.push(limb(B.coat, 11, 0.27, [0.088, 0.094, 0.102, 0.108].map((x) => x * build), [0.1, 0.108, 0.114, 0.12].map((x) => x * build), { from: -0.04, dark: cloth }))
  else if (shape.skirt) parts.push(limb(B.coat, 11, 0.34, [0.084, 0.092, 0.1, 0.112].map((x) => x * build), [0.098, 0.106, 0.112, 0.12].map((x) => x * build), { from: -0.04, dark: cloth }))
  if (shape.stick) parts.push([B.stick, 1.8, (out) => { const t = r(); out[0] = t; out[1] = (r() - 0.5) * 0.009; out[2] = (r() - 0.5) * 0.009; out[3] = 0.15 }])

  const sum = parts.reduce((a, p) => a + p[1], 0), f: Figure = { n, bone: new Uint8Array(n), at: new Float32Array(n * 3), tone: new Float32Array(n), seed: new Float32Array(n * 3), shape }
  const out = [0, 0, 0, 0]
  for (let i = 0; i < n; i++) {
    let k = r() * sum, p = parts[0]
    for (const x of parts) if ((k -= x[1]) <= 0) { p = x; break }
    p[2](out)
    f.bone[i] = p[0]
    f.at.set([out[0], out[1], out[2]], i * 3)
    f.tone[i] = out[3]
    f.seed.set([r(), r(), r()], i * 3)
  }
  return f
}

/** How tall, how big a head, how bent, how quick: at any age. */
export function ageing(age: number) {
  const tall = along([0.42, 0.62, 0.72, 0.8, 0.88, 0.97, 1, 1], age / 21)
  return {
    tall: tall * (1 - 0.07 * smooth(60, 92, age)),
    head: mix(0.8, 1, smooth(2, 17, age)) / tall,
    bent: 0.5 * smooth(56, 94, age),
    stride: mix(1, 0.52, smooth(60, 94, age)) * mix(1.05, 1, smooth(4, 18, age)),
    pace: mix(1.35, 1, smooth(4, 18, age)) * mix(1, 0.72, smooth(60, 94, age)),
  }
}

const TAU = Math.PI * 2
const bump = (p: number, at: number, wide: number) => { let d = Math.abs(p - at) % 1; if (d > 0.5) d = 1 - d; return Math.exp(-((d / wide) ** 2)) }
/** One leg, at one moment of a stride that begins when its heel lands: hip, knee, and how the foot's pitched. */
function leg(p: number, k: number): [number, number, number] {
  return [
    k * (0.1 + 0.42 * Math.cos(TAU * p) - 0.05 * Math.cos(2 * TAU * p)),
    0.06 + k * (0.24 * bump(p, 0.13, 0.09) + 1.08 * bump(p, 0.73, 0.125)),
    k * (0.3 * bump(p, 0, 0.055) - 0.95 * bump(p, 0.62, 0.1) + 0.12 * bump(p, 0.92, 0.07)),
  ]
}

export interface Pose { /** x, y, z of where each bone starts; the way it goes; the way that's forwards from it; how big */ m: Float32Array }
/** `phase` 0 to 1 is two steps. `go`: standing (0) to walking (1). */
export function pose(age: number, phase: number, go: number, shape: Shape, t = 0): Pose {
  const m = new Float32Array(BONES * 8), a = ageing(age), S = a.tall
  // (children have short legs)
  const L = S * mix(0.9, 1, smooth(3, 15, age))
  const set = (b: B, x: number, y: number, z: number, dx: number, dy: number, s: number, fx = -dy, fy = dx) => m.set([x, y, z, dx, dy, s, fx, fy], b * 8)
  const breath = Math.sin(t * 1.25) * 0.004 * (1 - go)
  const lean = 0.035 * go + a.bent * 0.42 + breath, neck = a.bent * 1.0 - 0.02 + breath, ends: [number, number][] = []
  const hip = 0.05 * S, twist = Math.cos(TAU * phase) * 0.028 * go * a.stride
  for (const [i, off] of [0, 0.5].entries()) {
    const [h, k, f] = leg((phase + off) % 1, go * a.stride), bend = a.bent * 0.35
    const h1 = h + bend * 0.6 + (go < 1 ? (i ? -0.03 : 0.045) * (1 - go) : 0), k1 = h1 - k - bend
    const z = i ? -hip : hip, hx = (i ? -1 : 1) * twist * 0.5
    const kx = hx + Math.sin(h1) * THIGH * L, ky = -Math.cos(h1) * THIGH * L
    const ax = kx + Math.sin(k1) * SHANK * L, ay = ky - Math.cos(k1) * SHANK * L
    set(i ? B.legR : B.legL, hx, 0, z, Math.sin(h1), -Math.cos(h1), L, Math.cos(h1), Math.sin(h1))
    set(i ? B.shinR : B.shinL, kx, ky, z, Math.sin(k1), -Math.cos(k1), L, Math.cos(k1), Math.sin(k1))
    // (the foot: along to the toe, and up from the sole, which is a little under the ankle)
    const c = Math.cos(f), s = Math.sin(f), under = 0.04 * S
    set(i ? B.footR : B.footL, ax + s * under, ay - c * under, z, c, s, S, -s, c)
    ends.push([ay - c * under + Math.min(0, s * 0.118 * S), ay - c * under + Math.min(0, -s * 0.04 * S)])
  }
  // Whichever foot's lowest is on the ground, and the rest of them goes up and down to suit
  const up = -Math.min(...ends.flat())
  for (let b = B.legL; b <= B.footR; b++) m[b * 8 + 1] += up
  const sx = Math.sin(lean), sy = Math.cos(lean)
  set(B.spine, 0, up, 0, sx, sy, S, sy, -sx)
  const nx = sx * SPINE * S, ny = up + sy * SPINE * S, hd = lean + neck * 0.75
  // (the head stays more or less level: people look where they're going)
  const look = hd * 0.45
  set(B.head, nx + Math.sin(hd) * 0.028 * S, ny + Math.cos(hd) * 0.028 * S, 0, Math.sin(look), Math.cos(look), S * a.head, Math.cos(look), -Math.sin(look))
  let hand: [number, number] = [0, 0]
  for (const i of [0, 1]) {
    // (each arm goes with the other leg)
    const sw = Math.cos(TAU * (phase + (i ? 0 : 0.5))), still = shape.stick && i === 0
    const u = still ? 0.16 + 0.1 * go * sw : lean * 0.3 + (0.36 * sw - 0.06) * go * a.stride + 0.03 * (1 - go), f = u + (still ? 0.42 : 0.14 + go * (0.24 + 0.16 * sw) + a.bent * 0.6)
    const z = (i ? -1 : 1) * 0.11 * S * (1 + ((shape.build ?? 0.5) - 0.5) * 0.3), x0 = nx - sx * 0.02 * S - (i ? 1 : -1) * -twist, y0 = ny - 0.018 * S
    const ex = x0 + Math.sin(u) * UPPER * S, ey = y0 - Math.cos(u) * UPPER * S
    set(i ? B.armR : B.armL, x0, y0, z, Math.sin(u), -Math.cos(u), S, Math.cos(u), Math.sin(u))
    set(i ? B.foreR : B.foreL, ex, ey, z, Math.sin(f), -Math.cos(f), S, Math.cos(f), Math.sin(f))
    if (!i) hand = [ex + Math.sin(f) * (FORE + 0.03) * S, ey - Math.cos(f) * (FORE + 0.03) * S]
  }
  // The coat follows the legs, late, and never quite as far
  const swing = go * a.stride * 0.085 * Math.sin(TAU * phase * 2 - 0.9) - 0.03 * go
  set(B.coat, 0, up + 0.03 * S, 0, Math.sin(swing), -Math.cos(swing), S, Math.cos(swing), Math.sin(swing))
  if (shape.stick) {
    const tip = [hand[0] + (0.07 - 0.16 * go * Math.cos(TAU * (phase + 0.5))) * S, Math.max(0, go * 0.05 * S * Math.sin(TAU * (phase + 0.32)))]
    const dx = tip[0] - hand[0], dy = tip[1] - hand[1], d = Math.hypot(dx, dy) || 1
    m.set([hand[0], hand[1], 0.12 * S, dx, dy, 1, -dy / d, dx / d], B.stick * 8)
  }
  return { m }
}

export interface Look {
  /** Where they stand, and how tall a grown-up is, in pixels. */
  x: number; y: number; tall: number
  age: number; phase: number; go: number
  /** 1: to the right. -1: back the way they came. */
  way?: number
  /** How far they're turned towards us: 0 is sideways on. */
  turn?: number
  t: number
  /** How many grains there are, so far. The last few are still arriving. */
  grains: number
  /** Going: 0 is here, 1 is all of them away on the light. */
  gone?: number
  ink: string
  /** Some of the grains in another colour: whoever brought them. */
  lit?: { colour: string; from: number; to: number }
  /** How much blows away behind them. */
  wind?: number
  alpha?: number
  /** Paler ink for the side in the light: for dark pages. */
  bright?: boolean
  /** Pictures they're in front of, and the ink that shows on those. */
  over?: { boxes: [x0: number, y0: number, x1: number, y1: number, /** words: half of them show on the letters, and half beside */ words?: boolean][]; ink: string; page: string }
}
/** (grains that come in from further off, over this many) */
const COMING = 70
export function draw(g: CanvasRenderingContext2D, f: Figure, o: Look) {
  const { m } = pose(o.age, o.phase, o.go, f.shape, o.t), way = o.way ?? 1, turn = o.turn ?? 0.32, ct = Math.cos(turn), st = Math.sin(turn)
  const n = Math.min(f.n, Math.ceil(o.grains)), gone = o.gone ?? 0, wind = o.wind ?? 1, base = o.alpha ?? 1
  const size = Math.max(0.9, o.tall / 100) * mix(1.35, 1, smooth(400, 1900, n)), { bone, at, tone, seed } = f
  g.fillStyle = o.ink
  let now = o.ink
  const boxes = o.over?.boxes ?? []
  for (let i = 0; i < n; i++) {
    const b = bone[i] * 8, j = i * 3, r = seed[j], q = seed[j + 1], z = seed[j + 2], s = m[b + 5]
    const u = at[j] * (bone[i] === B.stick ? 1 : s), v = at[j + 1] * s
    const X = m[b] + m[b + 3] * u + m[b + 6] * v, Y = m[b + 1] + m[b + 4] * u + m[b + 7] * v, Z = m[b + 2] + at[j + 2] * s
    let x = (X * ct + Z * st) * o.tall, y = Y * o.tall, a = 1
    // A few are always leaving, on the wind behind them
    if (z < 0.16 * wind) {
      const l = (o.t * (0.1 + 0.13 * r) + q) % 1
      x -= l * l * (0.25 + 0.75 * q) * o.tall * 0.9
      y += l * (0.1 + 0.3 * r) * (0.4 + l) * o.tall * 0.6
      a = Math.min(1, l * 9) * (1 - l)
    }
    // And some are still on their way here
    const late = clamp((o.grains - i) / COMING)
    if (late < 1) {
      const k = (1 - late) ** 2
      x += k * (r - 0.35) * o.tall * 2.2
      y += k * (0.3 + q) * o.tall * 0.9
      a *= late
    }
    if (gone > 0) {
      const k = clamp(gone * 1.7 - r * 0.7), e = k * k
      x += e * (0.5 + q * 2.4) * o.tall + Math.sin(o.t * 0.7 + q * 20) * e * 8
      y += e * (0.1 + z * 1.7) * o.tall
      a *= 1 - e
    }
    if (a < 0.02) continue
    const l = tone[i]
    const lit = o.lit && i >= o.lit.from && i < o.lit.to
    const px = o.x + way * x + Math.sin(o.t * 1.3 + r * 40) * 0.4, py = o.y - y + Math.cos(o.t * 1.1 + q * 40) * 0.4
    let pale = false, cut = false
    for (const c of boxes) if (px > c[0] && px < c[2] && py > c[1] && py < c[3]) { if (c[4]) cut = i % 2 === 0; else pale = true; break }
    const want = cut ? o.over!.page : pale ? (i % 5 < 2 ? '#17191f' : o.over!.ink) : lit ? o.lit!.colour : o.ink
    if (want !== now) g.fillStyle = now = want
    g.globalAlpha = base * a * (cut || (lit && !pale) ? 1 : pale || o.bright ? 0.2 + 0.8 * l * l + 0.12 * l : 0.96 - 0.72 * l)
    const d = size * (0.7 + 0.6 * q) * (lit ? 1.35 : 1)
    g.fillRect(px - d / 2, py - d / 2, d, d)
  }
  g.globalAlpha = 1
}

/** Somebody nobody's said anything about yet. */
export const FEW = 420
/** How many grains that many memories make. The first few do the most, and there's always room for more. */
export const grainsFor = (memories: number, most = MOST) => Math.round(mix(FEW, most, 1 - Math.exp(-memories / 11)))
