# How the coach recognises signs

1. **Track.** MediaPipe finds 21 landmarks per hand in each frame (`src/vision/tracker.ts`). About once a second it also looks for the head (`src/vision/zone.ts`), and it looks for up to four hands, of which we keep the learner's own two (`src/vision/keep.ts`).
2. **Scale to the body.** The size and position of the head turn pixels into metres, so "at the chin" means the same for everyone (`src/core/observe.ts`).
3. **Describe the hand.** Joint angles, thumb contact and finger spread become a small set of features (`src/core/features.ts`). Each handshape says what it expects (`src/core/shapes.ts`).
4. **Match the sign.** The coach looks for the sign's key poses, in order, in the last three seconds. It scores handshape, palm, location and movement on those moments (`src/core/grade.ts`).
5. **Say one thing.** The weakest part becomes the hint. The hand comes before the movement.

**Strictness.** Each age mode has an `ease`. Kids and seniors have 1.1, so position, palm and movement may be about a tenth further off. Handshape loosens less, because it tells most signs apart. Circles seen from the front must really go round.

**Look-alikes.** Signs that are one change apart, like MOTHER and FATHER, are watched side by side for a moment. The sign only counts when it fits better than its look-alikes (`src/data/rivals.ts`).

**One hand.** Learners who hold their phone, or use one hand, can choose "Sign with one hand". The coach then judges the signing hand alone and imagines the other.

**The face is not followed.** One glance a second is enough to know how far away somebody is and where their chin is. Without any glance the coach accepted 64% of correct one-handed signs, not 74%, so we kept that one. Only the eyebrow exercises read the eyebrows, while they are open. Nothing the tracker sees is drawn on the picture.

## Letters

The 24 letters that stand still are read by a very small neural network (`src/core/letters.ts`, 8 kB of numbers in `letters.json`). It gets the 21 points of the hand, never the picture. The other signs still use plain geometry.

Our own rules for letters fitted one signer. On about 8,200 photos from another collection, of people and drawings that the network never saw, this is what the coach did when asked for the right letter, or for a wrong one:

| | Our rules | The network |
| --- | --- | --- |
| Right letter accepted | 61% | 85% |
| Wrong letter accepted | 2.6% | 1.9% |
| G | 0% | 73% |
| H | 30% | 68% |
| P | 8% | 56% |
| Q | 2% | 16% |

Q is still bad: the hand points at the floor and the tracker mostly guesses at the fingers. M, P and K are weak too. Many of these photos are small, cropped or drawn, and ordinary webcams may do better or worse. We have not tested it with learners.

