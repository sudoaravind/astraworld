"""Draw original stone, carving and fresco tiles. Requires Pillow and numpy."""

from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
from math import pi, sin, cos
import numpy as np, random

root = Path(__file__).resolve().parent
rng = random.Random(41)
np.random.seed(42)
S = 384
atlas = Image.new("RGB", (S * 6, S * 6))
bump = Image.new("RGB", atlas.size)
palette = [
    "#b87e55",
    "#d39b64",
    "#9a5d43",
    "#7a4636",
    "#c28c68",
    "#ae6950",
    "#d4a67c",
    "#90513a",
    "#653225",
    "#153f43",
    "#442925",
    "#373639",
    "#df9a3e",
    "#ed6221",
    "#f6e4bb",
    "#bb2e19",
    "#c63751",
    "#557333",
    "#b87e55",
    "#a2674d",
    "#824730",
    "#904531",
    "#134c50",
    "#c68759",
    "#9b4029",
    "#b67a56",
    "#165556",
    "#6f382c",
    "#824936",
    "#a96241",
    "#b67b4e",
    "#d0905e",
    "#a46947",
    "#ad7857",
    "#632d21",
    "#c08c5e",
]
ink = "#421e20"
gold = "#f0bc5a"
buff = "#ffe4a1"
red = "#ba3922"
blue = "#155759"


def xy(x, y):
    return (round(S * (0.5 + 0.46 * x)), round(S * (0.5 - 0.46 * y)))


def ell(x, y, w, h, c, edge=None, t=0.016):
    d.ellipse([xy(x - w, y + h), xy(x + w, y - h)], c, edge, max(1, round(t * S * 0.46)))


def line(points, c, t=0.016):
    d.line([xy(*p) for p in points], c, max(1, round(t * S * 0.46)), joint="curve")


def poly(points, c, edge=None):
    d.polygon([xy(*p) for p in points], c)
    if edge:
        line(points + [points[0]], edge)


def arc(x, y, w, h, a, b, c, t):
    line([(x + w * cos(i), y + h * sin(i)) for i in np.linspace(a, b, 41)], c, t)


def flower(x, y, r, n, pet, st, fill, twist=0):
    ell(x, y, r, r, st)
    for i in range(n):
        a = 2 * pi * (i + 0.5) / n + twist

        def loc(u, v):
            return (x + r * (u * cos(a) - v * sin(a) / n), y + r * (u * sin(a) + v * cos(a) / n))

        poly(
            [
                loc(u, v)
                for u, v in [(0.12, 0), (0.53, 1.48), (0.73, 1.42), (0.95, 0), (0.76, -1.53), (0.5, -1.4)]
            ],
            pet,
        )
        line([loc(0.33, 0), loc(0.76, 0.1), loc(0.87, 0)], fill, 0.015 * r + 0.004)
        line([loc(0.47, -0.88), loc(0.66, -1.07), loc(0.9, 0)], fill, 0.014 * r + 0.004)
    ell(x, y, r * 0.27, r * 0.27, fill, st)
    ell(x, y, r * 0.13, r * 0.13, st)


def curling(x, y, s, a, c, t):
    line(
        [(x + s * (1 - u) * cos(a + u * 8), y + s * (1 - u) * sin(a + u * 8)) for u in np.linspace(0, 1, 64)],
        c,
        t,
    )


def frame(c, g):
    for k in (-1, 1):
        for r, w, col in [(0.98, 0.065, c), (0.92, 0.024, g), (0.85, 0.035, c)]:
            line([(-1, k * r), (1, k * r)], col, w)
        for j in range(20):
            ell(-0.95 + j * 0.1, k * 0.884, 0.02, 0.02, g)


