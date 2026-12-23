import { ArrowsClockwise, VideoCamera } from '@phosphor-icons/react'
import { dueSigns, useProfile } from '../state/store'
import { Button } from '../ui/bits'
import { go } from '../ui/route'
import { SignerView } from '../ui/SignerView'
import type { Paper } from '../data/course'

export const GAMES: { id: string; name: string; how: string; paper: Paper; signs: string[]; camera: 'needs' | 'can' | 'no'; unit: string; who: number; big?: boolean }[] = [
  { id: 'rush', name: 'Spelling Rush', how: 'Fingerspell as many words as you can in 60 seconds.', paper: 'turquoise', signs: ['letter_y', 'letter_v', 'letter_l', 'letter_c'], camera: 'needs', unit: 'words', who: 1, big: true },
  { id: 'catch', name: 'Catch the Sign', how: 'The signer gets faster with every right answer.', paper: 'coral', signs: ['thank_you'], camera: 'no', unit: 'signs', who: 3 },
  { id: 'copycat', name: 'Copycat', how: 'Repeat the signs in order. The line grows by one each round.', paper: 'pink', signs: ['like'], camera: 'can', unit: 'in a row', who: 2 },
  { id: 'reader', name: 'Quick Reader', how: 'Read fingerspelled names at rising speed.', paper: 'sky', signs: ['letter_r'], camera: 'no', unit: 'words', who: 4 },
  { id: 'brows', name: 'Question Face', how: 'Ask each question with nothing but your eyebrows.', paper: 'leaf', signs: ['why'], camera: 'can', unit: '', who: 0 },
]

export function Practice() {
  const p = useProfile()
  const due = dueSigns(p)
  const known = Object.keys(p.memory).length
  return (
    <div className="page">
      <section className="review">
        <div>
          <h1>{due.length ? `${due.length} ${due.length === 1 ? 'sign is' : 'signs are'} ready for review` : 'Practice'}</h1>
          <p className="lede">
            {due.length ? 'A quick look now, just before you would forget them, makes them stick.'
              : known ? 'Nothing to review right now. Play a game instead.' : 'Pick a game and play. Signs you learn in lessons come back here for review.'}
          </p>
        </div>
        {due.length > 0 && <Button icon={ArrowsClockwise} className="btn-big" onClick={() => go('play/review')}>Start review</Button>}
      </section>
      <ul className="games">
        {GAMES.map((g) => (
          <li key={g.id} className={`paper-${g.paper} ${g.big ? 'game-big' : ''}`}>
            <a className="game" href={`#/play/${g.id}`}>
              <span className="game-text">
                <strong>{g.name}</strong>
                <span>{g.how}</span>
                <span className="game-meta">
                  {g.camera === 'needs' && <><VideoCamera size={18} weight="bold" aria-hidden /> Needs a camera</>}
                  {g.camera === 'can' && 'With or without a camera'}
                  {g.camera === 'no' && 'No camera needed'}
                  {p.best[g.id] ? <b>Best: {p.best[g.id]} {g.unit}</b> : null}
                </span>
              </span>
              <SignerView signs={g.signs} who={g.who} play={g.big ? 'loop' : 'still'} label="" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
