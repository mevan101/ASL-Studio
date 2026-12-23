# How the coach recognises signs

1. **Track.** MediaPipe finds 21 landmarks per hand and a face mesh in each frame (`src/vision/tracker.ts`).
2. **Scale to the body.** The size and position of the face turn pixels into metres, so "at the chin" means the same for everyone (`src/core/observe.ts`).
3. **Describe the hand.** Joint angles, thumb contact and finger spread become a small set of features (`src/core/features.ts`). Each handshape says what it expects (`src/core/shapes.ts`).
4. **Match the sign.** The coach looks for the sign's key poses, in order, in the last three seconds. It scores handshape, palm, location and movement on those moments (`src/core/grade.ts`).
5. **Say one thing.** The weakest part becomes the hint. The hand comes before the movement.

Face is coached but never blocks a sign, because glasses, beards and dim rooms confuse the tracker.

## What we measured

| Test | Result |
| --- | --- |
| Digits 0 to 9, about 2,030 photos of 218 people, best guess | 98.2% right |
| 21 still letters, one signer, best guess | 86.8% right |
| Weakest letters | M 61%, D 65%, N 75%, F 75%, H 78% |
| A wrong handshape accepted by the coach | 0.6% for digits, 6% for letters |
| Every sign against every other sign, simulated with tracker noise | 0.9% wrongly accepted |

Read these with care:

- The handshape rules were tuned while looking at the same photos, so expect lower numbers on new people.
- The coach accepted 65% of correct D hands and 74% of correct C hands. Most other letters were accepted 85% of the time or more.
- P, Q and T are left out of the letter score, because that photo set signs them in a non-standard way. J and Z move, so photos cannot test them.
- Whole signs were tested with simulated learners and with film of the 3D signer played through the real tracker. They have **not** yet been tested with real people. In that film test HELLO, THANK YOU, B and E were accepted, and D was not.

## Known limits

- Depth from one camera is a guess, so forward movements are judged gently.
- Fists look alike. A, S, T, M, N and E differ only in the thumb, which the camera often cannot see.
- Hands that touch or cross can hide each other for a moment.
