import { type Kind, load, type Look } from './detect'

/** One model on its own thread, so that looking at the camera never holds up the page. */
export type Ask = { kind: Kind; base: string; cpu: boolean } | { picture: ImageBitmap; t: number }
export type Answer = { ready: true } | { seen: unknown } | { failed: string }

const page = self as unknown as { postMessage(a: Answer): void; onmessage: ((e: MessageEvent<Ask>) => void) | null; import?: (url: string) => Promise<void> }

// The runtime takes its factory from a global after loading. A module only runs once, so
// falling back from GPU to CPU would find that global empty. Set it every time.
page.import = async (url) => {
  const m = (await import(/* @vite-ignore */ url)) as { default: unknown }
  Object.assign(self, { ModuleFactory: m.default })
}

let look: Look<Kind>
page.onmessage = async ({ data }) => {
  try {
    if ('kind' in data) {
      look = await load(data.kind, data.base, true, data.cpu)
      page.postMessage({ ready: true })
    } else {
      const seen = look(data.picture, data.t)
      data.picture.close()
      page.postMessage({ seen })
    }
  } catch (e) {
    page.postMessage({ failed: String(e) })
  }
}
