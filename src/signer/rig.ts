import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BIND, BIND_BONES, solveHand } from '../core/skeleton'
import type { Frame, V3 } from '../core/vec'
import type { Face, Moment, Placed } from '../core/sign'

export interface Look {
  skin: string
  hair: string
  shirt: string
  style: HairStyle
  /** Narrower shoulders, thinner arms, bigger eyes. The face stays the same size, so every sign still lands. */
  build?: 'child'
  /** Frame colour. */
  glasses?: string
  beard?: boolean
  /** Colour of a hearing aid. */
  aid?: string
  hood?: boolean
}
export type HairStyle = 'bob' | 'crop' | 'bun' | 'puffs' | 'scarf' | 'pigtails' | 'curls' | 'mop' | 'quiff' | 'waves'

const JOINT_BONES: [string, number][] = [
  ['thumb-metacarpal', 1], ['thumb-phalanx-proximal', 2], ['thumb-phalanx-distal', 3],
  ...(['index', 'middle', 'ring', 'pinky'] as const).flatMap((f, i): [string, number][] => [
    [`${f}-finger-phalanx-proximal`, 5 + i * 4],
    [`${f}-finger-phalanx-intermediate`, 6 + i * 4],
    [`${f}-finger-phalanx-distal`, 7 + i * 4],
  ]),
]

const v = (p: V3) => new THREE.Vector3(...p)
const basis = (f: Frame) => new THREE.Matrix4().makeBasis(v(f.x), v(f.y), v(f.z))
const at = (p: V3) => new THREE.Matrix4().makeTranslation(...p)

/** A skinned right hand driven by the canonical skeleton. Mirror the group for the left one. */
class HandMesh {
  group = new THREE.Group()
  private bones: { bone: THREE.Object3D; bind: THREE.Matrix4; joint: number; undo: THREE.Matrix4 }[] = []
  private toCanon = new THREE.Matrix4()
  private fromCanon = new THREE.Matrix4()
  private last: unknown

  constructor(scene: THREE.Object3D, material: THREE.Material) {
    const wrist = scene.getObjectByName('wrist')!.position.clone()
    // The model points its fingers down -y with the palm on -x; ours point up +y with the palm on +z.
    this.toCanon.set(0, 0, -1, wrist.z, 0, -1, 0, wrist.y, -1, 0, 0, wrist.x, 0, 0, 0, 1)
    this.fromCanon.copy(this.toCanon).invert()
    const holder = new THREE.Group()
    holder.matrixAutoUpdate = false
    holder.matrix.copy(this.toCanon)
    holder.add(scene)
    this.group.add(holder)
    scene.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) {
        const m = o as THREE.SkinnedMesh
        m.material = material
        m.castShadow = m.receiveShadow = true
        m.frustumCulled = false
      }
    })
    for (const [name, joint] of JOINT_BONES) {
      const bone = scene.getObjectByName(name)!
      bone.updateMatrix()
      const b = BIND_BONES.find((x) => x.joint === joint)!
      const undo = basis(b.frame).invert().multiply(at(BIND[joint]).invert())
      bone.matrixAutoUpdate = false
      this.bones.push({ bone, bind: bone.matrix.clone(), joint, undo })
    }
  }

  set(h: Placed, mirrored: boolean) {
    const g = this.group
    g.matrixAutoUpdate = false
    g.matrix.copy(at(h.wrist)).multiply(basis(h.frame))
    if (mirrored) g.matrix.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1))
    if (this.last === h.pose) return
    this.last = h.pose
    const s = solveHand(h.pose)
    for (const b of this.bones) {
      const f = s.bones.find((x) => x.joint === b.joint)!
      const delta = at(s.points[b.joint]).multiply(basis(f.frame)).multiply(b.undo)
      b.bone.matrix.copy(this.fromCanon).multiply(delta).multiply(this.toCanon).multiply(b.bind)
    }
  }
}

