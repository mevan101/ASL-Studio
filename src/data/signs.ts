import { type Face, K, type Key, type Motion, type Sign } from '../core/sign'
import { add, type V3 } from '../core/vec'

/**
 * The vocabulary. Every sign is written once, for the dominant hand, and that one
 * description drives the 3D signer, the camera coach and the "what changed?" quiz.
 * `how` is the plain-language version. Regional and personal variants exist for many
 * of these; see docs/ADDING_SIGNS.md before changing one.
 */
type Extra = { other?: Sign['other']; motion?: Motion; face?: Face; hook?: string }
const list: Sign[] = []
let topic = ''
const sign = (id: string, en: string, keys: Key[], how: string, x: Extra = {}) => {
  list.push({ id, gloss: id.replace(/_/g, '-').toUpperCase(), en: en.split(', '), keys, how, topic, ...x })
}
/** Contact, coming in from `away`. */
const tap = (k: Key, away: V3): Key[] => [{ ...k, o: add(k.o, away) }, k]
const twice: Motion = { repeat: 1, beat: 0.2 }

// ---------------------------------------------------------------- fingerspelling
topic = 'letters'
const letter = (c: string, shape: string, how: string, palm = 'out', dir = 'up') => {
  sign(`letter_${c}`, c.toUpperCase(), [K(shape, 'front', 'palm', palm, dir)], how)
  list[list.length - 1].gloss = c.toUpperCase()
}
letter('a', 'A', 'Fist with the thumb standing beside your index finger.')
letter('b', 'B', 'Four fingers straight up and together, thumb folded across your palm.')
letter('c', 'C', 'Curve your whole hand into a C. Turn it slightly so the gap shows.', 'contra+out')
letter('d', 'D', 'Index finger up. The other fingertips meet your thumb in a circle.')
letter('e', 'E', 'Curl your fingertips down until they rest on your folded thumb.')
letter('f', 'F', 'Index fingertip and thumb touch. The other three fan out.')
letter('g', 'G', 'Point index and thumb sideways, parallel, like measuring something small.', 'in', 'contra')
letter('h', 'U', 'Point index and middle finger sideways, together.', 'in', 'contra')
letter('i', 'I', 'Fist with the pinky straight up.')
sign('letter_j', 'J', [
  K('I', 'front', 'pinky', 'out', 'up', [0, 0.1, 0]),
  K('I', 'front', 'pinky', 'contra+out*0.4', 'up+out*0.3', [0, 0.0, 0.03]),
  K('I', 'front', 'pinky', 'in', 'up+contra', [0.07, 0.03, 0]),
], 'Make an I, then draw a J in the air with your pinky.', { motion: { beat: 0.32 } })
list[list.length - 1].gloss = 'J'
letter('k', 'K', 'Index up, middle finger angled forward, thumb tip on the middle finger.')
letter('l', 'L', 'Index up, thumb out. It looks like an L.')
letter('m', 'M', 'Drape three fingers over your thumb.')
letter('n', 'N', 'Drape two fingers over your thumb.')
letter('o', 'O', 'All fingertips meet the thumb in a round O.', 'contra+out')
letter('p', 'K', 'Make a K, then tip it forward so it points at the floor.', 'down+in', 'out+down')
letter('q', 'G', 'Make a G, then point it at the floor.', 'in+ipsi*0.3', 'down+out*0.5')
letter('r', 'R', 'Cross your middle finger over your index finger.')
letter('s', 'S', 'Fist with the thumb wrapped across the front.')
letter('t', 'T', 'Fist with the thumb tip poking up between index and middle.')
letter('u', 'U', 'Index and middle finger straight up, touching.')
letter('v', 'V', 'Index and middle finger up, apart.')
letter('w', 'W', 'Three fingers up and apart, thumb holding the pinky.')
letter('x', 'X', 'Hook your index finger like a pirate.')
letter('y', 'Y', 'Thumb and pinky out, the rest folded.')
sign('letter_z', 'Z', [
  K('1', 'front', 'index', 'out', 'up+out*0.4', [0.05, 0.1, 0]),
  K('1', 'front', 'index', 'out', 'up+out*0.4', [-0.06, 0.1, 0]),
  K('1', 'front', 'index', 'out', 'up+out*0.4', [0.05, -0.01, 0]),
  K('1', 'front', 'index', 'out', 'up+out*0.4', [-0.06, -0.01, 0]),
], 'Draw a Z in the air with your index finger.', { motion: { beat: 0.26 } })
list[list.length - 1].gloss = 'Z'

// ---------------------------------------------------------------- numbers
topic = 'numbers'
const number = (n: number, shape: string, how: string, palm: string) => {
  sign(`num_${n}`, String(n), [K(shape, 'front', 'palm', palm, 'up')], how)
  list[list.length - 1].gloss = String(n)
}
number(0, 'O', 'Round all your fingertips to your thumb.', 'contra+out')
number(1, '1', 'Index finger up, palm facing you.', 'in')
number(2, 'V', 'Index and middle finger up, palm facing you.', 'in')
number(3, '3', 'Thumb, index and middle finger. Three fingers without the thumb is a 6!', 'in')
number(4, '4', 'Four fingers up and spread, thumb tucked, palm facing you.', 'in')
number(5, '5', 'All five fingers spread, palm facing you.', 'in')
number(6, 'W', 'Thumb touches the pinky. Palm turns to face out from here on.', 'out')
number(7, '7', 'Thumb touches the ring finger, palm out.', 'out')
number(8, '8', 'Thumb touches the middle finger, palm out.', 'out')
number(9, 'F', 'Thumb touches the index finger, palm out.', 'out')
sign('num_10', '10', [
  K('thumb', 'front', 'palm', 'contra', 'out+up*0.2'),
  K('thumb', 'front', 'palm', 'contra+down*0.8', 'out+up*0.2'),
], 'Thumbs up, then shake it side to side with a twist of the wrist.', { motion: { repeat: 2, beat: 0.14 } })
list[list.length - 1].gloss = '10'

const teen = (n: number, from: string, to: string, how: string, palm = 'in') => {
  sign(`num_${n}`, String(n), [
    K(from, 'front', 'palm', palm, n > 15 && n < 20 ? 'out+up*0.2' : 'up'),
    K(to, 'front', 'palm', n > 15 ? 'out' : palm, 'up'),
  ], how, { motion: n > 15 ? { beat: 0.3 } : { repeat: 1, beat: 0.17 } })
  list[list.length - 1].gloss = String(n)
}
teen(11, 'S', '1', 'Palm facing you, flick your index finger up off your thumb, twice.')
teen(12, 'S', 'V', 'Palm facing you, flick two fingers up, twice.')
teen(13, 'H', 'bentH', 'Thumb out, two fingers up. Fold the two fingers towards you, twice.')
teen(14, 'B', 'bent', 'Four fingers up, thumb tucked in. Fold the fingers towards you, twice.')
teen(15, '5', 'bent5', 'Open hand, thumb out. Fold the fingers towards you, twice.')
teen(16, 'thumb', 'W', 'Start with the thumb of 10, twist into a 6.', 'contra')
teen(17, 'thumb', '7', 'Start with the thumb of 10, twist into a 7.', 'contra')
teen(18, 'thumb', '8', 'Start with the thumb of 10, twist into an 8.', 'contra')
teen(19, 'thumb', 'F', 'Start with the thumb of 10, twist into a 9.', 'contra')
teen(20, 'L', 'babyO', 'Thumb and index finger out like an L. Snap them shut, twice.', 'out')

// ---------------------------------------------------------------- greetings
topic = 'greetings'
sign('hello', 'hello, hi', [
  K('flat', 'temple', 'index', 'out+down*0.6', 'up+contra*0.7'),
  K('flat', 'temple', 'index', 'out+down*0.3', 'up+ipsi*0.1+out*0.4', [-0.12, 0.0, 0.11]),
], 'Touch your fingertips near your temple, then move the hand out, like a relaxed salute.', { face: { mouth: 1, brow: 0.3 }, hook: 'A small salute to a friend.' })
sign('goodbye', 'goodbye, bye', [
  K('flat', 'beside', 'palm', 'out', 'up'),
  K('bent', 'beside', 'palm', 'out', 'up'),
], 'Open palm out, fold your fingers down and up.', { motion: { repeat: 2, beat: 0.2 }, face: { mouth: 0.8 }, hook: 'The wave you already know.' })
sign('thank_you', 'thank you, thanks', [
  K('flat', 'chin', 'tips', 'in', 'up+in*0.3', [0, 0.02, 0.01]),
  K('flat', 'center', 'tips', 'up+in*0.6', 'out+up*0.7', [0, 0.13, 0.02]),
], 'Fingertips at your chin, then bring the hand forward and down towards the person.', { face: { mouth: 0.8 }, hook: 'Sending a kind word from your lips to them.' })
sign('please', 'please', [K('flat', 'chest', 'palm', 'in', 'contra+up*0.25', [0, 0, 0.012])],
  'Flat palm on your chest, rub in a circle.', { motion: { circle: { plane: 'front', r: 0.045, turns: 2 } }, face: { mouth: 0.4, brow: 0.3 }, hook: 'Rubbing your heart: it would please me.' })
sign('sorry', 'sorry', [K('A', 'chest', 'palm', 'in', 'contra+up*0.25', [0, 0, 0.035])],
  'A-hand on your chest, rub in a circle.', { motion: { circle: { plane: 'front', r: 0.045, turns: 2 } }, face: { mouth: -0.7, brow: -0.3 }, hook: 'Same circle as PLEASE, but the fist shows an aching heart.' })
sign('yes', 'yes', [
  K('S', 'front', 'wrist', 'out', 'up+out*0.3', [0, 0, -0.02]),
  K('S', 'front', 'wrist', 'down+out*0.4', 'out+up*0.15', [0, 0, -0.02]),
], 'Make a fist and nod it from the wrist.', { motion: { repeat: 1, beat: 0.2 }, face: { mouth: 0.6, head: 'nod' }, hook: 'Your fist is a head nodding yes.' })
sign('no', 'no', [
  K('3', 'front', 'knuckles', 'out+contra*0.3', 'up+out*0.5'),
  K('beak', 'front', 'knuckles', 'out+contra*0.3', 'up+out*0.5'),
], 'Snap index and middle finger down onto your thumb.', { motion: { repeat: 1, beat: 0.16 }, face: { mouth: -0.4, brow: -0.4, head: 'shake' }, hook: 'The letters N and O squeezed into one snap.' })
sign('good', 'good', [
  K('flat', 'chin', 'tips', 'in', 'up+in*0.3', [0, 0.01, 0.01]),
  K('flat', 'other:palm', 'back', 'up+in*0.4', 'out+contra*0.8', [0, 0.01, 0]),
], 'Fingertips at your chin, then lay the back of that hand in your other palm.', {
  other: [K('flat', 'center', 'palm', 'up+in*0.2', 'out+contra*0.8', [0.05, -0.03, 0])], face: { mouth: 0.8 }, hook: 'It tasted good, so you hand it over.' })
sign('bad', 'bad', [
  K('flat', 'chin', 'tips', 'in', 'up+in*0.3', [0, 0.01, 0.01]),
  K('flat', 'center', 'palm', 'down', 'out+contra*0.3', [-0.03, -0.02, 0]),
], 'Fingertips at your chin, then turn the palm over and throw it down.', { face: { mouth: -0.9, brow: -0.6 }, hook: 'It tasted bad, so you throw it away.' })
sign('nice', 'nice, clean', [
  K('flat', 'other:heel', 'palm', 'down', 'contra+out*0.6', [0, 0.008, 0]),
  K('flat', 'other:tips', 'palm', 'down', 'contra+out*0.6', [0, 0.012, 0]),
], 'Slide your flat hand along the other palm, from heel to fingertips.', {
  other: [K('flat', 'center', 'palm', 'up', 'out+contra*0.5', [0.03, -0.02, -0.05])], motion: { beat: 0.55 }, face: { mouth: 0.7 }, hook: 'Wiping a plate clean.' })
sign('meet', 'meet', [
  K('1', 'center', 'palm', 'contra', 'up', [-0.13, 0, 0]),
  K('1', 'center', 'palm', 'contra', 'up', [-0.046, 0, 0]),
], 'Two index fingers up, bring them together.', { other: 'mirror', face: { mouth: 0.5 }, hook: 'Two people walking up to each other.' })
sign('name', 'name', tap(K('U', 'other:middle', 'middle', 'contra+in*0.5', 'contra+out*0.7', [0.034, 0.03, 0.012]), [0, 0.05, 0]),
  'Make two H-hands and tap one across the other, like an X.', { other: [K('U', 'center', 'middle', 'contra+in*0.5', 'contra+out*0.7', [0, 0, 0])], motion: twice, hook: 'The X where you sign your name.' })
sign('my', 'my, mine', [
  K('flat', 'chest', 'palm', 'in', 'contra+up*0.35', [0, 0, 0.06]),
  K('flat', 'chest', 'palm', 'in', 'contra+up*0.35', [0, 0, 0.012]),
], 'Place your flat palm on your chest.', { hook: 'Holding what is yours.' })
sign('your', 'your, yours', [
  K('flat', 'front', 'palm', 'out', 'up', [0.04, 0.02, -0.08]),
  K('flat', 'front', 'palm', 'out', 'up', [0.04, 0.02, 0.06]),
], 'Push a flat palm towards the person.', { hook: 'MY rests on me; YOUR faces you.' })
sign('me', 'I, me', [
  K('1', 'chest', 'index', 'in+down', 'contra+in*0.8', [-0.05, 0.03, 0.07]),
  K('1', 'chest', 'index', 'in+down', 'contra+in*0.8', [-0.01, 0.02, 0.012]),
], 'Point to the middle of your chest.')
sign('you', 'you', [
  K('1', 'center', 'index', 'down+contra*0.6', 'out', [-0.05, 0.05, 0.0]),
  K('1', 'center', 'index', 'down+contra*0.6', 'out', [-0.05, 0.05, 0.12]),
], 'Point at the person you are talking to. In ASL this is not rude.')

// ---------------------------------------------------------------- people
topic = 'people'
const thumbTap = (id: string, en: string, loc: 'chin' | 'forehead', hook: string) =>
  sign(id, en, tap(K('5', loc, 'thumb', 'contra', 'up+out*0.35+ipsi*0.12', [0, 0, 0.004]), [-0.02, 0, 0.05]),
    `Open 5-hand, tap your thumb on your ${loc} twice.`, { motion: twice, hook })
thumbTap('mother', 'mother, mom', 'chin', 'Signs for women live on the lower half of the face.')
thumbTap('father', 'father, dad', 'forehead', 'Signs for men live on the upper half of the face.')
sign('grandmother', 'grandmother, grandma', [
  K('5', 'chin', 'thumb', 'contra', 'up', [0, 0, 0.004]),
  K('5', 'chin', 'thumb', 'contra', 'up', [0, 0.0, 0.09]),
  K('5', 'chin', 'thumb', 'contra', 'up', [0, -0.02, 0.18]),
], 'Start like MOTHER, then bounce forward twice.', { motion: { arc: [0, 0.035, 0], beat: 0.3 }, hook: 'One generation, two generations.' })
sign('grandfather', 'grandfather, grandpa', [
  K('5', 'forehead', 'thumb', 'contra', 'up', [0, 0, 0.004]),
  K('5', 'forehead', 'thumb', 'contra', 'up', [0, 0.0, 0.09]),
  K('5', 'forehead', 'thumb', 'contra', 'up', [0, -0.02, 0.18]),
], 'Start like FATHER, then bounce forward twice.', { motion: { arc: [0, 0.035, 0], beat: 0.3 } })
sign('boy', 'boy', [
  K('C', 'forehead', 'tips', 'contra+in*0.35', 'up+contra*0.35', [-0.01, 0.0, 0.055]),
  K('flatO', 'forehead', 'tips', 'contra+in*0.35', 'up+contra*0.35', [-0.01, 0.0, 0.055]),
], 'Grab the brim of an invisible cap, twice.', { motion: twice, hook: 'Tugging a baseball cap.' })
sign('girl', 'girl', [
  K('A', 'cheek', 'thumb', 'contra+in*0.4', 'up+contra*0.3', [-0.022, 0.0, -0.045]),
  K('A', 'chin', 'thumb', 'contra+in*0.4', 'up+contra*0.3', [-0.04, 0.012, -0.018]),
], 'Slide your thumb along your jaw from ear to chin, twice.', { motion: { repeat: 1, beat: 0.28 }, hook: 'Tracing the ribbon of an old-fashioned bonnet.' })
sign('man', 'man', [
  K('5', 'forehead', 'thumb', 'contra', 'up', [0, 0, 0.004]),
  K('5', 'chest', 'thumb', 'contra', 'up', [0, 0.03, 0.006]),
], 'Thumb at your forehead, then down to your chest.', { motion: { arc: [0, 0, 0.09], beat: 0.5 }, hook: 'FATHER, then a tall chest.' })
sign('woman', 'woman', [
  K('5', 'chin', 'thumb', 'contra', 'up', [0, 0, 0.004]),
  K('5', 'chest', 'thumb', 'contra', 'up', [0, 0.03, 0.006]),
], 'Thumb at your chin, then down to your chest.', { motion: { arc: [0, 0, 0.07], beat: 0.45 } })
sign('baby', 'baby', [
  K('flat', 'belly', 'palm', 'up+in*0.3', 'contra+out*0.2', [0.05, 0.05, 0.12]),
  K('flat', 'belly', 'palm', 'up+in*0.3', 'contra+out*0.2', [-0.03, 0.05, 0.12]),
], 'Rest one forearm on the other and rock from side to side.', {
  other: [
    K('flat', 'belly', 'palm', 'up+in*0.3', 'contra+out*0.2', [0.03, 0.015, 0.1]),
    K('flat', 'belly', 'palm', 'up+in*0.3', 'contra+out*0.2', [0.11, 0.015, 0.1]),
  ], motion: { repeat: 1, beat: 0.45 }, face: { mouth: 0.7, tilt: 8 }, hook: 'Rocking a baby in your arms.' })
