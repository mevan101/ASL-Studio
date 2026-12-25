import { useState } from 'react'

const PAPERS = ['marigold', 'turquoise', 'sky', 'coral', 'leaf', 'pink']
/** Offcuts of the studio's own paper, once, when a lesson is done. Nothing for people who prefer less motion. */
export function Confetti() {
  const [bits] = useState(() => Array.from({ length: 36 }, (_, i) => ({
    paper: PAPERS[i % PAPERS.length], left: Math.random() * 100, wait: Math.random() * 0.7, long: 2.2 + Math.random() * 1.6,
    drift: (Math.random() - 0.5) * 22, turn: 200 + Math.random() * 500, size: 12 + Math.random() * 16, round: i % 3 === 0,
  })))
  return (
    <div className="confetti" aria-hidden>
      {bits.map((b, i) => (
        <i key={i} className={`paper-${b.paper}`} style={{ left: `${b.left}%`, width: b.size, height: b.size * (b.round ? 1 : 0.62), borderRadius: b.round ? '50%' : 3, animationDelay: `${b.wait}s`, animationDuration: `${b.long}s`, '--drift': `${b.drift}vw`, '--turn': `${b.turn}deg` } as React.CSSProperties} />
      ))}
    </div>
  )
}
