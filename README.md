# Yore Legacy

A private place to keep somebody: what they said, how they sounded, the photo everybody's got a different story about. The people who knew them put it in, and it's only for the people they give it to.

The first Yore project. A working prototype, as a web app that installs on a phone.

**Live:** https://yore-legacy.design-patrickoleary.workers.dev (built by Cloudflare from `main`; see STATUS for the one switch that makes it automatic)

Start with Edie, who's on the front page. She's invented, so there's a full one to look at without borrowing anybody real.

## The idea

Somebody is made of what other people remember. So here they're made of dust, and every memory brings some more of it. With nothing said about them there's hardly anyone there. With thirty memories from six people, there they are.

| | |
| --- | --- |
| **Walk** | A life as a line, left to right, from before it's light to when it's all light. They walk it with you, and if we know when they were born they grow up on the way |
| **Room** | A front room where everything holds something: records are songs, the telephone's voices, the television's films, the tin is jokes |
| **Listen** | The same memories with nothing to look at |
| **Everything** | The same memories, plainly, to find something |
| **Look after it** | Who's here, what's been asked, and taking a copy |

## Run it

Needs [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev        # http://localhost:8787, with a store of its own on your computer
```

| Script | What it does |
| --- | --- |
| `npm test` | Who can see what, against a real store. If one fails, nothing ships |
| `npm run test:journey` | The whole way through in a browser, as three people (needs Playwright) |
| `npm run build` | Checks the types and builds the site |

To begin a new legacy on your own copy, make up a long random key, put its SHA-256 in `FOUNDER` in `wrangler.jsonc`, and open `/#begin=` followed by the key.

## Where things are

```
src/doc       What a legacy is made of, and nothing about how it looks. Start here
src/safe      Locks and keys, and the store seen from the browser
src/dust      The person: a skeleton, a gait, and grains
src/lenses    The ways of seeing it: walk, listen, everything, one memory
src/room      The room: points, and what they belong to
src/make      Putting things in, and looking after them
worker        The store. It can't open anything it holds
tools         Where the room, the example and the icons come from
docs          PLAN: what this is for, and why it's like this. FORMAT, PRIVACY
```

Typefaces: [Brygada 1918](https://fonts.google.com/specimen/Brygada+1918), drawn in Poland in 1918, lost, and found again, and [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/), made for people who don't see well. Both SIL Open Font License. The voices in the example are [Kokoro](https://github.com/hexgrad/kokoro) (Apache 2.0).