sign('brother', 'brother', [
  K('L', 'forehead', 'thumb', 'contra', 'up+out*0.4', [-0.01, 0, 0.005]),
  K('L', 'other:side', 'edge', 'contra', 'out+contra*0.2', [0, 0.02, -0.01]),
], 'L-hand at your forehead, then drop it on top of the other L-hand.', {
  other: [K('L', 'center', 'palm', 'contra', 'out+contra*0.2', [0.0, -0.05, 0])], motion: { arc: [0, 0, 0.06], beat: 0.45 }, hook: 'Upper face for male, then two alike side by side.' })
sign('sister', 'sister', [
  K('L', 'chin', 'thumb', 'contra', 'up+out*0.4', [-0.02, 0, 0.0]),
  K('L', 'other:side', 'edge', 'contra', 'out+contra*0.2', [0, 0.02, -0.01]),
], 'L-hand at your chin, then drop it on top of the other L-hand.', {
  other: [K('L', 'center', 'palm', 'contra', 'out+contra*0.2', [0.0, -0.05, 0])], motion: { arc: [0, 0, 0.05], beat: 0.42 } })
sign('friend', 'friend', [
  K('X', 'other:index', 'index', 'down', 'contra+out*0.4', [0.012, 0.02, 0]),
  K('X', 'other:index', 'index', 'up', 'contra+out*0.4', [0.012, -0.02, 0]),
], 'Hook your index fingers together, then swap which one is on top.', {
  other: [
    K('X', 'center', 'index', 'up', 'contra+out*0.4', [0, 0, 0]),
    K('X', 'center', 'index', 'down', 'contra+out*0.4', [0, 0.02, 0]),
  ], motion: { arc: [0, 0, 0.05], beat: 0.45 }, face: { mouth: 0.8 }, hook: 'Two friends in a hug.' })
sign('family', 'family', [
  K('F', 'center', 'index', 'out+contra*0.4', 'up', [-0.012, 0.03, 0.0]),
  K('F', 'center', 'index', 'contra', 'up+out*0.2', [-0.13, 0.03, 0.08]),
  K('F', 'center', 'edge', 'in', 'up+contra*0.2', [-0.015, 0, 0.14]),
], 'Two F-hands touch, then swing out and around until your pinkies meet.', { other: 'mirror', motion: { beat: 0.38 }, hook: 'F for family, drawn as a circle of people.' })
sign('child', 'child', [
  K('flat', 'low', 'palm', 'down', 'out', [-0.04, 0.06, 0]),
  K('flat', 'low', 'palm', 'down', 'out', [-0.04, 0.0, 0]),
], 'Pat the head of a small child beside you.', { motion: twice })
sign('deaf', 'deaf', [
  K('1', 'ear', 'index', 'out+contra*0.4', 'up+contra*0.35', [0.012, -0.012, 0.045]),
  K('1', 'chin', 'index', 'out+contra*0.4', 'up+contra*0.35', [-0.045, 0.035, 0.0]),
], 'Touch your index finger near your ear, then near your mouth.', { motion: { arc: [-0.02, 0, 0.025], beat: 0.36 }, hook: 'Ear to mouth. With a capital D it names a proud culture and community.' })
sign('hearing', 'hearing (person)', [K('1', 'mouth', 'index', 'in', 'contra+up*0.1', [0.045, -0.035, 0.035])],
  'Hold your index finger sideways at your mouth and roll it forward in small circles.', { motion: { circle: { plane: 'side', r: 0.024, turns: 2 } }, hook: 'Words tumbling out of the mouth.' })
sign('person', 'person', [
  K('K', 'front', 'middle', 'down+contra*0.6', 'out', [0.03, 0.04, 0]),
  K('K', 'front', 'middle', 'down+contra*0.6', 'out', [0.03, -0.14, 0]),
], 'Two P-hands move straight down, outlining a body.', { other: 'mirror', motion: { beat: 0.5 } })

// ---------------------------------------------------------------- food and everyday needs
topic = 'daily'
sign('eat', 'eat, food', tap(K('flatO', 'mouth', 'tips', 'in', 'up+in*0.7', [-0.01, -0.005, 0.014]), [-0.01, -0.03, 0.06]),
  'Bring bunched fingertips to your mouth. Once for EAT, twice for FOOD.', { motion: twice, hook: 'Popping a snack in your mouth.' })
sign('drink', 'drink', [
  K('C', 'chin', 'thumb', 'contra+in*0.3', 'out+up', [-0.01, 0.02, 0.012]),
  K('C', 'mouth', 'thumb', 'contra+in*0.3+down*0.4', 'up+in*0.2', [-0.01, -0.01, 0.014]),
], 'Hold an invisible cup at your lips and tip it.', { motion: { beat: 0.5 }, face: { tilt: -6 }, hook: 'You are holding the glass.' })
sign('water', 'water', tap(K('W', 'chin', 'index', 'contra', 'up+in*0.15', [0.0, 0.012, 0.006]), [-0.01, 0, 0.045]),
  'W-hand, tap your index finger on your chin twice.', { motion: twice, hook: 'W for water, at the mouth.' })
sign('milk', 'milk', [
  K('C', 'front', 'palm', 'contra', 'up+out*0.5'),
  K('S', 'front', 'palm', 'contra', 'up+out*0.5'),
], 'Open and squeeze your hand, twice.', { motion: { repeat: 2, beat: 0.22 }, hook: 'Milking a cow.' })
sign('more', 'more', tap(K('flatO', 'center', 'tips', 'contra+in*0.3', 'contra+out*0.35', [-0.006, 0, 0]), [-0.06, 0, 0]),
  'Bunch both hands and tap the fingertips together.', { other: 'mirror', motion: twice, face: { brow: 0.3 }, hook: 'Adding one pile to another.' })
sign('want', 'want', [
  K('5', 'front', 'palm', 'up', 'out', [0.03, -0.07, 0.06]),
  K('claw', 'front', 'palm', 'up', 'out', [0.03, -0.08, -0.06]),
], 'Palms up, curl your fingers while pulling both hands towards you.', { other: 'mirror', motion: { beat: 0.45 }, hook: 'Pulling the thing you want closer.' })
sign('like', 'like', [
  K('feel', 'chest', 'middle', 'in', 'contra+up*0.4', [0, 0, 0.008]),
  K('8', 'chest', 'middle', 'in', 'contra+up*0.4', [-0.02, 0, 0.14]),
], 'Thumb and middle finger at your chest, pull out and close them.', { motion: { beat: 0.5 }, face: { mouth: 0.8 }, hook: 'Something tugs at your heartstring.' })
sign('dont_like', "don't like", [
  K('8', 'chest', 'middle', 'in', 'contra+up*0.4', [0, 0, 0.012]),
  K('8', 'chest', 'middle', 'in', 'contra+up*0.4', [-0.04, 0, 0.12]),
  K('5', 'front', 'palm', 'down+out*0.5', 'out+ipsi*0.3', [-0.03, -0.03, 0]),
], 'Sign LIKE, then flick the hand open and away. Shake your head.', { motion: { beat: 0.34 }, face: { mouth: -0.8, brow: -0.6, head: 'shake' }, hook: 'Take the feeling and throw it out.' })
sign('help', 'help', [
  K('thumb', 'other:palm', 'edge', 'contra', 'out', [0, 0.012, 0]),
  K('thumb', 'other:palm', 'edge', 'contra', 'out', [0, 0.012, 0]),
], 'Set a thumbs-up fist on your flat palm and lift both together.', {
  other: [
    K('flat', 'center', 'palm', 'up', 'contra+out*0.5', [0, -0.08, 0]),
    K('flat', 'center', 'palm', 'up', 'contra+out*0.5', [0, 0.02, 0]),
  ], motion: { beat: 0.5 }, hook: 'One hand gives the other a lift.' })
sign('finish', 'finish, done, already', [
  K('5', 'front', 'palm', 'in', 'up', [0.05, 0.02, 0]),
  K('5', 'front', 'palm', 'out', 'up+out*0.3', [-0.02, 0.0, 0.03]),
], 'Both 5-hands start palms in, then flip out quickly.', { other: 'mirror', motion: { beat: 0.28 }, hook: 'All done, hands off! Also marks something as already completed.' })
sign('bathroom', 'bathroom, toilet', [
  K('T', 'front', 'palm', 'out', 'up', [-0.025, 0.03, 0]),
  K('T', 'front', 'palm', 'out', 'up', [0.025, 0.03, 0]),
], 'Shake a T-hand side to side.', { motion: { repeat: 2, beat: 0.14 }, hook: 'T for toilet.' })
sign('sleep', 'sleep', [
  K('5', 'nose', 'palm', 'in', 'up', [0, -0.03, 0.065]),
  K('flatO', 'chin', 'tips', 'in', 'up', [0, -0.02, 0.05]),
], 'Draw your open hand down over your face as the fingers close.', { motion: { beat: 0.65 }, face: { eyes: 1, tilt: 7, mouth: 0 }, hook: 'Your eyes and face shutting for the night.' })
sign('home', 'home', [
  K('flatO', 'chin', 'tips', 'in', 'up+in*0.4', [-0.035, 0.025, -0.002]),
  K('flatO', 'cheek', 'tips', 'in+contra*0.4', 'up+in*0.3', [-0.025, 0.02, -0.05]),
], 'Bunched fingertips touch beside your mouth, then near your ear.', { motion: { arc: [-0.02, 0, 0.03], beat: 0.32 }, hook: 'Where you eat, and where you lay your head.' })
sign('hot', 'hot', [
  K('claw', 'mouth', 'palm', 'in', 'up', [0, -0.06, 0.06]),
  K('claw', 'front', 'palm', 'down+out*0.6', 'out+up*0.2', [0.02, 0.02, 0]),
], 'Claw hand at your mouth, then twist it away fast.', { motion: { beat: 0.3 }, face: { mouth: -0.4, open: 0.7, brow: -0.3 }, hook: 'Pulling out food that burned you.' })
sign('cold', 'cold, winter', [
  K('S', 'front', 'palm', 'contra', 'up+out*0.4', [0.02, 0.02, -0.06]),
  K('S', 'front', 'palm', 'contra', 'up+out*0.4', [0.045, 0.02, -0.06]),
], 'Two fists, shoulders in, shiver.', { other: 'mirror', motion: { repeat: 3, beat: 0.09 }, face: { mouth: -0.5, brow: -0.2 }, hook: 'Brrr.' })
sign('apple', 'apple', [
  K('X', 'cheek', 'index', 'out+contra*0.4', 'up+contra*0.6', [-0.01, -0.01, 0.006]),
  K('X', 'cheek', 'index', 'in+contra*0.5', 'up+contra*0.6', [-0.01, -0.01, 0.006]),
], 'Press the knuckle of an X-hand into your cheek and twist.', { motion: { repeat: 1, beat: 0.2 }, hook: 'The dent of an apple stem in a rosy cheek.' })
sign('onion', 'onion', [
  K('X', 'temple', 'index', 'out+contra*0.4', 'up+contra*0.6', [-0.008, -0.02, 0.012]),
  K('X', 'temple', 'index', 'in+contra*0.5', 'up+contra*0.6', [-0.008, -0.02, 0.012]),
], 'Twist an X-hand beside your eye.', { motion: { repeat: 1, beat: 0.2 }, hook: 'APPLE, but up where onions make you cry.' })

// ---------------------------------------------------------------- questions
topic = 'questions'
const wh: Face = { brow: -1, tilt: 7, mouth: -0.1 }
sign('who', 'who', [
  K('L', 'chin', 'thumb', 'contra', 'up+out*0.3', [0, 0.0, 0.004]),
  K('babyO', 'chin', 'thumb', 'contra', 'up+out*0.3', [0, 0.0, 0.004]),
], 'Thumb on your chin, bend your index finger a few times.', { motion: { repeat: 1, beat: 0.2 }, face: wh, hook: 'Pointing at lips that say the name.' })
sign('what', 'what', [
  K('5', 'front', 'palm', 'up', 'out+ipsi*0.3', [-0.0, -0.08, 0]),
  K('5', 'front', 'palm', 'up', 'out+ipsi*0.3', [0.05, -0.08, 0]),
], 'Both palms up, shake them slightly side to side.', { other: 'mirror', motion: { repeat: 1, beat: 0.2 }, face: wh, hook: 'The shrug everybody knows.' })
sign('where', 'where', [
  K('1', 'front', 'wrist', 'out', 'up+ipsi*0.35', [0, 0.02, 0]),
  K('1', 'front', 'wrist', 'out', 'up+contra*0.35', [0, 0.02, 0]),
], 'Wag your index finger side to side.', { motion: { repeat: 1, beat: 0.18 }, face: wh, hook: 'Is it here? Or there?' })
sign('when', 'when', [
  K('1', 'other:index', 'index', 'down+contra*0.4', 'contra+out*0.3', [-0.02, 0.05, 0.0]),
  K('1', 'other:index', 'index', 'down+contra*0.4', 'contra+out*0.3', [0.0, 0.03, 0.05]),
  K('1', 'other:index', 'index', 'down+contra*0.4', 'contra+out*0.3', [0.045, 0.04, 0.0]),
  K('1', 'other:index', 'index', 'down+contra*0.4', 'contra+out*0.3', [-0.004, 0.006, 0.0]),
], 'Circle one index finger around the other, then land on its tip.', { other: [K('1', 'center', 'index', 'contra', 'up+contra*0.3', [0.0, 0.04, 0])], motion: { beat: 0.2 }, face: wh, hook: 'A clock hand going round, then stopping.' })
sign('why', 'why', [
  K('flat', 'forehead', 'tips', 'in', 'up+contra*0.5', [-0.03, 0.0, 0.012]),
  K('Y', 'front', 'palm', 'in', 'up+contra*0.3', [0.0, 0.13, 0]),
], 'Touch your forehead, then pull the hand out into a Y.', { motion: { beat: 0.42 }, face: wh, hook: 'Pulling the reason out of your mind.' })
sign('how', 'how', [
  K('bent', 'center', 'knuckles', 'in+down*0.5', 'down*0.4+contra*0.4+out*0.3', [-0.035, 0.02, 0]),
  K('bent', 'center', 'knuckles', 'up+in', 'out*0.4+contra*0.5+up*0.3', [-0.035, -0.01, 0.05]),
], 'Knuckles together, roll both hands forward until the palms face up.', { other: 'mirror', motion: { beat: 0.5 }, face: wh, hook: 'Opening something to see how it works.' })
sign('which', 'which', [
  K('thumb', 'front', 'palm', 'contra', 'out', [0.04, 0.03, 0]),
  K('thumb', 'front', 'palm', 'contra', 'out', [0.04, -0.05, 0]),
], 'Two thumbs-up fists move up and down in turns.', { other: 'mirror', motion: { repeat: 1, beat: 0.28, alternate: true }, face: wh, hook: 'Weighing one against the other.' })

