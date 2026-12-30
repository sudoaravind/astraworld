"""Reusable architectural cuts. Geometry in Blender metres, +X right, front toward −Y."""

import sys, os, struct, random, subprocess, json
from math import *
from contextlib import contextmanager
from pathlib import Path
from PIL import Image
import numpy as np

R = random.Random(991)
rand = R.uniform
(
    ochre,
    iron,
    lime,
    wood,
    tile,
    red,
    brass,
    jade,
    sand,
    slate,
    teak,
    amber,
    brown,
    scarlet,
    ivory,
    green,
    orange,
    coal,
    flag,
    rose,
    mural,
    curl,
    wheel,
    current,
    clay,
    black,
    pink,
    granite,
    blue,
    ash,
) = range(30)
fine = True
cuts = []
part = "Stonework"
origin = (0.0, 0.0, 0.0)
angle = 0


def section(name):
    global part
    part = name


@contextmanager
def move(x=0, y=0, z=0, r=0):
    global origin, angle
    o, a = origin, angle
    origin = xyz((x, y, z))
    angle += r
    yield
    origin, angle = o, a


def xyz(p):
    x, y, z = p
    c = cos(angle)
    s = sin(angle)
    return (origin[0] + c * x - s * y, origin[1] + s * x + c * y, origin[2] + z)


def face(ps, k=0, d=1, t=1):
    if len(ps) == 3:
        ps = (*ps, ps[-1])
    cuts.append((part, tuple(xyz(p) for p in ps), k, d, t))


def disk(points, k, d=0.48, t=1):
    if len(points) < 5:
        face(points, k, d, t)
        return
    x, y, z = [sum(a) / len(points) for a in zip(*points)]
    for a, b in zip(points, points[1:] + points[:1]):
        face([a, b, (x, y, z)], k, d, t)


def bridge(a, b, k, d=1, t=1):
    for i in range(len(a)):
        face([a[i - 1], a[i], b[i], b[i - 1]], k, d, t)


def rim(x, y, z, w, l, cut):
    a = w / 2
    b = l / 2
    q = min(cut, a * 0.8, b * 0.8)
    pts = (
        [(-a, -b), (a, -b), (a, b), (-a, b)]
        if q <= 0
        else [
            (-a + q, -b),
            (a - q, -b),
            (a, -b + q),
            (a, b - q),
            (a - q, b),
            (-a + q, b),
            (-a, b - q),
            (-a, -b + q),
        ]
    )
    return [(x + u, y + v, z) for u, v in pts]


def box(x, y, z, w, l, h, k=0, cut=0, d=1, t=1, lid=True):
    a = rim(x, y, z, w, l, cut if fine else 0)
    b = [(u, v, z + h) for u, v, _ in a]
    bridge(a, b, k, d, t)
    if lid:
        disk(b, k, d, t)
        disk(a[::-1], k, 0.48 * d, t)


def course(x, y, z, w, l, profile, cut=0.035, d=0.94):
    old = None
    for row in profile:
        h, r, k = row[:3]
        new = rim(x, y, z + h, w + 2 * r, l + 2 * r, cut if fine else 0)
        if old:
            bridge(old, new, k, d)
        else:
            disk(new[::-1], k, 0.37)
        old = new
    disk(old, k, d)


def lathe(x, y, z, profile, n=12, d=0.72, stretch=0, phase=0, oval=1):
    # A horizontal extension gives a vaulted rather than radial crown.
    old = None
    for h, r, k in profile:
        new = []
        for i in range(n):
            a = (i + 0.5) * tau / n + phase
            new.append(
                (
                    x + r * cos(a) + (stretch if cos(a) > 0 else -stretch),
                    y + oval * r * sin(a),
                    z + h,
                )
            )
        if old:
            bridge(old, new, k, d)
        else:
            disk(new[::-1], k, 0.3)
        old = new
    disk(old, k, d)


def slab(a, b, w, h, k, d=0.75):
    x, y, z = a
    u, v, s = b
    dx = u - x
    dy = v - y
    m = max(0.0001, hypot(dx, dy))
    dx *= w / (2 * m)
    dy *= w / (2 * m)
    bot = [
        (x + dy, y - dx, z),
        (u + dy, v - dx, s),
        (u - dy, v + dx, s),
        (x - dy, y + dx, z),
    ]
    top = [(x, y, z + h) for x, y, z in bot]
    bridge(bot, top, k, d)
    disk(top, k, d)
    disk(bot[::-1], k, d)


def tablet(x, y, z, w, h, k, d=1, t=1):
    face(
        [
            (x - w / 2, y, z - h / 2),
            (x + w / 2, y, z - h / 2),
            (x + w / 2, y, z + h / 2),
            (x - w / 2, y, z + h / 2),
        ],
        k,
        d,
        t,
    )


def lozenge(x, y, z, w, h, k, depth=0.05, ang=0, n=8):
    # A carved high point on a leaf-shaped boss.
    s, c = sin(ang), cos(ang)

    def ring(q, b):
        ps = []
        for i in range(n):
            a = tau * i / n
            f = (1 - cos(a)) * 0.5
            u = w * 0.5 * sin(a) * q * (1.18 - 0.47 * f)
            v = -h * 0.5 * cos(a) * q
            ps.append((x + u * c - v * s, y - b, z + u * s + v * c))
        return ps

    A = ring(1, 0)
    B = ring(0.74, depth * 0.68)
    bridge(A, B, k, 0.64)
    for a, b in zip(B, B[1:] + B[:1]):
        face([a, b, (x, y - depth, z)], k, 0.65)


def bead(x, y, z, r, k, n=6, h=1):
    lathe(
        x,
        y,
        z,
        [
            (-r * h, r * 0.38, k),
            (-r * h * 0.33, r, k),
            (0.46 * r * h, r * 0.97, k),
            (r * h, r * 0.28, k),
        ],
        n,
        0,
    )


def band(x, y, z, w, h, k=curl, d=1.6):
    tablet(x, y, z, w, h, k, d)


def rosette(x, y, z, r, n=9, code=0):
    if not fine:
        return
    for i in range(n):
        a = i * tau / n
        lozenge(
            x - sin(a) * r * 0.67,
            y,
            z + cos(a) * r * 0.67,
            r * 0.39,
            r * 0.68,
            [lime, ochre, amber][code],
            r * 0.23,
            a,
            6,
        )
    lozenge(x, y - 0.014, z, r * 0.78, r * 0.78, brass, r * 0.33, 0, 10)


