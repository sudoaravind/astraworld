"""Brush library for Kadali. Draws new maps entirely from paths and pigment."""

import os
import sys

sys.path.append(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".work", "lib"))
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates

OUT = Path(__file__).resolve().parents[1] / "textures"
r = Random(3086)
u, pick = r.uniform, r.choice


def col(a, b=None, k=0):
    def unpack(c):
        if isinstance(c, str):
            return bytes.fromhex(c)
        return c

    a, b = unpack(a), unpack(b or a)
    return tuple(min(255, max(0, int(x * (1 - k) + y * k))) for x, y in zip(a, b))


def vec(a):
    return complex(cos(a), sin(a))


def xy(p):
    return (p.real, p.imag)


def poly(points, c):
    d.polygon([xy(x) for x in points], col(c))


def line(points, c, w):
    d.line([xy(x) for x in points], col(c), max(1, round(w)), joint="curve")


def oval(p, rad, c, stretch=1):
    d.ellipse((p.real - rad, p.imag - rad * stretch, p.real + rad, p.imag + rad * stretch), col(c))


def stroke(p, q, width, c, bend=0):
    along = q - p
    side = along * 1j / abs(along)
    poly(
        [
            p,
            p + 0.18 * along + side * width * 0.6,
            p + along * 0.65 + side * (width + bend),
            q - side * width * 0.12,
            p + along * 0.59 + side * (bend - width * 0.55),
            p + along * 0.15 - side * width * 0.54,
        ],
        c,
    )


def leaf(p, q, w, light):
    # A crooked, elliptical blade with one folded side and broken vein highlights.
    ax = q - p
    side = ax * 1j / abs(ax)
    bend = u(-0.49, 0.49) * w

    def at(t, f):
        return p + ax * t + side * (sin(pi * t) * bend + w * f)

    shape = [
        (0, 0),
        (0.13, 0.63),
        (0.28, 0.91),
        (0.48, 1),
        (0.61, 0.91),
        (0.81, 0.61),
        (0.94, 0.18),
        (1, 0),
    ]
    shade = col("103f42", "789240", light)
    lit = col("267055", "cede61", light)
    pale = col("549667", "fff097", light)
    poly([at(t, a) for t, a in shape] + [at(t, -a) for t, a in shape[::-1]], shade)
    sign = pick([1, -1])
    poly([at(t, a * sign) for t, a in shape] + [at(t, 0.02) for t in [0.78, 0.54, 0.28]], lit)
    for _ in range(5):
        f = u(-0.63, 0.63)
        t = u(0.09, 0.51)
        stroke(
            at(t, f * 0.6),
            at(t + u(0.24, 0.41), f),
            w * u(0.055, 0.22),
            col(lit if f * sign > 0 else shade, pick([pale, shade]), u(0.09, 0.48)),
            w * 0.04,
        )
    for j in range(1, 5):
        t = 0.12 * j
        for s in [-1, 1]:
            line(
                [at(t, 0), at(t + 0.07, s * 0.35), at(t + 0.21, s * (0.91 - 0.25 * t))],
                col(lit if sign == s else shade, pale, 0.22),
                w * 0.028,
            )
    stroke(at(0, 0), at(0.88, 0), w * 0.045, col(pale, "f8c85e", 0.28), bend * 0.88)
    stroke(at(0.25, 0.91 * sign), at(0.69, 0.83 * sign), w * 0.066, pale, bend * 0.1)


def stem(p, q, wide):
    line([p, q], "5d442d", wide)
    stroke(p + 1, q + 1, wide * 0.36, "a49545")


def leaves(i):
    a = complex(256, 501)
    b = complex(u(185, 325), u(110, 153))
    tilt = u(-46, 46)

    def at(t):
        return a + (b - a) * t + sin(pi * t) * tilt

    line([at(k / 12) for k in range(13)], "785039", 7)
    line([at(k / 12) + 1 for k in range(13)], "c39843", 2)
    light = u(0.09, 0.42)
    poses = []
    for j in range(5 if i % 2 else 4):
        t = 0.14 + j * (0.166 if i % 2 else 0.214)
        for sign in [-1, 1]:
            start = at(t + u(-0.022, 0.022))
            q = start + complex(sign * u(108, 224) * (1 - 0.41 * t), u(-75, 46) - t * 81)
            q = complex(min(481, max(31, q.real)), min(458, max(39, q.imag)))
            poses.append((start, q, u(22, 44), light + u(-0.22, 0.22) + 0.47 * t))
    if i in [0, 2, 3, 5]:
        for s in [-1, 1]:
            p = at(0.31)
            q = complex(256 + s * u(94, 157), u(145, 235))
            stem(p, q, 5)
            for j in range(4):
                z = p + (q - p) * (0.36 + 0.21 * j)
                tip = z + complex(s * u(50, 103) * (-1 if j % 2 else 1), u(-125, -63))
                poses.insert(0, (z, tip, u(23, 34), light + u(-0.12, 0.31)))
    for p, q, w, t in poses:
        stem(p, p + (q - p) * 0.15, 3)
        leaf(p + (q - p) * 0.08, q, w, t)
    leaf(b, complex(b.real + u(-58, 58), 16), u(24, 36), light + 0.46)