def elephant(skin, rim, cut):
    for x, h in [(-0.41, -0.77), (-0.28, -0.7), (0.29, -0.78), (0.43, -0.69)]:
        poly([(x - 0.12, 0.1), (x + 0.11, 0.1), (x + 0.08, h + 0.07), (x + 0.16, h), (x - 0.12, h)], skin, cut)
        line([(x - 0.09, h + 0.1), (x + 0.085, h + 0.1)], rim, 0.04)
    line([(-0.52, 0.35), (-0.71, 0.12), (-0.75, -0.47), (-0.83, -0.55)], cut, 0.055)
    ell(-0.06, 0.079, 0.59, 0.44, skin, cut, 0.04)
    ell(0.43, 0.18, 0.284, 0.32, skin, cut, 0.03)
    p = [(0.59, 0.17), (0.69, -0.12), (0.68, -0.42), (0.76, -0.54), (0.9, -0.46), (0.91, -0.34)]
    line(p, cut, 0.158)
    line(p, skin, 0.112)
    poly([(0.54, -0.025), (0.85, -0.14), (0.58, -0.12)], rim, cut)
    ell(0.55, 0.21, 0.035, 0.035, cut)
    poly([(0.43, 0.37), (0.24, 0.388), (0.142, 0.23), (0.26, -0.09), (0.39, 0.01)], skin, cut)
    line([(0.24, 0.34), (0.215, 0.234), (0.28, 0.0)], rim, 0.026)
    poly([(-0.43, 0.42), (0.08, 0.5), (0.05, -0.2), (-0.39, -0.24)], cut, rim)
    flower(-0.16, 0.11, 0.20, 8, skin, cut, rim)
    arc(-0.17, 0.51, 0.31, 0.15, 0, pi, rim, 0.041)


def dancer(sign):
    # A hand-drawn dancer in profile, seen in the rust-red field of a pilaster.
    skin = "#ec9c50"
    silk = blue if sign > 0 else red

    def path(points, c, size):
        line(points, ink, size + 0.042)
        line(points, c, size)

    def limb(points):
        path(points, skin, 0.096)
        for x, y in points[1:]:
            ell(x, y, 0.062, 0.056, gold, ink, 0.012)

    ell(0.018, 0.485, 0.39, 0.39, "#913527", gold, 0.025)
    flower(0.018, 0.485, 0.364, 24, red, ink, gold)
    limb([(-0.1, 0.17), (-0.37, 0.12), (-0.65, 0.49), (-0.68, 0.61)])
    limb([(0.14, 0.17), (0.44, 0.26), (0.61, 0.12), (0.75, 0.19)])
    for j in range(4):
        path([(-0.68, 0.62), (-0.76 + 0.04 * j, 0.7 + 0.04 * sin(j))], skin, 0.026)
        path([(0.75, 0.19), (0.84 + 0.013 * j, 0.18 + 0.03 * j)], skin, 0.026)
    limb([(0.1, -0.26), (0.4, -0.47), (0.23, -0.79), (0.43, -0.82)])
    limb([(-0.08, -0.26), (-0.47, -0.47), (-0.69, -0.29), (-0.59, -0.25)])
    poly(
        [
            (-0.16, 0.24),
            (0.16, 0.24),
            (0.19, 0.06),
            (0.06, -0.088),
            (0.19, -0.27),
            (-0.19, -0.28),
            (-0.07, -0.04),
            (-0.19, 0.09),
        ],
        skin,
        ink,
    )
    for j in range(3):
        arc(0, 0.243, 0.143, 0.11 + j * 0.045, pi, 2 * pi, ink, 0.042)
        arc(0, 0.243, 0.143, 0.11 + j * 0.045, pi, 2 * pi, gold, 0.024)
    poly(
        [
            (-0.15, -0.13),
            (-0.52, -0.4),
            (-0.23, -0.55),
            (-0.26, -0.7),
            (0.06, -0.635),
            (0.42, -0.45),
            (0.11, -0.13),
        ],
        silk,
        ink,
    )
    for j in range(9):
        line([(0, -0.19), (-0.42 + j * 0.09, -0.464 - 0.15 * sin(j * 0.41))], gold, 0.018)
    line([(-0.17, -0.155), (0.16, -0.18)], gold, 0.061)
    ell(-0.08, 0.52, 0.192, 0.208, ink)
    ell(-0.19, 0.637, 0.096, 0.093, ink, gold)
    poly(
        [
            (-0.126, 0.531),
            (0.093, 0.59),
            (0.14, 0.454),
            (0.21, 0.402),
            (0.15, 0.39),
            (0.135, 0.304),
            (0.057, 0.286),
            (0.048, 0.188),
            (-0.085, 0.218),
        ],
        skin,
        ink,
    )
    line([(-0.009, 0.451), (0.053, 0.467), (0.108, 0.447), (0.045, 0.432), (-0.009, 0.451)], ink, 0.019)
    ell(0.059, 0.45, 0.019, 0.021, ink)
    arc(0.042, 0.45, 0.084, 0.058, 0.35, 2.9, ink, 0.013)
    line([(0.15, 0.36), (0.093, 0.352), (0.145, 0.34)], red, 0.019)
    poly(
        [
            (-0.213, 0.559),
            (-0.27, 0.722),
            (-0.14, 0.681),
            (-0.078, 0.858),
            (0, 0.703),
            (0.117, 0.732),
            (0.121, 0.575),
        ],
        gold,
        ink,
    )
    for j in range(5):
        ell(-0.18 + 0.066 * j, 0.621, 0.023, 0.025, red)
    flower(-0.128, 0.356, 0.093, 8, gold, ink, buff)
    for k in (-1, 1):
        curling(k * 0.687, -0.02, 0.174, pi * 0.5, gold, 0.023)
        for j in range(5):
            ell(k * 0.9, j * 0.373 - 0.723, 0.046, 0.145, gold, ink)
    frame(ink, gold)


