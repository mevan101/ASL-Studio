# Design

## The idea

A photo studio. Each unit is a roll of coloured backdrop paper with a signer standing on it. The paper is the interface: large, bright and flat, so hands read clearly. A light screen also lights the learner's hands for the camera.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `--ink` | `#0f2747` | Text, main buttons, selected states |
| `--ink-2` | `#3a4f6d` | Secondary text on white |
| `--mist` | `#eef3f8` | Quiet surfaces on white pages |
| `--good` / `--bad` | `#0c7a4b` / `#b3261e` | Right and wrong, always with an icon and words |
| `.paper-*` | marigold, turquoise, sky, coral, leaf, pink | One per unit. Ink text on all of them passes 4.5:1 |

Lessons not done yet are printed in one colour, the paper's own. Finishing one brings it to full colour.

## Type

Gabarito for headings, buttons and labels. Atkinson Hyperlegible Next for reading, because its letters are hard to confuse. Sentence case everywhere. Capitals only for ASL glosses (`YOUR NAME WHAT`), as is the convention.

## Shape and motion

- Radii: 12, 18 and 28px, and full pills for anything you press.
- No drop shadows, borders only as dividers. Depth comes from the signer.
- Interface changes take 150 to 300ms, easing out. Only the celebration and progress take longer. Everything respects reduced motion; the signs themselves still move, since they are the content.
- Celebration is Deaf applause: the cast raises both hands and twists them. No sound anywhere.

## Ages

One design, four settings. `data-age` on `<html>` changes text size (kids 108%, seniors 118%). The rest lives in `src/data/ages.ts`: cast, speed, strictness, clock and games. Kids answer with pictures instead of words. Nothing is babyish: same paper, same colours, same signs.

## The learner's picture

- Beside the signer, never on top of a face or a hand.
- Mirrored, as people expect. The signer is not mirrored.
- Hidden with one tap.

## Rules

- One thing to do per screen, with the main button in the same place.
- Targets are at least 44px. Everything works from the keyboard: number keys answer, Enter continues, Escape leaves.
- Say what is right first, then the one thing to change. No lost lives, no guilt about missed days.
- Every camera exercise has a way through without the camera.
