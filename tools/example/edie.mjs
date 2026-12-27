/**
 * Edie Fairweather, who never existed. Marram isn't a place, and nobody in
 * this is anybody. She's here so that what a full legacy feels like can be
 * shown to people without borrowing somebody real to do it.
 *
 *   node tools/example/edie.mjs     writes public/example/legacy.json
 */
import { execFileSync } from 'node:child_process'
import { statSync, writeFileSync } from 'node:fs'
const at = new URL('../../public/example/', import.meta.url).pathname
const TYPES = { webp: 'image/webp', mp3: 'audio/mpeg', mp4: 'video/mp4' }
const media = (file, words) => {
  const [id, ext] = file.split('.'), path = `${at}media/${file}`
  const [s] = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height,duration', '-of', 'json', path]).toString()).streams
  return { id, type: TYPES[ext], name: file, bytes: statSync(path).size, ...(s.width ? { width: s.width, height: s.height } : {}), ...(ext !== 'webp' ? { seconds: Math.round(+s.duration * 10) / 10 } : {}), words, how: 'made' }
}
const ALL = 'everyone', FAMILY = 'family01', FRIENDS = 'friends1'
const ruth = { id: 'teller-ruth', name: 'Ruth', relation: 'her daughter' }, colin = { id: 'teller-colin', name: 'Colin', relation: 'her little brother' }, maureen = { id: 'teller-maureen', name: 'Maureen', relation: 'her friend' }
const tom = { id: 'teller-tom', name: 'Tom', relation: 'her grandson' }, dev = { id: 'teller-dev', name: 'Dev', relation: 'who she taught' }, edie = { id: 'teller-edie', name: 'Edie', relation: 'herself, in 2011' }
let n = 0
const tell = (id, kind, by, as, more) => ({ id, kind, by, ...(as ? { as } : {}), media: [], circles: [ALL], made: `2026-11-${String(1 + Math.floor(n / 2)).padStart(2, '0')}T${10 + (n++ % 2)}:00:00.000Z`, ...more })
const y = (text, from, to = from) => ({ text, from, to })

