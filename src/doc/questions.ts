/** Things to ask. Small ones do better than big ones: nobody can say what someone was like, and everybody knows what they had in their tea. */
import type { Person } from './types'
import { words } from './chapters'
export interface Prompt { id: string; text: string; /** The kind it usually brings back. */ kind?: 'story' | 'saying' | 'joke' | 'detail' | 'song' | 'photo' | 'voice' }
export function prompts(p: Person): { small: Prompt[]; people: Prompt[]; big: Prompt[] } {
  if (p.self) return {
    small: [
      { id: 's1', text: 'What’s always in your pockets?', kind: 'detail' }, { id: 's2', text: 'What do you say so often that people do impressions of it?', kind: 'saying' }, { id: 's3', text: 'What song do you turn up?', kind: 'song' },
      { id: 's4', text: 'What’s the best thing you cook?', kind: 'detail' }, { id: 's5', text: 'Which joke have you told the most times?', kind: 'joke' }, { id: 's6', text: 'What does your ordinary Tuesday look like?', kind: 'story' },
    ],
    people: [
      { id: 's7', text: 'Who taught you the thing you’re best at?', kind: 'story' }, { id: 's8', text: 'Who do you wish everyone could have met?', kind: 'story' }, { id: 's9', text: 'Who have you never properly thanked?', kind: 'story' },
    ],
    big: [
      { id: 's10', text: 'What do you know now that you’d tell yourself at twenty?', kind: 'story' }, { id: 's11', text: 'When were you happiest? Where were you standing?', kind: 'story' }, { id: 's12', text: 'What did you nearly do instead?', kind: 'story' }, { id: 's13', text: 'What would you like to be remembered for? What would you rather was forgotten?', kind: 'story' },
    ],
  }
  const n = p.name, past = p.life === 'passed', s = p.they !== 'they', w = words(p)
  const did = past ? 'did' : s ? 'does' : 'do', was = past ? 'was' : 'is', v = (a: string, b: string, c: string) => (past ? a : s ? b : c)
  return {
    small: [
      { id: 'pocket', text: `What ${was} always in ${n}’s pockets?`, kind: 'detail' }, { id: 'say', text: `What ${past ? 'did' : 'does'} ${n} say so often that you can hear it?`, kind: 'saying' }, { id: 'tea', text: `How ${did} ${w.they} take ${w.their} tea?`, kind: 'detail' },
      { id: 'song', text: `Which song ${v('was', 'is', 'is')} ${n}’s?`, kind: 'song' }, { id: 'joke', text: `Which joke ${did} ${w.they} tell every time?`, kind: 'joke' }, { id: 'hands', text: `What ${v('could', 'can', 'can')} ${w.they} do with ${w.their} hands?`, kind: 'detail' },
      { id: 'photo', text: `Which photo of ${w.them} is most like ${w.them}?`, kind: 'photo' }, { id: 'road', text: `How would you know it was ${w.them} from across the road?`, kind: 'detail' },
    ],
    people: [
      ...p.roles.map((r) => ({ id: `as-${r}`, text: `What ${was} ${n} like as ${/^[aeiou]/i.test(r) ? 'an' : 'a'} ${r}?`, kind: 'story' as const })),
      { id: 'met', text: `Where were you when you first met ${w.them}?`, kind: 'story' }, { id: 'learn', text: `What do you do now that you got from ${w.them}?`, kind: 'story' }, { id: 'row', text: `What did the two of you argue about?`, kind: 'story' },
    ],
    big: [
      { id: 'grand', text: past ? `What should somebody who never met ${w.them} know first?` : `What should somebody know before they meet ${w.them}?`, kind: 'story' }, { id: 'proud', text: `What ${v('was', 'is', 'are')} ${w.they} proud of, and ${v('did', 'does', 'do')} ${w.they} ever say so?`, kind: 'story' }, { id: 'brave', text: `When did you see ${w.them} be brave?`, kind: 'story' }, { id: 'day', text: past ? `If you could have one more ordinary day with ${w.them}, what would you do?` : `What’s an ordinary day with ${w.them} like?`, kind: 'story' }, { id: 'keep', text: past ? `What of ${w.their} things would you keep?` : `What of ${w.their} things couldn’t belong to anybody else?`, kind: 'photo' },
    ],
  }
}
