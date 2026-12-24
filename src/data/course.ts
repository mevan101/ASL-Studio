import type { Param } from '../core/grade'
import type { Face, Level } from '../core/sign'

export interface Note {
  title: string
  body: string
  /** Signs that show the point. */
  show?: string[]
  faces?: Sentence['faces']
}
/** A question about Deaf life, not about a sign. */
export interface Know {
  q: string
  right: string
  not: [string, string]
  why: string
}
/** Something signed, and what it means. */
export interface Line {
  signs: string[]
  en: string
  faces?: { from: number; to: number; face: Face; label: string }[]
}
export interface Sentence extends Line {
  id: string
  /** Plausible wrong translations. */
  not: [string, string]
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
  /** ASL idioms to understand, and English ones to put into ASL (see idioms.ts). */
  idioms?: string[]
  english?: string[]
  /** How to behave among signers. */
  know?: Know[]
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
  S('cafe_order', 'me want coffee with milk please', "I'd like a coffee with milk, please.", ["I don't want any milk.", 'Do you have coffee and tea?']),
  S('cafe_which', 'cookie bread you want which', 'A cookie or bread: which do you want?', ['I want a cookie and bread.', 'Where are the cookies?'], wh(5)),
  S('cafe_hot', 'careful coffee hot', 'Careful, the coffee is hot.', ['The coffee is cold again.', 'I like hot coffee.']),
  S('lost_store', 'excuse_me store where', 'Excuse me, where is the store?', ['Sorry, the store is closed.', 'Which store do you like?'], [{ from: 1, to: 2, face: WH, label: 'Brows down: open question' }]),
  S('lost_walk', 'store me can walk', 'I can walk to the store.', ["I can't find the store.", 'You can drive to the store.'], [topic()]),
  S('lost_phone', 'me need phone my friend', 'I need to call my friend.', ['My friend needs a phone.', 'I called my friend yesterday.']),
  S('visit_welcome', 'welcome come sit', 'Welcome! Come in and sit down.', ['Goodbye, come again.', 'Stop, wait at the door.']),
  S('visit_drink', 'you want drink what', 'What would you like to drink?', ['Do you want to eat?', 'Who wants a drink?'], wh(4)),
  S('visit_again', 'again come please', 'Please come again.', ['Please go home.', 'Say that again, please.']),
  S('sick_home', 'today me sick stay home', "I'm sick today. I'm staying home.", ['I was sick at school yesterday.', "I'm going home to eat."]),
  S('sick_need', 'you need what', 'What do you need?', ['Who needs help?', 'Do you want this?'], wh(3)),
  S('sick_better', 'tomorrow me feel better', "I'll feel better tomorrow.", ['I felt better yesterday.', 'Tomorrow is better for me.']),
  S('news_work', 'work finish me happy', "Work is finished. I'm happy.", ['I am happy at work.', 'I have more work.'], [topic()]),
  S('news_baby', 'my sister have baby', 'My sister has a baby.', ['My sister was a baby.', 'My brother has a baby.']),
  S('news_new', 'my brother have new house', 'My brother has a new house.', ['My brother works at home.', "My brother's house is old."]),
  S('plan_busy', 'tomorrow you busy', 'Are you busy tomorrow?', ['You were busy yesterday.', "I'm busy tomorrow."], yn(3)),
  S('plan_which', 'movie game you want which', 'A movie or a game: which do you want?', ['Do you like the movie?', 'I want to play a game.'], wh(5)),
  S('plan_maybe', 'maybe me come later', "Maybe I'll come later.", ["I'm coming now.", 'Maybe you can come later.']),
  S('day_wake', 'morning me wake tired', 'I wake up tired in the morning.', ['I go to bed early.', 'I sleep well at night.']),
  S('day_breakfast', 'morning me eat egg bread', 'I eat eggs and bread in the morning.', ['I buy eggs and bread today.', 'I eat cheese at night.']),
  S('day_ready', 'you ready go', 'Are you ready to go?', ['You went first.', 'When are you coming?'], yn(3)),
  S('class_forget', 'me forget my book', 'I forgot my book.', ['I remember that book.', 'I read your book.']),
  S('class_again', 'me understand not again please', "I don't understand. Again, please.", ['I understand. Thank you.', "Please don't sign it again."], [{ from: 0, to: 2, face: NO, label: 'Head shake: not' }]),
  S('class_right', 'me think you right', "I think you're right.", ["I know I'm right.", "I think you're wrong."]),
  S('dinner_ready', 'eat ready come', 'The food is ready. Come!', ['I am ready to go.', 'Come and wash the table.'], [topic()]),
  S('dinner_cheese', 'you like cheese', 'Do you like cheese?', ['You want more cheese.', 'Do you like eggs?'], yn(3)),
  S('dinner_finish', 'me eat finish thank_you', "I've finished eating, thank you.", ["I'm still hungry, thank you.", 'Finish your food, please.']),
  S('night_read', 'night me like read', 'I like to read at night.', ['I read this morning.', "I don't like the night."]),
  S('night_quiet', 'quiet baby sleep', 'Quiet, the baby is asleep.', ['The baby is awake and crying.', 'Quiet, I want to sleep.']),
  S('night_work', 'tomorrow me work not', "I'm not working tomorrow.", ["I'm working tomorrow.", "I didn't work yesterday."], [{ from: 1, to: 3, face: NO, label: 'Head shake: not' }]),
  S('sky_cold', 'today wind cold', "It's cold and windy today.", ['It was hot yesterday.', 'It is raining tomorrow.']),
  S('sky_rain', 'rain finish now sun', 'The rain is over. Now the sun is out.', ['It rains in the sun.', 'The sun is gone. Now it rains.'], [topic()]),
  S('sky_stars', 'look star many', 'Look at all the stars!', ['Look, one big star.', 'The moon is beautiful.']),
  S('fam_have', 'you have brother sister', 'Do you have brothers or sisters?', ['Is your brother married?', 'My sister has a son.'], yn(4)),
  S('fam_son', 'my son live with me', 'My son lives with me.', ['My son lives at school.', 'I live with my father.']),
  S('fam_cousin', 'my cousin funny', 'My cousin is funny.', ['My cousin is angry.', 'My uncle is funny.']),
  S('cheer_try', 'hard try again', "It's hard. Try again.", ['It was easy. Stop now.', 'I tried it once.']),
  S('cheer_better', 'you feel better', 'Do you feel better?', ['You are better at this.', 'How do you feel?'], yn(3)),
  S('cheer_lucky', 'me lucky have you', "I'm lucky to have you.", ['You have a lot of luck.', "I'm happy to go."]),
  S('find_hat', 'me find your hat', 'I found your hat.', ['I bought a hat.', 'You hid my hat.']),
  S('find_wrong', 'sorry wrong door', 'Sorry, wrong door.', ['Please close the door.', 'Sorry, the door is old.']),
  S('find_name', 'sorry me forget your name', 'Sorry, I forgot your name.', ['Sorry, my name is long.', 'I remember your name.']),
  S('trip_scared', 'airplane me scared', "I'm scared of planes.", ['I like planes.', 'The plane is late.'], [topic()]),
  S('trip_boat', 'future me want buy boat', 'One day I want to buy a boat.', ['I bought a boat last week.', 'The boat is too small for me.']),
  S('trip_week', 'week finish me go home', 'After this week I go home.', ['I was home all week.', 'I go home every day.'], [topic()]),
  S('party_first', 'first eat later dance', 'First we eat, later we dance.', ['First we dance, then we eat.', 'We danced all night.']),
  S('party_music', 'music beautiful me want dance', "The music is beautiful. I want to dance.", ["I can't dance to this music.", 'I like quiet music.'], [topic()]),
  S('party_game', 'you know game', 'Do you know this game?', ['You play well.', 'Which game is new?'], yn(3)),
  S('keep_secret', 'you know secret', 'Do you know the secret?', ['It is my secret.', 'Who told you?'], yn(3)),
  S('keep_never', 'me never forget you', 'I will never forget you.', ['You never remember me.', 'I always forget it.']),
  S('keep_remember', 'please remember me', 'Please remember me.', ['Please forget it.', 'I remember you.']),
  // Two- and three-sign sentences for the children's path.
  S('tale_dog', 'dog want cookie', 'The dog wants a cookie.', ['The dog is big.', 'The cat wants milk.']),
  S('tale_cat', 'cat drink milk', 'The cat drinks milk.', ['The cat eats fish.', 'The dog drinks water.']),
  S('tale_monkey', 'monkey eat banana', 'The monkey eats a banana.', ['The monkey wants an apple.', 'The bear eats a fish.']),
  S('tale_bear', 'bear sleep', 'The bear is asleep.', ['The bear is hungry.', 'The mouse is asleep.']),
  S('tale_mouse', 'mouse small', 'The mouse is small.', ['The mouse is brown.', 'The elephant is big.']),
  S('tale_elephant', 'elephant big', 'The elephant is big.', ['The elephant is sad.', 'The horse is big.']),
  S('tale_mother', 'my mother love me', 'My mom loves me.', ['I love my dad.', 'My mom is happy.']),
  S('tale_father', 'my father funny', 'My dad is funny.', ['My dad is tired.', 'My brother is funny.']),
  S('tale_flower', 'flower yellow', 'A yellow flower.', ['A red flower.', 'A yellow bird.']),
  S('tale_frog', 'look frog green', 'Look, a green frog!', ['Look, a brown bear!', 'The frog is small.']),
  S('tale_hat', 'my hat where', 'Where is my hat?', ['Is this your hat?', 'Where are my shoes?'], wh(3)),
  S('tale_find', 'me find toy', 'I found a toy.', ['I want a toy.', 'You hide the toy.']),
  S('kid_big', 'my dog big', 'My dog is big.', ['My dog is small.', 'My cat is big.']),
  S('kid_where', 'my cookie where', 'Where is my cookie?', ['Is this your cookie?', 'I ate a cookie.'], wh(3)),
  S('kid_read', 'me like book', 'I like books.', ['I like school.', 'You have a book.']),
  S('kid_give', 'cookie give_me please', 'Please give me a cookie.', ['I will give you a cookie.', 'No more cookies.']),
  S('kid_water', 'me thirsty want water', "I'm thirsty. I want some water.", ["I'm hungry. I want bread.", 'The water is cold.']),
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
  S('sun_today', 'today sun beautiful', 'The sun is beautiful today.', ['The moon was beautiful.', 'It is raining today.']),
  S('look_moon', 'look moon big', 'Look how big the moon is.', ['The moon is small.', 'I saw a big star.']),
  S('train_when', 'train come when', 'When does the train come?', ['Where is the train?', 'The train came.'], wh(3)),
  S('movie_like', 'movie you like', 'Do you like movies?', ['You like games.', 'Which movie is new?'], [topic(), { from: 1, to: 2, face: ASK, label: 'Brows up: yes/no question' }]),
  S('party_go', 'tomorrow party you want go', 'Do you want to go to the party tomorrow?', ['Did you go to the party yesterday?', 'The party is over.'], yn(5)),
  S('door_close', 'door close please', 'Please close the door.', ['Please open the door.', 'Is the door closed?']),
  S('gift_open', 'gift open please', 'Please open the present.', ['Please hide the present.', 'I want a present.']),
  S('shoes_where', 'my shoes where', 'Where are my shoes?', ['Are these your shoes?', 'I found my shoes.'], wh(3)),
  S('dream_last', 'yesterday night me dream', 'I had a dream last night.', ['I slept badly today.', 'I wake up at night.']),
  S('dog_old', 'my dog old', 'My dog is old.', ['My dog is dirty.', 'My cat is old.']),
  S('favorite_what', 'movie your favorite what', 'What is your favorite movie?', ['Do you like this movie?', 'The movie is important.'], wh(4)),
  S('busy_now', 'me busy now talk later', "I'm busy now. Let's talk later.", ["I'm ready. Let's talk.", 'You talked for a long time.']),
  S('feel_how', 'you feel how', 'How do you feel?', ['Do you feel sick?', 'What do you think?'], wh(3)),
  S('baby_cry', 'baby cry why', 'Why is the baby crying?', ['The baby is laughing.', 'Is the baby hungry?'], wh(3)),
  S('proud_you', 'me proud you', "I'm proud of you.", ['You are proud.', 'I love you.']),
  S('stay_because', 'me stay home because sick', "I'm staying home because I'm sick.", ["I'm going home because I'm tired.", 'If I am sick, I stay home.']),
  S('rain_if', 'if rain me stay home', "If it rains, I'll stay home.", ['It rained, so I went home.', 'I stay home because it rains.'], [{ from: 0, to: 1, face: TOPIC, label: 'Brows up: if' }]),
  S('idea_have', 'me have idea', 'I have an idea.', ['I have a secret.', "I don't know."]),
  S('coffee_never', 'me never drink coffee', 'I never drink coffee.', ['I always drink coffee.', 'I sometimes drink tea.']),
  S('happy_always', 'you always happy', 'You are always happy.', ['You are never happy.', 'Are you happy?']),
  S('promise_true', 'true me promise', 'Really, I promise.', ['It is a secret.', 'Maybe I will.']),
  S('chocolate_adore', 'chocolate me kiss_fist', 'I adore chocolate.', ["I don't like chocolate.", 'I want chocolate.'], [topic()]),
  S('work_pah', 'pah work finish', 'Finally, work is done!', ['I start work now.', 'Work is hard.']),
  S('kid_lion', 'me like lion', 'I like lions.', ['I like tigers.', 'I want a lion.']),
  S('kid_toy', 'my toy', 'My toy.', ['Your toy.', 'My hat.']),
  S('kid_party', 'me like party', 'I like parties.', ['I want a present.', "I don't like parties."]),
  S('kid_look', 'look baby', 'Look, a baby!', ['The baby is hiding.', 'Where is the baby?']),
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
      { id: 'abc-6', title: 'Double letters', signs: [], words: ['anna', 'bill', 'emma', 'scott'], note: {
        title: 'Slide for a double', body: 'Two of the same letter in a row? Keep the shape and slide your hand a little outward, or give it a small bounce.', show: ['letter_a', 'letter_n', 'letter_n', 'letter_a'] } },
      { id: 'abc-7', title: 'Longer names', signs: [], words: ['jackson', 'sophia', 'chicago', 'phoenix'], note: {
        title: 'Read the shape of the word', body: 'Fluent readers do not read letter by letter. They catch the first letters, the length and the outline, and fill in the rest, just as you do in print.', show: ['letter_l', 'letter_u', 'letter_c', 'letter_y'] } },
    ],
  },
  {
    id: 'numbers', title: 'Count on it', level: 'beginner', paper: 'sky', about: 'Zero to twenty on one hand.',
    lessons: [
      { id: 'numbers-1', title: 'One to five', signs: ['num_1', 'num_2', 'num_3', 'num_4', 'num_5'], note: {
        title: 'Which way is your palm?', body: 'Count one to five with your palm facing you. From six on, turn it to face out.', show: ['num_2', 'num_7'] } },
      { id: 'numbers-2', title: 'Six to ten', signs: ['num_6', 'num_7', 'num_8', 'num_9', 'num_10', 'num_0'] },
      { id: 'numbers-3', title: 'Eleven to fifteen', signs: ['num_11', 'num_12', 'num_13', 'num_14', 'num_15'], note: {
        title: 'Flick, then fold', body: '11 and 12 flick up from a fist. 13, 14 and 15 fold their fingers. Your palm faces you for all five.', show: ['num_11', 'num_13'] } },
      { id: 'numbers-4', title: 'Sixteen to twenty', signs: ['num_16', 'num_17', 'num_18', 'num_19', 'num_20'], note: {
        title: 'Ten plus something', body: '16 to 19 start with the thumb of 10 and twist into 6, 7, 8 or 9. The thumb touches a different finger each time.', show: ['num_16', 'num_19'] } },
    ],
  },
  {
    id: 'twins', title: 'Letter twins', level: 'beginner', paper: 'leaf', about: 'Letters that look alike, side by side, until they do not.',
    lessons: [
      { id: 'twins-1', title: 'A, S, T, E', signs: [], words: ['east', 'seat', 'taste'], note: {
        title: 'Follow the thumb', body: 'All four are fists. A: thumb beside. S: thumb in front. T: thumb peeks out between two fingers. E: fingertips rest on the thumb.', show: ['letter_a', 'letter_s', 'letter_t', 'letter_e'] } },
      { id: 'twins-2', title: 'M and N', signs: [], words: ['mint', 'moon', 'name'], note: {
        title: 'Count the fingers on top', body: 'Three fingers over the thumb is M. Two is N. Written with a pen, an m has three legs and an n has two.', show: ['letter_m', 'letter_n'] } },
      { id: 'twins-3', title: 'U, V, R, K', signs: [], words: ['river', 'truck', 'love'], note: {
        title: 'What do the two fingers do?', body: 'Together: U. Apart: V. Crossed: R. Apart with the thumb between them: K.', show: ['letter_u', 'letter_v', 'letter_r', 'letter_k'] } },
      { id: 'twins-4', title: 'D, F, B, W', signs: [], words: ['food', 'bowl', 'dwarf'], note: {
        title: 'Who meets the thumb?', body: 'In F the index finger meets the thumb. In D it is the only one that does not. In W the pinky meets it. In B nobody does.', show: ['letter_d', 'letter_f', 'letter_w', 'letter_b'] } },
      { id: 'twins-5', title: 'G, H, P, Q', signs: [], words: ['graph', 'high', 'quiz'], note: {
        title: 'Which way does it point?', body: 'G and H point to the side: one finger or two. Tip G down and it is Q. Tip K down and it is P.', show: ['letter_g', 'letter_h', 'letter_q', 'letter_p'] } },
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
    id: 'culture', title: 'Good company', level: 'beginner', paper: 'pink', about: 'How to get attention, where to look, and what not to do.',
    lessons: [
      { id: 'culture-1', title: 'Getting attention', signs: [], sentences: ['nice_meet'], note: {
        title: 'You cannot call a name', body: 'Wave where they can see it, or tap a shoulder gently with your fingertips. In a crowd, somebody closer can pass the wave on.', show: ['hello'] }, know: [
        { q: 'Your Deaf friend is looking the other way, right beside you. What do you do?', right: 'Tap their shoulder gently', not: ['Shout their name', 'Snap your fingers'], why: 'Two light taps with your fingertips, not a poke. Snapping fingers is rude.' },
        { q: 'They are across the room, facing you. How do you get their attention?', right: 'Wave until they see you', not: ['Clap loudly', 'Throw something soft'], why: 'A small wave in their line of sight is enough. Waving wildly in somebody’s face is rude.' },
        { q: 'The lights in the room go off and on, twice. What does it mean?', right: 'Everybody, look here please', not: ['Time to go home', 'The power is broken'], why: 'It gets a whole room to look. Leave it to the hosts while you are new: fast or repeated flashing can mean an emergency.' },
      ] },
      { id: 'culture-2', title: 'Keep your eyes up', signs: [], sentences: ['mother_deaf'], note: {
        title: 'Looking is listening', body: 'Watch the face, not the hands. You will still see the hands. Looking away while somebody signs is like covering your ears.', show: ['you', 'me'] }, know: [
        { q: 'Where do you look when somebody signs to you?', right: 'At their face', not: ['At their hands', 'At the floor, to think'], why: 'The face carries the grammar. You see the hands well enough around it.' },
        { q: 'Two people are signing across a hallway. You need to get past.', right: 'Walk through without stopping', not: ['Wait until they finish', 'Duck and ask each of them first'], why: 'A quick EXCUSE ME while you walk is polite. Stopping between them blocks the view for longer.' },
        { q: 'You did not understand a word of it. Now what?', right: 'Say so, and ask them to repeat', not: ['Smile and nod', 'Look away'], why: 'Everybody gets lost sometimes. Pretending is what makes it awkward.' },
      ] },
      { id: 'culture-3', title: 'Names and manners', signs: [], sentences: ['friend_hearing'], note: {
        title: 'Your name sign is a gift', body: 'A name sign is given to you by Deaf people who know you. Until then, spell your name. Do not make one up.', show: ['my', 'name', 'letter_s', 'letter_a', 'letter_m'] }, know: [
        { q: 'You want a name sign. How do you get one?', right: 'A Deaf person gives you one', not: ['Pick one you like', 'Use the first letter of your name'], why: 'It comes from the community, often after they know you a little.' },
        { q: 'You talk with a Deaf person through an interpreter. Who do you look at?', right: 'The Deaf person', not: ['The interpreter', 'Whoever is talking'], why: 'You are talking with the Deaf person, so say “you”, not “tell her that”.' },
        { q: 'Which words do most Deaf people prefer?', right: 'Deaf, or hard of hearing', not: ['Hearing-impaired', 'Deaf-mute'], why: 'The National Association of the Deaf explains that “impaired” says something is broken. People differ, so ask.' },
      ] },
      { id: 'culture-4', title: 'More than one way to sign', signs: [], sentences: ['mother_deaf', 'friend_hearing'], note: {
        title: 'Your teacher signs it differently?', body: 'Good. Signs change with region, age and community, just like accents. This app shows one version. Use the one people around you use.', show: ['deaf', 'sign'] }, know: [
        { q: 'Is there one sign language for the whole world?', right: 'No, there are many', not: ['Yes, everybody uses ASL', 'Yes, but with accents'], why: 'British Sign Language and ASL, for example, are different languages with different alphabets.' },
        { q: 'Black ASL grew in the segregated schools of the American South. What is it?', right: 'A variety of ASL with its own style', not: ['Slang for young people', 'ASL signed wrongly'], why: 'Researchers at Gallaudet University found more two-handed signs and a larger signing space. It is still used today.' },
        { q: 'Is ASL English on the hands?', right: 'No, it has its own grammar', not: ['Yes, word for word', 'Yes, but without small words'], why: 'Word order, faces and space do work that English does with extra words.' },
      ] },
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
      { id: 'animals-5', title: 'On safari', signs: ['animal', 'lion', 'tiger', 'zebra'], note: {
        title: 'Show the pattern', body: 'A mane for LION, stripes on the face for TIGER, stripes on the body for ZEBRA. You are drawing the animal on yourself.', show: ['lion', 'tiger'] } },
      { id: 'animals-6', title: 'Necks, noses, eyes', signs: ['giraffe', 'wolf', 'owl'] },
      { id: 'animals-7', title: 'Tiny ones', signs: ['frog', 'bee', 'bug'] },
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
      { id: 'feelings-4', title: 'Laugh and cry', signs: ['feel', 'laugh', 'cry'], sentences: ['feel_how', 'baby_cry'] },
      { id: 'feelings-5', title: 'Strong feelings', signs: ['proud', 'hate'], sentences: ['proud_you'], note: {
        title: 'Turn the volume up', body: 'ASL has no need for "very". A bigger, slower or sharper movement and a stronger face do that job. Sign SAD, then sign it as if your heart is broken.', show: ['sad', 'happy'] } },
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
      { id: 'town-3', title: 'On the move', signs: ['train', 'airplane', 'boat'], sentences: ['train_when'] },
      { id: 'town-4', title: 'Party time', signs: ['party', 'gift', 'movie'], sentences: ['party_go', 'movie_like'] },
      { id: 'town-5', title: 'Toys and hats', signs: ['toy', 'hat'] },
    ],
  },
  {
    id: 'hands', title: 'Hands at work', level: 'intermediate', paper: 'leaf', about: 'Open, close, find, make.',
    lessons: [
      { id: 'hands-1', title: 'Open and close', signs: ['open', 'close', 'make', 'cut'], sentences: ['door_close', 'gift_open'] },
      { id: 'hands-2', title: 'Hide and find', signs: ['hide', 'find', 'touch', 'stay'], sentences: ['shoes_where'] },
      { id: 'hands-3', title: 'Dream and wake', signs: ['dream', 'wake'], sentences: ['dream_last'] },
    ],
  },
  {
    id: 'nature', title: 'Look outside', level: 'intermediate', paper: 'sky', about: 'Weather you can see on somebody’s hands.',
    lessons: [
      { id: 'nature-1', title: 'Rain, snow, wind', signs: ['rain', 'snow', 'wind'], sentences: ['rain_now', 'snow_if'], note: {
        title: 'Turn up the weather', body: 'Do not add a sign for "heavy". Make RAIN bigger, faster and with puffed cheeks, and it pours.', show: ['rain', 'wind'] } },
      { id: 'nature-2', title: 'Trees and stars', signs: ['tree', 'flower', 'star'] },
      { id: 'nature-3', title: 'Sun and moon', signs: ['sun', 'moon', 'look'] },
    ],
  },
  {
    id: 'describe', title: 'What is it like?', level: 'intermediate', paper: 'turquoise', about: 'Big, funny, hard, wrong: say what you think.',
    lessons: [
      { id: 'describe-1', title: 'Big, small, beautiful', signs: ['big', 'small', 'new', 'beautiful'], sentences: ['dog_big', 'look_moon', 'sun_today'] },
      { id: 'describe-2', title: 'Right, wrong, funny', signs: ['right', 'wrong', 'funny', 'hard'] },
      { id: 'describe-3', title: 'Keep at it', signs: ['try', 'practice', 'ready'], sentences: ['sign_practice'] },
      { id: 'describe-4', title: 'Old, dirty, quiet', signs: ['old', 'dirty', 'quiet', 'cute'], sentences: ['dog_old'] },
      { id: 'describe-5', title: 'Better and easier', signs: ['better', 'easy', 'many', 'first'] },
      { id: 'describe-6', title: 'What matters to you', signs: ['favorite', 'lucky', 'important', 'busy'], sentences: ['favorite_what', 'busy_now'] },
    ],
  },
  {
    id: 'glue', title: 'Join it up', level: 'intermediate', paper: 'coral', about: 'If, because, maybe, never: the small words that hold a chat together.',
    lessons: [
      { id: 'glue-1', title: 'If and because', signs: ['if', 'because', 'another'], sentences: ['rain_if', 'stay_because'], note: {
        title: 'BECAUSE is not the only way', body: 'Many signers ask WHY with raised brows and then answer it themselves. You will see both, so learn both.', show: ['me', 'stay', 'home', 'why', 'sick'], faces: [{ from: 3, to: 3, face: TOPIC, label: 'Brows up on WHY' }] } },
      { id: 'glue-2', title: 'Always, sometimes, never', signs: ['always', 'sometimes', 'never'], sentences: ['coffee_never', 'happy_always'] },
      { id: 'glue-3', title: 'Maybe, an idea', signs: ['maybe', 'idea'], sentences: ['idea_have'] },
      { id: 'glue-4', title: 'Can you keep a secret?', signs: ['true', 'promise', 'secret', 'patient'], sentences: ['promise_true'] },
    ],
  },
  {
    id: 'real', title: 'Real moments', level: 'intermediate', paper: 'sky', about: 'Signs you already know, in places where you need them.',
    lessons: [
      { id: 'real-1', title: 'At the café', signs: [], sentences: ['cafe_order', 'cafe_which', 'cafe_hot'], note: {
        title: 'No new signs from here', body: 'You know every sign in these lessons. The new part is putting them together and catching them in a sentence.', show: ['coffee', 'with', 'milk'] } },
      { id: 'real-2', title: 'Lost in town', signs: [], sentences: ['lost_store', 'lost_walk', 'lost_phone'] },
      { id: 'real-3', title: 'A friend comes over', signs: [], sentences: ['visit_welcome', 'visit_drink', 'visit_again'] },
      { id: 'real-4', title: 'A sick day', signs: [], sentences: ['sick_home', 'sick_need', 'sick_better'] },
      { id: 'real-5', title: 'Good news', signs: [], sentences: ['news_work', 'news_baby', 'news_new'] },
      { id: 'real-6', title: 'Making plans', signs: [], sentences: ['plan_busy', 'plan_which', 'plan_maybe'] },
    ],
  },
  {
    id: 'dayin', title: 'A whole day', level: 'intermediate', paper: 'marigold', about: 'Wake up, eat, learn, rest. Talk your way through a day.',
    lessons: [
      { id: 'dayin-1', title: 'Good morning', signs: [], sentences: ['day_wake', 'day_breakfast', 'day_ready'], note: {
        title: 'Talk to yourself', body: 'Sign what you are doing while you do it: making eggs, looking for shoes. Nobody is watching, and it is the cheapest practice there is.', show: ['me', 'eat', 'egg'] } },
      { id: 'dayin-2', title: 'In class', signs: [], sentences: ['class_forget', 'class_again', 'class_right'] },
      { id: 'dayin-3', title: 'Dinner is ready', signs: [], sentences: ['dinner_ready', 'dinner_cheese', 'dinner_finish'], note: {
        title: 'FINISH does a lot of work', body: 'After a verb, FINISH says that it is done: EAT FINISH means you have eaten. It saves you a whole set of past tenses.', show: ['me', 'eat', 'finish'] } },
      { id: 'dayin-4', title: 'A quiet evening', signs: [], sentences: ['night_read', 'night_quiet', 'night_work'] },
      { id: 'dayin-5', title: 'Talk about the weather', signs: [], sentences: ['sky_cold', 'sky_rain', 'sky_stars'] },
      { id: 'dayin-6', title: 'Tell me about your family', signs: [], sentences: ['fam_have', 'fam_son', 'fam_cousin'] },
    ],
  },
  {
    id: 'friends', title: 'With friends', level: 'intermediate', paper: 'pink', about: 'Cheer somebody up, say sorry, plan a trip.',
    lessons: [
      { id: 'friends-1', title: 'Cheer up', signs: [], sentences: ['cheer_try', 'cheer_better', 'cheer_lucky'] },
      { id: 'friends-2', title: 'Oops, sorry', signs: [], sentences: ['find_hat', 'find_wrong', 'find_name'] },
      { id: 'friends-3', title: 'Going places', signs: [], sentences: ['trip_scared', 'trip_boat', 'trip_week'] },
      { id: 'friends-4', title: 'At the party', signs: [], sentences: ['party_first', 'party_music', 'party_game'] },
      { id: 'friends-5', title: 'Between us', signs: [], sentences: ['keep_secret', 'keep_never', 'keep_remember'] },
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
      { id: 'pairs-5', title: 'Orange, brown, chocolate', signs: ['orange', 'brown', 'chocolate'] },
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
  {
    id: 'idioms', title: 'Idioms', level: 'advanced', paper: 'pink', about: 'Say it the way friends do. No word-for-word allowed.',
    lessons: [
      { id: 'idioms-1', title: 'Finally! I love it!', signs: ['pah', 'kiss_fist'], sentences: ['work_pah', 'chocolate_adore'], idioms: ['pah', 'kiss'], note: {
        title: 'What makes an idiom?', body: 'It means more than its parts. English has them, ASL has its own, and they rarely match. Learn them as whole pieces, and learn when to use them.', show: ['pah'] } },
      { id: 'idioms-2', title: 'The train has gone', signs: ['train_gone', 'oh_i_see'], idioms: ['train', 'see', 'finish'], note: {
        title: 'Friends first', body: 'TRAIN GONE is a joke between friends and can sound rude from a stranger. Watch how Deaf people around you use an idiom before you try it on them.', show: ['train_gone', 'sorry'] } },
      { id: 'idioms-3', title: 'For real', signs: [], idioms: ['biz', 'touch', 'kiss', 'train'] },
      { id: 'idioms-4', title: 'A piece of cake', signs: [], english: ['cake', 'cats', 'hay', 'weather'], note: {
        title: 'Sign the meaning', body: 'Translate an English idiom word for word and you get nonsense. First ask what it means, then sign that.', show: ['easy'] } },
      { id: 'idioms-5', title: 'Hold your horses', signs: [], english: ['moon', 'horses', 'leg', 'hat'] },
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
  ['funny', 'cute', 'place'], ['pig', 'frog', 'shape'], ['open', 'close', 'move'], ['play', 'toy', 'shape'], ['num_16', 'num_17', 'shape'], ['num_18', 'num_19', 'shape'],
]

export const LEVELS: { id: Level; name: string; blurb: string }[] = [
  { id: 'beginner', name: 'Beginner', blurb: 'Meet people, spell names, ask for what you need.' },
  { id: 'intermediate', name: 'Intermediate', blurb: 'Real sentences, with your face doing the grammar.' },
  { id: 'advanced', name: 'Advanced', blurb: 'Use the space around you and tell stories.' },
]
export const unitOf = (signId: string) => COURSE.find((u) => u.lessons.some((l) => l.signs.includes(signId)))
