/** npm i, then: node tools/example/pictures.mjs [names]. Draws them in Chrome, into public/example/media. */
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { build } from 'esbuild'
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright')
const r = await build({ entryPoints: [new URL('pictures.ts', import.meta.url).pathname], bundle: true, write: false, format: 'iife' })
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), p = await b.newPage()
p.on('pageerror', (e) => console.log(e.message))
await p.setContent('<body></body>')
await p.addScriptTag({ content: r.outputFiles[0].text })
const out = new URL('../../public/example/media/', import.meta.url).pathname
mkdirSync(out, { recursive: true })
for (const n of process.argv.length > 2 ? process.argv.slice(2).filter((n) => n !== 'cine63') : await p.evaluate(() => Object.keys(window.PICS))) {
  const u = await p.evaluate((n) => window.lay(window.PICS[n]).toDataURL('image/webp', 0.72), n)
  writeFileSync(`${out}${n}.webp`, Buffer.from(u.split(',')[1], 'base64'))
}
if (process.argv.length < 3 || process.argv.includes('cine63')) {
  // Sixteen frames a second, as they were
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '16', '-c:v', 'mjpeg', '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '31', '-vf', 'hqdn3d=2:2:3:3,scale=640:-2', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-map_metadata', '-1', `${out}cine63.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] })
  for (let i = 0; i < 176; i++) ff.stdin.write(Buffer.from((await p.evaluate((t) => window.film(t).toDataURL('image/jpeg', 0.9), i / 16)).split(',')[1], 'base64'))
  ff.stdin.end()
  await new Promise((r) => ff.on('close', r))
}
await b.close()
console.log(execFileSync('du', ['-ch', ...['.'].map(() => out)]).toString().trim())
