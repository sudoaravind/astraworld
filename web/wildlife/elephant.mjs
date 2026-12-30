import {
  rig,
  joint,
  oval,
  eye,
  sides,
  stroke,
  tube,
  v,
  sin,
  cos,
  tau,
  pulse,
  bake,
  shadow,
  PI,
  surface,
  ramp,
  random,
  abs,
  sculpt,
} from './paint.mjs'
import { step } from './limbs.mjs'
import { hide, skinDepth } from './elephant-hide.mjs'

function pinna(g, s, young) {
  const flap = joint(g, 230, 122, s * 411)
  const rand = random(young ? 2953 : 4141+s)
  // Curled upper lobe with a forward-pointing, scalloped lower margin.
  surface(flap, 93, 86, (u, w) => {
    const t = 2 * w - 1,
      f = Math.sin(PI * u),
      e = t * t * t * t
    const rear = (1 - t) * 0.5
    const folds = sin(t * 8 + 3 * u) + 0.54 * sin(17 * t - 3 * u)
    const cut = rear ** 5 * u * (13 * sin(37 * u) + 7 * sin(81 * u) + 17 * sin(29 * u))
    const width = 50 + 255 * Math.pow(f, 0.69) + 69 * (1 - u)
    const scallop = rear**7 * (young ? 19 : 42) * Math.exp(-(((u-(s<0?.47:.62))/.032)**2))
    const x = -146 - 83 * f + width * t + cut + scallop
    const y = 376 + 69 * f - 959 * u - 80 * t * t * (1 - u) - 44 * Math.sin(PI * 0.86 * u) * t
    const lip = Math.exp(-(((u - 0.078) / 0.062) ** 2))
    const z = s * (218 + 126 * f - 227 * t + 29 * folds * f + 71 * lip - 56 * e)
    const pigment = rand()
    const shade =
      (t<-.957&&u>.086) || u < 0.076 + 0.014 * folds
        ? (young?0xb77967:0x946259)
        : u > 0.69 + 0.14 * t && pigment > 0.82
          ? pigment > 0.945
            ? 0xc28066
            : 0x945d59
          : t > 0.57
            ? 0x413849
            : 0x645363
    return [
      x,
      y,
      z,
      pigment > 0.62 && u > 0.21 && u < 0.74 && t < -0.92 ? 0x9c6659 : shade,
      (0.88 + 0.17 * folds - 0.22 * u + 0.22 * lip + .52 * rear**13) * (0.9 + 0.2 * rand()),
    ]
  })
  return flap
}
function face(g, s, young) {
  // The sheath hugs the base of the tusk and the lower jaw.
  sculpt(
    g,
    [
      [453, -198, 2, 2, 186 * s],
      [528, -204, 130, 119, 202 * s],
      [637, -258, 146, 133, 225 * s],
      [721, -304, 109, 111, 239 * s],
      [784, -331, 78, 92, 253 * s],
      [802, -344, 8, 8, 255 * s],
    ],
    (u, b) => (b < -0.57 ? 0x46364a : u > 0.66 ? 0x87605a : 0x665467),
  )
  if(!young){
    const tusk = tube(
      g,
      54,
      (u) => 69 * (1 - u ** 1.4) + 2,
      (u, w) => (w > 0.31 && w < 0.63 ? 0xc69b66 : u < 0.18 ? 0xe4b379 : 0xffe9b7),
      28,
    )
    tusk.points.forEach((p, i) => {
      const u = i / 54
      p.set(697 + 707 * u, -310 - 154 * sin(u * PI) + 45 * u, s * (259 + 146 * sin(u * 2.21)))
    })
    tusk.draw()
    tusk.mesh.userData.flex = false
  }
  // Project wrinkled lids and brow onto the same bind surface used by the skin.
  function mark(samples, thickness, tint, curve, lift) {
    const line = tube(g, samples, (u) => thickness * sin(u * PI) ** 0.57, tint, 8, v(0, 0, 1))
    line.points.forEach((p, j) => {
      const [x, y] = curve(j / samples)
      p.set(x - 1310, y - 1730, s * (skinDepth(x, y) + lift))
    })
    line.draw()
    line.mesh.userData.flex = false
  }
  for (let i = 0; i < 3; i++) {
    const a = 69 + i * 19,
      b = 43 + i * 14
    mark(
      39,
      i === 0 ? 7 : 3,
      i === 0 ? 0x382737 : 0x5a4143,
      (u) => [
        1875 + a * cos(PI * u) + i * (7 - 25 * u),
        1844 - b * sin(PI * u) - i * 8 + 5 * sin(u * 6.28 + i) + i * u * 7,
      ],
      i === 0 ? 5 : 1,
    )
  }
  mark(41, 18, 0x45313c, (u) => [1871 + 75 * cos(u * PI), 1841 + 53 * sin(u * PI)], 7)
  mark(32, 6, 0xe5a357, (u) => [1864 + 92 * cos(u * PI), 1848 + 57 * sin(u * PI) + 14 * u], 13)
  mark(31, 19, 0x805b4b, (u) => [1854 + 117 * cos(u * PI), 1860 + 59 * sin(u * PI) + 18 * u], -7)
  for (let j = 0; j < 3; j++) {
    mark(
      25,
      3,
      0x594047,
      (u) => [1803 - 99 * u + j * 12, 1847 - j * 19 + sin(4 * u + j) * 6 - (j - 1) * 16 * u],
      1,
    )
  }
}
export function make({young=false}={}) {
  const { root, body } = rig(),
    head = joint(body, 1310, 1730),
    deform = hide(body,young)
  const ears = [],
    legs = []
  const blink = eye(head, 563, 116, 383, young?49:44, 0xe4943c, 0.48)
  for (const s of sides) {
    ears.push([s, pinna(head, s, young)])
    face(head, s, young)
    for (const fore of [false, true]) {
      const x = fore ? 935 : -1120,
        z = s * (fore ? 398 : 423)
      const pad = joint(body, x, 0, z),
        floor = shadow(body, x, z, 460, 329)
      floor.position.y = 2
      legs.push({ pad, x, z, floor, fore, s, gait: fore ? 0.42 : 0.29 })
      for (let j = -2; j <= 2; j++) {
        const a = 0.505 * j
        const nail = oval(pad, 0xc5a588, 0, 0, 0, 16, 43 - 4 * abs(j), 43, 10)
        nail.geometry.rotateY(-a).translate((fore ? 238 : 221) * cos(a), 48, (fore ? 215 : 196) * sin(a))
      }
    }
  }
  const path = Array.from({ length: 265 }, () => ({})),
    lip = joint(head)
  oval(lip, 0xc88066, 0, 0, 0, 65, 44, 60)
  for (const s of sides) oval(lip, 0x2c1c29, 0, -31, s * 24, 32, 16, 19)
  stroke(lip, 0xcf8367, [44, 8, 0], [49, -74, 0], 21)
  const tail = tube(body, 43, (u) => 45 - 31 * u, 0x4a3d4b, 15, v(0, 0, 1)),
    tuft = joint(body),
    rand = random(87)
  for (let i = 0; i < 94; i++)
    stroke(
      tuft,
      i % 3 ? 0x352330 : 0x624136,
      [0, rand() * 21, 0],
      [-74 + 119 * rand(), -181 - 71 * rand(), 85 * (rand() - 0.5)],
      5,
    )
  shadow(root, -0.12, 0, 2.37, 1.06)
  bake(body)
  function pose(u, { walk = 0, scent = 0, steer = 0, gait = u, plant } = {}) {
    const t = u * tau,
      bob = 9 * sin(t) - walk * 23 * cos(2 * tau * gait)
    head.position.set(1310, 1730 + bob, 0)
    head.rotation.z = 0.032 * sin(t * 2) + 0.148 * scent
    head.rotation.y = 0.037 * sin(t) - 0.11 * scent + steer
    head.rotation.x = 0.025 * sin(t)
    head.updateMatrix()
    blink(u)
    for (const [s, flap] of ears) {
      flap.rotation.y = s * (0.1 + (young?.213:.246) * (1 + sin(t * 2 + s * 0.29)) + 0.14 * scent)
      flap.rotation.x = s * 0.065 * cos(t * 2)
    }
    for (const l of legs) {
      const offset = (l.z > 0 ? 0.5 : 0) - (l.fore ? 0.24 : 0)
      const foot = plant?.(l.x, l.z, offset)
      const [stride, lift] = step(u + offset, 995, 138, 0.66)
      l.dx = foot ? foot.x - l.x : walk * stride + (1 - walk) * (l.fore ? -1 : 1) * l.s * 87
      l.dz = foot ? foot.z - l.z : 0
      const raise = foot ? foot.lift : walk * lift
      l.ground = foot?.ground ?? 0
      l.dy = raise + l.ground
      l.bend = (l.fore ? -1 : 1) * raise * 0.76
      l.toe = -raise * 0.34
      l.pad.position.set(l.x + l.dx, l.dy, l.z + l.dz)
      l.pad.rotation.y = l.floor.rotation.y = foot?.angle ?? 0
      l.cos = cos(l.pad.rotation.y)
      l.sin = sin(l.pad.rotation.y)
      l.floor.position.x = l.x + l.dx
      l.floor.position.z = l.z + l.dz
      l.floor.scale.setScalar(1 - raise * 0.002)
    }
    let x = 2110,
      y = 1670,
      a = 0
    for (let j = 0; j < path.length; j++) {
      const k = j / (path.length - 1),
        m = path[j]
      a =
        0.24 * Math.exp(-k * 7) +
        (young?.279:.175) * sin(t - 5 * k) +
        walk * 0.226 * sin(t - k * 2) -
        1.91 * k ** 6 +
        scent * (3.6 * k + 0.57) * ramp(k, 0, 0.35)
      if (j) {
        x += 5.985 * sin(a)
        y -= 5.985 * cos(a)
      }
      m.bx = 2150 - 40 * Math.exp(-k * 11)
      m.by = 1670 - k * 1580
      m.x = x
      m.y = y
      m.c = cos(a)
      m.s = sin(a)
      m.z = 111 * k * sin(t - 2.88 * k) + 310 * steer * k * k
    }
    deform(bob, head, legs, path)
    lip.position.set(x - 1310, y - 1730, path.at(-1).z)
    lip.rotation.z = a
    tail.points.forEach((p, i) => {
      const k = i / 43
      p.set(
        -1572 - 216 * (1 - Math.exp(-k * 6)) + 43 * k * sin(t - 2 * k),
        1833 + bob - k * 1322,
        k * (287 * sin(t - k * 1.78) - 370 * steer),
      )
    })
    tail.draw()
    tuft.position.copy(tail.points.at(-1))
  }
  return {
    root,
    pose,
    clips: {
      idle: (u) => pose(u),
      walk: (u) => pose(u, { walk: 1 }),
      scent: (u) => pose(u, { scent: pulse(u, 0.04, 0.42, 0.63, 0.97) }),
    },
  }
}
