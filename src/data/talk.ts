import { type Age } from './ages'
import { ASK, type Line, type Paper, WH } from './course'

export interface Reply extends Line {
  /** The other person did not expect this; they tell you why. */
  off?: string
}
export interface Scene {
  id: string
  title: string
  about: string
  paper: Paper
  ages: Age[]
  who: number
  /** They sign, you answer. */
  turns: { they: Line; you: Reply[] }[]
  /** Their last word. */
  end: Line
}
export const line = (signs: string, en: string, face?: 'yn' | 'wh'): Line => {
  const list = signs.split(' ')
  return {
    signs: list, en,
    faces: face && [{ from: 0, to: list.length - 1, face: face === 'yn' ? ASK : WH, label: face === 'yn' ? 'Brows up' : 'Brows down' }],
  }
}
const off = (signs: string, en: string, why: string): Reply => ({ ...line(signs, en), off: why })
const GROWN: Age[] = ['adults', 'seniors', 'teens']

/** Short conversations. Every reply on offer is something you might really sign; a few just do not fit. */
export const SCENES: Scene[] = [
  {
    id: 'playground', title: 'Come and play', about: 'A new friend at the playground.', paper: 'leaf', ages: ['kids'], who: 0,
    turns: [
      { they: line('hello', 'Hi!'), you: [line('hello', 'Hi!'), off('goodbye', 'Bye!', 'Going already? You only just met.')] },
      { they: line('you want play', 'Do you want to play?', 'yn'), you: [line('yes', 'Yes!'), line('no thank_you', 'No, thank you.')] },
      { they: line('you like dog', 'Do you like dogs?', 'yn'), you: [line('me like dog', 'I like dogs.'), line('me like cat', 'I like cats.')] },
    ],
    end: line('you funny', "You're funny!"),
  },
  {
    id: 'snack', title: 'Snack time', about: 'Ask for what you want.', paper: 'coral', ages: ['kids'], who: 1,
    turns: [
      { they: line('you hungry', 'Are you hungry?', 'yn'), you: [line('yes', 'Yes!'), line('me thirsty', "I'm thirsty.")] },
      { they: line('you want what', 'What do you want?', 'wh'), you: [line('cookie please', 'A cookie, please.'), line('banana please', 'A banana, please.')] },
      { they: line('you want more', 'Do you want more?', 'yn'), you: [line('more please', 'More, please.'), line('finish thank_you', 'All done, thank you.')] },
    ],
    end: line('good', 'Good!'),
  },
  {
    id: 'bedtime', title: 'Good night', about: 'Getting ready for bed.', paper: 'turquoise', ages: ['kids'], who: 2,
    turns: [
      { they: line('you tired', 'Are you tired?', 'yn'), you: [line('yes me tired', "Yes, I'm tired."), line('no me want play', 'No, I want to play!')] },
      { they: line('you want book', 'Do you want a book?', 'yn'), you: [line('book please', 'A book, please.'), line('me want sleep', 'I want to sleep.')] },
    ],
    end: line('i_love_you', 'I love you.'),
  },
  {
    id: 'meet', title: 'Meet somebody new', about: 'Names, where you live, whether you are Deaf or hearing.', paper: 'marigold', ages: GROWN, who: 1,
    turns: [
      { they: line('hello your name what', "Hi, what's your name?", 'wh'), you: [line('hello my name letter_s letter_a letter_m', "Hi, my name is Sam."), off('nice meet you', 'Nice to meet you.', 'Friendly, but they still do not know your name.')] },
      { they: line('nice meet you you deaf', 'Nice to meet you. Are you Deaf?', 'yn'), you: [line('me hearing me learn sign', "I'm hearing. I'm learning to sign."), line('yes me deaf', "Yes, I'm Deaf.")] },
      { they: line('you live where', 'Where do you live?', 'wh'), you: [line('me live there', 'I live over there.'), line('again slow please', 'Again, slowly please.')] },
    ],
    end: line('good see you later', 'Good. See you later!'),
  },
  {
    id: 'cafe', title: 'Order a coffee', about: 'Say what you want, and how you pay.', paper: 'coral', ages: GROWN, who: 3,
    turns: [
      { they: line('hello you want what', 'Hello, what would you like?', 'wh'), you: [line('coffee please', 'Coffee, please.'), line('water please', 'Water, please.')] },
      { they: line('you hungry want eat', 'Are you hungry? Do you want food?', 'yn'), you: [line('yes egg bread', 'Yes, egg on bread.'), line('cookie please', 'A cookie, please.'), line('no thank_you', 'No, thank you.')] },
      { they: line('hot careful', "It's hot, be careful."), you: [line('thank_you', 'Thank you.'), off('goodbye', 'Bye.', 'That works, but a thank you is warmer.')] },
    ],
    end: line('welcome', 'You are welcome.'),
  },
  {
    id: 'doctor', title: 'See a doctor', about: 'Explain what is wrong and ask for an interpreter.', paper: 'sky', ages: ['adults', 'seniors'], who: 4,
    turns: [
      { they: line('hello you sick', 'Hello, are you sick?', 'yn'), you: [line('yes me hurt', "Yes, I'm in pain."), line('me want interpreter please', 'I want an interpreter, please.')] },
      { they: line('hurt where', 'Where does it hurt?', 'wh'), you: [line('hurt there', 'It hurts there.'), line('again slow please', 'Again, slowly please.')] },
      { they: line('you need medicine', 'You need medicine.'), you: [line('please write', 'Please write it down.'), line('me understand thank_you', 'I understand, thank you.')] },
      { they: line('tomorrow come again', 'Come again tomorrow.'), you: [line('time what', 'What time?', 'wh'), line('fine thank_you', 'Fine, thank you.')] },
    ],
    end: line('careful goodbye', 'Take care, bye.'),
  },
  {
    id: 'emergency', title: 'Get help fast', about: 'The signs you hope you never need.', paper: 'pink', ages: GROWN, who: 2,
    turns: [
      { they: line('what', "What's going on?", 'wh'), you: [line('emergency', "It's an emergency!"), line('help me please', 'Help me, please.')] },
      { they: line('you hurt', 'Are you hurt?', 'yn'), you: [line('yes me need doctor', 'Yes, I need a doctor.'), line('no fire there', 'No, there is a fire over there.')] },
      { they: line('me phone', "I'll call."), you: [line('thank_you', 'Thank you.'), line('phone hospital', 'Call the hospital.')] },
    ],
    end: line('wait me help_you', "Wait here. I'll help you."),
  },
  {
    id: 'dinner', title: 'Family dinner', about: 'Relatives, food and a little gossip.', paper: 'leaf', ages: ['adults', 'seniors'], who: 0,
    turns: [
      { they: line('welcome sit', 'Welcome, sit down.'), you: [line('thank_you nice house', 'Thank you. Nice house.'), line('bathroom where', 'Where is the bathroom?', 'wh')] },
      { they: line('your daughter fine', 'Is your daughter well?', 'yn'), you: [line('yes daughter marry', 'Yes, she got married.'), line('my daughter work now', "She's working now.")] },
      { they: line('you want more', 'Do you want more?', 'yn'), you: [line('yes good', "Yes, it's good."), line('finish thank_you', "I'm done, thank you.")] },
    ],
    end: line('come again', 'Come again!'),
  },
  {
    id: 'school', title: 'After school', about: 'Homework, games and a plan for the weekend.', paper: 'turquoise', ages: ['teens'], who: 3,
    turns: [
      { they: line('school finish you want go', "School's done. Do you want to go out?", 'yn'), you: [line('yes where', 'Yes, where?', 'wh'), line('me tired later', "I'm tired. Later.")] },
      { they: line('store buy new shoes', 'To the store, to buy new shoes.'), you: [line('me need money', 'I need money.'), line('ready go', "I'm ready, let's go.")] },
      { they: line('tomorrow play game', 'Do you want to play a game tomorrow?', 'yn'), you: [line('yes you wrong', "Yes. You'll be so wrong."), line('me can', 'I can.'), line('friend come', 'My friend is coming too.')] },
    ],
    end: line('phone me', 'Call me!'),
  },
  {
    id: 'grandchild', title: 'Visit from a grandchild', about: 'Slow, warm, and mostly about cookies.', paper: 'marigold', ages: ['seniors'], who: 1,
    turns: [
      { they: line('hello grandmother grandfather', 'Hello, Grandma and Grandpa!'), you: [line('me love you', 'I love you.'), line('come sit', 'Come and sit down.')] },
      { they: line('me hungry', "I'm hungry."), you: [line('you want cookie', 'Do you want a cookie?', 'yn'), line('wait please', 'Wait, please.')] },
      { they: line('you want play', 'Do you want to play?', 'yn'), you: [line('yes ready', "Yes, I'm ready."), line('me tired later', "I'm tired. Later.")] },
    ],
    end: line('i_love_you', 'I love you.'),
  },
  {
    id: 'safari', title: 'Animal quiz', about: 'Which one do you like?', paper: 'coral', ages: ['kids'], who: 3,
    turns: [
      { they: line('you like animal', 'Do you like animals?', 'yn'), you: [line('yes', 'Yes!'), line('me like cat', 'I like cats.')] },
      { they: line('look lion', 'Look, a lion!'), you: [line('me scared', "I'm scared."), line('lion cute', 'The lion is cute.')] },
      { they: line('you want see tiger', 'Do you want to see a tiger?', 'yn'), you: [line('yes please', 'Yes, please.'), line('no me go home', "No, I'm going home.")] },
    ],
    end: line('you funny', "You're funny!"),
  },
  {
    id: 'plans', title: 'Make a plan', about: 'A movie, a party, or neither.', paper: 'pink', ages: GROWN, who: 0,
    turns: [
      { they: line('tomorrow you busy', 'Are you busy tomorrow?', 'yn'), you: [line('no me have time', "No, I have time."), line('maybe why', 'Maybe. Why?', 'wh')] },
      { they: line('movie you want see', 'Do you want to see a movie?', 'yn'), you: [line('yes which movie', 'Yes, which movie?', 'wh'), line('party better', 'A party is better.'), off('me sleep', "I'm asleep.", 'That is a strange answer to a friend standing in front of you.')] },
      { they: line('go there how', 'How do we get there?', 'wh'), you: [line('me drive', "I'll drive."), line('train easy', 'The train is easy.')] },
    ],
    end: line('good see you tomorrow', 'Good. See you tomorrow!'),
  },
  {
    id: 'news', title: 'Good news', about: 'Somebody finally did it. Be happy for them.', paper: 'leaf', ages: GROWN, who: 2,
    turns: [
      { they: line('pah school finish', 'Finally, school is over!'), you: [line('me proud you', "I'm proud of you."), line('true', 'Really?', 'yn')] },
      { they: line('now me have new work', 'I have a new job now.'), you: [line('good work where', 'Great! Where do you work?', 'wh'), line('you lucky', "You're lucky.")] },
      { they: line('tomorrow party you come', 'There is a party tomorrow. Are you coming?', 'yn'), you: [line('yes me promise', 'Yes, I promise.'), line('sorry me busy', "Sorry, I'm busy.")] },
    ],
    end: line('thank_you friend', 'Thank you, my friend.'),
  },
]
/** Puts the learner's own name where the script says Sam. */
export const withName = (r: Reply, spelled: string[], name: string): Reply => {
  const at = r.signs.findIndex((s, i) => s === 'name' && r.signs[i - 1] === 'my')
  return at < 0 || !spelled.length ? r : { ...r, signs: [...r.signs.slice(0, at + 1), ...spelled], en: r.en.replace('Sam', name) }
}
export const scenesFor = (age: Age) => SCENES.filter((s) => s.ages.includes(age))

