import type { Look } from '../signer/rig'

export type Age = 'kids' | 'teens' | 'adults' | 'seniors'
export interface Person {
  name: string
  look: Look
}
/**
 * Four ways through the same language. Age picks the people you learn with, the path,
 * the pace and how strict the coach is. Anyone can choose any of them.
 */
export interface Mode {
  id: Age
  name: string
  span: string
  /** One line on what is different. */
  gives: string
  hello: string
  lede: string
  /** Playback speed of the signer, on top of the learner's own setting. */
  speed: number
  /** How much further off the coach still accepts. 1 is standard. */
  ease: number
  /** Timed games run against the clock; without it a game is ten goes. */
  clock: boolean
  /** Seconds before the coach offers to move on. */
  patience: number
  /** Remind the learner to take a break after this many minutes. */
  rest?: number
  /** Games, best first. */
  games: string[]
  cast: Person[]
}

export const MODES: Record<Age, Mode> = {
  kids: {
    id: 'kids', name: 'Kids', span: '5 to 10', gives: 'Short lessons, animals first, a patient coach and no timers.',
    hello: 'Talk with your hands', lede: 'Copy the signer. Watch yourself on camera. Learn to say cat, cookie and I love you.',
    speed: 0.8, ease: 1.1, clock: false, patience: 9, rest: 15, games: ['quest', 'parade', 'odd', 'charades', 'story', 'match', 'beat', 'copycat', 'spot', 'brows', 'catch'],
    cast: [
      { name: 'Mika', look: { skin: '#e3ac82', hair: '#2a1a14', shirt: '#1f5fae', style: 'pigtails', build: 'child' } },
      { name: 'Theo', look: { skin: '#f3cdb0', hair: '#c4622d', shirt: '#22704a', style: 'mop', build: 'child', glasses: '#0f2747' } },
      { name: 'Zuri', look: { skin: '#6b4027', hair: '#17110f', shirt: '#ffffff', style: 'puffs', build: 'child', aid: '#ff6fa5' } },
      { name: 'Sami', look: { skin: '#b67a4e', hair: '#1d1412', shirt: '#b3342c', style: 'curls', build: 'child' } },
      { name: 'Lin', look: { skin: '#f0c9a4', hair: '#15110f', shirt: '#5a3a9a', style: 'bob', build: 'child' } },
    ],
  },
  teens: {
    id: 'teens', name: 'Teens', span: '11 to 17', gives: 'Quick rounds, a five-sign daily you can share, and talk about friends and school.',
    hello: 'Say it without a sound', lede: 'Real conversations, fast games and a camera that shows you exactly what your hands are doing.',
    speed: 1, ease: 1, clock: true, patience: 14, games: ['daily', 'quest', 'answer', 'charades', 'odd', 'beat', 'story', 'rush', 'match', 'spot', 'catch', 'copycat', 'reader', 'brows'],
    cast: [
      { name: 'Jo', look: { skin: '#8a5636', hair: '#17110f', shirt: '#2b2f3a', style: 'curls', hood: true } },
      { name: 'Ravi', look: { skin: '#b67c50', hair: '#1a1311', shirt: '#9b2f3c', style: 'quiff', hood: true } },
      { name: 'Nia', look: { skin: '#5f3a24', hair: '#17110f', shirt: '#f4f1ea', style: 'bun', aid: '#35cdc2' } },
      { name: 'Alex', look: { skin: '#f1c8a8', hair: '#3b6fb5', shirt: '#1f3b2d', style: 'bob', hood: true } },
      { name: 'Hana', look: { skin: '#dfa87f', hair: '#4a3568', shirt: '#22303f', style: 'scarf' } },
    ],
  },
  adults: {
    id: 'adults', name: 'Adults', span: '18 to 64', gives: 'The full course at a normal pace, with everyday conversations.',
    hello: 'Learn ASL by signing it', lede: 'Copy the signer, see yourself beside them, and get coached on every part of the sign. Free, no account needed.',
    speed: 1, ease: 1, clock: true, patience: 14, games: ['daily', 'quest', 'answer', 'charades', 'odd', 'beat', 'story', 'rush', 'match', 'spot', 'catch', 'copycat', 'reader', 'brows'],
    cast: [
      { name: 'Maya', look: { skin: '#b9784f', hair: '#231815', shirt: '#18314f', style: 'bob' } },
      { name: 'Finn', look: { skin: '#eab892', hair: '#7a3f1d', shirt: '#18314f', style: 'crop', beard: true } },
      { name: 'Ada', look: { skin: '#6f4329', hair: '#17110f', shirt: '#f4f1ea', style: 'puffs' } },
      { name: 'Leila', look: { skin: '#d39a72', hair: '#1f6d74', shirt: '#22303f', style: 'scarf' } },
      { name: 'Ingrid', look: { skin: '#f0c7a6', hair: '#c9862f', shirt: '#23402f', style: 'bun', aid: '#18314f' } },
    ],
  },
  seniors: {
    id: 'seniors', name: 'Seniors', span: '65 and up', gives: 'Larger text, slower signing, a hand warm-up and a coach that allows for stiff fingers.',
    hello: 'Keep the conversation going', lede: 'Clear, slow signing for family, health and everyday life. Take all the time you like.',
    speed: 0.7, ease: 1.1, clock: false, patience: 10, games: ['warmup', 'quest', 'answer', 'odd', 'charades', 'story', 'match', 'catch', 'spot', 'copycat', 'beat', 'reader', 'brows'],
    cast: [
      { name: 'Ruth', look: { skin: '#eec4a5', hair: '#d9d8d6', shirt: '#25507a', style: 'waves', glasses: '#7a3f1d' } },
      { name: 'Walter', look: { skin: '#7a4a2d', hair: '#cfcfcd', shirt: '#24452f', style: 'crop', beard: true, glasses: '#1a1a1a' } },
      { name: 'Mei', look: { skin: '#ecc39c', hair: '#8d8f94', shirt: '#7a2740', style: 'bun', aid: '#d8b48c' } },
      { name: 'Hassan', look: { skin: '#c18a5f', hair: '#e8e6e2', shirt: '#22303f', style: 'quiff', beard: true } },
      { name: 'Dolores', look: { skin: '#a56a43', hair: '#a5a3a2', shirt: '#4a3568', style: 'curls', glasses: '#0f2747' } },
    ],
  },
}
export const AGES = Object.values(MODES)