for k, base in enumerate(palette):
    im = Image.new("RGB", (S, S), base)
    d = ImageDraw.Draw(im)
    cut, high, mid = "#6a382c", "#e4ac76", "#b6774e"
    if k in (18, 19, 20, 21, 22, 23, 30, 31):
        color = k in (21, 22, 23)
        a, b, c = (ink, gold, red if k != 22 else blue) if color else (cut, high, mid)
        for r, clr in [(1, a), (0.972, b), (0.934, a), (0.9, c)]:
            ell(0, 0, r, r, clr)
        flower(0, 0, 0.88, 20 if k % 2 else 16, c, a, b)
        flower(0, 0, 0.55, 8, blue if color else mid, a, b, 0.29)
        for i in range(32):
            ell(0.925 * cos(i * pi / 16), 0.925 * sin(i * pi / 16), 0.018, 0.018, b)
    if k in (24, 25, 26, 27, 28, 29):
        color = k in (24, 26, 27)
        a, b, c = (ink, gold, buff) if color else (cut, mid, high)
        frame(a, c)
        for i in range(4):
            x = -0.75 + i * 0.5
            if k in (24, 25):
                poly([(x - 0.251, 0), (x, 0.79), (x + 0.251, 0), (x, -0.79)], b, a)
                poly([(x - 0.155, 0), (x, 0.49), (x + 0.155, 0), (x, -0.49)], a, c)
                ell(x, 0, 0.068, 0.23, c)
            elif k in (26, 28):
                for s in (-1, 1):
                    poly(
                        [
                            (x - 0.228, 0),
                            (x - 0.18, s * 0.27),
                            (x, s * 0.74),
                            (x + 0.18, s * 0.27),
                            (x + 0.228, 0),
                        ],
                        b,
                        a,
                    )
                    line([(x, 0), (x, s * 0.56)], c, 0.036)
                ell(x, 0, 0.105, 0.19, a, c)
            else:
                arc(x, 0, 0.254, 0.58, 0, pi if i % 2 else -pi, a, 0.13)
                arc(x, 0, 0.254, 0.58, 0, pi if i % 2 else -pi, c, 0.056)
                ell(x, 0, 0.129, 0.28, b, a)
                ell(x, 0, 0.042, 0.116, c)
    if k in (32, 33):
        if k == 32:
            elephant(high, "#ffe1a2", cut)
        else:
            for h in (-1, 1):
                curling(0.5 * h, 0.2, 0.46, pi * 0.5, high, 0.075)
                line([(h * 0.84, -0.35), (h * 0.47, -0.6), (0, -0.24)], mid, 0.06)
            flower(0, -0.1, 0.36, 8, high, cut, mid)
        frame(cut, high)
    if k in (34, 35):
        dancer(1 if k == 34 else -1)
        if k == 35:
            im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    motif = np.array(im).astype(float)
    # Short dragged brush marks with split ends over larger hue changes.
    layer = Image.new("L", (S, S), 128)
    draw = ImageDraw.Draw(layer)
    for w, n, amp in [(76, 170, 21), (33, 490, 24), (14, 1430, 34), (7, 3500, 31)]:
        for _ in range(n):
            x, y = rng.uniform(-w, S + w), rng.uniform(-w, S + w)
            a = rng.choice([0.23, -0.55, 0.76, -0.17]) + rng.uniform(-0.14, 0.14)
            h = rng.uniform(0.1, 0.39) * w
            t = rng.uniform(0.64, 1.8) * w
            col = rng.randint(128 - amp, 128 + amp)
            pts = [
                (x + u * t * cos(a) - v * h * sin(a), y + u * t * sin(a) + v * h * cos(a))
                for u, v in [
                    (0, 0),
                    (0.12, 0.74),
                    (0.51, 0.91),
                    (1, 0.61),
                    (0.79, 0.43),
                    (1.12, 0.35),
                    (0.83, 0.21),
                    (1, 0),
                    (0.39, -0.1),
                ]
            ]
            draw.polygon(pts, col)
            if w > 15:
                draw.line(pts[1:4], col + 10)

    def noise(n):
        data = (np.random.random((n, n)) * 255).astype("uint8")
        return np.asarray(Image.fromarray(data).resize((S, S), Image.Resampling.BICUBIC), float) / 255 - 0.5

    marks = (np.array(layer, dtype=float) - 128) / 120
    wash = noise(5)
    grain = noise(S)
    h = motif.mean(axis=2) / 240
    x, y = np.meshgrid(np.linspace(-1, 1, S), np.linspace(-1, 1, S))
    e = np.maximum(np.abs(x), np.abs(y)) + noise(20) * 0.032
    power = 1 + marks * 0.55 + 0.21 * wash + 0.11 * noise(23) + 0.12 * grain
    if k < 12:
        power += 0.07 * np.exp(-(((e - 0.859) / 0.019) ** 2)) - 0.29 * np.clip((e - 0.875) * 22, 0, 1)
        h = h + 0.036 * np.clip((0.9 - e) * 28, 0, 1)
    if k >= 18 and k < 34:
        power += 0.19 * (h - 0.45)
    rgb = motif * power[:, :, None] + wash[:, :, None] * [18, -3, -30]
    if k == 11:
        flecks = noise(19) * 0.26 + noise(58) * 0.12 + grain * 0.2 + marks * 0.32
        mineral = (
            np.array([69, 63, 57]) * (1 + flecks[:, :, None]) + np.clip(grain - 0.443, 0, 1)[:, :, None] * 530
        )
        Image.fromarray(np.clip(mineral, 0, 255).astype("uint8")).save(root / "stone.jpg", quality=96)
    atlas.paste(Image.fromarray(np.clip(rgb, 0, 255).astype("uint8")), ((k % 6) * S, (k // 6) * S))
    h = h + marks * 0.012 + noise(35) * 0.023
    h = np.array(
        Image.fromarray(np.minimum(h * 240, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(1.5)), float
    )
    dy, dx = np.gradient(h)
    vec = np.dstack((-dx, dy, np.full_like(h, 24 if k < 34 else 90)))
    normal = (vec / np.linalg.norm(vec, axis=2, keepdims=True) + 1) * 127.5
    bump.paste(Image.fromarray(normal.astype("uint8")), ((k % 6) * S, (k // 6) * S))
atlas.save(root / "pigments.jpg", quality=94, subsampling=0)
bump.save(root / "chisel.png", optimize=True)
