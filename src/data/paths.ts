import type { Age } from './ages'
import { COURSE, type Lesson, SENTENCES, type Unit } from './course'
import { ENGLISH_IDIOM, IDIOM } from './idioms'

/**
 * The way through the signs for each age. Teens and adults share the main course.
 * Older learners get the same lessons with health and everyday talk moved up. Children
 * get their own short lessons, because the main course leans on reading.
 */
const kid = (id: string, title: string, about: string, paper: Unit['paper'], lessons: [string, string, string[]?][]): Unit => ({
  id: `kids-${id}`, title, about, paper, level: 'beginner',
  lessons: lessons.map(([name, signs, sentences], i): Lesson => ({ id: `kids-${id}-${i + 1}`, title: name, signs: signs ? signs.split(' ') : [], sentences, young: true })),
})
export const KIDS: Unit[] = [
  kid('hello', 'Say hello', 'Wave, smile, say please.', 'marigold', [
    ['Hello', 'hello goodbye i_love_you'], ['Please and thank you', 'please thank_you sorry'], ['You and me', 'me you friend'], ['Yes and no', 'yes no stop'],
  ]),
  kid('animals', 'Animals', 'Grow whiskers. Grow a trunk.', 'leaf', [
    ['Pets', 'cat dog fish'], ['On the farm', 'cow horse duck'], ['Wild ones', 'elephant bear monkey'], ['Little ones', 'mouse rabbit turtle'], ['Wings and mud', 'bird butterfly pig'],
  ]),
  kid('food', 'Yum', 'Ask for a snack.', 'coral', [
    ['Snack time', 'eat cookie more'], ['Fruit', 'apple banana want', ['kid_banana']], ['Drinks', 'milk water drink', ['kid_milk']], ['Treats', 'candy ice_cream like', ['kid_ice']],
  ]),
  kid('family', 'My family', 'Everyone you hug.', 'turquoise', [
    ['Mom and dad', 'mother father baby'], ['Brothers and sisters', 'brother sister my', ['kid_brother']], ['Grandparents', 'grandmother grandfather love', ['kid_grandma']],
  ]),
  kid('feelings', 'Feelings', 'Show it on your face.', 'pink', [
    ['Happy and sad', 'happy sad angry'], ['Not so good', 'scared tired hurt', ['kid_tired']], ['Funny', 'funny excited fine'],
  ]),
  kid('colors', 'Colors', 'Shake a rainbow.', 'sky', [
    ['Red, blue, yellow', 'red blue yellow'], ['Green, black, white', 'green black white', ['kid_cat']], ['Orange and brown', 'orange brown chocolate'],
  ]),
  kid('play', 'Play outside', 'Games, rain and stars.', 'leaf', [
    ['Let us play', 'play game dance', ['kid_play']], ['Weather', 'rain snow wind'], ['Look up', 'star tree flower'], ['Sun and moon', 'sun moon look', ['kid_look']],
  ]),
  kid('safari', 'Safari', 'Roar. Then hop.', 'coral', [
    ['Big cats', 'lion tiger zebra', ['kid_lion']], ['Tall and wide-eyed', 'giraffe wolf owl'], ['Tiny ones', 'frog bee bug'],
  ]),
  kid('party', 'Party', 'Presents, hats and trains.', 'pink', [
    ['Toys', 'toy hat gift', ['kid_toy']], ['Let us go', 'train airplane boat'], ['Party time', 'party open cute', ['kid_party']], ['Hide and seek', 'hide find close'], ['Laugh and cry', 'laugh cry wake'],
  ]),
  kid('bedtime', 'Bedtime', 'Wash, sleep, good night.', 'turquoise', [
    ['Getting ready', 'wash bathroom help'], ['Clothes', 'clothes shoes'], ['Good night', 'bed sleep night'],
  ]),
  kid('more', 'Say more', 'Two signs are good. Three are a sentence.', 'sky', [
    ['Big and small', 'big small same', ['kid_big']], ['Where is it?', 'where who what', ['kid_where']], ['Book time', 'book read school', ['kid_read']], ['Give me some', 'give_me give_you egg', ['kid_give']], ['Hungry and thirsty', 'hungry thirsty bread', ['kid_water']],
  ]),
  kid('tales', 'Tiny stories', 'You know the signs. Now tell it.', 'marigold', [
    ['Snack thieves', '', ['tale_dog', 'tale_cat', 'tale_monkey']], ['Big and little', '', ['tale_elephant', 'tale_mouse', 'tale_bear']], ['At home', '', ['tale_mother', 'tale_father']],
    ['In the garden', '', ['tale_flower', 'tale_frog']], ['Lost and found', '', ['tale_hat', 'tale_find']],
  ]),
  kid('count', 'Count', 'One hand is enough.', 'marigold', [
    ['1, 2, 3', 'num_1 num_2 num_3'], ['4 and 5', 'num_4 num_5'], ['6, 7, 8', 'num_6 num_7 num_8'], ['9 and 10', 'num_9 num_10'],
  ]),
]

const early = ['hello', 'people', 'culture', 'daily', 'health', 'questions', 'talk', 'feelings']
const SENIORS = [...early.map((id) => COURSE.find((u) => u.id === id)!), ...COURSE.filter((u) => !early.includes(u.id))]

/** A lesson is found by id in any path, so links and saved progress keep working when the age changes. */
export const pathFor = (age: Age): Unit[] => (age === 'kids' ? KIDS : age === 'seniors' ? SENIORS : COURSE)
const flat = (units: Unit[]) => units.flatMap((u) => u.lessons.map((l) => ({ ...l, unit: u })))
export const lessonsFor = (age: Age) => flat(pathFor(age))
export const ALL_LESSONS = [...flat(COURSE), ...flat(KIDS)]
/** Seniors see their path in one list; levels would put health after spelling. */
export const byLevel = (age: Age) => age === 'teens' || age === 'adults'

/** What a lesson looks like from outside. Some teach no new signs, only what to do with them. */
export function signsOf(l: Lesson): string[] {
  if (l.signs.length) return l.signs
  const [idiom, english, sentence, spelled] = [l.idioms?.[0], l.english?.[0], l.sentences?.[0], l.words?.[0]]
  if (idiom) return IDIOM[idiom].signs
  if (english) return ENGLISH_IDIOM[english].signs
  if (sentence) return SENTENCES[sentence].signs
  if (spelled) return [...spelled].map((c) => `letter_${c}`)
  return l.note?.show ?? ['hello']
}
export const kindOf = (l: Lesson) => (l.know ? 'Good to know' : l.idioms || l.english ? 'Idioms' : l.sentences ? 'Sentences' : l.words ? 'Spelling' : 'Practice')
