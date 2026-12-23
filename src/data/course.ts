import type { Param } from '../core/grade'
import type { Face, Level } from '../core/sign'

export interface Note {
  title: string
  body: string
  /** Signs that show the point. */
  show?: string[]
  faces?: Sentence['faces']
}
export interface Sentence {
  id: string
  signs: string[]
  en: string
  /** Plausible wrong translations. */
  not: [string, string]
  faces?: { from: number; to: number; face: Face; label: string }[]
}
export interface Lesson {
  id: string
  title: string
  signs: string[]
  /** Fingerspelled words to read and spell; only letters taught so far. */
  words?: string[]
  note?: Note
  sentences?: string[]
  /** Practise question faces with the camera. */
  faceDrill?: boolean
}
export interface Unit {
  id: string
  title: string
  about: string
  level: Level
  paper: Paper
  lessons: Lesson[]
}
export type Paper = 'marigold' | 'turquoise' | 'sky' | 'coral' | 'leaf' | 'pink'

// ---- facial grammar ----
export const ASK: Face = { brow: 1, tilt: 8, mouth: 0.2 }
const WH: Face = { brow: -1, tilt: 8, mouth: -0.1 }
const TOPIC: Face = { brow: 0.85, tilt: -5, mouth: 0.1 }
const NO: Face = { brow: -0.4, head: 'shake', mouth: -0.4 }
const yn = (n: number) => [{ from: 0, to: n - 1, face: ASK, label: 'Brows up: yes/no question' }]
const wh = (n: number) => [{ from: 0, to: n - 1, face: WH, label: 'Brows down: open question' }]
const topic = (to = 0) => ({ from: 0, to, face: TOPIC, label: 'Brows up: this is the topic' })

const S = (id: string, signs: string, en: string, not: [string, string], faces?: Sentence['faces']): Sentence => ({
  id, signs: signs.split(' '), en, not, faces,
})
export const SENTENCES: Record<string, Sentence> = Object.fromEntries([
  S('nice_meet', 'nice meet you', 'Nice to meet you.', ['Good to see you again.', 'What is your name?']),
  S('my_name', 'hello my name letter_s letter_a letter_m', "Hello, my name is Sam.", ['Goodbye, Sam.', 'Is your name Sam?']),
  S('mother_deaf', 'my mother deaf', 'My mother is Deaf.', ['My father is hearing.', 'My sister is Deaf.']),
  S('friend_hearing', 'your friend hearing', 'Is your friend hearing?', ['Your friend is Deaf.', 'Is your family hearing?'], yn(3)),
  S('want_water', 'me want water', 'I want water.', ['Do you want water?', 'I want milk.']),
  S('want_more_milk', 'you want more milk', 'Do you want more milk?', ['You want more water.', 'I like milk.'], yn(4)),
  S('help_please', 'help me please', 'Help me, please.', ['Thank you for your help.', 'I like to help.']),
  S('bathroom_where', 'bathroom where', 'Where is the bathroom?', ['Is this the bathroom?', 'When can I go home?'], wh(2)),
  S('name_what', 'your name what', 'What is your name?', ['Is your name Sam?', 'My name is on it.'], wh(3)),
  S('want_which', 'you want which', 'Which one do you want?', ['What do you like?', 'Do you want one?'], wh(3)),
  S('home_when', 'you home when', 'When will you be home?', ['Why are you home?', 'Where is your home?'], wh(3)),
  S('you_happy', 'you happy', 'Are you happy?', ['You are happy.', 'Why are you happy?'], yn(2)),
  S('sad_why', 'you sad why', 'Why are you sad?', ['Are you sad?', 'You look tired.'], wh(3)),
  S('baby_tired', 'baby tired', 'The baby is tired.', ['The baby is happy.', 'Is the baby sick?']),
  S('tomorrow_meet', 'tomorrow you meet my family', 'You will meet my family tomorrow.', ['You met my family yesterday.', 'Will my family be home tomorrow?']),
  S('father_sick', 'yesterday my father sick', 'My father was sick yesterday.', ['My father is sick today.', 'My mother was sick yesterday.']),
  S('morning_drink', 'morning me want drink', 'In the morning I want a drink.', ['At night I want to eat.', 'Do you want a drink this morning?']),
  S('sign_understand', 'you understand me', 'Do you understand me?', ['I understand you.', "I don't know you."], yn(3)),
  S('again_slow', 'again slow please', 'Again, slowly please.', ['Stop, thank you.', 'Now, please.']),
  S('school_like', 'school me like', 'I like school.', ["I don't like school.", 'My school is good.'], [topic()]),
  S('book_want', 'book me want', 'I want the book.', ['I read the book.', 'Where is the book?'], [topic()]),
  S('drive_not', 'me drive not', "I'm not driving.", ['I can drive.', "I don't like cars."], [{ from: 1, to: 2, face: NO, label: 'Head shake: not' }]),
  S('go_home', 'finish work me go home', 'After work I go home.', ['I work at home.', "I'm going to work now."]),
  S('cat_black', 'my cat black', 'My cat is black.', ['My cat is white.', 'I want a black cat.']),
  S('give_book', 'book give_me please', 'Please give me the book.', ['I will give you the book.', 'Do you need the book?'], [topic()]),
  S('help_tomorrow', 'tomorrow help_you', 'I will help you tomorrow.', ['You helped me yesterday.', 'Will you help me tomorrow?']),
  S('friend_there', 'my friend there deaf', 'My friend over there is Deaf.', ['My friend is not here.', 'My brother is Deaf.']),
  S('cold_if', 'tomorrow cold me go not', "If it's cold tomorrow, I won't go.", ["Tomorrow is cold and I'm going.", "It was cold, so I didn't go."],
    [{ from: 0, to: 1, face: ASK, label: 'Brows up: if' }, { from: 2, to: 4, face: NO, label: 'Head shake: not' }]),
  S('learn_why', 'me learn sign why my sister deaf', "I'm learning to sign because my sister is Deaf.", ['Why is my sister learning to sign?', 'My sister teaches me to sign.'],
    [{ from: 3, to: 3, face: { brow: 1, tilt: 4 }, label: 'Brows up: a question you answer yourself' }]),
  S('grandma_fine', 'yesterday my grandmother sick now fine', 'My grandmother was sick yesterday. She is fine now.', ['My grandmother is sick today.', 'My grandfather was fine yesterday.']),
  S('milk_more', 'milk finish me need more', 'The milk is finished. I need more.', ["I don't need any milk.", 'Finish your milk, please.'], [topic()]),
  S('home_school', 'home me like school me dont_like', "I like being home. I don't like school.", ['I like school more than home.', "I don't like going home."],
    [topic(), { from: 3, to: 3, face: TOPIC, label: 'Brows up: new topic' }]),
].map((s) => [s.id, s]))

