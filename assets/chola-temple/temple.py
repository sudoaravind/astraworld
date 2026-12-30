"""Build with Blender --background --factory-startup --python-exit-code 1 --python temple.py"""

import bpy, sys, os, pathlib

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
if not bpy.app.background:
    raise RuntimeError("Run in a fresh background Blender instance")
bpy.ops.wm.read_factory_settings(use_empty=True)
from atelier import *

scene.name = "Astra  |  The Lotus Court"
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1
bpy.context.preferences.filepaths.save_version = 0
BAS = "01 | Adhishthana • terraces"
WALL = "02 | Sanctuary • lower registers"
TOWER = "03 | Vimana • ten diminishing courses"
CROWN = "04 | Neck, octagon and kalasha"
HALL = "05 | Mandapa • hall and porch"
FIG = "06 | Carved figures"
RITE = "07 | Flowers, bronze and Nandi"


def stone():
    return rng.choice([0, 0, 0, 1, 4, 2, 5, 4])


def strip(m, t, w, h, count, k):
    old = m.t
    m.t = old @ t
    for i in range(count):
        m.panel(w * ((i + 0.5) / count - 0.5), 0, 0, w / count, h, k)
    m.t = old


def arches(m, t, size, base=0, detail=True):
    """Horseshoe moulding with a leaf point, over a deeply set recessed disc."""
    old = m.t
    m.t = old @ t @ scale(size)
    m.block(0, 0.08, -0.072, 0.99, 0.58, 0.19, base)
    m.panel(0, 0.09, 0.032, 0.9, 0.9, 18)
    for s in sides:
        pts = [
            (s * x, h, z)
            for x, h, z in [
                (0.29, 0, 0.05),
                (0.55, 0.23, 0.05),
                (0.59, 0.49, 0.07),
                (0.49, 0.76, 0.09),
                (0.27, 0.935, 0.08),
                (0.11, 1.03, 0.075),
                (0, 1.23, 0.05),
            ]
        ]
        m.sweep(pts, [0.043, 0.1, 0.113, 0.121, 0.113, 0.093, 0.016], 1, 5)
        if detail:
            m.sweep(
                [
                    (s * 0.53, 0.27, 0.02),
                    (s * 0.75, 0.26, 0.045),
                    (s * 0.83, 0.42, 0.055),
                    (s * 0.77, 0.50, 0.08),
                    (s * 0.69, 0.43, 0.085),
                ],
                [0.055, 0.105, 0.076, 0.06, 0.029],
                0,
                5,
            )
            for j in range(3):
                a = 0.42 + j * 0.36
                m.sweep(
                    [
                        (s * 0.55 * cos(a), 0.5 + 0.55 * sin(a), 0.06),
                        (s * 0.76 * cos(a), 0.5 + 0.76 * sin(a), 0.066),
                    ],
                    [0.071, 0.009],
                    4,
                    5,
                )
    m.t = old


def cell(kind):
    m = Cut()
    h = kind == "central"
    corner = kind == "corner"
    w = 1 if corner else 1.5 if h else 1.18
    dep = 1 if corner else 0.74
    m.rect(
        0, 0, 0, w, dep, [(0, 0.015), (0.07, -0.025), (0.13, 0.045), (0.19, 0.045), (0.21, 0.08)], [0, 1, 2, 0]
    )
    m.block(0, 0.21, 0, w - 0.20, 0.35, dep - 0.2, 7)
    m.rect(0, 0.55, 0, w, dep, [(0, 0.06), (0.077, -0.045), (0.135, -0.053), (0.17, 0.017)], [0, 1, 4])
    if corner:
        m.lathe(0, 0.71, 0, [(0, 0.505), (0.1, 0.49), (0.22, 0.395), (0.29, 0.24), (0.32, 0.14)], 1, 8)
        m.lathe(0, 1.02, 0, [(0, 0.106), (0.05, 0.129), (0.14, 0.089), (0.23, 0)], 0, 7)
    else:
        m.rect(0, 0.719, 0, w, dep, [(0, 0), (0.13, 0.04), (0.225, 0.112), (0.285, 0.22)], [0, 1, 4])
        for x in [-w * 0.38, 0, w * 0.38]:
            m.lathe(x, 1, 0, [(0, 0.066), (0.047, 0.097), (0.17, 0)], 1, 6)
    for a in [0, pi / 2] if corner else [0]:
        m.t = yaw(a) @ tr(z=dep * 0.5)
        m.panel(0, 0.22, -0.099, 0.19, 0.295, 10)
        for s in sides:
            for x in [0.16, w * 0.39] if h else [w * 0.31]:
                m.rect(
                    s * x,
                    0.185,
                    -0.07,
                    0.136,
                    0.146,
                    [(0, 0), (0.08, 0.019), (0.284, 0.019), (0.35, -0.024), (0.39, -0.026)],
                    0,
                )
        if h:
            m.block(0, 0.2, -0.01, 0.30, 0.345, 0.14, 2)
            m.panel(0, 0.22, 0.062, 0.245, 0.292, 33)
            strip(m, tr(0, 0.612, 0.057), w, 0.074, 4, 28)
        arches(m, tr(0, 0.652, 0.024), 0.52 if h else 0.31, 0, h)
    return m.mesh("Corner kuta" if corner else "Central sala" if h else "Lateral sala", TOWER)


