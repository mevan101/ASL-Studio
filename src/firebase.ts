/**
 * Optional accounts. While this is `null` the app has no accounts, shows nothing about them
 * and never contacts Firebase. To switch them on, follow docs/ACCOUNTS.md and paste the web
 * app's settings here. They are not secrets: every visitor's browser gets them. What keeps
 * people's progress private is `firestore.rules`.
 */
export interface Settings {
  apiKey: string
  authDomain: string
  projectId: string
  appId: string
  /** Only for trying things out against the Firebase emulator. */
  emulator?: boolean
}
const SETTINGS: Settings | null = null

const test = import.meta.env?.VITE_FIREBASE as string | undefined
export const FIREBASE: Settings | null = test ? JSON.parse(test) : SETTINGS