/** Unit cylinder along +y with rounded ends, stretched between two points each frame. */
class Limb {
  mesh: THREE.Mesh
  constructor(r0: number, r1: number, mat: THREE.Material, parent: THREE.Object3D) {
    const body = new THREE.CylinderGeometry(r1, r0, 1, 44, 1, true)
    body.translate(0, 0.5, 0)
    this.mesh = new THREE.Mesh(body, mat)
    this.mesh.castShadow = this.mesh.receiveShadow = true
    this.ends = [r0, r1].map((r) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 44, 28), mat)
      s.castShadow = s.receiveShadow = true
      parent.add(s)
      return s
    })
    parent.add(this.mesh)
  }
  private ends: THREE.Mesh[]
  girth = 1
  set(a: THREE.Vector3, b: THREE.Vector3) {
    const d = b.clone().sub(a)
    const l = d.length()
    this.mesh.position.copy(a)
    this.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l || 1))
    this.mesh.scale.set(this.girth, l, this.girth)
    this.ends[0].position.copy(a)
    this.ends[1].position.copy(b)
    this.ends.forEach((e) => e.scale.setScalar(this.girth))
  }
}

const HEAD = new THREE.Vector3(0, 0.272, 0.022)
const NECK = new THREE.Vector3(0, 0.1, -0.005)

function headGeometry() {
  const g = new THREE.SphereGeometry(1, 48, 36)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i)
    const y = p.getY(i)
    let z = p.getZ(i)
    const low = Math.max(0, -y)
    x *= 1 - 0.2 * low * low // taper to the jaw
    z *= z > 0 ? 1 - 0.08 * low : 1 - 0.28 * low
    p.setXYZ(i, x * 0.093, y * 0.12, z * 0.104)
  }
  g.computeVertexNormals()
  return g
}

const ell = (x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
  const g = new THREE.SphereGeometry(1, 28, 20)
  g.scale(rx, ry, rz)
  g.translate(x, y, z)
  return g
}
/** The part of an ellipsoid shell above a slanted hairline. */
function cap(r: V3, off: V3, keep: (p: THREE.Vector3) => number) {
  const g = new THREE.SphereGeometry(1, 56, 40)
  const p = g.attributes.position
  const q = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i)
    const k = keep(q) // 1 = full hair, 0 = tucked under the skin
    const s = 0.86 + 0.14 * THREE.MathUtils.smoothstep(k, 0, 1)
    p.setXYZ(i, q.x * r[0] * s + off[0], q.y * r[1] * s + off[1], q.z * r[2] * s + off[2])
  }
  g.computeVertexNormals()
  return g
}

