import { describe, expect, it } from 'vitest'
import { LINES } from '../scripts/voice-lines'
import { voiceFile } from '../src/core/voice'
import { AGES } from '../src/data/ages'
import { answer, DANGER, HOST, OPENING, QUESTIONS, RULES, sentences, toSigns } from '../src/data/chat'
import { SIGNS } from '../src/data/signs'

const signs = (t: string) => toSigns(t).signs.join(' ')
const me = 'Ava'

describe('English as signs', () => {
  it.each([
    ['What is your name?', 'your name what'], ["What's your name?", 'your name what'], ['I like cats', 'me like cat'], ['Hi!', 'hello'],
    ['I love you', 'i_love_you'], ["I don't know", 'me dont_know'], ['my mom is sick', 'my mother sick'], ['Where is the bathroom?', 'bathroom where'],
    ['I want ice cream', 'me want ice_cream'], ['three dogs', 'num_3 dog'], ['Nice to meet you', 'nice meet you'], ['Thank you so much', 'thank_you'],
  ])('%s', (en, want) => expect(signs(en)).toBe(want))
  it('spells what it has no sign for', () => {
    expect(toSigns('I like meat')).toMatchObject({ signs: ['me', 'like', 'letter_m', 'letter_e', 'letter_a', 'letter_t'], spelled: ['meat'] })
  })
  it('puts the eyebrows where a question needs them', () => {
    expect(toSigns('Where is the dog?').faces?.[0].label).toBe('Brows down')
    expect(toSigns('Is the dog sick?').faces?.[0].label).toBe('Brows up')
    expect(toSigns('The dog is sick.').faces).toBeUndefined()
  })
  it('survives anything', () => {
    for (const t of ['', '???', '🤟', 'ñandú', 'x'.repeat(300), "'''", 'constructor', '__proto__ toString', '12 34', 'word '.repeat(80)]) {
      const s = toSigns(t)
      expect(s.signs.every((x) => SIGNS[x]), t).toBe(true)
      expect(s.signs.length).toBeLessThanOrEqual(40)
      expect(answer(t, { used: [], me }).signs.every((x) => SIGNS[x])).toBe(true)
    }
  })
})

describe('answers', () => {
  const used: string[] = []
  it.each([
    ['How are you?', /fine/], ['My name is Sam', /Nice to meet you/], ['I am hungry', /want to eat/], ['bye', /Goodbye/], ['Are you real?', /not a person/],
    ['How do you sign family?', /This is family/], ['how do you sign pizza', /spell it: pizza/], ['I like dogs', /Me too/], ['What is the capital of Peru?', /don't know/],
    ['What is your name?', /My name is Ava/], ['I am so sad', /sorry/], ['I have a cat', /Do you like cats\?/],
  ])('%s', (en, want) => expect(answer(en, { used, me }).en).toMatch(want))
  it('listens to its own question', () => {
    expect(answer('Priya', { asked: 'name', used, me }).signs.slice(0, 8).join(' ')).toBe('nice meet you letter_p letter_r letter_i letter_y letter_a')
    expect(answer('dogs', { asked: 'favorite', used, me }).en).toMatch(/^Me too/)
  })
  it('does not take a feeling for a name', () => expect(answer('I am hungry', { asked: 'name', used, me }).en).toBe('What do you want to eat?'))
  it('does not ask what you just asked', () => expect(answer('Do you like dogs?', { used: ['Do you like dogs', 'What is your name?'], me }).en).not.toMatch(/Do you like dogs/))
  it('repeats when asked', () => expect(answer('again please', { used, me }).again).toBe(true))
  it('keeps going without running out of questions', () => {
    const all: string[] = []
    for (let i = 0; i < 20; i++) all.push(...sentences(answer('ok then', { used: all, me }).en))
    expect(new Set(all).size).toBeGreaterThan(QUESTIONS.length)
  })
  it('never asks a child who they are, or about coffee and work', () => {
    const all: string[] = []
    for (let i = 0; i < 20; i++) all.push(...sentences(answer('ok then', { used: all, kids: true, me }).en))
    expect(all.join(' ')).not.toMatch(/name|live|coffee|work/)
  })
  it('does not play along when somebody may be in danger', () => {
    expect(DANGER.test('i want to die')).toBe(true)
    expect(DANGER.test('this game is to die for')).toBe(false)
  })
  it('has faces that fit the signs, and only signs we have', () => {
    for (const l of [OPENING, ...QUESTIONS, ...RULES.map((r) => r[1])]) {
      expect(l.signs.filter((s) => !SIGNS[s]), l.en).toEqual([])
      l.faces?.forEach((f) => expect(f.to).toBeLessThan(l.signs.length))
    }
  })
  it('has a recording for what it says', () => {
    for (const a of AGES) for (const t of ['What is your name?', 'hello', 'I am tired', 'ok'])
      for (const s of sentences(answer(t, { used, me: a.cast[HOST].name }).en)) expect(LINES.has(voiceFile(s)), s).toBe(true)
  })
})