export interface Phrase extends Line {
  id: string
}
const say = (id: string, signs: string, en: string, face?: 'yn' | 'wh'): Phrase => ({ id, ...line(signs, en, face) })
/** To show somebody: they read the English, you sign along. */
export const PHRASES: { title: string; list: Phrase[] }[] = [
  { title: 'When you get stuck', list: [
    say('slow', 'again slow please', 'Could you sign that again, slowly?'),
    say('learning', 'me learn sign', "I'm learning to sign."),
    say('write', 'please write', 'Could you write it down, please?'),
    say('spell', 'me not understand', "I don't understand."),
    say('deaf', 'me deaf', "I'm Deaf."),
    say('interp', 'me need interpreter', 'I need an ASL interpreter, please.'),
  ] },
  { title: 'Out and about', list: [
    say('bath', 'bathroom where', 'Where is the bathroom?', 'wh'),
    say('coffee', 'coffee please', 'A coffee, please.'),
    say('buy', 'me want buy', 'I want to buy this.'),
    say('wait', 'wait please', 'Please wait a moment.'),
    say('time', 'time what', 'What time is it?', 'wh'),
  ] },
  { title: 'If something is wrong', list: [
    say('help', 'help me please', 'Please help me.'),
    say('emergency', 'emergency', 'This is an emergency.'),
    say('hurt', 'me hurt', "I'm hurt."),
    say('doc', 'me need doctor', 'I need a doctor.'),
    say('police', 'please phone police', 'Please call the police.'),
    say('med', 'my medicine where', 'Where is my medicine?', 'wh'),
  ] },
  { title: 'Being kind', list: [
    say('meet', 'nice meet you', 'Nice to meet you.'),
    say('thanks', 'thank_you', 'Thank you.'),
    say('sorry', 'sorry', "I'm sorry."),
    say('how', 'you fine', 'Are you okay?', 'yn'),
    say('ily', 'i_love_you', 'I love you.'),
    say('proud', 'me proud you', "I'm proud of you."),
    say('lucky', 'good letter_l letter_u letter_c letter_k', 'Good luck!'),
  ] },
  { title: 'Making plans', list: [
    say('busy', 'tomorrow you busy', 'Are you busy tomorrow?', 'yn'),
    say('party', 'you want go party', 'Do you want to go to a party?', 'yn'),
    say('maybe', 'maybe later', 'Maybe later.'),
    say('idea', 'me have idea', 'I have an idea.'),
    say('train', 'train come when', 'When does the train come?', 'wh'),
  ] },
  { title: 'Keeping a chat alive', list: [
    say('isee', 'oh_i_see', 'Oh, I see.'),
    say('really', 'true', 'Really?', 'yn'),
    say('feel', 'you feel how', 'How do you feel?', 'wh'),
    say('fav', 'your favorite what', 'What is your favorite?', 'wh'),
  ] },
]
export const phrase = (id: string) => PHRASES.flatMap((p) => p.list).find((p) => p.id === id)
