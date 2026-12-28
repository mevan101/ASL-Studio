// Every line the app can say. `npx tsx scripts/voice-lines.ts` prints them for scripts/voice.py;
// tests/voice.test.ts checks that each one is recorded and that nothing is missing.
import { AN, PARTS, placeName } from '../src/core/grade'
import { LETTERS } from '../src/core/letters'
import { SHAPE_LIST } from '../src/core/shapes'
import { voiceFile } from '../src/core/voice'
import { CHAT_LINES } from '../src/data/chat'
import { SENTENCES } from '../src/data/course'
import { ASKS, FACES } from '../src/data/exercises'
import { ENGLISH, IDIOMS } from '../src/data/idioms'
import { ALL_LESSONS } from '../src/data/paths'
import { said, SIGN_LIST } from '../src/data/signs'
import { QUESTS } from '../src/data/quests'
import { ASKED } from '../src/data/replies'
import { STORIES } from '../src/data/stories'
import { PHRASES } from '../src/data/talk'

const FINGERS = ['index finger', 'middle finger', 'ring finger', 'pinky']
const hints = [
  'Raise your hands so the camera can see them', 'This sign needs both hands', 'Bring your other hand in too',
  'Hold it there', 'Looking good, keep going', 'Keep the circle going, a bit bigger',
  ...FINGERS.flatMap((f) => [`Curl your ${f} more`, `Straighten your ${f}`]),
  ...SHAPE_LIST.flatMap((s) => (s.see.meets === undefined ? [] : [`Touch your thumb to your ${FINGERS[s.see.meets]}`])),
  ...[...LETTERS].map((l) => `I see ${AN.includes(l) ? 'an' : 'a'} ${l}`),
  'Move your thumb out to the side', 'Bring your thumb across your palm', 'Adjust your thumb', 'Open a gap between your thumb and fingers',
  'Spread your index and middle fingers', 'Keep your fingers together', 'Cross your middle finger over your index',
  ...['up', 'down', 'away from you', 'towards you', 'to your left', 'to your right'].flatMap((d) => [`Turn your palm to face ${d}`, `Point your hand ${d}`]),
  ...['higher', 'lower', 'to your left', 'to your right'].map((d) => `Move your hand a little ${d}`),
  ...['up', 'down', 'to your left', 'to your right', 'forward', 'back towards you'].map((d) => `Now move your hand ${d}`),
  ...SIGN_LIST.flatMap((s) => s.keys.filter((k) => !k.loc.startsWith('other:')).map((k) => `Bring your ${PARTS[k.part]} to ${placeName(k.loc)}`)),
]
const all = [
  'Sound is on', 'Move your hand up to your chin',
  ...SIGN_LIST.map(said),
  ...Object.values(SENTENCES).map((s) => s.en),
  ...IDIOMS.map((s) => s.en),
  ...ENGLISH.flatMap((s) => [s.en, s.means]),
  ...FACES.map((s) => s.en),
  ...ASKS.map(([en]) => en),
  ...ALL_LESSONS.flatMap((l) => l.words ?? []),
  ...STORIES.map((s) => s.lines[s.yours].en),
  ...QUESTS.flatMap((q) => Object.values(q.stops).map((s) => s.they.en)),
  ...ASKED.map((a) => a.they.en),
  ...PHRASES.flatMap((p) => p.list.map((s) => s.en)),
  ...CHAT_LINES,
  ...hints,
]
/** File name to the words in it. */
export const LINES = new Map(all.map((t) => [voiceFile(t), t.replace(/\s*\(.*?\)/g, '')]))

if (process.argv[1]?.endsWith('voice-lines.ts')) console.log(JSON.stringify(Object.fromEntries(LINES), null, 1))
