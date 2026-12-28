# ASL Studio

Learn American Sign Language by signing it. A 3D signer shows you a sign, you copy it next to them on your own camera, and a coach tells you which part to adjust: handshape, palm, location or movement.

Free, open source, no account needed. The lessons and the camera coach run in your browser, and your camera picture never leaves your device.

![The home screen: a 3D signer on yellow studio paper beside "Learn ASL by signing it" and a choice of kids, teens, adults or seniors](docs/images/home.jpg)

## What is inside

- **Watch, together, on your own.** The signer shows a new sign twice and says what it is, signs it with you, then lets you try alone. "Show me again" is always one tap away.
- **Four age modes.** Kids get short lessons, picture answers and an Animal Parade. Teens get quick games and a daily five to share. Seniors get larger text, slower signing and a hand warm-up. Each age has its own five characters.
- **A friendly start.** The signer waves, you wave back, and a minute later everything is set up for you. You can skip it.
- **Stickers.** Finish a unit and its signer joins your collection.
- **You, beside the signer.** With the camera on you see yourself while you practise. Then watch your own replay.
- **122 lessons in 29 units**, from *hello* to idioms, short stories and good manners among Deaf people, plus 51 short ones for kids. All of them are open, so start where you like.
- **Conversations.** Order a coffee, meet somebody, see a doctor or get help. They sign, you choose a reply and sign it back. There are also short stories to follow, a phrasebook to show people, and a signer who spells any name you type.
- **Idioms.** Seven from ASL, such as TRAIN GONE, and eight English ones to translate by meaning. No cake is involved in "a piece of cake".
- **Sound, if you want it.** Off by default. Switch it on for spoken words, tones, or a coach who reads hints out loud. Each age mode has its own voice, and you can pick another. Nothing depends on it.
- **326 signs**: 269 words plus letters, numbers up to 20 and classifiers, animated in 3D. Slow them down, or walk around the signer and look from behind.
- **A camera coach.** A white outline shows where your hands go, and live labels for each part show what is right and what to fix. No camera? Every lesson works without one.
- **Real grammar**: topic first, question faces, head-shake negation, verbs that move between people, classifiers.
- **Sixteen games**: Your Move (sign a word and the story goes there), Quick Answer, Odd One Out, Pass and Play for two people, Daily Five, Keep the Beat, Match Up, Spot the Signer, Story Time, Animal Parade, Hand warm-up, Spelling Rush, Catch the Sign, Copycat, Quick Reader and Question Face. Kids and seniors play without a clock.
- **Spaced review** that brings a sign back just before you forget it.
- **A dictionary** you can search by word or by handshape, with links to videos of real signers.
- **A mirror** that names the handshape you are holding up.
- Left-handed mode, keyboard control, reduced motion, and layouts from small phones to large screens.

| Practise together | Have a conversation |
| --- | --- |
| ![The signer on the left, the learner's camera on the right, both after a finished hello](docs/images/coach.jpg) | ![A signer asks a question, with the learner's own picture in the corner and two replies to choose from](docs/images/talk.jpg) |
| **Kids mode** | **Applause, Deaf style** |
| ![Animal Parade: a girl signs an animal, with two animal pictures to choose from](docs/images/kids.jpg) | ![Five signers waving raised hands after a finished lesson](docs/images/applause.jpg) |

In these pictures, a film of another 3D signer stands in for the learner.

## Run it

You need Node 22 or newer.

```bash
npm install
npm run dev
```

`npm test` checks the vocabulary, the course and the coach. `npm run build` writes a static site to `dist/`.

### Put it online for free

1. Push to `main` on GitHub.
2. In the repository, open **Settings → Pages** and choose **GitHub Actions** as the source.

The workflow in `.github/workflows/pages.yml` tests, builds and publishes it. Cameras only work over `https` or on `localhost`; GitHub Pages is `https`.

## How it works

Each sign is written once, as a few key poses: handshape, palm, location, movement, face. That one description drives the 3D signer, the camera coach and the "one part changes" quiz, so they can never disagree.

Hands are tracked on a background thread (`src/vision/worker.ts`), so a slow camera never freezes the page. The app tries the graphics chip first and switches to the processor if that is quicker, or if the chip fails to find the hand in a test picture. Browsers that cannot do this track on the page instead.

The camera side uses Google's MediaPipe models to find 21 points on each hand, and once a second your head, to know how far away you are. What it finds is not drawn on your picture. The coach compares the points with the sign using plain geometry. Letters are read by a tiny network of our own (8 kB). There is no server of our own.

**Talk to the signer** (`src/data/chat.ts`) answers in ASL from a small set of rules on your device. It signs the words it knows and spells the rest. Speaking uses the browser's own speech recognition, which may send sound to the browser's maker; the page says so first. [docs/RECOGNITION.md](docs/RECOGNITION.md) has the details and the measured accuracy. Spoken English is recorded ahead of time with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), an open voice model, and played from the site itself.

Progress is kept in the browser. Optional accounts, so that it follows you to another device, are built in but switched off until somebody adds a Firebase project: see [docs/ACCOUNTS.md](docs/ACCOUNTS.md).

| Folder | What it does |
| --- | --- |
| `src/core` | Hand geometry, handshapes, sign notation, grading |
| `src/data` | Signs, course, exercises |
| `src/signer` | The 3D signers |
| `src/vision` | Camera and hand tracking |
| `src/screens`, `src/ui` | The app |

## Please know

- **The signs need review by Deaf signers.** They were written from published descriptions with AI help, and many were checked against [Lifeprint](https://www.lifeprint.com/). No Deaf signer has reviewed them yet. If one looks wrong, trust the person, not the app, and [open an issue](docs/ADDING_SIGNS.md).
- **The coach makes mistakes.** On recordings of fluent signers it accepted 74% of correct one-handed signs, 69% of two-handed ones in another set, and 85% of letters in photos. One camera is poor at depth and at fists such as M, N and T. You can always move on without its approval.
- **We count visits, not people's names.** The small numbers in the footer come from [Abacus](https://abacus.jasoncameron.dev/), a free counter. The app sends it "one more person", "one more visit" and "one more half minute", and nothing else: no name, page, progress or cookie. Like any website, it does see your IP address. Turn on Do Not Track or Global Privacy Control and you are not counted. Anybody can add to an open counter, so read the numbers as a rough guide.
- **We looked up what works.** [docs/LEARNING.md](docs/LEARNING.md) explains how the lessons teach, and what an app like this can and cannot do.
- **We criticise it ourselves.** [docs/CRITIQUE.md](docs/CRITIQUE.md) lists what is weak and what should come next.
- **An app is a start.** ASL is a complete language that belongs to the Deaf community. Learn from Deaf teachers and spend time with Deaf people.

## Licence

[MIT](LICENSE). Credits for models, fonts and libraries are in [THIRD_PARTY.md](THIRD_PARTY.md).