const hairs = new Map<HairStyle, THREE.BufferGeometry>()
/** Several signers on one page take turns on the same body, so a haircut must not be made anew each time. */
function hairGeometry(style: HairStyle) {
  if (!hairs.has(style)) hairs.set(style, makeHair(style))
  return hairs.get(style)!
}
function makeHair(style: HairStyle) {
  const line = (front: number, side: number) => (q: THREE.Vector3) => {
    const f = THREE.MathUtils.smoothstep(q.z, -0.15, 0.75)
    const h = side + (front - side) * f
    return (q.y - h) / 0.16 + 0.5
  }
  const shell: V3 = [0.101, 0.134, 0.115]
  const off: V3 = [0, 0.006, -0.006]
  switch (style) {
    case 'crop':
      return mergeGeometries([cap([0.099, 0.133, 0.112], off, line(0.62, -0.05)), ell(-0.018, 0.098, 0.042, 0.07, 0.034, 0.06), ell(0.034, 0.103, 0.022, 0.06, 0.034, 0.066), ell(0, 0.105, -0.02, 0.07, 0.036, 0.07)])
    case 'bun':
      return mergeGeometries([cap(shell, off, line(0.62, -0.3)), ell(0, 0.155, -0.045, 0.048, 0.044, 0.048)])
    case 'puffs':
      return mergeGeometries([cap(shell, off, line(0.6, -0.25)), ell(-0.1, 0.095, -0.03, 0.058, 0.058, 0.056), ell(0.1, 0.095, -0.03, 0.058, 0.058, 0.056)])
    case 'scarf':
      return mergeGeometries([
        cap([0.108, 0.142, 0.122], [0, 0, -0.008], (q) => Math.max((q.y - 0.55) / 0.14, (Math.abs(q.x) - 0.74) / 0.1, (-q.z + 0.12) / 0.16, (-q.y - 0.86) / 0.1) + 0.5),
        ell(0, -0.15, -0.006, 0.086, 0.062, 0.08), ell(0, -0.19, 0.012, 0.115, 0.036, 0.085),
      ])
    case 'pigtails':
      return mergeGeometries([cap(shell, off, line(0.55, -0.28)), ell(-0.118, -0.02, -0.03, 0.03, 0.058, 0.032), ell(0.118, -0.02, -0.03, 0.03, 0.058, 0.032), ell(-0.106, 0.04, -0.03, 0.024, 0.024, 0.024), ell(0.106, 0.04, -0.03, 0.024, 0.024, 0.024)])
    case 'curls': {
      // Two rings of round curls over a close cap.
      const curls = Array.from({ length: 34 }, (_, i) => {
        const top = i > 21
        const a = top ? (i - 22) * 0.55 : -2.62 + i * 0.25
        const [r, y, size] = top ? [0.05, 0.128, 0.034] : [0.096, 0.052 + (i % 2) * 0.034, 0.031]
        // Leave the face clear.
        const z = -Math.cos(a) * r - 0.006
        return ell(Math.sin(a) * r, z > 0.045 ? Math.max(y, 0.094) : y, z, size, size, size)
      })
      return mergeGeometries([cap(shell, off, line(0.62, -0.25)), ...curls])
    }
    case 'mop':
      return mergeGeometries([cap([0.105, 0.136, 0.12], off, line(0.5, -0.12)), ell(-0.04, 0.088, 0.068, 0.05, 0.026, 0.034), ell(0.03, 0.092, 0.066, 0.052, 0.027, 0.036), ell(0, 0.112, -0.01, 0.082, 0.034, 0.08)])
    case 'quiff':
      return mergeGeometries([cap([0.098, 0.13, 0.11], off, line(0.66, -0.02)), ell(0.01, 0.12, 0.05, 0.064, 0.036, 0.042), ell(-0.012, 0.124, 0.0, 0.066, 0.03, 0.066)])
    case 'waves':
      return mergeGeometries([cap([0.107, 0.138, 0.118], off, line(0.6, -0.5)), ...[-1, 1].flatMap((s) => [ell(s * 0.092, 0.03, -0.012, 0.03, 0.044, 0.05), ell(s * 0.09, -0.035, -0.025, 0.03, 0.04, 0.046)]), ell(-0.03, 0.115, 0.034, 0.056, 0.028, 0.044), ell(0.036, 0.112, 0.02, 0.054, 0.03, 0.05), ell(0, -0.05, -0.062, 0.08, 0.06, 0.046)])
    default:
      return mergeGeometries([
        cap([0.11, 0.138, 0.12], [0, 0.004, -0.012], (q) => {
          const f = THREE.MathUtils.smoothstep(q.z, 0.0, 0.62)
          return (q.y - (-1.1 + 1.72 * f)) / 0.2 + 0.5
        }),
        ell(-0.078, -0.055, -0.03, 0.036, 0.082, 0.062), ell(0.078, -0.055, -0.03, 0.036, 0.082, 0.062), ell(0, -0.05, -0.062, 0.084, 0.09, 0.05),
      ])
  }
}

export class Signer {
  root = new THREE.Group()
  private head = new THREE.Group()
  private torso = new THREE.Group()
  private hands: [HandMesh, HandMesh]
  private limbs: { upper: Limb; fore: Limb; cuff: Limb }[] = []
  private brows: THREE.Mesh[] = []
  private eyes: THREE.Group[] = []
  private mouth: THREE.Mesh
  private mouthOpen: THREE.Mesh
  private hair: THREE.Mesh
  private mats: Record<'skin' | 'hair' | 'shirt' | 'lip' | 'brow', THREE.MeshStandardMaterial>
  private look?: Look
  private child = false
  private extras: Record<'glasses' | 'beard' | 'aid' | 'hood', THREE.Mesh>
  private lastMouth = ''
  private mouths = new Map<string, THREE.BufferGeometry>()

