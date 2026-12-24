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
  /** For young children: no reading, fewer choices, no grammar tests. */
  young?: boolean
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
export const WH: Face = { brow: -1, tilt: 8, mouth: -0.1 }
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
  S('aunt_married', 'my aunt marry', 'My aunt is married.', ['My uncle is Deaf.', 'My aunt is my friend.']),
  S('son_what', 'your son name what', "What is your son's name?", ["Is your daughter's name Mia?", 'Where is your son?'], wh(4)),
  S('dog_like', 'you like dog', 'Do you like dogs?', ['You want a dog.', 'I like cats.'], yn(3)),
  S('fish_eat', 'cat like eat fish', 'Cats like to eat fish.', ['The dog wants the cat.', 'I like birds and fish.']),
  S('hungry_you', 'you hungry', 'Are you hungry?', ['Are you thirsty?', 'You are hungry.'], yn(2)),
  S('coffee_please', 'coffee please', 'Coffee, please.', ['Tea, thank you.', 'I like coffee.']),
  S('cookie_more', 'you want more cookie', 'Do you want more cookies?', ['You ate the cookies.', 'I want candy.'], yn(4)),
  S('need_doctor', 'help me want doctor', 'Help, I want a doctor.', ['The doctor is my friend.', 'I like the hospital.']),
  S('hurt_there', 'me hurt', "I'm hurt.", ["I'm hungry.", 'It is not serious.']),
  S('call_police', 'emergency please phone police', "It's an emergency. Please call the police.", ['There is a fire at the hospital.', 'Please be careful with my phone.']),
  S('wait_please', 'wait please', 'Wait, please.', ['Come here, please.', 'Help, please.']),
  S('write_please', 'me deaf please write', "I'm Deaf. Please write it down.", ["I'm hearing. Please sign.", 'Please talk to my friend.']),
  S('interpreter_want', 'me want interpreter', 'I want an interpreter.', ['I want to talk later.', 'Show me, please.']),
  S('live_where', 'you live where', 'Where do you live?', ['When were you born?', 'Do you live here?'], wh(3)),
  S('from_where', 'you from where', 'Where are you from?', ['Where are you going?', 'Who are you?'], wh(3)),
  S('bed_go', 'tired me go bed', "I'm tired. I'm going to bed.", ['I just woke up.', 'The bed is too small.']),
  S('wash_finish', 'clothes wash finish', 'The clothes are washed.', ['Wash your hands first.', 'I want new clothes.'], [topic()]),
  S('store_need', 'store me go need milk', "I'm going to the store. I need milk.", ['The store has no milk.', 'I work at the store.'], [topic()]),
  S('dance_can', 'you can dance', 'Can you dance?', ['Do you like music?', 'You are dancing.'], yn(3)),
  S('rain_now', 'now rain', "It's raining now.", ['It will snow tomorrow.', 'It rained yesterday.']),
  S('snow_if', 'tomorrow snow me go school not', "If it snows tomorrow, I won't go to school.", ['It snowed at school yesterday.', 'I like snow, so I go outside.'], [
    { from: 0, to: 1, face: TOPIC, label: 'Brows up: if' }, { from: 2, to: 5, face: NO, label: 'Head shake: not' }]),
  S('dog_big', 'your dog big', 'Your dog is big.', ['My dog is small.', 'Is your cat new?']),
  S('sign_practice', 'sign hard me practice', 'Signing is hard. I practise.', ['Signing is easy for me.', 'I teach signing.'], [topic()]),
  // Two- and three-sign sentences for the children's path.
  S('kid_banana', 'me want banana', 'I want a banana.', ['I want an apple.', 'Do you want a banana?']),
  S('kid_milk', 'more milk please', 'More milk, please.', ['No more water.', 'Milk, thank you.']),
  S('kid_ice', 'me like ice_cream', 'I like ice cream.', ['I want candy.', 'Do you like ice cream?']),
  S('kid_brother', 'my brother', 'My brother.', ['My sister.', 'Your brother.']),
  S('kid_grandma', 'me love grandmother', 'I love Grandma.', ['I love Grandpa.', 'Grandma loves me.']),
  S('kid_tired', 'me tired', "I'm tired.", ["I'm scared.", "I'm hurt."]),
  S('kid_cat', 'black cat', 'A black cat.', ['A white cat.', 'A black dog.']),
  S('kid_play', 'you want play', 'Do you want to play?', ['Do you want to dance?', 'I want to play.'], yn(3)),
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
      { id: 'people-5', title: 'Aunts, uncles, cousins', signs: ['aunt', 'uncle', 'cousin'] },
      { id: 'people-6', title: 'Married with children', signs: ['marry', 'husband', 'wife', 'son', 'daughter'], sentences: ['aunt_married'] },
    ],
  },
  {
    id: 'daily', title: 'Everyday needs', level: 'beginner', paper: 'leaf', about: 'Food, help and getting comfortable.',
    lessons: [
      { id: 'daily-1', title: 'Eat and drink', signs: ['eat', 'drink', 'water', 'milk'] },
      { id: 'daily-2', title: 'Want, like, more', signs: ['want', 'like', 'dont_like', 'more'], sentences: ['want_water', 'want_more_milk'] },
      { id: 'daily-3', title: 'Help and finish', signs: ['help', 'finish', 'bathroom'], sentences: ['help_please'] },
      { id: 'daily-4', title: 'Home comforts', signs: ['home', 'sleep', 'hot', 'cold'] },
      { id: 'daily-5', title: 'Hungry and thirsty', signs: ['hungry', 'thirsty', 'bread', 'cheese', 'egg'], sentences: ['hungry_you'] },
      { id: 'daily-6', title: 'Something sweet', signs: ['coffee', 'cookie', 'banana', 'ice_cream'], sentences: ['coffee_please', 'cookie_more'] },
    ],
  },
  {
    id: 'animals', title: 'Animals', level: 'beginner', paper: 'marigold', about: 'Whiskers, trunks and floppy ears.',
    lessons: [
      { id: 'animals-1', title: 'Pets', signs: ['dog', 'cat', 'bird', 'fish'], sentences: ['dog_like', 'fish_eat'], note: {
        title: 'Signs that look like the thing', body: 'Whiskers for CAT, a beak for BIRD, a trunk for ELEPHANT. Many animal signs draw one feature you cannot miss.', show: ['cat', 'elephant'] } },
      { id: 'animals-2', title: 'On the farm', signs: ['horse', 'cow', 'pig', 'duck'] },
      { id: 'animals-3', title: 'Big and small', signs: ['bear', 'elephant', 'mouse', 'rabbit'] },
      { id: 'animals-4', title: 'Shells and wings', signs: ['turtle', 'butterfly', 'monkey'] },
    ],
  },
  {
    id: 'health', title: 'When it matters', level: 'beginner', paper: 'coral', about: 'Pain, doctors and emergencies. Worth knowing before you need it.',
    lessons: [
      { id: 'health-1', title: 'At the doctor', signs: ['hurt', 'doctor', 'medicine', 'hospital'], sentences: ['hurt_there', 'need_doctor'], note: {
        title: 'Sign HURT where it hurts', body: 'Move HURT next to the sore spot. At your head it means headache, at your belly it means stomach ache.', show: ['hurt'] } },
      { id: 'health-2', title: 'Emergency', signs: ['emergency', 'phone', 'police', 'fire', 'careful'], sentences: ['call_police'], note: {
        title: 'In a real emergency', body: 'Do not count on a few signs. In the US many areas accept texts to 911, and relay services can connect a signed call. Find out what works where you live.', show: ['emergency'] } },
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
    id: 'talk', title: 'Keep the chat going', level: 'intermediate', paper: 'leaf', about: 'What to sign when you get stuck, and what to ask next.',
    lessons: [
      { id: 'talk-1', title: 'When you get stuck', signs: ['excuse_me', 'wait', 'write', 'interpreter'], sentences: ['wait_please', 'write_please', 'interpreter_want'], note: {
        title: 'Getting stuck is normal', body: 'Do not nod along. Ask for a repeat, ask them to go slower, spell the word, point, or write it down. Deaf people do this with hearing people all the time.', show: ['excuse_me', 'wait'] } },
      { id: 'talk-2', title: 'Talk, answer, show', signs: ['talk', 'answer', 'show'] },
      { id: 'talk-3', title: 'Where are you from?', signs: ['from', 'live', 'welcome', 'i_love_you'], sentences: ['from_where', 'live_where', 'son_what'] },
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
    id: 'house', title: 'Around the house', level: 'intermediate', paper: 'pink', about: 'Rooms, chores and getting dressed.',
    lessons: [
      { id: 'house-1', title: 'House and home', signs: ['house', 'door', 'table', 'bed'], sentences: ['bed_go'] },
      { id: 'house-2', title: 'Clothes and washing', signs: ['sit', 'clothes', 'shoes', 'wash'], sentences: ['wash_finish'] },
    ],
  },
  {
    id: 'town', title: 'Out and about', level: 'intermediate', paper: 'marigold', about: 'Shopping, walking and a night out.',
    lessons: [
      { id: 'town-1', title: 'At the store', signs: ['store', 'money', 'buy', 'walk'], sentences: ['store_need'] },
      { id: 'town-2', title: 'Fun with friends', signs: ['with', 'game', 'music', 'dance'], sentences: ['dance_can'] },
    ],
  },
  {
    id: 'nature', title: 'Look outside', level: 'intermediate', paper: 'sky', about: 'Weather you can see on somebody’s hands.',
    lessons: [
      { id: 'nature-1', title: 'Rain, snow, wind', signs: ['rain', 'snow', 'wind'], sentences: ['rain_now', 'snow_if'], note: {
        title: 'Turn up the weather', body: 'Do not add a sign for "heavy". Make RAIN bigger, faster and with puffed cheeks, and it pours.', show: ['rain', 'wind'] } },
      { id: 'nature-2', title: 'Trees and stars', signs: ['tree', 'flower', 'star'] },
    ],
  },
  {
    id: 'describe', title: 'What is it like?', level: 'intermediate', paper: 'turquoise', about: 'Big, funny, hard, wrong: say what you think.',
    lessons: [
      { id: 'describe-1', title: 'Big, small, beautiful', signs: ['big', 'small', 'new', 'beautiful'], sentences: ['dog_big'] },
      { id: 'describe-2', title: 'Right, wrong, funny', signs: ['right', 'wrong', 'funny', 'hard'] },
      { id: 'describe-3', title: 'Keep at it', signs: ['try', 'practice', 'ready'], sentences: ['sign_practice'] },
    ],
  },
  {
    id: 'pairs', title: 'One small change', level: 'advanced', paper: 'leaf', about: 'Signs that differ by a single part.',
    lessons: [
      { id: 'pairs-1', title: 'Summer, ugly, dry', signs: ['summer', 'ugly', 'dry'], note: {
        title: 'Same hand, new place', body: 'SUMMER, UGLY and DRY are one movement at three heights. Aim is everything.', show: ['summer', 'ugly', 'dry'] } },
      { id: 'pairs-2', title: 'Apple, onion, candy', signs: ['apple', 'onion', 'candy'] },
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
  ['aunt', 'uncle', 'place'], ['husband', 'wife', 'place'], ['son', 'daughter', 'place'], ['apple', 'candy', 'shape'], ['letter_u', 'letter_v', 'shape'], ['letter_a', 'letter_s', 'shape'], ['num_1', 'num_4', 'shape'], ['num_7', 'num_8', 'shape'],
]

export const LEVELS: { id: Level; name: string; blurb: string }[] = [
  { id: 'beginner', name: 'Beginner', blurb: 'Meet people, spell names, ask for what you need.' },
  { id: 'intermediate', name: 'Intermediate', blurb: 'Real sentences, with your face doing the grammar.' },
  { id: 'advanced', name: 'Advanced', blurb: 'Use the space around you and tell stories.' },
]
export const unitOf = (signId: string) => COURSE.find((u) => u.lessons.some((l) => l.signs.includes(signId)))
