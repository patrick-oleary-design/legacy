/**
 * A copy of everything, that needs nothing from us: a plain zip, with the words
 * in legacy.json, everything else as ordinary files, and a page that shows it
 * all in any browser. This is what makes it last (docs/FORMAT.md).
 */
import { fileOf, type Legacy } from '../safe/legacy'
import { FORMAT, type Doc, type Media } from './types'

const te = new TextEncoder()
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
const crc = (b: Uint8Array) => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0 }
type File_ = { name: string; data: Uint8Array<ArrayBuffer> }

/** Not squashed: photographs and recordings already are, and the plainer it is the longer somebody can open it. */
export function zip(files: File_[]): Blob {
  const out: BlobPart[] = [], index: Uint8Array<ArrayBuffer>[] = []
  let at = 0
  for (const f of files) {
    const name = te.encode(f.name), sum = crc(f.data)
    const head = (central: boolean) => {
      const b = new Uint8Array((central ? 46 : 30) + name.length), v = new DataView(b.buffer), o = central ? 2 : 0
      v.setUint32(0, central ? 0x02014b50 : 0x04034b50, true)
      if (central) v.setUint16(4, 20, true)
      v.setUint16(4 + o, 20, true); v.setUint16(6 + o, 0x0800, true); v.setUint16(12 + o, 0x5c21, true)
      v.setUint32(14 + o, sum, true); v.setUint32(18 + o, f.data.length, true); v.setUint32(22 + o, f.data.length, true); v.setUint16(26 + o, name.length, true)
      if (central) v.setUint32(42, at, true)
      b.set(name, central ? 46 : 30)
      return b
    }
    index.push(head(true))
    const h = head(false)
    out.push(h, f.data)
    at += h.length + f.data.length
  }
  const size = index.reduce((n, b) => n + b.length, 0), end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true)
  return new Blob([...out, ...index, end.buffer], { type: 'application/zip' })
}
/** One of ours, back again. */
export async function unzip(b: Blob): Promise<Map<string, Uint8Array<ArrayBuffer>>> {
  const u = new Uint8Array(await b.arrayBuffer()), v = new DataView(u.buffer), files = new Map<string, Uint8Array<ArrayBuffer>>()
  let e = u.length - 22
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--
  if (e < 0) throw new Error('That isn’t a copy of a legacy.')
  for (let i = v.getUint32(e + 16, true), n = v.getUint16(e + 10, true); n--; ) {
    const size = v.getUint32(i + 20, true), len = v.getUint16(i + 28, true), at = v.getUint32(i + 42, true)
    if (v.getUint16(i + 10, true) !== 0) throw new Error('That zip’s been packed again by something else. Use the one that was saved from here.')
    const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true)
    files.set(new TextDecoder().decode(u.subarray(i + 46, i + 46 + len)), u.slice(from, from + size))
    i += 46 + len + v.getUint16(i + 30, true) + v.getUint16(i + 32, true)
  }
  return files
}

const esc = (s = '') => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
/** The page inside it: no scripts, no fonts, nothing fetched. A browser from 1996 could show most of it. */
export function page(d: Doc): string {
  const p = d.person, show = (f: Media) => f.type.startsWith('image/') ? `<img src="media/${fileOf(f)}" alt="${esc(f.words)}">` : `<${f.type.startsWith('video/') ? 'video' : 'audio'} controls src="media/${fileOf(f)}"></${f.type.startsWith('video/') ? 'video' : 'audio'}>${f.words ? `<p class="said">${esc(f.words)}</p>` : ''}`
  const ms = [...d.memories].sort((a, b) => (a.when?.from ?? 9999) - (b.when?.from ?? 9999))
  return `<!DOCTYPE html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(p.full ?? p.name)}</title>
<style>body{max-width:38em;margin:3em auto;padding:0 1.2em;font:1.15em/1.6 Georgia,serif;color:#17191f;background:#fff}h1{font-size:2.6em;line-height:1.1;margin:0}article{margin:3.5em 0;break-inside:avoid}h2{font-size:1.4em;line-height:1.25;margin:0 0 .4em}img,video{max-width:100%;height:auto}audio{width:100%}.by,.said{color:#565b66;font-size:.9em}p{margin:.5em 0;white-space:pre-line}</style>
<h1>${esc(p.full ?? p.name)}</h1><p>${esc([p.born?.text, p.died?.text].filter(Boolean).join(' to '))}</p>${p.line ? `<p>${esc(p.line)}</p>` : ''}
${ms.map((m) => `<article id="${m.id}">${m.title ? `<h2>${esc(m.title)}</h2>` : ''}${m.asked ? `<p class="by">${esc(m.asked)}</p>` : ''}${m.media.map(show).join('')}${m.text ? `<p>${esc(m.text)}</p>` : ''}${m.more ? `<p>${esc(m.more)}</p>` : ''}<p class="by">${esc([[m.by.name, m.by.relation].filter(Boolean).join(', '), m.when?.text, m.where].filter(Boolean).join('. '))}</p></article>`).join('\n')}
<p class="by">A copy of a Yore Legacy, saved ${d.saved.slice(0, 10)}. The same words are in legacy.json, for a machine to read, and everything else is in the media folder.</p></html>`
}
const README = (d: Doc) => `${d.person.full ?? d.person.name}

This is a whole copy. It doesn't need Yore, a password or the internet.

  Read me first.html   everything, in any web browser
  legacy.json          the same, for software: ${FORMAT}, plain JSON, UTF-8
  media/               the pictures, films and recordings, as ordinary files

It isn't locked. Whoever has this file can read all of it, so keep it the way you'd keep a photo album.
Keep it in two places. Open it once a year.
`
export async function makeCopy(l: Legacy, told: (done: number, of: number) => void): Promise<{ file: Blob; missing: number }> {
  const d = l.doc(), all = [...d.memories.flatMap((m) => m.media), ...(d.person.portrait ? [d.person.portrait] : [])], files: File_[] = []
  let missing = 0
  for (const [i, m] of all.entries()) {
    told(i, all.length)
    try { files.push({ name: `media/${fileOf(m)}`, data: new Uint8Array(await (await l.blob(m)).arrayBuffer()) }) } catch { missing++ }
  }
  told(all.length, all.length)
  const t = (name: string, s: string): File_ => ({ name, data: te.encode(s) })
  return { missing, file: zip([t('Read me first.html', page(d)), t('legacy.json', JSON.stringify(d, null, 2)), t('README.txt', README(d)), ...files]) }
}
export async function readCopy(b: Blob): Promise<{ doc: Doc; media: (m: Media) => Blob | null }> {
  const f = await unzip(b), j = f.get('legacy.json')
  if (!j) throw new Error('That isn’t a copy of a legacy.')
  const doc = JSON.parse(new TextDecoder().decode(j)) as Doc
  if (doc.format !== FORMAT) throw new Error(`That was made by a different version (${String(doc.format).slice(0, 30)}).`)
  return { doc, media: (m) => { const d = f.get(`media/${fileOf(m)}`); return d ? new Blob([d], { type: m.type }) : null } }
}
