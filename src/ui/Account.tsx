import { CloudCheck, GoogleLogo } from '@phosphor-icons/react'
import { type FormEvent, useEffect, useState } from 'react'
import { allowed, closeAccount, explain, forgot, hasAccounts, leave, OLD_ENOUGH, tooYoung, useCloud, warm, withEmail, withGoogle } from '../state/cloud'
import { useProfile } from '../state/store'
import { Button } from './bits'

/** Sign in to take progress to another device. Not shown at all while accounts are switched off. */
export function Account() {
  const { age } = useProfile()
  const c = useCloud()
  if (!hasAccounts) return null
  return (
    <div className="set" id="account">
      <h3>Account</h3>
      {c.status === 'in' ? <Inside /> : c.status === 'busy' ? <p role="status">Opening your account</p>
        : age === 'kids' ? <p>In Kids mode everything stays on this device, so there is no account. A grown-up can save a copy below to move it.</p>
        : <SignIn />}
    </div>
  )
}

function useTry() {
  const [trouble, setTrouble] = useState('')
  const [busy, setBusy] = useState(false)
  const attempt = async (f: () => Promise<unknown>) => {
    setBusy(true)
    setTrouble('')
    try {
      await f()
    } catch (e) {
      setTrouble(explain(e))
    } finally {
      setBusy(false)
    }
  }
  return { trouble, busy, attempt, setTrouble }
}

function SignIn() {
  const [open, setOpen] = useState(false)
  const [, answered] = useState(false)
  if (tooYoung()) return <p>Accounts are for people of {OLD_ENOUGH} and over. You can use everything here without one, and your progress is saved on this device.</p>
  if (!open) {
    return (
      <>
        <p>You do not need one. With an account, your progress follows you to your phone, tablet or computer.</p>
        <div className="row"><Button kind="soft" icon={CloudCheck} onClick={() => setOpen(true)}>Sign in or sign up</Button></div>
      </>
    )
  }
  return allowed() ? <Form /> : <Born onDone={() => answered(true)} />
}
/** Asked neutrally and before anything else, so nobody is nudged to a certain answer. The year is not sent anywhere. */
function Born({ onDone }: { onDone: () => void }) {
  const [year, setYear] = useState('')
  const now = new Date().getFullYear()
  const good = /^\d{4}$/.test(year) && +year > now - 120 && +year <= now
  return (
    <form className="account" onSubmit={(e) => (e.preventDefault(), good && (allowed(+year), onDone()))}>
      <label>What year were you born?<input inputMode="numeric" autoComplete="bday-year" maxLength={4} value={year} onChange={(e) => setYear(e.target.value.trim())} /></label>
      <div className="row"><Button type="submit" disabled={!good}>Next</Button></div>
    </form>
  )
}
function Form() {
  const { trouble, busy, attempt } = useTry()
  const [isNew, setNew] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [note, setNote] = useState('')
  useEffect(warm, [])
  const submit = (e: FormEvent) => {
    e.preventDefault()
    void attempt(() => withEmail(email.trim(), password, isNew))
  }
  return (
    <form className="account" onSubmit={submit}>
      <Button kind="soft" icon={GoogleLogo} disabled={busy} onClick={() => void attempt(withGoogle)}>Continue with Google</Button>
      <p>or use your email</p>
      <label>Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>Password<input type="password" required minLength={isNew ? 8 : undefined} autoComplete={isNew ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <p className="account-say" role="alert">{trouble}</p>
      <p role="status">{note}</p>
      <div className="row">
        <Button type="submit" disabled={busy}>{isNew ? 'Make my account' : 'Sign in'}</Button>
        <Button kind="plain" onClick={() => setNew(!isNew)}>{isNew ? 'I have an account' : 'I am new here'}</Button>
        {!isNew && <Button kind="plain" disabled={busy || !email.includes('@')} onClick={() => void attempt(async () => (await forgot(email.trim()), setNote('If there is an account with that email, a link to choose a new password is on its way.')))}>Forgot password</Button>}
      </div>
      <p>We keep your email and your progress, nothing else. <a href="#/privacy">Read what that means</a>.</p>
    </form>
  )
}
function Inside() {
  const c = useCloud()
  const { age } = useProfile()
  const { trouble, busy, attempt } = useTry()
  const [unsafe, setUnsafe] = useState(false)
  const [closing, setClosing] = useState(false)
  const [password, setPassword] = useState('')
  const out = (anyway = false) => void attempt(async () => setUnsafe(!(await leave(anyway))))
  return (
    <div className="account">
      <p>Signed in as <b>{c.email}</b>.</p>
      <p role="status">
        {age === 'kids' ? 'In Kids mode progress stays on this device and is not added to your account.'
          : c.trouble ?? (c.saved ? 'Your progress is saved in your account.' : 'Saving your progress')}
      </p>
      {closing ? (
        <form className="account" onSubmit={(e) => (e.preventDefault(), void attempt(() => closeAccount(password)))}>
          <p>This deletes your account and the progress in it for good. The copy on this device stays.{!c.password && ' Google will ask you to sign in once more.'}</p>
          {c.password && <label>Your password<input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>}
          <div className="row"><Button type="submit" kind="soft" disabled={busy}>Delete my account</Button><Button kind="plain" onClick={() => setClosing(false)}>Keep it</Button></div>
        </form>
      ) : (
        <div className="row">
          <Button kind="soft" disabled={busy} onClick={() => out()}>Sign out</Button>
          <Button kind="plain" onClick={() => setClosing(true)}>Delete account</Button>
        </div>
      )}
      {unsafe && <p role="alert">We could not save your latest progress, so you are still signed in. <Button kind="plain" onClick={() => out(true)}>Sign out anyway and keep it on this device</Button></p>}
      {!closing && !unsafe && age !== 'kids' && <p>Signing out also clears this browser, so the next person starts fresh.</p>}
      <p className="account-say" role="alert">{trouble}</p>
    </div>
  )
}