const memories = [
  tell('beach', 'photo', colin, 'sister', { when: y('The summer of 1938', 1938), where: 'Marram sands', media: [media('beach38.webp', 'A small girl with a bucket walking out across a very wide, empty beach. Her footprints lead back out of the picture.')], text: 'The day the tide went out further than anybody had seen. She went after it. Dad had to go and get her.' }),
  tell('gaps', 'story', colin, 'sister', { title: 'Eleven dead keys', when: y('About 1940', 1940), where: 'Over the chandler’s shop', text: 'We had a piano with eleven dead keys. It came from the chapel for the price of taking it away.\n\nMost people would have minded. Edie learned to play round the gaps. She was ten before she sat down at one that worked, and she cried, and Mum thought it was because she was happy.\n\nIt wasn’t. She said there were too many notes in it.' }),
  tell('dads-bike', 'detail', colin, 'sister', { when: y('When she was nine', 1940), text: 'She could tell our dad’s bike from next door’s, upstairs, with her head under a pillow.' }),
  tell('pell', 'voice', edie, 'teacher', { title: 'What does it want?', when: y('1948, at Harkness’s', 1948), asked: 'Who taught you the thing you’re best at?', media: [media('edie.mp3', 'Mister Pell. He was blind in one eye, and he only had the one coat. He’d hit a note, and he’d never say, what’s wrong with it. He’d say, what does it want? And you had to stand there until you knew.')] }),
  tell('works', 'photo', ruth, 'mother', { when: y('1949', 1949), where: 'Harkness & Sons, pianos', media: [media('works49.webp', 'A long workshop with tall windows and a row of upright pianos with their fronts off. A young woman is walking past them.')], text: 'The only girl in the building. She’d put Eddie on the form.' }),
  tell('bike', 'photo', maureen, 'friend', { when: y('1956', 1956), where: 'Outside the chapel at Thorsby End', media: [media('bike56.webp', 'A black bicycle with a leather tool bag strapped on the back, leaning on a stone wall under an arched window.')], text: 'Forty miles on a good day, with thirty pounds of tools. She said the hills kept her hands warm.' }),
  tell('sea-colin', 'story', colin, 'sister', { title: 'The piano that went to sea', when: y('1958', 1958), where: 'The Regatta Ballroom', text: 'They were shutting the Regatta, and the council were going to break up the grand for the wood.\n\nEdie got six fishermen to carry it down the slipway. They lashed it across two herring boats and took it round the headland to the chapel on the evening tide. It lost a leg on the way.\n\nShe tuned it that night by a storm lamp, and it was played on the Sunday.' }),
  tell('sea-maureen', 'story', maureen, 'friend', { title: 'It was four fishermen and me', after: 'sea-colin', when: y('1958', 1958), text: 'And it was one boat. And it never lost a leg: she’d sawn it off herself, on the slipway, because it wouldn’t go under the rail.\n\nShe made me promise not to tell Colin.\n\nWell.' }),
  tell('cine', 'film', ruth, 'mother', { title: 'Eleven seconds', when: y('August 1963', 1963), where: 'Marram sands', media: [media('cine63.mp4', 'Silent colour cine film. A woman in a green dress and a yellow headscarf walks along the edge of the sea, stops, waves at whoever’s filming, and walks on.')], text: 'It’s all there is of her moving. Dad thought film was for scenery.' }),
  tell('windbreak', 'photo', ruth, 'mother', { when: y('August 1963', 1963), where: 'Marram sands', media: [media('wind63.webp', 'A family of four from behind, sat on a tartan rug by a striped windbreak: a man, a woman in a yellow headscarf, and two children.')], text: 'Same day. The small one in the orange is me, not talking to anybody.' }),
  tell('drainpipe', 'voice', maureen, 'friend', { title: 'B flat', when: y('Any wet day in the sixties', 1965, 1969), media: [media('maureen.mp3', 'Well, I’ll tell you what she was like. We’d be halfway down the front, in the pouring rain, and she’d stop. And she’d say, listen. And it’d be a drainpipe. B flat, she’d say. That’s a lovely B flat.')] }),
  tell('gatepost', 'joke', maureen, 'friend', { title: 'Don’t tell Ruth', when: y('1971', 1971), circles: [FRIENDS], text: 'You know the dent in the van that she told Ruth was a bollard?', more: 'It was the vicar’s gatepost. Twice. The same gatepost, on the way in and on the way out.' }),
  tell('inside', 'photo', ruth, 'mother', { when: y('The school holidays, 1974', 1974), media: [media('inside74.webp', 'The inside of an upright piano by torchlight: strings, a row of felt hammers with one coming forward, and a wooden-handled tuning lever.')], text: 'I held the torch. If I moved it, she’d wait. She never once said keep still.' }),
  tell('winter', 'story', ruth, 'mother', { title: 'The winter after Dad', when: y('1979', 1979), circles: [FAMILY], text: 'She didn’t tune anything from October to March. She said people’s pianos could wait, and they did.\n\nThen one morning I came down and she had the front off ours. It was still dark. She didn’t turn round. She said, “Your father’s let this go.”' }),
  tell('sea', 'photo', maureen, 'friend', { when: y('1987', 1987), where: 'Marram, seven in the morning', media: [media('sea87.webp', 'A woman in a white swimming cap walking through shallow water at sunrise.')], text: 'Every day from March to December. January and February she called showing off.' }),
  tell('kettle', 'story', dev, 'teacher', { title: 'She taught me by leaving the room', when: y('2003', 2003), where: 'Her front room', text: 'I was seventeen, and I’d been thrown off two courses. She put the lever in my hand, hit the A, and went to put the kettle on.\n\nI’d turn it, and from the kitchen she’d shout “no”. Or she’d shout nothing. It was four months before she shouted “there”.\n\nI’ve got a certificate somewhere. That’s the one I’d save.' }),
  tell('missing', 'photo', tom, 'grandmother', { when: y('2004', 2004), where: 'Her piano', media: [media('keys04.webp', 'Piano keys close up. One of them has lost its ivory and is bare wood.')], text: 'I pulled the ivory off when I was three. She never got it mended. She said now she could find middle C in the dark.' }),
  tell('sunday', 'voice', tom, 'grandmother', { title: 'Six o’clock on a Sunday', when: y('2010, or so', 2010), media: [media('tom.mp3', 'She used to ring me on a Sunday, about six. And she never said hello. She’d just play one note down the phone, over and over. And then she’d go: is that flat, or is it me?')] }),
  tell('forks', 'photo', dev, 'teacher', { when: y('2012', 2012), media: [media('sill12.webp', 'A kitchen windowsill in the rain, with a jam jar full of tuning forks and a red mug of tea.')], text: 'She kept them like cutlery. When she stopped working she gave me the A, and said the rest were only opinions.' }),
  tell('bench', 'photo', tom, 'grandmother', { when: y('October 2018', 2018), where: 'The sea wall', media: [media('bench18.webp', 'An old woman in a bright red coat, from behind, on a bench facing a wide calm sea.')], text: 'I asked her what she was listening to. She said, “All of it.”' }),
  tell('coat', 'photo', ruth, 'mother', { when: y('The spring after', 2020), where: 'Her hall', media: [media('coat19.webp', 'A red coat hanging on its own in a sunlit hallway, with a walking stick beside it.')], text: 'It’s still up. Nobody’s said anything.' }),
  tell('still-going', 'story', dev, 'teacher', { title: 'Still going round', when: y('Last month', 2026), text: 'I’ve got nine hundred pianos now. When I finish one I play her tune, to see if it’s telling the truth.\n\nLast month a woman came through from the kitchen with a tea towel in her hand. She said, “My mother’s tuner used to play that.”\n\nShe’d never known her name. I told her.' }),

  tell('drifted', 'saying', ruth, 'mother', { text: 'It isn’t broken. It’s only drifted.', more: 'About pianos, mostly.' }),
  tell('lift', 'joke', tom, 'grandmother', { title: 'Every single time she got in a lift', text: 'What do you get if you drop a piano down a mine shaft?', more: 'A flat miner.' }),
  tell('tune', 'song', ruth, 'mother', { title: 'It hasn’t got a name', more: 'Edie Fairweather', media: [media('tune.mp3', 'A slow, plain tune in three-four, on an old upright piano.')], text: 'She played it at the end of every job. We thought it was a hymn. After the funeral we asked everybody, and it isn’t anything. She’d made it up.' }),
  tell('sugar', 'detail', tom, 'grandmother', { text: 'Two sugars, stirred four times. If she stirred it five, something was up.' }),
  tell('sit-down', 'saying', colin, 'sister', { text: 'You can hear a liar sit down.', more: 'She was never wrong about it either.' }),
  tell('pockets', 'detail', maureen, 'friend', { asked: 'What was always in her pockets?', text: 'A wedge of red felt, a pencil, and a boiled sweet she’d deny.' }),
]
const doc = {
  format: 'yore-legacy/1', saved: '2026-12-27T12:00:00.000Z',
  person: { name: 'Edie', full: 'Edie Fairweather', they: 'she', life: 'passed', born: y('1931', 1931), died: y('2019', 2019), roles: ['mother', 'sister', 'grandmother', 'friend', 'teacher'], line: 'She tuned every piano between Marram and the moor, and could tell you which ones were lying.', shape: { hair: 'bob', coat: true }, invented: true },
  circles: [{ id: ALL, name: 'Everyone with a link' }, { id: FAMILY, name: 'Family' }, { id: FRIENDS, name: 'Friends' }],
  memories,
  questions: [
    { id: 'q-chapel', text: 'Does anybody know what became of the chapel piano?', by: ruth, circles: [ALL], made: '2026-11-20T10:00:00.000Z' },
    { id: 'q-ep', text: 'There’s “E.P.” scratched inside the lid of her tool box. Who was that?', by: tom, circles: [ALL], made: '2026-11-22T10:00:00.000Z' },
  ],
}
writeFileSync(`${at}legacy.json`, `${JSON.stringify(doc, null, 1)}\n`)
console.log(memories.length, 'memories')
