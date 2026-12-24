import {
  Airplane, Baby, BaseballCap, Bathtub, Boat, BugBeetle, Confetti, Eyes as Look, FilmSlate, Gift, Moon, Sun, Train, Bed, Bird, Bread, Butterfly, Cat, Cheese, CloudRain, Coffee, Cookie, Cow, Dog, Door, Drop, Egg, Fire, Fish, Flower, GameController,
  HandWaving, Heart, Horse, House, IceCream, type Icon, MoonStars, MusicNotes, Rabbit, Smiley, SmileyAngry, SmileySad, Sneaker, Snowflake, Star, Toilet, Tree, TShirt, Wind,
} from '@phosphor-icons/react'
import type { ReactNode } from 'react'

const ICONS: Record<string, Icon> = {
  dog: Dog, cat: Cat, bird: Bird, fish: Fish, horse: Horse, cow: Cow, rabbit: Rabbit, butterfly: Butterfly,
  cookie: Cookie, ice_cream: IceCream, egg: Egg, coffee: Coffee, bread: Bread, cheese: Cheese, water: Drop,
  airplane: Airplane, boat: Boat, train: Train, gift: Gift, hat: BaseballCap, party: Confetti, movie: FilmSlate, sun: Sun, moon: Moon, bug: BugBeetle, look: Look,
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
  lion: <><path d="M128 14l24 22 32-8 10 31 32 8-6 33 24 22-22 24 8 33-32 10-8 32-34-6-28 23-28-23-34 6-8-32-32-10 8-33-22-24 24-22-6-33 32-8 10-31 32 8Z" /><circle className="lit" cx="128" cy="126" r="64" /><circle cx="104" cy="112" r="9" /><circle cx="152" cy="112" r="9" /><path d="M112 134h32l-16 18Z" /><path className="line" d="M128 150v8c-6 12-22 12-26 2M128 158c6 12 22 12 26 2" /></>,
  tiger: <><circle cx="66" cy="66" r="32" /><circle cx="190" cy="66" r="32" /><circle cx="128" cy="138" r="92" /><Eyes y={128} x={36} /><path className="lit" d="M128 46l12 40h-24ZM92 54l14 32-22-6ZM164 54l-14 32 22-6ZM38 124l36 14-37 8ZM218 124l-36 14 37 8ZM46 172l34-8-22 28ZM210 172l-34-8 22 28Z" /><path className="lit" d="M110 164h36l-18 20Z" /><path className="line lit-line" d="M128 184v10c-8 12-24 10-28 0M128 194c8 12 24 10 28 0" /></>,
  zebra: <><path d="M78 20l26 40h48l26-40 12 58c6 30 0 56-10 78l-10 54c-4 20-22 30-42 30s-38-10-42-30l-10-54c-10-22-16-48-10-78Z" /><path className="lit" d="M116 58h24l-12 46ZM68 84l34 16-32 10ZM188 84l-34 16 32 10ZM72 128l28 10-22 14ZM184 128l-28 10 22 14Z" /><Eyes y={128} x={26} /><path className="lit" d="M94 184h68l-6 26c-3 12-14 18-28 18s-25-6-28-18Z" /><circle cx="114" cy="204" r="6" /><circle cx="142" cy="204" r="6" /></>,
  giraffe: <><path d="M92 16a11 11 0 0 1 14 18l2 22h40l2-22a11 11 0 1 1 14 0l0 26 42-10c2 24-14 38-36 38l-8 62v90h-68v-90l-8-62c-22 0-38-14-36-38l42 10V34a11 11 0 0 1 0-18Z" /><Eyes y={92} x={22} /><ellipse className="lit" cx="128" cy="138" rx="28" ry="18" /><circle cx="118" cy="138" r="5" /><circle cx="138" cy="138" r="5" /><path className="lit" d="M102 176l22 4-6 20-18-4ZM136 192l22-8v24l-18 4ZM102 212l24 2-4 18-20 2Z" /></>,
  wolf: <><path d="M36 22l56 44h72l56-44 6 92 14 40-46 16-42 62c-12 14-36 14-48 0l-42-62-46-16 14-40Z" /><path className="lit" d="M84 116l32 16-24 6ZM172 116l-32 16 24 6Z" /><path className="lit" d="M108 196h40l-20 22Z" /></>,
  owl: <><path d="M40 24c26 6 44 14 56 24h64c12-10 30-18 56-24l-8 58v72c0 48-36 82-80 82s-80-34-80-82V82Z" /><circle className="lit" cx="92" cy="104" r="32" /><circle className="lit" cx="164" cy="104" r="32" /><circle cx="96" cy="106" r="15" /><circle cx="160" cy="106" r="15" /><path className="lit" d="M116 134h24l-12 24Z" /><path className="line lit-line" d="M94 176l8 8 8-8M146 176l8 8 8-8M120 192l8 8 8-8" /></>,
  frog: <><circle cx="72" cy="72" r="40" /><circle cx="184" cy="72" r="40" /><path d="M20 142c0-46 46-70 108-70s108 24 108 70-46 82-108 82-108-36-108-82Z" /><circle className="lit" cx="72" cy="70" r="24" /><circle className="lit" cx="184" cy="70" r="24" /><circle cx="76" cy="72" r="12" /><circle cx="180" cy="72" r="12" /><path className="line lit-line" d="M66 150c28 36 96 36 124 0" /></>,
  bee: <><ellipse cx="92" cy="70" rx="34" ry="50" transform="rotate(-24 92 70)" opacity="0.45" /><ellipse cx="150" cy="66" rx="34" ry="50" transform="rotate(14 150 66)" opacity="0.45" /><path d="M118 96h40c40 0 70 24 70 58s-30 58-70 58h-40Z" /><path d="M106 96v116c-50 0-84-24-84-58s34-58 84-58Z" /><path className="lit" d="M118 96h22v116h-22ZM162 97h22v113h-22Z" /><circle className="lit" cx="58" cy="146" r="10" /></>,
  toy: <><circle cx="80" cy="54" r="24" /><circle cx="176" cy="54" r="24" /><circle cx="128" cy="84" r="54" /><path d="M56 144c14-18 40-20 72-20s58 2 72 20c14 16 6 34-12 34 2 6 2 12 0 18 22 6 24 40-6 42-22 2-30-10-54-10s-32 12-54 10c-30-2-28-36-6-42-2-6-2-12 0-18-18 0-26-18-12-34Z" /><Eyes y={76} x={18} /><ellipse className="lit" cx="128" cy="100" rx="18" ry="13" /><circle className="lit" cx="128" cy="176" r="24" /></>,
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