def tower():
    kuta, sala, minor = [cell(i) for i in ("corner", "central", "minor")]
    y = 14.15
    for i in range(10):
        dy = 3.52 - 0.135 * i
        a = 12.28 - 1.125 * i + 0.027 * i * i
        b = 12.28 - 1.125 * (i + 1) + 0.027 * (i + 1) ** 2
        m = Cut()
        m.rect(
            0,
            0,
            0,
            a * 2,
            a * 2,
            [(0, 0.05), (0.07 * dy, 0), (0.14 * dy, 0.24), (0.19 * dy, 0.46), (0.23 * dy, 0.47)],
            [1, 0, 2, 7],
        )
        m.rect(
            0,
            dy * 0.215,
            0,
            2 * a,
            2 * a,
            [(0, 1.19), (0.57 * dy, a - b + 0.82), (0.7 * dy, a - b + 0.77), (0.785 * dy, a - b + 0.15)],
            [3, 2, 0],
        )
        m.emit("Tala %02d • core and eave" % (i + 1), TOWER, tr(y=y))
        q = Cut()
        z = a - 0.79
        n = 11 if i < 4 else 9 if i < 7 else 7
        for j in range(n):
            x = (j - (n - 1) / 2) * (a - 1.28) * 2 / n
            q.block(x, 0.168 * dy, a - 1.31, 0.34, 0.69 * dy, 0.72, stone())
            q.block(x, 0.69 * dy, a - 1.27, 0.6, 0.16 * dy, 0.79, 4)
        strip(q, tr(0, 0.005 * dy, a + 0.004), 2 * a, 0.073 * dy, n, 29)
        flank = 2 if i < 5 else 1 if i < 9 else 0
        r = dy * 0.76
        for a0 in angles:
            f = tr(y=y) @ yaw(a0)
            place(kuta, f @ tr(a - r * 0.49, 0.169 * dy, a - r * 0.49) @ scale(r))
            place(sala, f @ tr(0, 0.136 * dy, a - 0.37) @ scale(0.94 * dy, 0.88 * dy, 0.8 * dy))
            for j in range(flank):
                for s in sides:
                    x = 1.98 * dy / 2 + (a - r - 1.98 * dy / 2) * (j + 0.5) / flank
                    w = (a - r - 1.91 * dy / 2) / flank
                    place(
                        minor,
                        f @ tr(s * x, 0.177 * dy, z) @ scale(min(dy * 0.77, w * 0.81), dy * 0.70, r * 0.79),
                    )
        fascia = q.mesh("Tala %02d • shaded returns" % (i + 1), TOWER)
        for a0 in angles:
            place(fascia, tr(y=y) @ yaw(a0))
        y += dy
    m = Cut()
    m.rect(0, y, 0, 8, 8, [(0, 0), (0.25, -0.14), (0.61, 0.23), (0.81, 0.24), (0.88, 0.39)], [0, 1, 2, 5])
    m.lathe(0, y + 0.78, 0, [(0, 3.62), (0.39, 3.33), (1.32, 3.29), (1.46, 3.66), (1.65, 3.75)], 2, 8)
    m.lathe(
        0,
        y + 2.34,
        0,
        [
            (0, 3.67),
            (0.17, 4.18),
            (0.36, 4.46),
            (0.61, 4.45),
            (0.72, 4.25),
            (1.01, 4.26),
            (1.84, 3.99),
            (2.78, 3.33),
            (3.53, 2.26),
            (3.88, 1.12),
            (3.91, 0),
        ],
        [0, 1, 1, 4, 2, 1, 1, 1, 1, 1],
        8,
    )
    for j in range(8):
        a = j * pi / 4
        f = yaw(a)
        m.t = f
        arches(m, tr(0, y + 2.81, 4.18) @ pitch(-0.26), 1.32, 0, True)
        m.t = f @ yaw(pi / 8)
        m.sweep(
            [
                (0, y + 2.95, 4.38),
                (0, y + 3.48, 4.29),
                (0, y + 4.23, 4.03),
                (0, y + 5.16, 3.36),
                (0, y + 5.90, 2.26),
                (0, y + 6.24, 1.17),
            ],
            0.091,
            4,
            7,
        )
        m.t = f
        if j % 2 == 0:
            m.lathe(
                2.97,
                y + 0.71,
                2.97,
                [(0, 0.68), (0.26, 0.64), (0.46, 0.51), (0.63, 0.58), (0.92, 0.48), (1.08, 0.34), (1.42, 0.09)],
                0,
                8,
            )
    m.t = I
    m.lathe(0, y + 6.05, 0, [(0, 1.43), (0.29, 1.38), (0.47, 1.01), (0.69, 0.87)], 0, 32, flutes=0.12)
    m.emit("Eight-sided stone shikhara • radial ribs", CROWN)
    m = Cut()
    m.lathe(
        0,
        y + 6.67,
        0,
        [
            (0, 0.82),
            (0.18, 0.94),
            (0.3, 0.64),
            (0.49, 0.44),
            (0.72, 0.71),
            (1.08, 0.81),
            (1.42, 0.64),
            (1.63, 0.36),
            (1.7, 0.52),
            (1.84, 0.50),
            (2.01, 0.23),
            (2.12, 0.32),
            (2.34, 0.25),
            (2.92, 0),
        ],
        0,
        16,
        smooth=True,
    )
    m.emit("Single kalasha", CROWN, material=gold)


