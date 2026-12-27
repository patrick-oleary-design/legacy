/**
 * Edie's photographs. She's invented, so they aren't photographs: each is
 * painted in soft shapes, and then laid down again as a few hundred thousand
 * grains, with her in it, in dust, at the age she'd have been.
 */
import { draw, makeFigure } from '../../src/dust/figure'
import type { Shape } from '../../src/doc/types'
type G = CanvasRenderingContext2D
let seed = 1
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
const make = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!] as const }
const grad = (g: G, x0: number, y0: number, x1: number, y1: number, ...s: [number, string][]) => { const l = g.createLinearGradient(x0, y0, x1, y1); s.forEach(([k, c]) => l.addColorStop(k, c)); return l }
const box = (g: G, x: number, y: number, w: number, h: number, f: string | CanvasGradient) => { g.fillStyle = f; g.fillRect(x, y, w, h) }
const poly = (g: G, f: string | CanvasGradient, ...p: [number, number][]) => { g.fillStyle = f; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
const soft = (g: G, px: number, f: () => void) => { g.save(); g.filter = `blur(${px}px)`; f(); g.restore() }
const glow = (g: G, x: number, y: number, r: number, c: string, a = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + '00'); g.save(); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore() }
const line = (g: G, w: number, c: string, ...p: [number, number][]) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }
/** A sea: long broken lines, closer together further off. */
const sea = (g: G, W: number, y0: number, y1: number, dark: string, light: string, n = 260) => { for (let i = 0; i < n; i++) { const k = rnd() ** 1.7, y = y0 + k * (y1 - y0), w = (30 + 260 * rnd()) * (0.25 + k), x = rnd() * W; g.globalAlpha = 0.1 + 0.3 * rnd(); line(g, 1 + 5 * k, rnd() < 0.55 ? dark : light, [x, y], [x + w, y + (rnd() - 0.5) * 3 * k]) } g.globalAlpha = 1 }

interface Pic { w: number; h: number; paper: string; /** How coarse. */ d: number; paint: (g: G, w: number, h: number) => void; who?: [Shape, number, number, number, number, number, number, string, boolean?][]; over?: (g: G, w: number, h: number) => void }
const HER = { young: { hair: 'bob', skirt: true } as Shape, work: { hair: 'bob' } as Shape, coat: { hair: 'bob', coat: true, skirt: false } as Shape }