// ---------------------------------------------------------------- feelings
topic = 'feelings'
sign('happy', 'happy', [
  K('flat', 'chest', 'palm', 'in', 'contra+up*0.3', [-0.01, -0.03, 0.012]),
  K('flat', 'chest', 'palm', 'in', 'contra+up*0.3', [-0.01, 0.05, 0.02]),
  K('flat', 'chest', 'palm', 'in', 'contra+up*0.3', [-0.01, 0.03, 0.08]),
], 'Brush your chest upward with a flat hand, twice.', { motion: { repeat: 1, beat: 0.2 }, face: { mouth: 1, brow: 0.5 }, hook: 'Joy bubbling up.' })
sign('sad', 'sad', [
  K('5', 'eye', 'tips', 'in', 'up', [-0.045, 0.01, 0.07]),
  K('5', 'chin', 'tips', 'in', 'up', [-0.07, 0.02, 0.09]),
], 'Both open hands slide down in front of your face.', { other: 'mirror', motion: { beat: 0.6 }, face: { mouth: -1, brow: -0.2, tilt: 8 }, hook: 'Your whole face falling.' })
sign('angry', 'angry, mad', [
  K('claw', 'mouth', 'palm', 'in', 'up', [0, -0.01, 0.1]),
  K('claw', 'mouth', 'palm', 'in', 'up', [0, -0.01, 0.075]),
], 'Bend your fingers like claws in front of your face and tense them.', { motion: { beat: 0.25 }, face: { mouth: -1, brow: -1 }, hook: 'Your face scrunching up.' })
sign('tired', 'tired', [
  K('bent', 'sideChest', 'tips', 'in', 'contra+up*0.8', [0, 0, 0.01]),
  K('bent', 'sideChest', 'tips', 'in+up*0.8', 'contra+down*0.2', [0, -0.025, 0.012]),
], 'Bent fingertips on your chest, then let both hands sag.', { other: 'mirror', motion: { beat: 0.55 }, face: { mouth: -0.6, eyes: 0.5, tilt: 9 }, hook: 'Your body drooping.' })
sign('sick', 'sick', [
  K('feel', 'forehead', 'middle', 'in', 'up+contra*0.5', [-0.02, 0.01, 0.09]),
  K('feel', 'forehead', 'middle', 'in', 'up+contra*0.5', [-0.02, 0.0, 0.006]),
], 'Bent middle fingers touch your forehead and your belly.', { other: [
  K('feel', 'belly', 'middle', 'in', 'contra+up*0.2', [0, 0.02, 0.09]),
  K('feel', 'belly', 'middle', 'in', 'contra+up*0.2', [0, 0.02, 0.01]),
], face: { mouth: -0.9, brow: -0.4, eyes: 0.25 }, hook: 'Hot head, bad stomach.' })
sign('scared', 'scared, afraid', [
  K('S', 'sideChest', 'palm', 'in', 'contra+up*0.4', [-0.08, 0, 0.08]),
  K('5', 'sideChest', 'palm', 'in', 'contra+up*0.4', [0.03, 0, 0.08]),
], 'Two fists burst open in front of your chest.', { other: 'mirror', motion: { beat: 0.22 }, face: { mouth: -0.6, brow: 0.9, open: 0.5 }, hook: 'Throwing up your hands to protect yourself.' })
sign('fine', 'fine', [
  K('5', 'chest', 'thumb', 'contra', 'up+out*0.3', [0, 0.02, 0.05]),
  K('5', 'chest', 'thumb', 'contra', 'up+out*0.3', [0, 0.02, 0.006]),
], 'Open 5-hand, touch your thumb to your chest.', { face: { mouth: 0.5 }, hook: 'A little pat: I am fine.' })
sign('love', 'love', [
  K('S', 'farChest', 'palm', 'in', 'contra+up*0.8', [0.01, -0.01, 0.075]),
  K('S', 'farChest', 'palm', 'in', 'contra+up*0.8', [0.01, -0.01, 0.045]),
], 'Cross both fists over your heart.', { other: [
  K('S', 'farChest', 'palm', 'in', 'contra+up*0.8', [0.01, 0.0, 0.05]),
  K('S', 'farChest', 'palm', 'in', 'contra+up*0.8', [0.01, 0.0, 0.02]),
], face: { mouth: 0.9 }, hook: 'Hugging somebody close.' })
sign('excited', 'excited', [
  K('feel', 'sideChest', 'middle', 'in', 'contra+up*0.4', [0, -0.03, 0.01]),
  K('feel', 'sideChest', 'middle', 'in', 'contra+up*0.4', [-0.01, 0.05, 0.03]),
], 'Bent middle fingers brush up your chest in turns.', { other: 'mirror', motion: { repeat: 2, beat: 0.18, alternate: true }, face: { mouth: 1, brow: 0.8 }, hook: 'Sparks of feeling.' })
sign('bored', 'bored', [
  K('1', 'nose', 'index', 'out+contra*0.3', 'up+contra*0.4', [-0.018, -0.004, -0.008]),
  K('1', 'nose', 'index', 'in+contra*0.6', 'up+contra*0.4', [-0.018, -0.004, -0.008]),
], 'Fingertip beside your nose, twist.', { motion: { beat: 0.35 }, face: { mouth: -0.6, eyes: 0.4 } })

// ---------------------------------------------------------------- time
topic = 'time'
sign('now', 'now', [
  K('Y', 'front', 'palm', 'up', 'out', [0.02, 0.0, 0]),
  K('Y', 'front', 'palm', 'up', 'out', [0.02, -0.08, 0]),
], 'Two Y-hands, palms up, drop and stop.', { other: 'mirror', motion: { beat: 0.28 }, hook: 'Right here, right now.' })
sign('today', 'today', [
  K('Y', 'front', 'palm', 'up', 'out', [0.02, -0.01, 0]),
  K('Y', 'front', 'palm', 'up', 'out', [0.02, -0.07, 0]),
], 'Sign NOW twice.', { other: 'mirror', motion: { repeat: 1, beat: 0.22 } })
sign('tomorrow', 'tomorrow', [
  K('thumb', 'cheek', 'thumb', 'contra', 'up', [-0.012, 0.0, 0.0]),
  K('thumb', 'cheek', 'thumb', 'contra+down*0.3', 'up+out', [-0.02, 0.01, 0.16]),
], 'Thumb at your cheek, then arc it forward.', { motion: { arc: [0, 0.04, 0], beat: 0.45 }, hook: 'The future is in front of you.' })
sign('yesterday', 'yesterday', [
  K('thumb', 'chin', 'thumb', 'contra', 'up+out*0.2', [-0.045, 0.02, -0.012]),
  K('thumb', 'ear', 'thumb', 'contra', 'up+in*0.2', [0.002, -0.012, 0.035]),
], 'Thumb near your mouth, then arc back to your ear.', { motion: { arc: [-0.03, 0.01, 0.0], beat: 0.4 }, hook: 'The past is behind you.' })
sign('day', 'day', [
  K('1', 'front', 'index', 'in+contra*0.4', 'up', [-0.0, 0.17, -0.04]),
  K('1', 'center', 'index', 'down+in*0.5', 'contra', [0.09, -0.02, 0]),
], 'Rest your elbow on your other arm and lower the index finger like a setting sun.', { other: [K('flat', 'center', 'palm', 'down', 'contra', [0.05, -0.07, -0.03])], motion: { arc: [0, 0.06, 0], beat: 0.65 }, hook: 'The sun crossing the sky over the horizon.' })
sign('night', 'night', [
  K('bent', 'other:back', 'wrist', 'down', 'out*0.4+contra+up*0.5', [-0.015, 0.07, 0]),
  K('bent', 'other:back', 'wrist', 'down', 'out*0.4+contra+up*0.2', [-0.015, 0.02, 0]),
], 'Rest a bent hand over your other wrist.', { other: [K('flat', 'center', 'palm', 'down', 'contra+out*0.2', [0.02, -0.03, 0])], motion: { beat: 0.4 }, hook: 'The sun dipping below the horizon.' })
sign('morning', 'morning', [
  K('flat', 'low', 'palm', 'up+in*0.4', 'out+contra*0.4', [0.0, 0.0, 0.04]),
  K('flat', 'front', 'palm', 'in+up*0.3', 'up+contra*0.2+out*0.3', [0.02, 0.1, 0.0]),
], 'Other hand at your elbow, raise your arm like a rising sun.', { other: [K('flat', 'belly', 'palm', 'in+down', 'contra+out*0.4', [0.07, 0.08, 0.12])], motion: { arc: [0, 0, 0.04], beat: 0.65 }, hook: 'The sun coming up.' })
sign('week', 'week', [
  K('1', 'other:heel', 'palm', 'down', 'contra+out*0.5', [-0.02, 0.02, 0]),
  K('1', 'other:tips', 'palm', 'down', 'contra+out*0.5', [0.0, 0.022, 0]),
], 'Slide a 1-hand across your flat palm.', { other: [K('flat', 'center', 'palm', 'up', 'out+contra*0.4', [0.03, -0.02, -0.03])], motion: { beat: 0.55 }, hook: 'Sliding along one row of a calendar.' })
sign('time', 'time', tap(K('X', 'other:wrist', 'index', 'down', 'contra+out*0.6+down*0.3', [0, 0.034, 0]), [0, 0.05, 0]),
  'Tap your wrist where a watch would be.', { other: [K('S', 'center', 'palm', 'down', 'contra+out*0.3', [0.0, -0.03, 0])], motion: twice, hook: 'Tapping your watch.' })
sign('later', 'later', [
  K('L', 'other:palm', 'thumb', 'out+contra*0.2', 'up', [0.0, 0.0, 0.0]),
  K('L', 'other:palm', 'thumb', 'out*0.3+contra+down*0.4', 'out+down*0.2', [0.0, 0.0, 0.0]),
], 'Thumb of an L-hand on your palm, tip the index finger forward.', { other: [K('flat', 'center', 'palm', 'contra', 'up+out*0.4', [-0.03, 0.02, 0])], motion: { beat: 0.45 }, hook: 'A clock hand ticking on.' })
sign('past', 'past, before, ago', [
  K('flat', 'front', 'palm', 'in', 'up', [0.0, 0.12, -0.1]),
  K('flat', 'shoulder', 'tips', 'in', 'up*0.4+in', [-0.03, 0.09, 0.0]),
], 'Wave a flat hand back over your shoulder.', { motion: { beat: 0.45 }, hook: 'Behind you.' })
sign('future', 'future, will', [
  K('flat', 'temple', 'palm', 'contra', 'up', [-0.05, -0.02, 0.03]),
  K('flat', 'temple', 'palm', 'contra', 'up+out*0.7', [-0.05, -0.03, 0.22]),
], 'Flat hand beside your head, arc it forward. A longer arc means further away.', { motion: { arc: [0, 0.04, 0], beat: 0.5 }, hook: 'Time stretches out in front of you.' })

// ---------------------------------------------------------------- learning and thinking
topic = 'mind'
sign('learn', 'learn', [
  K('claw', 'other:palm', 'tips', 'down', 'contra+out*0.6+up*0.4', [0, 0.012, 0]),
  K('flatO', 'forehead', 'tips', 'in', 'up+in*0.3', [-0.03, 0.0, 0.016]),
], 'Pick something up from your palm and put it in your head.', { other: [K('flat', 'center', 'palm', 'up', 'out+contra*0.5', [0.03, -0.03, -0.02])], motion: { arc: [0, 0, 0.04], beat: 0.6 }, hook: 'Lifting facts off the page into your mind.' })
sign('teach', 'teach', [
  K('flatO', 'temple', 'tips', 'contra+out*0.5', 'up+contra*0.4+out*0.3', [-0.03, -0.01, 0.06]),
  K('flatO', 'temple', 'tips', 'contra+out*0.5', 'up*0.7+contra*0.3+out', [-0.02, -0.02, 0.16]),
], 'Bunched hands at your temples move forward twice.', { other: 'mirror', motion: { repeat: 1, beat: 0.25 }, hook: 'Handing out what is in your head.' })
sign('school', 'school', [
  K('flat', 'other:palm', 'palm', 'down', 'contra*0.8+out', [0, 0.075, 0]),
  K('flat', 'other:palm', 'palm', 'down', 'contra*0.8+out', [0, 0.01, 0]),
], 'Clap your flat hands twice.', { other: [K('flat', 'center', 'palm', 'up', 'out+contra*0.5', [0.01, -0.03, 0])], motion: twice, hook: 'A teacher clapping for attention.' })
sign('work', 'work, job', tap(K('S', 'other:wrist', 'wrist', 'down', 'contra*0.5+out', [0, 0.04, 0]), [0, 0.06, 0]),
  'Knock one fist on the wrist of the other, twice.', { other: [K('S', 'center', 'palm', 'down', 'contra*0.6+out', [0.02, -0.04, 0])], motion: twice, hook: 'Hammering away.' })
sign('know', 'know', tap(K('flat', 'temple', 'tips', 'in+down*0.4', 'up+contra*0.8+in*0.3', [-0.004, -0.005, 0.008]), [-0.05, -0.01, 0.03]),
  'Tap your fingertips on your temple.', { motion: twice, hook: 'It is right in here.' })
sign('dont_know', "don't know", [
  K('flat', 'temple', 'tips', 'in+down*0.4', 'up+contra*0.8+in*0.3', [-0.004, -0.005, 0.008]),
  K('flat', 'beside', 'palm', 'out', 'up+out*0.3', [0.03, 0.12, 0.02]),
], 'Touch your temple, then flip the hand away. Shake your head.', { motion: { beat: 0.35 }, face: { mouth: -0.5, brow: 0.3, head: 'shake' }, hook: 'Nothing in here!' })
sign('think', 'think', [
  K('1', 'temple', 'index', 'in+contra*0.4', 'up+contra*0.7', [-0.05, -0.02, 0.04]),
  K('1', 'temple', 'index', 'in+contra*0.4', 'up+contra*0.7', [0.012, 0.01, 0.014]),
], 'Touch your index finger to your temple.', { hook: 'Pointing at your brain.' })
sign('understand', 'understand', [
  K('S', 'temple', 'knuckles', 'in', 'up', [-0.03, -0.01, 0.055]),
  K('1', 'temple', 'knuckles', 'in', 'up', [-0.03, 0.0, 0.055]),
], 'Fist beside your forehead, flick the index finger up.', { motion: { beat: 0.2 }, face: { brow: 0.5, mouth: 0.4 }, hook: 'A light bulb switching on.' })
sign('remember', 'remember', [
  K('thumb', 'forehead', 'thumb', 'contra+in*0.5', 'up+out*0.3', [-0.02, 0.0, 0.004]),
  K('thumb', 'other:thumb', 'thumb', 'down+contra*0.3', 'contra+out*0.6', [0, 0.012, -0.004]),
], 'Thumb at your forehead, then bring it down to meet the other thumb.', { other: [K('thumb', 'center', 'palm', 'contra+in*0.3', 'out+contra*0.4', [0.03, -0.05, 0])], motion: { beat: 0.5 }, hook: 'Pinning a thought in place.' })
sign('forget', 'forget', [
  K('flat', 'forehead', 'tips', 'in', 'contra+up*0.2', [0.04, 0.0, 0.018]),
  K('A', 'temple', 'palm', 'in', 'contra+up*0.4', [-0.13, 0.0, 0.06]),
], 'Wipe your fingertips across your forehead, ending in a closed hand.', { motion: { beat: 0.5 }, face: { brow: 0.4, mouth: -0.4 }, hook: 'Wiping the slate clean.' })
sign('sign', 'sign (language)', [K('1', 'center', 'index', 'out+contra*0.6', 'up*0.6+contra', [-0.012, 0.06, 0.0])],
  'Two index fingers circle around each other, back towards you.', { other: 'mirror', motion: { circle: { plane: 'side', r: 0.05, turns: 2, reverse: true }, alternate: true }, hook: 'Hands in motion.' })
sign('again', 'again, repeat', [
  K('bent', 'front', 'palm', 'up', 'out+contra*0.3', [0.02, -0.04, 0]),
  K('bent', 'other:palm', 'tips', 'contra+down*0.6', 'contra*0.5+up*0.8', [0, 0.01, 0]),
], 'Flip a bent hand over so the fingertips land in your other palm.', { other: [K('flat', 'center', 'palm', 'up', 'out+contra*0.4', [0.03, -0.05, 0])], motion: { arc: [0, 0.08, 0], beat: 0.45 }, hook: 'Turning it over once more.' })
sign('slow', 'slow', [
  K('flat', 'other:tips', 'tips', 'down', 'contra*0.7+out', [0, 0.02, 0]),
  K('flat', 'other:wrist', 'tips', 'down', 'contra*0.7+out', [0, 0.035, -0.01]),
], 'Drag one hand slowly up the back of the other, from fingertips to wrist.', { other: [K('flat', 'center', 'palm', 'down', 'out+contra*0.3', [0.03, -0.04, 0.0])], motion: { beat: 1.0 }, hook: 'Take your time.' })
sign('book', 'book', [
  K('flat', 'center', 'edge', 'contra', 'out+up*0.2', [-0.012, -0.05, 0]),
  K('flat', 'center', 'edge', 'up+contra*0.5', 'out+up*0.2', [-0.012, -0.05, 0]),
], 'Palms together, then open them like a book.', { other: 'mirror', motion: { beat: 0.5 } })
sign('read', 'read', [
  K('V', 'other:tips', 'index', 'down+contra*0.5+in*0.3', 'contra+out*0.3', [-0.03, 0.0, 0.03]),
  K('V', 'other:palm', 'index', 'down+contra*0.5+in*0.3', 'contra+out*0.3', [-0.03, -0.02, 0.03]),
], 'Two fingertips scan down your other palm.', { other: [K('flat', 'center', 'palm', 'contra+in*0.4', 'up+contra*0.2', [0.0, 0.0, 0])], motion: { beat: 0.55 }, hook: 'Two eyes moving down a page.' })

