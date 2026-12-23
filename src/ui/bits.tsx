import {
  ArrowsOutCardinal, Crosshair, HandFist, HandPalm, type Icon, Smiley, Star,
} from '@phosphor-icons/react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { Param } from '../core/grade'

export function Button({ kind = 'main', icon: I, children, className = '', ...rest }: {
  kind?: 'main' | 'soft' | 'plain'
  icon?: Icon
  children: ReactNode
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`btn btn-${kind} ${className}`} {...rest}>
      {I && <I weight="bold" size={20} aria-hidden />}
      {children}
    </button>
  )
}

/** A row of choices where exactly one is on. */
export function Choice<T extends string | number>({ label, value, options, onChange }: {
  label: string
  value: T
  options: { value: T; label: string; icon?: Icon }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={o.value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.icon && <o.icon size={18} weight="bold" aria-hidden />}
          {o.label}
        </button>
      ))}
    </div>
  )
}

export const PART_ICON: Record<Param, Icon> = {
  shape: HandFist, palm: HandPalm, place: Crosshair, move: ArrowsOutCardinal, face: Smiley,
}

export const Stars = ({ n }: { n: number }) => (
  <span className="stars" role="img" aria-label={`${n} of 3 stars`}>
    {[1, 2, 3].map((i) => <Star key={i} size={16} weight={i <= n ? 'fill' : 'regular'} aria-hidden />)}
  </span>
)

export const buzz = (ms: number | number[]) => {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* not every browser allows it */
  }
}
