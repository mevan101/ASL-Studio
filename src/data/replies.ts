import type { Line } from './course'
import { line } from './talk'

/** Somebody signs to you. What would you say back? Only one answer fits. */
export interface Ask {
  they: Line
  right: string
  not: [string, string]
}
const ask = (signs: string, en: string, right: string, not: [string, string], face?: 'yn' | 'wh'): Ask => ({ they: line(signs, en, face), right, not })
/** Easier ones first; the wrong answers usually fit another question word. */
export const ASKED: Ask[] = [
  ask('your name what', 'What is your name?', "I'm Sam.", ["I'm fine.", 'At home.'], 'wh'),
  ask('you hungry', 'Are you hungry?', "Yes, let's eat.", ['At eight.', "She's my aunt."], 'yn'),
  ask('thank_you', 'Thank you.', "You're welcome.", ['In the morning.', "No, it's green."]),
  ask('bathroom where', 'Where is the bathroom?', 'Next to the door.', ['In ten minutes.', 'My brother.'], 'wh'),
  ask('help me please', 'Help me, please.', 'Of course. What do you need?', ['Thanks, I will.', 'It was yesterday.']),
  ask('you live where', 'Where do you live?', 'In Chicago.', ['Since Monday.', 'With pleasure.'], 'wh'),
  ask('you like dog', 'Do you like dogs?', 'Yes, I have two.', ['Under the table.', "I'm nine."], 'yn'),
  ask('you feel how', 'How do you feel?', 'A bit tired.', ['By train.', "It's blue."], 'wh'),
  ask('me sick', "I'm sick.", 'Oh no. Do you need anything?', ['Congratulations!', 'Me too, I love it.']),
  ask('train come when', 'When does the train come?', 'In ten minutes.', ['On the left.', 'Because it is late.'], 'wh'),
  ask('now rain', "It's raining now.", "I'll get my hat.", ["I'll have two.", 'Nice to meet you.']),
  ask('you cry why', 'Why are you crying?', 'My dog is sick.', ['On the table.', 'Two, please.'], 'wh'),
  ask('party when', 'When is the party?', 'Tomorrow night.', ['With my cousin.', 'At the store.'], 'wh'),
  ask('there who', 'Who is that?', 'My brother.', ['Over there.', 'Because I like it.'], 'wh'),
  ask('you understand', 'Do you understand?', 'Not really. Again, please.', ['My name is Ana.', 'At school.'], 'yn'),
  ask('coffee milk you want which', 'Coffee or milk: which do you want?', 'Coffee, please.', ['Yes.', 'Tomorrow.'], 'wh'),
  ask('tomorrow my daughter marry', 'My daughter is getting married tomorrow.', 'Congratulations!', ["I'm sorry to hear that.", 'Is it raining?']),
  ask('sign hard', 'Signing is hard.', "Keep going, you're doing well.", ['It is in the kitchen.', 'Half past two.']),
  ask('movie your favorite what', 'What is your favorite movie?', 'Anything funny.', ['At the movies.', 'Yes, I did.'], 'wh'),
  ask('tomorrow you busy', 'Are you busy tomorrow?', 'No, why?', ['Yes, it was.', 'With milk, please.'], 'yn'),
]

/** Three signs, one that does not belong with the other two. */
export const FAMILIES: { name: string; signs: string[] }[] = [
  { name: 'animals', signs: ['cat', 'dog', 'horse', 'cow', 'elephant', 'monkey', 'rabbit', 'lion', 'turtle', 'butterfly', 'bear', 'duck'] },
  { name: 'food and drinks', signs: ['apple', 'banana', 'cookie', 'ice_cream', 'milk', 'water', 'bread', 'cheese', 'egg', 'candy'] },
  { name: 'family', signs: ['mother', 'father', 'brother', 'sister', 'baby', 'grandmother', 'grandfather'] },
  { name: 'feelings', signs: ['happy', 'sad', 'angry', 'tired', 'scared', 'excited'] },
  { name: 'colors', signs: ['red', 'blue', 'green', 'yellow', 'black', 'white', 'brown'] },
  { name: 'things in the sky', signs: ['rain', 'snow', 'wind', 'sun', 'moon', 'star'] },
  { name: 'ways to travel', signs: ['train', 'airplane', 'boat', 'drive', 'walk'] },
  { name: 'things at home', signs: ['house', 'door', 'bed', 'table'] },
]
