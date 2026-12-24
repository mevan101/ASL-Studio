# ASL Studio

Learn American Sign Language by signing it. A 3D signer shows you a sign, you copy it next to them on your own camera, and a coach tells you which part to adjust: handshape, palm, location, movement or face.

Free, open source, no account. Everything runs in your browser, and your camera picture never leaves your device.

![The home screen: a 3D signer on yellow studio paper beside "Learn ASL by signing it" and a choice of kids, teens, adults or seniors](docs/images/home.jpg)

## What is inside

- **Four age modes.** Kids get short lessons, picture answers and an Animal Parade. Teens get quick games and a daily five to share. Seniors get larger text, slower signing and a hand warm-up. Each age has its own five characters.
- **You, beside the signer.** With the camera on you see yourself while you practise. Copy a new sign side by side, then watch your own replay.
- **67 lessons in 21 units**, from *hello* to conditionals and short stories, plus 29 short ones for kids. All of them are open, so start where you like.
- **Conversations.** Order a coffee, meet somebody, see a doctor or get help. They sign, you choose a reply and sign it back. There is also a phrasebook to show people, and a signer who spells any name you type.
- **249 signs**: 202 words plus letters, numbers and classifiers, animated in 3D. Slow them down, or walk around the signer and look from behind.
- **A camera coach.** A white outline shows where your hands go, and live labels for each part show what is right and what to fix. No camera? Every lesson works without one.
- **Real grammar**: topic first, question faces, head-shake negation, verbs that move between people, classifiers.
- **Eight games**: Daily Five, Animal Parade, Hand warm-up, Spelling Rush, Catch the Sign, Copycat, Quick Reader and Question Face. Kids and seniors play without a clock.
- **Spaced review** that brings a sign back just before you forget it.
- **A dictionary** you can search by word or by handshape, with links to videos of real signers.
- **A mirror** that names the handshape you are holding up.
- Left-handed mode, keyboard control, reduced motion, and layouts from small phones to large screens.

| Copy it side by side | Have a conversation |
| --- | --- |
| ![The signer on the left, the learner's camera on the right, both signing hello](docs/images/coach.jpg) | ![A signer asks a question, with the learner's own picture in the corner and two replies to choose from](docs/images/talk.jpg) |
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

The camera side uses Google's MediaPipe models to find 21 points on each hand plus the face. The coach then compares them with the sign using plain geometry. There is no trained sign classifier and no server. [docs/RECOGNITION.md](docs/RECOGNITION.md) has the details and the measured accuracy.

| Folder | What it does |
| --- | --- |
| `src/core` | Hand geometry, handshapes, sign notation, grading |
| `src/data` | Signs, course, exercises |
| `src/signer` | The 3D signers |
| `src/vision` | Camera and hand tracking |
| `src/screens`, `src/ui` | The app |

## Please know

- **The signs need review by Deaf signers.** They were written from published descriptions with AI help, and many were checked against [Lifeprint](https://www.lifeprint.com/). No Deaf signer has reviewed them yet. If one looks wrong, trust the person, not the app, and [open an issue](docs/ADDING_SIGNS.md).
- **The coach makes mistakes.** On recordings of fluent signers it accepted 71% of correct one-handed signs. One camera is poor at depth and at fists such as M, N and T. You can always move on without its approval.
- **We criticise it ourselves.** [docs/CRITIQUE.md](docs/CRITIQUE.md) lists what is weak and what should come next.
- **An app is a start.** ASL is a complete language that belongs to the Deaf community. Learn from Deaf teachers and spend time with Deaf people.

## Licence

[MIT](LICENSE). Credits for models, fonts and libraries are in [THIRD_PARTY.md](THIRD_PARTY.md).
