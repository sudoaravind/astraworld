import * as T from '../vendor/three.js'
export { T }
export const { sin, cos, PI, sqrt, abs, max, min, atan2 } = Math,
  tau = 2 * PI,
  sides = [-1, 1]
export const v = (...a) => new T.Vector3(...a),
  mix = (a, b, t) => a + (b - a) * t
export const sat = (x) => min(1, max(0, x)),
  ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x))
export const ramp = (x, a, b) => ease((x - a) / (b - a)),
  pulse = (x, a, b, c, d) => ramp(x, a, b) * ramp(x, d, c)
export const ink = 0x121729,
  cream = 0xffedbc,
  gold = 0xffb633
export function joint(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent?.add(g)
  g.position.set(x, y, z)
  return g
}
// Millimetres inside a rig. Outside, the transform and all paths use garden metres.
export function rig() {
  const root = joint(),
    body = joint(root)
  body.scale.setScalar(0.001)
  return { root, body }
}
import { paint } from './wash.mjs'
const color = new T.Color()
export function surface(g, n, m, sample, material = paint) {
  const p = [],
    c = [],
    uv = [],
    idx = []
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const u = i / n,
        w = j / m,
        [x, y, z, tint, light = 1] = sample(u, w, i, j)
      p.push(x, y, z)
      color.setHex(tint)
      c.push(color.r * light, color.g * light, color.b * light)
      uv.push(u, w)
      const k = i * (m + 1) + j
      if (i < n && j < m) idx.push(k, k + 1, k + m + 1, k + m + 1, k + 1, k + m + 2)
    }
  const geo = new T.BufferGeometry()
  for (const [name, arr, size] of [
    ['position', p, 3],
    ['uv', uv, 2],
    ['color', c, 3],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(arr, size))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, material)
  g.add(mesh)
  return mesh
}
// Cross-sections along the muzzle axis, [x, centre height, half height, half width, lateral offset].
export function form(g, rows, tint, m = 28) {
  return surface(g, rows.length - 1, m, (u, w, i) => {
    const [x, y, h, d, z = 0] = rows[i],
      a = w * tau,
      b = cos(a),
      s = sin(a)
    return [
      x,
      y + b * h,
      z + s * d,
      typeof tint === 'function' ? tint(u, b, s, i, w) : tint,
      0.94 + 0.06 * b + 0.042 * sin(17 * a + u * 3),
    ]
  })
}
export function oval(g, tint, x, y, z, l, h, d, n = 12) {
  return form(
    g,
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i * PI) / n
      return [x - l * cos(a), y, h * sin(a), d * sin(a), z]
    }),
    tint,
    n * 2,
  )
}
export function stroke(g, tint, a, b, r, w = r, taper = 0.15, n = 8) {
  const axis = v(...b).sub(v(...a)),
    length = axis.length()
  const mesh = form(
    g,
    [
      [0, 0, 0, 0],
      [0.09 * length, 0, r * 0.73, w * 0.73],
      [length * 0.29, 0, r, w],
      [length * 0.7, 0, 0.64 * r, 0.64 * w],
      [length, 0, r * taper, w * taper],
      [length, 0, 0, 0],
    ],
    tint,
    n,
  )
  mesh.geometry
    .applyQuaternion(new T.Quaternion().setFromUnitVectors(v(1, 0, 0), axis.normalize()))
    .translate(...a)
  return mesh
}
export function bead(g, tint, a, b, r, d = r) {
  const mid = a.map((x, i) => (x + b[i]) / 2),
    axis = v(...b).sub(v(...a))
  const mesh = oval(g, tint, 0, 0, 0, 0.55 * axis.length(), r, d, 10)
  mesh.geometry
    .applyQuaternion(new T.Quaternion().setFromUnitVectors(v(1, 0, 0), axis.normalize()))
    .translate(...mid)
  return mesh
}
export function eye(g, x, y, z, r, iris = 0xbf6624, angle = 0.3) {
  const lids = []
  for (const s of sides) {
    const e = joint(g, x, y, s * z)
    e.rotation.y = s * angle
    oval(e, ink, 0, 0, 0, r * 1.2, r * 1.12, r * 0.55)
    oval(e, iris, 0.08 * r, 0, 0.24 * r * s, r, r, r * 0.45)
    oval(e, 0x090e1b, 0.17 * r, 0.05 * r, 0.44 * r * s, 0.82 * r, 0.9 * r, 0.37 * r)
    oval(e, 0xfff9d8, 0.48 * r, 0.45 * r, 0.779 * r * s, 0.22 * r, 0.22 * r, 0.08 * r, 7)
    oval(e, 0x84dbe9, -0.31 * r, -0.46 * r, 0.75 * r * s, 0.13 * r, 0.085 * r, 0.055 * r, 6)
    lids.push(e)
  }
  return (t) => {
    for (const e of lids) e.scale.y = 1 - 0.96 * pulse(t, 0.68, 0.706, 0.713, 0.755)
  }
}
// Consolidate all fixed paint on each joint into one draw.
export function bake(g) {
  const batch = []
  for (const child of [...g.children]) {
    if (child.isGroup) bake(child)
    else if (child.material === paint && !child.userData.flex) batch.push(child)
  }
  if (batch.length < 2) return
  const mesh = new T.Mesh(T.mergeGeometries(batch.map((m) => m.geometry)), paint)
  for (const m of batch) {
    g.remove(m)
    m.geometry.dispose()
  }
  g.add(mesh)
}
// Parallel cross sections for a bending spine. Centreline samples in local mm.
export function tube(g, n, radius, tint, m = 16, up = v(0, 1, 0)) {
  const mesh = surface(g, n, m, (u, w, i, j) => [
    0,
    0,
    0,
    typeof tint === 'function' ? tint(u, w, i, j) : tint,
    0.97 + 0.05 * sin(w * 73 + i * 0.6),
  ])
  mesh.frustumCulled = false
  mesh.userData.flex = true
  const { position, normal } = mesh.geometry.attributes,
    dir = v(),
    a = v(),
    b = v()
  const points = Array.from({ length: n + 1 }, () => v()),
    radii = points.map((_, i) => radius(i / n))
  const ring = Array.from({ length: m + 1 }, (_, j) => [cos((tau * j) / m), sin((tau * j) / m)])
  function draw() {
    for (let i = 0; i <= n; i++) {
      dir.subVectors(points[min(i + 1, n)], points[max(i - 1, 0)]).normalize()
      b.crossVectors(dir, up).normalize()
      a.crossVectors(b, dir)
      const p = points[i],
        r = radii[i]
      for (let j = 0; j <= m; j++) {
        const [c, s] = ring[j],
          x = a.x * c + b.x * s,
          y = a.y * c + b.y * s,
          z = a.z * c + b.z * s,
          k = i * (m + 1) + j
        position.setXYZ(k, p.x + r * x, p.y + r * y, p.z + r * z)
        normal.setXYZ(k, x, y, z)
      }
    }
    position.needsUpdate = normal.needsUpdate = true
  }
  return { points, draw, mesh }
}
export function shadow(parent, x, z, w, d) {
  const g = joint(parent, x, 0.0001, z)
  const mesh = surface(
    g,
    10,
    44,
    (u, t) => [w * u * cos(t * tau), 0, d * u * sin(t * tau), 0xffffff],
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader:
        'varying float r;void main(){r=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying float r;void main(){gl_FragColor=vec4(.025,.079,.117,.56*(1.-smoothstep(.08,1.,r)));}',
    }),
  )
  mesh.userData.groundShadow = true
  return g
}
// Soft contour through hand-authored transverse sections. Subdivisions
// are also pigment samples, letting the fringe follow the underpainting.
export function sculpt(g, rows, tint, m = 52, steps = 5) {
  const sections = []
  for (let i = 0; i < rows.length - 1; i++)
    for (let k = 0; k < steps; k++) {
      const u = k / steps
      sections.push(
        rows[i].map((a, j) => {
          const b = rows[i + 1][j],
            l = rows[i - 1]?.[j] ?? a,
            r = rows[i + 2]?.[j] ?? b
          return a + 0.5 * u * (b - l + u * (2 * l - 5 * a + 4 * b - r + u * (3 * (a - b) + r - l)))
        }),
      )
    }
  sections.push(rows.at(-1))
  return form(g, sections, tint, m)
}
export function random(seed = 937) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
// Grow tapered, swept marks in the local tangent plane. Preserve the skin
// normal across the vane, as on the feather underpainting in Pip's atelier.
export function coat(mesh, count, length, width, flow = [-1, -0.4, 0], lift = 0.21) {
  const { position: P, normal: N, color: C, uv: U } = mesh.geometry.attributes,
    index = mesh.geometry.index.array
  const rng = random(23 + count),
    pos = [],
    col = [],
    norm = [],
    uv = [],
    faces = []
  const point = v(),
    normal = v(),
    rgb = v(),
    direction = v(),
    across = v(),
    coord = new T.Vector2()
  const cumulative = [],
    one = v(),
    two = v(),
    three = v()
  let sum = 0
  for (let i = 0; i < index.length; i += 3) {
    one.fromBufferAttribute(P, index[i])
    two.fromBufferAttribute(P, index[i + 1])
    three.fromBufferAttribute(P, index[i + 2])
    sum += two.sub(one).cross(three.sub(one)).length()
    cumulative.push(sum)
  }
  for (let k = 0; k < count; k++) {
    let lo = 0,
      hi = cumulative.length - 1,
      area = rng() * sum
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (cumulative[mid] < area) lo = mid + 1
      else hi = mid
    }
    const b = sqrt(rng()),
      c = rng()
    point.setScalar(0)
    normal.setScalar(0)
    rgb.setScalar(0)
    coord.setScalar(0)
    for (let j = 0; j < 3; j++) {
      const w = j === 0 ? 1 - b : j === 1 ? b * (1 - c) : b * c,
        i = index[3 * lo + j]
      point.addScaledVector(one.fromBufferAttribute(P, i), w)
      normal.addScaledVector(one.fromBufferAttribute(N, i), w)
      rgb.addScaledVector(one.fromBufferAttribute(C, i), w)
      coord.x += w * U.getX(i)
      coord.y += w * U.getY(i)
    }
    normal.normalize()
    const comb = typeof flow === 'function' ? flow(point, normal) : flow
    if (!comb) continue
    direction.set(...comb).addScaledVector(normal, -normal.dot(direction))
    across.crossVectors(normal, direction).normalize()
    direction.normalize().addScaledVector(across, (rng() - 0.5) * 0.47)
    // Shorten and narrow facial down approaching the eyes and bill.
    const scale = comb[3] ?? 1
    const len = length * scale * (0.48 + rng() * 0.79),
      w = width * scale * (0.23 + rng() * 0.83),
      shade = 0.62 + rng() * 0.86,
      curve = (rng() - 0.5) * w
    const base = pos.length / 3
    for (const [t, s] of [
      [0, 0],
      [0.39, -1],
      [0.39, 1],
      [0.81, -0.55],
      [0.81, 0.49],
      [1, 0],
    ]) {
      const q = one
        .copy(point)
        .addScaledVector(direction, t * len)
        .addScaledVector(across, s * w + curve * t * t)
        .addScaledVector(normal, (lift * t * (1.46 - 0.46 * t) - 0.04) * len)
      pos.push(q.x, q.y, q.z)
      norm.push(normal.x, normal.y, normal.z)
      const f = shade * (0.81 + t * 0.36)
      col.push(rgb.x * f, rgb.y * f, rgb.z * f)
      uv.push(coord.x - t * 0.068, coord.y + s * 0.006)
    }
    for (const i of [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]) faces.push(base + i)
  }
  const geo = new T.BufferGeometry()
  for (const [name, arr, size] of [
    ['position', pos, 3],
    ['normal', norm, 3],
    ['color', col, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(arr, size))
  geo.setIndex(faces)
  const fur = new T.Mesh(geo, paint)
  mesh.parent.add(fur)
  return fur
}
// Bind painted fibres to the moving frame of a tail, in longitudinal mm.
export function plume(g, spine, length, radius, count, len, width) {
  const rows = spine.points.map((_, i, a) => [
    (i * length) / (a.length - 1),
    0,
    radius(i / (a.length - 1)),
    radius(i / (a.length - 1)),
  ])
  const base = form(
    g,
    rows,
    (u, b, s, i, w) =>
      length > 300 ? 0x895c3c : u > 0.88 ? 0xe4ceb1 : sin(w * 62 + u * 8) > 0.27 ? 0xcaa87f : 0x584036,
    32,
  )
  const fur = coat(base, count, len, width, (p, n) => [1, n.y * 0.6, n.z * 0.6], 0.43)
  g.remove(base)
  base.geometry.dispose()
  fur.userData.flex = true
  fur.frustumCulled = false
  const { position, normal } = fur.geometry.attributes,
    rest = position.array.slice(),
    N = normal.array.slice(),
    P = spine.points,
    n = P.length - 1
  const frames = P.map(() => v())
  return () => {
    for (let j = 0; j <= n; j++) frames[j].subVectors(P[min(n, j + 1)], P[max(j - 1, 0)]).normalize()
    for (let i = 0; i < rest.length; i += 3) {
      const u = (rest[i] * n) / length,
        j = max(0, min(Math.floor(u), n - 1)),
        t = u - j,
        r = rest[i + 1],
        d = rest[i + 2]
      const a = P[j],
        b = P[j + 1],
        x = mix(frames[j].x, frames[j + 1].x, t),
        y = mix(frames[j].y, frames[j + 1].y, t)
      position.array[i] = mix(a.x, b.x, t) - r * y
      position.array[i + 1] = mix(a.y, b.y, t) + r * x
      position.array[i + 2] = mix(a.z, b.z, t) + d
      normal.array[i] = -N[i + 1] * y
      normal.array[i + 1] = N[i + 1] * x
    }
    position.needsUpdate = normal.needsUpdate = true
  }
}
