import { BookOpen, ChartBar, ChatsCircle, GameController, GraduationCap } from '@phosphor-icons/react'
import { Component, lazy, type ReactNode, Suspense, useEffect, useState } from 'react'
import { ALL_LESSONS, lessonsFor, pathFor } from './data/paths'
import { buildLesson } from './data/exercises'
import { SIGNS, word } from './data/signs'
import { Learn } from './screens/Learn'
import { startCloud } from './state/cloud'
import { canSave, get, set, useProfile } from './state/store'
import { numbers, tell } from './state/visits'
import { useRoute } from './ui/route'
import { finished } from './ui/Stickers'

const lessonPage = () => import('./screens/Lesson')
const Player = lazy(() => lessonPage().then((m) => ({ default: m.Player })))
const Practice = lazy(() => import('./screens/Practice').then((m) => ({ default: m.Practice })))
const Game = lazy(() => import('./screens/Games').then((m) => ({ default: m.Game })))
const Dictionary = lazy(() => import('./screens/Dictionary').then((m) => ({ default: m.Dictionary })))
const SignPage = lazy(() => import('./screens/Dictionary').then((m) => ({ default: m.SignPage })))
const MirrorPage = lazy(() => import('./screens/Mirror').then((m) => ({ default: m.MirrorPage })))
const Talk = lazy(() => import('./screens/Talk').then((m) => ({ default: m.Talk })))
const SceneRoute = lazy(() => import('./screens/Talk').then((m) => ({ default: m.SceneRoute })))
const SayPage = lazy(() => import('./screens/Talk').then((m) => ({ default: m.SayPage })))
const LiveTalk = lazy(() => import('./screens/LiveTalk').then((m) => ({ default: m.LiveTalk })))
const IdiomPage = lazy(() => import('./screens/IdiomPage').then((m) => ({ default: m.IdiomPage })))
const Welcome = lazy(() => import('./screens/Welcome').then((m) => ({ default: m.Welcome })))
const Privacy = lazy(() => import('./screens/Privacy').then((m) => ({ default: m.Privacy })))
const You = lazy(() => import('./screens/You').then((m) => ({ default: m.You })))

