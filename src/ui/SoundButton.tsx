import { SpeakerHigh, SpeakerSlash } from '@phosphor-icons/react'
import { useProfile } from '../state/store'
import { setSound } from './sound'

/** Sound on or off, always one tap away while you practise. Details live under You. */
export function SoundButton() {
  const on = useProfile().sound !== 'off'
  const I = on ? SpeakerHigh : SpeakerSlash
  return (
    <button type="button" className="icon-btn" aria-pressed={on} aria-label="Sound" title={on ? 'Sound is on' : 'Sound is off'} onClick={() => setSound(on ? 'off' : 'all')}>
      <I size={24} weight="bold" aria-hidden />
    </button>
  )
}