def kudu(x, y, z, r, k=ochre, rich=False):
    # The horse-shoe arch projects from the rolled edge of the cornice.
    if not fine:
        lozenge(x, y, z, r * 2, r * 2.3, k, r * 0.44)
        return

    def line(i, q, b):
        a = tau * i / 20
        f = max(0, cos(a))
        return (
            x + r * q * sin(a),
            y - b * r,
            z + r * q * (-cos(a) - 0.10 * f + max(0, -cos(a)) ** 9 * 0.52),
        )

    rings = [
        [line(i, q, b) for i in range(20)]
        for q, b in [(1.04, -0.39), (1, 0.12), (0.91, 0.36), (0.73, 0.38), (0.63, 0.12)]
    ]
    for a, b, m in zip(rings, rings[1:], [sand, k, lime, iron]):
        bridge(a, b, m, 0.95)
    disk(rings[-1], brown)
    rosette(x, y - r * 0.126, z, r * 0.59, 8, 1)
    if rich:
        for s in [-1, 1]:
            lozenge(
                x + s * r * 0.9,
                y - 0.06 * r,
                z + 0.64 * r,
                r * 0.37,
                r * 1.16,
                k,
                r * 0.24,
                -s * 0.43,
            )
            lozenge(
                x + s * r * 1.06,
                y + 0.04 * r,
                z + 0.20 * r,
                r * 0.29,
                r * 0.76,
                lime,
                r * 0.21,
                -s * 0.96,
            )


def crest(x, y, z, s, k=brass):
    lathe(
        x,
        y,
        z,
        [
            (a * s, b * s, c)
            for a, b, c in [
                (0, 0.25, iron),
                (0.085, 0.28, k),
                (0.13, 0.17, k),
                (0.19, 0.13, amber),
                (0.29, 0.234, k),
                (0.41, 0.227, k),
                (0.53, 0.12, k),
                (0.561, 0.136, amber),
                (0.60, 0.085, k),
                (0.79, 0.018, k),
            ]
        ],
        12 if fine else 6,
    )


def pillar(x, y, z, h, s=1, paint=True, bracket=True):
    with move(x, y, z):
        if not fine:
            for a, w, b, k in [
                (0, 0.72, 0.22, sand),
                (0.22, 0.46, 0.62, ochre),
                (0.84, 0.73, 0.16, lime),
            ]:
                box(0, 0, h * a, s * w, s * w, b * h, k, d=0.7)
            return
        a = 0.48 * s
        bh = 0.23 * h
        top = 0.76 * h
        course(
            0,
            0,
            0,
            a,
            a,
            [
                (0, 0.17, iron),
                (0.09, 0.17, sand),
                (0.145, 0.117, lime),
                (0.18, 0.102, iron),
                (0.29, 0.148, ochre),
                (0.37, 0.142, sand),
                (0.425, 0.085, lime),
                (0.47, 0.083, iron),
                (bh, 0.074, ochre),
            ],
            0.041,
        )
        course(
            0,
            0,
            bh,
            a,
            a,
            [
                (0, 0.09, iron),
                (0.042, 0.094, lime),
                (0.09, 0.026, sand),
                (0.146, 0.02, iron),
                (0.21, 0.055, ochre),
            ],
            0.04,
        )
        lathe(
            0,
            0,
            bh + 0.19,
            [
                (0, 0.319 * s, ochre),
                (0.077, 0.283 * s, lime),
                (0.123, 0.236 * s, sand),
                (top - bh - 0.30, 0.227 * s, ochre),
                (top - bh - 0.22, 0.29 * s, iron),
                (top - bh - 0.16, 0.3 * s, lime),
            ],
            8,
            1.85,
        )
        course(
            0,
            0,
            top,
            a,
            a,
            [
                (0, 0.043, iron),
                (0.125, 0.06, sand),
                (0.153, 0.087, lime),
                (0.214, 0.056, iron),
                (0.27, 0.094, ochre),
            ],
            0.05,
        )
        gap = h - top - 0.27
        lathe(
            0,
            0,
            top + 0.253,
            [
                (b * gap, r * s, k)
                for b, r, k in [
                    (0, 0.305, iron),
                    (0.105, 0.264, sand),
                    (0.35, 0.394, ochre),
                    (0.49, 0.405, lime),
                    (0.56, 0.36, sand),
                    (0.62, 0.31, iron),
                ]
            ],
            12,
        )
        course(
            0,
            0,
            top + 0.253,
            a,
            a,
            [
                (gap * 0.61, 0.144, iron),
                (gap * 0.77, 0.215, ochre),
                (gap + 0.017, 0.223, lime),
            ],
            0.055,
        )
        for i in range(4):
            with move(r=i * pi / 2):
                if paint:
                    if bh > 0.57:
                        # Buds cut in low relief over the rounded base.
                        for u in [-2, -1, 0, 1, 2]:
                            lozenge(
                                u * 0.093,
                                -a / 2 - 0.143,
                                0.318,
                                0.088,
                                0.134,
                                lime,
                                0.028,
                                0,
                                6,
                            )
                    if bh > 0.57:
                        box(
                            0,
                            -a / 2 - 0.078,
                            0.468,
                            0.368 * s,
                            0.04,
                            bh - 0.46,
                            iron,
                            0.004,
                            d=2.4,
                        )
                        tablet(
                            0,
                            -a / 2 - 0.099,
                            (0.47 + bh) * 0.5,
                            0.329 * s,
                            0.076,
                            curl,
                            3.6,
                        )
                        rosette(
                            0,
                            -a / 2 - 0.1,
                            (0.47 + bh) * 0.5,
                            min(0.102, (bh - 0.45) * 0.5),
                            8,
                            1,
                        )
                    else:
                        rosette(0, -0.316, 0.321, 0.108, 7, 1)
                    tablet(0, -a / 2 - 0.058, top + 0.068, 0.413 * s, 0.095, curl, 1.93)
                if (
                    bracket
                    and i % 2 == 1
                    and not (abs(origin[0]) > 6 and origin[0] * sin(angle) > 0)
                ):
                    for j in range(3):
                        box(
                            0,
                            -(0.45 + j * 0.094) * s,
                            h - 0.238 + j * 0.093,
                            0.368 * s,
                            (0.37 + j * 0.176) * s,
                            0.112,
                            wood if j == 1 else sand,
                            0.017,
                        )
                    lozenge(0, -0.988 * s, h - 0.091, 0.22, 0.162, brass, 0.055)


def posy(x, y, z, r, k):
    for i in range(7):
        a = tau * i / 7

        def p(u, v, h):
            return (
                x + (u * cos(a) + v * sin(a)) * r,
                y + (u * sin(a) - v * cos(a)) * r,
                z + h * r,
            )

        for s in [1, -1]:
            pts = [p(0, 0, 0), p(0.56, -s * 0.3, 0.18), p(1, 0, 0.42), p(0.56, 0, 0.08)]
            face(pts if s < 0 else pts[::-1], k, 0, rand(0.85, 1.12))
    bead(x, y, z + r * 0.19, 0.18 * r, amber, 5)


