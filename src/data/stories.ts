import type { Age } from './ages'
import { type Line, type Paper } from './course'
import { line } from './talk'

/** Very short stories in ASL. Watch, answer, then sign one line back. */
export interface Story {
  id: string
  title: string
  about: string
  paper: Paper
  ages: Age[]
  who: number
  lines: Line[]
  asks: { q: string; right: string; not: [string, string] }[]
  /** The line to sign yourself. */
  yours: number
}
const GROWN: Age[] = ['teens', 'adults', 'seniors']
export const STORIES: Story[] = [
  {
    id: 'lost-cat', title: 'Where is the cat?', about: 'A small cat, a big house.', paper: 'marigold', ages: ['kids'], who: 1, yours: 1,
    lines: [line('my cat small', 'My cat is small.'), line('cat where', 'Where is the cat?', 'wh'), line('look bed', 'Look, the bed!'), line('cat sleep', 'The cat is asleep.')],
    asks: [{ q: 'Who is hiding?', right: 'The cat', not: ['The dog', 'The baby'] }, { q: 'Where was it?', right: 'In bed', not: ['In a tree', 'At the store'] }],
  },
  {
    id: 'lion-dream', title: 'The lion dream', about: 'A little bit scary. Not too scary.', paper: 'coral', ages: ['kids'], who: 3, yours: 2,
    lines: [line('night me sleep', 'At night I sleep.'), line('me see lion', 'I see a lion!'), line('lion hungry', 'The lion is hungry.'), line('lion want cookie', 'The lion wants a cookie.'), line('me give_you cookie', 'I give it a cookie.'), line('lion happy', 'The lion is happy.')],
    asks: [{ q: 'What did the lion want?', right: 'A cookie', not: ['A banana', 'A friend'] }, { q: 'How did it feel at the end?', right: 'Happy', not: ['Angry', 'Sad'] }],
  },
  {
    id: 'party', title: 'The wrong party', about: 'A gift, a door and a surprise.', paper: 'pink', ages: GROWN, who: 3, yours: 1,
    lines: [
      line('yesterday my friend have party', 'Yesterday my friend had a party.'), line('me buy gift', 'I bought a present.'), line('me walk house open door', 'I walked to the house and opened the door.'),
      line('many person me know not', "There were many people. I didn't know them."), line('wrong house', 'It was the wrong house!'), line('me laugh', 'I laughed.'),
    ],
    asks: [{ q: 'What did they bring?', right: 'A present', not: ['A cake', 'A book'] }, { q: 'What went wrong?', right: 'It was the wrong house', not: ['The door was closed', 'The party was over'] }],
  },
  {
    id: 'coffee', title: 'One quiet morning', about: 'Coffee, a dog, and no more quiet.', paper: 'turquoise', ages: ['adults', 'seniors'], who: 1, yours: 0,
    lines: [
      line('morning quiet me drink coffee', 'It was a quiet morning. I was drinking coffee.'), line('my dog see cat', 'My dog saw a cat.'), line('dog go', 'Off went the dog.'),
      line('my coffee finish', 'That was the end of my coffee.'), line('now me clothes brown', 'Now my clothes are brown.'),
    ],
    asks: [{ q: 'What did the dog see?', right: 'A cat', not: ['A bird', 'A cookie'] }, { q: 'Why are the clothes brown?', right: 'The coffee went over them', not: ['They are old', 'The dog slept on them'] }],
  },
  {
    id: 'movie', title: 'Movie night', about: 'Two friends, one train.', paper: 'sky', ages: ['teens', 'adults'], who: 0, yours: 3,
    lines: [
      line('me friend want see movie', 'My friend and I wanted to see a movie.'), line('train come later', 'The train came late.'), line('movie first finish', 'The first movie was over.'),
      line('friend sad', 'My friend was sad.'), line('me have idea', 'I had an idea.'), line('home movie ice_cream better', 'A movie at home with ice cream. Better!'),
    ],
    asks: [{ q: 'Why did they miss the movie?', right: 'The train came late', not: ['They fell asleep', 'They had no money'] }, { q: 'What did they do instead?', right: 'Watched one at home', not: ['Went dancing', 'Went to bed'] }],
  },
  {
    id: 'finally', title: 'The long way to learn', about: 'About trying again. And again.', paper: 'leaf', ages: GROWN, who: 2, yours: 4,
    lines: [
      line('first me sign bad', 'At first I signed badly.'), line('me forget many', 'I forgot a lot.'), line('my sister patient', 'My sister was patient.'),
      line('again again again', 'Again, and again, and again.'), line('pah me understand', 'Finally, I understood!'), line('me proud', 'I was proud.'),
    ],
    asks: [{ q: 'Who helped?', right: 'Their sister', not: ['Their teacher', 'A doctor'] }, { q: 'How do they feel now?', right: 'Proud', not: ['Bored', 'Scared'] }],
  },
]
export const storiesFor = (age: Age) => STORIES.filter((s) => s.ages.includes(age))
