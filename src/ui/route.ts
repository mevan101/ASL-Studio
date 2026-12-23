import { useSyncExternalStore } from 'react'

const read = () => location.hash.replace(/^#\/?/, '')
const listen = (f: () => void) => {
  addEventListener('hashchange', f)
  return () => removeEventListener('hashchange', f)
}
/** "#/lesson/hello-1" is ['lesson', 'hello-1']. */
export const useRoute = () => useSyncExternalStore(listen, read).split('/').map(decodeURIComponent)
export const go = (path: string) => {
  location.hash = `#/${path}`
}
