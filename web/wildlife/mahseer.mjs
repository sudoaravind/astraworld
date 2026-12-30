import {
  T,
  joint,
  surface,
  sculpt,
  eye,
  sides,
  bake,
  sin,
  cos,
  tau,
  ramp,
  mix,
  random,
} from './paint.mjs'

import { paint } from './wash.mjs'

// Calibrated in millimetres. Longitudinal stations are [x, centre, half-height,
// half-width]. Both the scale tiles and the operculum follow this same section.
const stations = [
  [-178, 2, 0, 0],
  [-168, 2, 9, 4],
  [-153, 2, 16, 9],
  [-129, 2, 17, 11],
  [-98, 2, 24, 15],
  [-60, 4, 36, 21],
  [-22, 6, 46, 27],
  [21, 6, 51, 32],
  [63, 4, 49, 35],
  [108, 0, 42, 33],
  [133, -2, 34, 28],
  [158, -6, 23, 22],
  [178, -10, 16, 15],
  [190, -12, 9, 9],
  [193, -12, 0, 0],
]

function spline(a, b, c, d, u) {
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
}

function section(x) {
  let k = 0
  while (k < stations.length - 2 && stations[k + 1][0] < x) k++
  const b = stations[k],
    c = stations[k + 1],
    a = stations[k - 1] || b,
    d = stations[k + 2] || c
  const u = (x - b[0]) / (c[0] - b[0])
  return [1, 2, 3].map((j) => spline(a[j], b[j], c[j], d[j], u))
}

function skin(s, x, a, lift = 0) {
  const [y, h, d] = section(x)
  return [x, y + (h + lift) * sin(a), s * (d + lift) * cos(a)]
}

function pigment(x, a) {
  const b = sin(a)
  if (b > 0.84) return 0x164750
  if (b > 0.62) return 0x27646b
  if (b > 0.39) return x < 108 ? 0x538081 : 0x456e66
  if (b > 0.2) return 0x9e905c
  if (b > -0.07) return 0xc69e52
  if (b > -0.32) return 0xe8b864
  if (b > -0.56) return 0xe8c888
  return 0xffedc7
}

function flanks(fish, s) {
  surface(fish, 144, 40, (u, w) => {
    const x = mix(-178, 193, u),
      a = (w - 0.5) * Math.PI
    return [...skin(s, x, a), pigment(x, a), 0.7 + 0.13 * sin(a) + 0.16 * ramp(x, 96, 153)]
  })
  // Overlapping cycloid scales. Each root starts under the skin, the rounded
  // downstream lip catches gold or silver and tapers into a single dark crescent.
  const rng = random(993)
  for (let row = -5; row <= 5; row++) {
    for (let x = 96 - Math.abs(row % 2) * 6.3; x > -165;) {
      const extent = ramp(x, -169, -36),
        length = 7.1 + 5.8 * extent
      const a = row * 0.26 + 0.038 * sin((x + 87) * 0.016) + 0.014 * (rng() - 0.5)
      const wash = 0.8 + 0.37 * rng(),
        lift = 0.62 + 0.68 * extent,
        glint = rng()
      const tint = pigment(x, a + 0.1 * (rng() - 0.5))
      surface(fish, 5, 6, (u, w, i, j) => {
        const edge = w * 2 - 1,
          wave = Math.pow(1 - edge * edge, 0.66)
        const angle = a + edge * 0.164
        const at = x + length * ((0.64 - 0.16 * edge * edge) * (1 - u) - (0.29 + 0.44 * wave) * u)
        const height = lift * wave * (1.38 * Math.pow(u, 0.7) - 0.29) - 0.25 * (1 - wave)
        const color =
          i === 5
            ? row >= 2
              ? 0x1e424e
              : 0x6f5e43
            : i === 4 && j === (glint < 0.7 ? 4 : 5) && glint > 0.18
              ? row >= 2
                ? 0x83bba8
                : 0xffda82
              : tint
        return [...skin(s, at, angle, height), color, wash * (0.72 + 0.41 * u + 0.08 * edge)]
      })
      x -= length * 0.93
    }
  }
  // Opening behind the cheek runs in an arc around the entire gill cover.
  surface(fish, 22, 48, (u, w, i) => {
    const a = (w - 0.49) * 2.6,
      arc = sin(w * Math.PI)
    const x = mix(124 - 28 * arc, 154 + 7 * arc, u)
    const color =
      i === 1
        ? 0x143846
        : i === 2
          ? 0x345651
          : i === 3
            ? 0xe9ae4e
            : a > 0.46 - 0.14 * u + 0.033 * sin(19 * u)
              ? 0x3c705f
              : a > 0.08
                ? 0xb9984d
                : a > -0.49
                  ? 0xeaba68
                  : 0xffdc9a
    return [
      ...skin(s, x, a, arc * (4.9 * (1 - u) ** 1.2 + 0.65) - 0.53),
      color,
      0.82 + 0.13 * sin(u * 11) + 0.14 * w,
    ]
  })
}

