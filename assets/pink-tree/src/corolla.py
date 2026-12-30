"""Close flowers have six 3D fan petals and raised anthers, sized for a hovering player."""

from math import cos, sin, tau, pi
from random import Random

from mathutils import Vector as V


def bloom(batch, stems, grain, p, normal, r, R):
    n = normal.normalized()
    a = n.orthogonal().normalized()
    b = n.cross(a)
    az = R.uniform(0, tau)

    def color(c, amount):
        return tuple(x * amount for x in c)

    sun = V((-0.62, -0.46, 0.64))
    tint = R.uniform(0.66, 1)
    for i in range(6):
        angle = az + tau * i / 6 + R.uniform(-0.11, 0.11)
        ray = a * cos(angle) + b * sin(angle)
        side = n.cross(ray)
        twist = R.uniform(-0.41, 0.41)
        up = R.uniform(0.09, 0.42)
        scale = R.uniform(0.8, 1.12)
        # Pinched, darker claw at the base and a zigzag rim on the flared outer lip.
        off = len(batch.p)
        accent = min(1, max(0, 0.56 + 0.49 * sun.dot(ray) + 0.24 * sun.dot(n)))

        def lay(pos, c, f, h):
            flip = 1 if i % 2 else -1
            uv = ((3.5 + h * flip * (0.34 + 0.09 * cos(i * 1.7))) / 4, (0.044 + f * 0.894) / 4)
            normal = (n - ray * 0.24 + side * h * 0.21).normalized()
            batch.point(pos, c, normal, uv)

        lay(p + n * 0.001, (0.24, 0.031, 0.186), 0, 0)
        for j in range(5):
            k = j * 0.5 - 1
            delta = R.uniform(-0.06, 0.08)
            point = p + r * (
                ray * (0.51 + 0.06 * k) + side * k * 0.29 + n * (up * 0.43 + twist * k * 0.26 + delta)
            )
            lay(
                point,
                color(
                    (0.47 + 0.51 * accent, 0.128 + 0.44 * tint * accent, 0.46 + 0.36 * tint),
                    R.uniform(0.64, 1),
                ),
                0.43,
                k,
            )
        for j in range(9):
            k = j * 0.25 - 1
            delta = R.uniform(-0.12, 0.09) + 0.045 * (j % 2)
            span = scale * (1 - 0.19 * k * k + delta)
            point = p + r * (
                ray * span + side * k * 0.48 + n * (up + twist * k * 0.44 + delta + 0.14 * k * k)
            )
            sunlit = accent * (0.7 + 0.3 * (j % 2))
            lay(
                point,
                (
                    0.62 + 0.50 * accent,
                    R.uniform(0.22, 0.49) * tint + 0.66 * sunlit,
                    R.uniform(0.51, 0.82) * tint + 0.21 * sunlit,
                ),
                0.98 - 0.1 * (j % 2),
                k,
            )
        for j in range(4):
            a1 = off + j + 1
            a2 = off + 6 + j * 2
            batch.f.extend(
                [(off, a1, a1 + 1), (a1, a2, a2 + 1), (a1, a2 + 1, a1 + 1), (a1 + 1, a2 + 1, a2 + 2)]
            )
    grain(p + 0.026 * r * n, r * 0.147, (0.97, 0.28, 0.012))
    for j in range(9):
        phi = 2.4 * j
        ray = a * cos(phi) + b * sin(phi)
        q = p + r * (n * R.uniform(0.16, 0.31) + ray * R.uniform(0.063, 0.24))
        side = n.cross(ray) * r * 0.021
        start = len(stems.p)
        for pos in (p - side, p + side, q + side * 0.4, q - side * 0.4):
            stems.point(pos, (0.96, 0.43, 0.036))
        stems.f.append((start, start + 1, start + 2, start + 3))
        grain(q, r * R.uniform(0.03, 0.061), (1, 0.78, 0.127))


def blade(batch, p, axis, side, z, n, j, k):
    # A crease and a curled tip remain visible edge-on. Three narrow strips
    # carry the water reflection, bright side and half-light of each blade.
    off = len(batch.p)
    curl = 0.045 + 0.027 * sin(k * 1.94)
    for i in range(7):
        t = i / 6
        mid = p + axis * t + z * (curl * 4 * t * (1 - t) - t * t * 0.032)
        across = (side + z * (0.48 * t * sin(k * 2.06 + 0.35))).normalized()
        for h in [-1, 0, 1]:
            uv = ((2.5 + 0.487 * h) / 4, (0.006 + 0.988 * t) / 4)
            point = mid + across * h * axis.length * 0.425 + z * 0.036 * abs(h) * sin(pi * t)
            strength = (0.5 + 0.5 * cos(0.75 * j + k * 2.8)) * (0.32 + 0.68 * t)
            if h == 1:
                strength *= 0.42
            light = (0.036 + strength * 0.94, 0.18 + strength * 0.83, 0.291 + strength * 0.27)
            batch.point(point, light, n, uv)
        if i:
            for h in [0, 1]:
                a = off + (i - 1) * 3 + h
                batch.f.append((a, a + 1, a + 4, a + 3))


def pendant(anchor, end, az, j, stems, leaves, limb, grain, spline, pod):
    R = Random(103 + 17 * j)
    z = V((0, 0, 1))
    out = V((cos(az), sin(az), 0))
    side = out.cross(z)
    d = end - anchor
    line = [
        anchor,
        anchor + d * 0.31 + 0.12 * z + 0.06 * side,
        anchor + d * 0.68 + 0.035 * side,
        end - 0.11 * z - 0.107 * out,
        end,
        end + 0.21 * out + 0.14 * z,
        end + 0.36 * out + 0.37 * z,
    ]
    path = spline([(*q, w) for q, w in zip(line, [0.039, 0.033, 0.021, 0.013, 0.009, 0.006, 0.003])], 3)
    path = [(V(k[:3]), float(k[3])) for k in path]
    limb([p for p, w in path], [w for p, w in path], 7)
    for k in range(5, 15):
        p = path[k][0]
        ray = (
            side * (-1 if k % 2 else 1) + out * R.uniform(-0.34, 0.49) + z * R.uniform(-0.72, 0.12)
        ).normalized()
        wide = ray.cross(z).normalized()
        size = R.uniform(0.24, 0.39)
        blade(
            leaves,
            p,
            size * ray,
            (wide + z * R.uniform(-0.7, 0.7)).normalized(),
            z,
            (z + out * 0.53).normalized(),
            j,
            k,
        )
    for k in range(9):
        pos = path[k + 10][0]
        ray = out * cos(k * 2.4) + side * sin(k * 2.4)
        normal = (ray + z * R.uniform(0.02, 0.56)).normalized()
        q = pos + (0.17 - k * 0.012) * normal
        limb([pos, pos.lerp(q, 0.59) - z * 0.012, q], [0.0045, 0.0033, 0.002], 4)
        if k < 7:
            bloom(leaves, stems, grain, q, normal, R.uniform(0.065, 0.093), R)
        else:
            pod(q, 0.023, (0.89, 0.14, 0.23))
    pod(path[-1][0], 0.018, (0.65, 0.09, 0.14))