def base(name, t, w, d, tiles=True):
    m = Cut()
    # Long slabs sit over a recessed elephant course and a rounded kumuda.
    m.rect(
        0,
        0,
        0,
        w,
        d,
        [
            (0, 0.08),
            (0.16, 0),
            (0.36, 0),
            (0.45, 0.18),
            (0.52, 0.18),
            (0.58, 0.31),
            (1.17, 0.31),
            (1.21, 0.14),
            (1.29, 0.12),
            (1.42, 0.23),
            (1.55, 0.12),
            (1.68, 0.086),
            (1.82, 0.15),
            (1.91, 0.28),
            (2.16, 0.28),
            (2.22, 0.1),
            (2.30, 0.08),
            (2.35, 0.16),
            (2.465, 0.03),
        ],
        [3, 2, 4, 3, 1, 3, 0, 4, 2, 5, 0, 1, 4, 2, 0, 1, 3, 1],
    )
    for j, a in enumerate(angles):
        width, depth = (w, d) if j % 2 == 0 else (d, w)
        m.t = yaw(a) @ tr(0, 0, depth / 2)
        N = max(1, round((width - 0.55) / 0.78))
        step = (width - 0.55) / N
        for l in range(N):
            x = -width * 0.5 + 0.275 + step * (l + 0.5)
            m.block(x, 0.56, -0.268, step - 0.011, 0.615, 0.14, stone(), 0.024)
            m.panel(x, 0.574, -0.195, step - 0.037, 0.57, 32 if l % 4 != 3 else 33)
        strip(m, tr(0, 1.899, -0.273), width - 0.64, 0.26, round(width / 1.03), 28)
    if tiles:
        m.t = I
        nx, nz = round(w / 1.62), round(d / 1.62)
        for i in range(nx):
            for j in range(nz):
                x = (i + 0.5 - nx / 2) * (w - 0.08) / nx
                z = (j + 0.5 - nz / 2) * (d - 0.08) / nz
                m.block(
                    x,
                    2.452,
                    z,
                    (w - 0.08) / nx - 0.012,
                    0.068,
                    (d - 0.08) / nz - 0.012,
                    rng.choice([0, 4, 4, 6, 1]),
                    0.014,
                )
    m.emit(name, BAS, t)


def carving(dance):
    """Two complementary attendant poses. Local foot y=0, headdress y=3."""
    m = Cut()
    m.lathe(0, 0, 0, [(0, 0.51), (0.08, 0.54), (0.16, 0.40), (0.22, 0.43)], 1, 12, 0.67)

    def cord(p, r=0.03, k=1):
        m.sweep(p, r, k, 6, True)

    for s in sides:
        foot = (s * 0.185, 0.29, 0.045)
        knee = (s * (0.43 if dance and s > 0 else 0.24), 0.75, 0.19 if s > 0 else 0.03)
        if dance and s > 0:
            foot = (0.031, 0.585, 0.22)
        cord([foot, knee, (s * 0.145, 1.32, 0)], [0.073, 0.119, 0.17], 0)
        m.ball(foot[0], foot[1] - 0.035, foot[2] + 0.043, 0.094, 0.061, 0.165, 1)
        m.ball(foot[0], foot[1] + 0.04, foot[2], 0.104, 0.043, 0.107, 4)
    m.lathe(
        0,
        1.06,
        0,
        [
            (0, 0.343),
            (0.16, 0.376),
            (0.23, 0.33),
            (0.43, 0.224),
            (0.57, 0.268),
            (0.79, 0.394),
            (0.885, 0.375),
            (0.96, 0.16),
            (1.1, 0.112),
        ],
        0,
        12,
        0.67,
        True,
    )
    m.lathe(0, 1.21, 0, [(0, 0.375), (0.05, 0.408), (0.1, 0.373), (0.156, 0.357)], 1, 10, 0.72)
    m.ball(0, 1.3, 0.265, 0.097, 0.1, 0.045, 4)
    # Flared pleats and crossed sash.
    for i in range(7):
        a = (i - 3) * 0.109
        cord(
            [
                (a * 0.44, 1.26, 0.248 - abs(a) * 0.13),
                (a * 0.9, 0.925, 0.24 - abs(a) * 0.18),
                (a * 1.07, 0.755 + abs(a) * 0.46, 0.251 - abs(a) * 0.16),
            ],
            [0.027, 0.073, 0.05],
            4 if i % 2 else 1,
        )
    for s in sides:
        shoulder = (s * 0.322, 1.881, 0)
        elbow = (s * 0.535, 1.50, 0.10)
        wrist = (s * 0.32, 1.21, 0.29)
        end = (s * 0.35, 1.025, 0.304)
        if (dance and s < 0) or (not dance and s > 0):
            elbow = (s * 0.64, 1.72, 0.1)
            wrist = (s * 0.69, 2.08, 0.18)
            end = (s * 0.655, 2.27, 0.175)
        elif dance:
            elbow = (0.63, 1.977, 0.013)
            wrist = (0.835, 1.91, 0.075)
            end = (0.842, 1.797, 0.09)
        cord([shoulder, elbow, wrist], [0.13, 0.093, 0.067], 0)
        m.ball(*shoulder, 0.145, 0.14, 0.126, 1)
        m.ball(*wrist, 0.087, 0.076, 0.085, 1)
        cord([wrist, end], [0.074, 0.042], 4)
        for j in range(3):
            cord(
                [
                    (end[0] + j * 0.031 - 0.03, end[1], end[2]),
                    (end[0] + j * 0.037 - 0.018, end[1] + (0.086 if end[1] > 2 else -0.091), end[2] + 0.034),
                ],
                [0.021, 0.012],
                1,
            )
        cord(
            [(s * 0.145, 1.946, 0.119), (s * 0.259, 1.694, 0.184), (s * 0.134, 1.523, 0.166), (0, 1.45, 0.191)],
            0.033,
            1,
        )
    for j in range(3):
        cord(
            [
                (0.245 * cos(a), 1.991 - (0.181 + 0.061 * j) * sin(a), 0.151 + 0.135 * sin(a))
                for a in [i * pi / 8 for i in range(9)]
            ],
            0.024,
            1,
        )
    m.t = tr(0.048 if dance else 0, 2.263, 0) @ roll(-0.143 if dance else 0.072) @ yaw(0.22 if dance else -0.12)
    m.ball(0, 0, 0, 0.238, 0.302, 0.219, 4, 12, 8)
    m.ball(0, 0.144, -0.063, 0.267, 0.257, 0.204, 2)
    for s in sides:
        m.ball(s * 0.223, -0.035, 0.01, 0.058, 0.111, 0.046, 1)
        m.ball(s * 0.239, -0.154, 0.065, 0.065, 0.088, 0.066, 1)
        cord([(s * 0.019, 0.046, 0.208), (s * 0.086, 0.068, 0.213), (s * 0.159, 0.035, 0.16)], 0.021, 0)
        cord([(s * 0.04, 0.008, 0.22), (s * 0.092, -0.004, 0.207), (s * 0.135, 0.017, 0.18)], 0.014, 3)
    m.ball(0, -0.037, 0.21, 0.037, 0.083, 0.046, 1)
    cord([(-0.057, -0.114, 0.2), (0, -0.12, 0.214), (0.058, -0.107, 0.198)], 0.014, 7)
    m.lathe(
        0,
        0.19,
        0,
        [
            (0, 0.24),
            (0.053, 0.303),
            (0.114, 0.271),
            (0.162, 0.251),
            (0.224, 0.255),
            (0.36, 0.128),
            (0.417, 0.16),
            (0.472, 0.091),
            (0.54, 0),
        ],
        1,
        12,
        0.89,
        flutes=0.139,
    )
    for j in range(7):
        a = j * 0.427 - 1.28
        m.ball(0.263 * sin(a), 0.248, 0.24 * cos(a), 0.04, 0.056, 0.038, 4, 6, 3)
    return m.mesh("Attendant • " + ("turn" if dance else "salutation"), FIG)


