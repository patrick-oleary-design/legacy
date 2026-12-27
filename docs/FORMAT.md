# The format: `yore-legacy/1`

What a legacy is, written down so that somebody can read one in fifty years without this app. `src/doc/types.ts` says the same thing to the computer.

A copy is a zip that hasn't been squashed (every file in it is stored as it is):

```
Read me first.html    everything, in any browser. No scripts, nothing fetched
legacy.json           everything, for software. UTF-8
README.txt            what this is
media/<id>.<ext>      pictures, films and recordings, as ordinary files
```

## `legacy.json`

| | |
| --- | --- |
| `format` | `yore-legacy/1` |
| `saved` | When the copy was made (ISO 8601) |
| `person` | Who it's about |
| `circles` | `[{ id, name }]`. `everyone` is everybody with a link |
| `memories` | A list. Each one makes sense by itself |
| `questions` | Asked, and not answered yet: `[{ id, text, by, circles, made }]` |

### A person

`name`, `full`, `they` (he, she, they), `life` (living, passed, unsaid), `born`, `died`, `roles` (who they were to people: "uncle"), `line` (a sentence that couldn't be about anybody else), `self` (they're telling it themselves), `portrait` (media), `shape` (how you'd know them from across the road), `invented`.

### A memory

| | |
| --- | --- |
| `id` | Random |
| `kind` | `story` `photo` `film` `voice` `saying` `joke` `song` `detail` |
| `title`, `text` | |
| `more` | What comes after a pause: how a joke ends. Or who a song's by, or when you'd hear a saying |
| `media` | `[{ id, type, name, bytes, width, height, seconds, words, how }]`. `words` is for whoever can't see or hear it. `how` is `captured` (it was there) or `made` (somebody drew it, or a machine did) |
| `when` | `{ text, from, to }`. `text` is what they said, always kept: "the summer of '76". The years are only for sorting |
| `where` | In words |
| `as` | Who they were in it: one of the person's `roles` |
| `by` | `{ id, name, relation }`, whole, in every memory |
| `after` | The id of the memory that brought this one back |
| `asked` | The question it answers |
| `circles` | Who it's for. Empty: only whoever told it |
| `made`, `changed` | ISO 8601 |

## Rules for whoever changes this

1. It says what things are, never how they look. No colours, positions, pages or sizes on a screen.
2. A memory taken out by itself still makes sense.
3. Keep what people said. Work things out from it again each time; don't write the working-out back.
4. Something you don't recognise is kept, not dropped.
5. If a reader of version 1 would get it wrong, it's version 2.
