import { Check, DownloadSimple, Trash, UploadSimple } from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { type Param, PARAM_NAME } from '../core/grade'
import { AGES, MODES } from '../data/ages'
import { lessonsFor } from '../data/paths'
import { castOf, dayBefore, dayKey, exportProfile, importProfile, resetProfile, set, streak, useProfile } from '../state/store'
import { Button, Choice, PART_ICON } from '../ui/bits'
import { Account } from '../ui/Account'
import { SignerView } from '../ui/SignerView'
import { StickerBook } from '../ui/Stickers'
import { sayNow, setSound } from '../ui/sound'

const TIP: Record<Param, string> = {
  shape: 'Check your handshape against the signer from the side before you start moving.',
  palm: 'Look at which way your palm faces. View the signer from behind to match it exactly.',
  place: 'Aim for the spot first, then move. A few centimetres can change the meaning.',
  move: 'Make movements a little bigger and slower than feels natural.',
  face: 'Exaggerate your eyebrows. It feels silly and looks right.',
}

const VOICE = { kids: 'Bright', teens: 'Young', adults: 'Warm', seniors: 'Low and slow' }

export function You() {
  const p = useProfile()
  const [said, setSaid] = useState('')
  const [sure, setSure] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const run = streak(p.days)
  const mine = lessonsFor(p.age)
  const done = mine.filter((l) => p.lessons[l.id]).length
  const signs = Object.values(p.memory).filter((m) => m.gap >= 1).length
  const strong = Object.values(p.memory).filter((m) => m.gap >= 14).length
  const today = p.days[dayKey()] ?? 0
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    return { key: dayBefore(6 - i), name: d.toLocaleDateString(undefined, { weekday: 'short' }), xp: p.days[dayBefore(6 - i)] ?? 0 }
  })
  const top = Math.max(p.goal, ...week.map((d) => d.xp))
  const parts = (Object.entries(p.parts) as [Param, { ok: number; fix: number }][]).filter(([, v]) => v.ok + v.fix > 0)
    .map(([k, v]) => ({ k, rate: v.ok / (v.ok + v.fix), n: v.ok + v.fix })).sort((a, b) => a.rate - b.rate)
  const save = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([exportProfile()], { type: 'application/json' }))
    a.download = 'asl-studio-progress.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    setSaid('Saved to your downloads.')
  }
  return (
    <div className="page you">
      <section className="you-top">
        <h1>{done ? (signs ? `You know ${signs} ${signs === 1 ? 'sign' : 'signs'}` : 'You have started') : 'Your progress shows up here'}</h1>
        <p className="lede">
          {done
            ? `${done} of ${mine.length} lessons done, ${p.xp} XP${strong ? `, and ${strong} signs in long-term memory` : ''}. ${run > 1 ? `You have practised ${run} days in a row.` : ''}`
            : 'Finish your first lesson and come back.'}
        </p>
      </section>

      <section aria-labelledby="week">
        <h2 id="week">This week</h2>
        <p>{today >= p.goal ? `${today} XP today. Goal reached.` : `${today} of ${p.goal} XP today.`}</p>
        <ol className="week">
          {week.map((d, i) => (
            <li key={d.key} data-today={i === 6 || undefined} data-goal={d.xp >= p.goal || undefined}>
              <span className="week-xp">{d.xp || ''}</span>
              <span className="week-bar" aria-hidden><i style={{ transform: `scaleY(${d.xp / top})` }} /></span>
              <span>{i === 6 ? 'Today' : d.name}</span>
              <span className="sr">{d.xp} XP</span>
            </li>
          ))}
        </ol>
        <Choice label="Daily goal" value={p.goal} onChange={(goal) => set({ goal })} options={[{ value: 20, label: 'Easy, 20 XP' }, { value: 30, label: 'Steady, 30 XP' }, { value: 60, label: 'Serious, 60 XP' }]} />
      </section>

      <section aria-labelledby="stickers">
        <h2 id="stickers">Your stickers</h2>
        <StickerBook />
      </section>

      <section aria-labelledby="coach">
        <h2 id="coach">What your coach sees</h2>
        {parts.length ? (
          <>
            <p>{TIP[parts[0].k]}</p>
            <ul className="meters">
              {parts.map(({ k, rate }) => {
                const I = PART_ICON[k]
                return <li key={k}><span><I size={20} weight="bold" aria-hidden />{PARAM_NAME[k]}</span><i aria-hidden><b style={{ transform: `scaleX(${rate})` }} /></i><em>{Math.round(rate * 100)}%</em></li>
              })}
            </ul>
          </>
        ) : <p>Sign to the camera in a lesson, and you will see here which parts of your signing are strongest and what to work on.</p>}
      </section>

      <section aria-labelledby="set" className="settings">
        <h2 id="set">Settings</h2>
        <div className="set">
          <h3>Who is learning</h3>
          <Choice label="Who is learning" value={p.age} onChange={(age) => set({ age })} options={AGES.map((a) => ({ value: a.id, label: `${a.name}, ${a.span}` }))} />
          <p>{MODES[p.age].gives} Your progress stays when you switch.</p>
        </div>
        <Account />
        <div className="set">
          <h3>I sign with my</h3>
          <Choice label="I sign with my" value={p.leftHanded ? 'left' : 'right'} onChange={(v) => set({ leftHanded: v === 'left' })} options={[{ value: 'left', label: 'Left hand' }, { value: 'right', label: 'Right hand' }]} />
        </div>
        <div className="set">
          <h3>Hands I have free</h3>
          <Choice label="Hands I have free" value={p.oneHand ? 'one' : 'both'} onChange={(v) => set({ oneHand: v === 'one' })} options={[{ value: 'both', label: 'Both hands' }, { value: 'one', label: 'One hand' }]} />
          <p>Pick one hand if you hold your phone or only use one. Signers do this every day, and the coach then checks only that hand.</p>
        </div>
        <div className="set">
          <h3>Camera coach</h3>
          <Choice label="Camera coach" value={p.camera === 'on' ? 'on' : 'off'} onChange={(v) => set({ camera: v === 'on' ? 'on' : 'off' })} options={[{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]} />
          <p>The video is read on this device and never recorded or sent.</p>
        </div>
        <div className="set">
          <h3>Your own picture</h3>
          <Choice label="Your own picture" value={p.mirror} onChange={(mirror) => set({ mirror })} options={[{ value: 'small', label: 'Small' }, { value: 'big', label: 'Big' }, { value: 'hidden', label: 'Hidden' }]} />
          <p>Shows you beside the signer in every exercise while the camera is on.</p>
        </div>
        <div className="set">
          <h3>Signing speed</h3>
          <Choice label="Signing speed" value={p.speed} onChange={(speed) => set({ speed })} options={[{ value: 0.7, label: 'Relaxed' }, { value: 1, label: 'Normal' }, { value: 1.3, label: 'Fast' }]} />
        </div>
        <div className="set">
          <h3>Sound</h3>
          <Choice label="Sound" value={p.sound} onChange={setSound} options={[{ value: 'off', label: 'Off' }, { value: 'words', label: 'Spoken words' }, { value: 'all', label: 'Words and tones' }]} />
          <p>
            ASL is a silent language and many Deaf teachers keep voices off in class, so the studio starts silent and works fully that way.
            Switch sound on to hear the English word while you watch a sign.
          </p>
          {p.sound !== 'off' && (
            <>
              <Choice label="Voice" value={p.voice} onChange={(voice) => (set({ voice }), sayNow('Hello'))} options={[{ value: 'match', label: `Same as mode (${MODES[p.age].name})` }, ...AGES.map((a) => ({ value: a.id, label: VOICE[a.id] }))]} />
              <p>The lowest voice is often the easiest one if your hearing has changed.</p>
            </>
          )}
          {p.sound !== 'off' && (
            <div className="row">
              <Choice label="Coach's hints" value={p.hints ? 'say' : 'show'} onChange={(v) => set({ hints: v === 'say' })} options={[{ value: 'show', label: 'Show hints' }, { value: 'say', label: 'Say hints too' }]} />
              <Button kind="soft" onClick={() => sayNow('Move your hand up to your chin')}>Hear an example</Button>
            </div>
          )}
        </div>
        <div className="set">
          <h3>Your signer</h3>
          <div className="cast" role="group" aria-label="Your signer">
            {castOf(p.age).map((c, i) => (
              <button type="button" key={c.name} aria-pressed={p.signer === i} aria-label={c.name} onClick={() => set({ signer: i })}>
                <Portrait who={i} />
              </button>
            ))}
            <button type="button" className="cast-mix" aria-pressed={p.signer === 'mix'} onClick={() => set({ signer: 'mix' })}>Everyone in turn</button>
          </div>
        </div>
        <div className="set">
          <h3>Your data</h3>
          <p>Save a copy of your progress as a file, or load one from another device.</p>
          <div className="row">
            <Button kind="soft" icon={DownloadSimple} onClick={save}>Save a copy</Button>
            <Button kind="soft" icon={UploadSimple} onClick={() => file.current?.click()}>Load a copy</Button>
            {sure
              ? <><Button kind="soft" icon={Trash} onClick={() => (resetProfile(), setSure(false), setSaid('Everything is erased. Fresh start.'))}>Erase everything</Button><Button kind="plain" onClick={() => setSure(false)}>Keep my progress</Button></>
              : <Button kind="plain" icon={Trash} onClick={() => setSure(true)}>Erase progress</Button>}
          </div>
          <input
            ref={file} type="file" accept="application/json" hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) setSaid(importProfile(await f.text()) ? 'Progress loaded.' : 'That file is not an ASL Studio copy. Nothing was changed.')
            }}
          />
          <p role="status" className="set-said">{said && <><Check size={18} weight="bold" aria-hidden />{said}</>}</p>
        </div>
      </section>
    </div>
  )
}

/** Shows a member of the cast whatever the current choice is. */
function Portrait({ who }: { who: number }) {
  return <SignerView who={who} framing="face" play="still" label="" fixed />
}
