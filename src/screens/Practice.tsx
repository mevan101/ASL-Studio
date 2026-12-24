import { ArrowsClockwise, VideoCamera } from '@phosphor-icons/react'
import { dueSigns, useMode, useProfile } from '../state/store'
import { Button } from '../ui/bits'
import { go } from '../ui/route'
import { SignerView } from '../ui/SignerView'
import type { Paper } from '../data/course'

export const GAMES: { id: string; name: string; how: string; paper: Paper; signs: string[]; camera: 'needs' | 'can' | 'no'; unit: string; who: number }[] = [
  { id: 'parade', name: 'Animal Parade', how: 'Sign an animal and it joins the parade.', paper: 'leaf', signs: ['elephant'], camera: 'can', unit: 'animals', who: 0 },
  { id: 'daily', name: 'Daily Five', how: 'The same five signs for everyone today. Sign them from memory, or peek.', paper: 'marigold', signs: ['good'], camera: 'can', unit: 'of 5', who: 1 },
  { id: 'warmup', name: 'Hand warm-up', how: 'Eight easy shapes to loosen your fingers. As slow as you like.', paper: 'sky', signs: ['fine'], camera: 'can', unit: '', who: 2 },
  { id: 'rush', name: 'Spelling Rush', how: 'Fingerspell as many words as you can in 60 seconds.', paper: 'turquoise', signs: ['letter_y', 'letter_v', 'letter_l', 'letter_c'], camera: 'needs', unit: 'words', who: 1 },
  { id: 'catch', name: 'Catch the Sign', how: 'The signer gets faster with every right answer.', paper: 'coral', signs: ['thank_you'], camera: 'no', unit: 'signs', who: 3 },
  { id: 'copycat', name: 'Copycat', how: 'Repeat the signs in order. The line grows by one each round.', paper: 'pink', signs: ['like'], camera: 'can', unit: 'in a row', who: 2 },
  { id: 'reader', name: 'Quick Reader', how: 'Read fingerspelled names at rising speed.', paper: 'sky', signs: ['letter_r'], camera: 'no', unit: 'words', who: 4 },
  { id: 'brows', name: 'Question Face', how: 'Ask each question with nothing but your eyebrows.', paper: 'leaf', signs: ['why'], camera: 'can', unit: '', who: 0 },
  { id: 'match', name: 'Match Up', how: 'Turn two cards. Find the sign and what it means.', paper: 'turquoise', signs: ['same'], camera: 'no', unit: 'pairs', who: 0 },
  { id: 'beat', name: 'Keep the Beat', how: 'They sign, you answer within four beats. You can see the beat, so sound is optional.', paper: 'pink', signs: ['music'], camera: 'can', unit: 'in time', who: 3 },
  { id: 'spot', name: 'Spot the Signer', how: 'Four people sign at once. Tap the one who is signing the word.', paper: 'marigold', signs: ['look'], camera: 'no', unit: 'spotted', who: 2 },
  { id: 'story', name: 'Story Time', how: 'Watch a tiny story, answer about it, then sign a line yourself.', paper: 'coral', signs: ['book'], camera: 'can', unit: 'told', who: 1 },
]

/** Without a clock, some games work differently. */
export const CALM: Record<string, string> = {
  catch: 'Ten signs. Pick what each one means, at your own pace.',
  match: 'Turn two cards. Find all the pairs, at your own pace.',
  spot: 'Ten rounds. Find who is signing the word, at your own pace.',
  reader: 'Ten fingerspelled names. Read them at your own pace.',
}

export function Practice() {
  const p = useProfile()
  const due = dueSigns(p)
  const { games, clock } = useMode()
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
        {games.map((id) => GAMES.find((g) => g.id === id)!).map((g, i) => (
          <li key={g.id} className={`paper-${g.paper} ${i === 0 ? 'game-big' : ''}`}>
            <a className="game" href={`#/play/${g.id}`}>
              <span className="game-text">
                <strong>{g.name}</strong>
                <span>{clock ? g.how : (CALM[g.id] ?? g.how)}</span>
                <span className="game-meta">
                  {g.camera === 'needs' && <><VideoCamera size={18} weight="bold" aria-hidden /> Needs a camera</>}
                  {g.camera === 'can' && 'With or without a camera'}
                  {g.camera === 'no' && 'No camera needed'}
                  {p.best[g.id] ? <b>Best: {p.best[g.id]} {g.unit}</b> : null}
                </span>
              </span>
              <SignerView signs={g.signs} who={g.who} play={i === 0 ? 'loop' : 'still'} label="" />
            </a>
          </li>
        ))}
        <li className="paper-turquoise">
          <a className="game" href="#/mirror">
            <span className="game-text"><strong>Mirror</strong><span>Hold up a hand and see which handshape it is.</span><span className="game-meta"><VideoCamera size={18} weight="bold" aria-hidden /> Needs a camera</span></span>
            <SignerView signs={['letter_y']} who={4} play="still" label="" />
          </a>
        </li>
      </ul>
    </div>
  )
}
