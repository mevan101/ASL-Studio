# What is wrong with ASL Studio

A blunt review of our own app, written on 24 December 2026 against version 1 and updated for version 3. Each point says what we did about it. The worst problems are first, and the worst one is still open.

## Still broken

**1. No Deaf person has checked a single sign.** The app teaches a language that belongs to the Deaf community, and all of it was written from published descriptions, with AI help and no Deaf input. That is how bad sign apps get made. A wrong sign taught well is worse than no sign at all, because a learner will carry it into a conversation with a real person.
*Now:* the app and README say so openly, every dictionary entry links to video of real signers, and corrections need no coding. *Still needed:* a Deaf reviewer with the power to delete things. Until then, call this a practice partner, not a teacher.

**2. The coach told fluent signers they were wrong two times out of three.** It passed every test we wrote, because we had tested it on our own cartoon. Then we played it recordings of real signers. It accepted 35% of their correct one-handed signs.
*Now:* it accepts 71%, on signers it was not tuned on, and 79% in the kids' and seniors' modes. The price is that a different sign slips through about 4 to 6 times in 100, up from 1. *Still bad:* being wrong about 3 fluent signers in 10 is not good enough. No beginner has been tested, and two-handed signs made with both hands have not been tested on anyone. The numbers are in [RECOGNITION.md](RECOGNITION.md).

**3. The 3D signers are puppets.** Studies of signing avatars find that Deaf viewers rate computer-made ones poorly ([review](https://pmc.ncbi.nlm.nih.gov/articles/PMC8866438/)). Ours have stiff shoulders and small faces, and the face carries grammar in ASL. They are good for one thing: slowing a sign down and walking around it.
*Still needed:* video of Deaf signers inside the lessons.

**4. It cannot understand you.** In Talk, you choose a reply and the coach checks that one reply. It does not read free signing. Any app of this size that says it does is lying.

**5. The coach is weak exactly where beginners start.** It names M correctly 61% of the time and D 65%. It confuses fists. A learner who is right and told "wrong" will blame themselves.
*Now:* "I got it, move on" appears after 9 to 14 seconds. *Still weak:* the letters themselves.

**6. Phone users could not pass a two-handed sign.** One hand holds the phone, and the coach demanded two.
*Now:* "Sign with one hand" sits under the camera on every two-handed sign, and in settings for people who use one hand. *Still weak:* it accepts only about half of fluent signers' one-handed versions.

## Was bad, now better

**7. You could not see yourself.** The app said "sign it back", then hid your own picture in 6 out of 10 exercises. You only appeared when you were being judged.
*Now:* with the camera on you are next to the signer in every kind of exercise except grammar notes and the word-order puzzle. New signs start with the signer showing you twice, then signing with you, then watching you, with nothing marked wrong. After an attempt you can watch your replay beside the signer.

We did not make the mirror permanent on purpose. Fluent signers do not watch their own hands, and a mirror you lean on becomes a crutch. "From memory" exercises let you hide your picture and go by feel, and one tap hides the mirror everywhere.

**8. It was a quiz with hands attached.** Learners knew 128 words and could not hold a ten-second conversation.
*Now:* 269 words, and a Talk tab with thirteen conversations, six very short stories, idioms, a phrasebook to show to people, and a signer that spells any name you type. *Still thin:* 269 words is a holiday phrasebook, not a language.

**9. It was built for one person: a 30-year-old with a laptop.** Children got paragraphs. Older people got small text and a 60-second clock.
*Now:* four age modes, each with five characters of their own.

| | Kids | Teens | Adults | Seniors |
| --- | --- | --- | --- | --- |
| Path | 41 short lessons, animals early | Full course | Full course | Full course |
| Signer speed | 80% | 100% | 100% | 70% |
| Coach | Lenient | Standard | Standard | Lenient |
| Games | Animal Parade, no clock | Daily Five, timed games | Daily Five, timed games | Hand warm-up, no clock |
| Also | Picture answers, break reminder | Result to share | | Larger text |

**10. Nothing in the kids' or seniors' mode has met a child or a senior.** The choices come from general design guidance. Expect some to be wrong.

**11. The coach took any hand passing the chest for PLEASE.** It accepted 53 other signs as PLEASE.
*Now:* it checks that the hand really goes round, and accepts 9.

**12. Everything looked and felt the same.** Copy, quiz, copy, quiz, and nothing for the ears of people who wanted that.
*Now:* four more games, stories, idioms, and optional sound. *Still thin:* the new games test recognising signs more than holding a conversation.

## New in version 3, and what worries us about it

- **We added 77 signs before anybody Deaf checked the first 249.** Our own list below said to do that the other way round. More words were what learners asked for, but it makes the review bigger, not smaller.
- **Idioms are the riskiest thing here.** They are slang, they vary, and tone decides whether TRAIN GONE is a joke or an insult. We kept seven, and each says when to use it.
- **Sound can become a crutch.** Somebody who always hears the word may stop reading the hands. That is why it starts switched off and never speaks before you answer.
- **The voice depends on your device.** Some computers have no offline voice at all, and then you only get tones.
- **Coach accuracy on the new signs is lower** than on the old ones: 60% of fluent signers' clips, against 71%.

## Smaller complaints

- Some lessons have 25 steps. That is too long for a "short session".
- The lesson pattern repeats. By lesson 30 you can feel the machine.
- There is one version of each sign. Real ASL varies by region, age and community, and Black ASL is not mentioned anywhere in the lessons.
- Our "facial expressions" are eyebrows and a head-shake. Mouth movements, eye gaze and role shift are missing.
- MediaPipe's hand model is a large first download on a slow phone.
- One language. BSL is a different language with its own grammar and a two-handed alphabet, so it needs its own course, not a word swap.

## What to do next, in order

1. Pay or partner with Deaf teachers to review all 326 signs.
2. Watch ten real people use it, including two children and two people over 70.
3. Put video of real signers in the lessons.
4. Test two-handed signs on recordings made with both hands free, such as [ASL Citizen](https://www.microsoft.com/en-us/research/project/asl-citizen/), after checking its licence.
5. Only then add words. Only after that, another language.

## Sources

- Seeing yourself matters little to fluent signers: Emmorey and colleagues, 2009.
- Learners copy better when they produce signs than when they only watch: "Feeling signs", 2024.
- Copying a mirrored model leads to reversed signs: Frontiers in Psychology, 2018. This is why the signer is not mirrored and the learner's own picture is.