// ---------------------------------------------------------------- doing things
topic = 'actions'
sign('stop', 'stop', [
  K('flat', 'other:palm', 'edge', 'contra', 'out+up*0.3', [0, 0.13, 0]),
  K('flat', 'other:palm', 'edge', 'contra', 'out+up*0.1', [0, 0.005, 0]),
], 'Chop the edge of your hand onto your flat palm.', { other: [K('flat', 'center', 'palm', 'up', 'contra+out*0.5', [0.0, -0.05, 0])], motion: { beat: 0.24 }, face: { brow: -0.3 }, hook: 'A gate dropping.' })
sign('go', 'go', [
  K('1', 'center', 'index', 'contra', 'up+out*0.2', [-0.05, 0.08, -0.08]),
  K('1', 'center', 'index', 'contra+down*0.3', 'out', [-0.05, 0.0, 0.1]),
], 'Both index fingers tip forward, pointing the way.', { other: 'mirror', motion: { arc: [0, 0.04, 0], beat: 0.36 } })
sign('come', 'come', [
  K('1', 'center', 'index', 'up', 'out+up*0.2', [-0.05, 0.0, 0.1]),
  K('1', 'center', 'index', 'in', 'up+contra*0.2', [-0.05, 0.09, -0.08]),
], 'Both index fingers sweep back towards you.', { other: 'mirror', motion: { beat: 0.4 } })
sign('play', 'play', [
  K('Y', 'front', 'palm', 'in', 'up', [0.02, 0.03, 0]),
  K('Y', 'front', 'palm', 'contra', 'up', [0.02, 0.03, 0]),
], 'Shake two Y-hands by twisting your wrists.', { other: 'mirror', motion: { repeat: 2, beat: 0.14 }, face: { mouth: 0.9 } })
sign('drive', 'drive, car', [
  K('S', 'center', 'palm', 'contra+in*0.5', 'up+out*0.6', [-0.1, 0.06, 0]),
  K('S', 'center', 'palm', 'contra+in*0.5', 'up+out*0.6', [-0.1, 0.0, 0]),
], 'Hold a steering wheel and turn it back and forth.', { other: 'mirror', motion: { repeat: 1, beat: 0.28, alternate: true } })
sign('see', 'see', [
  K('V', 'eye', 'tips', 'in', 'up+in*0.2', [0.0, 0.0, 0.03]),
  K('V', 'eye', 'tips', 'in', 'up+out*0.3', [-0.02, -0.01, 0.16]),
], 'V-hand by your eyes, move it outward.', { hook: 'Two fingers, two eyes, looking out.' })
sign('not', 'not', [
  K('thumb', 'chin', 'thumb', 'contra', 'out+up*0.9', [-0.005, -0.014, 0]),
  K('thumb', 'chin', 'thumb', 'contra', 'out+up*0.6', [-0.01, -0.005, 0.12]),
], 'Thumb under your chin, flick it forward. Shake your head.', { motion: { beat: 0.26 }, face: { mouth: -0.5, brow: -0.3, head: 'shake' } })
sign('can', 'can, able to', [
  K('S', 'front', 'palm', 'down', 'out', [0.04, 0.06, 0]),
  K('S', 'front', 'palm', 'down', 'out', [0.04, -0.04, 0]),
], 'Two fists drop firmly.', { other: 'mirror', motion: { beat: 0.28 }, face: { head: 'nod' }, hook: 'Solid. Can do.' })
sign('need', 'need, must', [
  K('X', 'front', 'palm', 'out', 'up', [0.03, 0.05, 0]),
  K('X', 'front', 'palm', 'down+out*0.3', 'out+down*0.2', [0.03, 0.0, 0.02]),
], 'Hook your index finger and bend the wrist down.', { motion: { beat: 0.26 }, face: { brow: -0.4 } })
sign('have', 'have', [
  K('bent', 'sideChest', 'tips', 'in', 'contra*0.6+up*0.5+out*0.3', [-0.01, 0.0, 0.06]),
  K('bent', 'sideChest', 'tips', 'in', 'contra*0.6+up*0.5+out*0.3', [-0.01, 0.0, 0.01]),
], 'Bring bent fingertips to your chest.', { other: 'mirror', hook: 'It is here with me.' })

// ---------------------------------------------------------------- one-change pairs
topic = 'pairs'
const drag = (id: string, en: string, loc: 'forehead' | 'nose' | 'chin', o: V3, how: string, hook: string) =>
  sign(id, en, [
    K('X', loc, 'index', 'down+in*0.3', 'contra', [0.045, o[1], o[2]]),
    K('X', loc, 'index', 'down+in*0.3', 'contra', [-0.075, o[1], o[2]]),
  ], how, { motion: { beat: 0.42 }, hook })
drag('summer', 'summer', 'forehead', [0, 0, 0.012], 'Drag a hooked index finger across your forehead.', 'Wiping sweat off your brow.')
drag('ugly', 'ugly', 'nose', [0, -0.012, 0.012], 'Drag a hooked index finger past your nose.', 'SUMMER moved down to the nose.')
drag('dry', 'dry', 'chin', [0, 0.006, 0.012], 'Drag a hooked index finger across your chin.', 'SUMMER moved down to the chin.')
sign('red', 'red', [
  K('1', 'mouth', 'index', 'in', 'up+contra*0.2', [0, 0.0, 0.008]),
  K('X', 'chin', 'index', 'in', 'up+contra*0.2', [0, -0.015, 0.02]),
], 'Brush your index finger down from your lips.', { motion: { repeat: 1, beat: 0.24 }, hook: 'The color of lips.' })
const colour = (id: string, shape: string, how: string) =>
  sign(id, id, [
    K(shape, 'front', 'palm', 'out+contra*0.6', 'up', [0, 0.05, 0]),
    K(shape, 'front', 'palm', 'contra+in*0.2', 'up', [0, 0.05, 0]),
  ], how, { motion: { repeat: 2, beat: 0.13 } })
colour('blue', 'B', 'Shake a B-hand with a twist of the wrist.')
colour('green', 'G', 'Shake a G-hand with a twist of the wrist.')
colour('yellow', 'Y', 'Shake a Y-hand with a twist of the wrist.')
colour('purple', 'K', 'Shake a P-hand with a twist of the wrist.')
sign('black', 'black', [
  K('1', 'forehead', 'index', 'down', 'contra', [0.05, -0.01, 0.01]),
  K('1', 'forehead', 'index', 'down', 'contra', [-0.07, -0.01, 0.01]),
], 'Draw your index finger across your eyebrows.', { motion: { beat: 0.42 }, hook: 'The line of a dark eyebrow.' })
sign('white', 'white', [
  K('5', 'chest', 'tips', 'in', 'contra+up*0.5', [0, 0, 0.012]),
  K('flatO', 'chest', 'tips', 'in', 'contra+up*0.5', [-0.02, 0, 0.13]),
], 'Open hand on your chest, pull away while closing the fingers.', { motion: { beat: 0.48 }, hook: 'Plucking at a clean white shirt.' })
sign('cat', 'cat', [
  K('F', 'cheek', 'index', 'contra+out*0.3', 'up+out*0.2', [0.01, -0.01, 0.01]),
  K('F', 'cheek', 'index', 'contra+out*0.3', 'up+out*0.2', [-0.08, 0.0, 0.01]),
], 'Pinch a whisker by your cheek and pull it out.', { motion: { repeat: 1, beat: 0.26 }, hook: 'Whiskers.' })
sign('bird', 'bird', [
  K('babyC', 'mouth', 'back', 'out', 'up+contra*0.3', [-0.01, -0.045, 0.02]),
  K('babyO', 'mouth', 'back', 'out', 'up+contra*0.3', [-0.01, -0.045, 0.02]),
], 'Open and close index and thumb at your mouth.', { motion: { repeat: 1, beat: 0.18 }, hook: 'A little beak.' })
sign('same', 'same, me too', [
  K('Y', 'center', 'palm', 'down', 'out', [-0.09, 0.02, 0.05]),
  K('Y', 'center', 'palm', 'down', 'out', [-0.09, 0.02, -0.05]),
], 'Slide a Y-hand back and forth between you and the other person.', { motion: { repeat: 1, beat: 0.28 }, hook: 'You and me, connected.' })
sign('different', 'different', [
  K('1', 'center', 'index', 'out+down*0.4', 'up*0.5+contra*0.5+out*0.4', [0.015, 0.05, 0.02]),
  K('1', 'center', 'index', 'out+down*0.4', 'up*0.7+ipsi*0.2+out*0.4', [-0.13, 0.07, 0.02]),
], 'Cross your index fingers, then pull them apart.', { other: 'mirror', motion: { beat: 0.35 } })

// ---------------------------------------------------------------- more family
topic = 'family'
const twist = (id: string, en: string, shape: string, loc: 'cheek' | 'temple', o: V3, how: string, hook?: string) =>
  sign(id, en, [
    K(shape, loc, 'palm', 'out+contra*0.5', 'up', o),
    K(shape, loc, 'palm', 'contra+in*0.5', 'up', o),
  ], how, { motion: { repeat: 1, beat: 0.17 }, hook })
twist('aunt', 'aunt', 'A', 'cheek', [-0.055, 0, -0.01], 'Hold an A-hand beside your cheek and twist it a couple of times.', 'A for aunt, low on the face like other signs for women.')
twist('uncle', 'uncle', 'U', 'temple', [-0.055, 0.0, 0], 'Hold a U-hand beside your temple and twist it a couple of times.', 'U for uncle, high on the face like other signs for men.')
twist('cousin', 'cousin', 'C', 'cheek', [-0.065, 0.045, -0.01], 'Hold a C-hand at the side of your head and twist it a couple of times.')
const clasped = [K('C', 'center', 'palm', 'up+in*0.2', 'contra+out*0.5', [0.02, -0.04, 0])]
sign('husband', 'husband', [
  K('C', 'forehead', 'thumb', 'contra+in*0.4', 'up+contra*0.4', [-0.01, 0, 0.006]),
  K('C', 'other:palm', 'palm', 'down', 'contra*0.5+out', [0, 0.018, 0]),
], 'C-hand at your forehead, then bring it down to clasp your other hand.', { other: clasped, motion: { arc: [0, 0, 0.06], beat: 0.5 }, hook: 'Forehead for a man, then two hands joined.' })
sign('wife', 'wife', [
  K('C', 'chin', 'thumb', 'contra+in*0.4', 'up+contra*0.4', [-0.02, 0, 0.004]),
  K('C', 'other:palm', 'palm', 'down', 'contra*0.5+out', [0, 0.018, 0]),
], 'C-hand at your chin, then bring it down to clasp your other hand.', { other: clasped, motion: { arc: [0, 0, 0.05], beat: 0.46 }, hook: 'Chin for a woman, then two hands joined.' })
sign('marry', 'marry, wedding', [
  K('C', 'center', 'palm', 'down+contra*0.4', 'contra*0.5+out', [-0.13, 0.08, 0]),
  K('C', 'other:palm', 'palm', 'down', 'contra*0.5+out', [0, 0.018, 0]),
], 'Bring your two hands together in a clasp.', { other: clasped, motion: { beat: 0.45 }, face: { mouth: 0.8 }, hook: 'Joining hands at a wedding.' })
const cradle = [K('flat', 'belly', 'palm', 'up+in*0.3', 'contra+out*0.2', [0.03, 0.015, 0.1])]
sign('son', 'son', [
  K('flat', 'forehead', 'index', 'down+out*0.5', 'contra+up*0.6', [-0.03, 0, 0.012]),
  K('flat', 'belly', 'palm', 'up+in*0.3', 'contra+out*0.2', [0.05, 0.05, 0.12]),
], 'Fingertips at your forehead, then rest that arm on the other as if holding a baby.', { other: cradle, motion: { arc: [0, 0, 0.07], beat: 0.55 }, hook: 'Forehead for a boy, plus BABY.' })
sign('daughter', 'daughter', [
  K('flat', 'chin', 'index', 'down+in*0.5', 'contra+up*0.6', [-0.03, 0.01, 0.008]),
  K('flat', 'belly', 'palm', 'up+in*0.3', 'contra+out*0.2', [0.05, 0.05, 0.12]),
], 'Fingertips at your chin, then rest that arm on the other as if holding a baby.', { other: cradle, motion: { arc: [0, 0, 0.06], beat: 0.5 }, hook: 'Chin for a girl, plus BABY.' })

// ---------------------------------------------------------------- animals
topic = 'animals'
sign('dog', 'dog', [
  K('D', 'front', 'palm', 'up+contra*0.5', 'out+contra*0.4', [0.02, 0.02, 0]),
  K('G', 'front', 'palm', 'up+contra*0.5', 'out+contra*0.4', [0.02, 0.02, 0]),
], 'Snap your middle finger off your thumb, twice, as if calling a dog.', { motion: { repeat: 1, beat: 0.2 }, face: { mouth: 0.6 }, hook: 'Here, boy! Some people pat their thigh instead.' })
sign('fish', 'fish', [
  K('flat', 'front', 'palm', 'in+contra*0.6', 'contra+out*0.9', [0.0, 0.0, -0.04]),
  K('flat', 'front', 'palm', 'in+ipsi*0.1', 'contra+out*0.2', [0.04, 0.0, -0.02]),
  K('flat', 'front', 'palm', 'in+contra*0.6', 'contra+out*0.9', [0.08, 0.0, 0]),
  K('flat', 'front', 'palm', 'in+ipsi*0.1', 'contra+out*0.2', [0.12, 0.0, 0.02]),
], 'Wave a flat hand from side to side as it swims forward.', { motion: { beat: 0.2 }, hook: 'A tail swishing through water.' })
sign('horse', 'horse', [
  K('H', 'temple', 'thumb', 'out', 'up+ipsi*0.1', [0, 0.005, 0.0]),
  K('bentH', 'temple', 'thumb', 'out', 'up+ipsi*0.1', [0, 0.005, 0.0]),
], 'Thumb at your temple, two fingers up, bend them down twice.', { motion: { repeat: 1, beat: 0.2 }, hook: 'A twitching ear.' })
sign('cow', 'cow', [
  K('Y', 'temple', 'thumb', 'out+down*0.6', 'up+ipsi*0.3+out*0.4', [-0.004, 0.01, 0]),
  K('Y', 'temple', 'thumb', 'out', 'up+ipsi*0.3', [-0.004, 0.01, 0]),
], 'Thumb of a Y-hand on your temple, twist it back and forth.', { motion: { repeat: 1, beat: 0.22 }, hook: 'A horn.' })
sign('rabbit', 'rabbit, bunny', [
  K('H', 'temple', 'palm', 'in', 'up+ipsi*0.1', [-0.03, 0.045, 0.0]),
  K('bentH', 'temple', 'palm', 'in', 'up+ipsi*0.1', [-0.03, 0.045, 0.0]),
], 'Two fingers up at each side of your head, palms back. Flop them twice.', { other: 'mirror', motion: { repeat: 1, beat: 0.2 }, face: { mouth: 0.6 }, hook: 'Long floppy ears.' })
sign('bear', 'bear', [
  K('claw', 'farChest', 'tips', 'in', 'contra+up*0.7', [0.0, 0.03, 0.045]),
  K('claw', 'farChest', 'tips', 'in', 'contra+up*0.7', [-0.03, -0.01, 0.045]),
], 'Cross your arms and scratch your chest with both claws, twice.', { other: [
  K('claw', 'farChest', 'tips', 'in', 'contra+up*0.7', [0.0, 0.03, 0.012]),
  K('claw', 'farChest', 'tips', 'in', 'contra+up*0.7', [-0.03, -0.01, 0.012]),
], motion: { repeat: 1, beat: 0.24 }, hook: 'A bear having a good scratch.' })
sign('duck', 'duck', [
  K('openBeak', 'mouth', 'back', 'out', 'up+out*0.4', [-0.01, -0.05, 0.03]),
  K('beak', 'mouth', 'back', 'out', 'up+out*0.4', [-0.01, -0.05, 0.03]),
], 'Open and close two fingers and your thumb at your mouth.', { motion: { repeat: 1, beat: 0.18 }, hook: 'BIRD with a wider beak. Quack!' })
sign('mouse', 'mouse', [
  K('1', 'nose', 'index', 'in', 'up+contra*0.4', [-0.03, 0.0, 0.01]),
  K('1', 'nose', 'index', 'in', 'up+contra*0.7', [0.035, 0.0, 0.01]),
], 'Brush your index finger across the tip of your nose, twice.', { motion: { repeat: 1, beat: 0.2 }, hook: 'A twitchy little nose.' })
sign('elephant', 'elephant', [
  K('flat', 'nose', 'palm', 'contra+down*0.3', 'out+down*0.4', [0.0, -0.005, 0.055]),
  K('flat', 'center', 'palm', 'contra+down*0.3', 'out+down*0.8', [-0.01, 0.12, 0.02]),
  K('flat', 'center', 'palm', 'contra', 'out+up*0.7', [-0.01, 0.1, 0.12]),
], 'Start at your nose and trace a long trunk down and out.', { motion: { beat: 0.42 }, hook: 'The trunk, curling up at the end.' })
sign('pig', 'pig', [
  K('flat', 'chin', 'back', 'down', 'contra+out*0.2', [-0.01, -0.03, -0.01]),
  K('bent', 'chin', 'back', 'down', 'contra+out*0.2', [-0.01, -0.03, -0.01]),
], 'Flat hand under your chin, palm down. Flap the fingers twice.', { motion: { repeat: 1, beat: 0.2 }, hook: 'Chin-deep in the mud.' })
sign('monkey', 'monkey', [
  K('claw', 'belly', 'tips', 'in+contra*0.6', 'contra+up*0.4', [-0.13, 0.03, -0.02]),
  K('claw', 'belly', 'tips', 'in+contra*0.6', 'contra+up*0.4', [-0.13, 0.09, -0.02]),
], 'Scratch your ribs with both hands, twice.', { other: 'mirror', motion: { repeat: 1, beat: 0.22 }, face: { mouth: 0.8 }, hook: 'Be the monkey.' })
sign('butterfly', 'butterfly', [
  K('5', 'center', 'palm', 'in', 'up+contra*0.5', [0.03, 0.1, 0.0]),
  K('bent', 'center', 'palm', 'in', 'up+contra*0.5', [0.03, 0.1, 0.0]),
], 'Cross your hands at the thumbs, palms facing you, and flap the fingers.', { other: [
  K('5', 'center', 'palm', 'in', 'up+contra*0.5', [0.03, 0.1, 0.03]),
  K('bent', 'center', 'palm', 'in', 'up+contra*0.5', [0.03, 0.1, 0.03]),
], motion: { repeat: 1, beat: 0.24 }, face: { mouth: 0.7 }, hook: 'Your hands are the wings.' })
sign('turtle', 'turtle', [
  K('thumb', 'center', 'palm', 'contra', 'out+contra*0.3', [-0.02, -0.02, 0.0]),
  K('A', 'center', 'palm', 'contra', 'out+contra*0.3', [-0.02, -0.02, 0.0]),
], 'Hide a fist under your other hand and wiggle the thumb.', { other: [K('flat', 'center', 'palm', 'down+in*0.2', 'contra+out*0.4', [0.02, 0.035, 0.0])], motion: { repeat: 1, beat: 0.22 }, hook: 'A head poking out of its shell.' })

