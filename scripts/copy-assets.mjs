// MediaPipe's WebAssembly runtime is served from our own origin so that nothing
// is requested from a third party while the camera is on.
import { cpSync, mkdirSync } from 'node:fs'
const from = 'node_modules/@mediapipe/tasks-vision/wasm/'
const to = 'public/mediapipe/'
mkdirSync(to, { recursive: true })
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) cpSync(from + f, to + f)
