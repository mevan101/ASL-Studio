import { hasAccounts, OLD_ENOUGH } from '../state/cloud'

export function Privacy() {
  return (
    <div className="page privacy">
      <h1>Privacy, in plain words</h1>
      <section>
        <h2>Your camera</h2>
        <p>The picture is read on your device to find your hands and face. It is never recorded, saved or sent. The replay of an attempt disappears when you move on.</p>
      </section>
      <section>
        <h2>Your progress</h2>
        <p>Lessons, stars and settings are kept in this browser. If you clear your browser, they are gone, unless you saved a copy{hasAccounts && ' or signed in'}. The name you type to learn "my name is" never leaves this device.</p>
      </section>
      {hasAccounts && (
        <section>
          <h2>If you make an account</h2>
          <p>An account is optional, and for people of {OLD_ENOUGH} and over. We then keep your email address, and with it your progress and learning settings, so that you can open them on another device. If you use Google, Google also tells us the name and picture on your account. We do not use them.</p>
          <p>This is stored with Firebase, a Google service. Only you can open your progress in the app. The person who runs this site could see it in Firebase, and does not use it for anything else. No ads, no selling, no newsletters.</p>
          <p>You can delete your account under <a href="#/you">You</a>. That removes your email and your progress from it straight away. Google may hold backups for a while longer.</p>
        </section>
      )}
      <section>
        <h2>Children</h2>
        <p>In Kids mode nothing about your child's learning leaves the device{hasAccounts && ', even if a grown-up is signed in'}. There is no chat and nobody to meet.</p>
      </section>
      <section>
        <h2>Counting visits</h2>
        <p>The number at the bottom of the page comes from <a href="https://abacus.jasoncameron.dev" target="_blank" rel="noreferrer">Abacus</a>, a free counter. We send it "one more person", "one more visit" and "one more half minute", without a name, page or cookie. It can see your IP address, as every website can. Turn on Do Not Track and you are not counted.</p>
      </section>
      <section>
        <h2>Hosting and questions</h2>
        <p>The site runs on GitHub Pages, and GitHub keeps ordinary visitor logs. Links to videos of real signers open other websites with their own rules. Ask us anything on <a href="https://github.com/mevan101/ASL-Studio/issues" target="_blank" rel="noreferrer">GitHub</a>. That page is public, so leave out private details.</p>
      </section>
    </div>
  )
}
