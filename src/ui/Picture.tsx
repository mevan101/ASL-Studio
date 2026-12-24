import {
  Baby, Bathtub, Bed, Bird, Bread, Butterfly, Cat, Cheese, CloudRain, Coffee, Cookie, Cow, Dog, Door, Drop, Egg, Fire, Fish, Flower, GameController,
  HandWaving, Heart, Horse, House, IceCream, type Icon, MoonStars, MusicNotes, Rabbit, Smiley, SmileyAngry, SmileySad, Sneaker, Snowflake, Star, Toilet, Tree, TShirt, Wind,
} from '@phosphor-icons/react'
import type { ReactNode } from 'react'

const ICONS: Record<string, Icon> = {
  dog: Dog, cat: Cat, bird: Bird, fish: Fish, horse: Horse, cow: Cow, rabbit: Rabbit, butterfly: Butterfly,
  cookie: Cookie, ice_cream: IceCream, egg: Egg, coffee: Coffee, bread: Bread, cheese: Cheese, water: Drop,
  house: House, home: House, bed: Bed, door: Door, night: MoonStars, bathroom: Toilet, clothes: TShirt, shoes: Sneaker, wash: Bathtub,
  star: Star, tree: Tree, flower: Flower, rain: CloudRain, snow: Snowflake, wind: Wind, fire: Fire,
  baby: Baby, happy: Smiley, sad: SmileySad, angry: SmileyAngry, love: Heart, hello: HandWaving, game: GameController, music: MusicNotes,
}
const Eyes = ({ y = 126, x = 32 }) => <><circle className="lit" cx={128 - x} cy={y} r="10" /><circle className="lit" cx={128 + x} cy={y} r="10" /></>
/** Drawn to sit beside the icon set, which has no zoo. */
const DRAWN: Record<string, ReactNode> = {
  bear: <><circle cx="68" cy="70" r="36" /><circle cx="188" cy="70" r="36" /><circle cx="128" cy="142" r="90" /><Eyes /><ellipse className="lit" cx="128" cy="176" rx="40" ry="32" /><ellipse cx="128" cy="164" rx="15" ry="11" /></>,
  mouse: <><circle cx="60" cy="78" r="50" /><circle cx="196" cy="78" r="50" /><path d="M56 138c0-46 32-72 72-72s72 26 72 72c0 44-42 92-72 92s-72-48-72-92Z" /><Eyes y={132} x={28} /><circle className="lit" cx="128" cy="204" r="13" /></>,
  pig: <><path d="M42 40c30-6 54 6 64 26L54 112C38 92 34 62 42 40ZM214 40c-30-6-54 6-64 26l52 46c16-20 20-50 12-72Z" /><circle cx="128" cy="142" r="90" /><Eyes y={118} x={40} /><ellipse className="lit" cx="128" cy="168" rx="44" ry="31" /><ellipse cx="112" cy="168" rx="8" ry="13" /><ellipse cx="144" cy="168" rx="8" ry="13" /></>,
  monkey: <><circle cx="36" cy="126" r="30" /><circle cx="220" cy="126" r="30" /><circle cx="128" cy="126" r="92" /><path className="lit" d="M128 92c14-18 58-16 58 22 0 14-6 22-10 28 8 40-20 62-48 62s-56-22-48-62c-4-6-10-14-10-28 0-38 44-40 58-22Z" /><circle cx="102" cy="122" r="11" /><circle cx="154" cy="122" r="11" /><path className="line" d="M100 166c16 16 40 16 56 0" /></>,
  elephant: <><path d="M80 52C36 30 8 70 14 118c4 36 34 58 62 44ZM176 52c44-22 72 18 66 66-4 36-34 58-62 44Z" /><circle cx="128" cy="100" r="66" /><path d="M100 140h56c-4 34-4 48 4 58 8 9 20 6 22-6l22 4c-2 28-30 44-58 34-38-14-44-52-46-90Z" /><Eyes y={98} x={30} /></>,
  duck: <><path d="M150 34c34 0 58 24 58 56 0 16-6 28-14 38 24 14 38 34 38 54 0 34-34 50-94 50-66 0-106-34-114-92 30 18 58 20 82 4-10-12-14-28-14-46 0-36 24-64 58-64Z" /><path d="M196 74c22-4 42 2 50 12-8 14-28 20-50 16Z" /><circle className="lit" cx="166" cy="80" r="10" /></>,
  turtle: <><path d="M24 160c0-56 40-96 88-96s88 40 88 96Z" /><circle cx="218" cy="134" r="28" /><path d="M40 172h40v26a14 14 0 0 1-14 14H54a14 14 0 0 1-14-14ZM140 172h40v26a14 14 0 0 1-14 14h-12a14 14 0 0 1-14-14Z" /><circle className="lit" cx="226" cy="128" r="7" /><path className="line lit-line" d="M80 160l14-44h36l14 44M94 116 78 88M130 116l16-28" /></>,
  apple: <><path d="M128 84c40-26 92-4 92 54 0 50-36 94-62 94-14 0-20-6-30-6s-16 6-30 6c-26 0-62-44-62-94 0-58 52-80 92-54Z" /><path d="M132 72c-4-30 14-52 46-54 2 32-16 52-46 54Z" /></>,
  banana: <path d="M184 22c10-4 22 0 26 10 34 92-22 192-134 200-22 2-42-6-54-20-6-8-2-18 8-20 80-12 130-62 146-150 1-9 2-17 8-20Z" />,
  candy: <><circle cx="128" cy="128" r="58" /><path d="M80 88 26 62c-10-4-18 6-12 16l24 50-24 50c-6 10 2 20 12 16l54-26ZM176 88l54-26c10-4 18 6 12 16l-24 50 24 50c6 10-2 20-12 16l-54-26Z" /><path className="line lit-line" d="M104 156c-8-40 40-60 52-28 8 20-22 30-26 10" /></>,
}
export const hasPicture = (sign: string) => !!(ICONS[sign] || DRAWN[sign])

/** A picture of what a sign means, for learners who do not read yet. */
export function Picture({ sign, size = 56 }: { sign: string; size?: number }) {
  const I = ICONS[sign]
  if (I) return <I size={size} weight="fill" aria-hidden />
  return DRAWN[sign] ? <svg className="drawn" viewBox="0 0 256 256" width={size} height={size} fill="currentColor" aria-hidden>{DRAWN[sign]}</svg> : null
}
