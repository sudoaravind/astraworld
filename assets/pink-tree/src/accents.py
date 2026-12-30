"""A few pieces of fallen blossom collected by the tree itself."""

from math import cos, sin, tau
from random import Random

import numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree


def details(path, stems, leaves, limb, spray):
    bank = np.load(path)
    tree = BVHTree.FromPolygons(bank["p"].tolist(), bank["f"].tolist(), all_triangles=True)
    r = Random(20943)
    up = V((0, 0, 1))

    def planar(a):
        return V((cos(a), sin(a), 0))

    def cast(x, y, z):
        p, n, _, _ = tree.ray_cast((x, y, z), (0, 0, -1), 1.55)
        if p is None or n.z < 0.46 or p.z < 0.028:
            return None
        return p, n

    def fallen(p, n):
        a = n.orthogonal().normalized()
        b = n.cross(a)
        t = r.uniform(0, tau)
        a = a * cos(t) + b * sin(t)
        b = n.cross(a)
        length = r.uniform(0.033, 0.064)
        start = len(stems.p)
        for k, (x, w, h) in enumerate([(0, 0.09, 0.04), (0.47, 0.34, 0.055), (0.88, 0.49, 0.21)]):
            for j in (-1, 0, 1):
                pt = p + length * (x * a + j * b * w + n * (h + 0.093 * abs(j) + r.uniform(-0.046, 0.04)))
                stems.point(pt, [(0.43, 0.034, 0.102), (0.85, 0.113, 0.209), (1, 0.428, 0.5)][k])
            if k:
                for j in range(2):
                    i = start + (k - 1) * 3 + j
                    stems.f.append((i, i + 3, i + 4, i + 1))

    for x, y, z, count in [
        (1.54, -0.68, 4.44, 20),
        (2.11, -0.75, 4.5, 13),
        (-2.8, -0.34, 5.44, 12),
        (-1.24, -0.61, 1.14, 13),
        (0.77, -0.75, 1.2, 17),
        (0.26, -1.15, 1.2, 16),
        (-0.4, 0.98, 1.1, 11),
        (1.33, 0.39, 1.1, 5),
        (-1.92, 0.25, 1.1, 6),
    ]:
        for _ in range(count):
            hit = cast(x + r.gauss(0, 0.23), y + r.gauss(0, 0.137), z)
            if hit:
                fallen(*hit)
    # Small copper flushes at the foot. Dark mature green gives way to red young leaves.
    for x, y, az, L in [
        (-0.99, -0.67, 4.19, 0.44),
        (-1.08, -0.52, 3.7, 0.29),
        (0.96, -0.69, 5.42, 0.28),
        (1, 0.1, 0.8, 0.52),
        (-0.87, 0.53, 2.4, 0.47),
    ]:
        hit = cast(x, y, 1.36)
        if not hit:
            continue
        p, n = hit
        q = p - 0.055 * n
        v = planar(az)
        A = q + L * (0.36 * up + 0.44 * v)
        B = q + L * (0.93 * up + 0.57 * v)
        limb([q, A, B], [0.015, 0.009, 0.003], 5)
        for j in range(4):
            for sign in [0, 1]:
                t = j / 3
                a = az + j * 1.34 + sign * 3.14
                origin = A.lerp(B, t)
                ray = planar(a) * (1 - 0.42 * t) + up * (0.36 * t - 0.21)
                side = planar(a + 1.57)
                new = (0.96, 0.32, 0.158) if j == 3 else (0.57, 0.73, 0.32)
                spray(
                    leaves,
                    14,
                    origin,
                    ray * 0.27,
                    side,
                    up * 0.043,
                    0.124,
                    new,
                    (up + 0.56 * v).normalized(),
                )

    # New growth collects at wet fissures and on the well-lit saddle.
    for x, y, z, hue, num, sz in [
        (1.18, -0.54, 4.64, 0.85, 32, 0.059),
        (2.18, -0.94, 4.43, 0.41, 21, 0.052),
        (-0.78, -0.73, 1.17, 0.68, 38, 0.088),
        (0.66, -0.9, 1.17, 0.26, 27, 0.081),
        (-1.48, -0.26, 1.27, 0.77, 27, 0.072),
        (-2.91, -0.41, 5.76, 0.31, 19, 0.087),
        (1.54, 0.34, 0.97, 0.53, 28, 0.074),
    ]:
        for j in range(num):
            h = cast(x + r.gauss(0, 0.16), y + r.gauss(0, 0.074), z)
            if h is None:
                continue
            p, n = h
            bright = min(1, max(0.1, hue + 0.2 * r.random() + 0.4 * (n.z - 0.75)))
            rad = r.uniform(0.31, 1.27) * sz
            for f in range(3):
                a = planar(f * 2.39 + j * 2.82)
                line = (n * r.uniform(0.34, 0.92) + a * 0.69) * rad
                across = a.cross(n) * rad * r.uniform(0.1, 0.42)
                color = (0.32 * bright**2, 0.45 * bright, 0.065)
                glint = (0.93 * bright**2, 0.68 * bright, 0.08)
                off = len(stems.p)
                for pos, ink in [
                    (p - n * 0.006, (0.01, 0.037, 0.021)),
                    (p + line * 0.66 + across, color),
                    (p + line, glint),
                    (p + line * 0.47 - across, color),
                ]:
                    stems.point(pos, ink)
                stems.f.append((off, off + 1, off + 2, off + 3))
