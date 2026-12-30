"""Close flowers have six 3D fan petals and raised anthers, sized for a hovering player."""

from math import cos, sin, tau
from random import Random

from mathutils import Vector as V


def bloom(batch, grain, p, normal, r, R):
    n = normal.normalized()
    a = n.orthogonal().normalized()
    b = n.cross(a)
    az = R.uniform(0, tau)

    def color(c, amount):
        return tuple(x * amount for x in c)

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
        batch.point(p + n * 0.001, (0.55, 0.035, 0.108))
        for j in range(5):
            k = j * 0.5 - 1
            delta = R.uniform(-0.06, 0.08)
            point = p + r * (
                ray * (0.51 + 0.06 * k) + side * k * 0.29 + n * (up * 0.43 + twist * k * 0.26 + delta)
            )
            batch.point(point, color((0.89, 0.108 * tint, 0.265 * tint), R.uniform(0.67, 1.0)))
        for j in range(9):
            k = j * 0.25 - 1
            delta = R.uniform(-0.12, 0.09) + 0.045 * (j % 2)
            span = scale * (1 - 0.19 * k * k + delta)
            point = p + r * (
                ray * span + side * k * 0.48 + n * (up + twist * k * 0.44 + delta + 0.14 * k * k)
            )
            batch.point(point, (1, R.uniform(0.28, 0.57) * tint, R.uniform(0.4, 0.55) * tint))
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
        start = len(batch.p)
        for pos in (p - side, p + side, q + side * 0.4, q - side * 0.4):
            batch.point(pos, (0.96, 0.43, 0.036))
        batch.f.append((start, start + 1, start + 2, start + 3))
        grain(q, r * R.uniform(0.03, 0.061), (1, 0.78, 0.127))


def pendant(anchor, end, az, j, stems, leaves, limb, spray, grain, spline, pod):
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
        spray(
            leaves,
            14,
            p,
            size * ray,
            (wide + z * R.uniform(-0.7, 0.7)).normalized(),
            z * 0.048,
            size * 0.63,
            (0.64, 0.85, 0.49),
            (z + out * 0.53).normalized(),
        )
    for k in range(9):
        pos = path[k + 10][0]
        ray = out * cos(k * 2.4) + side * sin(k * 2.4)
        normal = (ray + z * R.uniform(0.02, 0.56)).normalized()
        q = pos + (0.17 - k * 0.012) * normal
        limb([pos, pos.lerp(q, 0.59) - z * 0.012, q], [0.0045, 0.0033, 0.002], 4)
        if k < 7:
            bloom(stems, grain, q, normal, R.uniform(0.065, 0.093), R)
        else:
            pod(q, 0.023, (0.89, 0.14, 0.23))
    pod(path[-1][0], 0.018, (0.65, 0.09, 0.14))
