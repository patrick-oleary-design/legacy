/**
 * The whole way through, in a real browser, as three people: someone begins a
 * legacy, a friend adds to it, and a parent reads it and never knows about the joke.
 *
 *   npm run build && PLAYWRIGHT=… CHROME=… node tests/journey.mjs [folder for pictures]
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs'
import { FOUNDER, startStore } from './_store.mjs'
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright'), shots = process.argv[2]
if (shots) mkdirSync(shots, { recursive: true })
const store = await startStore(8795), dir = mkdtempSync('/tmp/yore-j-'), wrong = []
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const person = async (name, phone) => {
  const c = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1360, height: 820 }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone, permissions: ['microphone'], acceptDownloads: true }), p = await c.newPage()
  p.setDefaultTimeout(9000)
  p.on('pageerror', (e) => wrong.push(`${name}: ${e.message}`)); p.on('console', (m) => m.type() === 'error' && wrong.push(`${name}: ${m.text()}`))
  // (whatever's on top)
  const press = async (n, i = 0) => { const top = p.locator('.sheet').last(); await ((await top.count()) ? top : p).getByRole('button', { name: n }).nth(i).click() }, fill = (l, t) => p.getByLabel(l, { exact: false }).first().fill(t), sees = (t) => p.getByText(t).first().waitFor({ timeout: 9000 }), shot = async (n) => shots && p.screenshot({ path: `${shots}/${n}.jpg`, type: 'jpeg', quality: 80 })
  return { p, c, press, fill, sees, shot, everything: async () => { await p.evaluate(() => (location.hash = location.hash.replace(/\/\w+$/, '/all'))); await p.getByRole('heading', { name: 'Everything' }).waitFor(); await p.waitForTimeout(500); return p.locator('main').innerText() } }
}
try {
  // Someone begins
  const kim = await person('Kim')
  await kim.p.goto(`${store.base}/#begin=${FOUNDER}`)
  await kim.fill('What do people call them?', 'Sol');
  assert.ok(!kim.p.url().includes(FOUNDER), 'the key doesn’t stay in the address')
  await kim.p.getByLabel('he', { exact: true }).check(); await kim.p.getByLabel('uncle', { exact: true }).check(); await kim.p.getByLabel('friend', { exact: true }).check()
  await kim.fill('Your name', 'Kim'); await kim.fill('And who are you to Sol?', 'his niece'); await kim.shot('1-begin')
  await kim.press('Begin'); await kim.sees('Sol’s begun.')
  const own = await kim.p.getByLabel('Your own link').inputValue()
  await kim.press('I’ve kept it'); await kim.sees('Walk with Sol'); await kim.p.waitForTimeout(2500); await kim.shot('2-just-begun')
  assert.ok(!kim.p.url().includes(own.split('=')[1]))

  // A photograph that knows where it was taken
  execFileSync('python3', ['-c', `
from PIL import Image
im=Image.new('RGB',(3200,2400),(180,120,90)); e=im.getexif(); g=e.get_ifd(0x8825); g[1]='N'; g[2]=(53.0,47.0,41.0); g[3]='W'; g[4]=(1.0,47.0,30.0); e[0x010F]='FINDMECAMERA'; im.save('${dir}/p.jpg',exif=e)`])
  assert.ok(readFileSync(`${dir}/p.jpg`).includes('FINDMECAMERA'))
  await kim.press('Add', 0); await kim.press(/^A photo/)
  await kim.p.locator('input[type=file]').setInputFiles(`${dir}/p.jpg`); await kim.p.getByAltText('The one you chose').waitFor()
  await kim.fill('What’s going on in it?', 'Him by the garage'); await kim.fill('When was it?', 'the summer of ’84'); await kim.sees('That goes at 1984.'); await kim.p.getByLabel('Uncle', { exact: true }).check(); await kim.shot('3-photo')
  await kim.press('Add this photo'); await kim.sees('There’s a bit more of Sol now.'); await kim.p.waitForTimeout(900); await kim.shot('4-added')

  // A joke that isn't for everybody
  await kim.press('Add something else'); await kim.press(/^A joke/); await kim.fill('How it starts', 'What did he say to the bishop?'); await kim.fill('How it ends', 'Mind the paint.')
  await kim.p.getByLabel('Friends').check(); await kim.sees('Nobody else has a link yet'); await kim.shot('5-who-for')
  await kim.press('Add this joke'); await kim.sees('Only Friends can see it.'); await kim.press('Close')

  // Something out loud
  await kim.press('Add', 0); await kim.press(/^Say it out loud/); await kim.press('Start recording'); await kim.p.waitForTimeout(2600); await kim.press('Stop recording'); await kim.sees('Do it again')
  await kim.fill('What’s said', 'He whistled'); await kim.press('Add this recording'); await kim.sees('There’s a bit more of Sol now.'); await kim.press('Close')

  // Links for two people, one of them with a question
  const invite = async (name, circle, q) => { await kim.press('Look after it'); await kim.press('Invite someone'); await kim.fill('Who’s it for?', name); await kim.p.getByLabel(circle, { exact: true }).last().check(); if (q) await kim.fill('Ask them something', q); await kim.press('Make the link'); await kim.sees(`Here’s ${name}’s link`); const u = await kim.p.getByLabel('The link').inputValue(); await kim.press('Done'); return u }
  const mumLink = await invite('Mum', 'Family'), mateLink = await invite('Raf', 'Friends', 'What was he like in the van?')
  await kim.p.waitForTimeout(800); await kim.shot('6-people')

  // His mate, on a phone, opens it on the question
  const raf = await person('Raf', true)
  await raf.p.goto(mateLink); await raf.sees('What was he like in the van?'); await raf.shot('7-asked')
  await raf.press('I can answer that'); await raf.fill('Your name', 'Raf'); await raf.fill('And who are you to Sol?', 'his mate from work'); await raf.press('That’s me')
  await raf.press(/^Write it down/); await raf.fill('What happened?', 'He sang. He only knew the one song.'); await raf.shot('8-answer'); await raf.press('Add this story'); await raf.sees('There’s a bit more of Sol now.'); await raf.press('See it'); await raf.sees('He only knew the one song'); await raf.press('Back')
  const rafs = await raf.everything()
  for (const t of ['Him by the garage', 'the bishop', 'one song']) assert.ok(rafs.includes(t), `Raf sees “${t}”`)

  // His mum
  const mum = await person('Mum', true)
  await mum.p.goto(mumLink); await mum.sees('Walk with Sol')
  const mums = await mum.everything()
  assert.ok(mums.includes('Him by the garage') && mums.includes('one song')); assert.ok(!/bishop|joke/i.test(mums), 'Mum isn’t shown the joke, or told there is one')
  await mum.p.locator('.cards button').first().click(); await mum.p.locator('.viewer img').waitFor(); await mum.p.waitForTimeout(600); await mum.shot('9-mum')
  const bytes = await mum.p.evaluate(async () => { const u = document.querySelector('.viewer img').src, i = document.querySelector('.viewer img'); const c = document.createElement('canvas'); c.width = 4; c.height = 4; c.getContext('2d').drawImage(i, 0, 0, 4, 4); return [u.startsWith('blob:'), i.naturalWidth, [...c.getContext('2d').getImageData(1, 1, 1, 1).data]] })
  assert.equal(bytes[1], 2600); assert.ok(Math.abs(bytes[2][0] - 180) < 6)
  await mum.press('Back')

  // Back at Kim's: what Raf said is there, and she can see it the way Mum does
  await kim.p.reload(); await kim.p.waitForTimeout(1200)
  const kims = await kim.everything(); assert.ok(kims.includes('one song') && kims.includes('bishop'))
  await kim.press('Look after it'); await kim.press(/^Change$/, 1); await kim.press(/^See it as Mum/); await kim.sees('This is what Mum sees')
  assert.ok(!(await kim.everything()).includes('bishop')); await kim.shot('10-as-mum'); await kim.press('Stop')

  // A copy, without the camera's notes in it
  const [d] = await Promise.all([kim.p.waitForEvent('download'), kim.press('Take a copy')]); await d.saveAs(`${dir}/c.zip`)
  const names = execFileSync('python3', ['-c', `import zipfile; z=zipfile.ZipFile('${dir}/c.zip'); print('|'.join(z.namelist())); print(any(b'FINDMECAMERA' in z.read(n) for n in z.namelist()))`]).toString()
  assert.match(names, /Read me first\.html\|legacy\.json\|README\.txt\|media\//); assert.match(names, /False/)

  // Another phone, with her own link; and then Mum's is closed
  const again = await person('Kim again', true); await again.p.goto(own); await again.sees('Walk with Sol'); assert.ok((await again.everything()).includes('bishop'))
  await kim.press(/^Change$/, 1); await kim.press('Close this link'); await kim.press('Yes, do that'); await kim.p.waitForTimeout(800)
  await mum.p.reload(); await mum.sees('has been closed')
  // The room, with only some things in it
  await kim.p.evaluate(() => (location.hash = location.hash.replace(/\/\w+$/, '/room'))); await kim.p.waitForTimeout(9000); await kim.shot('11-room')
  const real = wrong.filter((w) => !/401|Failed to load resource/.test(w)); assert.deepEqual(real, [])
  console.log('All the way through, and only the right people saw what they should.')
} finally { await b.close(); store.stop() }
