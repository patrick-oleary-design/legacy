/** The real store on this machine (wrangler, with a database and media of its own), and the app's own locking code, without a browser. */
import { spawn, execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'esbuild'
const root = new URL('..', import.meta.url).pathname
export const FOUNDER = 'a-founder-for-the-tests'
export async function startStore(port) {
  const state = mkdtempSync(join(tmpdir(), 'yore-'))
  const w = ['node_modules/wrangler/bin/wrangler.js']
  execFileSync('node', [...w, 'd1', 'migrations', 'apply', 'yore-legacy', '--local', '--persist-to', state], { cwd: root, stdio: 'pipe', env: { ...process.env, CI: '1' } })
  const p = spawn('node', [...w, 'dev', '--port', String(port), '--persist-to', state, '--var', `FOUNDER:${createHash('sha256').update(FOUNDER).digest('hex')}`], { cwd: root, stdio: 'pipe', detached: true, env: { ...process.env, CI: '1' } })
  let said = ''
  p.stdout.on('data', (d) => (said += d)); p.stderr.on('data', (d) => (said += d))
  const base = `http://localhost:${port}`
  for (let i = 0; i < 120; i++) {
    if (await fetch(`${base}/api/me`).then((r) => r.status === 401, () => false)) return { base, state, stop: () => { try { process.kill(-p.pid) } catch { /* gone */ } } }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`The store didn't start:\n${said}`)
}
export async function theApp(base) {
  const out = join(mkdtempSync(join(tmpdir(), 'yore-app-')), 'app.mjs')
  writeFileSync(out.replace('app.mjs', 'in.ts'), ['safe/legacy', 'safe/crypto', 'doc/copy', 'doc/when', 'doc/chapters', 'doc/questions'].map((f) => `export * from '${root}src/${f}'`).join('\n'))
  await build({ entryPoints: [out.replace('app.mjs', 'in.ts')], bundle: true, format: 'esm', platform: 'neutral', outfile: out })
  globalThis.location ??= { origin: base }
  const kept = new Map()
  // (Node has one of its own now, that wants a file)
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) } })
  const real = globalThis.fetch
  globalThis.fetch = (u, o) => real(typeof u === 'string' && u.startsWith('/') ? base + u : u, o)
  return import(out)
}
