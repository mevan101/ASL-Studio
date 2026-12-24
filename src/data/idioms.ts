import type { Face } from '../core/sign'
import type { Line } from './course'

/**
 * Expressions that mean more than their signs. A small set, each one checked against more
 * than one public source; the explanations are our own. Deaf teachers and Deaf friends know
 * many more, and use changes by region and age.
 */
export interface Idiom extends Line {
  id: string
  title: string
  /** Word for word. */
  literal: string
  not: [string, string]
  use: string
}
const all = (signs: string[], face: Face, label: string): Line['faces'] => [{ from: 0, to: signs.length - 1, face, label }]
const idiom = (id: string, title: string, signs: string, literal: string, en: string, not: [string, string], use: string, face?: [Face, string]): Idiom => {
  const list = signs.split(' ')
  return { id, title, signs: list, literal, en, not, use, faces: face && all(list, ...face) }
}
export const IDIOMS: Idiom[] = [
  idiom('train', 'TRAIN GONE', 'train_gone sorry', 'The train has gone, sorry.', 'You missed it, and I am not repeating it.', ['Your train is late.', 'I am sorry I am leaving.'],
    'For somebody who walks up in the middle of a story. Friendly teasing between friends, blunt with strangers.'),
  idiom('kiss', 'KISS-FIST', 'kiss_fist', 'Kiss your fist.', 'I love it! I adore it!', ['Please be quiet.', 'You two should make up.'],
    'For things: a food, a song, a show. For people you love, sign LOVE.'),
  idiom('pah', 'PAH!', 'pah', 'Your mouth makes the shape “pah”.', 'Finally! At last!', ['Look up there!', 'Two of them, please.'],
    'When something works out after a long wait or a lot of effort. The mouth shape is part of the sign.'),
  idiom('biz', 'TRUE BIZ', 'true busy', 'True business.', 'Seriously. For real.', ['Business is going well.', 'You are very busy.'],
    'Say it to show you mean it, or raise your eyebrows to ask: for real?', [{ brow: -0.3, head: 'nod' }, 'A firm nod']),
  idiom('touch', 'TOUCH FINISH', 'touch finish', 'Touch, finished.', 'I have been there.', ['Stop touching that.', 'I am almost done.'],
    'For places you have visited. Name the place first, then sign it. Some people sign FINISH TOUCH.'),
  idiom('finish', 'FINISH!', 'finish', 'Finish, once and sharp.', 'Cut it out!', ['I am all done, thank you.', 'What a great ending!'],
    'The same hands that say you are done. A hard stop and a stern face turn it into “knock it off”.', [{ brow: -1, mouth: -0.7 }, 'Brows down, stern']),
  idiom('see', 'OH-I-SEE', 'oh_i_see', 'That, that, that.', 'Oh, I see. Right.', ['Look over there.', 'Stay where you are.'],
    'Keep it going gently while the other person signs. It tells them that you are still with them.'),
]

/** English idioms. Signed word for word they make no sense, so sign what they mean. */
export interface English extends Line {
  id: string
  means: string
  /** Word for word first: the trap. */
  not: [string, string]
  why: string
}
const english = (id: string, en: string, means: string, signs: string, not: [string, string], why: string, face?: [Face, string]): English => {
  const list = signs.split(' ')
  return { id, en, means, signs: list, not, why, faces: face && all(list, ...face) }
}
export const ENGLISH: English[] = [
  english('cake', "It's a piece of cake.", 'It is very easy.', 'easy', ['SMALL CAKE', 'COOKIE GOOD'], 'No cake is involved. Just sign EASY, with a relaxed face.', [{ mouth: 0.6, brow: 0.3 }, 'Relaxed']),
  english('cats', "It's raining cats and dogs.", 'It is raining hard.', 'rain', ['RAIN CAT DOG', 'CAT DOG WET'], 'One sign. Make it bigger and faster and puff your cheeks: the size of the movement says how hard it rains.', [{ brow: -0.5, open: 0.3 }, 'Intense']),
  english('hay', "I'm going to hit the hay.", 'I am going to bed.', 'tired me go bed', ['ME HURT TREE', 'ME GO HORSE HOUSE'], 'Say what you are doing: going to bed.'),
  english('weather', "I'm feeling under the weather.", 'I feel sick.', 'me feel sick', ['RAIN ME THERE', 'ME FEEL WIND'], 'Nobody will think of the weather if you just sign SICK.', [{ mouth: -0.7 }, 'Unwell']),
  english('moon', 'I see her once in a blue moon.', 'I hardly ever see her.', 'me see there sometimes', ['MOON BLUE FIRST', 'NIGHT ME SEE MOON'], 'A slow, wide SOMETIMES with a small head shake means hardly ever.', [{ eyes: 0.35, head: 'shake', mouth: -0.2 }, 'Small head shake']),
  english('horses', 'Hold your horses!', 'Wait a moment.', 'wait', ['HAVE YOUR HORSE', 'HORSE STOP THERE'], 'WAIT does the job, and no horses were harmed.', [{ brow: 0.5 }, 'Brows up']),
  english('leg', 'Break a leg!', 'Good luck!', 'good letter_l letter_u letter_c letter_k', ['HURT YOUR WALK', 'YOU NEED DOCTOR'], 'Sign GOOD, then spell L-U-C-K quickly.', [{ mouth: 0.9 }, 'Smile']),
  english('hat', 'Keep it under your hat.', 'It is a secret.', 'secret', ['HAT HIDE THERE', 'YOUR HAT NEW'], 'SECRET says it all.', [{ eyes: 0.25 }, 'Eyes narrow']),
]
export const IDIOM = Object.fromEntries(IDIOMS.map((x) => [x.id, x]))
export const ENGLISH_IDIOM = Object.fromEntries(ENGLISH.map((x) => [x.id, x]))