def garland(x, y, z, w, drop, n=45):
    if not fine:
        return
    for i in range(n + 1):
        t = i / n
        q = 4 * t * (1 - t)
        k = (
            scarlet
            if abs(i - n * 0.5) < 2 or i in [1, n - 1]
            else amber
            if (i // 4) % 3 == 0
            else ivory
        )
        bead(
            x + (t - 0.5) * w,
            y - 0.08 * q,
            z - drop * q + 0.004 * sin(i * 2.4),
            0.031 * rand(0.93, 1.19),
            k,
            5,
            1.27,
        )
    hanging(x, y - 0.08, z - drop, 0.281 if w > 1.5 else 0.209)
    for sign in (-1, 1):
        t = 0.238 * sign
        b = 1 - 4 * t * t
        hanging(x + t * w, y - 0.08 * b, z - drop * b, 0.186 if w > 1.5 else 0.129)
        for j in range(10):
            u = sign * (0.056 + 0.039 * j)
            q = 1 - 4 * u * u
            fresh_leaf(
                x + u * w,
                y - 0.08 * q,
                z - drop * q,
                rand(0.092, 0.17),
                sign * rand(0.022, 0.081),
                green if j % 3 else jade,
            )


def frame(x, y, z, w, h, k, edge, depth=0.12):
    tablet(x, y - 0.008, z, w, h, k, 3.14 if k == mural else 2.33)
    for side in [-1, 1]:
        box(
            x + side * (w * 0.5 + 0.038),
            y,
            z - h * 0.5 - 0.08,
            0.097,
            depth,
            h + 0.16,
            edge,
            0.012,
            d=1.3,
        )
        box(
            x,
            y - 0.01,
            z + side * (h * 0.5 + 0.04) - 0.038,
            w + 0.022,
            depth,
            0.077,
            edge,
            0.007,
            d=1.3,
        )


def plinth(w, l, height, k=ochre):
    if fine:
        course(
            0,
            0,
            0,
            w,
            l,
            [
                (height * b, r, m)
                for b, r, m in [
                    (0, 0.182, granite),
                    (0.119, 0.18, granite),
                    (0.164, 0.15, lime),
                    (0.187, 0.09, slate),
                    (0.28, 0.055, iron),
                    (0.395, 0.124, sand),
                    (0.47, 0.137, k),
                    (0.56, 0.079, lime),
                    (0.593, 0.036, iron),
                    (0.82, 0.033, k),
                    (0.865, 0.072, lime),
                    (0.892, 0.133, iron),
                    (0.96, 0.16, ochre),
                    (1, 0.159, lime),
                ]
            ],
            0.083,
        )
        for i in range(4):
            width, depth = (l, w) if i % 2 else (w, l)
            with move(r=pi / 2 * i):
                band(
                    0, -depth / 2 - 0.036, 0.708 * height, width - 0.17, 0.208 * height
                )
    else:
        box(0, 0, 0, w + 0.19, l + 0.19, height * 0.87, k)
        box(0, 0, height * 0.87, w + 0.32, l + 0.32, height * 0.13, lime)


def entry(width, front, height, n=5):
    for j in range(n):
        depth = (n - j) * 0.253
        box(
            0,
            -front - depth / 2 + 0.04,
            j * height / n,
            width,
            depth + 0.08,
            height / n,
            ash if j % 3 else ochre,
            0.027,
            d=1.25,
        )
        if fine:
            box(
                0,
                -front - depth + 0.035,
                (j + 1) * height / n - 0.04,
                width + 0.018,
                0.09,
                0.038,
                lime,
                0.014,
            )
    for s in [-1, 1]:
        x = s * (width / 2 + 0.123)
        slab(
            (x, -front + 0.08, height - 0.06),
            (x, -front - n * 0.253 + 0.03, 0.058),
            0.255,
            0.29,
            sand,
        )
        slab(
            (x, -front + 0.08, height + 0.227),
            (x, -front - n * 0.253 + 0.03, 0.341),
            0.264,
            0.065,
            lime,
        )
        box(x, -front - n * 0.253 + 0.066, 0, 0.312, 0.36, 0.433, ochre, 0.022)
        if fine:
            rosette(x, -front - n * 0.253 - 0.116, 0.243, 0.128, 7)


def ceiling(w, l, z, r=0.26):
    course(
        0,
        0,
        z,
        w,
        l,
        [
            (0, 0, iron),
            (0.099, 0.12, ochre),
            (0.218, 0.13, sand),
            (0.237, 0.204, iron),
            (0.282, 0.23, lime),
            (0.32, 0.32, iron),
            (0.397, 0.326, ochre),
            (0.516, 0.275, ochre),
            (0.624, 0.191, lime),
            (0.658, 0.181, iron),
            (0.728, 0.22, ochre),
        ],
        r * 0.21,
    )
    for j in range(4):
        a, b = (w, l) if j % 2 == 0 else (l, w)
        with move(r=j * pi / 2):
            if fine:
                band(0, -b / 2 - 0.135, z + 0.16, a, 0.116)
            for i in [-1, 0, 1]:
                kudu(
                    i * a * 0.37,
                    -b / 2 - 0.318,
                    z + 0.491,
                    (0.291 if not i else 0.191)
                    if a > 2
                    else (0.254 if not i else 0.173),
                    lime,
                    i == 0,
                )


def door(y, z, h, w):
    box(0, y + 0.01, z, w + 0.41, 0.22, h, coal)
    for side in [-1, 1]:
        x = side * w * 0.25
        box(x, y - 0.13, z, w * 0.49, 0.12, h, wood, 0.021, d=3.85)
        if fine:
            for j in range(4):
                Z = z + h * [0.059, 0.326, 0.547, 0.819][j]
                box(x, y - 0.194, Z, w * 0.46, 0.05, 0.078, teak, 0.014)
                for s in [-1, 1]:
                    bead(x + s * w * 0.165, y - 0.231, Z + 0.039, 0.028, brass)
            tablet(x, y - 0.195, z + h * 0.694, 0.312 * w, 0.312 * w, wheel, 2.7)
            rosette(x, y - 0.197, z + h * 0.694, 0.072, 8, 1)
            tablet(
                x,
                y - 0.195,
                z + h * 0.208,
                0.298 * w,
                0.298 * w,
                current if variant in (1, 2) else wheel,
                2.7,
            )
            bead(x - side * w * 0.174, y - 0.199, z + 0.47 * h, 0.057, brass)
        course(
            side * (w * 0.5 + 0.13),
            y - 0.17,
            z,
            0.24,
            0.28,
            [
                (0, 0.06, sand),
                (0.139, 0.08, lime),
                (0.28, 0, ochre),
                (h - 0.19, 0, ochre),
                (h - 0.14, 0.075, lime),
                (h, 0.072, iron),
            ],
            0.018,
        )
    box(0, y - 0.174, z + h, w + 0.72, 0.402, 0.242, sand, 0.021)
    if fine:
        band(0, y - 0.378, z + h + 0.115, w + 0.534, 0.178)
        garland(0, y - 0.428, z + h + 0.035, w + 0.488, 0.33)


def gallery(plain=False):
    length = 14.4
    section("01 • Rain steps and flags")
    if fine:
        for j in range(8):
            y = -2.56 + j * 0.64
            x = -7.2
            while x < 7.18:
                w = rand(0.85, 1.57)
                if x + w > 6.78:
                    w = 7.2 - x
                box(
                    x + w / 2,
                    y + 0.32,
                    0.291,
                    w - 0.004,
                    0.635,
                    0.103,
                    flag if R.random() < 0.57 else ash,
                    0,
                    d=1.46,
                    t=rand(0.89, 1.07),
                )
                x += w
    else:
        box(0, 0, 0.29, length, 5.12, 0.104, flag)
    box(0, 0, 0, length, 5.08, 0.30, granite)
    for j in range(16):
        box(-6.75 + j * 0.9, -2.638, 0, 0.899, 0.222, 0.168, sand)
        box(-6.75 + j * 0.9, -2.57, 0.168, 0.899, 0.199, 0.135, ash)
    section("02 • Lime and iron oxide")
    # Wall returns across a full module. Flush end planes meet at x ± 7.2.
    box(0, 2.49, 0.294, length, 0.476, 3.504, clay, d=0.91)
    for j in range(4):
        x = -5.4 + j * 3.6
        for sign in [-1, 1]:
            with move(x, 2.49, 0, 0 if sign < 0 else pi):
                box(0, -0.252, 0.31, 3.598, 0.114, 0.52, iron, 0.018)
                box(0, -0.26, 0.83, 3.597, 0.163, 0.087, lime, 0.01)
                box(0, -0.259, 3.39, 3.598, 0.16, 0.14, ochre, 0.014)
                if not fine:
                    continue
                if sign > 0:
                    for k in range(3):
                        box(
                            0,
                            -0.238,
                            0.931 + k * 0.811,
                            3.582,
                            0.026,
                            0.805,
                            clay if k != 2 else orange,
                            0.018,
                            t=rand(0.87, 1.04),
                        )
                    continue
                box(
                    0,
                    -0.23,
                    0.925,
                    3.493,
                    0.051,
                    2.455,
                    red if j != 2 else jade,
                    0.015,
                    d=1.02,
                )
                band(0, -0.316, 0.655, 3.557, 0.175)
                if j == 1 and not plain:
                    frame(0, -0.267, 2.155, 1.53, 2.145, mural, brass)
                elif j == 2 and not plain:
                    frame(0, -0.272, 2.13, 1.17, 1.17, current, ochre)
                else:
                    for side in [-1, 0, 1]:
                        frame(
                            side * 0.731, -0.271, 2.15, 0.534, 0.534, wheel, sand, 0.076
                        )
                for s in [-1, 1]:
                    box(s * 1.39, -0.307, 0.92, 0.165, 0.21, 2.47, sand, 0.015)
                    box(s * 1.39, -0.337, 3.175, 0.29, 0.258, 0.211, ochre, 0.015)
    section("03 • Pillars and corbels")
    for i in range(5):
        x = -6.46 + i * 3.23
        pillar(x, -1.87, 0.394, 3.045, 0.94)
        pillar(x, 1.791, 0.394, 3.045, 0.85, False, False)
        if fine:
            for s in [-1, 1]:
                slab((x, -1.88, 2.95), (x, -1.88 + s * 0.677, 3.43), 0.159, 0.13, teak)
            for y in [-1.87, 1.79]:
                box(x, y, 3.426, 1.44, 0.62, 0.185, sand, 0.028)
        box(x, -0.08, 3.56, 0.31, 5.69, 0.24, wood, 0.022)
    for y in [-1.87, 1.79]:
        box(0, y, 3.41, length, 0.4, 0.249, teak)
        box(0, y, 3.645, length, 0.494, 0.105, teak)
        if fine:
            for x in [-5.4, -1.8, 1.8, 5.4]:
                band(x, y - 0.202, 3.53, 3.6, 0.139)
    section("04 • Rafters")
    for sign in [-1, 1]:
        y = sign * 2.91
        box(0, y, 3.531, length, 0.205, 0.269, wood)
        box(0, y, 3.784, length, 0.237, 0.065, sand)
        if fine:
            for j in range(4):
                band(-5.4 + j * 3.6, y - 0.104, 3.651, 3.595, 0.125)
        slab((0, 0, 5.04), (0, sign * 3.099, 3.727), length, 0.113, teak)
        for j in range(23 if fine else 4):
            x = -7.2 + (j + 0.5) * length / (23 if fine else 4)
            slab((x, 0, 4.916), (x, sign * 3.134, 3.592), 0.134, 0.156, wood)
    for i in range(5):
        x = -6.46 + i * 3.23
        box(x, 0, 3.74, 0.34, 0.35, 1.29, wood, 0.021)
        for s in [-1, 1]:
            slab((x, s * 1.63, 3.774), (x, s * 0.184, 4.658), 0.188, 0.165, wood)
    box(0, 0, 4.886, length, 0.264, 0.22, wood)
    section("05 • Slipped clay pans")
    for side in [-1, 1]:
        with move(r=pi if side == 1 else 0):
            count = 66 if fine else 1
            q = length / count
            for i in range(count):
                a = -7.2 + i * q
                curve = (
                    [
                        (0, 0.026),
                        (0.18, 0.084),
                        (0.38, 0.047),
                        (0.53, 0.012),
                        (0.84, -0.006),
                        (1, 0.026),
                    ]
                    if fine
                    else [(0, 0.02), (1, 0.02)]
                )
                waver = rand(-0.034, 0.031) if fine else 0
                t = rand(0.85, 1.12)
                for (f, h), (g, b) in zip(curve, curve[1:]):
                    X = a + q * f
                    U = a + q * g
                    # The irregular lower edge returns to a shared socket at
                    # each roll. Neighbouring gutters used to split in flight.
                    lo = waver if f > 0 else 0
                    hi = waver if g < 1 else 0
                    face(
                        [
                            (X, -3.167 + lo, 3.84 + h + lo * 0.43),
                            (U, -3.167 + hi, 3.84 + b + hi * 0.43),
                            (U, 0, 5.214 + b),
                            (X, 0, 5.214 + h),
                        ],
                        tile,
                        0.93,
                        t * (0.88 if g > 0.6 else 1),
                    )
                    face(
                        [
                            (X, -3.167 + lo, 3.764),
                            (U, -3.167 + hi, 3.764),
                            (U, -3.167 + hi, 3.84 + b + hi * 0.43),
                            (X, -3.167 + lo, 3.84 + h + lo * 0.43),
                        ],
                        orange,
                        1.15,
                        t,
                    )
            box(0, -3.133, 3.721, length, 0.114, 0.063, iron)
            if fine:
                # Solid bedding under the pan edge.
                box(0, -3.128, 3.762, length, 0.065, 0.061, clay)
    for j in range(32 if fine else 1):
        w = length / (32 if fine else 1)
        with move(-7.2 + w * (j + 0.5), 0, 5.199):
            for a, b in zip(range(6), range(1, 7)):

                def ridge(t, s):
                    return (
                        s * w * 0.5,
                        -cos(pi * t / 6) * 0.195,
                        sin(pi * t / 6) * 0.169,
                    )

                face(
                    [ridge(a, -1), ridge(a, 1), ridge(b, 1), ridge(b, -1)],
                    orange,
                    1.04,
                    rand(0.92, 1.05),
                )
    if fine:
        section("06 • Fresh mango sprigs")
        for i in [-6.46, -3.23, 0, 3.23, 6.46]:
            leaves(i, -3.004, 3.703, rand(0.24, 0.412))
            hanging(i, -3.005, 3.695, 0.248)
    if fine and not plain:
        section("06 • A fresh garland")
        garland(-1.615, -1.912, 3.38, 2.55, 0.387, 63)
        for i in range(31):
            x = rand(-3.19, -0.26)
            y = rand(-1.48, 0.58)
            posy(
                x, y, 0.397, rand(0.027, 0.072), R.choice([rose, scarlet, amber, ivory])
            )


def wall():
    section("01 • Brick and plaster")
    for i in range(4):
        x = -2.4 + i * 1.6
        box(x, 0, 0, 1.6, 0.814, 0.224, granite)
        box(x, 0, 0.224, 1.6, 0.698, 0.335, iron)
        box(x, 0, 0.559, 1.6, 0.797, 0.13, ochre)
        box(x, 0, 0.689, 1.6, 0.571, 1.74, clay, 0.014, t=rand(0.94, 1.05))
        box(x, 0, 2.429, 1.6, 0.68, 0.12, sand)
        box(x, 0, 2.549, 1.6, 0.776, 0.164, lime)
        if fine:
            for j in range(3):
                box(x, 0, 2.713 + j * 0.065, 1.6, 0.649 - 0.107 * j, 0.065, orange)
            for s in [-1, 1]:
                with move(x, 0, 0, pi if s > 0 else 0):
                    band(0, -0.345, 2.49, 1.6, 0.107)
    section("02 • Pier and coping")
    course(
        0,
        0,
        0,
        0.941,
        0.938,
        [
            (0, 0.104, granite),
            (0.31, 0.104, sand),
            (0.37, 0.071, lime),
            (0.705, 0.063, iron),
            (0.824, 0.021, ochre),
            (2.581, 0.021, orange),
            (2.631, 0.09, sand),
            (2.71, 0.13, lime),
            (2.92, 0.13, ochre),
            (3.006, 0.066, lime),
            (3.17, 0.024, sand),
            (3.291, -0.106, lime),
        ],
        0.06,
    )
    for i in [0, 2]:
        with move(r=i * pi / 2):
            if fine:
                tablet(0, -0.493, 1.744, 0.68, 1.43, red, 1.48)
                rosette(0, -0.495, 1.744, 0.315)


def marker():
    section("01 • Terminal pier")
    plinth(1.63, 1.63, 0.655)
    course(
        0,
        0,
        0.655,
        1.346,
        1.346,
        [
            (0, 0.117, iron),
            (0.175, 0.111, lime),
            (0.238, 0.055, sand),
            (0.345, 0.031, iron),
            (2.689, 0.031, ochre),
            (2.727, 0.136, lime),
            (2.82, 0.125, sand),
        ],
        0.046,
    )
    for i in range(4):
        with move(r=i * pi * 0.5):
            if fine:
                tablet(0, -0.706, 2.172, 0.996, 2.117, jade if i % 2 else red, 1.19)
                for s in [-1, 1]:
                    box(0.535 * s, -0.707, 1.067, 0.096, 0.117, 2.202, lime, 0.016)
                    lozenge(
                        0.169 * s, -0.714, 1.872, 0.201, 0.86, ochre, 0.088, -s * 0.42
                    )
                box(0, -0.718, 1.404, 0.061, 0.072, 0.81, brass)
                rosette(0, -0.714, 2.483, 0.433, 11, 0)
    section("02 • Projecting drip and bud")
    ceiling(1.48, 1.48, 3.46)
    lathe(
        0,
        0,
        4.187,
        [
            (0, 0.715, iron),
            (0.105, 0.753, lime),
            (0.18, 0.699, sand),
            (0.349, 0.667, ochre),
            (0.463, 0.517, lime),
            (0.51, 0.297, sand),
        ],
        8,
    )
    crest(0, 0, 4.688, 0.71)


def roof(kind, base, scale=1):
    # One shallow tala with corner kutas and a shaded neck.
    section("05 • Miniatures and neck")
    w = 2.92 * scale
    box(0, 0, base, w, w, 0.39, sand, 0.042)
    for i in range(4):
        with move(r=i * pi / 2):
            if fine:
                box(0, -w * 0.51, base, 1.042 * scale, 0.251, 0.488, iron, 0.015)
                for s in [-1, 1]:
                    box(
                        s * 0.399 * scale,
                        -w * 0.54,
                        base,
                        0.133,
                        0.16,
                        0.434,
                        lime,
                        0.021,
                    )
                box(
                    0, -w * 0.53, base + 0.421, 1.166 * scale, 0.345, 0.108, lime, 0.023
                )
                kudu(0, -w * 0.53 - 0.182, base + 0.503, 0.254 * scale, lime)
            with move(w * 0.434, -w * 0.434, base):
                course(
                    0,
                    0,
                    0,
                    0.562 * scale,
                    0.562 * scale,
                    [
                        (0, 0.05, sand),
                        (0.31, 0.045, ochre),
                        (0.363, 0.109, iron),
                        (0.434, 0.126, lime),
                        (0.613, 0.02, ochre),
                        (0.68, -0.123, lime),
                    ],
                )
                if fine:
                    crest(0, 0, 0.664, 0.34, ochre)
    course(
        0,
        0,
        base + 0.378,
        2.13 * scale,
        2.13 * scale,
        [
            (0, 0.194, iron),
            (0.093, 0.19, lime),
            (0.18, 0.042, sand),
            (0.32, 0.025, ochre),
            (0.37, 0.076, lime),
        ],
        0.087,
    )
    n = 8 if kind == 0 else 12 if kind == 1 else 16 if kind == 2 else 4
    stretch = 0.576 if kind == 1 else 0
    radius = [1.22, 0.875, 1.211, 1.74][kind] * scale
    h = [1.72, 1.253, 1.323, 1.59][kind] * scale
    z = base + 0.74

    def drum(z, profile):
        lathe(
            0,
            0,
            z,
            [(a * h, r * radius, k) for a, r, k in profile],
            n,
            0.84,
            stretch=stretch,
        )

    drum(
        z,
        [
            (0, 0.736, iron),
            (0.193, 0.715, sand),
            (0.243, 0.898, lime),
            (0.285, 0.934, iron),
        ],
    )
    for i in range(4):
        with move(r=i * pi / 2):
            for s in [-1, 1]:
                box(
                    0.413 * s * scale,
                    -0.711 * scale,
                    z,
                    0.199,
                    0.269,
                    0.288 * h,
                    lime,
                    0.024,
                )
    section("06 • Crown")
    p = [
        (0.27, 0.91, sand),
        (0.342, 1.046, lime),
        (0.409, 1.033, ochre),
        (0.447, 0.985, sand),
    ]
    p += [
        [(0.67, 0.895, ochre), (0.803, 0.722, ochre), (0.932, 0.436, lime)],
        [(0.64, 0.937, orange), (0.839, 0.68, ochre), (0.947, 0.33, lime)],
        [(0.623, 1.05, jade), (0.772, 0.921, jade), (0.916, 0.567, jade)],
        [
            (0.57, 0.784, clay),
            (0.599, 0.819, lime),
            (0.643, 0.819, sand),
            (0.654, 0.743, iron),
            (0.828, 0.549, clay),
            (0.884, 0.38, sand),
            (0.918, 0.404, lime),
        ],
    ][kind]
    p += [(0.968, 0.332, iron), (1, 0.266, lime)]
    drum(z, p)
    if fine:
        for i in range(n):
            with move(stretch * (1 if sin(i * tau / n) > 0 else -1), 0, 0, i * tau / n):
                if kind == 1 and i % (n // 2) == 0:
                    continue
                for (a, r, _), (b, q, _) in zip(p[3:-2], p[4:-1]):

                    def point(z0, width, radius0):
                        return (
                            width,
                            -radius0 * radius * cos(pi / n)
                            + (0.004 if width else -0.029),
                            z + z0 * h,
                        )

                    for s in [-1, 1]:
                        ps = [
                            point(a, 0, r),
                            point(a, s * 0.041 * r, r),
                            point(b, s * 0.041 * q, q),
                            point(b, 0, q),
                        ]
                        face(ps if s > 0 else ps[::-1], lime if s < 0 else ochre, 1)
        if kind == 2:
            for j in range(24):
                with move(r=j * pi / 12):
                    # Overlapping petal tips folded onto the copper dome.
                    r = radius
                    ps = [
                        (0, -r * 1.015, z + 0.359 * h),
                        (0.152 * scale, -r * 0.996, z + 0.552 * h),
                        (0, -r * 0.816, z + 0.796 * h),
                        (-0.152 * scale, -r * 0.996, z + 0.552 * h),
                    ]
                    q = (0, -r * 1.105, z + 0.559 * h)
                    for m in range(4):
                        face([ps[m - 1], ps[m], q], (jade, ochre, jade, blue)[m], 1.5)
        if kind == 3:
            for j in range(4):
                with move(r=j * pi / 2):
                    crest(0.829, -0.829, z + 0.623 * h, 0.527)
                    band(0, -radius * 0.5796, z + 0.62 * h, 1.883, 0.062)
        for i in range(4):
            with move(r=i * pi / 2):
                reach = radius * cos(pi / n) + (stretch if i % 2 else 0)
                if kind == 1 and i % 2 == 0:
                    for x in [-0.73, 0, 0.73]:
                        kudu(x, -reach * 0.956, z + 0.563 * h, 0.241 * scale, lime)
                elif kind == 3:
                    kudu(0, -reach * 0.987, z + 0.508 * h, 0.249 * scale, lime)
                elif kind != 2:
                    kudu(
                        0,
                        -reach * 0.945,
                        z + 0.571 * h,
                        0.339 * scale if kind == 0 else 0.27 * scale,
                        lime,
                        True,
                    )
    for x in [-0.629, 0, 0.629] if kind == 1 else [0]:
        crest(x, 0, z + h - 0.014, (0.817 if kind == 1 else 0.951) * scale)


def sanctuary(kind):
    global variant
    variant = kind
    section("01 • Adhishthana and flight")
    plinth(4.368, 5.382, 0.82)
    entry(2.16, 2.83, 0.82)
    section("02 • Cell and porch")
    box(0, 0.935, 0.82, 3.59, 3.43, 2.74, sand, 0.08)
    for i in range(4):
        with move(0, 0.935, 0, i * pi / 2):
            v = 1.715 if i % 2 == 0 else 1.795
            for side in [-1, 1]:
                with move(side * 1.369, -v + 0.028, 0.82):
                    pillar(0, 0, 0, 2.737, 0.785, False, False)
            if i == 0:
                door(-v, 0.821, 2.14, 1.455)
            else:
                box(0, -v, 0.822, 1.589, 0.336, 2.65, iron, 0.029)
                box(
                    0,
                    -v - 0.132,
                    0.952,
                    1.216,
                    0.119,
                    2.363,
                    red if (kind + i) % 2 else jade,
                    0.025,
                )
                if fine:
                    for s in [-1, 1]:
                        box(
                            0.609 * s,
                            -v - 0.216,
                            1.031,
                            0.134,
                            0.204,
                            2.342,
                            ochre,
                            0.021,
                        )
                    box(0, -v - 0.212, 0.949, 1.468, 0.341, 0.156, lime, 0.035)
                    box(0, -v - 0.212, 3.196, 1.468, 0.341, 0.156, lime, 0.035)
                    # Framed tablet, separately cut petals and two drooping leaves.
                    frame(
                        0,
                        -v - 0.202,
                        2.068,
                        0.824,
                        0.824,
                        wheel if kind in [0, 3] else current,
                        brass,
                        0.062,
                    )
                    for s in [-1, 1]:
                        lozenge(
                            s * 0.211,
                            -v - 0.189,
                            1.387,
                            0.217,
                            0.411,
                            lime,
                            0.076,
                            -s * 0.68,
                        )
                        lozenge(
                            s * 0.122,
                            -v - 0.19,
                            2.881,
                            0.157,
                            0.446,
                            ochre,
                            0.094,
                            -s * 0.43,
                        )
                    rosette(0, -v - 0.199, 1.233, 0.123, 7, 2)
                    for s in [-1, 1]:
                        for j in range(3):
                            rosette(
                                s * 0.61, -v - 0.317, 1.439 + j * 0.684, 0.067, 6, 2
                            )
                    kudu(0, -v - 0.389, 3.178, 0.317, lime, True)
    section("03 • Open mandapa")
    for s in [-1, 1]:
        pillar(s * 1.408, -2.108, 0.82, 2.742, 1.035)
        if fine:
            box(s * 1.408, -1.626, 3.378, 0.457, 2.31, 0.215, sand, 0.039)
    if fine:
        garland(0, -2.404, 3.438, 2.791, 0.417, 66)
        if kind in (1, 3):
            for s in [-1, 1]:
                garland(s * 0.685, -2.446, 3.444, 1.355, 0.349, 33)
        for j in range(26):
            posy(
                rand(-0.91, 0.91),
                rand(-2.771, -1.291),
                0.821,
                rand(0.034, 0.075),
                R.choice([rose, amber, ivory]),
            )
    section("04 • Stone eaves")
    ceiling(4.034, 5.316, 3.555)
    with move(0, 0.654, 0):
        roof(kind, 4.273)
    if fine:
        for s in [-1, 1]:
            leaves(1.82 * s, -2.971, 3.947, 0.347)
            with move(0, 0, 0, s * pi / 2):
                leaves(2.172 * s, -2.329, 3.945, 0.565)
        for x in [-1.407, 1.407]:
            with move(x, -2.094, 4.267):
                course(
                    0,
                    0,
                    0,
                    0.56,
                    0.56,
                    [
                        (0, 0.132, iron),
                        (0.14, 0.136, lime),
                        (0.257, 0.022, sand),
                        (0.347, -0.126, lime),
                    ],
                )
                crest(0, 0, 0.339, 0.479, ochre)
        box(0, -2.061, 4.275, 1.921, 0.549, 0.143, sand, 0.017)
        if kind in (1, 3):
            for sign in [-1, 1]:
                box(0.554 * sign, -2.078, 4.405, 0.512, 0.448, 0.238, orange, 0.02)
                box(0.554 * sign, -2.078, 4.641, 0.621, 0.528, 0.072, lime, 0.02)
                crest(0.554 * sign, -2.078, 4.69, 0.328, lime)
        kudu(0, -2.365, 4.428, 0.344, ochre, True)


def tank():
    section("01 • Water shrine")
    plinth(3.482, 3.482, 0.619)
    entry(1.57, 1.872, 0.619, 4)
    for x in [-1.109, 1.109]:
        for y in [-1.109, 1.109]:
            pillar(x, y, 0.619, 2.302, 0.781, True, False)
    section("02 • Flower seat")
    lathe(
        0,
        0,
        0.619,
        [
            (0, 0.53, iron),
            (0.102, 0.588, lime),
            (0.233, 0.461, sand),
            (0.299, 0.34, iron),
            (0.523, 0.44, ochre),
            (0.618, 0.582, lime),
            (0.679, 0.564, brass),
            (0.69, 0.531, jade),
        ],
        12,
    )
    if fine:
        for i in range(14):
            with move(r=i * tau / 14):
                lozenge(0, -0.431, 1.083, 0.215, 0.28, lime, 0.088)
            posy(
                0.38 * sin(i * tau / 14),
                0.38 * cos(i * tau / 14),
                1.318,
                0.087,
                rose if i % 2 else ivory,
            )
        for i in range(4):
            with move(r=i * pi / 2):
                garland(0, -1.161, 2.877, 2.107, 0.294)

        for i in range(17):
            posy(
                rand(-0.681, 0.686),
                rand(-1.883, -0.838),
                0.62,
                rand(0.034, 0.069),
                R.choice([rose, ivory]),
            )
    section("03 • Overhanging eave")
    ceiling(3.052, 3.052, 2.915)
    if fine:
        for i in range(4):
            with move(r=i * pi / 2):
                leaves(1.281, -1.84, 3.306, 0.305)
    with move():
        roof(2, 3.63, 0.795)


def turn():
    # Finished right-angle return. The two open façades can also act as sockets.
    section("01 • Paving at the bend")
    box(0, 0, 0, 6.4, 6.4, 0.289, granite)
    if fine:
        for i in range(6):
            for j in range(7):
                box(
                    -3.2 + (i + 0.5) * 6.4 / 6,
                    -3.2 + (j + 0.5) * 6.4 / 7,
                    0.289,
                    6.4 / 6 - 0.004,
                    6.4 / 7 - 0.004,
                    0.105,
                    flag,
                    d=1.4,
                    t=rand(0.91, 1.09),
                )
    else:
        box(0, 0, 0.289, 6.4, 6.4, 0.105, flag)
    section("02 • Plaster return")
    for i in range(2):
        with move(r=-i * pi / 2):
            w = 6.4 if i == 0 else 5.92
            # The overlap belongs at the outside corner. Carry the wall
            # right through to the open end where the straight run joins.
            x = (6.4 - w) * 0.5
            box(x, 2.936, 0.37, w, 0.464, 3.31, clay)
            for z, h, r, k in [
                (0.395, 0.281, 0.651, iron),
                (0.676, 0.099, 0.729, lime),
                (3.176, 0.119, 0.72, sand),
                (3.295, 0.287, 0.86, wood),
            ]:
                box(x, 2.926, z, w, r, h, k)
            if fine:
                for j in range(2):
                    X = -1.58 + j * 2.75
                    box(X, 2.685, 0.876, 2.41, 0.083, 2.184, red if i == 1 else jade)
                    frame(
                        X, 2.632, 1.96, 1.092, 1.092, wheel if j == i else current, lime
                    )
    section("03 • Pier clusters")
    for x in [-2.279, 2.279]:
        for y in [-2.279, 2.279]:
            pillar(x, y, 0.394, 3.01, 0.919, True, False)
    section("04 • Eave and hip")
    for i in range(4):
        with move(r=i * pi / 2):
            box(0, -2.302, 3.388, 5.152, 0.467, 0.213, teak, 0.03)
            box(0, -2.856, 3.594, 6.494, 0.521, 0.12, sand)
            if fine:
                band(0, -3.119, 3.66, 6.234, 0.092, curl)
            slab((-2.9, -2.9, 3.625), (0, 0, 5.61), 0.217, 0.208, wood)
            face(
                [(-3.225, -3.225, 3.74), (3.225, -3.225, 3.74), (0, 0, 5.765)],
                teak,
                0.72,
            )
            if fine:
                for j in range(13):
                    X = (j - 6) * 0.437
                    slab(
                        (X, -2.912, 3.54), (X * 0.065, -0.158, 5.48), 0.099, 0.14, wood
                    )
            steps = 28 if fine else 1
            taper = 0.35 / 3.31
            for j in range(steps):
                a = -3.31 + j * 6.62 / steps
                q = 6.62 / steps
                curve = (
                    [(0, 0.026), (0.22, 0.084), (0.59, 0.015), (1, 0.026)]
                    if fine
                    else [(0, 0.02), (1, 0.02)]
                )
                for (f, h), (g, b) in zip(curve, curve[1:]):
                    A = a + q * f
                    B = a + q * g
                    face(
                        [
                            (A, -3.31, 3.806 + h),
                            (B, -3.31, 3.806 + b),
                            (B * taper, -0.35, 5.821 + b * 0.26),
                            (A * taper, -0.35, 5.821 + h * 0.26),
                        ],
                        tile,
                        1.13,
                        rand(0.91, 1.076),
                    )
                    face(
                        [
                            (A, -3.31, 3.72),
                            (B, -3.31, 3.72),
                            (B, -3.31, 3.806 + b),
                            (A, -3.31, 3.806 + h),
                        ],
                        orange,
                    )
            slab((-3.33, -3.33, 3.797), (-0.26, -0.26, 5.813), 0.203, 0.165, orange)
            box(0, -3.218, 3.697, 6.546, 0.172, 0.088, iron)
    course(
        0,
        0,
        5.67,
        0.804,
        0.804,
        [
            (0, 0.059, iron),
            (0.168, 0.123, sand),
            (0.257, 0.123, lime),
            (0.419, -0.086, ochre),
        ],
        0.068,
    )
    crest(0, 0, 6.076, 0.814)


designs = {
    "Turn": (turn, 2048, 1),
    "Walk": (gallery, 4096, 1),
    "Quiet": (lambda: gallery(True), 3072, 1),
    "Wall": (wall, 1024, 0),
    "Threshold": (marker, 1536, 0),
    "Crown": (lambda: sanctuary(0), 3584, 0),
    "Vault": (lambda: sanctuary(1), 2560, 0),
    "Lotus": (lambda: sanctuary(2), 2560, 0),
    "Square": (lambda: sanctuary(3), 2560, 0),
    "Pool": (tank, 2560, 2),
}


def weight(P, k, d, obj):
    if not fine:
        return d
    if k == 30:
        return d
    if 20 <= k <= 23:
        return d
    if max(p[2] for p in P) < 0.21:
        return 0.56 * d
    if "Open mandapa" in obj:
        return 2.26 * d
    if "Stone eaves" in obj and max(p[1] for p in P) < -2.2:
        return 2.42 * d
    if min(p[2] for p in P) > 3.5 and k != 4:
        return 0.98 * d
    if k == 4:
        return 1.28
    if "Rain steps" in obj and min(p[2] for p in P) < 0.39:
        return d * 0.24
    if "Rafters" in obj:
        return d * 0.73
    if "Lime and iron" in obj and max(p[1] for p in P) > 2.25:
        return d * 0.5
    if "Cell and porch" in obj and max(p[1] for p in P) > 0.5:
        return d * 0.68
    return d


def silhouette(name):
    """Cut one profile through all connected courses, including the skyline version."""
    if name not in ("Crown", "Lotus", "Vault", "Square", "Pool"):
        return
    from functools import lru_cache

    tank = name == "Pool"
    offset = 0.641 if tank else 0

    def s(a, b, x):
        r = max(0.0, min(1.0, (x - a) / (b - a)))
        return r * r * (3 - 2 * r)

    @lru_cache(None)
    def shape(p):
        x, y, z = p
        q = z + offset
        eave = s(3.545, 3.915, q) * s(4.85, 4.015, q)
        neck = s(4.50, 5.07, q) * s(5.72, 5.16, q)
        swell = s(5.05, 5.875, q) * s(7.23, 6.4, q)
        lip = 0.049 * eave - 0.035 * neck + 0.104 * swell
        # The cell stays square. Slightly expand the rim, then pinch the neck.
        x *= 1 + lip
        y += (y - (0 if tank else 0.654 * s(4.27, 5.05, q))) * lip
        z += 0.085 * max(q - 5.1, 0) + 0.079 * max(q - 6.39, 0)
        return x, y, z

    for i, (o, P, k, d, t) in enumerate(cuts):
        cuts[i] = (o, tuple(shape(p) for p in P), k, d, t)


def fresh_leaf(x, y, z, length, lean, k):
    # Fold two planes along the vein, with a hooked lower point.
    a = (x, y, z)
    b = (x + lean * 0.36, y - 0.035, z - length * 0.37)
    c = (x + lean * 0.78, y - 0.039, z - length * 0.81)
    tip = (x + lean, y - 0.022, z - length)
    for side, v in [(-1, 1.28), (1, 0.75)]:
        r = (b[0] + length * side * 0.147, b[1] + 0.021, b[2] - 0.005)
        t = (c[0] + length * side * 0.067, c[1] + 0.014, c[2] + 0.021)
        for f in [(a, b, r), (b, c, t, r), (c, tip, t)]:
            face(f if side == 1 else f[::-1], k, 0, v)


def leaves(x, y, z, span):
    for j in range(9):
        u = j / 8 - 0.5
        fresh_leaf(
            x + span * u,
            y + rand(-0.01, 0.01),
            z + 0.009 * sin(8 * u),
            rand(0.136, 0.263) * (1 - 0.64 * abs(u)),
            span * u * 0.35 + rand(-0.025, 0.025),
            green if j % 3 else jade,
        )


def hanging(x, y, z, d):
    # A trio of florets below the knot and fresh paired sprays.
    for s in (-1, 1):
        for j in range(3):
            fresh_leaf(
                x + 0.015 * s,
                y + 0.004 * j,
                z - j * d * 0.08,
                d * rand(0.53, 0.78),
                s * d * (0.34 - 0.087 * j),
                green if j == 1 else jade,
            )
    for i in range(4):
        bead(
            x,
            y - 0.047,
            z - (i + 0.53) * 0.172 * d,
            d * 0.121,
            ivory if i == 1 else scarlet,
            5,
            1.17,
        )
    for i in range(6):
        a = tau * i / 6
        bead(
            x + d * 0.117 * cos(a),
            y - 0.052 + d * 0.121 * sin(a),
            z - 0.812 * d,
            d * 0.092,
            amber,
            5,
            1.75,
        )
    bead(x, y - 0.052, z - 0.86 * d, d * 0.112, scarlet, 5, 1.58)


def make(name, far):
    global fine, cuts
    fine = not far
    cuts = []
    R.seed(862 + list(designs).index(name))
    fn, size, typ = designs[name]
    fn()
    silhouette(name)
    suffix = "-far" if far else ""
    if far:
        size = 1024 if name in ("Walk", "Quiet") else 512
    # Two contiguous blocks sometimes share an internal end cap. Remove both faces.
    from collections import Counter

    keys = [
        tuple(sorted(tuple(round(u, 6) for u in pt) for pt in P)) for _, P, *_ in cuts
    ]
    freq = Counter(keys)
    cuts = [f for f, key in zip(cuts, keys) if freq[key] == 1]
    stage = len(cuts)
    if fine:
        section("STUDIO • Floor")
        face(
            [
                (-15, -15, -0.003),
                (15, -15, -0.003),
                (15, 15, -0.003),
                (-15, 15, -0.003),
            ],
            30,
            0.29,
        )
    base = ".work/" + name + suffix
    with open(base + ".geo", "wb") as out:
        fmt = struct.Struct("<12fifif")
        for obj, P, k, d, t in cuts:
            out.write(
                fmt.pack(
                    *(v for p in P for v in p),
                    k,
                    weight(P, k, d, obj),
                    3 if P[2] == P[3] else 4,
                    t,
                )
            )
    subprocess.run([".work/paint", base, str(size), str(typ)], check=True)
    img = Image.frombytes("RGB", (size, size), Path(base + ".rgb").read_bytes())
    img.save(base + ".jpg", quality=96, subsampling=0)
    a = 0
    groups = []
    for j, (obj, *_) in enumerate(cuts):
        if j == len(cuts) - 1 or cuts[j + 1][0] != obj:
            groups.append((obj, a, j + 1))
            a = j + 1
    Path(base + ".json").write_text(json.dumps(groups))


if __name__ == "__main__":
    for name in sys.argv[1:]:
        if name in designs:
            for far in [False] if "--draft" in sys.argv else [False, True]:
                make(name, far)