function face(fish, s) {
  // Broken dark streak over the eye, a gold return and a paired naris.
  for (const [x0, x1, base, width, lift, tint] of [
    [119, 151, 0.47, 0.072, 2.15, 0x183c46],
    [117, 153, 0.551, 0.025, 1.7, 0xffc254],
    [165, 171, 0.36, 0.065, 0.85, 0x492d26],
    [165, 172, 0.303, 0.021, 0.55, 0xfcd279],
    [110, 140, -0.54, 0.039, 2.56, 0xffdb8d],
    [108, 125, -0.451, 0.015, 3.49, 0xffecbb],
  ]) {
    surface(fish, 24, 5, (u, w) => {
      const x = mix(x0, x1, u),
        arch = sin(Math.PI * u)
      const a = base + width * arch * (w * 2 - 1) + 0.07 * arch - 0.061 * u
      return [
        ...skin(s, x, a, arch * lift * 0.44 + 0.54 + 3.47 * ramp(x, 157, 103) ** 1.35),
        tint,
        0.74 + 0.48 * u,
      ]
    })
  }
}

// The insertion and the free margin are both curves. A ray begins inside the
// flesh, gains its camber gradually, then relaxes at the softly scalloped tip.
function fin(fish, rays, base, tip, { side = 1, depth = 3, cup = 1, paired = false } = {}) {
  const mesh = surface(fish, 15, rays * 6, (u, w, i, j) => {
    const a = base(w),
      b = tip(w),
      ray = cos(w * rays * tau)
    const t = u * (1 - (1 - ray) * 0.004 * u * u)
    const arch = sin(t * Math.PI)
    const x = mix(a[0], b[0], t) - depth * arch
    const y = mix(a[1], b[1], t) + cup * arch * (1.3 - 3 * w)
    const z = side * (mix(a[2], b[2], t) + arch * (depth * (0.12 + 0.39 * sin(Math.PI * w)) + 0.32 * ray))
    const tint =
      j === 0 || (j === 1 && u < 0.65)
        ? 0x5fa39c
        : i === 15
          ? 0x367e8e
          : j % 6 === 0
            ? 0x3e8292
            : j % 6 === 1
              ? 0x20516d
              : j % 6 === 5
                ? 0x276179
                : 0x245b71
    return [x, y, z, tint, 0.72 + 0.43 * u + 0.13 * sin(w * 17 + u * 2) + 0.07 * ray]
  })
  mesh.userData.flex = true
  mesh.userData.paired = paired
  return mesh
}

function fins(fish) {
  // Dorsal and anal fins.
  fin(
    fish,
    10,
    (w) => [23 - 66 * w, 42 - 12 * w, 0],
    (w) => [
      -16 - 50 * w - 3 * sin(w * 5),
      101 - 54 * w - 9 * sin(Math.PI * w) + 2 * sin(7 * w) - 7 * Math.exp(-w * 38),
      0,
    ],
  )
  fin(
    fish,
    6,
    (w) => [-61 - 34 * w, -19 + 7 * w, 0],
    (w) => [-106 - 17 * w, -59 + 38 * w + 2 * sin(5 * w) + 4 * Math.exp(-w * 33), 0],
    { cup: -1 },
  )
  // A single uninterrupted web connects both lobes of the forked caudal.
  fin(
    fish,
    18,
    (w) => [-142 + 4 * cos(w * tau), -13 + 30 * w, 0],
    (w) => {
      const f = 2 * w - 1,
        a = Math.abs(f)
      return [-197 - 68 * (1 - cos(a * Math.PI)) * 0.5, 1 + 67 * f + 3 * sin(f * Math.PI), 0]
    },
  )
  for (const s of sides) {
    fin(
      fish,
      8,
      (w) => [14 - 22 * w, -31 + 4 * w, 10],
      (w) => [
        -28 - 36 * w - 4 * sin(w * 3),
        -74 + 27 * w + 3 * sin(4 * w) + 5 * Math.exp(-w * 19),
        27 - 7 * w,
      ],
      { side: s, cup: -1, paired: true },
    )
    fin(
      fish,
      9,
      (w) => [107 - 11 * w, -24 + 15 * w, 24 + 5 * w],
      (w) => [
        39 - 25 * w - 6 * sin(w * 3),
        -53 + 36 * w + 4 * sin(5 * w) + 5 * Math.exp(-w * 28),
        53 - 8 * w,
      ],
      { side: s, cup: -1, depth: 6, paired: true },
    )
  }
}

function barbels(fish, s) {
  for (const [x, y, z, length] of [
    [168, -16, 16, 42],
    [183, -17, 10, 23],
  ]) {
    surface(fish, 15, 8, (u, w) => {
      const r = 1.38 * (1 - u ** 1.4)
      return [
        x - length * u,
        y - 16 * u - 5 * sin(u * Math.PI) + r * cos(w * tau),
        s * (z + 18 * u + 6 * sin(u * Math.PI) + r * sin(w * tau)),
        u > 0.76 ? 0xf2c674 : 0xb17636,
      ]
    })
  }
}

