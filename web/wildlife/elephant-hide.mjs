import { T, v, sin, cos, abs, sqrt, ramp, mix, sat, random } from './paint.mjs'
import { paint } from './wash.mjs'

// Sagittal outline, top line to belly, in mm. A single signed field joins all
// these sections before triangulation. There are no sockets or capped joints.
const back = [
  [-1686, 1750, 1750, 1],
  [-1610, 2000, 1360, 326],
  [-1410, 2220, 1130, 549],
  [-1140, 2350, 1030, 668],
  [-865, 2410, 971, 695],
  [-430, 2495, 857, 794],
  [40, 2490, 813, 782],
  [510, 2414, 886, 696],
  [855, 2394, 1015, 652],
  [1110, 2285, 1145, 559],
  [1310, 2325, 1210, 518],
  [1510, 2230, 1340, 410],
  [1650, 1780, 1780, 1],
]
const skull = [
  [1010, 1830, 1830, 1],
  [1220, 2230, 1310, 455],
  [1450, 2430, 1230, 525],
  [1610, 2480, 1240, 512],
  [1745, 2450, 1340, 455],
  [1840, 2370, 1435, 416],
  [1905, 2210, 1460, 399],
  [2010, 2100, 1510, 352],
  [2125, 2020, 1540, 274],
  [2220, 1910, 1610, 191],
  [2265, 1780, 1780, 1],
]
// Vertical sections run up from the soles. Centre X, half depth, half width, centre Z.
const fore = [
  [-34, 936, 213, 195, 398],
  [12, 938, 246, 223, 398],
  [89, 936, 244, 219, 398],
  [148, 933, 222, 205, 399],
  [198, 927, 205, 182, 399],
  [236, 929, 213, 193, 397],
  [365, 919, 199, 174, 391],
  [530, 905, 217, 190, 380],
  [641, 887, 217, 197, 384],
  [835, 825, 221, 202, 389],
  [997, 785, 257, 230, 399],
  [1164, 817, 306, 254, 405],
  [1400, 901, 356, 295, 403],
  [1640, 922, 377, 308, 388],
  [1870, 934, 290, 266, 344],
  [2150, 918, 1, 1, 319],
]
const hind = [
  [-34, -1124, 206, 185, 423],
  [20, -1120, 232, 199, 423],
  [96, -1121, 226, 196, 422],
  [163, -1131, 209, 173, 419],
  [204, -1137, 204, 166, 418],
  [242, -1154, 220, 184, 418],
  [335, -1176, 186, 165, 413],
  [540, -1113, 208, 188, 410],
  [808, -1026, 245, 224, 423],
  [994, -992, 312, 260, 433],
  [1200, -1042, 412, 298, 426],
  [1504, -1130, 482, 342, 399],
  [1800, -1151, 419, 303, 348],
  [2100, -1112, 280, 201, 313],
  [2220, -1060, 1, 1, 218],
]
const nose = [
  [81, 2150, 1, 1, 0],
  [110, 2150, 68, 61, 0],
  [312, 2150, 88, 84, 0],
  [616, 2150, 114, 109, 0],
  [932, 2150, 147, 141, 0],
  [1168, 2150, 188, 182, 0],
  [1392, 2117, 229, 238, 0],
  [1559, 2075, 255, 268, 0],
  [1790, 2020, 240, 304, 0],
  [1930, 2010, 161, 207, 0],
  [2030, 2005, 1, 1, 0],
]
function at(rows, t) {
  if (t < rows[0][0] || t > rows.at(-1)[0]) return
  let i = 0
  while (rows[i + 1][0] < t) i++
  const a = rows[i],
    b = rows[i + 1],
    l = rows[i - 1] || a,
    r = rows[i + 2] || b,
    u = (t - a[0]) / (b[0] - a[0])
  return a.map((s, j) => {
    const k = b[j] - s,
      m = ((b[j] - l[j]) * (b[0] - a[0])) / (b[0] - l[0]),
      n = ((r[j] - s) * (b[0] - a[0])) / (r[0] - a[0])
    return s + u * (m + u * (3 * k - 2 * m - n + u * (m + n - 2 * k)))
  })
}
function union(a, b, k) {
  const h = Math.max(0, k - abs(a - b))
  return Math.min(a, b) - (h * h) / (4 * k)
}
const spot = (x, y, w, h) => Math.exp(-((x / w) ** 2 + (y / h) ** 2))
function vertical(p, x, z) {
  if (!p) return 1500
  const dx = (x - p[1]) / p[2],
    dz = (z - p[4]) / p[3]
  return (sqrt(dx * dx + dz * dz) - 1) * Math.min(p[2], p[3])
}
function sagittal(p, y, z) {
  if (!p) return 1500
  const h = Math.max(0.1, (p[1] - p[2]) * 0.5),
    dy = (y - p[2] - h) / h,
    dz = z / p[3]
  return (sqrt(dy * dy + dz * dz) - 1) * Math.max(90, Math.min(h, p[3]))
}
const step = 23,
  nx = 188,
  ny = 116,
  nz = 80,
  sy = nx,
  sz = nx * ny
