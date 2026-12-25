import type { User } from 'firebase/auth'
import { useSyncExternalStore } from 'react'
import { FIREBASE } from '../firebase'
import { merge, packed } from './merge'
import { fresh, get, mend, set, subscribe } from './store'

/**
 * Optional accounts, so that progress follows people to another device. This browser stays
 * the main copy: everything works signed out and offline, and the account is merged with it.
 * Firebase is only downloaded once somebody asks to sign in, or has done so before.
 */
export const hasAccounts = !!FIREBASE

export interface Cloud {
  status: 'out' | 'busy' | 'in'
  email?: string
  /** Signed in with a password, not with Google. */
  password?: boolean
  /** Epoch ms of the last time everything was safe in the account. */
  saved?: number
  trouble?: string
}
/** Whose progress this browser holds. Missing: nobody signed in, it belongs to whoever is here. */
const OWNER = 'asl-studio-account'
const owner = () => {
  try {
    return localStorage.getItem(OWNER) ?? undefined
  } catch {
    return undefined
  }
}
const own = (uid?: string) => {
  try {
    if (uid) localStorage.setItem(OWNER, uid)
    else localStorage.removeItem(OWNER)
  } catch { /* Then they sign in again next time. */ }
}

let now: Cloud = { status: hasAccounts && owner() ? 'busy' : 'out' }
const subs = new Set<() => void>()
const tell = (c: Partial<Cloud>) => {
  now = { ...now, ...c }
  subs.forEach((f) => f())
}
export const cloud = () => now
export const useCloud = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), cloud, cloud)

/** Children's progress never leaves the device, whoever is signed in. */
export const paused = () => get().age === 'kids'

// ---- Firebase ----
let user: User | null = null
/** True while an account is being closed, so that nothing is written back into it. */
let closing = false
async function load() {
  const [{ initializeApp }, auth, store] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore/lite')])
  const { emulator, ...settings } = FIREBASE!
  const app = initializeApp(settings)
  const a = auth.getAuth(app)
  const db = store.getFirestore(app)
  if (emulator) {
    auth.connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true })
    store.connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  a.useDeviceLanguage()
  await new Promise<void>((ready) => auth.onAuthStateChanged(a, (u) => {
    user = u
    if (u) {
      tell({ status: 'in', email: u.email ?? undefined, password: u.providerData.some((p) => p.providerId === 'password'), trouble: undefined })
      void sync()
    } else tell({ status: 'out', email: undefined, password: undefined, saved: undefined })
    ready()
  }))
  return { auth, store, a, db }
}
let loading: ReturnType<typeof load> | undefined
const sdk = () => (loading ??= load().catch((e) => {
  loading = undefined
  tell({ status: 'out' })
  throw e
}))
/** Call when somebody opens the sign-in form: a popup has to follow their tap without a wait. */
export const warm = () => void sdk().catch(() => {})

const WORDS: Record<string, string> = {
  'auth/email-already-in-use': 'There is already an account with this email. Try signing in.',
  'auth/invalid-email': 'That does not look like an email address.',
  'auth/weak-password': 'Please choose a longer password, at least 8 characters.',
  'auth/password-does-not-meet-requirements': 'Please choose a longer password, at least 8 characters.',
  'auth/invalid-credential': 'That email and password do not go together. If you signed up with Google, use the Google button.',
  'auth/wrong-password': 'That email and password do not go together.',
  'auth/user-not-found': 'That email and password do not go together.',
  'auth/too-many-requests': 'Too many tries. Please wait a few minutes.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site, or use your email.',
  'auth/network-request-failed': 'There is no connection right now. Your progress is safe on this device.',
  'auth/user-disabled': 'This account has been switched off.',
}
/** The person closed the window themselves: nothing to explain. */
const QUIET = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled']
export const explain = (e: unknown): string => {
  const code = (e as { code?: string })?.code ?? ''
  return QUIET.includes(code) ? '' : (WORDS[code] ?? 'That did not work. Your progress is safe on this device. Please try again later.')
}

const read = (text: string) => {
  try {
    return mend(JSON.parse(text))
  } catch {
    return undefined
  }
}

