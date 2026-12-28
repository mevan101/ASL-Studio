import { createElement, type FunctionComponent } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { AGES } from '../src/data/ages'
import { buildLesson } from '../src/data/exercises'
import { ENGLISH, IDIOMS } from '../src/data/idioms'
import { ALL_LESSONS, lessonsFor, signsOf } from '../src/data/paths'
import { SIGN_LIST, SIGNS } from '../src/data/signs'
import { PHRASES } from '../src/data/talk'
import { Dictionary, SignPage } from '../src/screens/Dictionary'
import { ExerciseView } from '../src/screens/Exercises'
import { Game } from '../src/screens/Games'
import { IdiomPage } from '../src/screens/IdiomPage'
import { Learn } from '../src/screens/Learn'
import { LiveTalk } from '../src/screens/LiveTalk'
import { MirrorPage } from '../src/screens/Mirror'
import { GAMES, Practice } from '../src/screens/Practice'
import { SayPage, SceneRoute, Talk } from '../src/screens/Talk'
import { You } from '../src/screens/You'
import { SCENES } from '../src/data/talk'
import { STORIES } from '../src/data/stories'
import { set } from '../src/state/store'

// The camera makes its video element as soon as it loads.
vi.hoisted(() => {
  Object.assign(globalThis, { document: { createElement: () => ({ addEventListener() {}, setAttribute() {} }) }, location: { hash: '', origin: '', pathname: '/' } })
})

/** Draw it once. A page that throws leaves people with an empty screen. */
const draw = <P extends object>(C: FunctionComponent<P>, props: P) => expect(renderToString(createElement(C, props)).length).toBeGreaterThan(50)

describe.each(AGES.map((a) => a.id))('every page for %s', (age) => {
  const mine = lessonsFor(age)
  it('opens the main pages, for a new learner and halfway', () => {
    for (const done of [0, 1, Math.floor(mine.length / 2), mine.length]) {
      set({ age, lessons: Object.fromEntries(mine.slice(0, done).map((l) => [l.id, { stars: 2, at: 1 }])) })
      ;[Learn, Talk, Practice, Dictionary, You, MirrorPage, LiveTalk].forEach((C) => draw(C, {}))
    }
  })
  it('opens the home page whichever lesson is next', () => {
    mine.forEach((_, n) => {
      set({ age, lessons: Object.fromEntries(mine.slice(0, n).map((l) => [l.id, { stars: 2, at: 1 }])) })
      draw(Learn, {})
    })
  }, 60_000)
  it('opens every game, story and conversation', () => {
    set({ age, lessons: {} })
    ;[...GAMES.map((g) => g.id), ...STORIES.map((s) => `story-${s.id}`), 'hello'].forEach((id) => draw(Game, { id }))
    SCENES.forEach((s) => draw(SceneRoute, { id: s.id }))
  })
  it('opens every step of every lesson', () => {
    set({ age, lessons: {} })
    mine.forEach((l) => buildLesson(l, 3).forEach((ex) => draw(ExerciseView, { ex, settle: () => {}, noCam: true, onNoCam: () => {}, next: () => {} } as never)))
  }, 60_000)
})

describe('single pages', () => {
  it('opens every sign, idiom and phrase', () => {
    SIGN_LIST.forEach((s) => draw(SignPage, { id: s.id }))
    ;[...IDIOMS, ...ENGLISH].forEach((x) => draw(IdiomPage, { id: x.id }))
    PHRASES.flatMap((p) => p.list).forEach((p) => draw(SayPage, { id: p.id }))
  })
  it('has a picture for every lesson', () => {
    ALL_LESSONS.forEach((l) => {
      expect(signsOf(l).length, l.id).toBeGreaterThan(0)
      expect(signsOf(l).filter((s) => !SIGNS[s]), l.id).toEqual([])
    })
  })
})