def pilaster(m, t, h, w, detail=False):
    old = m.t
    m.t = old @ t @ scale(w, h, w)
    m.rect(
        0,
        0,
        0,
        1,
        1,
        [
            (0, -0.12),
            (0.056, -0.12),
            (0.078, 0.035),
            (0.11, 0.04),
            (0.124, 0),
            (0.74, 0.064),
            (0.765, -0.037),
            (0.789, -0.04),
            (0.802, 0.08),
            (0.831, 0.08),
            (0.852, -0.06),
            (0.887, -0.17),
            (0.925, -0.14),
            (0.941, -0.264),
            (1, -0.27),
        ],
        [0, 1, 3, 4, 0, 1, 0, 2, 3, 4, 0, 1, 2, 0],
    )
    m.panel(0, 0.164, 0.501, 0.741, 0.095, 20)
    if detail:
        for j in range(3):
            m.panel(0, 0.294 + 0.14 * j, 0.505, 0.69, 0.108, 33 if j % 2 else 18)
    m.t = old


def sanctuary():
    base("Foundation • lotus foot", I, 26, 26)
    figures = [carving(i) for i in (0, 1)]
    m = Cut()
    m.block(0, 2.45, 0, 21.49, 11.76, 21.49, 3)
    for y in (7.25, 13.05):
        m.rect(
            0,
            y,
            0,
            24.8,
            24.8,
            [
                (0, 0.7),
                (0.13, 0.57),
                (0.21, 0.56),
                (0.4, 0.42),
                (0.49, 0.25),
                (0.58, 0.06),
                (0.77, 0.02),
                (0.88, 0.12),
                (1.06, 0.34),
                (1.15, 0.39),
            ],
            [2, 3, 1, 0, 2, 1, 0, 4, 1],
        )
    m.emit("Twin registers of the sanctum", WALL)
    for tier in (0, 1):
        y = 2.52 if tier == 0 else 8.40
        h = 4.74 if tier == 0 else 4.66
        m = Cut()
        for j in range(7):
            for i in range(15):
                m.block((i - 7) * 1.438, j * h / 7, 10.737, 1.43, h / 7 - 0.008, 0.131, stone(), 0.012)
        for s in sides:
            for i, (x, w, z) in enumerate([(3.03, 2.57, 11.37), (6.53, 2.15, 10.974), (9.89, 2.49, 11.29)]):
                x *= s
                m.block(x, 0, z - 0.495, w, h, 1.04, stone())
                m.block(x, 0.07, z + 0.045, w + 0.22, 0.4, 0.95, 0, 0.045)
                m.block(x, 0.45, z + 0.235, w - 0.24, 0.146, 0.69, 1, 0.032)
                m.block(x, 0.60, z + 0.055, w * 0.61, 3.04, 0.12, 3)
                m.panel(x, 0.632, z + 0.119, w * 0.54, 2.942, 10)
                for a in sides:
                    pilaster(m, tr(x + a * w * 0.387, 0.49, z + 0.255), 3.06, 0.377, i == 0)
                m.rect(
                    x,
                    3.53,
                    z + 0.13,
                    w + 0.25,
                    1.12,
                    [(0, 0.24), (0.22, 0.03), (0.32, 0), (0.49, 0.127), (0.56, 0.195)],
                    [2, 1, 0, 4],
                )
                arches(m, tr(x, 3.768, z + 0.68), 0.95, 0)
                strip(m, tr(x, 3.751, z + 0.707), w, 0.096, 3, 29)
            for x in (1.62, 4.81, 8.25, 11.24):
                pilaster(m, tr(s * x, 0.04, 11.07), h - 0.045, 0.615, True)
            m.block(s * 10.86, 0, 10.83, 1.37, h, 1.34, 2)
            for j in range(10):
                x = s * (0.53 + j * 1.184)
                m.t = tr(x, h + 0.65, 12.398)
                arches(m, I, 0.465, 0, False)
                m.t = I
        # The tower remains closed. The grille and door sit at the back of deep jambs.
        reg = m.mesh(("Upper" if tier else "Lower") + " • six niches", WALL)
        for a in angles:
            t = tr(y=y) @ yaw(a)
            place(reg, t)
            for s in sides:
                for i, (x, z) in enumerate([(3.03, 11.37), (6.53, 10.974), (9.89, 11.29)]):
                    place(
                        figures[(i + tier + int(a * 2) + int(s == 1)) % 2],
                        t @ tr(x * s, 0.598, z + 0.314) @ scale(0.921 if i == 1 else 1.012, 1.01, 0.855),
                    )
        m = Cut()
        m.block(0, 0, 10.978, 2.79, h, 0.31, 11)
        for j in range(9):
            m.block(0, 0.105 + j * 0.543, 11.192, 2.7, 0.072, 0.136, 0)
        for j in range(6):
            m.block((j - 2.5) * 0.493, 0, 11.187, 0.078, h, 0.126, 4)
        window = m.mesh("Screen in the axial recess", WALL)
        for a in angles if tier else angles[1:]:
            place(window, tr(y=y) @ yaw(a))
    m = Cut()
    for s in sides:
        m.block(s * 0.623, 2.52, 11.168, 1.23, 4.78, 0.71, 10, 0.044)
        for i in range(3):
            for j in range(6):
                x = s * (0.224 + i * 0.396)
                y = 2.91 + j * 0.706
                m.block(x, y - 0.31, 11.531, 0.371, 0.636, 0.124, 8, 0.035)
                m.panel(x, y - 0.166, 11.598, 0.334, 0.334, 19)
    m.emit("Closed teak double door", WALL)
    m = Cut()
    for s in sides:
        for j in range(7):
            m.block(s * 0.627, 2.638 + 0.701 * j, 11.602, 1.16, 0.04, 0.057)
        for i in range(3):
            for j in range(6):
                m.ball(s * (0.224 + i * 0.396), 2.91 + j * 0.706, 11.609, 0.057, 0.057, 0.041, 1, 6, 3)
        m.block(s * 0.058, 2.52, 11.636, 0.056, 4.57, 0.071)
    m.emit("Door bosses", WALL, material=bronze)