export const PICS: Record<string, Pic> = {
  // 1938: the tide's a long way out, and she's gone after it
  beach38: { w: 1500, h: 1120, paper: '#e6e2d9', d: 1, paint(g, W, H) {
    box(g, 0, 0, W, H * 0.44, grad(g, 0, 0, 0, H * 0.44, [0, '#8d8a84'], [0.6, '#bdb9b0'], [1, '#dcd8ce']))
    soft(g, 26, () => { for (let i = 0; i < 15; i++) { g.globalAlpha = 0.35; g.fillStyle = i % 2 ? '#75736f' : '#e8e4db'; g.beginPath(); g.ellipse(rnd() * W, H * (0.04 + 0.27 * rnd()), 180 + 240 * rnd(), 18 + 40 * rnd(), 0, 0, 7); g.fill() } })
    box(g, 0, H * 0.425, W, H * 0.03, '#6d6b68'); sea(g, W, H * 0.43, H * 0.47, '#4a4947', '#d8d4ca', 70)
    box(g, 0, H * 0.455, W, H, grad(g, 0, H * 0.455, 0, H, [0, '#d2cdc2'], [0.25, '#b7b2a8'], [1, '#8f8a81']))
    soft(g, 5, () => { for (let i = 0; i < 44; i++) { const k = rnd(), y = H * (0.47 + 0.5 * k * k); g.globalAlpha = 0.5; g.fillStyle = i % 3 ? '#e4e0d7' : '#7d7972'; g.beginPath(); g.ellipse(rnd() * W, y, (60 + 220 * rnd()) * (0.2 + k), 3 + 11 * k, 0, 0, 7); g.fill() } })
    soft(g, 3, () => { for (let i = 0; i < 26; i++) { const k = i / 26, x = W * (0.2 + 0.425 * k), y = H * (1.02 - 0.32 * k ** 0.8); g.fillStyle = '#67635c'; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(x + (i % 2 ? 7 : -7) * (1.4 - k), y, 8 * (1.5 - k), 3.4 * (1.5 - k), -0.3, 0, 7); g.fill() } })
    g.globalAlpha = 1; soft(g, 7, () => box(g, W * 0.585, H * 0.7, 90, 7, '#5d5953'))
  }, who: [[HER.young, 0.632, 0.7, 350, 7, 0.06, 1, '#232120']], over(g, W, H) { const x = W * 0.632 + 49, y = H * 0.7 - 94; line(g, 2.5, '#232120', [x - 14, y + 16], [x, y], [x + 14, y + 16]); poly(g, '#232120', [x - 16, y + 15], [x + 16, y + 15], [x + 12, y + 46], [x - 12, y + 46]) } },

  // 1949: Harkness & Sons, pianos with their fronts off
  works49: { w: 1600, h: 1080, paper: '#dcd3c2', d: 1, paint(g, W, H) {
    box(g, 0, 0, W, H, grad(g, 0, 0, W, 0, [0, '#3a332b'], [0.5, '#5a5044'], [1, '#2a241e']))
    box(g, 0, H * 0.68, W, H * 0.32, grad(g, 0, H * 0.68, 0, H, [0, '#6e6252'], [1, '#2c261f']))
    for (let i = 0; i < 5; i++) { const x = W * (0.07 + i * 0.19), w = W * 0.115; soft(g, 3, () => box(g, x, H * 0.06, w, H * 0.38, '#efe7d6')); for (let a = 1; a < 3; a++) line(g, 6, '#5a5044', [x + (w * a) / 3, H * 0.06], [x + (w * a) / 3, H * 0.44]); for (let b = 1; b < 4; b++) line(g, 6, '#5a5044', [x, H * (0.06 + 0.095 * b)], [x + w, H * (0.06 + 0.095 * b)]) }
    // (light, slanting in)
    soft(g, 30, () => { g.globalAlpha = 0.2; for (let i = 0; i < 5; i++) { const x = W * (0.07 + i * 0.19); poly(g, '#efe7d6', [x, H * 0.08], [x + W * 0.115, H * 0.08], [x + W * 0.37, H], [x + W * 0.17, H]) } })
    g.globalAlpha = 1
    for (let i = 0; i < 6; i++) { const x = W * (-0.03 + i * 0.178), y = H * 0.44, w = W * 0.158, h = H * 0.4
      box(g, x, y, w, h, '#241e18'); box(g, x + 9, y + 12, w - 18, h * 0.42, grad(g, x, y, x + w, y + h, [0, '#a08b69'], [1, '#6f5e45']))
      for (let s = 0; s < 34; s++) line(g, 1.5, s % 3 ? '#e9dfc9' : '#4a3f30', [x + 14 + ((w - 28) * s) / 34, y + 14], [x + 14 + ((w - 28) * (s + (s < 11 ? 9 : 2))) / 36, y + h * 0.42])
      for (let s = 0; s < 34; s++) box(g, x + 13 + ((w - 26) * s) / 34, y + h * 0.31, 3.4, h * 0.1, '#d9ccb2')
      box(g, x - 5, y + h * 0.5, w + 10, h * 0.09, '#17120e'); box(g, x + 4, y + h * 0.5, w - 8, h * 0.045, '#e8dfcc'); for (let s = 0; s < 25; s++) if (![2, 6].includes(s % 7)) box(g, x + 9 + ((w - 18) * s) / 25, y + h * 0.5, 4, h * 0.028, '#17120e')
      box(g, x, y + h, w, H * 0.02, '#120e0a') }
  }, who: [[HER.work, 0.62, 0.955, 430, 18, 0.1, 1, '#f6efdf', true]] },

  // 1956: outside a chapel, with the tools on the back
  bike56: { w: 1080, h: 1440, paper: '#dfdad0', d: 1, paint(g, W, H) {
    box(g, 0, 0, W, H, '#8b867c')
    for (let y = 0, r = 0; y < H * 0.8; r++) { const h = 48 + 34 * rnd(); for (let x = -rnd() * 90; x < W; ) { const w = 80 + 130 * rnd(), v = 118 + 62 * rnd() - 40 * (x / W) * 0.6; g.fillStyle = `rgb(${v},${v * 0.965},${v * 0.9})`; g.beginPath(); g.roundRect(x + 3, y + 3, w - 6, h - 6, 11); g.fill(); g.globalAlpha = 0.25; box(g, x + 8, y + h - 14, w - 16, 6, '#45413a'); g.globalAlpha = 1; x += w } y += h }
    soft(g, 22, () => { g.globalAlpha = 0.5; poly(g, '#2d2a26', [W * 0.62, 0], [W, 0], [W, H * 0.8], [W * 0.86, H * 0.8]) }); g.globalAlpha = 1
    // (a chapel window)
    g.fillStyle = '#25231f'; g.beginPath(); g.moveTo(W * 0.09, H * 0.4); g.lineTo(W * 0.09, H * 0.16); g.quadraticCurveTo(W * 0.09, H * 0.07, W * 0.2, H * 0.03); g.quadraticCurveTo(W * 0.31, H * 0.07, W * 0.31, H * 0.16); g.lineTo(W * 0.31, H * 0.4); g.fill()
    line(g, 6, '#a7a194', [W * 0.2, H * 0.04], [W * 0.2, H * 0.4]); for (let i = 1; i < 5; i++) line(g, 3, '#a7a194', [W * 0.09, H * (0.1 + 0.06 * i)], [W * 0.31, H * (0.1 + 0.06 * i)])
    box(g, 0, H * 0.79, W, H * 0.21, grad(g, 0, H * 0.79, 0, H, [0, '#55514a'], [0.2, '#a39d92'], [1, '#6c675f'])); soft(g, 6, () => { g.globalAlpha = 0.6; box(g, 0, H * 0.785, W, 14, '#2b2824') }); g.globalAlpha = 1
    const y = H * 0.725, R = W * 0.165, a = W * 0.3, b = W * 0.74, ink = '#14120f'
    soft(g, 9, () => { g.globalAlpha = 0.55; g.fillStyle = '#1b1916'; g.beginPath(); g.ellipse(W * 0.53, y + R + 6, W * 0.36, 13, 0, 0, 7); g.fill() }); g.globalAlpha = 1
    for (const x of [a, b]) { g.strokeStyle = ink; g.lineWidth = 11; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); for (let i = 0; i < 18; i++) line(g, 1.6, '#cfc9bc', [x, y], [x + Math.cos(i * 0.349) * R * 0.95, y + Math.sin(i * 0.349) * R * 0.95]); g.lineWidth = 7; g.beginPath(); g.arc(x, y, R + 17, 3.5, 5.9); g.stroke() }
    const seat: [number, number] = [W * 0.415, H * 0.555], crank: [number, number] = [W * 0.485, y + 8], head: [number, number] = [W * 0.665, H * 0.575]
    line(g, 12, ink, [a, y], crank, seat, [W * 0.655, H * 0.585], [b, y]); line(g, 12, ink, crank, [W * 0.675, H * 0.62]); line(g, 9, ink, [a, y], [W * 0.425, H * 0.59]); line(g, 10, ink, head, [W * 0.648, H * 0.53], [W * 0.6, H * 0.527]); line(g, 10, ink, [W * 0.648, H * 0.53], [W * 0.61, H * 0.545])
    g.fillStyle = ink; g.beginPath(); g.ellipse(seat[0] - 8, seat[1] - 14, 52, 13, -0.06, 0, 7); g.fill(); g.lineWidth = 7; g.beginPath(); g.arc(crank[0], crank[1], 34, 0, 7); g.stroke(); line(g, 8, ink, [crank[0] - 34, crank[1] + 44], [crank[0] + 32, crank[1] - 42])
    // Her bag
    g.fillStyle = '#3b3228'; g.beginPath(); g.roundRect(W * 0.17, H * 0.525, W * 0.21, H * 0.095, 18); g.fill(); g.fillStyle = '#5c4f3f'; g.beginPath(); g.roundRect(W * 0.17, H * 0.525, W * 0.21, H * 0.044, 18); g.fill(); for (const x of [0.215, 0.32]) { box(g, W * x, H * 0.525, 13, H * 0.08, '#1e1914'); box(g, W * x - 3, H * 0.578, 19, 14, '#c8bfae') } line(g, 8, ink, [W * 0.16, H * 0.623], [W * 0.4, H * 0.623])
  } },

  // 1963: Kodachrome, a good windbreak, and a yellow scarf
  wind63: { w: 1600, h: 1080, paper: '#f3ead6', d: 1, paint(g, W, H) {
    box(g, 0, 0, W, H * 0.4, grad(g, 0, 0, 0, H * 0.4, [0, '#6fa3b8'], [1, '#cfe0d8']))
    soft(g, 30, () => { for (let i = 0; i < 9; i++) { g.globalAlpha = 0.55; g.fillStyle = '#f7efdf'; g.beginPath(); g.ellipse(W * rnd(), H * (0.07 + 0.2 * rnd()), 150 + 190 * rnd(), 20 + 26 * rnd(), 0, 0, 7); g.fill() } }); g.globalAlpha = 1
    box(g, 0, H * 0.385, W, H * 0.15, grad(g, 0, H * 0.385, 0, H * 0.53, [0, '#2f6f7c'], [1, '#7fb0a8'])); sea(g, W, H * 0.39, H * 0.53, '#215865', '#f2ead8', 210)
    box(g, 0, H * 0.525, W, H, grad(g, 0, H * 0.525, 0, H, [0, '#d2ae7a'], [1, '#e9c98f']))
    const cs = ['#c9402f', '#f3e6cb', '#2d6a86', '#f3e6cb'], x0 = W * 0.16, x1 = W * 0.86, y0 = H * 0.45, y1 = H * 0.72
    soft(g, 12, () => { g.globalAlpha = 0.4; poly(g, '#7a5a33', [x0, y1], [x1, y1 + 10], [x1 - 60, y1 + 70], [x0 - 90, y1 + 60]) }); g.globalAlpha = 1
    for (let i = 0; i < 28; i++) { const a = x0 + ((x1 - x0) * i) / 28, b = x0 + ((x1 - x0) * (i + 1)) / 28, s = (x: number) => 15 * Math.sin(((x - x0) / (x1 - x0)) * Math.PI * 4) ; poly(g, cs[i % 4], [a, y0 + s(a)], [b, y0 + s(b)], [b, y1], [a, y1]) }
    for (let i = 0; i < 5; i++) { const x = x0 + ((x1 - x0) * i) / 4; line(g, 11, '#6b4a2a', [x, y0 - 34], [x, y1 + 26]) }
    poly(g, '#8c3b2b', [W * 0.2, H * 0.79], [W * 0.83, H * 0.77], [W * 0.92, H * 0.93], [W * 0.13, H * 0.96]); for (let i = 0; i < 12; i++) { g.globalAlpha = 0.4; line(g, 7, i % 2 ? '#274b3b' : '#e0b04f', [W * (0.21 + 0.053 * i), H * 0.79], [W * (0.14 + 0.068 * i), H * 0.955]) } g.globalAlpha = 1
    // People, from behind, sat down: a back, and a head
    const sat = (x: number, k: number, top: string, hair: string, scarf?: string) => { g.fillStyle = top; g.beginPath(); g.moveTo(x - 92 * k, H * 0.89); g.bezierCurveTo(x - 100 * k, H * 0.89 - 170 * k, x - 58 * k, H * 0.89 - 238 * k, x, H * 0.89 - 240 * k); g.bezierCurveTo(x + 58 * k, H * 0.89 - 238 * k, x + 100 * k, H * 0.89 - 170 * k, x + 92 * k, H * 0.89); g.fill(); g.fillStyle = '#d99f78'; g.beginPath(); g.ellipse(x, H * 0.89 - 244 * k, 22 * k, 30 * k, 0, 0, 7); g.fill(); g.fillStyle = hair; g.beginPath(); g.ellipse(x, H * 0.89 - 296 * k, 43 * k, 52 * k, 0, 0, 7); g.fill(); if (scarf) { g.fillStyle = scarf; g.beginPath(); g.ellipse(x, H * 0.89 - 300 * k, 50 * k, 58 * k, 0, 0, 7); g.fill(); poly(g, scarf, [x - 40 * k, H * 0.89 - 268 * k], [x + 40 * k, H * 0.89 - 268 * k], [x + 9 * k, H * 0.89 - 205 * k], [x - 9 * k, H * 0.89 - 205 * k]) } }
    sat(W * 0.31, 1.02, '#3b4d5e', '#4a3626'); sat(W * 0.51, 0.98, '#2f7a72', '#54301c', '#eeb127'); sat(W * 0.655, 0.6, '#c65a3a', '#8a5a2c'); sat(W * 0.76, 0.66, '#f0e4cb', '#3a281b')
    g.fillStyle = '#b8392b'; g.beginPath(); g.roundRect(W * 0.405, H * 0.81, 44, 104, 8); g.fill(); box(g, W * 0.405 + 5, H * 0.79, 34, 26, '#d8d2c2')
  } },

  // 1974: the inside of one, and a torch
  inside74: { w: 1280, h: 1280, paper: '#ead9b9', d: 1, paint(g, W, H) {
    box(g, 0, 0, W, H, '#1a100a')
    glow(g, W * 0.46, H * 0.4, W * 0.86, '#c98a3e', 0.95); glow(g, W * 0.46, H * 0.36, W * 0.4, '#f3cd85', 0.75)
    // the iron, the pins, the strings
    poly(g, '#8a5f27', [0, 0], [W, 0], [W, H * 0.2], [0, H * 0.13]); glow(g, W * 0.46, H * 0.12, W * 0.5, '#e8bb6b', 0.65)
    for (let i = 0; i < 46; i++) { const x = (i + 0.4) * (W / 46), y = H * (0.045 + 0.035 * (i % 3)) + (x / W) * H * 0.05, k = Math.exp(-(((x - W * 0.46) / (W * 0.36)) ** 2)); g.globalAlpha = 0.35 + 0.65 * k; line(g, i < 13 ? 7 : 3.2, i < 13 ? '#c07a3a' : '#f5e6c2', [x, y], [x + (i < 13 ? 150 : 16), H]); g.fillStyle = '#efe0bf'; g.beginPath(); g.arc(x, y, 8.5, 0, 7); g.fill(); g.fillStyle = '#4d3517'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill() } g.globalAlpha = 1
    // the hammers, and one of them coming forward
    for (let i = 0; i < 27; i++) { const x = (i + 0.5) * (W / 27), hit = i === 12, y = H * (0.6 + 0.045 * (x / W)) - (hit ? 26 : 0), k = Math.exp(-(((x - W * 0.46) / (W * 0.42)) ** 2)); g.globalAlpha = 0.42 + 0.58 * k; line(g, 9, '#a87946', [x, y + 40], [x, H * 1.02]); g.fillStyle = '#efe6d2'; g.beginPath(); g.moveTo(x - 17, y + 58); g.quadraticCurveTo(x - 20, y - 14, x, y - 26); g.quadraticCurveTo(x + 20, y - 14, x + 17, y + 58); g.fill(); g.fillStyle = '#a02d20'; g.fillRect(x - 13, y + 40, 26, 24) } g.globalAlpha = 1
    box(g, 0, H * 0.79, W, H * 0.04, '#7c1f17'); soft(g, 8, () => { g.globalAlpha = 0.7; box(g, 0, H * 0.83, W, H * 0.03, '#0e0704') }); g.globalAlpha = 1
    // the lever, on a pin
    line(g, 21, '#26282b', [W * 0.475, H * 0.098], [W * 0.59, H * 0.18]); line(g, 6, '#c7ccd0', [W * 0.475, H * 0.092], [W * 0.59, H * 0.172]); line(g, 46, '#5d2c13', [W * 0.61, H * 0.194], [W * 0.86, H * 0.372]); line(g, 11, '#c4783f', [W * 0.615, H * 0.186], [W * 0.85, H * 0.353])
  } },

  // 1987: seven in the morning
  sea87: { w: 1600, h: 1080, paper: '#f1e7df', d: 1, paint(g, W, H) {
    box(g, 0, 0, W, H * 0.5, grad(g, 0, 0, 0, H * 0.5, [0, '#8f9fb4'], [0.5, '#cbbfc4'], [0.86, '#f3c9ac'], [1, '#f9dcb8'])); glow(g, W * 0.72, H * 0.47, W * 0.4, '#fff0cf', 0.9)
    soft(g, 16, () => { for (let i = 0; i < 9; i++) { g.globalAlpha = 0.4; g.fillStyle = i % 2 ? '#8d93a8' : '#fbe3cd'; g.beginPath(); g.ellipse(W * rnd(), H * (0.1 + 0.3 * rnd()), 250 + 260 * rnd(), 8 + 15 * rnd(), 0, 0, 7); g.fill() } }); g.globalAlpha = 1
    box(g, 0, H * 0.485, W, H * 0.4, grad(g, 0, H * 0.485, 0, H * 0.86, [0, '#6c8093'], [0.5, '#8c9fac'], [1, '#c7c4c1'])); sea(g, W, H * 0.49, H * 0.84, '#4b6176', '#fbe6d0', 460)
    soft(g, 5, () => { for (let i = 0; i < 70; i++) { const k = rnd(); g.globalAlpha = 0.5 * (1 - k * 0.5); box(g, W * (0.72 + (rnd() - 0.5) * (0.05 + 0.2 * k)), H * (0.49 + 0.33 * k), 30 + 70 * k, 2 + 4 * k, '#fff3dc') } }); g.globalAlpha = 1
    g.fillStyle = grad(g, 0, H * 0.82, 0, H, [0, '#d8c6b4'], [1, '#a8978a']); g.beginPath(); g.moveTo(0, H * 0.85); g.bezierCurveTo(W * 0.3, H * 0.8, W * 0.6, H * 0.9, W, H * 0.835); g.lineTo(W, H); g.lineTo(0, H); g.fill(); soft(g, 3, () => line(g, 9, '#fff8ee', [0, H * 0.85], [W * 0.2, H * 0.832], [W * 0.45, H * 0.848], [W * 0.7, H * 0.865], [W, H * 0.835]))
  }, who: [[{ hair: 'none' }, 0.36, 0.745, 300, 56, 0.05, 1, '#1d2b45']], over(g, W, H) { const x = W * 0.36, y = H * 0.745; g.save(); soft(g, 1, () => { box(g, x - 60, y - 66, 140, 74, '#8c9fac') }); sea(g, 1, 0, 0, '#fff', '#fff', 0); for (let i = 0; i < 9; i++) { g.globalAlpha = 0.7; line(g, 3.5, i % 2 ? '#fbeedd' : '#5a6f83', [x - 62 - 10 * rnd(), y - 60 + i * 8], [x + 70 + 22 * rnd(), y - 60 + i * 8]) } g.restore(); g.fillStyle = '#fbf7f0'; g.beginPath(); g.ellipse(x + 5, y - 280, 18, 17, 0, Math.PI * 0.95, Math.PI * 2.02); g.fill() } },

  // 2004: the one with the ivory gone
  keys04: { w: 1600, h: 1080, paper: '#f6f1e4', d: 1, paint(g, W, H) {
    box(g, 0, 0, W, H, '#1c1512'); box(g, 0, 0, W, H * 0.26, grad(g, 0, 0, 0, H * 0.26, [0, '#33241b'], [1, '#120c09'])); box(g, 0, H * 0.255, W, H * 0.02, '#8d2a22')
    const n = 11, w = W / n, X = (i: number, y: number) => (i - n / 2) * w * (0.86 + 0.34 * y) + W / 2
    for (let i = 0; i <= n; i++) { const gone = i === 6, a = (y: number, d: number): [number, number] => [X(i + d, y) , H * (0.275 + 0.62 * y)], c = gone ? ['#a9814f', '#8b6538'] : ['#f3ead2', '#dfcfa6']; poly(g, grad(g, 0, H * 0.27, 0, H * 0.9, [0, c[1]], [1, c[0]]), a(0, 0.02), a(0, 0.97), a(1, 0.97), a(1, 0.02)); poly(g, '#8d7a55', a(1, 0.02), a(1, 0.97), [X(i + 0.97, 1.1), H * 0.95], [X(i + 0.02, 1.1), H * 0.95]); if (gone) for (let q = 0; q < 26; q++) { const u = 0.08 + 0.82 * rnd(), y0 = rnd() * 0.7; g.globalAlpha = 0.35; line(g, 3, q % 2 ? '#6d4a24' : '#c9a470', a(y0, u), a(y0 + 0.3 * rnd(), u)) } g.globalAlpha = 1 }
    for (let i = 0; i < n + 1; i++) if (![2, 6].includes(i % 7)) { const a = (y: number, d: number): [number, number] => [X(i + d, y), H * (0.26 + 0.62 * y)]; soft(g, 9, () => { g.globalAlpha = 0.45; poly(g, '#4a3a22', a(0, 0.8), a(0, 1.36), a(0.61, 1.4), a(0.61, 0.8)) }); g.globalAlpha = 1; poly(g, '#0c0908', a(0, 0.71), a(0, 1.27), a(0.58, 1.27), a(0.58, 0.71)); poly(g, grad(g, 0, H * 0.26, 0, H * 0.6, [0, '#1c1614'], [1, '#4d443e']), a(0, 0.76), a(0, 1.2), a(0.53, 1.18), a(0.53, 0.79)) }
    soft(g, 34, () => { g.globalAlpha = 0.5; g.globalCompositeOperation = 'multiply'; poly(g, '#4c3a28', [0, 0], [W * 0.34, 0], [W * 0.08, H], [0, H]); poly(g, '#4c3a28', [W * 0.72, 0], [W, 0], [W, H], [W * 0.5, H]) }); g.globalAlpha = 1
  } },

  // 2012: forks, in a jam jar
  sill12: { w: 1080, h: 1440, paper: '#f3f3ec', d: 1, paint(g, W, H) {
    box(g, 0, 0, W, H * 0.74, grad(g, 0, 0, 0, H * 0.74, [0, '#aebdb9'], [0.6, '#86a083'], [1, '#5f7d57'])); soft(g, 38, () => { for (let i = 0; i < 26; i++) { g.globalAlpha = 0.6; g.fillStyle = ['#4f7048', '#a9bf8d', '#d9e2d6', '#77946b'][i % 4]; g.beginPath(); g.arc(W * rnd(), H * (0.24 + 0.46 * rnd()), 40 + 90 * rnd(), 0, 7); g.fill() } }); g.globalAlpha = 1
    for (let i = 0; i < 120; i++) { const x = W * rnd(), y = H * 0.72 * rnd(); g.globalAlpha = 0.6; g.fillStyle = '#eef4f2'; g.beginPath(); g.ellipse(x, y, 2 + 4 * rnd(), 4 + 9 * rnd(), 0, 0, 7); g.fill(); if (i % 5 === 0) line(g, 3, '#dfe9e5', [x, y], [x + 3, y - 60 - 90 * rnd()]) } g.globalAlpha = 1
    box(g, W * 0.485, 0, W * 0.035, H * 0.74, '#f4f1e8'); box(g, 0, H * 0.72, W, H * 0.04, '#dcd8cb'); box(g, 0, H * 0.755, W, H * 0.25, grad(g, 0, H * 0.755, 0, H, [0, '#f7f4eb'], [1, '#cfc9ba']))
    const jx = W * 0.4, jy = H * 0.9, jw = 270, jh = 350
    soft(g, 16, () => { g.globalAlpha = 0.4; poly(g, '#6d6a5d', [jx - jw * 0.45, jy], [jx + jw * 0.5, jy], [jx + jw * 0.95, jy + 46], [jx - jw * 0.2, jy + 50]) }); g.globalAlpha = 1
    const fork = (x: number, tilt: number, len: number, c: string) => { g.save(); g.translate(x, jy - 26); g.rotate(tilt); line(g, 13, c, [0, 0], [0, -len * 0.42]); g.lineCap = 'round'; g.lineWidth = 13; g.strokeStyle = c; g.beginPath(); g.moveTo(-19, -len); g.lineTo(-19, -len * 0.5); g.arc(0, -len * 0.5, 19, Math.PI, 0, true); g.lineTo(19, -len); g.stroke(); line(g, 3, '#f6f8f8', [-22, -len + 10], [-22, -len * 0.52]); line(g, 3, '#f6f8f8', [-3, -len * 0.4], [-3, -8]); g.restore() }
    fork(jx - 60, -0.2, 590, '#77828a'); fork(jx + 72, 0.17, 640, '#6c767d'); fork(jx - 14, -0.05, 690, '#8a949b'); fork(jx + 34, 0.05, 520, '#9aa3a8')
    g.globalAlpha = 0.34; g.fillStyle = '#dfeae8'; g.beginPath(); g.roundRect(jx - jw / 2, jy - jh, jw, jh, 34); g.fill(); g.globalAlpha = 0.9; g.strokeStyle = '#f7fbfa'; g.lineWidth = 6; g.stroke(); line(g, 12, '#ffffff', [jx - jw * 0.39, jy - jh + 60], [jx - jw * 0.39, jy - 70]); g.globalAlpha = 1; box(g, jx - jw * 0.44, jy - jh - 22, jw * 0.88, 28, '#e6eeec'); g.fillStyle = '#f6efd9'; g.fillRect(jx - 66, jy - 190, 150, 92); line(g, 5, '#3a4048', [jx - 44, jy - 158], [jx + 44, jy - 162]); line(g, 5, '#3a4048', [jx - 44, jy - 130], [jx + 14, jy - 132])
    const mx = W * 0.77, my = H * 0.915; soft(g, 13, () => { g.globalAlpha = 0.4; g.fillStyle = '#6d6a5d'; g.beginPath(); g.ellipse(mx + 34, my, 150, 22, 0, 0, 7); g.fill() }); g.globalAlpha = 1; g.strokeStyle = '#b5402f'; g.lineWidth = 27; g.beginPath(); g.arc(mx + 104, my - 106, 48, -1.6, 1.6); g.stroke(); g.fillStyle = grad(g, mx - 110, 0, mx + 110, 0, [0, '#c94a36'], [1, '#8f2e21']); g.beginPath(); g.roundRect(mx - 106, my - 210, 212, 212, 22); g.fill(); g.fillStyle = '#7b4a26'; g.beginPath(); g.ellipse(mx, my - 206, 96, 21, 0, 0, 7); g.fill(); g.strokeStyle = '#dd6450'; g.lineWidth = 8; g.stroke()
  } },

  // 2018: the red coat, and a lot of sea
  bench18: { w: 1600, h: 1080, paper: '#f7f5f0', d: 1, paint(g, W, H) {
    box(g, 0, 0, W, H * 0.56, grad(g, 0, 0, 0, H * 0.56, [0, '#c3d0d8'], [0.7, '#e8e9e6'], [1, '#f5efe4'])); box(g, 0, H * 0.555, W, H * 0.2, grad(g, 0, H * 0.555, 0, H * 0.75, [0, '#8fa8b5'], [1, '#b7c6c8'])); sea(g, W, H * 0.56, H * 0.745, '#6f8b9b', '#ffffff', 240)
    box(g, 0, H * 0.745, W, H * 0.03, '#a59f95'); box(g, 0, H * 0.775, W, H * 0.03, '#7f796f'); box(g, 0, H * 0.8, W, H * 0.2, grad(g, 0, H * 0.8, 0, H, [0, '#cfc9bd'], [1, '#aca599']))
    const x = W * 0.63, y = H * 0.89; soft(g, 13, () => { g.globalAlpha = 0.45; poly(g, '#5f5a50', [x - 300, y + 4], [x + 270, y + 4], [x + 210, y + 46], [x - 380, y + 46]) }); g.globalAlpha = 1
    // her back, over the back of the bench
    g.fillStyle = '#c4271f'; g.beginPath(); g.moveTo(x - 100, y - 60); g.bezierCurveTo(x - 112, y - 220, x - 72, y - 300, x - 6, y - 304); g.bezierCurveTo(x + 62, y - 300, x + 100, y - 220, x + 92, y - 60); g.fill(); soft(g, 9, () => { g.globalAlpha = 0.5; poly(g, '#7e130f', [x + 26, y - 290], [x + 92, y - 210], [x + 92, y - 60], [x + 34, y - 60]) }); g.globalAlpha = 1
    g.fillStyle = '#a51d17'; g.beginPath(); g.ellipse(x - 2, y - 300, 45, 17, 0, 0, 7); g.fill(); g.fillStyle = '#f3f1ec'; g.beginPath(); g.ellipse(x + 2, y - 350, 41, 46, 0.1, 0, 7); g.fill(); soft(g, 6, () => { g.globalAlpha = 0.6; g.fillStyle = '#b9bbbd'; g.beginPath(); g.ellipse(x + 18, y - 338, 20, 32, 0.1, 0, 7); g.fill() }); g.globalAlpha = 1
    for (const d of [-262, 232]) { line(g, 17, '#3d3a35', [x + d, y - 170], [x + d, y + 4]) } for (let i = 0; i < 3; i++) box(g, x - 290, y - 168 + i * 36, 560, 23, i % 2 ? '#7d6a51' : '#8c785d'); box(g, x - 300, y - 56, 580, 17, '#5e4f3b')
  } },

  // Afterwards: still on its hook
  coat19: { w: 1080, h: 1440, paper: '#efe8d8', d: 1, paint(g, W, H) {
    box(g, 0, 0, W, H, '#b9b594'); for (let y = 0; y < H * 0.86; y += 92) for (let x = (y / 92) % 2 ? 46 : 0; x < W; x += 92) { g.globalAlpha = 0.4; g.fillStyle = '#8d8f6b'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.257) * 12, y + Math.sin(k * 1.257) * 12, 9, 6, k * 1.257, 0, 7); g.fill() } line(g, 3, '#8d8f6b', [x, y + 14], [x - 5, y + 40]) } g.globalAlpha = 1
    // (the door's off to the left, and it's afternoon)
    soft(g, 26, () => { g.globalAlpha = 0.62; for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) poly(g, '#fff1c4', [W * (0.06 + 0.27 * i), H * (0.17 + 0.18 * j)], [W * (0.29 + 0.27 * i), H * (0.2 + 0.18 * j)], [W * (0.29 + 0.27 * i), H * (0.35 + 0.18 * j)], [W * (0.06 + 0.27 * i), H * (0.32 + 0.18 * j)]) }); g.globalAlpha = 1
    box(g, 0, H * 0.85, W, H * 0.045, '#efe9da'); box(g, 0, H * 0.895, W, H * 0.12, grad(g, 0, H * 0.895, 0, H, [0, '#5e4630'], [1, '#8b6a49']))
    box(g, W * 0.07, H * 0.15, W * 0.86, 62, '#6d5238'); box(g, W * 0.07, H * 0.15, W * 0.86, 9, '#a27e58')
    for (let i = 0; i < 5; i++) { const x = W * (0.16 + 0.17 * i), y = H * 0.15 + 30; g.fillStyle = '#d8b05a'; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.strokeStyle = '#c2973f'; g.lineWidth = 10; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 2, y + 52, x + 24, y + 40); g.stroke() }
    const x = W * 0.5, y = H * 0.19; soft(g, 24, () => { g.globalAlpha = 0.42; g.fillStyle = '#3f3a22'; g.beginPath(); g.roundRect(x - 110, y + 50, 350, 710, 60); g.fill() }); g.globalAlpha = 1
    const red = grad(g, x - 190, 0, x + 190, 0, [0, '#e2402f'], [0.55, '#c0271d'], [1, '#7d130e'])
    g.fillStyle = red; g.beginPath(); g.moveTo(x - 24, y); g.bezierCurveTo(x - 96, y + 34, x - 146, y + 80, x - 150, y + 190); g.lineTo(x - 192, y + 742); g.quadraticCurveTo(x, y + 788, x + 188, y + 736); g.lineTo(x + 148, y + 190); g.bezierCurveTo(x + 142, y + 80, x + 90, y + 34, x + 26, y); g.closePath(); g.fill()
    poly(g, '#97190f', [x - 150, y + 150], [x - 218, y + 560], [x - 150, y + 578], [x - 104, y + 190]); poly(g, '#6d100b', [x + 148, y + 150], [x + 206, y + 556], [x + 142, y + 574], [x + 104, y + 190])
    poly(g, '#8c160f', [x - 24, y], [x + 26, y], [x + 62, y + 128], [x + 4, y + 176], [x - 58, y + 128]); poly(g, '#5b0c08', [x - 14, y + 8], [x + 16, y + 8], [x + 2, y + 100]); line(g, 5, '#7d130e', [x + 4, y + 176], [x + 8, y + 758]); for (let i = 0; i < 4; i++) { g.fillStyle = '#2a1512'; g.beginPath(); g.arc(x + 34, y + 236 + i * 118, 14, 0, 7); g.fill() } for (const d of [-1, 1]) line(g, 7, '#7d130e', [x + d * 72, y + 470], [x + d * 136, y + 456])
    soft(g, 10, () => { g.globalAlpha = 0.5; for (const q of [-120, -66, 84, 128]) line(g, 13, '#7d130e', [x + q * 0.7, y + 240], [x + q * 1.16, y + 740]) }); g.globalAlpha = 1
    line(g, 15, '#46301c', [W * 0.86, H * 0.9], [W * 0.835, H * 0.52]); g.strokeStyle = '#46301c'; g.lineWidth = 15; g.beginPath(); g.arc(W * 0.835 - 32, H * 0.52, 32, 0, Math.PI, true); g.stroke()
  } },
}

