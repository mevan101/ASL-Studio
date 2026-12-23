# ASL Studio

Learn American Sign Language by signing it. A 3D signer shows you a sign, you sign it back to your webcam, and a coach tells you which part to adjust: handshape, palm, location, movement or face.

Free, open source, no account. Everything runs in your browser, and your camera picture never leaves your device.

![The home screen: a 3D signer on yellow studio paper beside the words "Learn ASL by signing it"](docs/images/home.jpg)

## What is inside

- **45 lessons in 14 units**, from *hello* to conditionals and short stories. All of them are open, so start where you like.
- **165 signs**, animated in 3D. Slow them down, or walk around the signer and look from behind.
- **A camera coach.** A white outline shows where your hands go, and live labels for each part show what is right and what to fix. No camera? Every lesson works without one.
- **Real grammar**: topic first, question faces, head-shake negation, verbs that move between people, classifiers.
- **Five games**: Spelling Rush, Catch the Sign, Copycat, Quick Reader and Question Face.
- **Spaced review** that brings a sign back just before you forget it.
- **A dictionary** you can search by word or by handshape, with links to videos of real signers.
- **A mirror** that names the handshape you are holding up.
- Left-handed mode, keyboard control, reduced motion, and layouts from small phones to large screens.

| The coach | Applause, Deaf style |
| --- | --- |
| ![The signer on the left, the camera on the right with a white hand outline to match](docs/images/coach.jpg) | ![Five signers waving raised hands after a finished lesson](docs/images/applause.jpg) |

In the coach picture, a film of another 3D signer stands in for the learner.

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

- **The signs need review by Deaf signers.** They were written from published descriptions, not recorded from native signers. If one looks wrong, trust the person, not the app, and [open an issue](docs/ADDING_SIGNS.md).
- **The coach makes mistakes.** One camera is poor at depth and at fists such as M, N and T. You can always move on without its approval.
- **An app is a start.** ASL is a complete language that belongs to the Deaf community. Learn from Deaf teachers and spend time with Deaf people.

## Licence

[MIT](LICENSE). Credits for models, fonts and libraries are in [THIRD_PARTY.md](THIRD_PARTY.md).