const X = (i) => -1772 + i * step,
  Y = (j) => -59 + j * step,
  Z = (k) => step * (k - 39.5)

function forehead(S, N, x, y, z) {
  let b = sagittal(S, y, z)
  if (x > 1330) {
    // Twin domes and a recessed socket under a projecting brow.
    if (y > 2250) b += 52 * spot(x - 1580, z, 210, 98)
    if (x > 1650 && x < 2090) {
      b += 29 * spot(x - 1880, y - 1845, 85, 63) - 42 * spot(x - 1870, y - 1917, 126, 52)
      b -= 64 * spot(x - 1970, y - 1540, 161, 148)
      b -= 32 * spot(x - 1784, y - 1686, 132, 117)
      b += 23 * spot(x - 1904, y - 1717, 75, 39)
    }
    b = union(b, vertical(N, x, z), 182)
  }
  return b
}
export function skinDepth(x, y) {
  const S = at(skull, x),
    N = at(nose, y)
  let left = 0,
    right = 600
  for (let pass = 0; pass < 12; pass++) {
    const z = (left + right) / 2
    if (forehead(S, N, x, y, z) < 0) left = z
    else right = z
  }
  return left
}
function field() {
  const d = new Float32Array(nx * ny * nz)
  const B = [],
    S = []
  for (let i = 0; i < nx; i++) {
    B.push(at(back, X(i)))
    S.push(at(skull, X(i)))
  }
  for (let j = 0; j < ny; j++) {
    const y = Y(j),
      F = at(fore, y),
      H = at(hind, y),
      N = at(nose, y)
    for (let i = 0; i < nx; i++) {
      const x = X(i)
      for (let k = 0; k < nz / 2; k++) {
        const z = abs(Z(k))
        let a = sagittal(B[i], y, z)
        a = union(a, vertical(x < 0 ? H : F, x, z), 207)
        // The blade rises behind the ear. Cut a shallower hollow at
        // the neck and a soft fold where the foreleg turns under it.
        if(y>855&&z>325&&x>100&&x<1310){
          const ridge=x-803+.409*(y-1693)
          const relief=58*spot(ridge,y-1684,168,387)
            -29*spot(ridge+231,y-1570,119,337)
            -37*spot(ridge-302,y-1610,92,422)
          a-=relief*ramp(z,325,527)
        }
        if (x > 970) a = union(a, forehead(S[i], N, x, y, z), 145)
        const q = i + j * sy
        d[q + k * sz] = d[q + (nz - 1 - k) * sz] = Math.max(-y, a)
      }
    }
  }
  return d
}

// Average crossings of all twelve voxel edges. Each cut grid edge has exactly
// one dual quad, including the transitions into the legs and trunk.
function envelope() {
  const d = field(),
    ids = new Int32Array(d.length),
    positions = [],
    index = []
  const corners = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1],
    axis = [1, sy, sz]
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const q = i + j * sy + k * sz,
          inside = d[q] < 0
        let n = 0
        while (n < 8 && d[q + corners[n]] < 0 === inside) n++
        if (n === 8) continue
        let x = 0,
          y = 0,
          z = 0,
          count = 0
        for (let a = 0; a < 3; a++)
          for (let s = 0; s < 8; s++) {
            if (s & (1 << a)) continue
            const u = q + corners[s],
              p = d[u],
              r = d[u + axis[a]]
            if (p < 0 === r < 0) continue
            const t = p / (p - r)
            x += (s & 1) + (a === 0 ? t : 0)
            y += ((s >> 1) & 1) + (a === 1 ? t : 0)
            z += (s >> 2) + (a === 2 ? t : 0)
            count++
          }
        const A = (ids[q] = positions.length / 3)
        positions.push(X(i + x / count), Y(j + y / count), Z(k + z / count))
        for (let a = 0; a < 3; a++) {
          if (d[q + axis[a]] < 0 === inside) continue
          const r = axis[(a + 1) % 3],
            s = axis[(a + 2) % 3],
            B = ids[q - r],
            C = ids[q - r - s],
            D = ids[q - s]
          if (inside) index.push(A, B, D, D, B, C)
          else index.push(A, D, B, D, C, B)
        }
      }
  return { positions, index }
}

const sunset = new T.Color(0xd0966f),
  slate = new T.Color(0x606073),
  rose = new T.Color(0xdb8e70)
