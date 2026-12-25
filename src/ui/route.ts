import { useSyncExternalStore } from 'react'

const read = () => location.hash.replace(/^#\/?/, '')
const listen = (f: () => void) => {
  addEventListener('hashchange', f)
  return () => removeEventListener('hashchange', f)
}
/** A link that got cut off ("%", "%E0") must not take the page down. */
export const decode = (s: string) => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}
/** "#/lesson/hello-1" is ['lesson', 'hello-1']. */
export const useRoute = () => useSyncExternalStore(listen, read).split('/').map(decode)
export const go = (path: string) => {
  location.hash = `#/${path}`
}
