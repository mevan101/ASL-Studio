import { Coach } from '../core/grade'
import { rivalsOf } from '../data/rivals'
import { SIGNS } from '../data/signs'
import { get, mode } from './store'

/** A coach for this sign, set up for this learner. */
export const coachFor = (id: string) => {
  const { leftHanded, oneHand } = get()
  return new Coach(SIGNS[id], leftHanded, mode().ease, oneHand, rivalsOf(id))
}