def column(painted=False):
    m = Cut()
    m.rect(
        0,
        0,
        0,
        1.23,
        1.23,
        [
            (0, 0.065),
            (0.08, 0.01),
            (0.17, 0.01),
            (0.265, 0.08),
            (0.29, 0.06),
            (0.35, 0.06),
            (0.46, 0.17),
            (0.51, 0.126),
            (0.65, 0.126),
            (0.74, 0.177),
        ],
        [2, 0, 1, 0, 2, 1, 3, 0, 1],
    )
    m.block(0, 0.725, 0, 0.866, 1.415, 0.866, 2, 0.039)
    m.rect(
        0,
        2.113,
        0,
        0.97,
        0.97,
        [(0, 0.04), (0.102, 0), (0.137, 0), (0.211, 0.067), (0.263, 0.067)],
        [1, 0, 4, 7],
    )
    m.lathe(
        0,
        2.37,
        0,
        [
            (0, 0.464),
            (0.11, 0.433),
            (0.14, 0.392),
            (0.31, 0.364),
            (0.38, 0.408),
            (0.42, 0.396),
            (0.473, 0.363),
            (1.10, 0.318),
            (1.19, 0.343),
            (1.225, 0.389),
            (1.298, 0.364),
            (1.38, 0.323),
            (1.49, 0.44),
            (1.535, 0.451),
        ],
        [4, 1, 0, 5, 1, 0, 4, 2, 1, 2, 3, 0, 1],
        8,
    )
    m.lathe(
        0,
        3.88,
        0,
        [
            (0, 0.43),
            (0.079, 0.352),
            (0.203, 0.336),
            (0.35, 0.526),
            (0.49, 0.595),
            (0.59, 0.524),
            (0.643, 0.433),
            (0.694, 0.526),
            (0.79, 0.617),
        ],
        [2, 3, 4, 0, 1, 4, 3, 0],
        16,
        flutes=0.062,
    )
    m.rect(
        0, 4.65, 0, 1.32, 1.32, [(0, 0.17), (0.102, 0.054), (0.16, 0), (0.246, 0), (0.3, 0.045)], [4, 0, 1, 3]
    )
    for a in angles:
        m.t = yaw(a)
        # Painted framed pier panels and a fluted cushion.
        m.block(0, 0.772, 0.437, 0.716, 1.275, 0.088, 3, 0.02)
        m.panel(0, 0.81, 0.484, 0.64, 1.191, 34 if painted and a in (0, pi) else 35 if painted else 33)
        for s in sides:
            m.block(s * 0.359, 0.746, 0.464, 0.048, 1.346, 0.066, 1, 0.01)
        for y, w, k in [(0.51, 0.982, 28), (2.139, 0.965, 26 if painted else 25)]:
            m.panel(0, y, w / 2 + 0.008, w, 0.121, k)
        for i in range(3):
            m.panel(0, 2.896 + i * 0.165, 0.352 - 0.014 * i, 0.259, 0.14, 19)
        m.rect(
            0,
            4.931,
            0.37,
            0.91,
            1.05,
            [(0, 0.147), (0.137, 0.077), (0.214, 0.005), (0.326, -0.19), (0.421, -0.19)],
            [2, 0, 1, 4],
        )
        m.panel(0, 5.264, 1.087, 0.983, 0.085, 29)
    m.t = I
    return m.mesh("Painted pier • dancer" if painted else "Lotus pier • eight facets", HALL)