// ---- keeping both copies the same ----
let line = Promise.resolve(true)
/** Resolves to true once this device and the account hold the same. */
export const sync = () => (line = line.then(once))
async function once(): Promise<boolean> {
  const u = user
  if (!u || closing || paused()) return false
  try {
    const { store, db } = await sdk()
    const ref = store.doc(db, 'learners', u.uid)
    const was = owner()
    const stranger = !!was && was !== u.uid
    const together = await store.runTransaction(db, async (t) => {
      const doc = await t.get(ref)
      const theirs = doc.exists() ? read(doc.data().profile) : undefined
      const mine = get()
      // Somebody else's progress is still in this browser: it is not ours to add.
      const all = stranger ? (theirs ?? fresh()) : theirs ? merge(was ? mine : { ...mine, wiped: theirs.wiped }, theirs) : mine
      if (!theirs || packed(all) !== packed(theirs)) t.set(ref, { profile: packed(all), at: store.serverTimestamp() })
      return all
    })
    if (user !== u || closing) return false
    const { name, camera, mirror, sound, hints, voice } = stranger ? fresh() : get()
    const agreed = { ...together, name, camera, mirror, sound, hints, voice }
    // The learner may have carried on in the meantime.
    const here = stranger ? agreed : merge(was ? get() : { ...get(), wiped: together.wiped }, agreed)
    own(u.uid)
    const more = packed(here) !== packed(together)
    if (stranger || packed(here) !== packed(get())) set(here)
    dirty = more
    if (more) later()
    tell({ saved: Date.now(), trouble: undefined })
    return true
  } catch (e) {
    console.warn('Could not reach the account', e)
    tell({ trouble: 'Could not reach your account just now. Your progress is safe on this device, and we will try again.' })
    return false
  }
}

/** A lesson changes progress many times. Collect that, and write once. */
const WAIT = 15_000
let dirty = false
let timer: ReturnType<typeof setTimeout> | undefined
function later() {
  timer ??= setTimeout(() => {
    timer = undefined
    if (dirty) void sync()
  }, WAIT)
}
let started = false
/** Runs once when the app opens. Does nothing at all for people without an account. */
export function startCloud() {
  if (!hasAccounts || started) return
  started = true
  let last = packed(get())
  subscribe(() => {
    const p = packed(get())
    if (p === last) return
    last = p
    dirty = true
    if (user) later()
  })
  addEventListener('online', () => dirty && void sync())
  document.addEventListener('visibilitychange', () => {
    if (!user) return
    if (document.visibilityState === 'hidden') dirty && void sync()
    else if (Date.now() - (now.saved ?? 0) > 5 * 60_000) void sync()
  })
  if (owner()) warm()
}

// ---- what people can do ----
export async function withGoogle() {
  const { auth, a } = await sdk()
  await auth.signInWithPopup(a, new auth.GoogleAuthProvider())
}
export async function withEmail(email: string, password: string, isNew: boolean) {
  const { auth, a } = await sdk()
  if (isNew && password.length < 8) throw { code: 'auth/weak-password' }
  await (isNew ? auth.createUserWithEmailAndPassword(a, email, password) : auth.signInWithEmailAndPassword(a, email, password))
}
export async function forgot(email: string) {
  const { auth, a } = await sdk()
  await auth.sendPasswordResetEmail(a, email).catch((e) => {
    // Never tell a stranger who has an account here.
    if (e.code !== 'auth/user-not-found') throw e
  })
}
/**
 * Leaves this browser empty for the next person, but only once everything is safe in the account.
 * Returns false when it was not, and then nothing has happened.
 */
export async function leave(anyway = false): Promise<boolean> {
  const { auth, a } = await sdk()
  if (paused()) {
    // Practised in Kids mode: that is only here, so it stays.
    await auth.signOut(a)
    own()
    return true
  }
  const safe = await sync()
  if (!safe && !anyway) return false
  await auth.signOut(a)
  if (safe) {
    own()
    set(fresh())
  }
  return true
}
/** Deletes the account and what it holds. This browser keeps its own copy. */
export async function closeAccount(password?: string) {
  const { auth, store, db } = await sdk()
  const u = user
  if (!u) return
  // Firebase wants a recent sign-in, so ask before anything is gone.
  if (now.password) await auth.reauthenticateWithCredential(u, auth.EmailAuthProvider.credential(u.email!, password ?? ''))
  else await auth.reauthenticateWithPopup(u, new auth.GoogleAuthProvider())
  closing = true
  try {
    await line
    await store.deleteDoc(store.doc(db, 'learners', u.uid))
    await auth.deleteUser(u)
    own()
  } finally {
    closing = false
  }
}

// ---- who may have an account ----
/**
 * Collecting data from children needs a parent's verified consent (COPPA), and in parts of
 * Europe that goes up to 16. We cannot check consent, so younger people learn without an account.
 */
export const OLD_ENOUGH = 16
const BORN = 'asl-studio-accounts-from'
/** Only the first year in which the answer is certainly "old enough" is kept, and only here. */
const from = () => {
  try {
    return Number(localStorage.getItem(BORN)) || undefined
  } catch {
    return undefined
  }
}
export function allowed(born?: number): boolean {
  const year = new Date().getFullYear()
  const start = born === undefined ? from() : born + OLD_ENOUGH + 1
  if (born !== undefined) {
    try {
      localStorage.setItem(BORN, String(start))
    } catch { /* Asked again next time. */ }
  }
  return start !== undefined && year >= start
}
export const tooYoung = () => (from() ?? 0) > new Date().getFullYear()
