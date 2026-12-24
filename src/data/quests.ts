import type { Age } from './ages'
import type { Line, Paper } from './course'
import { line } from './talk'

/**
 * Stories you steer with your hands: sign one of the words on offer and the story goes there.
 * The coach only has to tell two or three quite different signs apart, which it does well
 * (tests/quests.test.ts checks every fork). `picks` maps a sign to the next stop; a stop
 * without picks is an ending.
 */
export interface Stop {
  they: Line
  picks?: Record<string, string>
}
export interface Quest {
  id: string
  title: string
  about: string
  paper: Paper
  ages: Age[]
  who: number
  stops: Record<string, Stop> & { start: Stop }
}
const at = (they: Line, picks?: Record<string, string>): Stop => ({ they, picks })
const GROWN: Age[] = ['teens', 'adults', 'seniors']

export const QUESTS: Quest[] = [
  {
    id: 'lost-dog', title: 'Where is my dog?', about: 'Look in the bed, the tree or the rain.', paper: 'leaf', ages: ['kids'], who: 0,
    stops: {
      start: at(line('my dog where', 'Where is my dog?', 'wh'), { bed: 'bed', tree: 'tree' }),
      house: at(line('look cat sleep', 'Look, the cat is asleep.'), { bed: 'bed', door: 'door' }),
      bed: at(line('look my toy', 'Look, my toy!'), { door: 'door', house: 'house' }),
      door: at(line('now rain', "It's raining now."), { hat: 'hat', tree: 'tree' }),
      tree: at(line('look bird', 'Look, a bird!'), { flower: 'flower', water: 'water' }),
      flower: at(line('bee careful', 'A bee! Be careful!'), { house: 'house', water: 'water' }),
      hat: at(line('dog hide funny', 'The dog was hiding. So funny!')),
      water: at(line('dog play water', 'The dog is playing in the water!')),
    },
  },
  {
    id: 'far-away', title: 'A trip far away', about: 'Go by boat or by airplane. Somebody is hungry there.', paper: 'sky', ages: ['kids'], who: 3,
    stops: {
      start: at(line('you want go', 'Do you want to go?', 'yn'), { boat: 'boat', airplane: 'plane' }),
      boat: at(line('look big fish', 'Look, a big fish!'), { turtle: 'turtle', duck: 'duck' }),
      turtle: at(line('turtle slow', 'The turtle is slow.'), { tree: 'tree', flower: 'flower' }),
      duck: at(line('duck funny', 'The duck is funny.'), { tree: 'tree', sleep: 'sleep' }),
      plane: at(line('look moon', 'Look, the moon!'), { star: 'star', sleep: 'sleep' }),
      star: at(line('look owl', 'Look, an owl!'), { tree: 'tree', sleep: 'sleep' }),
      flower: at(line('butterfly beautiful', 'The butterfly is beautiful.'), { tree: 'tree', sleep: 'sleep' }),
      tree: at(line('monkey hungry', 'The monkey is hungry.'), { banana: 'banana', cookie: 'cookie' }),
      banana: at(line('monkey happy', 'The monkey is happy! You have a new friend.')),
      cookie: at(line('monkey want more', 'The monkey wants more!')),
      sleep: at(line('me dream lion', 'I had a dream about a lion.')),
    },
  },
  {
    id: 'party', title: 'Late for the party', about: 'The train has gone. How do you get there?', paper: 'pink', ages: GROWN, who: 2,
    stops: {
      start: at(line('party now you where', 'The party is on now. Where are you?', 'wh'), { train: 'train', walk: 'walk' }),
      train: at(line('sorry train finish', 'Sorry, no more trains.'), { phone: 'phone', walk: 'walk' }),
      phone: at(line('my friend drive come', 'My friend is driving over.'), { music: 'music', gift: 'gift' }),
      walk: at(line('look dog big', 'Look, a big dog.'), { play: 'play', home: 'home' }),
      play: at(line('dog happy', 'The dog is happy. It follows you.'), { gift: 'gift', music: 'music' }),
      home: at(line('me tired', "I'm tired. No party tonight.")),
      gift: at(line('thank_you beautiful', 'Thank you, it is beautiful!')),
      music: at(line('music good you dance', 'The music is good. Do you dance?', 'yn')),
    },
  },
  {
    id: 'visit', title: 'Somebody is coming', about: 'Your daughter is on her way and the coffee is finished.', paper: 'marigold', ages: GROWN, who: 4,
    stops: {
      start: at(line('my daughter come today', 'My daughter is coming today.'), { coffee: 'coffee', store: 'store' }),
      coffee: at(line('coffee finish', 'The coffee is finished.'), { store: 'store', water: 'water' }),
      store: at(line('you want what', 'What do you want?', 'wh'), { flower: 'flower', bread: 'bread' }),
      flower: at(line('flower beautiful', 'The flowers are beautiful.'), { home: 'home', bread: 'bread' }),
      bread: at(line('careful bread hot', 'Careful, the bread is hot.'), { home: 'home', cheese: 'cheese' }),
      cheese: at(line('bread cheese good', 'Bread and cheese. Good!'), { home: 'home', phone: 'phone' }),
      water: at(line('water fine', 'Water is fine.'), { phone: 'phone', home: 'home' }),
      phone: at(line('my daughter now train', 'My daughter is on the train now.'), { home: 'home', sleep: 'sleep' }),
      home: at(line('my daughter there door', 'My daughter is at the door.'), { open: 'open', hide: 'hide' }),
      open: at(line('me happy you come', "I'm happy you came.")),
      hide: at(line('you hide funny', 'You were hiding. Very funny.')),
      sleep: at(line('wake daughter there', 'Wake up! Your daughter is here.')),
    },
  },
]
export const questsFor = (age: Age) => QUESTS.filter((q) => q.ages.includes(age))