def cover(t, w, d, xs, zs, name):
    m = Cut()
    for x in xs:
        m.block(x, 7.85, 0, 0.873, 0.48, d - 0.7, 2, 0.048)
        for s in sides:
            m.t = tr(x, 7.915, s * (d - 0.714) * 0.5) @ yaw(0 if s == 1 else pi)
            m.panel(0, 0, 0.012, 0.722, 0.325, 33)
            m.t = I
    for z in zs:
        m.block(0, 7.92, z, w - 0.6, 0.428, 0.844, 0, 0.032)
        for i, (x0, x1) in enumerate(zip(xs, xs[1:])):
            for s in sides:
                strip(
                    m,
                    tr((x0 + x1) / 2, 7.978, z + s * 0.429) @ yaw(0 if s == 1 else pi),
                    x1 - x0 - 0.9,
                    0.284,
                    2,
                    26 if i == len(xs) // 2 - 1 else 25,
                )
    for i, (x0, x1) in enumerate(zip(xs, xs[1:])):
        for j, (z0, z1) in enumerate(zip(zs, zs[1:])):
            x = (x0 + x1) * 0.5
            z = (z0 + z1) * 0.5
            w0 = x1 - x0 - 0.85
            d0 = z1 - z0 - 0.83
            m.rect(x, 8.046, z, w0, d0, [(0, 0.22), (0.11, 0.19), (0.12, 0.106), (0.266, -0.012)], [9, 12, 8])
            m.t = tr(x, 8.038, z) @ pitch(pi / 2)
            s0 = min(w0, d0) - 0.429
            m.panel(0, -s0 / 2, 0, s0, s0, 21 + (i + j) % 3)
            m.t = I
    m.rect(
        0,
        8.296,
        0,
        w,
        d,
        [
            (0, 0.41),
            (0.1, 0.26),
            (0.147, 0.26),
            (0.3, 0.136),
            (0.39, 0),
            (0.525, 0),
            (0.76, 0.105),
            (0.91, 0.287),
            (1, 0.432),
            (1.035, 0.312),
            (1.165, 0.312),
            (1.21, 0.4),
        ],
        [3, 1, 2, 0, 1, 4, 0, 1, 2, 4, 0],
    )
    for j, a in enumerate(angles):
        width, depth = (w, d) if j % 2 == 0 else (d, w)
        m.t = yaw(a)
        strip(m, tr(0, 8.7, depth / 2 + 0.006), width - 0.25, 0.128, round(width / 1.22), 29)
        n = round(width / 1.35)
        for i in range(n):
            x = (i + 0.5 - n / 2) * (width - 0.15) / n
            arches(m, tr(x, 8.768, depth / 2 + 0.015) @ pitch(-0.38), 0.565, 0, False)
        m.block(0, 9.46, depth / 2 - 0.565, width - 0.712, 0.278, 0.37, 5, 0.044)
        m.block(0, 9.701, depth / 2 - 0.567, width - 0.653, 0.115, 0.463, 1, 0.026)
        cnt = round((width - 1.22) / 2.38)
        for i in range(cnt):
            x = (i + 0.5) * (width - 1.22) / cnt - (width - 1.22) / 2
            arches(m, tr(x, 9.784, depth / 2 - 0.62), 0.457, 2, False)
            m.block(x, 9.78, depth / 2 - 0.67, 0.73, 0.16, 0.39, 1)
    m.t = I
    for j in range(round(d / 1.3)):
        dd = (d - 1.38) / round(d / 1.3)
        nx = round((w - 1.38) / 2.64) + j % 2
        ww = (w - 1.38) / nx
        for i in range(nx):
            m.block(
                ww * (i + 0.5 - nx / 2),
                9.495,
                (j + 0.5) * dd - (d - 1.38) / 2,
                ww - 0.017,
                0.083,
                dd - 0.013,
                rng.choice([4, 0, 1, 4, 0]),
                0.019,
            )
    if w > 18:
        # Shallow raised roof over the central aisle. Lit bevels, inset diamond vents.
        m.rect(
            0,
            9.559,
            0,
            7.71,
            14.1,
            [
                (0, 0),
                (0.17, 0.166),
                (0.26, 0.106),
                (0.38, 0.25),
                (0.92, 0.25),
                (1.02, -0.15),
                (1.128, -0.16),
                (1.235, -0.08),
                (1.48, 0.36),
                (1.588, 0.61),
            ],
            [0, 4, 2, 7, 0, 1, 4, 0, 1],
        )
        for j, a in enumerate(angles):
            m.t = yaw(a)
            reach, wide = (3.618, 13.09) if j % 2 else (6.81, 6.54)
            num = round(wide / 1.09)
            for i in range(num):
                x = wide * ((i + 0.5) / num - 0.5)
                m.panel(x, 9.963, reach, wide / num - 0.14, 0.486, 33)
                m.block(x + wide / num * 0.5, 9.916, reach, 0.121, 0.578, 0.225, 0)
                arches(m, tr(x, 10.662, reach + 0.363) @ pitch(-0.51), 0.389, 0, False)
        m.t = I
        for i in range(4):
            for j in range(8):
                m.block((i - 1.5) * 1.61, 11.131, (j - 3.5) * 1.609, 1.596, 0.096, 1.594, stone(), 0.022)
    m.emit(name + " • coffered roof", HALL, t)


