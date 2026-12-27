/** Where things are in the room, and where to stand to use them. The numbers match tools/room/room.c. */
import type { Kind } from '../doc/types'
export const B = { SHELL: 0, PHOTOS: 1, STORIES: 2, SONGS: 3, RECORD: 4, VOICES: 5, FILMS: 6, SCREEN: 7, SMALL: 8, CHAIR: 9, LAMP: 10, SHADE: 11, WINDOW: 12, DOOR: 13, PAPER: 14, OTHER: 15 } as const
export type V3 = [number, number, number]
export interface Thing { id: string; name: string; parts: number[]; at: V3; r: number; label: V3; eye?: V3; kinds?: Kind[]; /** When there's nothing in it. */ none?: string }
export const THINGS: Thing[] = [
  { id: 'photos', name: 'Photographs', parts: [B.PHOTOS], at: [0.12, 1.88, -2.13], r: 0.62, label: [0.12, 2.42, -2.13], eye: [0.12, 1.72, -0.62], kinds: ['photo'], none: 'No photographs yet' },
  { id: 'stories', name: 'Stories', parts: [B.STORIES], at: [-1.62, 1.05, -1.95], r: 0.7, label: [-1.62, 2.06, -1.9], eye: [-1.3, 1.45, -0.55], kinds: ['story'], none: 'No stories yet' },
  { id: 'songs', name: 'Songs', parts: [B.SONGS, B.RECORD], at: [1.5, 0.72, -1.88], r: 0.62, label: [1.5, 1.28, -1.95], eye: [1.05, 1.66, -0.42], kinds: ['song'], none: 'No songs yet' },
  { id: 'films', name: 'Films', parts: [B.FILMS, B.SCREEN], at: [1.86, 0.7, -0.62], r: 0.46, label: [1.88, 1.06, -0.62], eye: [0.42, 1.05, -0.95], kinds: ['film'], none: 'No films yet' },
  { id: 'voices', name: 'Voices', parts: [B.VOICES], at: [2.02, 0.7, 0.38], r: 0.3, label: [2.02, 0.93, 0.38], eye: [1.12, 1.28, 0.3], kinds: ['voice'], none: 'Nobody’s rung yet' },
  { id: 'small', name: 'Jokes, sayings, small things', parts: [B.SMALL], at: [-1.72, 0.6, -0.42], r: 0.3, label: [-1.72, 0.8, -0.42], eye: [-1.12, 1.25, 0.42], kinds: ['joke', 'saying', 'detail'], none: 'An empty tin' },
  { id: 'chair', name: 'Sit down', parts: [B.CHAIR], at: [-0.92, 0.55, -0.42], r: 0.5, label: [-0.86, 1.13, -0.5], eye: [-0.84, 1.1, -0.36] },
  { id: 'lamp', name: 'The lamp', parts: [B.LAMP, B.SHADE], at: [-1.72, 1.5, -1.02], r: 0.28, label: [-1.72, 1.78, -1.02] },
  { id: 'window', name: 'The time of day', parts: [B.WINDOW], at: [-2.3, 1.5, -0.25], r: 0.6, label: [-2.28, 2.32, 0.1] },
  { id: 'paper', name: 'Add something', parts: [B.PAPER], at: [-1.98, 0.75, 1.12], r: 0.42, label: [-1.98, 0.9, 1.12] },
  { id: 'door', name: 'Back to the walk', parts: [B.DOOR], at: [2.33, 1.1, 1.3], r: 0.62, label: [2.33, 1.5, 1.05] },
]
/** Six frames: middle across, bottom, wide, high. */
export const FRAMES: [number, number, number, number][] = [[0.1, 1.52, 0.42, 0.31], [-0.32, 1.5, 0.34, 0.44], [0.56, 1.48, 0.36, 0.27], [0.12, 1.89, 0.33, 0.43], [0.55, 1.83, 0.33, 0.43], [-0.32, 2.0, 0.4, 0.29]]
export const WALL = -2.133
/** lamp, sky, sun: how much of each, and what colour. */
export const HOURS: { name: string; lamp: V3; sky: V3; sun: V3; out: V3 }[] = [
  { name: 'Evening', lamp: [1.5, 0.95, 0.52], sky: [0.5, 0.42, 0.46], sun: [3.4, 1.65, 0.66], out: [1, 0.72, 0.5] },
  { name: 'Night', lamp: [1.62, 1.02, 0.56], sky: [0.07, 0.1, 0.2], sun: [0, 0, 0], out: [0.09, 0.13, 0.26] },
  { name: 'Morning', lamp: [0, 0, 0], sky: [1.35, 1.5, 1.6], sun: [2.5, 2.2, 1.75], out: [0.94, 0.98, 1] },
]