export const COURSE: Unit[] = [
  {
    id: 'hello', title: 'First hellos', level: 'beginner', paper: 'marigold', about: 'Greet someone, be polite, say your name.',
    lessons: [
      { id: 'hello-1', title: 'Hello and thanks', signs: ['hello', 'thank_you', 'goodbye'], note: {
        title: 'Every sign has five parts', body: 'Handshape, palm, location, movement and face. Change one and you may be saying something else. The coach checks each part, so you always know which one to fix.', show: ['hello'] } },
      { id: 'hello-2', title: 'Yes, no, please', signs: ['yes', 'no', 'please', 'sorry'] },
      { id: 'hello-3', title: 'You and me', signs: ['me', 'you', 'my', 'your'], note: {
        title: 'Pointing is grammar', body: 'Pointing at people is not rude in ASL. A pointed finger means I, you or they. A flat palm means it belongs to them.', show: ['you', 'your'] } },
      { id: 'hello-4', title: 'Nice to meet you', signs: ['nice', 'meet', 'name', 'good', 'bad'], sentences: ['nice_meet'], note: {
        title: 'Fewer words, same meaning', body: 'ASL has no "is", "a" or "the". "Nice to meet you" is three signs: NICE MEET YOU.', show: ['nice', 'meet', 'you'] } },
    ],
  },
  {
    id: 'abc', title: 'Spell it out', level: 'beginner', paper: 'turquoise', about: 'The alphabet, for names and places.',
    lessons: [
      { id: 'abc-1', title: 'Letters A to E', signs: ['letter_a', 'letter_b', 'letter_c', 'letter_d', 'letter_e'], words: ['cab', 'bed'], note: {
        title: 'When to fingerspell', body: 'Use it for names, places and brands. Keep your hand still beside your shoulder and let the shapes flow. Smooth beats fast.', show: ['letter_a', 'letter_b', 'letter_c'] } },
      { id: 'abc-2', title: 'Letters F to J', signs: ['letter_f', 'letter_g', 'letter_h', 'letter_i', 'letter_j'], words: ['big', 'face'] },
      { id: 'abc-3', title: 'Letters K to O', signs: ['letter_k', 'letter_l', 'letter_m', 'letter_n', 'letter_o'], words: ['milo', 'lemon'] },
      { id: 'abc-4', title: 'Letters P to T', signs: ['letter_p', 'letter_q', 'letter_r', 'letter_s', 'letter_t'], words: ['paris', 'cat'], note: {
        title: 'The fist family', body: 'A, S, T, N, M and E are all fists. Only the thumb moves. Your webcam finds them hard to tell apart too, so take the signer for a spin and look closely.', show: ['letter_a', 'letter_s', 'letter_t', 'letter_n', 'letter_m', 'letter_e'] } },
      { id: 'abc-5', title: 'Letters U to Z', signs: ['letter_u', 'letter_v', 'letter_w', 'letter_x', 'letter_y', 'letter_z'], words: ['zoey', 'max'], sentences: ['my_name'] },
    ],
  },
  {
    id: 'numbers', title: 'Count on it', level: 'beginner', paper: 'sky', about: 'Zero to ten on one hand.',
    lessons: [
      { id: 'numbers-1', title: 'One to five', signs: ['num_1', 'num_2', 'num_3', 'num_4', 'num_5'], note: {
        title: 'Which way is your palm?', body: 'Count one to five with your palm facing you. From six on, turn it to face out.', show: ['num_2', 'num_7'] } },
      { id: 'numbers-2', title: 'Six to ten', signs: ['num_6', 'num_7', 'num_8', 'num_9', 'num_10', 'num_0'] },
    ],
  },
  {
    id: 'people', title: 'Your people', level: 'beginner', paper: 'coral', about: 'Family, friends and the Deaf community.',
    lessons: [
      { id: 'people-1', title: 'Parents and grandparents', signs: ['mother', 'father', 'grandmother', 'grandfather'], note: {
        title: 'Forehead or chin', body: 'Many family signs come in pairs. Signs for men sit near the forehead, signs for women near the chin. Learn one and you nearly have the other.', show: ['father', 'mother'] } },
      { id: 'people-2', title: 'Boys, girls, everyone', signs: ['boy', 'girl', 'man', 'woman', 'person'] },
      { id: 'people-3', title: 'Brothers and sisters', signs: ['brother', 'sister', 'baby', 'child'] },
      { id: 'people-4', title: 'Friends and community', signs: ['friend', 'family', 'deaf', 'hearing', 'sign'], sentences: ['mother_deaf', 'friend_hearing'], note: {
        title: 'Deaf with a capital D', body: 'Many Deaf people see themselves as a community with its own language and culture, not as people with a problem to fix. ASL is the heart of it.', show: ['deaf'] } },
    ],
  },
  {
    id: 'daily', title: 'Everyday needs', level: 'beginner', paper: 'leaf', about: 'Food, help and getting comfortable.',
    lessons: [
      { id: 'daily-1', title: 'Eat and drink', signs: ['eat', 'drink', 'water', 'milk'] },
      { id: 'daily-2', title: 'Want, like, more', signs: ['want', 'like', 'dont_like', 'more'], sentences: ['want_water', 'want_more_milk'] },
      { id: 'daily-3', title: 'Help and finish', signs: ['help', 'finish', 'bathroom'], sentences: ['help_please'] },
      { id: 'daily-4', title: 'Home comforts', signs: ['home', 'sleep', 'hot', 'cold'] },
    ],
  },
  {
    id: 'questions', title: 'Ask anything', level: 'intermediate', paper: 'pink', about: 'Question signs, and the face that goes with them.',
    lessons: [
      { id: 'questions-1', title: 'Who, what, where', signs: ['who', 'what', 'where'], sentences: ['bathroom_where', 'name_what'], note: {
        title: 'The question word goes last', body: 'BATHROOM WHERE. YOUR NAME WHAT. And lower your eyebrows while you sign it.', show: ['bathroom', 'where'], faces: wh(2) } },
      { id: 'questions-2', title: 'When, why, how', signs: ['when', 'why', 'how', 'which'], sentences: ['want_which', 'home_when'] },
      { id: 'questions-3', title: 'Questions with your face', signs: [], faceDrill: true, sentences: ['want_more_milk', 'friend_hearing'], note: {
        title: 'Your eyebrows are punctuation', body: 'Brows up asks a yes/no question. Brows down asks who, what, where or why. Same hands, different face, different sentence.', show: ['you', 'happy'], faces: yn(2) } },
    ],
  },
  {
    id: 'feelings', title: 'How you feel', level: 'intermediate', paper: 'marigold', about: 'Feelings live on your face as much as your hands.',
    lessons: [
      { id: 'feelings-1', title: 'Happy, sad, angry', signs: ['happy', 'sad', 'angry'], sentences: ['you_happy', 'sad_why'] },
      { id: 'feelings-2', title: 'Tired, sick, scared', signs: ['tired', 'sick', 'scared'], sentences: ['baby_tired'] },
      { id: 'feelings-3', title: 'Love and other feelings', signs: ['love', 'fine', 'excited', 'bored'] },
    ],
  },
  {
    id: 'time', title: 'When things happen', level: 'intermediate', paper: 'sky', about: 'Yesterday is behind you, tomorrow is ahead.',
    lessons: [
      { id: 'time-1', title: 'Yesterday to tomorrow', signs: ['yesterday', 'today', 'tomorrow', 'now'], sentences: ['tomorrow_meet'], note: {
        title: 'Say when first', body: 'ASL verbs do not change for the past. Put the time at the start and everything after it happens then: YESTERDAY MY FATHER SICK.', show: ['yesterday', 'my', 'father', 'sick'] } },
      { id: 'time-2', title: 'Day and night', signs: ['day', 'morning', 'night', 'week'], sentences: ['father_sick', 'morning_drink'] },
      { id: 'time-3', title: 'The time line', signs: ['time', 'later', 'past', 'future'], note: {
        title: 'Your body is a time line', body: 'Behind your shoulder is the past. Right in front is now. Further out is the future. A longer movement means further away.', show: ['past', 'now', 'future'] } },
    ],
  },
  {
    id: 'mind', title: "What's on your mind", level: 'intermediate', paper: 'turquoise', about: 'Learning, thinking and asking for a repeat.',
    lessons: [
      { id: 'mind-1', title: 'School and work', signs: ['learn', 'teach', 'school', 'work'], sentences: ['school_like'], note: {
        title: 'Topic first', body: 'Name what you are talking about with your brows up, pause, then say something about it. SCHOOL, ME LIKE.', show: ['school', 'me', 'like'], faces: [topic()] } },
      { id: 'mind-2', title: 'Know and understand', signs: ['know', 'dont_know', 'think', 'understand'], sentences: ['sign_understand'] },
      { id: 'mind-3', title: 'Again, slowly', signs: ['again', 'slow', 'remember', 'forget'], sentences: ['again_slow'] },
      { id: 'mind-4', title: 'Books', signs: ['book', 'read'], sentences: ['book_want'] },
    ],
  },
  {
    id: 'actions', title: 'Get things done', level: 'intermediate', paper: 'coral', about: 'Verbs, and saying no with your head.',
    lessons: [
      { id: 'actions-1', title: 'Stop, go, come', signs: ['stop', 'go', 'come'], sentences: ['go_home'] },
      { id: 'actions-2', title: 'Play, drive, see', signs: ['play', 'drive', 'see'] },
      { id: 'actions-3', title: 'Can, need, not', signs: ['can', 'need', 'have', 'not'], sentences: ['drive_not'], note: {
        title: 'Shake your head to say not', body: 'A head shake makes the whole sentence negative. Adding NOT at the end makes it stronger.', show: ['me', 'drive', 'not'], faces: [{ from: 1, to: 2, face: NO, label: 'Head shake: not' }] } },
    ],
  },
  {
    id: 'pairs', title: 'One small change', level: 'advanced', paper: 'leaf', about: 'Signs that differ by a single part.',
    lessons: [
      { id: 'pairs-1', title: 'Summer, ugly, dry', signs: ['summer', 'ugly', 'dry'], note: {
        title: 'Same hand, new place', body: 'SUMMER, UGLY and DRY are one movement at three heights. Aim is everything.', show: ['summer', 'ugly', 'dry'] } },
      { id: 'pairs-2', title: 'Apple or onion', signs: ['apple', 'onion', 'cat', 'bird'] },
      { id: 'pairs-3', title: 'Colors', signs: ['red', 'blue', 'green', 'yellow', 'purple'], note: {
        title: 'Shake the first letter', body: 'Blue, green, yellow and purple all twist the first letter of the English word. Red, black and white have signs of their own.', show: ['blue', 'green', 'yellow'] } },
      { id: 'pairs-4', title: 'Same and different', signs: ['same', 'different', 'black', 'white'], sentences: ['cat_black'] },
    ],
  },
  {
    id: 'space', title: 'Signs that travel', level: 'advanced', paper: 'pink', about: 'Verbs that carry who does what to whom.',
    lessons: [
      { id: 'space-1', title: 'Give and get', signs: ['give_you', 'give_me'], sentences: ['give_book'], note: {
        title: 'The path is the sentence', body: 'Move GIVE from me to you and it means I give you. Move it back and you give me. No extra signs for I or you.', show: ['give_you', 'give_me'] } },
      { id: 'space-2', title: 'Who helps whom', signs: ['help_you', 'help_me'], sentences: ['help_tomorrow'] },
      { id: 'space-3', title: 'Over there', signs: ['there', 'ask_you', 'tell_you'], sentences: ['friend_there'], note: {
        title: 'Park people in space', body: 'Name someone, then point to a spot. From now on that spot is them. Point back to it instead of saying their name again.', show: ['my', 'friend', 'there'] } },
    ],
  },
  {
    id: 'classifiers', title: 'Draw with your hands', level: 'advanced', paper: 'marigold', about: 'Classifiers: a handshape becomes a car, a person, a pair of legs.',
    lessons: [
      { id: 'classifiers-1', title: 'Cars, people, legs', signs: ['cl_vehicle', 'cl_person', 'cl_two_legs'], note: {
        title: 'Show it, do not say it', body: 'First name the thing. Then let a handshape stand in for it and move it exactly the way it moved. This is where ASL turns into film.', show: ['drive', 'cl_vehicle'] } },
    ],
  },
  {
    id: 'stories', title: 'Tell a story', level: 'advanced', paper: 'turquoise', about: 'If, because, and longer sentences.',
    lessons: [
      { id: 'stories-1', title: 'If and because', signs: [], sentences: ['cold_if', 'learn_why'], note: {
        title: 'If lives in your eyebrows', body: 'Raise your brows for the "if" part, drop them for what follows. To say because, ask WHY with raised brows and answer yourself.', show: ['tomorrow', 'cold', 'me', 'go', 'not'], faces: SENTENCES.cold_if.faces } },
      { id: 'stories-2', title: 'Then and now', signs: [], sentences: ['grandma_fine', 'milk_more', 'home_school'], note: {
        title: 'Set the scene', body: 'Good stories go in order: when, where, who, then what happened. Pause between parts and let your face change with them.', show: ['yesterday', 'my', 'grandmother', 'sick'] } },
    ],
  },
]