const ISSUES = 'https://github.com/mevan101/ASL-Studio/issues'
const TABS = [
  { path: '', label: 'Learn', icon: GraduationCap },
  { path: 'talk', label: 'Talk', icon: ChatsCircle },
  { path: 'practice', label: 'Practice', icon: GameController },
  { path: 'dictionary', label: 'Dictionary', icon: BookOpen },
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

/** One broken page must never take the whole studio down with it. */
class Safe extends Component<{ at: string; children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError = () => ({ broken: true })
  componentDidUpdate(was: { at: string }) {
    if (this.state.broken && was.at !== this.props.at) this.setState({ broken: false })
  }
  render() {
    if (!this.state.broken) return this.props.children
    return (
      <div className="loading" role="alert">
        <h1>Something went wrong on this page</h1>
        <p>Your progress is safe. <a href="#/dictionary">Open the dictionary</a>, or <a href="" onClick={(e) => (e.preventDefault(), location.reload())}>load this page again</a>.</p>
      </div>
    )
  }
}

export function App() {
  const [page, id] = useRoute()
  // Counts the visit wherever somebody starts. No counter, no problem.
  useEffect(() => void numbers().catch(() => {}), [])
  useEffect(startCloud, [])
  return <Safe at={`${page}/${id}`}><Pages /></Safe>
}

function Pages() {
  const [page = '', id = ''] = useRoute()
  const { age } = useProfile()
  // Text size and a few spacings follow the age mode.
  useEffect(() => {
    document.documentElement.dataset.age = age
  }, [age])
  // Fetch the lesson page while people read this one, so that starting is instant.
  useEffect(() => {
    const t = setTimeout(() => void lessonPage().catch(() => {}), 1500)
    return () => clearTimeout(t)
  }, [])
  // The same for the camera, for those who use it.
  const { camera } = useProfile()
  useEffect(() => {
    if (camera !== 'on') return
    const t = setTimeout(() => void import('./vision/eyes').then((m) => m.fetchAhead()).catch(() => {}), 3000)
    return () => clearTimeout(t)
  }, [camera])
  useEffect(() => {
    scrollTo(0, 0)
    // Each game names its own page.
    if (page === 'play' && id) return
    const lesson = ALL_LESSONS.find((l) => l.id === id)
    const name = page === 'lesson' ? lesson?.title : page === 'dictionary' && SIGNS[id] ? word(SIGNS[id]) : page === 'welcome' ? 'Welcome' : page === 'privacy' ? 'Privacy' : TABS.find((t) => t.path === page)?.label
    document.title = page && name ? `${name} · ASL Studio` : 'ASL Studio: learn American Sign Language by signing'
  }, [page, id])

  if (page === 'lesson') {
    if (ALL_LESSONS.some((l) => l.id === id)) return <Suspense fallback={<Loading />}><LessonRoute key={id} id={id} /></Suspense>
  }
  if (page === 'talk' && id && id !== 'live') return <Suspense fallback={<Loading />}><SceneRoute key={id} id={id} /></Suspense>
  if (page === 'play' && id) return <Suspense fallback={<Loading />}><Game key={id} id={id} /></Suspense>

  if (page === 'welcome') return <Suspense fallback={<Loading />}><Welcome /></Suspense>

  const tab = page === 'mirror' ? 'practice' : page === 'say' || page === 'idiom' ? 'talk' : page
  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={(e) => (e.preventDefault(), document.getElementById('main')?.focus())}>Skip to content</a>
      <header className="top">
        <Logo />
        <nav aria-label="Main">
          {TABS.map((t) => (
            <a key={t.path} href={`#/${t.path}`} aria-current={tab === t.path ? 'page' : undefined}>
              <t.icon size={24} weight={tab === t.path ? 'fill' : 'bold'} aria-hidden />
              {t.label}
            </a>
          ))}
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<Loading />}>
          {page === 'practice' ? <Practice />
            : page === 'dictionary' ? (SIGNS[id] ? <SignPage key={id} id={id} /> : <Dictionary />)
            : page === 'talk' ? (id ? <LiveTalk /> : <Talk />)
            : page === 'say' ? <SayPage key={id} id={id} />
            : page === 'idiom' ? <IdiomPage key={id} id={id} />
            : page === 'mirror' ? <MirrorPage />
            : page === 'you' ? <You />
            : page === 'privacy' ? <Privacy />
            : <Learn />}
        </Suspense>
      </main>
      <Visits />
      {!canSave && <p className="toast" role="status">This browser is not letting us save, so your progress will be lost when you close the tab.</p>}
    </div>
  )
}
/** Very small, at the very bottom. Stays away when the counter does not answer. */
function Visits() {
  const [text, setText] = useState('')
  useEffect(() => void numbers().then((n) => setText(tell(n))).catch(() => {}), [])
  return (
    <footer className="visits">
      <p>{text && <span title="Counted without names or cookies">{text} · </span>}<a href="#/privacy">Privacy</a> · <a href={`${ISSUES}/new`} target="_blank" rel="noreferrer">Tell us what is wrong</a></p>
    </footer>
  )
}
const Loading = () => <div className="loading" role="status">Setting up the studio</div>

function LessonRoute({ id }: { id: string }) {
  const { age } = useProfile()
  const mine = lessonsFor(age)
  const l = ALL_LESSONS.find((x) => x.id === id)!
  return (
    <Player
      exercises={useLesson(l)} title={l.title} paper={l.unit.paper} cast={Math.max(0, pathFor(age).indexOf(l.unit))}
      onFinish={(s) => {
        const old = get().lessons[l.id]?.stars ?? 0
        const had = finished(l.unit, get().lessons)
        set((p) => ({ started: true, lessons: { ...p.lessons, [l.id]: { stars: Math.max(old, s.stars) as 1 | 2 | 3, at: Date.now() } } }))
        const at = mine.findIndex((x) => x.id === id)
        const next = at < 0 ? undefined : mine[at + 1]
        return { sticker: !had && finished(l.unit, get().lessons) ? l.unit : undefined, next: next && { label: 'Next lesson', path: `lesson/${next.id}` } }
      }}
    />
  )
}
const made = new Map<string, ReturnType<typeof buildLesson>>()
/** Same questions while you are in a lesson, new ones next time. */
function useLesson(l: (typeof ALL_LESSONS)[number]) {
  const key = `${l.id}|${get().lessons[l.id]?.at ?? 0}`
  if (!made.has(key)) made.set(key, buildLesson(l, Date.now() % 1e9))
  return made.get(key)!
}
