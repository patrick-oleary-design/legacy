/** Drawing a few hundred thousand grains, and nothing else. Small enough not to need a library. */
import { B, FRAMES, WALL, type V3 } from './scene'
const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; layout(location=2) in vec4 aL;
uniform mat4 uM; uniform float uPx, uT, uForm[16], uHover, uFilm, uSpin; uniform vec3 uLamp, uSky, uSun, uOut, uPage; uniform float uOwn;
out vec3 vC; flat out float vOff;
vec3 h3(float n) { return fract(sin(vec3(n, n + 1.7, n + 4.1)) * 43758.5453); }
void main() {
  float id = floor(aC.a * 255.0 + .5), r = aL.a; int i = int(id); vec3 p = aP * .001;
  vec3 k = h3(r * 251.0 + float(gl_VertexID % 1024) * .137);
  // The record goes round
  if (i == ${B.RECORD} && uSpin != 0.0) { vec2 c = vec2(1.32, -1.85), q = p.xz - c; float a = uSpin; p.xz = c + mat2(cos(a), sin(a), -sin(a), cos(a)) * q; }
  float form = i < 16 ? uForm[i] : 1.0, loose = 1.0 - form;
  // What nobody's brought anything to is only dust, more or less where it would be
  p += loose * (.07 + .16 * k.z * k.z) * (vec3(sin(uT * .23 + k.x * 40.0), sin(uT * .19 + k.y * 40.0), cos(uT * .21 + k.z * 40.0)));
  p += .0022 * vec3(sin(uT * .9 + k.x * 30.0), sin(uT * .8 + k.y * 30.0), cos(uT * .7 + k.z * 30.0));
  vOff = k.y > mix(.13, 1.01, form * form) ? 1.0 : 0.0;
  vec3 L = aL.rgb * 1.4167; L *= L;
  vec3 c = aC.rgb * aC.rgb, li = L.x * uLamp + L.y * uSky + L.z * uSun;
  c = c * li * 5.4 + aC.rgb * aC.rgb * vec3(.05, .055, .075);
  if (i == ${B.SHADE}) c = aC.rgb * aC.rgb * (uLamp * 1.25 + li * 1.2);
  if (i == ${B.SCREEN}) c = c * .3 + uFilm * .7 * vec3(.5, .62, .66) * (.35 + .65 * fract(sin(dot(floor(p.yz * 90.0), vec2(12.9, 78.2)) + floor(uT * 14.0)) * 43758.5)) * (.75 + .25 * sin(uT * 11.0));
  if (i == 16) c = uOut * (.55 + .5 * r) ;
  if (i == 17) c = aC.rgb * aC.rgb * (.3 + li * 1.5);
  if (i == 18) c = aC.rgb * aC.rgb * 1.5;
  if (loose > .0) c = mix(c, vec3(.16, .2, .3) * (.5 + r), loose * .8);
  if (abs(uHover - id) < .5) c = c * 1.7 + vec3(.05, .025, .01);
  c = 1.0 - exp(-c * 1.2);
  gl_Position = uM * vec4(p, 1.0);
  float far = gl_Position.w;
  vC = mix(sqrt(c), uPage, smoothstep(2.6, 7.5, far) * .4);
  float g = i == 0 ? 1.0 : i == 17 ? .74 : 1.0;
  gl_PointSize = max(1.0, uOwn * g * uPx * (.62 + .7 * r) / max(far, .05) * (1.0 - .32 * smoothstep(1.5, .5, far)));
  if (vOff > .5 || far < .12) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`
const FRAG = `#version 300 es
precision mediump float; in vec3 vC; flat in float vOff; out vec4 o;
void main() { vec2 d = gl_PointCoord - .5; if (dot(d, d) > .25) discard; o = vec4(vC, 1.0); }`
export interface Now { eye: V3; yaw: number; pitch: number; t: number; form: number[]; hover: number; film: number; spin: number; lamp: V3; sky: V3; sun: V3; out: V3; page: V3 }

export function matrix(eye: V3, yaw: number, pitch: number, w: number, h: number): Float32Array {
  // (wider than it's tall sees about sixty degrees up and down; a phone sees more)
  const f = 1 / Math.tan((w > h ? 0.95 : 1.22) / 2), n = 0.05, z = 30, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch)
  const X = [cy, 0, -sy], Y = [sy * sp, cp, cy * sp], Z = [sy * cp, -sp, cy * cp]
  const d = (a: number[]) => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]), a = (f * h) / w, q = (z + n) / (n - z), e = (2 * z * n) / (n - z)
  return new Float32Array([a * X[0], f * Y[0], q * Z[0], -Z[0], a * X[1], f * Y[1], q * Z[1], -Z[1], a * X[2], f * Y[2], q * Z[2], -Z[2], a * d(X), f * d(Y), q * d(Z) + e, -d(Z)])
}
export function makePoints(c: HTMLCanvasElement) {
  const gl = c.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
  if (!gl) return null
  const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x }
  const pr = gl.createProgram()!
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr); gl.enable(gl.DEPTH_TEST)
  const at = (n: string) => gl.getUniformLocation(pr, n), un = Object.fromEntries(['uM', 'uPx', 'uT', 'uForm', 'uHover', 'uFilm', 'uSpin', 'uLamp', 'uSky', 'uSun', 'uOut', 'uPage', 'uOwn'].map((n) => [n, at(n)]))
  const sets = new Map<string, { vao: WebGLVertexArrayObject; n: number; own: number; b: WebGLBuffer }>()
  const put = (name: string, pos: Int16Array, rest: Uint8Array, own: number) => {
    const was = sets.get(name)
    if (was) { gl.deleteVertexArray(was.vao); gl.deleteBuffer(was.b) }
    const vao = gl.createVertexArray()!, b = gl.createBuffer()!, off = Math.ceil(pos.byteLength / 4) * 4
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, off + rest.byteLength, gl.STATIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos); gl.bufferSubData(gl.ARRAY_BUFFER, off, rest)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 6, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 8, off); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 8, off + 4)
    sets.set(name, { vao, n: pos.length / 3, own, b })
  }
  let tv: CanvasRenderingContext2D | null = null
  // What's outside the window: only light
  { const n = 5200, p = new Int16Array(n * 3), r = new Uint8Array(n * 8); for (let i = 0; i < n; i++) { p.set([-2420 - Math.random() * 40, 780 + Math.random() * 1420, -1180 + Math.random() * 1860], i * 3); r.set([255, 255, 255, 16, 0, 0, 0, Math.random() * 255], i * 8) } put('sky', p, r, 2.6) }
  return {
    async load(name: string, url: string, own: number) {
      const b = await (await fetch(url)).arrayBuffer(), n = new DataView(b).getUint32(4, true), pos = new Int16Array(b, 8, n * 3)
      put(name, pos, new Uint8Array(b, 8 + n * 6 + (n & 1 ? 2 : 0), n * 8), own)
    },
    own(name: string, own: number) { const s = sets.get(name); if (s) s.own = own },
    /** A photograph, in its frame. */
    hang(i: number, img: HTMLImageElement) {
      const [x, y, w, h] = FRAMES[i], d = 0.0052, W = Math.round(w / d), H = Math.round(h / d), g = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!, k = Math.max(W / img.naturalWidth, H / img.naturalHeight)
      g.canvas.width = W; g.canvas.height = H
      g.imageSmoothingQuality = 'high'
      g.drawImage(img, (W - img.naturalWidth * k) / 2, (H - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k)
      const px = g.getImageData(0, 0, W, H).data, p = new Int16Array(W * H * 3), r = new Uint8Array(W * H * 8)
      for (let j = 0; j < W * H; j++) { const u = (j % W) + 0.5, v = Math.floor(j / W) + 0.5; p.set([(x - w / 2 + u * d) * 1000, (y + h - v * d) * 1000, WALL * 1000 + 14], j * 3); r.set([px[j * 4], px[j * 4 + 1], px[j * 4 + 2], 17, 118, 96, 20, 110 + Math.random() * 90], j * 8) }
      put(`photo${i}`, p, r, 1)
    },
    /** Whatever's on the television, a frame at a time. */
    show(v: HTMLVideoElement | null) {
      const W = 92, H = 74
      if (!v) { const x = sets.get('tv'); if (x) { gl.deleteVertexArray(x.vao); gl.deleteBuffer(x.b); sets.delete('tv') } return }
      tv ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
      const k = Math.max(W / v.videoWidth, H / v.videoHeight)
      tv.canvas.width = W; tv.canvas.height = H
      tv.drawImage(v, (W - v.videoWidth * k) / 2, (H - v.videoHeight * k) / 2, v.videoWidth * k, v.videoHeight * k)
      const px = tv.getImageData(0, 0, W, H).data, p = new Int16Array(W * H * 3), r = new Uint8Array(W * H * 8), c = Math.cos(-1.22), sn = Math.sin(-1.22)
      for (let j = 0; j < W * H; j++) {
        const u = ((j % W) + 0.5) / W * 2 - 1, q = 1 - (Math.floor(j / W) + 0.5) / H * 2, corner = Math.max(0, u ** 6 + q ** 6 - 1), lx = -0.07 + u * 0.238, lz = 0.252 - 0.016 * (u * u + q * q)
        p.set([(1.88 + lx * c + lz * sn) * 1000, (0.68 + q * 0.192) * 1000, (-0.62 - lx * sn + lz * c) * 1000], j * 3)
        const dim = corner > 0 ? 0.05 : 1
        r.set([px[j * 4] * dim, px[j * 4 + 1] * dim, px[j * 4 + 2] * dim, 18, 0, 0, 0, 120 + ((j * 37) % 70)], j * 8)
      }
      put('tv', p, r, 0.92)
    },
    draw(s: Now, w: number, h: number) {
      const dpr = Math.min(1.75, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr)
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
      gl.viewport(0, 0, W, H); gl.clearColor(...s.page, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      const m = matrix(s.eye, s.yaw, s.pitch, w, h)
      gl.uniformMatrix4fv(un.uM, false, m); gl.uniform1f(un.uPx, (H / 2) * m[5] / Math.cos(s.pitch) * 0.0118); gl.uniform1f(un.uT, s.t); gl.uniform1fv(un.uForm, s.form); gl.uniform1f(un.uHover, s.hover); gl.uniform1f(un.uFilm, s.film); gl.uniform1f(un.uSpin, s.spin)
      gl.uniform3fv(un.uLamp, s.lamp); gl.uniform3fv(un.uSky, s.sky); gl.uniform3fv(un.uSun, s.sun); gl.uniform3fv(un.uOut, s.out); gl.uniform3fv(un.uPage, s.page)
      for (const x of sets.values()) { gl.uniform1f(un.uOwn, x.own); gl.bindVertexArray(x.vao); gl.drawArrays(gl.POINTS, 0, x.n) }
      return m
    },
    end() { gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
