/**
 * What a legacy is made of. This is the part that has to last, so it says what
 * things are and never how they look: no positions, colours, pages or screens.
 * Every way of seeing it (src/lenses) is made from this and nothing else.
 *
 * Written out in full in docs/FORMAT.md. Change one, change the other.
 */
export const FORMAT = 'yore-legacy/1'

/** Memories are vague about time, and that's kept: `text` is what was said, and the years are only for putting things in order. */
export interface When { text: string; from?: number; to?: number }

export interface Media {
  id: string
  /** picture, sound, film */
  type: string
  name: string
  bytes: number
  width?: number
  height?: number
  seconds?: number
  /** What's in it, for someone who can't see or hear it: a description, or the words that are said. */
  words?: string
  /** `captured`: it was there. `made`: somebody drew it, or a machine did. The two never look alike. */
  how: 'captured' | 'made'
}

export const KINDS = ['story', 'photo', 'film', 'voice', 'saying', 'joke', 'song', 'detail'] as const
export type Kind = (typeof KINDS)[number]

/** Whoever told it goes with it, so that one memory on its own still says whose it is. */
export interface Teller { id: string; name: string; /** To the person: "his niece". */ relation: string }

export interface Memory {
  id: string
  kind: Kind
  title?: string
  text?: string
  /** What comes after a pause: the end of a joke. Or who a song's by. */
  more?: string
  media: Media[]
  when?: When
  where?: string
  /** Who they were in it: "brother". One of the person's `roles`. */
  as?: string
  by: Teller
  /** The memory that brought this one back. */
  after?: string
  /** The question it answers, in words. */
  asked?: string
  /** Who it's for: circle ids. None: only whoever told it. */
  circles: string[]
  made: string
  changed?: string
}

export interface Question { id: string; text: string; by: Teller; circles: string[]; made: string }

/** How they'd look from across the road. */
export interface Shape { coat?: boolean; skirt?: boolean; hat?: boolean; stick?: boolean; hair?: 'short' | 'bob' | 'long' | 'none'; build?: number }

export interface Person {
  name: string
  /** Their whole name, if it's different. */
  full?: string
  /** Nobody has to say. */
  life: 'living' | 'passed' | 'unsaid'
  /** They're telling it themselves. */
  self?: boolean
  born?: When
  died?: When
  /** Who they were to people: "uncle", "brother". */
  roles: string[]
  /** A sentence that couldn't be about anybody else. */
  line?: string
  /** he, she, they */
  they: 'he' | 'she' | 'they'
  portrait?: Media
  shape?: Shape
  /** Words that aren't theirs: an invented person, for showing how this works. */
  invented?: boolean
}

export interface Circle { id: string; name: string }

/** The whole of it, as it's kept in a copy. */
export interface Doc { format: typeof FORMAT; saved: string; person: Person; circles: Circle[]; memories: Memory[]; questions: Question[] }