// ---------------------------------------------------------------- food
topic = 'food'
const plate = [K('flat', 'center', 'palm', 'up', 'out+contra*0.5', [0.03, -0.04, -0.02])]
sign('bread', 'bread', [
  K('bent', 'other:back', 'tips', 'in', 'contra+up*0.3', [-0.02, 0.035, 0.012]),
  K('bent', 'other:back', 'tips', 'in', 'contra+up*0.1', [-0.02, -0.035, 0.012]),
], 'Your other arm is the loaf. Slice down the back of that hand a couple of times.', { other: [K('flat', 'center', 'palm', 'in', 'contra+up*0.2', [0.0, 0.0, -0.04])], motion: { repeat: 1, beat: 0.24 }, hook: 'Cutting slices.' })
sign('cheese', 'cheese', [
  K('flat', 'other:palm', 'palm', 'down', 'contra+out*0.2', [0, 0.012, 0]),
  K('flat', 'other:palm', 'palm', 'down', 'contra*0.4+out', [0, 0.012, 0]),
], 'Press the heels of your hands together and twist back and forth.', { other: plate, motion: { repeat: 1, beat: 0.22 }, hook: 'Pressing the cheese.' })
sign('cookie', 'cookie', [
  K('claw', 'other:palm', 'tips', 'down', 'contra+up*0.2', [0, 0.012, 0]),
  K('claw', 'other:palm', 'tips', 'down', 'out+up*0.2', [0, 0.012, 0]),
], 'Set clawed fingertips on your palm, lift, twist and set them down again.', { other: plate, motion: { repeat: 1, beat: 0.28, arc: [0, 0.035, 0] }, face: { mouth: 0.6 }, hook: 'Cutting cookies out of dough.' })
sign('egg', 'egg', [
  K('U', 'other:index', 'middle', 'contra+in*0.4', 'contra+out*0.7', [0.03, 0.02, 0.01]),
  K('U', 'center', 'middle', 'contra+in*0.4+down*0.3', 'contra*0.6+out+down*0.7', [-0.07, -0.05, 0.02]),
], 'Tap one H-hand on the other, then let both fall apart.', { other: [
  K('U', 'center', 'middle', 'contra+in*0.4', 'contra+out*0.7', [0, 0, 0]),
  K('U', 'center', 'middle', 'contra+in*0.4+down*0.3', 'contra*0.6+out+down*0.7', [-0.07, -0.05, 0.02]),
], motion: { beat: 0.35 }, hook: 'Cracking the shell.' })
sign('candy', 'candy', [
  K('1', 'cheek', 'index', 'out+contra*0.4', 'up+contra*0.6', [-0.01, -0.01, 0.006]),
  K('1', 'cheek', 'index', 'in+contra*0.5', 'up+contra*0.6', [-0.01, -0.01, 0.006]),
], 'Press your index fingertip into your cheek and twist.', { motion: { repeat: 1, beat: 0.2 }, face: { mouth: 0.7 }, hook: 'APPLE with a straight finger. A sweet in your cheek.' })
sign('banana', 'banana', [
  K('flatO', 'other:index', 'tips', 'in+contra*0.3', 'contra*0.4+up*0.3+in', [-0.01, 0.0, 0.015]),
  K('flatO', 'other:index', 'tips', 'in+contra*0.3', 'contra*0.4+up*0.3+in', [-0.03, -0.09, 0.03]),
], 'Your other index finger is the banana. Peel it.', { other: [K('1', 'center', 'palm', 'out+contra*0.3', 'up', [0.0, 0.0, -0.04])], motion: { repeat: 1, beat: 0.28 }, hook: 'Pulling down the skin.' })
sign('ice_cream', 'ice cream', [
  K('S', 'mouth', 'knuckles', 'contra+in*0.2', 'up+in*0.1', [-0.01, -0.02, 0.05]),
  K('S', 'mouth', 'knuckles', 'contra+in*0.2', 'up+in*0.1', [-0.01, -0.08, 0.05]),
], 'Hold a cone at your mouth and lick, twice.', { motion: { repeat: 1, beat: 0.26 }, face: { mouth: 0.8, open: 0.4 }, hook: 'You are holding the cone.' })
sign('coffee', 'coffee', [K('S', 'other:side', 'palm', 'in+down*0.2', 'contra+out*0.1', [0, 0.045, 0.0])],
  'One fist on top of the other. Turn the top one in a circle.', { other: [K('S', 'center', 'palm', 'in', 'contra+out*0.1', [0.0, -0.05, 0])], motion: { circle: { plane: 'floor', r: 0.035, turns: 2 } }, hook: 'Cranking an old coffee grinder.' })
sign('hungry', 'hungry', [
  K('C', 'chest', 'tips', 'in', 'contra', [0.0, 0.05, 0.012]),
  K('C', 'chest', 'tips', 'in', 'contra', [0.0, -0.08, 0.012]),
], 'C-hand on your upper chest, slide it straight down.', { motion: { beat: 0.55 }, face: { mouth: -0.3 }, hook: 'Food going down an empty pipe.' })
sign('thirsty', 'thirsty', [
  K('1', 'neck', 'index', 'in+down*0.5', 'up+contra*0.4+in*0.6', [0.0, 0.015, 0.012]),
  K('1', 'neck', 'index', 'in+down*0.5', 'up+contra*0.4+in*0.5', [0.0, -0.06, 0.045]),
], 'Draw your index finger down your throat.', { motion: { beat: 0.5 }, hook: 'A dry throat wanting water.' })

// ---------------------------------------------------------------- health and emergencies
topic = 'health'
sign('hurt', 'hurt, pain', [
  K('1', 'center', 'index', 'in', 'contra+out*0.2', [-0.06, 0.03, 0]),
  K('1', 'center', 'index', 'in', 'contra+out*0.2', [-0.015, 0.03, 0]),
], 'Jab your two index fingers towards each other, twice. Do it near the part that hurts.', { other: 'mirror', motion: twice, face: { mouth: -0.8, brow: -0.7 }, hook: 'Stab, stab.' })
const upturned = [K('flat', 'center', 'palm', 'up', 'contra+out*0.7', [0.0, -0.04, 0])]
sign('doctor', 'doctor', tap(K('bent', 'other:wrist', 'tips', 'down', 'contra*0.5+out+up*0.3', [0, 0.008, 0]), [0, 0.045, 0]),
  'Tap bent fingertips on the inside of your wrist, twice.', { other: upturned, motion: twice, hook: 'Taking a pulse.' })
sign('medicine', 'medicine', [
  K('feel', 'other:palm', 'middle', 'down', 'contra+out*0.5', [0, 0.008, 0]),
  K('feel', 'other:palm', 'middle', 'down', 'contra*0.4+out', [0, 0.008, 0]),
], 'Middle fingertip in your palm. Rock the hand from side to side.', { other: plate, motion: { repeat: 1, beat: 0.2 }, hook: 'Grinding a pill.' })
sign('hospital', 'hospital', [
  K('U', 'farChest', 'middle', 'in', 'contra+up*0.4', [0.06, 0.07, 0.012]),
  K('U', 'farChest', 'middle', 'in', 'contra+up*0.4', [0.06, -0.01, 0.012]),
  K('U', 'farChest', 'middle', 'in', 'contra+up*0.4', [0.03, 0.03, 0.012]),
  K('U', 'farChest', 'middle', 'in', 'contra+up*0.4', [0.1, 0.03, 0.012]),
], 'With two fingers, draw a cross near your other shoulder.', { motion: { beat: 0.26 }, hook: 'The badge on a nurse’s sleeve.' })
sign('emergency', 'emergency', [
  K('E', 'front', 'palm', 'out', 'up', [-0.04, 0.06, 0]),
  K('E', 'front', 'palm', 'out', 'up', [0.04, 0.06, 0]),
], 'Shake an E-hand quickly from side to side.', { motion: { repeat: 2, beat: 0.16 }, face: { brow: 0.6, mouth: -0.5, open: 0.3 }, hook: 'A flashing light.' })
sign('careful', 'careful, take care', tap(K('K', 'other:side', 'edge', 'contra', 'out+contra*0.2', [0, 0.012, 0]), [0, 0.045, 0]),
  'Tap one K-hand on top of the other, twice.', { other: [K('K', 'center', 'palm', 'contra', 'out+contra*0.2', [0.0, -0.05, 0])], motion: twice, face: { brow: -0.5 }, hook: 'Two pairs of eyes keeping watch.' })
sign('police', 'police', tap(K('C', 'farChest', 'thumb', 'contra+in*0.3', 'up+contra*0.4', [0.0, 0.02, 0.01]), [-0.01, 0, 0.045]),
  'Tap a C-hand high on the other side of your chest, twice.', { motion: twice, hook: 'The badge.' })
sign('fire', 'fire', [
  K('5', 'front', 'palm', 'in+up*0.3', 'up', [0.04, -0.03, 0]),
  K('5', 'front', 'palm', 'in+up*0.3', 'up', [0.04, 0.06, 0]),
], 'Wiggle your fingers as both hands rise and fall in turns.', { other: 'mirror', motion: { repeat: 1, beat: 0.32, alternate: true, wiggle: true }, hook: 'Flames licking upward.' })
sign('phone', 'phone, call', tap(K('Y', 'ear', 'thumb', 'contra+in*0.2', 'up+out', [-0.022, -0.02, 0.02]), [-0.04, -0.01, 0.02]),
  'Hold a Y-hand at your cheek like a phone.', { hook: 'Call me.' })
sign('interpreter', 'interpret, interpreter', [
  K('F', 'center', 'index', 'out+contra*0.2', 'up*0.6+contra*0.5+out*0.5', [-0.014, 0.03, 0]),
  K('F', 'center', 'index', 'in+contra*0.4', 'up*0.6+contra*0.7', [-0.014, 0.03, 0]),
], 'Two F-hands meet, then twist in opposite directions a couple of times.', { other: 'mirror', motion: { repeat: 1, beat: 0.26, alternate: true }, hook: 'Turning one language into another.' })

// ---------------------------------------------------------------- talking with people
topic = 'talk'
sign('talk', 'talk, speak', tap(K('4', 'chin', 'index', 'contra', 'up+out*0.2', [0, 0.01, 0.006]), [0, 0, 0.045]),
  'Tap the index finger of a 4-hand on your chin, twice.', { motion: twice, hook: 'Words streaming from your mouth. This one is for speaking out loud.' })
sign('answer', 'answer, reply', [
  K('1', 'mouth', 'index', 'out+down*0.2', 'up+out*0.2', [-0.03, 0.0, 0.03]),
  K('1', 'center', 'index', 'down+out*0.2', 'out+up*0.2', [-0.04, 0.1, 0.12]),
], 'Both index fingers start near your mouth and tip forward.', { other: 'mirror', motion: { beat: 0.38 }, hook: 'Words going back to the other person.' })
sign('wait', 'wait', [K('5', 'front', 'palm', 'up+in*0.4', 'out*0.7+contra*0.3+up*0.4', [-0.04, 0.03, 0])],
  'Hold both hands up to one side, palms up, and wiggle your fingers.', { other: [K('5', 'front', 'palm', 'up+in*0.4', 'out*0.7+up*0.4+contra*0.2', [0.13, 0.03, -0.02])], motion: { wiggle: true, repeat: 1, beat: 0.5 }, hook: 'Drumming your fingers while you wait.' })
sign('show', 'show, example', [
  K('1', 'other:palm', 'index', 'in+contra*0.3', 'contra+up*0.2', [0, 0, -0.01]),
  K('1', 'other:palm', 'index', 'in+contra*0.3', 'contra+up*0.2', [0, 0, -0.01]),
], 'Index fingertip on your other palm. Move both hands forward together.', { other: [
  K('flat', 'center', 'palm', 'out', 'up', [-0.01, 0.05, -0.06]),
  K('flat', 'center', 'palm', 'out', 'up', [-0.01, 0.05, 0.07]),
], motion: { beat: 0.42 }, hook: 'Look at this, right here.' })
sign('write', 'write', [
  K('babyO', 'other:heel', 'index', 'down+contra*0.2', 'contra*0.6+out+down*0.2', [0.0, 0.01, 0]),
  K('babyO', 'other:tips', 'index', 'down+contra*0.2', 'contra*0.6+out+down*0.2', [0.0, 0.012, 0]),
], 'Pinch a pen and write across your palm.', { other: plate, motion: { repeat: 1, beat: 0.34 }, hook: 'Handy if you get stuck: ask someone to write it down.' })
sign('welcome', 'welcome', [
  K('flat', 'front', 'palm', 'up+contra*0.2', 'out+ipsi*0.4', [-0.06, 0.04, 0.06]),
  K('flat', 'center', 'palm', 'up+in*0.3', 'contra+out*0.4', [-0.03, -0.04, -0.06]),
], 'Sweep an open palm in towards your body.', { motion: { beat: 0.5 }, face: { mouth: 1 }, hook: 'Come on in. To answer THANK YOU, many people nod or sign thanks back instead.' })
sign('excuse_me', 'excuse me', [
  K('bent', 'other:palm', 'tips', 'down', 'contra*0.6+out+up*0.3', [0, 0.01, 0]),
  K('bent', 'other:tips', 'tips', 'down', 'contra*0.6+out+up*0.3', [0, 0.014, 0]),
], 'Brush bent fingertips off the end of your other palm, twice.', { other: plate, motion: { repeat: 1, beat: 0.24 }, face: { brow: 0.4, mouth: 0.2 }, hook: 'Brushing a small mistake away.' })
sign('i_love_you', 'I love you', [
  K('ILY', 'front', 'palm', 'out', 'up', [-0.02, 0.06, 0]),
  K('ILY', 'front', 'palm', 'out', 'up', [0.02, 0.06, 0.03]),
], 'Thumb, index and pinky up, palm out. Rock it gently.', { motion: { repeat: 1, beat: 0.26 }, face: { mouth: 1 }, hook: 'The letters I, L and Y in one hand.' })
sign('from', 'from', [
  K('X', 'other:index', 'knuckles', 'in+contra*0.2', 'up', [-0.005, 0.0, -0.03]),
  K('X', 'center', 'knuckles', 'in+contra*0.2', 'up+in*0.2', [-0.05, 0.07, -0.08]),
], 'Pull a hooked finger away from your other index finger.', { other: [K('1', 'center', 'palm', 'contra', 'up', [0.0, 0.0, 0.05])], motion: { beat: 0.38 }, hook: 'Coming away from where you started.' })
sign('live', 'live, address', [
  K('A', 'sideChest', 'palm', 'in', 'contra+up*0.4', [0, -0.09, 0.035]),
  K('A', 'sideChest', 'palm', 'in', 'contra+up*0.4', [0, 0.02, 0.035]),
], 'Two A-hands slide up your chest together.', { other: 'mirror', motion: { beat: 0.5 }, hook: 'Life rising through you.' })
sign('ready', 'ready', [
  K('R', 'center', 'palm', 'out+down*0.3', 'up+out*0.5', [-0.04, 0.02, 0]),
  K('R', 'center', 'palm', 'out+down*0.3', 'up+out*0.5', [-0.16, 0.02, 0]),
], 'Two R-hands side by side, move them apart.', { other: 'mirror', motion: { beat: 0.4 }, face: { brow: 0.3 } })

// ---------------------------------------------------------------- around the house and town
topic = 'places'
sign('house', 'house', [
  K('flat', 'center', 'tips', 'contra+down*0.6', 'up+contra*0.7+out*0.1', [-0.004, 0.13, 0]),
  K('flat', 'center', 'tips', 'contra+down*0.6', 'up+contra*0.7+out*0.1', [-0.09, 0.04, 0]),
  K('flat', 'center', 'tips', 'contra', 'up+out*0.3', [-0.09, -0.02, 0]),
], 'Fingertips together for the roof, then draw the walls.', { other: 'mirror', motion: { beat: 0.34 }, hook: 'Roof, then walls.' })
sign('door', 'door', [
  K('B', 'center', 'palm', 'out', 'up', [-0.045, 0.03, 0]),
  K('B', 'center', 'palm', 'contra', 'up', [-0.06, 0.03, -0.06]),
], 'Two flat hands side by side. Swing one open and shut.', { other: [K('B', 'center', 'palm', 'out', 'up', [-0.045, 0.03, 0])], motion: { repeat: 1, beat: 0.28 }, hook: 'Opening on a hinge.' })
sign('bed', 'bed', [
  K('flat', 'cheek', 'palm', 'contra+in*0.2', 'up+in*0.3', [-0.05, 0.02, -0.03]),
  K('flat', 'cheek', 'palm', 'contra+in*0.2', 'up+in*0.3', [-0.03, 0.02, -0.03]),
], 'Rest your cheek on your flat hand.', { face: { eyes: 0.7, mouth: 0.4, tilt: 5 }, hook: 'Head on the pillow.' })
sign('shoes', 'shoes', tap(K('S', 'center', 'palm', 'down', 'out', [-0.042, -0.02, 0]), [-0.05, 0, 0]),
  'Knock the sides of your fists together, twice.', { other: 'mirror', motion: twice, hook: 'Clicking your heels.' })