It learned from [ASL-HG](https://doi.org/10.17632/j4y5w2c8w9.1) (ten people), [ASL Now! fingerspelling](https://huggingface.co/datasets/sid220/asl-now-fingerspelling) (webcams) and [one more signer](https://github.com/loicmarie/sign-language-alphabet-recognizer), plus our own 3D signer. In ASL-HG people made G, H, P and Q facing themselves, not the camera, so we turned those hands around. Without that, G was learned backwards.

## What we measured

| Test | Result |
| --- | --- |
| Digits 0 to 9, about 2,030 photos of 218 people, best guess | 98.2% right |
| 21 still letters, one signer, best guess | 86.8% right |
| Weakest letters | M 61%, D 65%, N 75%, F 75%, H 78% |
| A wrong handshape scored as good enough, in the same photos | 0.6% for digits, 6% for letters |
| Every sign against every other sign (326 signs), simulated with tracker noise | 3.9% wrongly accepted for teens and adults |

### Real signers

We ran the coach on phone recordings from [PopSign ASL v1.0](https://signdata.cc.gatech.edu/), made by Georgia Tech and the Deaf Professional Arts Network (CC BY 4.0). The first 249 signs share 87 words with it. The settings were tuned on one group of signers and then checked on eight others, who were kept back.

| Held-back signers, one try each | At first | First tuning | First tuning, kids and seniors |
| --- | --- | --- | --- |
| Correct one-handed signs accepted (120 clips) | 35% | 71% | 79% |
| A different sign wrongly accepted | 1.0% | 4.1% | 6.1% |
| Two-handed signs made with one hand, in one-hand mode (30 clips) | not possible | 53% | 60% |

We then ran a larger sample of the same recordings (854 clips, of which 242 are from held-back signers) over the first tuning and the version in the app now. The numbers for the first tuning are lower here than above, because this sample includes the signs added later.

| Held-back signers, larger sample | First tuning | Now | Now, kids and seniors |
| --- | --- | --- | --- |
| Correct one-handed signs accepted (159 clips) | 66% | 74% | 83% |
| A different sign wrongly accepted | 3.9% | 4.8% | 7.1% |
| Two-handed signs made with one hand, in one-hand mode (83 clips) | 55% | 61% | 71% |
| A different sign wrongly accepted there | 7.5% | 9.1% | 14.4% |

Three changes made the difference. The fingers are read over two pictures, not one. The handshape may be read up to 0.16 seconds before or after the hand is in place. And a near tie with a similar sign no longer counts against the learner. Part of the gain is plain leniency: more wrong signs get through too. Judging a handshape against all the others did not help, so we left it out. Our first way of holding on to a covered hand made the coach **worse** on these recordings, so we rewrote it until it did no harm.

The signs added later were compared with three recordings each while we wrote them, so this is **not** an independent test: 74 of 124 clips were accepted (60%), or 82 (66%) with the kids' and seniors' settings. CUTE, ZEBRA and LION do worst. Almost half of the new signs, including the numbers from 11 to 20 and all four idiom signs, had no recording to compare with.

### Seeing both hands and the face

We ran the tracker on ten seconds from each of seven recordings of two Deaf signers from [2M-Flores-ASL](https://huggingface.co/datasets/facebook/2M-Flores-ASL) (Meta, CC BY-SA 4.0), 15 pictures a second.

| | Before | Now |
| --- | --- | --- |
| Both hands seen | 84% | 93% |
| No hand seen | 1.4% | 0% |
| Both hands seen, signer twice as far away | 78% | 85% |

The face model shrinks what it gets to 128 pixels. A face that filled 17% of the picture's height, about a metre from a wide webcam, was found in 25% of pictures, and one at 11% never. Without a face the coach has to guess how large and where the learner is, so every location was judged wrongly. Looking at the middle two thirds, or a half, finds the same faces in 90 to 100% of pictures. In the app, the face was then found in every picture of the two far recordings we tried, where before it was found in none.

We tried zooming in on the signer for the hands as well. That made it much worse (63%), so the hands still get the whole picture. Lower or higher confidence limits did not help either.

### Two-handed signs made with both hands

[WLASL](https://dxli94.github.io/WLASL/) has short clips of signers using both hands. Its licence allows computation only, so nothing from it is in the app or in this repository. We tuned one number on part of the clips. The table shows only the clips that were never used for tuning.

| New clips, one try each | Before | Now |
| --- | --- | --- |
| Correct two-handed signs accepted (96 clips) | 59% | 69% |
| A different sign wrongly accepted | 6.0% | 6.7% |
| Correct one-handed signs accepted (116 clips) | 66% | 67% |

When one hand disappears behind the other, as in MEET, the coach now judges the hand it can see, if both were there within the last two seconds and close together. On all 419 clips that took correct two-handed signs from 68.0% to 71.4%, and wrong ones from 7.0% to 7.7%. Being more forgiving about the fingers of touching hands gave 78%, but let 11% of wrong signs through, so we left it out. BROTHER, PLAY and MORE are still refused far too often.

In the table above, a little under half of the gain comes from seeing the hands more often, and the rest from being a little less strict when two hands hide each other's fingers. Trusting the clearer of two equal hands sounded better, but for the same gain it let more wrong signs through. On a slow device, with 6 pictures a second, the gain in seeing is lost again, because looking for more hands takes longer.

To repeat this, save landmarks as `track.py` does, name the files `sign__2__clip.json`, and run `scripts/real/both.test.ts`.

What was wrong before:

- Movement was measured between the two best-looking poses, not across the movement itself.
- Speed assumed a fixed frame rate, so slower cameras made every hand look rushed.
- A hand near the camera looks further out than it is, and nothing corrected for that.
- The tolerances fitted our own 3D signer, not people.

To repeat the test, run `scripts/real/fetch.py`, `track.py` and `score.test.ts`. The recordings show people's faces, so they stay out of this repository.

Read these with care:

- The signers are fluent, so a refused sign is nearly always the coach's mistake or a version of the sign we do not teach. Learners get more than one try, and hints. The clips give one.
- Almost everyone in PopSign held the phone in one hand. The clips with both hands are mostly made for dictionaries, in good light.
- The coach is not a translator. Asked to name a sign with no hint, it is right about 3 times in 10.

- The handshape rules were tuned while looking at the same photos, so expect lower numbers on new people.
- The coach accepted 65% of correct D hands and 74% of correct C hands. Most other letters were accepted 85% of the time or more.
- P, Q and T are left out of the letter score, because that photo set signs them in a non-standard way. J and Z move, so photos cannot test them.
- No beginner, child or older person has been tested yet.

## Known limits

- Depth from one camera is a guess, so forward movements are judged gently.
- Fists look alike. A, S, T, M, N and E differ only in the thumb, which the camera often cannot see.
- Hands that touch or cross can hide each other for a moment.
