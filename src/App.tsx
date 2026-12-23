import { BookOpen, ChartBar, GameController, GraduationCap, VideoCamera } from '@phosphor-icons/react'
import { lazy, Suspense, useEffect } from 'react'
import { COURSE, LESSONS } from './data/course'
import { buildLesson } from './data/exercises'
import { SIGNS, word } from './data/signs'
import { Learn } from './screens/Learn'
import { canSave, get, set, useProfile } from './state/store'
import { useRoute } from './ui/route'

const Player = lazy(() => import('./screens/Lesson').then((m) => ({ default: m.Player })))
const Practice = lazy(() => import('./screens/Practice').then((m) => ({ default: m.Practice })))
const Game = lazy(() => import('./screens/Games').then((m) => ({ default: m.Game })))
const Dictionary = lazy(() => import('./screens/Dictionary').then((m) => ({ default: m.Dictionary })))
const SignPage = lazy(() => import('./screens/Dictionary').then((m) => ({ default: m.SignPage })))
const MirrorPage = lazy(() => import('./screens/Mirror').then((m) => ({ default: m.MirrorPage })))
const You = lazy(() => import('./screens/You').then((m) => ({ default: m.You })))

const TABS = [
  { path: '', label: 'Learn', icon: GraduationCap },
  { path: 'practice', label: 'Practice', icon: GameController },
  { path: 'dictionary', label: 'Dictionary', icon: BookOpen },
  { path: 'mirror', label: 'Mirror', icon: VideoCamera },
  { path: 'you', label: 'You', icon: ChartBar },
]

export function Logo() {
  return (
    <a className="logo" href="#/">
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={36} height={36} />
      ASL Studio
    </a>
  )
}

export function App() {
  const [page = '', id = ''] = useRoute()
  useProfile()
  useEffect(() => {
    scrollTo(0, 0)
    const lesson = LESSONS.find((l) => l.id === id)
    const name = page === 'lesson' ? lesson?.title : page === 'dictionary' && SIGNS[id] ? word(SIGNS[id]) : TABS.find((t) => t.path === page)?.label
    document.title = page && name ? `${name} · ASL Studio` : 'ASL Studio: learn American Sign Language by signing'
  }, [page, id])

  if (page === 'lesson') {
    const i = LESSONS.findIndex((l) => l.id === id)
    if (i >= 0) return <Suspense fallback={<Loading />}><LessonRoute key={id} index={i} /></Suspense>
  }
  if (page === 'play' && id) return <Suspense fallback={<Loading />}><Game key={id} id={id} /></Suspense>

  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={(e) => (e.preventDefault(), document.getElementById('main')?.focus())}>Skip to content</a>
      <header className="top">
        <Logo />
        <nav aria-label="Main">
          {TABS.map((t) => (
            <a key={t.path} href={`#/${t.path}`} aria-current={page === t.path ? 'page' : undefined}>
              <t.icon size={24} weight={page === t.path ? 'fill' : 'bold'} aria-hidden />
              {t.label}
            </a>
          ))}
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<Loading />}>
          {page === 'practice' ? <Practice />
            : page === 'dictionary' ? (SIGNS[id] ? <SignPage key={id} id={id} /> : <Dictionary />)
            : page === 'mirror' ? <MirrorPage />
            : page === 'you' ? <You />
            : <Learn />}
        </Suspense>
      </main>
      {!canSave && <p className="toast" role="status">This browser is not letting us save, so your progress will be lost when you close the tab.</p>}
    </div>
  )
}
const Loading = () => <div className="loading" role="status">Setting up the studio</div>

function LessonRoute({ index }: { index: number }) {
  const l = LESSONS[index]
  return (
    <Player
      exercises={useLesson(index)} title={l.title} paper={l.unit.paper} cast={COURSE.indexOf(l.unit)}
      onFinish={(s) => {
        const old = get().lessons[l.id]?.stars ?? 0
        set((p) => ({ started: true, lessons: { ...p.lessons, [l.id]: { stars: Math.max(old, s.stars) as 1 | 2 | 3, at: Date.now() } } }))
        const next = LESSONS[index + 1]
        return { next: next && { label: 'Next lesson', path: `lesson/${next.id}` } }
      }}
    />
  )
}
const made = new Map<string, ReturnType<typeof buildLesson>>()
/** Same questions while you are in a lesson, new ones next time. */
function useLesson(index: number) {
  const l = LESSONS[index]
  const key = `${l.id}|${get().lessons[l.id]?.at ?? 0}`
  if (!made.has(key)) made.set(key, buildLesson(l, Date.now() % 1e9))
  return made.get(key)!
}