sign('clothes', 'clothes, dress', [
  K('5', 'sideChest', 'thumb', 'in', 'contra*0.6+up', [-0.01, 0.05, 0.008]),
  K('5', 'sideChest', 'thumb', 'in', 'contra*0.6+up', [-0.01, -0.05, 0.02]),
], 'Brush your thumbs down your chest, twice.', { other: 'mirror', motion: { repeat: 1, beat: 0.25 }, hook: 'Smoothing down a shirt.' })
sign('wash', 'wash', [K('A', 'other:palm', 'palm', 'down', 'contra+out*0.7', [0, 0.05, 0])],
  'Rub one fist in circles on top of the other.', { other: [K('A', 'center', 'palm', 'up', 'contra+out*0.7', [0, -0.05, 0])], motion: { circle: { plane: 'floor', r: 0.03, turns: 2 } }, hook: 'Scrubbing with a cloth.' })
sign('sit', 'sit, chair', [
  K('U', 'other:middle', 'middle', 'down', 'contra+out*0.3', [0.03, 0.07, -0.02]),
  K('U', 'other:middle', 'middle', 'down', 'contra+out*0.3', [0.03, 0.022, -0.02]),
], 'Sit two fingers on two fingers. Once for SIT, twice for CHAIR.', { other: [K('U', 'center', 'middle', 'down', 'out+contra*0.35', [0, -0.02, 0.03])], motion: { beat: 0.3 }, hook: 'Two legs hanging off a bench.' })
sign('table', 'table', tap(K('flat', 'center', 'palm', 'down', 'contra+out*0.1', [0.0, 0.03, 0.0]), [0, 0.05, 0]),
  'One forearm on top of the other, tap twice.', { other: [K('flat', 'center', 'palm', 'down', 'contra+out*0.1', [0.0, -0.01, 0.0])], motion: twice, hook: 'A flat tabletop.' })
sign('store', 'store, shop', [
  K('flatO', 'front', 'wrist', 'down+in*0.3', 'down+out*0.2', [0.03, 0.04, 0]),
  K('flatO', 'front', 'wrist', 'down+out*0.6', 'out+down*0.5', [0.03, 0.04, 0]),
], 'Two bunched hands point down, then swing outward twice.', { other: 'mirror', motion: { repeat: 1, beat: 0.24 }, hook: 'Holding up goods for sale.' })
sign('money', 'money', tap(K('flatO', 'other:palm', 'back', 'up', 'contra*0.6+out', [0, 0.012, 0]), [0, 0.045, 0]),
  'Tap the back of a bunched hand on your palm, twice.', { other: plate, motion: twice, hook: 'Slapping down a wad of cash.' })
sign('buy', 'buy', [
  K('flatO', 'other:palm', 'back', 'up', 'contra*0.5+out', [0, 0.012, 0]),
  K('flatO', 'center', 'palm', 'up', 'out+contra*0.3', [-0.0, 0.02, 0.13]),
], 'Take money from your palm and hand it over.', { other: plate, motion: { arc: [0, 0.03, 0], beat: 0.42 }, hook: 'MONEY, given away.' })
sign('walk', 'walk', [
  K('flat', 'front', 'palm', 'down', 'out', [0.05, 0.02, 0.06]),
  K('flat', 'front', 'palm', 'down', 'out', [0.05, -0.01, -0.06]),
], 'Flat hands step forward in turns.', { other: 'mirror', motion: { repeat: 1, beat: 0.34, alternate: true }, hook: 'Your hands are feet.' })
sign('game', 'game', tap(K('A', 'center', 'knuckles', 'in', 'contra', [-0.012, 0, 0]), [-0.06, 0, 0]),
  'Two A-hands, thumbs up. Bring the knuckles together twice.', { other: 'mirror', motion: twice, face: { mouth: 0.6 }, hook: 'Two teams facing off.' })

// ---------------------------------------------------------------- weather and nature
topic = 'nature'
sign('rain', 'rain', [
  K('claw', 'beside', 'palm', 'down+out*0.3', 'out+up*0.4', [0.08, 0.14, 0.06]),
  K('claw', 'beside', 'palm', 'down+out*0.3', 'out+down*0.1', [0.08, 0.04, 0.06]),
], 'Clawed hands drop down together, twice.', { other: 'mirror', motion: { repeat: 1, beat: 0.24 }, hook: 'Drops coming down.' })
sign('snow', 'snow', [
  K('5', 'beside', 'palm', 'down+out*0.3', 'out+up*0.2', [0.06, 0.16, 0.06]),
  K('5', 'beside', 'palm', 'down+out*0.3', 'out+up*0.2', [0.09, -0.05, 0.06]),
], 'Open hands float down slowly while the fingers wiggle.', { other: 'mirror', motion: { wiggle: true, beat: 1.0 }, hook: 'Soft flakes. RAIN falls hard; SNOW drifts.' })
sign('wind', 'wind, windy', [
  K('5', 'front', 'palm', 'contra', 'up+out*0.3', [-0.03, 0.1, 0]),
  K('5', 'front', 'palm', 'contra', 'up+out*0.3+contra*0.4', [0.06, 0.1, 0]),
], 'Both open hands sway from side to side together.', { other: [
  K('5', 'front', 'palm', 'contra', 'up+out*0.3+contra*0.4', [0.06, 0.1, 0]),
  K('5', 'front', 'palm', 'contra', 'up+out*0.3', [-0.03, 0.1, 0]),
], motion: { repeat: 1, beat: 0.36 }, hook: 'Everything leaning the same way.' })
sign('tree', 'tree', [
  K('5', 'front', 'palm', 'in+contra*0.6', 'up', [0.04, 0.13, 0.0]),
  K('5', 'front', 'palm', 'out+contra*0.6', 'up', [0.04, 0.13, 0.0]),
], 'Stand your forearm on your other hand and twist the open hand.', { other: [K('flat', 'center', 'palm', 'down', 'contra', [0.05, -0.08, -0.02])], motion: { repeat: 2, beat: 0.2 }, hook: 'Trunk, branches, ground.' })
sign('flower', 'flower', [
  K('flatO', 'nose', 'tips', 'in', 'up+in*0.3', [-0.028, -0.008, 0.002]),
  K('flatO', 'nose', 'tips', 'in', 'up+in*0.3', [0.032, -0.008, 0.002]),
], 'Touch bunched fingertips to one side of your nose, then the other.', { motion: { arc: [0, 0, 0.03], beat: 0.4 }, face: { mouth: 0.6, eyes: 0.3 }, hook: 'Smelling a flower.' })
sign('star', 'star', [
  K('1', 'forehead', 'index', 'out', 'up+out*0.2', [-0.024, 0.15, 0.1]),
  K('1', 'forehead', 'index', 'out', 'up+out*0.2', [-0.024, 0.08, 0.1]),
], 'Point both index fingers up and brush them past each other in turns.', { other: 'mirror', motion: { repeat: 1, beat: 0.22, alternate: true }, face: { tilt: -6 }, hook: 'Twinkling, up in the sky.' })

// ---------------------------------------------------------------- describing
topic = 'describe'
sign('big', 'big, large', [
  K('babyC', 'center', 'index', 'contra+out*0.4', 'up*0.5+contra*0.5+out', [-0.04, 0.02, 0]),
  K('babyC', 'center', 'index', 'contra+out*0.4', 'up*0.5+contra*0.5+out', [-0.19, 0.03, 0]),
], 'Curved index fingers and thumbs. Pull your hands wide apart.', { other: 'mirror', motion: { beat: 0.42 }, face: { brow: 0.6, open: 0.5 }, hook: 'The bigger the thing, the wider you go.' })
sign('small', 'small, little', [
  K('flat', 'center', 'palm', 'contra', 'out', [-0.09, 0, 0]),
  K('flat', 'center', 'palm', 'contra', 'out', [-0.05, 0, 0]),
], 'Flat palms facing, move them a little closer, twice.', { other: 'mirror', motion: { repeat: 1, beat: 0.2 }, face: { eyes: 0.3 }, hook: 'Only this much.' })
sign('new', 'new', [
  K('bent', 'other:tips', 'back', 'up+in*0.4', 'contra+out*0.2', [-0.02, 0.012, 0.02]),
  K('bent', 'other:heel', 'back', 'up+in*0.4', 'contra+out*0.2', [-0.01, 0.022, 0.0]),
], 'Scoop the back of your hand along your other palm.', { other: plate, motion: { beat: 0.4 }, face: { mouth: 0.4 }, hook: 'Turning over a fresh page.' })
sign('beautiful', 'beautiful', [
  K('5', 'forehead', 'palm', 'in', 'up+contra*0.4', [0.0, -0.04, 0.05]),
  K('5', 'cheek', 'palm', 'in', 'up+contra*0.3', [0.12, 0.0, 0.06]),
  K('flatO', 'chin', 'tips', 'in', 'up', [0, 0.0, 0.03]),
], 'Circle your open hand around your face and close it at your chin.', { motion: { beat: 0.34 }, face: { mouth: 0.9 }, hook: 'What a lovely face.' })
sign('funny', 'funny', [
  K('U', 'nose', 'middle', 'in', 'up+contra*0.2', [0, 0.006, 0.01]),
  K('N', 'nose', 'back', 'in', 'up+contra*0.2', [-0.01, -0.07, 0.05]),
], 'Brush two fingertips down off the tip of your nose, twice.', { motion: { repeat: 1, beat: 0.22 }, face: { mouth: 1 }, hook: 'Tickling your nose.' })
sign('right', 'right, correct', [
  K('1', 'other:side', 'edge', 'contra', 'out', [0, 0.09, 0]),
  K('1', 'other:side', 'edge', 'contra', 'out', [0, 0.012, 0]),
], 'Both index fingers point forward. Bring one down on top of the other.', { other: [K('1', 'center', 'palm', 'contra', 'out', [0.0, -0.05, 0])], motion: { beat: 0.28 }, face: { head: 'nod' }, hook: 'Lined up exactly.' })
sign('wrong', 'wrong, mistake', [
  K('Y', 'chin', 'back', 'in', 'contra+up*0.7', [-0.02, 0, 0.09]),
  K('Y', 'chin', 'knuckles', 'in', 'contra+up*0.7', [-0.0, 0, 0.032]),
], 'Bring the knuckles of a Y-hand to your chin.', { motion: { beat: 0.3 }, face: { brow: -0.5, mouth: -0.4 } })
sign('hard', 'hard, difficult', [
  K('bentV', 'other:knuckles', 'knuckles', 'in+down*0.4', 'contra+out*0.2', [0, 0.08, 0]),
  K('bentV', 'other:knuckles', 'knuckles', 'in+down*0.4', 'contra+out*0.2', [0, 0.02, 0]),
], 'Knock one bent V-hand on the other.', { other: [K('bentV', 'center', 'palm', 'in+down*0.4', 'contra+out*0.2', [0, -0.04, 0])], motion: { beat: 0.26 }, face: { brow: -0.6, mouth: -0.4 }, hook: 'Knuckles on something hard.' })
sign('try', 'try', [
  K('S', 'front', 'palm', 'in+contra*0.3', 'up', [0.05, 0.0, -0.07]),
  K('S', 'front', 'palm', 'out+down*0.2', 'up*0.6+out', [0.05, -0.02, 0.05]),
], 'Two fists push forward with some effort.', { other: 'mirror', motion: { beat: 0.42 }, face: { brow: -0.3 }, hook: 'Shoving a heavy door.' })
sign('practice', 'practice', [
  K('A', 'other:side', 'palm', 'down', 'out+contra*0.3', [-0.0, 0.035, 0.03]),
  K('A', 'other:side', 'palm', 'down', 'out+contra*0.3', [-0.0, 0.035, -0.04]),
], 'Rub a fist back and forth along your other index finger.', { other: [K('1', 'center', 'palm', 'contra+in*0.2', 'contra*0.5+out', [0.0, -0.04, 0])], motion: { repeat: 1, beat: 0.2 }, hook: 'Polishing a skill.' })
sign('with', 'with, together', [
  K('A', 'center', 'palm', 'contra', 'out+up*0.3', [-0.13, 0, 0]),
  K('A', 'center', 'palm', 'contra', 'out+up*0.3', [-0.028, 0, 0]),
], 'Two A-hands come together, palm to palm.', { other: 'mirror', motion: { beat: 0.34 }, hook: 'Side by side.' })
sign('dance', 'dance', [
  K('V', 'other:palm', 'middle', 'in', 'down+contra*0.75', [0.03, 0.02, 0]),
  K('V', 'other:palm', 'middle', 'in', 'down+contra*0.1', [-0.03, 0.02, 0]),
], 'Two finger-legs swing back and forth over your palm.', { other: [K('flat', 'center', 'palm', 'up', 'out+contra*0.6', [0.0, -0.07, 0])], motion: { repeat: 2, beat: 0.24 }, face: { mouth: 0.9 }, hook: 'Little legs on a dance floor.' })
sign('music', 'music, song', [
  K('flat', 'center', 'palm', 'in+down*0.4', 'contra+out*0.2', [-0.06, 0.06, 0]),
  K('flat', 'center', 'palm', 'in+down*0.4', 'contra+out*0.2', [0.07, 0.06, 0]),
], 'Swing a flat hand back and forth above your other arm.', { other: [K('flat', 'center', 'palm', 'up+in*0.2', 'contra+out*0.7', [-0.03, -0.09, 0])], motion: { repeat: 1, beat: 0.32 }, face: { mouth: 0.7 }, hook: 'A conductor keeping time.' })

// ---------------------------------------------------------------- signs that move through space
topic = 'space'
sign('give_you', 'I give you', [
  K('flatO', 'center', 'palm', 'up', 'out', [-0.05, 0.02, -0.1]),
  K('flatO', 'center', 'palm', 'up', 'out', [-0.05, 0.04, 0.12]),
], 'Hold something small and move it from you to them.', { motion: { arc: [0, 0.03, 0], beat: 0.45 }, hook: 'The path shows who gives and who gets.' })
sign('give_me', 'you give me', [
  K('flatO', 'center', 'palm', 'up+in*0.2', 'out', [-0.05, 0.04, 0.12]),
  K('flatO', 'center', 'palm', 'up+in*0.8', 'contra+up*0.4', [-0.05, 0.02, -0.12]),
], 'The same sign, moving from them to you.', { motion: { arc: [0, 0.03, 0], beat: 0.45 }, hook: 'Reverse the path, reverse the meaning.' })
sign('help_you', 'I help you', [
  K('thumb', 'other:palm', 'edge', 'contra', 'out', [0, 0.012, 0]),
  K('thumb', 'other:palm', 'edge', 'contra', 'out', [0, 0.012, 0]),
], 'Sign HELP while moving it towards them.', { other: [
  K('flat', 'center', 'palm', 'up', 'contra+out*0.5', [0, -0.05, -0.1]),
  K('flat', 'center', 'palm', 'up', 'contra+out*0.5', [0, -0.02, 0.09]),
], motion: { beat: 0.5 } })
sign('help_me', 'you help me', [
  K('thumb', 'other:palm', 'edge', 'contra', 'out', [0, 0.012, 0]),
  K('thumb', 'other:palm', 'edge', 'contra', 'out', [0, 0.012, 0]),
], 'Sign HELP while moving it towards yourself.', { other: [
  K('flat', 'center', 'palm', 'up', 'contra+out*0.5', [0, -0.02, 0.09]),
  K('flat', 'center', 'palm', 'up', 'contra+out*0.5', [0, -0.05, -0.1]),
], motion: { beat: 0.5 } })
sign('ask_you', 'I ask you', [
  K('1', 'center', 'knuckles', 'out', 'up+out*0.2', [-0.06, 0.08, -0.08]),
  K('X', 'center', 'knuckles', 'out+down*0.4', 'up*0.5+out', [-0.06, 0.05, 0.08]),
], 'Index finger moves towards them as it hooks into a question mark.', { motion: { beat: 0.42 }, hook: 'Drawing a question mark at someone.' })
sign('tell_you', 'I tell you', [
  K('1', 'chin', 'index', 'in+up*0.3', 'up+in*0.3', [0, 0.0, 0.006]),
  K('1', 'center', 'index', 'up', 'out', [-0.02, 0.09, 0.12]),
], 'Index finger from your chin out to them.', { motion: { beat: 0.42 }, hook: 'Words leaving your mouth, landing on them.' })
sign('there', 'over there, he, she, they', [
  K('1', 'front', 'index', 'down+contra*0.3', 'out+ipsi*0.6', [-0.03, 0.03, 0]),
  K('1', 'front', 'index', 'down+contra*0.3', 'out+ipsi*0.8', [-0.1, 0.03, 0.07]),
], 'Point to a spot in space. That spot now stands for the person or thing.', { hook: 'ASL parks people in space and points back to them.' })
sign('cl_vehicle', 'a vehicle drives past', [
  K('3', 'center', 'palm', 'contra', 'out', [-0.18, 0.0, -0.06]),
  K('3', 'center', 'palm', 'contra', 'out+contra*0.3', [-0.06, 0.0, 0.05]),
  K('3', 'center', 'palm', 'contra', 'out+contra*0.8', [0.09, 0.0, 0.07]),
], 'Turn a 3-hand on its side. It is now any car, bike or boat, and it moves like one.', { motion: { beat: 0.5 } })
sign('cl_person', 'a person walks up', [
  K('1', 'center', 'palm', 'in', 'up', [-0.04, 0.0, 0.12]),
  K('1', 'center', 'palm', 'in', 'up', [-0.04, 0.0, -0.06]),
], 'One upright finger is one person. Move it the way they moved.', { motion: { beat: 0.8 } })
sign('cl_two_legs', 'somebody jumps', [
  K('V', 'other:palm', 'middle', 'in', 'down+contra*0.35', [0, 0.004, 0]),
  K('bentV', 'other:palm', 'middle', 'in', 'down+contra*0.35', [0, 0.02, 0]),
  K('V', 'other:palm', 'middle', 'in', 'down+contra*0.35', [0, 0.12, 0]),
  K('V', 'other:palm', 'middle', 'in', 'down+contra*0.35', [0, 0.004, 0]),
], 'Two fingers are legs standing on your palm. Bend them and jump.', { other: [K('flat', 'center', 'palm', 'up', 'out+contra*0.6', [0.0, -0.07, 0])], motion: { beat: 0.26 } })

