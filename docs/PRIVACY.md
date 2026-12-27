# Privacy

It starts from the principle set for Bull Royd Avenue: people should feel secure putting in something sensitive, and stay in control of it. Here that's done with locks, so that it doesn't rest on anybody's good behaviour, ours included.

## How the locks work

- Everything is locked on the device it's made on (AES-256-GCM), before it's sent. The store holds boxes it can't open.
- **A link is the key.** It ends in `#k=` and a secret. Browsers never send what's after a `#`, so the store never sees it. As soon as it's read it's taken out of the address bar.
- **A circle is a key too.** Each link opens only the circles it's for. The store also refuses to hand over what isn't for you, so there are two locks on everything.
- **"Only me" means it.** Keepers can't open those, and aren't told they exist.
- Photographs are redrawn on the way in, which leaves out where they were taken and on what. Films have their location blanked.
- No analytics, cookies, fonts or scripts from anywhere else. The page isn't allowed to talk to another site.
- Listen only uses voices that live on your device. Some browsers send text away to be spoken; those voices are never used.

`npm test` checks all of this against a real store, including reading its files to see that nothing legible is in them.

## What the store does know

How many legacies there are; how many boxes are in each, how big, and when they came; which box belongs to which link and which circles, as random ids with no names; and when each link was last opened. Cloudflare, like any host, sees the internet address of whoever's visiting.

## What to be honest about

1. **Lose every link and it's gone.** Nobody can reset it, because nobody else has the key. Hence the copies, and a second keeper.
2. **Whoever has a link has what it opens.** Forwarded, it still works. Give each person their own, and close it if it travels.
3. **You can't make somebody unsee something.** Closing a link stops them getting anything from then on.
4. **A keeper can read everything except "only me".** It says so where you choose.
5. **A copy isn't locked.** That's the point of it. Keep it like a photo album.
6. **You're trusting the page.** Whoever can change this site's code could change it to give away keys. That's true of every web app, and a reason for an app-store version, where the code's signed and stays put.
7. **It hasn't been looked at by a security professional.** It should be, before families who don't know us put anything in it.

## Still to work out

- UK GDPR: we hold it but can't read it. Who's the controller? What does deleting mean when several people added things about one person? People who've died aren't covered, and the living people in their stories are. This needs a professional.
- Consent, for living people who are the subject of one.
- Children in photographs.

## In this repository

It's public. Nobody real is in it: no memories, names or photographs, and the `.gitignore` keeps copies out. Edie and everyone who talks about her are invented.