const blue = new T.Color(0x31374e),
  amber = new T.Color(0xbb7453)
let cache
function sculpt() {
  const { positions, index } = envelope(),
    g = new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.computeVertexNormals()
  const { position: P, normal: N } = g.attributes,
    c = new T.Color(),
    rgb = [],
    uv = [],
    rng = random(241)
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = abs(P.getZ(i)),
      ny = N.getY(i)
    const trunk = x > 1950 && y < 1730
    const light =
      sin(0.005 * x + 0.006 * y + 0.009 * z) * 0.086 +
      sin(0.015 * x - 0.005 * y) * 0.055 +
      sin(0.036 * y + 0.024 * x) * 0.035
    const dust = ramp(y + light * 652, 1835, 2510) * (0.67 + 0.18 * sin(x * 0.004) + 0.15 * sin(z * 0.009))
    c.copy(slate).lerp(sunset, dust * 0.68)
    c.lerp(blue, 0.54 * ramp(ny, 0.16, -0.82) + 0.18 * spot(x, y - 1220, 1200, 538))
    let crease = 0
    const sideShade = ramp(y, 958, 1550) * ramp(y, 2220, 1750)
    c.lerp(
      blue,
      0.38 * sideShade * (spot(x - 1170, y - 1520, 183, 670) + 0.65 * spot(x + 678, y - 1350, 210, 434)),
    )
    c.lerp(amber, 0.24 * spot(x - 832, y - 1647, 302, 376))
    const dappling =
      sin(x * 0.021 + z * 0.012 + sin(y * 0.025)) +
      sin(y * 0.027 - x * 0.008 + sin(z * 0.024)) +
      0.7 * sin(0.051 * x + z * 0.017 + y * 0.047)
    c.lerp(sunset, 0.22 * ramp(dappling, 0.71, 2.32) * ramp(y, 1230, 2200))
    if (trunk) {
      const fold = sin(y * 0.066 + sin(y * 0.021) + z * 0.012 + sin(x * 0.047) * 0.48)
      crease = ramp(fold, 0.32, 1) * 0.57 * ramp(x, 2061, 2270)
      c.lerp(
        rose,
        (0.27 + 0.38 * rng()) * ramp(rng(), 0.5, 0.9) * (ramp(y, 664, 105) + spot(x, y - 1570, 170, 123)),
      )
    } else if (y < 780) {
      crease =
        0.37 *
        ramp(sin(0.062 * y + 0.007 * x + sin(0.022 * z)), 0.32, 1) *
        (spot(y, 0, 281, 1) + spot(y - 573, 0, 98, 1))
      c.lerp(blue,.46*spot(y-214,0,44,1))
      c.lerp(amber, (0.21 + 0.08 * sin(0.027 * x)) * ramp(y + light * 394, 426, 32))
    } else if (x > 1580) {
      c.lerp(amber, 0.54 * spot(x - 1890, y - 1845, 245, 159))
      const r = Math.hypot(x - 1880, y - 1845)
      crease = 0.27 * ramp(sin(0.145 * r + 0.018 * x), 0.38, 1) * ramp(r, 209, 45)
    } else {
      const shoulder=x-803+.409*(y-1693)
      c.lerp(amber,.197*spot(shoulder,y-1675,175,411))
      c.lerp(blue,.54*spot(shoulder-211,y-1640,88,420))
      const lp = 0.045 * x + 0.012 * y + 1.4 * sin(0.009 * z) + 1.2 * sin(0.006 * y)
      crease =
        0.43 * ramp(sin(lp), 0.24, 1) * spot(x - 1114, y - 1491, 272, 454) +
        0.31 * ramp(sin(0.025 * y - 0.028 * x + sin(0.012 * x)), 0.19, 1) * spot(x + 920, y - 1183, 351, 300)
    }
    c.multiplyScalar((1 - crease) * (0.98 + light + 0.094 * (rng() - 0.5)))
    rgb.push(c.r, c.g, c.b)
    const side = P.getZ(i)
    uv.push((x + side * 0.77 + y * 0.26) / 2070, (y - side * 0.69 - x * 0.35) / 1530)
    const relief = -15 * crease + light * 6
    P.setXYZ(
      i,
      x + relief * N.getX(i),
      y < 12 ? 0 : Math.max(0, y + relief * ny),
      P.getZ(i) + relief * N.getZ(i),
    )
  }
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}
export function hide(g,young=false) {
  cache ??= sculpt()
  const geo = cache.clone(),
    mesh = new T.Mesh(geo, paint)
  mesh.name = 'Asian elephant • continuous hide'
  mesh.frustumCulled = false
  mesh.userData.flex = true
  g.add(mesh)
  const { position: P, normal: N } = geo.attributes
  // Vary the younger elephant's dust and mask in bind space. The
  // pigment on her forehead stays attached when she swings her trunk.
  if(young){
    const {color,uv}=geo.attributes
    const clay=new T.Color(0xb87352),c=new T.Color()
    for(let i=0;i<P.count;i++){
      const x=P.getX(i),y=P.getY(i),z=P.getZ(i)
      const clayDust=.48*ramp(y+124*sin(x*.007+z*.003),1490,2130)
      const mask=.29*spot(x-1836,y-1684,209,163)
      c.fromBufferAttribute(color,i).lerp(clay,clayDust+mask)
      color.setXYZ(i,c.r*.98,c.g*1.13,c.b*1.12)
      uv.setXY(i,uv.getX(i)+.397,uv.getY(i)-.186)
    }
  }
  const rest = P.array.slice(),
    norm = N.array.slice()
  const neck = [],
    limbs = [],
    trunk = [],
    core = []
  for (let i = 0; i < rest.length; i += 3) {
    const x = rest[i],
      y = rest[i + 1],
      z = rest[i + 2]
    if ((x > 1270 && y > 1030) || x > 1680) {
      const h = ramp(x, 1270, 1512)
      if (x > 1720 && y < 1670) {
        const u = sat((1670 - y) / 1580)
        trunk.push({ i, x, y, z, u, h, weight: ramp(1670 - y, 0, 268) * ramp(x, 1720, 1986) })
      } else neck.push({ i, x, y, z, h })
    } else if (y < 1860) {
      const f = x > 0,
        dx = x - (f ? 888 : -1100)
      const w =
        ramp(y, 1845, 791) *
        ramp(abs(dx), 710, 291) *
        ramp(abs(z), 21, 155) *
        (1 - ramp(x, 1024, 1270) * ramp(y, 710, 1030))
      limbs.push({
        i,
        x,
        y,
        z,
        id: (f ? 1 : 0) + (z > 0 ? 2 : 0),
        w,
        foot: ramp(y, 1040, 180),
        knee: ramp(y, 380, 740) * ramp(y, 1630, 811),
        ankle: ramp(y, 720, 104) * ramp(y, 30, 290),
      })
    } else core.push(i)
  }
  const p = v(),
    n = v()
  return function bend(offset, head, legs, path) {
    const M = head.matrix
    for (const i of core) P.array[i + 1] = rest[i + 1] + offset
    for (const { i, x, y, z, h } of neck) {
      p.set(x - 1310, y - 1730, z).applyMatrix4(M)
      P.setXYZ(i / 3, mix(x, p.x, h), mix(y + offset, p.y, h), mix(z, p.z, h))
      n.fromArray(norm, i).transformDirection(M)
      N.setXYZ(i / 3, n.x, n.y, n.z)
    }
    for (const { i, x, y, z, u, h, weight } of trunk) {
      const a = path[Math.round(u * (path.length - 1))],
        rx = x - a.bx
      const dx = mix(x, a.x + rx * a.c, weight),
        dy = mix(y, a.y + rx * a.s + (y - a.by), weight)
      p.set(dx - 1310, dy - 1730, z + a.z * weight).applyMatrix4(M)
      P.setXYZ(i / 3, mix(x, p.x, h), mix(y + offset, p.y, h), mix(z, p.z, h))
      const nx = norm[i],
        ny = norm[i + 1]
      n.set(nx * a.c - ny * a.s, nx * a.s + ny * a.c, norm[i + 2]).transformDirection(M)
      N.setXYZ(i / 3, n.x, n.y, n.z)
    }
    for (const { i, x, y, z, id, w, foot, knee, ankle } of limbs) {
      const l = legs[id],
        r = foot + l.gait * knee
      // Keep the soles and nails together as the body turns over a planted
      // foot. Blend the twist out up the leg, below the shoulder and hip.
      const twist = w * foot * foot
      const rx = x - l.x,
        rz = z - l.z
      const dx = w * (r * l.dx + l.bend * knee + l.toe * ankle) + twist * ((l.cos - 1) * rx + l.sin * rz),
        dz = w * r * l.dz + twist * ((l.cos - 1) * rz - l.sin * rx),
        dy = w * (foot * (l.dy - offset) + knee * l.dy * 0.46)
      P.setXYZ(i / 3, x + dx, Math.max(l.ground, y + offset + dy), z + dz)
      if (twist) {
        const nx = norm[i],
          nz = norm[i + 2]
        N.setXYZ(
          i / 3,
          nx + twist * ((l.cos - 1) * nx + l.sin * nz),
          norm[i + 1],
          nz + twist * ((l.cos - 1) * nz - l.sin * nx),
        )
      }
    }
    P.needsUpdate = N.needsUpdate = true
  }
}