def stairs(t, steps, w):
    m = Cut()
    rise = 2.52 / steps
    run = 0.354
    for i in range(steps):
        h = 2.52 - rise * i
        m.block(0, 0, (i + 0.5) * run, w, h - 0.054, run - 0.003, stone(), 0.012)
        m.block(0, h - 0.072, (i + 0.5) * run + 0.014, w + 0.02, 0.072, run + 0.055, 1, 0.016)
        for s in sides:
            m.block(s * (w * 0.5 + 0.255), 0, (i + 0.5) * run, 0.521, h + 0.385, run, 2)
    for s in sides:
        x = s * (w * 0.5 + 0.255)
        m.t = tr(x, 2.52 + 0.34, 0) @ pitch(atan(rise / run))
        m.block(0, 0, steps * hypot(rise, run) * 0.5, 0.633, 0.184, steps * hypot(rise, run), 4, 0.037)
        m.t = I
        for y, z in [(0, steps * run), (2.52, 0)]:
            m.rect(
                x,
                y,
                z,
                0.87,
                0.917,
                [(0, 0), (0.19, 0), (0.28, 0.12), (0.643, 0.12), (0.78, 0.04), (0.86, 0.09)],
                [0, 1, 2, 0, 4],
            )
            m.lathe(
                x, y + 0.843, z, [(0, 0.341), (0.15, 0.342), (0.298, 0.22), (0.39, 0.21), (0.483, 0)], 1, 10
            )
            m.panel(x, y + 0.281, z + 0.344, 0.493, 0.341, 18)
    m.emit("Steps • paired lotus newels", BAS, t)


def mandapa():
    plain, painted = column(), column(True)
    base("Great hall • raised floor", tr(z=21.7), 20.36, 17.439)
    base("South porch • raised floor", tr(z=33.397), 11.39, 5.95)
    xs = [-8.5, -5.22, -2.04, 2.04, 5.22, 8.5]
    zs = [-7.01, -4.38, -1.75, 1.75, 4.38, 7.01]
    for x in xs:
        for z in zs:
            place(painted if abs(x) < 3 else plain, tr(x, 2.52, 21.7 + z) @ yaw(-pi / 2 if x > 0 else pi / 2))
    cover(tr(z=21.7), 20.83, 17.87, xs, zs, "Great hall")
    for x in (-4.39, -1.64, 1.64, 4.39):
        for z in (31.48, 35.21):
            place(plain, tr(x, 2.52, z) @ scale(0.937, 0.88, 0.937))
    cover(tr(0, -0.646, 33.345), 11.8, 6.345, [-4.39, -1.64, 1.64, 4.39], [-1.865, 1.865], "South porch")
    stairs(tr(z=36.378), 14, 5.05)
    for s in sides:
        stairs(tr(s * 10.171, 0, 21.7) @ yaw(s * pi / 2), 14, 3.28)
    # Short side walls mark the threshold without blocking the central aisle.
    for s in sides:
        t = tr(s * 5.288, 2.52, 13.14)
        m = Cut()
        m.block(0, 0, 0, 5.41, 5.84, 0.706, 2, 0.067)
        for j in range(3):
            x = 1.705 * (j - 1)
            m.block(x, 0.483, 0.364, 1.646, 3.996, 0.202, 3, 0.043)
            m.panel(x, 0.739, 0.47, 1.473, 3.52, 34 if (s == 1) else 35)
            m.panel(x, 4.684, 0.386, 1.6, 0.317, 26)
        m.emit("Ochre threshold • dancers", HALL, t)
    # The narrow gap to the shrine is bridged by a lintel, clear of the door.
    m = Cut()
    m.block(0, 7.846, 12.45, 14.62, 0.813, 3.01, 0, 0.063)
    m.emit("Neck of the hall", HALL)


def bull():
    from nandi import sculpture

    sculpture(RITE)
    m = Cut()
    m.rect(
        0,
        0,
        0,
        3.24,
        4.96,
        [
            (0, 0.03),
            (0.13, 0),
            (0.213, 0.109),
            (0.27, 0.09),
            (0.337, 0.187),
            (0.611, 0.187),
            (0.666, 0.094),
            (0.76, 0.033),
            (0.818, 0.07),
            (0.891, 0.133),
        ],
        [2, 0, 1, 7, 2, 4, 1, 0, 4],
    )
    for j, a in enumerate(angles):
        m.t = yaw(a)
        strip(
            m,
            tr(0, 0.341, (2.48 if j % 2 == 0 else 1.62) - 0.181),
            2.896 if j % 2 == 0 else 4.58,
            0.264,
            3 if j % 2 == 0 else 5,
            28,
        )
    m.emit("Nandi • lotus plinth", RITE, tr(z=46))


def lamp():
    m = Cut()
    path = [
        (0, 0.331),
        (0.059, 0.376),
        (0.105, 0.345),
        (0.194, 0.23),
        (0.248, 0.237),
        (0.277, 0.181),
        (0.37, 0.126),
        (0.43, 0.173),
        (0.515, 0.106),
        (0.539, 0.066),
        (0.874, 0.068),
        (0.915, 0.11),
        (0.941, 0.135),
        (0.983, 0.093),
        (1.21, 0.066),
        (1.293, 0.169),
        (1.361, 0.293),
        (1.391, 0.387),
        (1.463, 0.42),
        (1.471, 0.34),
        (1.421, 0.26),
        (1.402, 0.115),
        (1.441, 0.071),
        (1.526, 0.07),
        (1.553, 0.12),
        (1.671, 0.099),
        (1.727, 0.043),
        (1.829, 0),
    ]
    m.lathe(0, 0, 0, path, 0, 16, smooth=True)
    for i in range(5):
        a = i * 2 * pi / 5
        m.ball(0.389 * sin(a), 1.436, 0.389 * cos(a), 0.068, 0.042, 0.072, 0)
    brass = m.mesh("Standing oil lamp", RITE, bronze)
    m = Cut()
    for i in range(5):
        a = i * 2 * pi / 5
        m.t = yaw(a)
        m.sweep(
            [(0, 1.461, 0.39), (0, 1.505, 0.397), (0.016, 1.538, 0.398), (0.033, 1.615, 0.402)],
            [0.011, 0.033, 0.026, 0],
            1,
            7,
            True,
        )
    fire = m.mesh("Five wicks", RITE, flame)
    for x, z, h, s in [
        (1.703, 12.94, 2.52, 1.12),
        (1.316, 28.694, 2.52, 0.89),
        (3.85, 37.21, 0, 1.73),
        (5.412, 44.04, 0, 2.62),
    ]:
        for sign in sides:
            t = tr(sign * x, h, z) @ scale(s)
            place(brass, t)
            place(fire, t)


