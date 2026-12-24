/**
 * The picture people see when somebody shares the site. Run `npm run dev`, open
 * /social.html and save the card at 1200 x 630 as public/social.jpg. Headline and middle
 * signer sit inside the centre square, because some apps crop to it.
 */
import '@fontsource-variable/gabarito'
import '../src/styles.css'
import { createRoot } from 'react-dom/client'
import type { Age } from '../src/data/ages'
import { SignerView } from '../src/ui/SignerView'

const CAST: [age: Age, who: number, sign: string, x: number, size: number][] = [
  ['kids', 0, 'hello', 20, 330],
  ['seniors', 1, 'good', 850, 370],
  ['teens', 3, 'fine', 205, 380],
  ['adults', 3, 'love', 640, 390],
  ['adults', 2, 'i_love_you', 402, 396],
]
const css = `
body { width: 1200px; height: 630px; overflow: hidden; }
.card { position: relative; width: 1200px; height: 630px; overflow: hidden; background: linear-gradient(var(--paper) 58%, var(--paper-lit) 84%, var(--paper-low)); text-align: center; }
.card header { position: absolute; left: 48px; top: 40px; display: flex; align-items: center; gap: 4px; font: 700 34px/1 var(--display); }
.card h1 { padding-top: 36px; font-size: 100px; line-height: 0.96; letter-spacing: -0.02em; }
.card canvas { position: absolute; bottom: 0; }
`
createRoot(document.getElementById('root')!).render(
  <div className="card paper-marigold">
    <style>{css}</style>
    <header><img src="/favicon.svg" alt="" width={52} height={52} />ASL Studio</header>
    <h1>Learn ASL<br />by signing it</h1>
    {CAST.map(([age, who, sign, x, size]) => (
      <span key={x} style={{ position: 'absolute', left: x, bottom: 0, width: size, height: size }}>
        <SignerView age={age} who={who} fixed signs={[sign]} play="still" yaw={0} label="" />
      </span>
    ))}
  </div>,
)
