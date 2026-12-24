// Contact sheets for reviewing the signer: /dev.html?shapes or /dev.html?signs=mother,father&yaw=35
import { SHAPE_LIST } from '../src/core/shapes'
import { K, placeKeys, type Sign, timeline } from '../src/core/sign'
import { AGES } from '../src/data/ages'
import { SIGNS } from '../src/data/signs'
import { stage, type View } from '../src/signer/stage'

const q = new URLSearchParams(location.search)
const grid = document.getElementById('g')!
document.body.style.setProperty('--c', q.get('cols') ?? '9')
const look = { skin: '#b9784f', hair: '#231815', shirt: '#18314f', style: (q.get('hair') ?? 'bob') as never }
const wide = Math.floor(innerWidth / Number(q.get('cols') ?? 9))
const base = { size: { w: wide, h: wide }, playing: false, loop: false, speed: 1, mirrored: false, look, visible: true, dirty: true, idle: false }
stage.still = true
const cells: View[] = []
const cell = (label: string, view: Partial<View>) => {
  const d = document.createElement('div')
  const canvas = document.createElement('canvas')
  d.append(canvas, label)
  grid.append(d)
  cells.push({ ...base, canvas, time: 0, yaw: Number(q.get('yaw') ?? 0), framing: 'bust', ...view } as View)
}
if (q.has('shapes')) {
  for (const s of SHAPE_LIST) {
    for (const yaw of [0, 70]) {
      const sign = { id: s.id, gloss: s.id, en: [], keys: [K(s.id, 'front', 'palm', 'out', 'up')], how: '', topic: '' } as Sign
      cell(`${s.id} ${yaw}`, { timeline: timeline([sign], { bare: true }), framing: 'hand', yaw })
    }
  }
} else if (q.has('film')) {
  // One sentence, picture by picture: /dev.html?film=me,like,book&n=18
  const tl = timeline(q.get('film')!.split(',').map((id) => SIGNS[id]))
  const n = Number(q.get('n') ?? 18)
  for (let i = 0; i < n; i++) {
    const time = (tl.duration * (i + 0.5)) / n
    cell(time.toFixed(2), { timeline: tl, time })
  }
} else if (q.has('people')) {
  for (const m of AGES) for (const p of m.cast) cell(p.name, { look: p.look, framing: (q.get('framing') ?? 'bust') as never, timeline: timeline([SIGNS[q.get('sign') ?? 'hello']]), time: 0.65 })
} else {
  const ids = q.get('signs')?.split(',') ?? Object.keys(SIGNS)
  for (const id of ids) {
    const s = SIGNS[id]
    const tl = timeline([s])
    const n = s.motion?.circle ? 3 : placeKeys(s).length
    const pass = (tl.marks[0].to - tl.marks[0].from) / (1 + (s.motion?.repeat ?? 0))
    for (let i = 0; i < n; i++) {
      const t = tl.marks[0].from + (s.motion?.circle ? (i / 3) * pass : n === 1 ? 0.05 : ((pass - (s.motion?.repeat ? 0 : 0.35)) * i) / (n - (s.motion?.repeat ? 0 : 1)) + 0.01)
      cell(`${s.gloss} ${i + 1}/${n}`, { timeline: tl, time: t })
    }
  }
}
await stage.ready()
for (const c of cells) stage.draw(c, 1)
document.body.dataset.done = '1'