def flower(p, R, angle, tilt, light):
    # Six separate ruffled fans. Broken tips, peach edges and a wine-dark throat.
    def local(z):
        return p + (z.real + z.imag * tilt * 1j) * vec(angle)

    deep = col("762444", "c83969", light)
    mid = col("ba396d", "ff92a6", light)
    high = col("f56689", "ffddd0", light)
    for k in [3, 4, 2, 5, 1, 0]:
        a = k * tau / 6 + u(-0.12, 0.12)
        radius = R * u(0.86, 1.08)
        top = col(mid, high, u(0.14, 0.72))

        def at(t, w):
            return local(radius * vec(a) * complex(t, w))

        rim = [
            at(u(0.73, 0.88), -0.43),
            at(0.86, -0.39),
            at(0.92, -0.42),
            at(1, -0.23),
            at(0.94, -0.12),
            at(1.04, -0.03),
            at(1, 0.17),
            at(0.92, 0.22),
            at(0.98, 0.3),
            at(0.76, 0.43),
            at(0.64, 0.38),
        ]
        poly([p, at(0.36, -0.14), at(0.59, -0.46)] + rim + [at(0.54, 0.45), at(0.45, 0.21)], deep)
        poly([at(0.22, 0), at(0.64, -0.39)] + rim + [at(0.55, 0.31)], col(mid, deep, u(-0.13, 0.23)))
        poly([at(0.38, 0.02)] + rim[1:9] + [at(0.77, 0.12), at(0.62, 0.17)], top)
        for j in [1, 4, 7, 9]:
            stroke(
                at(u(0.23, 0.67), u(-0.08, 0.08)), rim[j], R * u(0.03, 0.079), pick([high, mid, deep, top])
            )
        line(rim[2:6], col(high, "fff1cb", 0.42), 0.042 * R)
    oval(p, 0.21 * R, "a83145", tilt)
    for j in range(13):
        e = local(vec(j * 2.4) * R * u(0.06, 0.28))
        line([p, e], "ef8f36", 0.022 * R)
        oval(e, R * u(0.027, 0.065), pick(["ffdc68", "fdb332", "fff29a", "ffc14a"]))


def bud(p, radius):
    oval(p, radius, "644737", 1.16)
    oval(p - 1j * radius * 0.14, radius * 0.94, "b54556")
    oval(p - radius * (0.17 + 0.36j), radius * 0.61, "f4868b")
    stroke(p - radius * 0.64, p - radius * 0.65j, radius * 0.13, "ffe8b6")


def panicle(i):
    bot = 256 + 503j
    top = complex(256 + u(-65, 65), 28)

    def stem_at(t):
        return bot + (top - bot) * t + sin(pi * t) * 23

    for j in range(10):
        stem(stem_at(j / 10), stem_at((j + 1) / 10), 8 - 5 * j / 10)
    flowers = []
    for j in range(5):
        t = 0.135 + j * 0.165
        for s in [-1, 1]:
            p = stem_at(t)
            q = p + complex(s * (1 - t * 0.72) * u(112, 172), -u(44, 105))
            stem(p, q, 5 - t * 3)
            if j < 2 and i % 3:
                leaf(p, p + complex(s * u(125, 185), u(-23, 35)), u(22, 36), u(0.05, 0.59))
            for l in range(pick([1, 2, 3])):
                b = p + (q - p) * (0.47 + 0.2 * l) + complex(s * u(4, 31), u(-48, 4))
                stem(p + (q - p) * 0.4, b, 3)
                bud(b, u(6, 13))
            if j == 4 or (i % 3 == 0 and j == 3 and s == 1):
                bud(q, u(9, 16))
            else:
                flowers.append((q, u(49, 81) * (1 - 0.29 * t), u(0.1, 0.84) + 0.21 * t))
        if j < 4:
            flowers.append((stem_at(t + 0.12) + u(-48, 48), u(49, 73), u(0.42, 1.02)))
    bud(top, 11)
    for p, R, t in flowers:
        flower(p, R, u(0, tau), u(0.54, 1), t)


