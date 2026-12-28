import '@fontsource-variable/gabarito'
import '@fontsource-variable/atkinson-hyperlegible-next'
import './styles.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'

// After an update the old files are gone, so a tab that stayed open cannot fetch its next page.
// Load the new version once; if that does not help, the error page explains.
addEventListener('vite:preloadError', (e) => {
  try {
    const last = Number(sessionStorage.getItem('asl-studio-reload'))
    if (Date.now() - last < 60_000) return
    sessionStorage.setItem('asl-studio-reload', String(Date.now()))
  } catch {
    return // Without storage we could end up reloading for ever.
  }
  e.preventDefault()
  location.reload()
})

// Nearly every page has a signer, so fetch the 3D code while the page is being built.
void import('./signer/stage').catch(() => {})

createRoot(document.getElementById('root')!).render(<App />)