// ---------------------------------------------------------------- more animals
topic = 'wild'
sign('animal', 'animal', [
  K('bent', 'sideChest', 'tips', 'in', 'contra+up*0.5', [0.02, 0, 0.01]),
  K('bent', 'sideChest', 'tips', 'in+ipsi*0.5', 'contra+out*0.7', [0.02, 0, 0.01]),
], 'Keep your fingertips on your chest and rock both hands towards each other, twice.', { other: 'mirror', motion: { repeat: 1, beat: 0.24 }, hook: 'A chest breathing in and out.' })
sign('lion', 'lion', [
  K('claw', 'forehead', 'palm', 'down+in*0.4', 'in+up*0.5', [-0.01, 0.05, 0.045]),
  K('claw', 'crown', 'palm', 'down', 'in+up*0.1', [-0.01, 0.045, -0.05]),
], 'Clawed hand above your forehead, comb it back over your head.', { motion: { beat: 0.6 }, hook: 'A big shaggy mane.' })
sign('tiger', 'tiger', [
  K('claw', 'cheek', 'tips', 'in', 'contra+up*0.7', [0.025, 0.0, 0.03]),
  K('claw', 'cheek', 'tips', 'in', 'contra+up*0.7', [-0.045, 0.0, 0.02]),
], 'Clawed fingertips at your cheeks. Pull both hands outward, twice.', { other: 'mirror', motion: { repeat: 1, beat: 0.26 }, face: { brow: -0.4 }, hook: 'Stripes on a face.' })
sign('zebra', 'zebra', [
  K('4', 'chest', 'tips', 'in', 'contra', [-0.0, 0.03, 0.02]),
  K('4', 'sideChest', 'tips', 'in', 'contra', [-0.05, 0.02, 0.02]),
  K('4', 'belly', 'tips', 'in', 'contra', [-0.0, 0.05, 0.02]),
  K('4', 'belly', 'tips', 'in', 'contra', [-0.12, 0.05, 0.02]),
], 'Draw stripes across your chest with spread fingers, then again lower down.', { other: 'mirror', motion: { beat: 0.34 }, hook: 'Stripes all over.' })
sign('giraffe', 'giraffe', [
  K('C', 'neck', 'palm', 'in', 'contra+up*0.3', [-0.01, 0.0, 0.045]),
  K('C', 'forehead', 'palm', 'in', 'contra+up*0.3', [-0.02, 0.02, 0.14]),
], 'Hold your neck with a C-hand, then slide it up and forward.', { motion: { beat: 0.7 }, hook: 'A very long neck.' })
sign('wolf', 'wolf', [
  K('claw', 'nose', 'tips', 'in', 'up*0.8+in', [0, -0.02, 0.03]),
  K('flatO', 'nose', 'tips', 'in', 'up*0.8+in', [0, -0.03, 0.12]),
], 'Open fingers around your nose, pull them forward and close.', { motion: { beat: 0.45 }, hook: 'A long snout.' })
sign('frog', 'frog', [
  K('S', 'chin', 'back', 'down', 'contra+out*0.2', [-0.01, -0.03, -0.01]),
  K('V', 'chin', 'back', 'down', 'contra+out*0.2', [-0.01, -0.03, -0.01]),
], 'Fist under your chin. Flick two fingers out, twice.', { motion: { repeat: 1, beat: 0.2 }, hook: 'Two legs springing.' })
sign('owl', 'owl', [
  K('O', 'eye', 'palm', 'contra+out*0.5', 'up', [-0.01, 0.0, 0.05]),
  K('O', 'eye', 'palm', 'contra+in*0.5', 'up', [-0.01, 0.0, 0.05]),
], 'Look through two O-hands and twist them, twice.', { other: 'mirror', motion: { repeat: 1, beat: 0.22 }, face: { open: 0.3 }, hook: 'Big round eyes. Hoo?' })
sign('bee', 'bee', [
  K('F', 'cheek', 'index', 'in+contra*0.4', 'up+contra*0.5', [0, 0, 0.006]),
  K('flat', 'cheek', 'tips', 'in+contra*0.4', 'up+contra*0.5', [-0.005, 0.0, 0.02]),
  K('flat', 'cheek', 'tips', 'out+contra*0.4', 'up+ipsi*0.2', [-0.06, -0.01, 0.08]),
], 'Touch your cheek with an F-hand, then brush it away with a flat hand.', { motion: { beat: 0.28 }, hook: 'It stung you. Shoo!' })
sign('bug', 'bug, insect', [
  K('3', 'nose', 'thumb', 'contra', 'up+out*0.3', [0, 0, 0.006]),
  K('bent3', 'nose', 'thumb', 'contra', 'up+out*0.3', [0, 0, 0.006]),
], 'Thumb on your nose. Bend two fingers, twice.', { motion: { repeat: 1, beat: 0.18 }, hook: 'Twitching feelers.' })

// ---------------------------------------------------------------- things
topic = 'things'
sign('airplane', 'airplane, plane', [
  K('ILY', 'front', 'palm', 'down+out*0.2', 'out+contra*0.4+up*0.2', [0.0, 0.2, -0.05]),
  K('ILY', 'front', 'palm', 'down+out*0.2', 'out+contra*0.4+up*0.2', [0.0, 0.21, 0.01]),
], 'I-love-you hand, palm down, beside your head. Push it forward a little, twice.', { motion: { repeat: 1, beat: 0.2 }, hook: 'Wings and a nose.' })
sign('boat', 'boat', [
  K('flat', 'center', 'edge', 'up+contra*0.7', 'out+contra*0.2', [-0.01, -0.04, -0.03]),
  K('flat', 'center', 'edge', 'up+contra*0.7', 'out+contra*0.2', [-0.01, -0.03, 0.05]),
], 'Cup your two hands into a hull and bob them forward, twice.', { other: 'mirror', motion: { repeat: 1, beat: 0.32, arc: [0, 0.03, 0] }, hook: 'A little boat riding the waves.' })
sign('train', 'train', [
  K('U', 'other:middle', 'middle', 'down', 'out+contra*0.8', [0.025, 0.022, 0.025]),
  K('U', 'other:middle', 'middle', 'down', 'out+contra*0.8', [0.06, 0.022, -0.02]),
], 'Lay two fingers across two fingers and slide them back and forth.', { other: [K('U', 'center', 'middle', 'down', 'out+contra*0.8', [0, -0.03, 0])], motion: { repeat: 1, beat: 0.22 }, hook: 'Wheels running along the track.' })
sign('gift', 'gift, present', [
  K('X', 'front', 'palm', 'contra', 'up+out*0.3', [0.05, 0.03, -0.05]),
  K('X', 'front', 'palm', 'contra+down*0.3', 'out+up*0.5', [0.05, 0.02, 0.05]),
], 'Two hooked index fingers tip forward together.', { other: 'mirror', motion: { arc: [0, 0.03, 0], beat: 0.4 }, face: { mouth: 0.6 }, hook: 'Handing over something with a ribbon.' })
sign('toy', 'toy', [
  K('T', 'front', 'palm', 'in', 'up', [0.02, 0.03, 0]),
  K('T', 'front', 'palm', 'contra', 'up', [0.02, 0.03, 0]),
], 'Shake two T-hands by twisting your wrists.', { other: 'mirror', motion: { repeat: 2, beat: 0.14 }, face: { mouth: 0.7 }, hook: 'PLAY, with the letter T.' })
sign('hat', 'hat', tap(K('flat', 'crown', 'palm', 'contra+down*0.9', 'up+contra*0.9', [-0.065, -0.055, 0]), [-0.045, 0.02, 0]),
  'Pat the side of your head up near the top, twice.', { motion: twice, hook: 'It is on your head.' })
sign('movie', 'movie, film', [
  K('5', 'other:palm', 'heel', 'out', 'up+contra*0.35', [0, -0.01, -0.02]),
  K('5', 'other:palm', 'heel', 'out', 'up+ipsi*0.35', [0, -0.01, -0.02]),
], 'Rest the heel of an open hand on your other palm and wave it side to side.', { other: [K('flat', 'center', 'palm', 'in', 'contra+up*0.2', [0.0, -0.02, 0.02])], motion: { repeat: 1, beat: 0.18 }, hook: 'Light flickering on a screen.' })
sign('chocolate', 'chocolate', [K('C', 'other:back', 'thumb', 'contra+down*0.5', 'out+contra*0.6', [0, 0.02, 0])],
  'Circle a C-hand on the back of your other hand.', { other: [K('flat', 'center', 'palm', 'down', 'contra+out*0.4', [0.02, -0.05, 0])], motion: { circle: { plane: 'floor', r: 0.03, turns: 2 } }, face: { mouth: 0.6 }, hook: 'Stirring a pot of melted chocolate.' })
sign('orange', 'orange', [
  K('C', 'mouth', 'palm', 'contra', 'out+up*0.7', [-0.03, -0.02, 0.04]),
  K('S', 'mouth', 'palm', 'contra', 'out+up*0.7', [-0.03, -0.02, 0.04]),
], 'Squeeze your hand at your mouth, twice. The fruit and the color are the same sign.', { motion: { repeat: 1, beat: 0.2 }, hook: 'Squeezing juice into your mouth.' })
sign('sun', 'sun', [
  K('flatO', 'temple', 'palm', 'contra+down*0.7+in*0.3', 'contra+up*0.3', [-0.14, 0.08, 0.08]),
  K('5', 'temple', 'palm', 'contra+down*0.7+in*0.3', 'contra+up*0.3', [-0.11, 0.055, 0.07]),
], 'Bunched hand up beside your head, then open it towards you.', { motion: { beat: 0.4 }, hook: 'Sunbeams falling on your face.' })
sign('moon', 'moon', [
  K('babyC', 'temple', 'thumb', 'contra', 'up+contra*0.2', [-0.012, -0.02, 0.01]),
  K('babyC', 'temple', 'thumb', 'contra', 'up+contra*0.2', [-0.08, 0.05, 0.08]),
], 'Hold a small crescent beside your eye, then lift it to the sky.', { motion: { beat: 0.5 }, face: { tilt: -5 }, hook: 'A crescent moon.' })
sign('party', 'party', [
  K('K', 'front', 'palm', 'down+out*0.3', 'out+up*0.2', [-0.02, 0.02, 0]),
  K('K', 'front', 'palm', 'down+out*0.3', 'out+up*0.2', [0.06, 0.02, 0]),
], 'Two P-hands swing side to side together.', { other: [
  K('K', 'front', 'palm', 'down+out*0.3', 'out+up*0.2', [0.06, 0.02, 0]),
  K('K', 'front', 'palm', 'down+out*0.3', 'out+up*0.2', [-0.02, 0.02, 0]),
], motion: { repeat: 1, beat: 0.24 }, face: { mouth: 1 }, hook: 'Hands that want to dance.' })

// ---------------------------------------------------------------- more doing
topic = 'doing'
sign('look', 'look, watch', [
  K('V', 'eye', 'palm', 'down+out*0.2', 'out+contra*0.2', [-0.04, -0.03, 0.02]),
  K('V', 'eye', 'palm', 'down+out*0.2', 'out+contra*0.2', [-0.05, -0.05, 0.13]),
], 'Aim two fingertips forward from your eyes, palm down.', { motion: { beat: 0.34 }, hook: 'Your gaze going out. SEE keeps the fingers up.' })
sign('find', 'find', [
  K('5', 'front', 'palm', 'down', 'out', [0.04, -0.05, 0]),
  K('F', 'front', 'palm', 'out+down*0.4', 'up+out*0.5', [0.04, 0.1, 0]),
], 'Open hand, palm down. Pinch and lift.', { motion: { beat: 0.4 }, hook: 'Picking something out of the grass.' })
sign('open', 'open', [
  K('B', 'center', 'palm', 'out', 'up', [-0.045, 0.03, 0]),
  K('B', 'center', 'palm', 'contra', 'up', [-0.13, 0.03, -0.04]),
], 'Flat hands side by side, palms out. Swing them apart.', { other: 'mirror', motion: { beat: 0.36 }, hook: 'Double doors.' })
sign('close', 'close, shut', [
  K('B', 'center', 'palm', 'contra', 'up', [-0.13, 0.03, -0.04]),
  K('B', 'center', 'palm', 'out', 'up', [-0.045, 0.03, 0]),
], 'Palms facing each other. Swing your hands together.', { other: 'mirror', motion: { beat: 0.36 }, hook: 'OPEN, run backwards.' })
sign('make', 'make', [
  K('S', 'other:side', 'edge', 'contra+in*0.4', 'out+contra*0.3', [0, 0.012, 0]),
  K('S', 'other:side', 'edge', 'in+up*0.2', 'contra+out*0.3', [0, 0.014, 0]),
], 'One fist on top of the other. Twist them, twice.', { other: [
  K('S', 'center', 'palm', 'contra+in*0.4', 'out+contra*0.3', [0.0, -0.05, 0]),
  K('S', 'center', 'palm', 'in+up*0.2', 'contra+out*0.3', [0.0, -0.05, 0]),
], motion: { repeat: 1, beat: 0.24 }, hook: 'Screwing two parts together.' })
sign('cut', 'cut (with scissors)', [
  K('V', 'front', 'palm', 'contra+in*0.3', 'contra+out*0.8', [0.0, 0.04, 0]),
  K('U', 'front', 'palm', 'contra+in*0.3', 'contra+out*0.8', [0.05, 0.04, 0]),
], 'Snip with two fingers as your hand moves across.', { motion: { repeat: 1, beat: 0.2 }, hook: 'Your fingers are the scissors.' })
sign('stay', 'stay', [
  K('Y', 'front', 'palm', 'down', 'out', [0.02, 0.06, 0]),
  K('Y', 'front', 'palm', 'down', 'out', [0.02, -0.03, 0.03]),
], 'Y-hand, palm down, press it down and stop.', { motion: { beat: 0.34 }, hook: 'Right there. Do not move.' })
sign('hide', 'hide', [
  K('A', 'mouth', 'thumb', 'contra', 'up+in*0.1', [0, 0, 0.004]),
  K('A', 'center', 'palm', 'contra', 'out+contra*0.3', [-0.01, -0.04, 0.0]),
], 'Thumb on your lips, then slip that hand under your other palm.', { other: [K('bent', 'center', 'palm', 'down+in*0.2', 'contra+out*0.3', [0.02, 0.035, 0.0])], motion: { beat: 0.5 }, hook: 'A secret tucked away.' })
sign('touch', 'touch', tap(K('feel', 'other:back', 'middle', 'down', 'contra+out*0.5', [0, 0.008, 0]), [0, 0.06, 0]),
  'Touch the back of your other hand with your middle fingertip.', { other: [K('S', 'center', 'palm', 'down', 'contra+out*0.4', [0.02, -0.05, 0])], motion: { beat: 0.3 }, hook: 'It is a touch.' })
sign('dream', 'dream', [
  K('1', 'temple', 'index', 'in+contra*0.4', 'up+contra*0.6', [0.012, 0.01, 0.014]),
  K('X', 'temple', 'index', 'in+contra*0.4', 'up+contra*0.5', [-0.05, 0.03, 0.03]),
  K('1', 'temple', 'index', 'in+contra*0.4', 'up+contra*0.4', [-0.085, 0.07, 0.04]),
  K('X', 'temple', 'index', 'in+contra*0.4', 'up+contra*0.4', [-0.13, 0.06, 0.05]),
], 'Start at your temple and float up and away, bending your finger as you go.', { motion: { beat: 0.26 }, face: { eyes: 0.5, tilt: -4 }, hook: 'A thought drifting off.' })
sign('wake', 'wake up', [
  K('babyO', 'eye', 'index', 'contra', 'up+contra*0.3', [-0.05, -0.005, 0.0]),
  K('L', 'eye', 'thumb', 'contra', 'up', [-0.055, -0.015, 0.0]),
], 'Pinched fingers beside your eyes, then open them wide.', { other: 'mirror', motion: { beat: 0.3 }, face: { brow: 0.7, open: 0.2 }, hook: 'Eyelids popping open. Make it bigger, with a shocked face, and it means SURPRISE.' })

