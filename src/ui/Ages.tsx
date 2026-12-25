import { AGES } from '../data/ages'
import { set, useProfile } from '../state/store'
import { SignerView } from './SignerView'

/** Pick an age mode by its people. A choice, never a gate. */
export function Ages({ legend, hide }: { legend: string; hide?: boolean }) {
  const { age } = useProfile()
  return (
    <fieldset className="ages">
      <legend className={hide ? 'sr' : undefined}>{legend}</legend>
      {AGES.map((a) => (
        <label key={a.id} className="age">
          <input type="radio" name="age" className="sr" checked={age === a.id} onChange={() => set({ age: a.id, signer: 'mix' })} />
          <span className="age-face"><SignerView age={a.id} who={0} fixed framing="face" play="still" label="" /></span>
          <b>{a.name}</b><span>{a.span}</span>
        </label>
      ))}
    </fieldset>
  )
}
