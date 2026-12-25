# Accounts with Firebase

Accounts are optional and **switched off until you paste your settings**. While they are off, the app shows nothing about them and never contacts Firebase. The site itself stays on GitHub Pages: Firebase only does the signing in and keeps a copy of people's progress.

## Is it safe to have this on GitHub?

Yes. The settings Firebase gives a web app are not passwords. Every visitor's browser gets them. What protects people's progress is [`firestore.rules`](../firestore.rules), so **do not skip step 4**. Never put a *service account* key (a file with `private_key` in it) on GitHub: that one opens everything.

## Switch it on (about ten minutes)

1. Go to [console.firebase.google.com](https://console.firebase.google.com) and create a project. Leave Google Analytics **off**. Stay on the free **Spark** plan: it asks for no card, so it can never send you a bill.
2. **Authentication → Get started → Sign-in method**: switch on **Google** and **Email/Password**.
3. **Authentication → Settings → Authorized domains**: add `asl.codes`.
4. **Firestore Database → Create database**, in production mode. Open the **Rules** tab, replace everything with the contents of [`firestore.rules`](../firestore.rules), and press **Publish**.
5. **Project settings → Your apps → Web (`</>`)**: register an app, without Firebase Hosting. Copy `apiKey`, `authDomain`, `projectId` and `appId` into [`src/firebase.ts`](../src/firebase.ts), in place of `null`:

   ```ts
   const SETTINGS: Settings | null = {
     apiKey: '…',
     authDomain: '….firebaseapp.com',
     projectId: '…',
     appId: '…',
   }
   ```

6. Push to `main`. Then sign in under **You → Account** on the live site, on two devices, and see your progress arrive. Test both Google and email.

To switch accounts off again, put `null` back.

## What the free plan carries

Up to 50,000 people signing in each month, and each day 50,000 reads and 20,000 writes. The app collects changes and writes at most about four times a minute, and only while somebody practises. If the limit is ever reached, saving to accounts pauses until the next day. Lessons go on, because progress is kept in the browser first.

## How it works

- The browser is the main copy. `src/state/cloud.ts` merges it with the account: the best stars, every practice day and the newest settings win (`src/state/merge.ts`).
- The learner's typed name and their camera and sound choices are never sent.
- Signing out saves first, then clears the browser, so the next person on a shared computer starts fresh.
- "Erase progress" also erases it in the account and on other devices.

## Children

Kids mode is for ages 5 to 10. In the USA, collecting data from children under 13 needs a parent's *verified* consent ([COPPA](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)), and some European countries set the limit at 16. A small free project cannot verify that. So:

- there is no sign-in in Kids mode, and saving to an account pauses there, even if a grown-up is signed in;
- everybody else is asked for their year of birth first, and accounts are for people of 16 and over (`OLD_ENOUGH` in `src/state/cloud.ts`).

This is a careful reading by developers, not legal advice. Ask somebody qualified before you lower the age or sell anything. If somebody writes to you to have their data removed, delete them under **Authentication** and their page under **Firestore → learners**.

## Check the rules

```bash
npx firebase-tools emulators:exec --project demo-asl "node scripts/cloud-check.mjs"
```

This needs Java and runs on your own computer, not against the real project. Run it after every change to `firestore.rules`.