def garlands():
    m = Cut()
    for i in range(27):
        u = 2 * i / 26 - 1
        y = 0.88 * (u * u - 1)
        m.ball(
            u * 1.5,
            y,
            0.02 * sin(8 * u),
            0.083,
            0.11,
            0.091,
            13 if i % 9 in [1, 2, 3, 4, 5] else 14 if i % 9 in [0, 6] else 15,
            6,
            3,
        )
        if i % 4 == 0:
            m.sweep(
                [(u * 1.5, y - 0.016, 0), (u * 1.5 + 0.058, y - 0.196, 0), (u * 1.5 + 0.106, y - 0.32, -0.03)],
                [0.027, 0.057, 0],
                17,
                5,
            )
    for s in sides:
        m.sweep([(1.5 * s, 0, 0), (1.49 * s, -0.936, 0), (1.472 * s, -1.12, 0.068)], [0.063, 0.065, 0.117], 13)
        m.ball(s * 1.478, -1.179, 0.066, 0.127, 0.116, 0.141, 16)
    flowers = m.mesh("Jasmine and marigold festoon", RITE)
    for z, y, xs in [
        (35.766, 7.257, [-4.39, -1.64, 1.64, 4.39]),
        (11.796, 7.028, [-1.42, 1.42]),
        (28.973, 7.914, [-8.5, -5.22, -2.04, 2.04, 5.22, 8.5]),
    ]:
        for x0, x1 in zip(xs, xs[1:]):
            place(
                flowers, tr((x0 + x1) * 0.5, y, z) @ scale((x1 - x0) / 3, 0.79 if abs(x0) < 3 else 0.615, 0.86)
            )
    # A little ritual in rice flour on the worn paving.
    m = Cut()
    for i in range(12):
        a = tau * i / 12
        for j in (0, 1):
            pts = []
            for p in range(17):
                u = tau * p / 16
                r = 0.526 + 0.442 * cos(u)
                b = a + 0.205 * sin(u) + 0.045 * j
                pts.append((r * sin(b), 0.005 + j * 0.003, r * cos(b)))
            m.sweep(pts, 0.01, 14, 4)
        m.ball(1.073 * sin(a), 0.006, 1.073 * cos(a), 0.029, 0.006, 0.029, 14, 6, 3)
    m.emit("Flour drawing • looped lotus", RITE, tr(0, 2.52, 25.24))
    m = Cut()
    for x, z in [
        (1.7, 12.95),
        (-1.7, 12.95),
        (1.32, 28.69),
        (-1.32, 28.69),
        (3.92, 35.26),
        (-3.99, 35.26),
        (0, 25.24),
    ]:
        for _ in range(31):
            a = rng.random() * tau
            r = rng.uniform(0.33, 1.26)
            k = rng.choice([13, 13, 14, 16, 16])
            m.t = tr(x + r * sin(a), 2.526, z + r * cos(a)) @ yaw(rng.random() * pi)
            m.ball(0, 0, 0, rng.uniform(0.015, 0.029), 0.011, rng.uniform(0.025, 0.062), k, 5, 3)
    m.emit("Fallen petals", RITE)
    m = Cut()
    for j in range(7):
        a = tau * j / 7
        x = 0.11 * sin(a)
        z = 0.11 * cos(a)
        m.t = tr(x, 0.049, z) @ yaw(a) @ pitch(-0.289)
        m.ball(0, 0, 0, 0.069, 0.036, 0.144, 16, 6, 4)
    m.t = I
    m.ball(0, 0.071, 0, 0.103, 0.076, 0.108, 13, 8, 5)
    flower = m.mesh("Fresh lotus", RITE)
    for s in sides:
        for j in range(7):
            place(flower, tr(s * 1.248, 0.89, 44.58 + j * 0.467) @ scale(0.821))
        for j in range(5):
            place(flower, tr(s * 1.468, 2.52, 14.02 + j * 0.436))
    place(flower, tr(0, 2.548, 25.24))


def game_export(path):
    import bmesh

    # Blender's tangent builder takes triangles and quads. Keep the master editable.
    for me in {ob.data for ob in assets}:
        bm = bmesh.new()
        bm.from_mesh(me)
        ngons = [f for f in bm.faces if len(f.verts) > 4]
        if ngons:
            bmesh.ops.triangulate(bm, faces=ngons)
        bm.to_mesh(me)
        bm.free()
        me.update()
    for ob in assets:
        ob.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(ROOT / path),
        use_selection=True,
        export_yup=True,
        export_animations=False,
        export_tangents=True,
        export_extras=False,
    )
    for ob in assets:
        ob.select_set(False)


from study import setup, render

tower()
sanctuary()
mandapa()
bull()
lamp()
garlands()
setup()
args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else ["save"]
if "save" in args:
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "Lotus Court.blend"), compress=True)
    game_export("temple.glb")
for key in args:
    if key not in ("save", "final"):
        render(key, 100 if "final" in args else 60, 36 if "final" in args else 7)