  constructor(hand: THREE.Group, handCopy: THREE.Group) {
    const std = (color: string, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness })
    this.mats = { skin: std('#b9784f', 0.62), hair: std('#231815', 0.55), shirt: std('#18314f', 0.92), lip: std('#8c4a3a', 0.6), brow: std('#231815', 0.8) }
    const dark = std('#1a1310', 0.25)
    const { skin, shirt } = this.mats

    const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material) => {
      const mesh = new THREE.Mesh(g, m)
      mesh.castShadow = mesh.receiveShadow = true
      parent.add(mesh)
      return mesh
    }

    // Torso
    const profile = ([[0.0, 0.07], [0.052, 0.07], [0.07, 0.054], [0.104, 0.03], [0.136, -0.004], [0.152, -0.05], [0.155, -0.11], [0.146, -0.21], [0.137, -0.32], [0.144, -0.46], [0.156, -0.62], [0, -0.62]] as const)
      .map(([x, y]) => new THREE.Vector2(x, y))
    const curve = new THREE.SplineCurve(profile.slice(1, -1))
    const lathe = new THREE.LatheGeometry([profile[0], ...curve.getPoints(40), profile[11]].reverse(), 48)
    lathe.scale(1, 1, 0.64)
    lathe.computeVertexNormals()
    add(this.torso, lathe, shirt)
    add(this.torso, new THREE.TorusGeometry(0.055, 0.0095, 12, 36).rotateX(Math.PI / 2).scale(1, 1, 0.92).translate(0, 0.064, 0), shirt)
    add(this.torso, new THREE.CylinderGeometry(0.044, 0.05, 0.13, 24).translate(0, 0.108, -0.006), skin)
    this.root.add(this.torso)

    for (let i = 0; i < 2; i++) {
      this.limbs.push({
        upper: new Limb(0.049, 0.042, shirt, this.root),
        cuff: new Limb(0.042, 0.036, shirt, this.root),
        fore: new Limb(0.032, 0.0262, skin, this.root),
      })
    }

    // Head
    add(this.head, headGeometry(), skin)
    for (const s of [-1, 1]) {
      const ear = add(this.head, ell(0, 0, 0, 0.012, 0.024, 0.017), skin)
      ear.position.set(s * 0.09, 0.0, -0.006)
      ear.rotation.y = s * 0.35

      const eye = new THREE.Group()
      const iris = new THREE.Mesh(ell(0, 0, 0, 0.0112, 0.0152, 0.006), dark)
      const glint = new THREE.Mesh(ell(0.0034, 0.0056, 0.0054, 0.0033, 0.0036, 0.0014), new THREE.MeshBasicMaterial({ color: '#ffffff' }))
      eye.add(iris, glint)
      eye.position.set(s * 0.0335, 0.008, 0.0935)
      eye.rotation.set(0.02, s * 0.32, 0)
      this.head.add(eye)
      this.eyes.push(eye)

      const brow = add(this.head, new THREE.CapsuleGeometry(0.0042, 0.027, 6, 12).rotateZ(Math.PI / 2), this.mats.brow)
      this.brows.push(brow)
    }
    add(this.head, ell(0, -0.018, 0.102, 0.0115, 0.0105, 0.0125), skin)
    this.mouth = add(this.head, new THREE.BufferGeometry(), this.mats.lip)
    this.mouthOpen = add(this.head, ell(0, 0, 0, 1, 1, 0.004), std('#4a1f1c', 0.8))
    this.hair = add(this.head, hairGeometry('bob'), this.mats.hair)
    const rim = (s: number) => new THREE.TorusGeometry(0.0235, 0.0024, 10, 36).rotateY(s * 0.24).translate(s * 0.0345, 0.006, 0.107)
    const arm = (s: number) => new THREE.CylinderGeometry(0.0022, 0.0022, 0.1, 8).rotateX(Math.PI / 2).rotateY(s * 0.1).translate(s * 0.0885, 0.012, 0.05)
    this.extras = {
      glasses: add(this.head, mergeGeometries([rim(-1), rim(1), arm(-1), arm(1), new THREE.CylinderGeometry(0.0022, 0.0022, 0.024, 8).rotateZ(Math.PI / 2).translate(0, 0.01, 0.112)]), std('#0f2747', 0.35)),
      beard: add(this.head, cap([0.096, 0.125, 0.109], [0, -0.004, 0], (q) => {
        // Jaw and chin, with a gap for the mouth.
        const mouth = Math.hypot(q.x / 0.42, (q.y + 0.45) / 0.2)
        return Math.min((-0.22 - q.y - Math.max(0, 0.55 - Math.abs(q.x)) * 0.12) / 0.14, (q.z + 0.12) / 0.2, (mouth - 1) / 0.12) + 0.5
      }), this.mats.hair),
      aid: add(this.head, mergeGeometries([...[-1, 1].flatMap((s) => [ell(s * 0.1, 0.02, -0.016, 0.009, 0.021, 0.012), ell(s * 0.099, -0.004, 0.006, 0.007, 0.007, 0.007)])]), std('#35cdc2', 0.4)),
      hood: add(this.torso, new THREE.TorusGeometry(0.07, 0.024, 16, 40).rotateX(Math.PI / 2 + 0.24).scale(1.08, 0.9, 0.92).translate(0, 0.05, -0.022), shirt),
    }
    this.head.position.copy(HEAD)
    this.root.add(this.head)

    this.hands = [new HandMesh(hand, skin), new HandMesh(handCopy, skin)]
    this.root.add(this.hands[0].group, this.hands[1].group)
  }

  dress(l: Look) {
    if (l === this.look) return
    this.look = l
    this.mats.skin.color.set(l.skin)
    this.mats.lip.color.set(l.skin).lerp(new THREE.Color('#8a2f35'), 0.42)
    this.mats.shirt.color.set(l.shirt)
    this.mats.hair.color.set(l.hair)
    this.mats.brow.color.set(l.style === 'scarf' ? '#2a1c17' : l.hair).multiplyScalar(0.8)
    this.mats.hair.roughness = l.style === 'scarf' ? 0.95 : 0.55
    this.hair.geometry = hairGeometry(l.style)
    this.child = l.build === 'child'
    const { glasses, beard, aid, hood } = this.extras
    glasses.visible = !!l.glasses
    if (l.glasses) (glasses.material as THREE.MeshStandardMaterial).color.set(l.glasses)
    beard.visible = !!l.beard
    aid.visible = !!l.aid
    if (l.aid) (aid.material as THREE.MeshStandardMaterial).color.set(l.aid)
    hood.visible = !!l.hood
    for (const x of this.limbs) for (const limb of [x.upper, x.cuff, x.fore]) limb.girth = this.child ? 0.86 : 1
  }

  /** Show just the dominant hand and its forearm. */
  handOnly(on: boolean) {
    for (const o of this.root.children) o.visible = !on
    this.hands[0].group.visible = this.limbs[0].fore.mesh.visible = true
  }

  private arm(i: 0 | 1, h: Placed) {
    const side = i === 0 ? -1 : 1 // dominant hand is on the signer's right, which is -x
    const wrist = v(h.wrist)
    const back = v(h.frame.y).multiplyScalar(-0.012)
    if (side === 1) {
      wrist.x *= -1
      back.x *= -1
    }
    const end = wrist.clone().add(back)
    const shoulder = new THREE.Vector3(side * (this.child ? 0.114 : 0.142), -0.016, -0.006)
    const up = 0.265
    const lo = 0.25
    const d = end.clone().sub(shoulder)
    // Let the shoulder give a little on long or crossed reaches.
    const over = Math.max(0, d.length() - (up + lo) * 0.985)
    if (over) shoulder.addScaledVector(d.clone().normalize(), Math.min(over, 0.05))
    d.copy(end).sub(shoulder)
    const l = Math.min(d.length(), (up + lo) * 0.999)
    const dir = d.clone().normalize()
    const a = (up * up - lo * lo + l * l) / (2 * l)
    const h2 = Math.sqrt(Math.max(0, up * up - a * a))
    // Elbow hangs down and out; it swings towards wherever the palm's axis comes from.
    const pole = new THREE.Vector3(side * 0.55, -1, -0.25).addScaledVector(v([side === 1 ? -h.frame.y[0] : h.frame.y[0], h.frame.y[1], h.frame.y[2]]), -0.55)
    pole.addScaledVector(dir, -pole.dot(dir)).normalize()
    const elbow = shoulder.clone().addScaledVector(dir, a).addScaledVector(pole, h2)
    const limb = this.limbs[i]
    limb.upper.set(shoulder, elbow)
    limb.cuff.set(elbow, elbow.clone().lerp(end, 0.36))
    limb.fore.set(elbow.clone().lerp(end, 0.2), end)
  }

  private face(f: Face, time: number) {
    const brow = f.brow ?? 0
    const blinkAt = (time * 0.9) % 3.7
    const blink = blinkAt < 0.13 ? Math.sin((blinkAt / 0.13) * Math.PI) : 0
    const shut = Math.max(f.eyes ?? 0, blink, brow < 0 ? -brow * 0.18 : 0)
    this.brows.forEach((b, i) => {
      const s = i ? 1 : -1
      const up = brow > 0 ? brow * 0.016 : brow * 0.0085
      b.position.set(s * (0.036 + (brow < 0 ? brow * 0.006 : 0)), 0.041 + up, 0.0925 - Math.max(0, up) * 0.4)
      b.rotation.set(-0.25, s * 0.38, -s * (0.03 + (brow < 0 ? brow * 0.42 : brow * 0.08)))
    })
    const big = this.child ? 1.26 : 1
    this.eyes.forEach((e) => e.scale.set(big, big * (1 + Math.max(0, brow) * 0.14) * (1 - shut * 0.9), 1))
    const smile = f.mouth ?? 0.4
    const open = f.open ?? 0
    const key = `${smile.toFixed(2)}|${open.toFixed(2)}`
    if (key !== this.lastMouth) {
      this.lastMouth = key
      const w = 0.02 + Math.max(0, smile) * 0.01 - open * 0.005
      let lips = this.mouths.get(key)
      if (!lips) {
        const pts = Array.from({ length: 9 }, (_, i) => {
          const u = i / 4 - 1
          return new THREE.Vector3(u * w, (u * u - 0.5) * smile * 0.02, 0.0955 - u * u * 0.0085)
        })
        lips = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0029, 8)
        if (this.mouths.size > 300) {
          this.mouths.forEach((g) => g.dispose())
          this.mouths.clear()
        }
        this.mouths.set(key, lips)
      }
      this.mouth.geometry = lips
      this.mouth.position.set(0, -0.055, 0)
      this.mouth.visible = open < 0.3
      this.mouthOpen.position.set(0, -0.057, 0.095)
      this.mouthOpen.scale.set(w * 0.8, 0.003 + open * 0.0155, 1)
      this.mouthOpen.visible = open >= 0.3
    }
  }

  set(m: Moment, time: number) {
    const breathe = Math.sin(time * 1.7) * 0.0022
    this.torso.position.y = 0.022 + breathe
    this.torso.scale.set(this.child ? 0.8 : 1, 1, (this.child ? 0.88 : 1) + breathe * 2)
    const f = m.face
    const shake = f.head === 'shake' ? Math.sin(time * 8.5) * 0.26 * m.active : 0
    const nod = f.head === 'nod' ? Math.max(0, Math.sin(time * 9)) * 0.17 * m.active : 0
    const tilt = (((f.tilt ?? 0) * Math.PI) / 180) * m.active
    this.head.rotation.set(tilt + nod + Math.sin(time * 0.7) * 0.012, shake + Math.sin(time * 0.43) * 0.02, 0)
    this.head.position.copy(HEAD).sub(NECK).applyEuler(new THREE.Euler(tilt * 0.6 + nod * 0.6, 0, 0)).add(NECK)
    this.face(f, time)
    ;([m.main, m.other] as const).forEach((h, i) => {
      const placed = h ?? IDLE
      this.hands[i].set(placed, i === 1)
      this.arm(i as 0 | 1, placed)
    })
  }
}

let IDLE: Placed
export function setIdle(p: Placed) {
  IDLE = p
}

export async function loadSigner(base: string) {
  const load = () => new GLTFLoader().loadAsync(`${base}hands/right.glb`)
  const [a, b] = await Promise.all([load(), load()])
  return new Signer(a.scene, b.scene)
}
