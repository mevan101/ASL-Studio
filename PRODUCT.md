# ASL Studio

Free, open-source web app that teaches American Sign Language by watching you sign.

## Who it is for
- Total beginners: hearing people with a Deaf friend, relative, coworker or customer; parents of deaf children; the curious.
- Returning learners who know the alphabet and want sentences and grammar.
- Children from about 5, teenagers and older people, each with their own characters, pace and games (`src/data/ages.ts`). Age is a choice, never a gate.
- They practise in short sessions, at a desk or a propped-up phone, in ordinary room light, standing or sitting far enough back for the camera to see their hands.

## What it must do
- Show each sign clearly from the front, at any speed, and let the learner turn the signer around.
- Let learners see themselves beside the signer while they practise, and hide the picture when they are ready to go without it.
- Get people talking: conversations and phrases, not only single signs.
- Watch the learner through the webcam and say *which part* of the sign is off: handshape, palm, location, movement or face.
- Teach grammar that is ASL's own (topic first, question faces, negation, directional verbs), never "English on the hands".
- Bring signs back for review just before they are forgotten.
- Work with no camera too: every camera exercise has a non-camera alternative.

## Constraints
- Free to use and host: static site, no server of our own, no paid API. Nobody needs an account. The optional one (Firebase, free plan) only carries progress to another device, and is never offered to children. A free outside counter keeps three totals: people, visits and time.
- Camera frames never leave the device.
- Deaf community first: ASL is a complete language. Point learners to Deaf teachers and native-signer video. Never claim that the app replaces them or certifies anyone.
- Capital-D Deaf for the cultural community.

## Tone
Warm, brief, playful. Praises the exact thing done right. No guilt, no lost-lives punishment, no nagging about streaks.

## Assumptions (made from the brief, not confirmed)
- English interface. Right- and left-handed learners are both first class.