def silk():
    # This tile covers one folded petal at a time. Lay down dragged paint in
    # the direction of the radiating veins, then scumble the outer lip.
    state = r.getstate()
    d.rectangle((0, 0, 511, 511), fill="#ffc6c5")
    for i in range(48):
        x = u(-50, 550)
        edge = complex(x, u(-110, 97))
        claw = complex(258 + (x - 258) * 0.32, u(398, 596))
        ink = pick(["f2afc6", "f5869e", "f991a1", "ffecdb", "f75581", "ffdddb", "ffbeaa"])
        stroke(claw, edge, u(8, 53), ink, u(-25, 24))
        p = edge + (claw - edge) * u(0.27, 0.84)
        line([p, (p + edge) / 2 + u(-18, 11), edge], col(ink, "fff4cd", u(0.18, 0.68)), u(2, 7))
    for i in range(120):
        p = complex(u(0, 512), u(-30, 182))
        q = p + complex(u(14, 67), u(-34, 38))
        stroke(p, q, u(2, 28), pick(["ffbba6", "ffdbc6", "fff6dd", "ffddcf", "fff3e3", "f79b9d"]))
    for i in range(220):
        p = complex(u(46, 469), u(336, 494))
        stroke(
            p, p + complex(u(-6, 5), u(-64, -12)), u(2, 7), pick(["b94472", "ffe38c", "ee6370", "ffb288"])
        )
    r.setstate(state)


def atlas():
    global d
    sheet = Image.new("RGBA", (2048, 2048))
    for i in range(16):
        tile = Image.new("RGBA", (512, 512))
        d = ImageDraw.Draw(tile)
        if i < 6:
            leaves(i)
        elif i < 12:
            panicle(i)
        elif i < 14:
            flower(256 + 256j, 217, i * 1.84, 1, 0.87 if i == 12 else 0.61)
        elif i == 14:
            leaf(255 + 504j, 246 + 9j, 134, 0.69)
        else:
            silk()
        tile = tile.crop((5, 5, 507, 507))
        sheet.paste(tile, (512 * (i % 4) + 5, 512 * (i // 4) + 5))
    a = np.array(sheet)
    noise = np.random.default_rng(125).normal(0, 1, (2048, 2048))
    tooth = gaussian_filter(noise, (0.74, 2.2)) * 15 + noise * 2.6
    a[:, :, :3] = np.clip(a[:, :, :3] + tooth[:, :, None], 0, 255)
    mask = a[:, :, 3] == 0
    iy, ix = distance_transform_edt(mask, return_distances=False, return_indices=True)
    a[mask, :3] = a[iy[mask], ix[mask], :3]
    Image.fromarray(a).save(OUT / "Sprays.png")


def bark():
    global d
    n = 1024
    image = Image.new("RGB", (n, n), "#a27864")
    d = ImageDraw.Draw(image)
    for count, low, high, palette in [
        (520, 21, 94, "70505a 795956 94644f b48866 c69975 976151 b27e61 9a776e 79605b"),
        (1370, 4, 34, "bc916e 936752 b3806b 66485a c9a886 7c625c 8e5a4d 563b43 9d7462 d3aa82"),
        (3400, 1, 6, "755551 503745 9f6451 926d5e aa7d65 b68a75 d3ad80 d7ae82"),
    ]:
        for _ in range(count):
            x, y = u(0, n), u(0, n)
            w = u(low, high)
            h = w * u(1.1, 5.4) + u(10, 54)
            c = pick(palette.split())
            shape = [
                complex(x + dx * w + u(-0.1, 0.1) * w, y + t * h)
                for dx, t in [
                    (0, 0),
                    (0.37, 0.08),
                    (0.25, 0.13),
                    (0.64, 0.22),
                    (0.55, 0.49),
                    (0.81, 0.57),
                    (0.69, 0.74),
                    (0.83, 0.86),
                    (0.27, 1),
                    (0.17, 0.79),
                    (-0.14, 0.69),
                    (-0.05, 0.58),
                    (-0.28, 0.54),
                    (-0.18, 0.33),
                    (-0.39, 0.26),
                ]
            ]
            for shift in [0, -n * 1j, n, -n, n - n * 1j, -n - n * 1j]:
                if x + shift.real + w < 0 or x + shift.real - w > n or y + shift.imag + h < 0:
                    continue
                poly([p + shift for p in shape], c)
                if w > 12:
                    line([p + shift for p in shape[3:7]], col(c, "ffdfae", 0.27), w * 0.066)
                    stroke(shape[0] + shift, shape[10] + shift, w * 0.07, col(c, "371d39", 0.49))
    grid = np.mgrid[:n, :n].astype(float)
    rng = np.random.default_rng(86)
    for scx, scy, a in [(41, 90, 26), (10, 39, 8), (2, 6, 1.9)]:
        for axis in range(2):
            arr = gaussian_filter(rng.normal(size=(n, n)), (scy, scx), mode="wrap")
            grid[axis] += arr / arr.std() * a
    tooth = rng.normal(0, 3, (n, n))
    base = np.array(image).astype(float)
    b = np.stack(
        [map_coordinates(m, grid, order=1, mode="grid-wrap") + tooth for m in base.transpose(2, 0, 1)],
        axis=2,
    )
    Image.fromarray(np.uint8(b.clip(0, 255))).save(OUT / "Cambium.png")


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    atlas()
    bark()