/** Laid down again, in grains: each takes its colour from the painting, and how many there are from how dark it is there. */
export function lay(p: Pic, from = 7): HTMLCanvasElement {
  seed = from
  const [a, g] = make(p.w, p.h)
  p.paint(g, p.w, p.h)
  for (const [shape, x, y, tall, age, phase, go, ink, bright] of p.who ?? []) draw(g, makeFigure(shape, 9000), { x: x * p.w, y: y * p.h, tall, age, phase, go, t: 3, turn: go ? 0.32 : 0.9, grains: 9000, ink, bright, wind: 0.7 })
  p.over?.(g, p.w, p.h)
  const d = g.getImageData(0, 0, p.w, p.h).data, [b, o] = make(p.w, p.h)
  o.fillStyle = p.paper
  o.fillRect(0, 0, p.w, p.h)
  // (a thin wash first, so that it holds together from a distance)
  o.globalAlpha = 0.62
  o.drawImage(a, 0, 0)
  const pr = [1, 3, 5].map((i) => parseInt(p.paper.slice(i, i + 2), 16)), n = (p.w * p.h) / 2.1
  for (let i = 0; i < n; i++) {
    const x = Math.floor(rnd() * p.w), y = Math.floor(rnd() * p.h), k = (y * p.w + x) * 4, far = (Math.abs(d[k] - pr[0]) + Math.abs(d[k + 1] - pr[1]) + Math.abs(d[k + 2] - pr[2])) / 560
    const v = 0.84 + 0.3 * rnd()
    o.globalAlpha = 0.35 + 0.6 * rnd()
    // (where it's light, mostly paper shows; where it's dark, hardly any)
    if (rnd() < 0.12 + 0.95 * far) o.fillStyle = `rgb(${d[k] * v},${d[k + 1] * v},${d[k + 2] * v})`
    else { if (rnd() < 0.55) continue; o.fillStyle = p.paper }
    const s = 1.2 + 1.5 * rnd() * p.d
    o.fillRect(x, y, s, s)
  }
  o.globalAlpha = 1
  return b
}
/** 1963, a cine camera: eleven seconds of her. `t` in seconds. */
export function film(t: number): HTMLCanvasElement {
  const W = 720, H = 540, X = 0.5 + (t < 5.2 ? -0.62 + t * 0.118 : t < 8.4 ? 0 : (t - 8.4) * 0.15), walking = t < 5.0 || t > 8.5, turn = t > 5.2 && t < 8.4 ? Math.min(1, (t - 5.2) * 2.2, (8.4 - t) * 2.2) : 0
  const jx = (rnd() - 0.5) * 3 + (rnd() < 0.03 ? 9 : 0), jy = (rnd() - 0.5) * 4 + (rnd() < 0.04 ? 14 : 0)
  const p: Pic = { w: W, h: H, paper: '#f3e6cb', d: 0.9, paint(g) {
    g.translate(jx, jy)
    box(g, -20, -20, W + 40, H * 0.46, grad(g, 0, 0, 0, H * 0.42, [0, '#79a9b8'], [1, '#dde4d3'])); soft(g, 14, () => { for (let i = 0; i < 4; i++) { g.globalAlpha = 0.6; g.fillStyle = '#f9efdc'; g.beginPath(); g.ellipse(((i * 233 + t * 5) % 900) - 90, 60 + ((i * 71) % 90), 130, 15, 0, 0, 7); g.fill() } }); g.globalAlpha = 1
    box(g, -20, H * 0.42, W + 40, H * 0.2, grad(g, 0, H * 0.42, 0, H * 0.62, [0, '#2c6a78'], [1, '#8fb9ac']))
    for (let i = 0; i < 90; i++) { const k = ((i * 0.618) % 1) ** 1.6, y = H * (0.425 + 0.19 * k), x = ((i * 197.3 + Math.sin(t * 0.9 + i) * 16 + t * 9 * (i % 3)) % 860) - 60; g.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(t * 1.4 + i * 2.1)); line(g, 1 + 3 * k, i % 2 ? '#f5ecd8' : '#235c69', [x, y], [x + 24 + 110 * k, y]) } g.globalAlpha = 1
    const wash = H * (0.625 + 0.022 * Math.sin(t * 1.15)); g.fillStyle = '#dcb984'; g.fillRect(-20, wash, W + 40, H); soft(g, 1.5, () => { g.strokeStyle = '#fffaf0'; g.lineWidth = 7; g.beginPath(); for (let x = -20; x <= W + 20; x += 20) g.lineTo(x, wash + 5 * Math.sin(x * 0.021 + t)); g.stroke() }); box(g, -20, H * 0.8, W + 40, H * 0.3, grad(g, 0, H * 0.7, 0, H, [0, '#dcb98400'], [1, '#c79a5f']))
    soft(g, 4, () => { g.globalAlpha = 0.4; g.fillStyle = '#5c4425'; g.beginPath(); g.ellipse(X * W + 30, H * 0.815, 74, 7, 0, 0, 7); g.fill() }); g.globalAlpha = 1
  }, who: [[HER.young, X, 0.81, 330, 32, (t * 0.92) % 1, walking ? 1 : 0, '#1d4a4b']], over(g) {
    // her scarf, and the end of it going in the wind
    const x = X * W + jx + (walking ? 0 : -1), y = H * 0.81 + jy - 306; g.fillStyle = '#eeb127'; g.beginPath(); g.ellipse(x - 4 + 3 * turn, y - 2, 21, 23, -0.2, 0, 7); g.fill(); g.fillStyle = '#c98d5f'; g.beginPath(); g.ellipse(x + 13 - 10 * turn, y + 3, 8 + 5 * turn, 13, 0, 0, 7); g.fill()
    g.strokeStyle = '#eeb127'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 14, y + 16); g.bezierCurveTo(x - 34, y + 10 + 6 * Math.sin(t * 9), x - 46, y + 24 + 9 * Math.sin(t * 9 + 1), x - 66, y + 14 + 12 * Math.sin(t * 9 + 2)); g.stroke()
    // (she waves: at him, to stop)
    if (turn > 0.3) { const a = Math.sin(t * 9) * 0.35; line(g, 13, '#1d4a4b', [x + 16, y + 62], [x + 50, y + 34], [x + 58 + 22 * a, y - 14]); line(g, 11, '#c98d5f', [x + 58 + 22 * a, y - 16], [x + 60 + 28 * a, y - 26]) }
    g.setTransform(1, 0, 0, 1, 0, 0)
    const burn = Math.max(0, 1 - t / 0.55, (t - 10.3) / 0.7); if (burn > 0) { g.globalAlpha = Math.min(1, burn); box(g, 0, 0, W, H, '#fff3d6'); glow(g, W * 0.85, H * 0.3, W, '#ff9a3c', burn) }
    g.globalAlpha = 0.08 + 0.05 * rnd(); box(g, 0, 0, W, H, rnd() < 0.5 ? '#000000' : '#ffd79a'); g.globalAlpha = 1
    for (let i = 0; i < 3; i++) if (rnd() < 0.5) { const q = rnd() * W; g.globalAlpha = 0.5; line(g, 1.2, rnd() < 0.7 ? '#fff6e2' : '#2a1a0c', [q, 0], [q + 5 * rnd(), H]) } for (let i = 0; i < 5; i++) if (rnd() < 0.5) { g.globalAlpha = 0.7; g.fillStyle = '#1d120a'; g.beginPath(); g.arc(rnd() * W, rnd() * H, 1 + 3 * rnd(), 0, 7); g.fill() } g.globalAlpha = 1
    // the gate: soft, round corners
    g.fillStyle = '#0d0907'; g.beginPath(); g.rect(0, 0, W, H); g.roundRect(13, 11, W - 26, H - 22, 26); g.fill('evenodd')
  } }
  return lay(p, Math.round(t * 1000) + 3)
}
declare global { interface Window { lay: typeof lay; PICS: typeof PICS; film: typeof film } }
window.film = film
window.lay = lay; window.PICS = PICS
