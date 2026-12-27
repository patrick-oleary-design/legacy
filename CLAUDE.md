# Yore Legacy: notes for Claude

A private place to remember somebody, made by the people who knew them. The first Yore project. Patrick is the creative director; Claude is technical partner and lead developer. Read `docs/PLAN.md` before changing what it is, `docs/PRIVACY.md` before touching anything to do with who can see what, and `docs/FORMAT.md` before changing `src/doc/types.ts`.

## Never

- **Never make up anything about a real person.** Not a memory, a date, a likely detail or a placeholder. If it isn't known, it's blank, or it's a question. Only Edie is invented, and it says so.
- Never commit real memories, names, links or photographs. The repository is public.
- Never let anything readable reach the store, or its logs. No analytics.
- Never assume somebody's died. `life` can be `unsaid`, and then nothing hints at it.
- Never add likes, counts of attention, streaks, or anything that makes people come back for the app's sake.

## Conventions

- `src/doc` knows nothing about screens. Every lens is made from it, and can be thrown away.
- Colours are `--page`, `--ink` and `--lit` on the root, changed together by `paint()`. A walk goes through `HOURS` in `src/lenses/light.ts`, from night to morning.
- More memories, more grains: `grainsFor` in `src/dust/figure.ts`. It's the main idea, so use it wherever a person's shown.
- The words are plain and short, and sound like someone talking. No "loved one", "passed over", "cherish" or "journey".
- Body text is Atkinson Hyperlegible because a lot of people using this will be over seventy. Things to press are at least 44 pixels.
- The room's numbers are in both `tools/room/room.c` and `src/room/scene.ts`. After changing the first, build and run it (the command's at the top of the file).
- Changing the database: a new file in `migrations`, and apply it to the live one too.

## Before saying it works

`npm test`, `npm run test:journey`, and look at it at 390 and 1440 wide.
