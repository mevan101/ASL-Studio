import { ArrowLeft, HandPalm, HandWaving, SpeakerHigh, SpeakerSlash, VideoCamera, VideoCameraSlash, X } from '@phosphor-icons/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { Paper } from '../data/course'
import { lessonsFor } from '../data/paths'
import { mode, set, useProfile } from '../state/store'
import { Ages } from '../ui/Ages'
import { Button } from '../ui/bits'
import { go } from '../ui/route'
import { SignerView } from '../ui/SignerView'
import { hush, setSound } from '../ui/sound'

interface Step { title: string; text: string; sign: string; paper: Paper; body: (next: () => void) => ReactNode }

/** A minute to set things up, led by the signer. Every question has a safe default and can be changed later. */
export function Welcome() {
  const p = useProfile()
  const kids = p.age === 'kids'
  const [at, setAt] = useState(0)
  const top = useRef<HTMLHeadingElement>(null)
  const leave = (path: string) => {
    set({ started: true })
    go(path)
  }
  const steps: Step[] = [
    {
      title: 'Hello! Wave back', text: 'That is your first sign. Touch your fingertips near your temple and move your hand out, like a small salute.', sign: 'hello', paper: 'marigold',
      body: (next) => <Button icon={HandWaving} className="btn-big" onClick={next}>I waved</Button>,
    },
    {
      title: 'Who is learning?', text: `${mode().gives} You can switch at any time.`, sign: 'friend', paper: 'turquoise',
      body: (next) => <><Ages legend="Who is learning?" hide /><Button className="btn-big" onClick={next}>That is me</Button></>,
    },
    {
      title: 'Which hand do you write with?', text: 'It becomes the hand that leads when you sign, and your signer will match it.', sign: 'write', paper: 'sky',
      body: (next) => (
        <div className="picks">
          {([true, false] as const).map((left) => (
            <button type="button" key={String(left)} aria-pressed={p.started || at > 2 ? p.leftHanded === left : undefined} onClick={() => (set({ leftHanded: left }), next())}>
              <HandPalm size={56} weight="fill" aria-hidden style={{ transform: left ? undefined : 'scaleX(-1)' }} />{left ? 'Left hand' : 'Right hand'}
            </button>
          ))}
        </div>
      ),
    },
    {
      title: 'Shall the camera help?', text: `${kids ? 'Ask a grown-up first. ' : ''}You see yourself next to the signer, and a coach tells you what to fix. The picture stays on this device. Everything works without it too.`, sign: 'see', paper: 'leaf',
      body: (next) => (
        <div className="picks">
          <button type="button" onClick={() => (set({ camera: 'ask' }), next())}><VideoCamera size={56} weight="fill" aria-hidden />Yes, with camera</button>
          <button type="button" onClick={() => (set({ camera: 'off' }), next())}><VideoCameraSlash size={56} weight="fill" aria-hidden />No camera</button>
        </div>
      ),
    },
    {
      title: 'Do you want to hear English?', text: 'ASL is silent, and signing without sound trains your eyes. If you like, a voice can say what each sign means after you answer.', sign: 'talk', paper: 'pink',
      body: (next) => (
        <div className="picks">
          <button type="button" onClick={() => (setSound('off'), next())}><SpeakerSlash size={56} weight="fill" aria-hidden />Keep it silent</button>
          <button type="button" onClick={() => (setSound('all'), next())}><SpeakerHigh size={56} weight="fill" aria-hidden />Say the words</button>
        </div>
      ),
    },
    {
      title: 'You are ready', text: kids ? 'Your first lesson is short. Have fun!' : 'The first lesson takes about three minutes. Come back whenever you like. Nothing is lost if you miss a day.', sign: 'excited', paper: 'coral',
      body: () => <div className="row"><Button className="btn-big" onClick={() => leave(`lesson/${lessonsFor(p.age)[0].id}`)}>Start my first lesson</Button><Button kind="soft" className="btn-big" onClick={() => leave('')}>Look around first</Button></div>,
    },
  ]
  const s = steps[at]
  useEffect(() => hush, [])
  useEffect(() => top.current?.focus({ preventScroll: true }), [at])
  return (
    <div className={`player welcome paper-${s.paper}`}>
      <header className="player-top">
        <a className="icon-btn" href="#/" aria-label="Skip this"><X size={24} weight="bold" /></a>
        <div className="progress" role="progressbar" aria-label="Setting up" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={at}><span style={{ transform: `scaleX(${(at + 0.5) / steps.length})` }} /></div>
        <button type="button" className="icon-btn" disabled={!at} aria-label="Back" onClick={() => setAt(at - 1)}><ArrowLeft size={24} weight="bold" /></button>
      </header>
      <main className="player-main">
        <div className="welcome-in">
          <div className="welcome-signer" key={`${at}${p.age}`}><SignerView signs={[s.sign]} who={at} label={`The signer, signing ${s.sign}`} /></div>
          <div className="welcome-text" key={at}>
            <h1 ref={top} tabIndex={-1}>{s.title}</h1>
            <p className="lede">{s.text}</p>
            {s.body(() => setAt(at + 1))}
          </div>
        </div>
      </main>
    </div>
  )
}
