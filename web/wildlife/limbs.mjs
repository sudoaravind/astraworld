import {
  T,
  shadow,
  coat,
  sculpt,
  bead,
  stroke,
  v,
  joint,
  oval,
  form,
  cos,
  sin,
  sqrt,
  max,
  min,
  atan2,
  PI,
  cream,
  ink,
  mix,
  ease,
} from './paint.mjs'
// Two-link solve in a sagittal plane. Keep the pad level while the knee
// advances (hind) or elbow folds back (fore). Local +X runs down each bone.
export function leg(
  g,
  { x, y, z, a, b, r, w, d, length, fur, foot, nail = ink, heavy = false, hand = false },
) {
  const side = Math.sign(z),
    front = x > 0,
    pad = joint(g),
    bend = front ? -1 : 1
  const skin = joint(g)
  // Ring centres are deformed along a rounded two-bone chain. The extra
  // upper rings sink into the chest and wrap over the shoulder and haunch.
  const sections = [
    [-0.92 * r, 0, 0, 0],
    [-0.74 * r, 0, r * 0.61, r * 0.57],
    [-0.4 * r, 0, r * 0.93, r * 0.9],
    [0, 0, r, r],
    [0.27 * a, 0, r * 0.98, r * 0.97],
    [0.57 * a, 0, r * 0.72 + w * 0.28, r * 0.61 + w * 0.39],
    [0.87 * a, 0, w * 1.12, w * 1.11],
    [a, 0, w * 1.028, w],
    [a + 0.14 * b, 0, w * 0.98, w * 0.97],
    [a + 0.38 * b, 0, w * 0.86 + d * 0.14, w * 0.8 + d * 0.2],
    [a + 0.68 * b, 0, w * 0.29 + d * 0.71, w * 0.25 + d * 0.75],
    [a + 0.88 * b, 0, d, d],
    [a + b, 0, d * 1.04, d * 1.04],
    [a + b + 0.49 * d, 0, 0, 0],
  ]
  const mesh = sculpt(
    skin,
    sections,
    (u, h, t, i) => (heavy && i > 26 && i % 4 === 2 ? 0x536078 : fur),
    28,
    4,
  )
  if (!heavy) coat(mesh, 1470, r * 0.47, r * 0.083, [1, 0.03, 0.08 * side], 0.19)
  const parts = skin.children.map((o) => {
    o.frustumCulled = false
    o.userData.flex = true
    const { position, normal } = o.geometry.attributes
    return { position, normal, rest: position.array.slice(), norm: normal.array.slice() }
  })
  const height = heavy ? d * 0.66 : d * 0.82
  const floor = shadow(g, 0, z, 1.51 * length, d * 2.27)
  floor.position.y = 0.4
  if (heavy) {
    const footMesh = sculpt(
      pad,
      [
        [-height, 0, d * 0.93, d],
        [-height * 0.72, 0, d * 1.12, d * 1.12],
        [-height * 0.2, 0, d * 1.13, d * 1.12],
        [height * 0.5, 0, d * 1.04, d],
        [height * 1.15, 0, d * 0.94, d * 0.97],
        [height * 1.5, 0, 0, 0],
      ],
      fur,
      36,
    )
    footMesh.geometry.rotateZ(Math.PI / 2)
    for (let i = -2; i <= 2; i++) {
      const angle = i * 0.5
      oval(
        pad,
        nail,
        d * 1.054 * cos(angle),
        -height * 0.54,
        d * 1.061 * sin(angle),
        d * 0.16,
        d * 0.25,
        d * 0.19,
        10,
      )
    }
  } else {
    oval(pad, foot, length * 0.16, 0, 0, length * 0.57, height, d * 1.09)
    for (let i = -2; i <= 2; i++) {
      const l = length * (1.12 - 0.068 * i * i),
        off = i * d * 0.416
      const m = [l * 0.77, -height * 0.37, off]
      bead(pad, foot, [length * 0.35, 0, off * 0.89], m, d * 0.253)
      bead(pad, foot, m, [l, -height * 0.73, off * 1.16], d * 0.192)
      stroke(
        pad,
        ink,
        [l * 0.91, -height * 0.6, off * 1.15],
        [l * 1.064, -height * 0.97, off * 1.2],
        d * 0.141,
      )
    }
    if (hand)
      bead(pad, foot, [0, 0, -side * d * 0.6], [length * 0.72, height * 0.19, -side * d * 1.38], d * 0.32)
  }
  return {
    x,
    y,
    z,
    height,
    pad,
    solve(ox, oy, px, py, tilt = 0) {
      const dx = px - ox,
        dy = py + height - oy,
        L = sqrt(dx * dx + dy * dy)
      const f = atan2(dy, dx) + bend * Math.acos(min(1, max(-1, (a * a + L * L - b * b) / (2 * a * L))))
      const kx = ox + a * cos(f),
        ky = oy + a * sin(f)
      floor.position.x = px + length * 0.21
      floor.scale.setScalar(0.6 + 0.4 * Math.exp(-py / d))
      // Quadratic easing across the elbow avoids a sharp corner at full flexion.
      const ax = cos(f),
        ay = sin(f),
        bx = (px - kx) / b,
        by = (py + height - ky) / b,
        h = 0.33 * Math.min(a, b)
      for (const { position, normal, rest, norm } of parts) {
        for (let i = 0; i < rest.length; i += 3) {
          const j = rest[i] - a,
            q = rest[i + 1],
            t = min(1, max(0, (j + h) / (2 * h))),
            l = j > h ? j : h * t * t
          const dx = mix(ax, bx, t),
            dy = mix(ay, by, t),
            len = Math.hypot(dx, dy)
          position.array[i] = kx + (j - l) * ax + l * bx - (q * dy) / len
          position.array[i + 1] = ky + (j - l) * ay + l * by + (q * dx) / len
          position.array[i + 2] = z + rest[i + 2]
          normal.array[i] = (norm[i] * dx - norm[i + 1] * dy) / len
          normal.array[i + 1] = (norm[i] * dy + norm[i + 1] * dx) / len
        }
        position.needsUpdate = normal.needsUpdate = true
      }
      pad.position.set(px, py + height, z)
      pad.rotation.z = tilt
    },
  }
}
export function step(phase, stride, lift, stance = 0.6) {
  const t = phase - Math.floor(phase),
    s = (t - stance) / (1 - stance)
  return t < stance ? [stride * (0.5 - t / stance), 0] : [stride * (ease(s) - 0.5), lift * sin(s * PI) ** 2]
}
