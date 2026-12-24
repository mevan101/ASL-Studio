# Adding or correcting a sign

Signs live in `src/data/signs.ts`. **Corrections from Deaf and native signers come first.** You do not need to code: open an issue with the sign, what is wrong, and a link to a video if you have one.

## Writing a sign

```ts
sign('father', 'father, dad',
  tap(K('5', 'forehead', 'thumb', 'contra', 'up'), [0, 0.02, 0.05]),
  'Open 5-hand, tap your thumb on your forehead twice.',
  { motion: twice })
```

`K(handshape, location, part, palm, direction, offset)` is one key pose:

- **handshape**: an id from `src/core/shapes.ts`
- **location**: a place on the body (`chin`, `chest`, `front`) or a part of the other hand (`other:palm`)
- **part**: which part of the signing hand goes there
- **palm**, **direction**: where the palm faces and where the hand points: `up`, `down`, `in` (towards you), `out`, `contra` (across your body), `ipsi`. Combine them, as in `contra+out*0.4`.
- **offset**: metres away from the location, `[across, up, out]`

Always write signs for the dominant hand. Left-handed learners get the mirror image.

## Check it

1. `npm run dev`, then open `/dev.html?signs=father&yaw=14` to see frames of the sign. Try `yaw=90` too.
2. Add the sign to a lesson in `src/data/course.ts`.
3. `npm test`. It checks that the coach accepts a good version of every sign, right- and left-handed, and that sentences only use signs already taught.

For kids, add a picture to `src/ui/Picture.tsx` so the sign can be an answer. Conversations are in `src/data/talk.ts`.

Signs vary by region, age and community. If yours is a variant, say so in the pull request and we can note it in `how`.