/** Pairs that differ in exactly one parameter, for "What changed?". */
export const CHANGES: [string, string, Exclude<Param, 'face'>][] = [
  ['mother', 'father', 'place'], ['grandmother', 'grandfather', 'place'], ['brother', 'sister', 'place'], ['man', 'woman', 'place'],
  ['please', 'sorry', 'shape'], ['apple', 'onion', 'place'], ['summer', 'ugly', 'place'], ['ugly', 'dry', 'place'],
  ['give_you', 'give_me', 'move'], ['help_you', 'help_me', 'move'], ['letter_k', 'letter_p', 'palm'], ['letter_u', 'letter_h', 'palm'],
  ['letter_g', 'letter_q', 'palm'], ['num_2', 'letter_v', 'palm'], ['blue', 'green', 'shape'], ['yellow', 'blue', 'shape'],
  ['letter_u', 'letter_v', 'shape'], ['letter_a', 'letter_s', 'shape'], ['num_1', 'num_4', 'shape'], ['num_7', 'num_8', 'shape'],
]

export const LESSONS = COURSE.flatMap((u) => u.lessons.map((l) => ({ ...l, unit: u })))
export const LEVELS: { id: Level; name: string; blurb: string }[] = [
  { id: 'beginner', name: 'Beginner', blurb: 'Meet people, spell names, ask for what you need.' },
  { id: 'intermediate', name: 'Intermediate', blurb: 'Real sentences, with your face doing the grammar.' },
  { id: 'advanced', name: 'Advanced', blurb: 'Use the space around you and tell stories.' },
]
export const unitOf = (signId: string) => COURSE.find((u) => u.lessons.some((l) => l.signs.includes(signId)))
