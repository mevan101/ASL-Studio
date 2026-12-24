/**
 * How many people came, and how long they stay. Three plain numbers in a free counter
 * (https://abacus.jasoncameron.dev): people, visits, and half minutes on screen.
 * All we ever send is "one more". No name, no page, no cookie. Like any website, the
 * counter does see the IP address of whoever asks.
 */
const API = 'https://abacus.jasoncameron.dev'
const SPACE = 'mevan101-asl-studio'
/** Only the real site counts, not a copy on somebody's computer. */
const HOMES = ['mevan101.github.io', 'asl.codes', 'www.asl.codes']
const KEY = 'asl-studio-visit'
const HALF = 30_000
/** After this long away, coming back is a new visit. */
const GAP = 30 * 60_000
/** A tab that somebody forgot does not count for longer than an hour. */
const MOST = 120

export interface Numbers { people: number; visits: number; halves: number }

export async function ask(what: 'get' | 'hit', key: keyof Numbers): Promise<number> {
  const r = await fetch(`${API}/${what}/${SPACE}/${key}`, { referrerPolicy: 'no-referrer', credentials: 'omit', cache: 'no-store' })
  if (r.status === 404) return 0
  if (!r.ok) throw new Error(`counter ${r.status}`)
  const { value } = await r.json()
  if (!Number.isFinite(value)) throw new Error('counter sent no number')
  return value
}

/** Is this somebody new, and is this a new visit? `last` is when this browser was last here. */
export const arrive = (last: number | undefined, now: number) => ({ person: last === undefined, visit: last === undefined || now - last > GAP })

const asked = () => {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean }
  return n.doNotTrack === '1' || n.globalPrivacyControl === true
}

async function load(): Promise<Numbers> {
  let last: number | undefined
  let count = HOMES.includes(location.hostname) && !asked() && !navigator.webdriver
  if (count) {
    try {
      last = Number(localStorage.getItem(KEY)) || undefined
      localStorage.setItem(KEY, String(Date.now()))
    } catch {
      count = false // It would count the same person again on every page load.
    }
  }
  const { person, visit } = arrive(last, Date.now())
  const [people, visits, halves] = await Promise.all([
    ask(count && person ? 'hit' : 'get', 'people'), ask(count && visit ? 'hit' : 'get', 'visits'), ask('get', 'halves'),
  ])
  if (count) stay()
  return { people, visits, halves }
}

/** The first tick comes after 15 seconds, so a visit is rounded to the nearest half minute. */
function stay() {
  let seen = HALF / 2
  let sent = 0
  let then = Date.now()
  const t = setInterval(() => {
    const now = Date.now()
    // A sleeping laptop is not a visitor, so one step never counts for more than two seconds.
    if (document.visibilityState === 'visible') seen += Math.min(now - then, 2000)
    then = now
    if (seen < HALF) return
    seen -= HALF
    try {
      localStorage.setItem(KEY, String(now))
    } catch { /* The next visit may count twice. */ }
    ask('hit', 'halves').catch(() => {})
    if (++sent >= MOST) clearInterval(t)
  }, 1000)
}

let once: Promise<Numbers> | undefined
/** Counts this visit the first time it is asked, and never again on this page. */
export const numbers = () => (once ??= load())

/** "1,204 people have visited · 4 min 30 s average visit", or nothing while there is nothing to say. */
export function tell({ people, visits, halves }: Numbers): string {
  if (people < 1) return ''
  const who = `${people.toLocaleString('en-US')} ${people === 1 ? 'person has' : 'people have'} visited`
  if (visits < 1 || halves < 1) return who
  const s = Math.max(1, Math.round((halves * 30) / visits))
  const time = s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`
  return `${who} · ${time} average visit`
}
