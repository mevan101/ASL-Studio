import { AGES } from './ages'
import type { Line } from './course'
import { SIGN_LIST, SIGNS } from './signs'
import { line, PHRASES } from './talk'

/**
 * The talking signer. Everything here runs on the device: no language model, no server.
 * It knows the signs of this app, a small set of answers, and spells whatever else you say.
 * It is practice, not a translator, and it says so on the page.
 */
export const spell = (text: string, most = 24) =>
  [...text.toLowerCase().normalize('NFD')].map((c) => (/[a-z]/.test(c) ? `letter_${c}` : /\d/.test(c) ? `num_${c}` : '')).filter(Boolean).slice(0, most)

// ---- English to signs ----
const NUMBERS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')
/** Little words that ASL shows in another way or leaves out. */
const SILENT = new Set('a an the am is are was were be been being do does did to of it its so just very um uh oh well some any at in on'.split(' '))
const SHORT: [RegExp, string][] = [
  [/\b(i)'m\b/g, 'i am'], [/\bcan't\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/\b(do|does|did|is|are|was|were|would|could|should|have|has)n't\b/g, '$1 not'],
  [/\b(\w+)'(re|ll|ve|d|m)\b/g, '$1'], [/\b(what|where|who|when|how|it|that|there|he|she|let)'s\b/g, '$1'], [/'s\b/g, ''],
]
const SAME: Record<string, string> = {
  mom: 'mother', mum: 'mother', mommy: 'mother', dad: 'father', daddy: 'father', kid: 'child', kids: 'child', children: 'child', people: 'person', hey: 'hello', yeah: 'yes', yep: 'yes', yup: 'yes', ok: 'fine', okay: 'fine',
  nope: 'no', great: 'good', awesome: 'good', pretty: 'beautiful', movies: 'movie', wanna: 'want', wants: 'want', assist: 'help', bike: '', ill: 'sick', bunnies: 'rabbit', men: 'man', women: 'woman', mice: 'mouse', wives: 'wife',
  went: 'go', going: 'go', came: 'come', saw: 'see', ate: 'eat', drank: 'drink', bought: 'buy', knew: 'know', thought: 'think', forgot: 'forget', felt: 'feel', made: 'make', found: 'find', slept: 'sleep', wrote: 'write', understood: 'understand', taught: 'teach', had: 'have', has: 'have', met: 'meet', got: 'have', her: 'there', him: 'there', them: 'there', us: '', restroom: 'bathroom', tv: '',
}
/** "Thank you so much" is one sign, made with feeling. */
const clean = (s: string) => SHORT.reduce((t, [from, to]) => t.replace(from, to), s.toLowerCase().replace(/[’‘]/g, "'")).replace(/\b(so|very) much\b/g, '').replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim()

/** Every English name a sign has, longest first when we look things up. */
const BOOK = new Map<string, string>()
for (const s of SIGN_LIST) {
  if (/^(letter_|cl_)/.test(s.id)) continue
  for (const en of s.en) {
    const key = clean(en.replace(/\s*\(.*?\)/g, ''))
    if (!BOOK.has(key)) BOOK.set(key, s.id)
  }
}
NUMBERS.forEach((w, n) => SIGNS[`num_${n}`] && BOOK.set(w, `num_${n}`))

const find = (w: string): string | undefined => {
  const same = SAME[w]
  const forms = [same, w, w.replace(/ies$/, 'y'), w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ing$/, ''), w.replace(/ing$/, 'e'), w.replace(/ed$/, ''), w.replace(/ed$/, 'e'), w.replace(/(.)\1(ing|ed)$/, '$1')]
  return forms.map((f) => (f ? BOOK.get(f) : undefined)).find(Boolean)
}
const ASKING = new Set(['who', 'what', 'where', 'when', 'why', 'how', 'which'])

export interface Signed extends Line {
  /** Words we have no sign for, so they were spelled. */
  spelled: string[]
}

/** The English as signs: known sentences as they are signed, the rest word by word. */
export function toSigns(text: string): Signed {
  const words = clean(text).split(' ').filter(Boolean)
  const known = KNOWN.get(words.join(' '))
  if (known) return { ...known, en: text.trim(), spelled: [] }
  const spelled: string[] = []
  const parts: string[][] = []
  let ask: string | undefined
  for (let i = 0; i < words.length;) {
    let took = 0
    for (let n = Math.min(4, words.length - i); n > 0 && !took; n--) {
      const chunk = words.slice(i, i + n).join(' ')
      const id = n > 1 ? BOOK.get(chunk) : SILENT.has(chunk) ? '' : find(chunk)
      if (id === undefined) continue
      // The question word goes to the end: YOUR NAME WHAT.
      if (ASKING.has(id) && !ask) ask = id
      else if (id && parts[parts.length - 1]?.[0] !== id) parts.push([id])
      took = n
    }
    if (!took) {
      const w = words[i].replace(/'/g, '')
      const letters = spell(w, 14)
      if (letters.length) {
        parts.push(letters)
        if (/[a-z]/.test(w)) spelled.push(w)
      }
      took = 1
    }
    i += took
  }
  if (ask) parts.push([ask])
  // Nobody can follow a minute of signs.
  const signs: string[] = []
  for (const p of parts) if (signs.length + p.length <= 40) signs.push(...p)
  const asks = /\?\s*$/.test(text) || /^(do|does|did|are|is|can|will|have|has|would|could)\b/.test(words.join(' '))
  const faces = signs.length ? line(signs.join(' '), text, ask ? 'wh' : asks ? 'yn' : undefined).faces : undefined
  return { signs, en: text.trim(), faces, spelled }
}

// ---- answers ----
/** Who you talk to, in every cast. */
export const HOST = 1
export type Topic = 'name' | 'like' | 'favorite' | 'feel' | 'yesno' | 'open'
export interface Answer extends Line {
  asked?: Topic
  /** Show the last thing again, slower. */
  again?: boolean
}
interface Question extends Line {
  topic: Topic
  kids?: boolean
}
const q = (topic: Topic, signs: string, en: string, face: 'yn' | 'wh', kids = false): Question => ({ ...line(signs, en, face), topic, kids })
/** What the signer asks to keep you talking. Children are never asked who they are or where they live. */
export const QUESTIONS: Question[] = [
  q('name', 'your name what', 'What is your name?', 'wh'),
  q('like', 'you like dog', 'Do you like dogs?', 'yn', true),
  q('favorite', 'your favorite animal what', 'What is your favorite animal?', 'wh', true),
  q('yesno', 'you like coffee', 'Do you like coffee?', 'yn'),
  q('feel', 'you feel how', 'How do you feel?', 'wh', true),
  q('like', 'you like ice_cream', 'Do you like ice cream?', 'yn', true),
  q('favorite', 'your favorite movie what', 'What is your favorite movie?', 'wh', true),
  q('yesno', 'tomorrow you work', 'Do you work tomorrow?', 'yn'),
  q('yesno', 'sign hard', 'Is signing hard?', 'yn', true),
  q('open', 'you want learn what', 'What do you want to learn?', 'wh', true),
]
/** One line after the other, each with its own face. */
const join = (a: Line, b: Line): Line => ({
  signs: [...a.signs, ...b.signs], en: `${a.en} ${b.en}`,
  faces: [...(a.faces ?? []), ...(b.faces ?? []).map((f) => ({ ...f, from: f.from + a.signs.length, to: f.to + a.signs.length }))],
})
type Rule = [match: RegExp, answer: Line, asks?: Topic]
const andYou = line('you', 'And you?', 'yn')
const NEED = line('you need what', 'What do you need?', 'wh')
/** First match wins. An answer without a question of its own is followed by one from the list. */
export const RULES: Rule[] = [
  [/\b(bye|goodbye|good night|see you|gotta go|have to go)\b/, line('goodbye see you later', 'Goodbye. See you later.'), 'open'],
  [/\b(thank you|thanks)\b/, line('fine', "It's fine.")],
  [/\bi love you\b/, line('thank_you', 'Thank you.')],
  [/\bare you (a )?(real|human|person|robot|computer|ai|deaf|hearing)\b/, line('me not person', "I'm not a person.")],
  [/\bhow (are|do) you\b|\bhow (is )?it going\b|\bare you (ok|okay|fine|good)\b/, join(line('me fine', "I'm fine."), andYou), 'feel'],
  [/\bwhere (do )?you (live|from)\b|\bwhere are you from\b/, line('me live with my family', 'I live with my family.')],
  [/\bwhat (is )?the time\b|\bwhat time\b/, line('sorry me dont_know', "Sorry, I don't know.")],
  [/\bnot understand\b|\bconfused\b|\bi do not know\b/, join(line('fine', "It's fine."), line('try again', 'Try again.')), 'open'],
  [/\b(help|emergency)\b/, NEED, 'open'],
  [/\b(sick|ill|hurt|hurts|pain)\b/, join(line('sorry', "I'm sorry."), line('you need doctor', 'Do you need a doctor?', 'yn')), 'yesno'],
  [/\b(sad|cry|crying|lonely|scared|afraid|angry|mad|upset)\b/, join(line('sorry', "I'm sorry."), line('you want talk', 'Do you want to talk?', 'yn')), 'yesno'],
  [/\b(tired|sleepy)\b/, line('you need sleep', 'You need sleep.')],
  [/\bhungry\b/, line('you want eat what', 'What do you want to eat?', 'wh'), 'open'],
  [/\bthirsty\b/, line('you want drink what', 'What do you want to drink?', 'wh'), 'open'],
  [/\bbored\b/, line('you want play game', 'Do you want to play a game?', 'yn'), 'yesno'],
  [/\bnice to meet you\b/, line('nice meet you same', 'Nice to meet you too.')],
  [/\bmy name\b/, line('nice meet you', 'Nice to meet you.')],
  [/\b(hard|difficult)\b/, line('practice you can', 'Practice. You can do it.')],
  [/\b(sorry)\b/, line('fine', "It's fine.")],
  [/\b(hello|hi|hey|good morning)\b/, join(line('hello', 'Hello.'), line('you feel how', 'How do you feel?', 'wh')), 'feel'],
]
const YES = /^(yes|yeah|yep|yup|sure|of course|i do|a little|maybe)\b/
const NO = /^(no|nope|not really|never|i do not)\b/
/** Words that mean somebody may be in danger. A drawn signer must not play along with those. */
export const DANGER = /\b(kill (myself|me)|suicid\w*|want to die|hurt myself|end my life)\b/

/** Something you can like or have: what the last known word in the sentence names. */
const THINGS = new Set(['dog', 'cat', 'bird', 'fish', 'horse', 'cow', 'rabbit', 'bear', 'duck', 'mouse', 'elephant', 'pig', 'monkey', 'butterfly', 'turtle', 'lion', 'tiger', 'zebra', 'giraffe', 'wolf', 'frog', 'owl', 'bee', 'animal', 'bread', 'cheese', 'cookie', 'egg', 'candy', 'banana', 'apple', 'ice_cream', 'coffee', 'milk', 'water', 'chocolate', 'orange', 'book', 'game', 'music', 'movie', 'school', 'snow', 'rain', 'flower', 'party', 'toy'])

/** "Do you like cats?", but "Do you like milk?" */
const MASS = new Set(['bread', 'cheese', 'candy', 'ice_cream', 'coffee', 'milk', 'water', 'chocolate', 'music', 'school', 'snow', 'rain', 'fish'])
const many = (id: string) => {
  const w = SIGNS[id].en[0]
  return MASS.has(id) ? w : id === 'mouse' ? 'mice' : id === 'wolf' ? 'wolves' : id === 'butterfly' ? 'butterflies' : id === 'party' ? 'parties' : `${w}s`
}

export function answer(text: string, was: { asked?: Topic; used: string[]; kids?: boolean; me: string }): Answer {
  const said = clean(text)
  const next = (first: Line): Answer => {
    const list = QUESTIONS.filter((x) => (!was.kids || x.kids) && !was.used.some((u) => clean(u) === clean(x.en)))
    const ask = list[0] ?? QUESTIONS.find((x) => x.kids)!
    return { ...join(first, ask), asked: ask.topic }
  }
  if (/^(again|repeat|what|pardon|slow|slower)\b/.test(said) && said.split(' ').length <= 3 || /\b(sign|say|show) (it |that )?(again|slower|slowly)\b/.test(said)) return { ...line('again', 'Again.'), again: true }

  // "How do you sign dog?" is the best question of all.
  const how = said.match(/\b(?:how (?:do|can|would) (?:you|i|we) (?:sign|say)|(?:what is|show me) the sign for|sign the word|show me) (?:the |a |an )?(.+?)(?: in (?:asl|sign language))?$/)
  if (how) {
    const s = toSigns(how[1])
    if (s.signs.length) return { signs: s.signs, en: s.spelled.length ? `No sign for that here, so I spell it: ${how[1]}.` : `This is ${how[1]}.` }
  }
  if (was.asked === 'name' && !/\?/.test(text)) {
    const name = said.replace(/^(my name (is )?|i am |it is |it |call me )/, '')
    // "I am hungry" is not a name.
    if (name && name.split(' ').length <= 2 && !NO.test(name) && (/\bname\b/.test(said) || !name.split(' ').some(find))) return next({ signs: ['nice', 'meet', 'you', ...spell(name.split(' ')[0], 12)], en: 'Nice to meet you.' })
  }
  if (/\b(what|whats) (is )?your name\b|\bwho are you\b/.test(said)) return next({ signs: ['my', 'name', ...spell(was.me)], en: myName(was.me) })
  const rule = RULES.find(([r]) => r.test(said))
  if (rule) return rule[2] ? { ...rule[1], asked: rule[2] } : next(rule[1])

  const things = toSigns(said).signs.filter((s) => THINGS.has(s))
  const thing = things[things.length - 1]
  if (/^(do|would) you (like|love|want|have)\b/.test(said)) return next(thing ? { signs: ['yes', 'me', 'like', thing], en: `Yes, I like ${many(thing)}.` } : line('maybe', 'Maybe.'))
  if (/\?\s*$/.test(text) || /^(who|what|where|when|why|how|which|can|is|are|do|does|did|will) /.test(said)) return next(line('sorry me dont_know', "Sorry, I don't know."))
  if (was.asked === 'feel' && /\b(good|fine|great|happy|well|excited|ok|okay|awesome)\b/.test(said)) return next(line('good', 'Good.'))
  if (NO.test(said) || /\b(not|hate) /.test(said)) return next(line('fine', "It's fine."))
  if (thing && (was.asked === 'favorite' || was.asked === 'open' || /\b(like|love|favorite|want)\b/.test(said))) return next(line('same', 'Me too.'))
  if (thing && !YES.test(said)) return { ...line(`you like ${thing}`, `Do you like ${many(thing)}?`, 'yn'), asked: 'like' }
  if (YES.test(said) || /\b(happy|good|excited|fun|great)\b/.test(said)) return next(line('good', 'Good.'))
  return next(line('oh_i_see', 'Oh, I see.'))
}
export const OPENING: Answer = { ...join(line('hello', 'Hello.'), line('you feel how', 'How do you feel?', 'wh')), asked: 'feel' }

const myName = (name: string) => `My name is ${name}.`
/** Everything the signer says in full sentences, for the recordings. Each half is also said alone. */
export const CHAT_LINES = [...new Set([...RULES.map(([, a]) => a.en), ...QUESTIONS.map((x) => x.en), OPENING.en, ...AGES.map((a) => myName(a.cast[HOST].name)), 'Nice to meet you.', 'Maybe.', "Sorry, I don't know.", 'Good.', 'Me too.', 'Oh, I see.', 'Again.'])].flatMap(sentences)
/** "It's fine. Do you like dogs?" is two recordings. */
export function sentences(text: string) {
  return text.match(/[^.?!]+[.?!]+/g)?.map((s) => s.trim()) ?? []
}

const KNOWN = new Map(PHRASES.flatMap((g) => g.list).map((p) => [clean(p.en), p as Line]))
for (const x of QUESTIONS) KNOWN.set(clean(x.en), x)