// ---------------------------------------------------------------- how it is
topic = 'more'
sign('better', 'better', [
  K('flat', 'chin', 'tips', 'in', 'contra+up*0.5', [0.03, 0.01, 0.01]),
  K('thumb', 'temple', 'palm', 'in', 'contra+up*0.2', [-0.11, -0.05, 0.05]),
], 'Fingertips at your chin, then pull out to a thumbs-up beside your head.', { motion: { beat: 0.42 }, face: { mouth: 0.6 }, hook: 'GOOD, going up.' })
sign('easy', 'easy, simple', [
  K('bent', 'other:tips', 'tips', 'up+in*0.6', 'contra+up*0.3', [0.0, -0.05, 0.025]),
  K('bent', 'other:tips', 'tips', 'up+in*0.6', 'contra+up*0.3', [0.0, 0.03, 0.025]),
], 'Brush your fingertips up the backs of your other fingers, twice. Only one hand moves.', { other: [K('bent', 'center', 'palm', 'up+in*0.6', 'contra+up*0.2', [0.0, 0, -0.02])], motion: { repeat: 1, beat: 0.2 }, face: { mouth: 0.4 }, hook: 'Barely any effort. Brush once only and it means ALMOST.' })
sign('first', 'first', tap(K('1', 'other:thumb', 'index', 'in+contra*0.2', 'contra+up*0.1', [0.0, 0.0, 0.01]), [-0.06, 0.02, 0.02]),
  'Strike the tip of your other thumb with your index finger.', { other: [K('thumb', 'center', 'palm', 'in+contra*0.3', 'contra+out*0.3', [0.02, 0, 0])], motion: { beat: 0.28 }, hook: 'The thumb is number one.' })
sign('many', 'many, a lot', [
  K('S', 'front', 'palm', 'up', 'out', [0.03, -0.03, 0]),
  K('5', 'front', 'palm', 'up', 'out', [0.03, 0.03, 0.02]),
], 'Two fists, palms up, spring open twice.', { other: 'mirror', motion: { repeat: 1, beat: 0.2 }, face: { brow: 0.4 }, hook: 'More than your hands can hold.' })
sign('old', 'old', [
  K('S', 'chin', 'side', 'contra+in*0.5', 'up+contra*0.5+out*0.3', [0, -0.03, 0.012]),
  K('S', 'chin', 'side', 'contra+in*0.5', 'up+contra*0.5+out*0.3', [0, -0.12, 0.045]),
], 'Grab a beard at your chin and pull it down.', { motion: { beat: 0.5 }, hook: 'A long grey beard.' })
sign('cute', 'cute', [
  K('U', 'chin', 'middle', 'in', 'up+contra*0.2', [0, 0.0, 0.008]),
  K('N', 'chin', 'back', 'in', 'up+contra*0.2', [-0.01, -0.07, 0.05]),
], 'Brush two fingertips down off your chin, twice.', { motion: { repeat: 1, beat: 0.22 }, face: { mouth: 0.8 }, hook: 'FUNNY moved down to the chin.' })
sign('dirty', 'dirty', [K('5', 'chin', 'back', 'down', 'contra+out*0.2', [-0.01, -0.03, -0.01])],
  'Open hand under your chin, palm down. Wiggle your fingers.', { motion: { wiggle: true, repeat: 1, beat: 0.4 }, face: { mouth: -0.5 }, hook: 'Crumbs dripping off your chin.' })
sign('quiet', 'quiet, calm', [
  K('B', 'mouth', 'side', 'contra', 'up+contra*0.35', [0.0, -0.025, 0.045]),
  K('flat', 'front', 'palm', 'down+out*0.4', 'out+contra*0.3', [0.02, -0.03, 0]),
], 'Cross your hands at your lips, then lower them and let them drift apart.', { other: [
  K('B', 'mouth', 'side', 'contra', 'up+contra*0.35', [0.0, -0.025, 0.018]),
  K('flat', 'front', 'palm', 'down+out*0.4', 'out+contra*0.3', [0.02, -0.03, 0]),
], motion: { beat: 0.6 }, face: { eyes: 0.3 }, hook: 'Shh, then everything settles.' })
sign('brown', 'brown', [
  K('B', 'cheek', 'side', 'out+contra*0.3', 'up', [-0.025, 0.03, 0]),
  K('B', 'cheek', 'side', 'out+contra*0.3', 'up', [-0.025, -0.035, 0]),
], 'Slide the side of a B-hand down your cheek, twice.', { motion: { repeat: 1, beat: 0.24 }, hook: 'B for brown, on your skin.' })
sign('busy', 'busy, business', [
  K('B', 'other:wrist', 'wrist', 'out', 'up+contra*0.45', [0.015, 0.05, 0]),
  K('B', 'other:wrist', 'wrist', 'out', 'up+ipsi*0.1', [-0.015, 0.05, 0]),
], 'Brush the wrist of a B-hand back and forth on your other wrist.', { other: [K('S', 'center', 'palm', 'down', 'contra+out*0.3', [0.02, -0.06, 0])], motion: { repeat: 1, beat: 0.2 }, hook: 'Papers flying across a desk. Many people simply spell B-U-S-Y.' })
sign('important', 'important', [
  K('F', 'center', 'index', 'contra+up*0.5', 'out+up*0.2', [-0.02, -0.09, 0]),
  K('F', 'center', 'index', 'contra', 'out+up*0.5', [-0.12, 0.0, 0]),
  K('F', 'center', 'index', 'contra+down*0.5', 'out+up*0.6', [-0.014, 0.1, 0]),
], 'Two F-hands circle out and up until they meet.', { other: 'mirror', motion: { beat: 0.36 }, face: { brow: 0.4 }, hook: 'Lifting the best to the top.' })
sign('proud', 'proud', [
  K('thumb', 'belly', 'thumb', 'down', 'contra', [0, 0.05, 0.012]),
  K('thumb', 'chest', 'thumb', 'down', 'contra', [0, 0.05, 0.012]),
], 'Slide your thumb up the middle of your chest.', { motion: { beat: 0.55 }, face: { mouth: 0.8, tilt: -5 }, hook: 'Your chest swelling.' })
sign('feel', 'feel', [
  K('feel', 'chest', 'middle', 'in', 'contra+up*0.3', [0, -0.05, 0.01]),
  K('feel', 'chest', 'middle', 'in', 'contra+up*0.3', [0, 0.05, 0.015]),
], 'Brush your middle fingertip up your chest.', { motion: { beat: 0.38 }, hook: 'Something stirring inside.' })
sign('cry', 'cry', [
  K('1', 'eye', 'index', 'in', 'up+contra*0.4', [-0.005, -0.03, 0.004]),
  K('1', 'cheek', 'index', 'in', 'up+contra*0.4', [0.015, -0.02, 0.02]),
], 'Draw your index fingers down your cheeks, twice.', { other: 'mirror', motion: { repeat: 1, beat: 0.26 }, face: { mouth: -1, brow: -0.2, eyes: 0.4 }, hook: 'Tears running down.' })
sign('laugh', 'laugh', [
  K('L', 'mouth', 'index', 'in', 'contra+up*0.7', [-0.03, 0.0, 0.01]),
  K('G', 'cheek', 'index', 'in', 'contra+up*0.7', [0.0, 0.0, 0.015]),
], 'Index fingers at the corners of your mouth, flick them up your cheeks, twice.', { other: 'mirror', motion: { repeat: 2, beat: 0.16 }, face: { mouth: 1, open: 0.6 }, hook: 'Pulling a grin wider and wider.' })
sign('hate', 'hate', [
  K('8', 'front', 'palm', 'contra+out*0.4', 'out+up*0.7', [0.04, 0.06, -0.03]),
  K('5', 'front', 'palm', 'contra+out*0.4', 'out+up*0.5', [0.04, 0.06, 0.05]),
], 'Flick your middle fingers off your thumbs, away from you.', { other: 'mirror', motion: { beat: 0.22 }, face: { mouth: -0.8, brow: -1 }, hook: 'Flicking it out of your sight.' })
sign('favorite', 'favorite, prefer', tap(K('feel', 'chin', 'middle', 'in', 'up+contra*0.3', [0, 0, 0.006]), [0, 0, 0.045]),
  'Tap your chin with your middle fingertip, twice.', { motion: twice, face: { mouth: 0.6 }, hook: 'The taste you come back to.' })
sign('lucky', 'lucky', [
  K('feel', 'chin', 'middle', 'in', 'up+contra*0.3', [0, 0, 0.006]),
  K('feel', 'chin', 'palm', 'out+contra*0.3', 'up+contra*0.2', [-0.06, -0.01, 0.13]),
], 'Middle fingertip on your chin, then turn the hand out.', { motion: { beat: 0.34 }, face: { mouth: 0.8 }, hook: 'Good fortune flowing out.' })

// ---------------------------------------------------------------- glue words
topic = 'glue'
sign('because', 'because', [
  K('1', 'forehead', 'index', 'in', 'contra+up*0.5', [-0.01, 0, 0.008]),
  K('thumb', 'temple', 'palm', 'in', 'contra+up*0.4', [-0.12, 0.0, 0.05]),
], 'Index finger at your forehead, then pull out to the side into a thumb-up fist.', { motion: { beat: 0.4 }, hook: 'Drawing the reason out of your head.' })
sign('if', 'if, suppose', tap(K('I', 'cheek', 'pinky', 'in+contra*0.3', 'up+contra*0.4', [-0.005, 0.03, 0.006]), [-0.03, 0, 0.035]),
  'Tap your cheek with your pinky, twice.', { motion: twice, face: { brow: 0.9 }, hook: 'Raise your eyebrows: an IF needs them.' })
sign('idea', 'idea', [
  K('I', 'temple', 'pinky', 'in+contra*0.4', 'up+contra*0.5', [0.01, 0.0, 0.01]),
  K('I', 'temple', 'pinky', 'in+contra*0.4', 'up+contra*0.2', [-0.05, 0.09, 0.07]),
], 'Pinky at your temple, then lift it up and out.', { motion: { beat: 0.34 }, face: { brow: 0.8, mouth: 0.5 }, hook: 'A light bulb going on.' })
sign('maybe', 'maybe', [
  K('flat', 'front', 'palm', 'up', 'out', [0.03, 0.03, 0]),
  K('flat', 'front', 'palm', 'up', 'out', [0.03, -0.05, 0]),
], 'Palms up. Your hands rise and fall in turns.', { other: 'mirror', motion: { repeat: 1, beat: 0.3, alternate: true }, face: { brow: 0.4, mouth: -0.2 }, hook: 'Weighing it up.' })
sign('always', 'always', [K('1', 'front', 'palm', 'in+up*0.5', 'up*0.8+out*0.6', [0, 0.04, 0])],
  'Point up, palm towards you, and draw circles.', { motion: { circle: { plane: 'floor', r: 0.05, turns: 2 } }, hook: 'Round and round without end.' })
sign('sometimes', 'sometimes', [
  K('1', 'other:palm', 'index', 'in+down*0.3', 'contra+down*0.3', [0, 0, -0.012]),
  K('1', 'other:palm', 'index', 'in+contra*0.3', 'up+contra*0.5', [-0.03, 0.09, -0.05]),
], 'Touch your palm with your index finger and lift it away, twice, slowly.', { other: [K('flat', 'center', 'palm', 'in+up*0.4', 'contra+out*0.3', [0.03, -0.04, 0.02])], motion: { repeat: 1, beat: 0.36 }, hook: 'Once... and then once more.' })
sign('never', 'never', [
  K('flat', 'front', 'palm', 'contra', 'up+out*0.4', [-0.02, 0.2, 0]),
  K('flat', 'front', 'palm', 'contra+down*0.3', 'out+up*0.5', [0.06, 0.12, 0.02]),
  K('flat', 'front', 'palm', 'contra', 'out', [-0.03, -0.04, 0.02]),
], 'Slice down through the air in a curve, like a question mark.', { motion: { beat: 0.28 }, face: { mouth: -0.4, brow: -0.4, head: 'shake' }, hook: 'Cut that off.' })
sign('another', 'another, other', [
  K('thumb', 'front', 'palm', 'down+in*0.2', 'contra+out*0.4', [0.04, 0.02, 0]),
  K('thumb', 'front', 'palm', 'contra+up*0.3', 'out+contra*0.2', [-0.05, 0.03, 0]),
], 'Thumb pointing in, then turn it up and out to the side.', { motion: { arc: [0, 0.03, 0], beat: 0.36 }, hook: 'Not this one. That one.' })
sign('true', 'true, really', [
  K('1', 'mouth', 'index', 'contra', 'up+out*0.1', [0, 0.02, 0.012]),
  K('1', 'mouth', 'index', 'contra', 'up*0.7+out', [0, 0.0, 0.17]),
], 'Index finger upright at your lips, then move it straight forward.', { motion: { beat: 0.32 }, face: { head: 'nod' }, hook: 'Straight from your lips.' })
sign('promise', 'promise', [
  K('1', 'mouth', 'index', 'contra', 'up+contra*0.2', [0, 0.01, 0.012]),
  K('flat', 'other:side', 'palm', 'down', 'contra+out*0.5', [0, 0.014, 0]),
], 'Finger at your lips, then lay a flat hand on your other fist.', { other: [K('S', 'center', 'palm', 'contra+in*0.5', 'out+contra*0.4', [0.02, -0.06, 0])], motion: { beat: 0.48 }, hook: 'Your word, sealed.' })
sign('secret', 'secret, private', tap(K('A', 'mouth', 'thumb', 'contra', 'up+in*0.1', [0, 0, 0.005]), [0, 0, 0.045]),
  'Tap your lips with your thumb, twice.', { motion: twice, face: { eyes: 0.2 }, hook: 'Lips locked.' })
sign('patient', 'patient, patience', [
  K('A', 'mouth', 'thumb', 'contra', 'up+in*0.1', [0, -0.012, 0.005]),
  K('A', 'chin', 'thumb', 'contra', 'up+in*0.1', [0, -0.03, 0.012]),
], 'Draw your thumb down over your lips and chin.', { motion: { beat: 0.55 }, face: { eyes: 0.4 }, hook: 'Keeping your mouth shut and waiting.' })

// ---------------------------------------------------------------- idioms
topic = 'idioms'
sign('train_gone', 'you missed it', [
  K('U', 'other:middle', 'middle', 'down', 'out+contra*0.8', [0.025, 0.022, 0.025]),
  K('U', 'other:middle', 'middle', 'down', 'out+contra*0.8', [0.06, 0.022, -0.02]),
  K('U', 'other:middle', 'middle', 'down', 'out+contra*0.8', [0.025, 0.026, 0.05]),
  K('babyO', 'center', 'index', 'down+contra*0.4', 'out+contra*0.8', [0.17, 0.06, 0.12]),
], 'Sign TRAIN, then let that hand shoot off and shrink into the distance.', { other: [K('U', 'center', 'middle', 'down', 'out+contra*0.8', [0, -0.03, 0])], motion: { beat: 0.24 }, face: { mouth: -0.2, brow: 0.2 }, hook: 'The train left without you.' })
sign('kiss_fist', 'love it, adore it', [
  K('S', 'mouth', 'back', 'out', 'contra+up*0.6', [0.0, -0.01, 0.006]),
  K('S', 'mouth', 'back', 'out', 'contra+up*0.6', [-0.05, -0.03, 0.12]),
], 'Kiss the back of your fist, then pull it away with feeling.', { motion: { beat: 0.38 }, face: { mouth: 0.5, eyes: 0.6 }, hook: 'For tacos, a song, a TV show. For people, use LOVE.' })
sign('pah', 'finally, at last', [
  K('1', 'beside', 'palm', 'in', 'up', [0.05, 0.12, 0]),
  K('1', 'beside', 'palm', 'out', 'up+ipsi*0.1', [0.03, 0.14, 0.02]),
], 'Two index fingers up beside your head, palms in. Twist them out and open your mouth: “pah!”', { other: 'mirror', motion: { beat: 0.24 }, face: { open: 0.8, brow: 0.7, mouth: 0.4 }, hook: 'Ta-da!' })
sign('oh_i_see', 'oh, I see', [
  K('Y', 'front', 'palm', 'down', 'out+contra*0.3+up*0.3', [0.02, 0.05, 0]),
  K('Y', 'front', 'palm', 'down', 'out+contra*0.3', [0.02, 0.0, 0]),
], 'Bob a Y-hand up and down, palm down, and nod.', { motion: { repeat: 2, beat: 0.2 }, face: { head: 'nod', open: 0.2, brow: 0.3 }, hook: 'Shows that you are listening and following along.' })

export const SIGN_LIST = list
export const SIGNS: Record<string, Sign> = Object.fromEntries(list.map((s) => [s.id, s]))
/** The English label, as a title and as it reads inside a sentence. */
export const word = (s: Sign) => s.en[0][0].toUpperCase() + s.en[0].slice(1)
export const said = (s: Sign) => s.en[0]