// The native study's sculpt, scales, gill covers and fin rays are common
// to every shoal. Bind them once. Each swimmer only streams its moving
// positions and normals while it is breaking the surface.
function scales() {
  const fish = joint()
  for (const s of sides) {
    flanks(fish, s)
    face(fish, s)
    barbels(fish, s)
  }
  eye(fish, 153, 1, 20.1, 8.6, 0xffbc27, 0.21)
  sculpt(
    fish,
    [
      [165, -13, 0, 0],
      [172, -14, 3, 13],
      [178, -12, 5.1, 16],
      [185, -11, 5.7, 14],
      [193, -11, 3.8, 7],
      [195, -12, 0, 0],
    ],
    (u, b) => (b < -0.56 ? 0x7e3825 : b < 0.29 ? 0xb6602c : 0xe59843),
    26,
  )
  sculpt(
    fish,
    [
      [172, -16, 0, 0],
      [180, -16, 1.25, 16],
      [187, -16, 2.35, 13],
      [193, -15, 1.6, 6],
      [194, -15, 0, 0],
    ],
    0x401f22,
    20,
  )
  sculpt(
    fish,
    [
      [160, -17, 0, 0],
      [174, -19, 7, 14],
      [185, -19, 5, 13],
      [191, -18, 3, 9],
      [193, -18, 0, 0],
    ],
    (u, b) => (b < -0.53 ? 0xffdaa1 : b > 0.55 ? 0xc2763e : 0xeea856),
    26,
  )
  fins(fish)
  bake(fish)
  fish.updateMatrixWorld(true)
  const parts = [], web = []
  fish.traverse((mesh) => {
    if (!mesh.geometry) return
    const g = mesh.geometry.applyMatrix4(mesh.matrixWorld)
    const { position, uv } = g.attributes
    for (let i = 0; i < position.count; i++) {
      web.push(mesh.userData.paired ? uv.getX(i) ** 1.8 : 0)
      // Project across the whole flank to avoid a repeated mark on every scale.
      uv.setXY(i, (position.getX(i) + 270) * 0.0023,
        0.5 + 0.004 * position.getY(i) + 0.0025 * position.getZ(i))
    }
    parts.push(g)
  })
  const geometry = T.mergeGeometries(parts)
  const { position, normal, color, uv } = geometry.attributes
  const samples = []
  for (let i = 0; i < position.count; i++) if (position.getX(i) < hinge) samples.push(i)
  return {
    color, uv, index:geometry.index, p:position.array, n:normal.array,
    samples:new Uint32Array(samples), mask:new Float32Array(web),
  }
}

const hinge = 94, size = 364
let bind

export function mahseer() {
  const {p,n,mask,samples,index,color,uv} = bind ??= scales()
  const g = new T.BufferGeometry()
  const moving = array => new T.BufferAttribute(array.slice(),3).setUsage(T.DynamicDrawUsage)
  const position = moving(p), normal = moving(n)
  g.setIndex(index)
  g.setAttribute('position',position)
  g.setAttribute('normal',normal)
  g.setAttribute('color',color)
  g.setAttribute('uv',uv)
  const fish = joint(), body = new T.Mesh(g,paint)
  body.name = 'Mahseer · scales, barbels and caudal fin'
  body.frustumCulled = false
  body.scale.setScalar(.000531)
  fish.add(body)
  const X = new Float32Array(size), Z = new Float32Array(size)
  const S = new Float32Array(size), C = new Float32Array(size)

  // Integrate tangent angles to preserve length from the operculum to
  // the forked tail. The eye and the forward part of the cheek stay rigid.
  function swim(t,speed=.73,burst=0) {
    X[0] = hinge
    Z[0] = S[0] = 0
    C[0] = 1
    for (let i = 1; i < size; i++) {
      const k = i / 360
      const angle = speed * (0.15 * k + 0.93 * k * k) * sin(t - 5.16 * k) + burst * 0.56 * k
      S[i] = sin(angle)
      C[i] = cos(angle)
      X[i] = X[i - 1] - C[i]
      Z[i] = Z[i - 1] + S[i]
    }
    const fan = (0.42 + 0.58 * (1 - speed)) * sin(t - 0.38)
    const out = position.array,
      ns = normal.array
    for (let i = 0; i < samples.length; i++) {
      const k = samples[i],
        j = k * 3,
        d = hinge - p[j],
        a = Math.floor(d),
        f = d - a
      const s = mix(S[a], S[a + 1], f),
        c = mix(C[a], C[a + 1], f)
      const z = p[j + 2]
      let off = z
      if (mask[k]) {
        off += Math.sign(z) * mask[k] * 11 * fan
        out[j + 1] = p[j + 1] + mask[k] * 5 * fan
      }
      out[j] = mix(X[a], X[a + 1], f) + off * s
      out[j + 2] = mix(Z[a], Z[a + 1], f) + off * c
      ns[j] = c * n[j] + s * n[j + 2]
      ns[j + 2] = c * n[j + 2] - s * n[j]
    }
    position.needsUpdate = normal.needsUpdate = true
    body.rotation.set(.05*sin(t)+burst*.19,-Math.PI/2+speed*.092*sin(t+1.12)-burst*.28,0,'YXZ')
  }
  swim(0,.35)
  return {fish,swim}
}
