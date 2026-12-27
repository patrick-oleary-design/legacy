# The plan

## What it's for

Remembering people. Not posting, not following, not keeping up. Somebody's niece, in forty years, should be able to meet her great-uncle: hear him, laugh at the thing he always said, and find out that the people who knew him didn't agree about him.

Three things follow, and they settle most arguments:

1. **The person is the subject, never the contributor.** No likes, counts, streaks, notifications or feeds. What one memory gets from another is another memory: "this brings something back".
2. **Many people, one person.** Your mum isn't your brother's mum, quite. Two people can tell the same story differently, side by side, and neither gets corrected.
3. **It has to outlast us.** The app, the company, and phones.

## The two sides

**Making.** Anyone who's been given a link that can add. Eight kinds of thing: a story, a photo, a film, a voice, something they'd say, a joke, a song, and one small thing. You start by choosing what it is, not by filling in a form. If you're stuck, it asks you something small, because nobody can say what someone was like and everybody knows what they had in their tea.

- **Asking somebody.** A link can carry one question. It opens on the question, and they can write or just talk. This is the feature for people who'd never use an app, and probably the most important one here.
- **Who it's for.** Everyone, a circle (Family, Friends, or your own), or only you. It says in words who that is just now. People outside a circle aren't told there's anything there.
- **See it as Mum.** Whoever looks after it can look through anyone's eyes before trusting it.
- **About yourself.** The same thing, with you as the person and different questions.

**Remembering.** Anyone with a link. Walk, Room, Listen and Everything are four ways of seeing one document, and any of them could be thrown away without losing a word.

**Living, or not.** You're asked, and you don't have to say. If somebody's died, their walk ends in the light with the people who remember them, and the dust they're made of goes to those people. If they haven't, or nobody's said, they're still walking.

## Why dust

The brief said that when more people add things, the picture gets more vivid. So that's what happens, literally. It also means that:

- somebody with no photographs is as present as somebody with thousands
- an empty legacy looks like the beginning of something, and not like a broken page
- nothing pretends to be a likeness that isn't one

It comes from Chloe, in dust, in The Quiet Places. This is a new figure, not hers: a skeleton with a gait, so one person can be four, or forty, or eighty-eight.

The room works the same way. The television's only a haze until somebody brings a film. It's points with colours, which is also what a LiDAR scan is, so a scan of somebody's real front room can go in its place. That's where Yore World joins on.

## How it lasts

- **The document knows nothing about screens** (`src/doc/types.ts`, [FORMAT](FORMAT.md)). It says "a joke, and how it ends, from Maureen, about 1971, for Friends". It never says where on a page.
- **Every memory stands alone.** It carries who told it, when, where and in what words, so one can go somewhere else by itself: a watch, a speaker, a headstone, something from 2040.
- **Listen is the test.** If it all works with no screen, it isn't really made of screen.
- **A copy needs nothing from us.** A plain zip: a page any browser opens, the words as JSON, everything else as ordinary files. The example on the front page is one of these, read straight off the disk, so the format's in use every day.
- **More than one keeper.** One person with all the keys is how these things get lost.

## How it's built, and what else it could have been

| Choice | Why | Instead |
| --- | --- | --- |
| A web app that installs | One thing to build, it opens from a link with nothing to download, and old people's phones have browsers | Native apps, later, for the camera roll, share sheet and notifications. They'd read the same document |
| Locked in the browser, before it's sent | "Private" that depends on us behaving isn't. This way we can't look | Ordinary accounts: easier to recover, easier to search, and one leak loses everyone's |
| Links, not accounts | Nobody's gran is making a password. The link is the key | Passkeys, once there's an app to keep them in |
| Cloudflare: a Worker, D1 and KV | Same as The Quiet Places, and free. Media would be better in R2, but that needs a card on file | R2 is a small change: `MEDIA` in `worker/index.ts` |
| Its own points and figure, no 3D library | Small, quick on a phone, and fewer things to rot | Three.js, as in Bull Royd Avenue, if the room needs real surfaces |
| React and Vite | Carried over from the other projects | |

## What it costs

Nothing. It's inside Cloudflare's free plan, which allows about 1 GB of pictures and recordings in all and a thousand uploads a day. If it's ever over, things stop being accepted; nobody gets a bill. Each legacy is held to 250 MB, and one film to 80 MB.

## Not done, in the order it matters

1. **Real families.** Five of them, in the room, with somebody over seventy. Everything below is a guess until then.
2. **What happens to the keys when a keeper dies.** Right now: give somebody else the keys while you can. It needs an executor, a waiting period, and thought.
3. **People who are in it and didn't ask to be.** Somebody living can be the subject of a legacy they've never heard of. Should they be told? Can they stop it?
4. **What a grieving person actually needs in the first month.** Talk to people who know: Cruse, funeral directors, hospices.
5. Bringing in a lot at once: a shoebox of photographs, a WhatsApp chat.
6. Words for recordings, worked out on the device so that they never leave it.
7. Joining to Yore Moments and Yore World: a memory already has a when and a where.
8. A native shell for the App Store and Play. Both charge a fee to be there, so that's when it starts to cost something.
9. The name. Nobody's checked "Yore" for trademarks yet.
