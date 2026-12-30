"""Paint original perspective flats for the studio. No image inputs or external assets."""

from PIL import Image, ImageDraw
import numpy as np, random, math, os
from math import *
from functools import lru_cache
from pathlib import Path

R = random.Random(1953)
u = R.uniform
pick = R.choice
W, H = 4224, 2304


@lru_cache(None)
def rgb(a):
    return tuple(bytes.fromhex(a)) if type(a) == str else a


def mix(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(rgb(a), rgb(b)))


def val(a, s):
    return tuple(min(255, max(0, round(i * s))) for i in rgb(a))


def p(x, z):
    return (round(W * 0.5 + x * 1800), round(H - 360 - z * 1800))


def poly(pts, col, alpha=255):
    ink.polygon([p(*a) for a in pts], fill=(*rgb(col), alpha))


def dab(x, z, dx, dz, w, col, alpha=255, split=False):
    # A loaded flat brush with a broken heel, then the streak of the corner.
    l = hypot(dx, dz)
    wx, wz = -dz * w / l, dx * w / l

    def at(a, b):
        return (x + dx * a + wx * b, z + dz * a + wz * b)

    poly(
        [
            at(-0.57, -0.16),
            at(-0.37, 0.39),
            at(0.12, 0.52),
            at(0.46, 0.31),
            at(0.62, -0.19),
            at(0.22, -0.43),
            at(0.086, -0.29),
            at(-0.278, -0.478),
        ],
        col,
        alpha,
    )
    if split:
        for k in range(3):
            t = u(-0.56, 0.55)
            a = u(-0.73, 0.35)
            b = u(0.12, 0.59) + a
            poly(
                [
                    at(a, t),
                    at(b, t + 0.053),
                    at(b + u(0.04, 0.19), t - 0.005),
                    at(a + 0.08, t - 0.07),
                ],
                val(col, u(0.84, 1.13)),
                alpha,
            )


def stroke(points, w, c, alpha=255):
    ink.line(
        [p(*a) for a in points],
        fill=(*rgb(c), alpha),
        width=max(1, int(w * 1800)),
        joint="curve",
    )


def sky():
    global img, ink
    zz = np.arange(H, dtype="f")
    z = (H - 360 - zz[:, None]) / 1800
    x = (np.arange(W, dtype="f")[None, :] - W / 2) / 1800
    field = (x + 0.56) ** 2 + (z - 0.35) ** 2
    a = np.zeros((H, W, 3), np.uint8)
    fade = np.clip(1.16 * z + 0.06 * x, 0, 1)
    for i, (low, high, sun) in enumerate(
        zip(rgb("a6ded6"), rgb("205477"), (145, 65, 9))
    ):
        a[:, :, i] = np.clip(
            low
            + (high - low) * fade
            + sun
            * (
                np.exp(-field * 2.14) * 0.35
                + np.exp(-field * 10) * 0.69
                + np.exp(-field * 43) * 0.57
            ),
            0,
            255,
        )
    img = Image.fromarray(a)
    ink = ImageDraw.Draw(img, "RGBA")
    for i in range(780):
        x = u(-1.4, 1.4)
        z = u(0.11, 1.159)
        l = u(0.074, 0.61)
        a = 0.14 + 0.28 * x + 0.035 * sin(z * 9)
        dab(
            x,
            z,
            l,
            l * a,
            u(0.002, 0.034),
            pick(["aee6e0", "fef8d1", "2a7380", "258da8"]),
            R.randint(3, 14),
            True,
        )
    for x, z, f in [
        (-0.85, 0.72, 0.21),
        (-0.376, 0.673, 0.16),
        (-0.161, 0.724, 0.046),
        (0.671, 0.55, 0.21),
        (0.434, 0.38, 0.064),
        (0.832, 0.746, 0.368),
        (0.11, 0.251, 0.151),
        (-0.64, 0.29, 0.17),
    ]:
        a = 0.17 + 0.319 * x
        for i in range(18):
            dx = u(-f, f) * 1.3
            h = u(0.038, 0.514) * f
            for j in range(22):
                b = u(-0.64, 0.65)
                l = u(0.04, 0.73) * f
                y = z + (dx + b * h) * a + h * (1 - b * b) * u(0.35, 1.1)
                dab(
                    x + dx + b * h,
                    y,
                    l,
                    l * (a + u(-0.18, 0.14)),
                    l * u(0.04, 0.292),
                    pick(["fff4dc", "fcffed", "ffe6bd"]),
                    R.randint(14, 55),
                    True,
                )
        for i in range(56):
            t = u(-2, 2)
            l = f * u(0.3, 1.7)
            dab(
                x + t * f,
                z + f * t * a - u(0.032, 0.11) * f,
                l,
                l * a,
                l * u(0.009, 0.045),
                "fffbd4",
                R.randint(26, 63),
                True,
            )
    # Atmospheric ridge planes and the warm notch in the west.
    for j, c in enumerate(["84b7b9", "649fa2", "488588"]):
        pts = []
        for i in range(721):
            a = i / 300 - 1.2
            h = (
                0.22
                - 0.053 * j
                + 0.058 * sin(5.4 * a - 1.29 * j)
                + 0.036 * sin(15 * a + 11 * j)
                + 0.019 * sin(36 * a + 7 * j)
                + 0.007 * sin(87 * a)
                + u(-0.004, 0.004)
            )
            pts.append((a, h))
        poly([(-1.2, -0.3)] + pts + [(1.2, -0.3)], c, 218)
        for x, z in pts:
            f = exp(-(((x + 0.47) / 0.49) ** 2))
            dab(x, z - 0.03, -0.034, -0.065, 0.03, mix(c, "fce4a3", f * 0.41), 75)
    for x in range(290):
        xx = u(-1.2, 1.2)
        h = u(0.02, 0.19) + 0.047 * sin(9 * xx)
        mass(xx, h, u(0.054, 0.218), 2)


def mass(x, z, r, tone, flower=False):
    sets = [
        ("071e25", "0e3333", "1a4840", "496840", "8c9d39", "d4c54d"),
        ("103339", "16473d", "265a40", "4b7937", "719632", "c7ce4f"),
        ("326765", "3d7267", "548466", "719856", "91ab53", "d8d267"),
    ]
    deep, low, mid, lit, honey, tip = sets[tone]
    if flower:
        mid, lit, honey, tip = "8a3745", "db5450", "fa8580", "ffb389"
    for i in range(9):
        s = u(0.196, 0.761) * r
        a = u(-0.61, 0.64) * r
        b = u(-0.42, 0.42) * r - 0.51 * abs(a)
        key = (b + 0.5 * a) / r + 0.47 + u(-0.18, 0.18)
        base = deep if key < 0.369 else low
        if tone == 2:
            base = mix(base, "7ba493", 0.287)
        dab(
            x + a,
            z + b,
            s * 1.6,
            s * u(-0.41, 0.32),
            s * 1.31,
            val(base, u(0.86, 1.05)),
            255,
            True,
        )
        for k in range(51 if tone < 2 else 13):
            t = u(-0.88, 0.88)
            h = u(-0.55, 0.726) - 0.32 * t * t - 0.13 * t
            q = key + h + u(-0.32, 0.16)
            dx, dy = a + s * t, b + s * h
            c = (
                deep
                if q < 0.19
                else low
                if q < 0.65
                else mid
                if q < 0.908
                else lit
                if q < 1.17
                else honey
                if q < 1.42
                else tip
            )
            if tone == 2:
                c = mix(c, "a3c5ac", 0.217)
            c = val(c, u(0.87, 1.09))
            l = u(0.037, 0.43) * s
            a0 = u(-1.06, 0.69) + 0.32 * t
            dab(x + dx, z + dy, l, l * a0, l * u(0.236, 0.686), c, 246, k % 3 == 0)
            if tone != 2 and k % 3 == 0:
                for i in range(5):
                    m = l * u(0.08, 0.31)
                    dab(
                        x + dx + u(-0.49, 0.51) * l,
                        z + dy + u(-0.28, 0.362) * l,
                        m,
                        m * (a0 + u(-0.5, 0.61)),
                        m * 0.41,
                        val(c, u(0.73, 1.24)),
                        243,
                    )


def palm(x, z, h, lean, tone=0, light=False):
    dark, leaf, glint = [
        ("08212a", "13443a", "648336"),
        ("1c4544", "355b41", "a7a949"),
        ("37716e", "648867", "b5b75b"),
    ][tone]

    def at(t):
        return x + lean * (0.22 * t + 0.78 * t * t) + h * 0.018 * sin(t * pi), z + h * t

    for i in range(43):
        t = i / 43
        a, b = at(t)
        c, d = at(t + 0.024)
        w = h * (0.016 - 0.006 * t) * (1 + 0.15 * sin(11 * t))
        poly([(a - w, b), (c - w, d), (c + w, d), (a + w, b)], val(dark, u(0.94, 1.12)))
        poly(
            [(a - w, b), (c - w, d), (c - w * 0.68, d), (a - w * 0.47, b)],
            mix(dark, "ffbf6c", u(0.15, 0.46)),
        )
        stroke([(a - w, b), (a + w, b - 0.003 * h)], 0.0011, val(dark, 1.48))
    x, z = at(1)
    for j in range(18):
        t = j / 18
        a = 2.4 * j
        L = h * u(0.36, 0.575)
        dx = sin(a) * L
        rise = u(0.15, 1.09) * (0.92 if j < 14 else 0.49)
        hang = u(0.84, 1.28)

        def tip(t):
            return x + t * dx, z + L * (rise * 1.64 * t - 1.363 * hang * t * t)

        sun = max(0, -sin(a) * 0.6 + 0.25 * cos(a) + rise * 0.283) * (
            0.91 if light else 0.33
        )
        if j >= 14:
            sun = 0
        c = val(mix(leaf, glint, sun), u(0.68, 1.12))
        stroke([tip(i / 21) for i in range(22)], h * 0.006, c)
        for k in range(37):
            f = (k + 0.04) / 37
            b, e = tip(f)
            size = L * u(0.138, 0.29) * (0.41 + 0.64 * sin(pi * f**0.81))
            for direction in [1, -1]:
                length = size * (0.93 if direction == 1 else 0.61) * u(0.72, 1.07)
                m = (
                    cos(a) * direction * length * 0.655
                    + sin(a) * 0.309 * length
                    + dx * 0.065
                )
                n = -length * (0.93 - 0.217 * direction)
                q = val(c, u(0.73, 1.28))
                if (direction == 1) and k % 6 == 0:
                    q = mix(q, glint, sun * 0.62)
                poly(
                    [
                        (b, e),
                        (b + m * 0.49 - L * 0.022, e + n * 0.397),
                        (b + m, e + n),
                        (b + m * 0.62 + L * 0.021, e + n * 0.382),
                    ],
                    q,
                )
                if k % 3 == 2:
                    stroke(
                        [
                            (b, e),
                            (b + m * 0.512, e + n * 0.36),
                            (b + m * 1.07, e + n * 1.13),
                        ],
                        0.00069,
                        val(q, 1.13),
                    )
        stroke([tip(i / 12) for i in range(12)], h * 0.0026, mix(c, glint, sun))


def forest():
    for i in range(33):
        x = u(-1.17, 1.17)
        palm(x, 0, u(0.06, 0.28), u(-0.07, 0.04), 2)
    for x in range(53):
        b = u(-1.16, 1.16)
        mass(b, u(0.003, 0.17) + 0.027 * sin(b * 9), u(0.042, 0.155), 1)
    for x, z, h, t in [
        (-0.824, 0, 0.633, 0.078),
        (-0.832, 0, 0.476, 0.025),
        (-0.619, 0, 0.362, 0.084),
        (0.659, 0, 0.414, -0.109),
        (0.81, 0, 0.565, -0.094),
        (0.854, 0, 0.458, 0.097),
    ]:
        palm(x, z, h, t, 1, True)
    for i in range(78):
        x = u(-1.2, 1.2)
        mass(x, u(-0.019, 0.134) + 0.056 * sin(x * 13), u(0.07, 0.154), 1)
    veil = np.array(img)
    depth = np.arange(H, dtype="f")[:, None] / H
    for i, a in enumerate((151, 217, 211)):
        veil[:, :, i] = np.clip(
            veil[:, :, i]
            + (a - veil[:, :, i].astype("f")) * (np.maximum(0, depth - 0.08) * 0.57),
            0,
            255,
        )
    x = (np.arange(W, dtype="f")[None, :] / W - 0.5) * 2.3467
    f = np.exp(-3.4 * (x + 0.56) ** 2 - 6 * (depth - 0.588) ** 2)
    for i, light in enumerate([255, 224, 153]):
        v = veil[:, :, i].astype("f")
        veil[:, :, i] = np.clip(
            v + (0.14 + 0.25 * depth) * (v * 0.11 + light - v) * f, 0, 255
        )
    img.paste(Image.fromarray(veil))
    for side in (-1, 1):
        for j in range(36):
            f = u(0.4, 1.17)
            mass(
                f * side,
                u(-0.08, 0.276) * (f + 0.067),
                u(0.096, 0.291),
                0 if j > 26 else 1,
                flower=False,
            )
    for j in range(7):
        mass(u(0.558, 0.807), u(0.097, 0.22), u(0.022, 0.057), 0, flower=True)
    for j in range(2):
        for i in range(360):
            x = u(-1.2, 1.2)
            s = u(0.01, 0.149)
            z = u(-0.15, 0.043)
            dab(
                x,
                z,
                s,
                0.012,
                s * 0.43,
                pick(["102c2e", "0f3331", "133935", "20453c"]),
                227,
                True,
            )


def polish(filename, seed):
    # Break up flat spans with the dragged edge of a loaded brush.
    art = np.array(img)
    r = np.random.default_rng(seed)
    for n, k, w in [(8, 20, 0.061), (2, 12, 0.039), (1, 2, 0.014)]:
        blocks = r.normal(127, 37, size=(H // n, W // k)).clip(0, 255).astype("uint8")
        v = np.array(
            Image.fromarray(blocks).resize(img.size, Image.Resampling.BICUBIC)
        ).astype("f")
        for i in range(3):
            a = art[:, :, i] * ((v - 127) * w / 110 + 1)
            art[:, :, i] = np.clip(a, 0, 255)
    Image.fromarray(art).save(".work/" + filename + ".png", compress_level=3)


sky()
forest()
polish("delta", 123)


def vine(x, z, L):
    P = [
        (x + 0.009 * sin(5 * i / 72) + 0.002 * sin(21 * i / 72), z - L * i / 72)
        for i in range(73)
    ]
    stroke(P, 0.0021, "0a2225")
    for j in range(1, 71, 3):
        a, b = P[j]
        s = pick([-1, 1])
        d = u(0.003, 0.023)
        c = pick(["164133", "0d2b2b", "082126", "112e29"])
        dab(a + s * d * 0.42, b - d * 0.48, s * d, -d * u(0.58, 1.69), d * 0.61, c)
        if j < 52:
            dab(
                a + s * d * 0.36,
                b - d * 0.26,
                s * d * 0.72,
                -d * 0.62,
                d * 0.152,
                val(c, 1.6),
            )


def canopy():
    global img, ink
    img = Image.new("RGBA", (W, H))
    ink = ImageDraw.Draw(img, "RGBA")
    for x, z, l in [
        (-0.81, 0.843, 0.39),
        (-0.747, 0.892, 0.341),
        (0.892, 0.982, 0.59),
        (0.607, 0.958, 0.267),
        (0.722, 0.865, 0.204),
        (-0.703, 0.853, 0.195),
    ]:
        vine(x, z, l)
    for sign in [-1, 1]:
        for j in range(85):
            f = u(0.208, 1.43)
            h = u(0.935, 1.331) - 0.29 * f * f
            mass(f * sign, h, u(0.099, 0.284), 0)
        for j in range(25):
            f = u(0.84, 1.34)
            mass(f * sign, u(-0.16, 0.76), u(0.079, 0.251), 0)
    for x, z, L in [
        (-0.619, 1.01, 0.597),
        (-0.563, 1.02, 0.52),
        (-0.514, 1.039, 0.311),
        (0.74, 1.035, 0.493),
        (0.704, 0.961, 0.506),
        (0.746, 1.03, 0.67),
    ]:
        vine(x, z, L)
    # Keep foreground marks joined to solid masses.
    import collections

    a = np.array(img)
    t = np.array(img.getchannel("A").resize((528, 288), Image.Resampling.BOX)) > 20
    done = np.zeros_like(t)
    todo = collections.deque([(2, 1), (522, 2), (1, 149), (521, 194)])
    while todo:
        x, y = todo.pop()
        if (
            x < 0
            or y < 0
            or y >= len(t)
            or x >= t.shape[1]
            or done[y, x]
            or not t[y, x]
        ):
            continue
        done[y, x] = True
        todo.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    from PIL import ImageFilter

    m = (
        Image.fromarray(np.uint8(done) * 255)
        .filter(ImageFilter.MaxFilter(5))
        .resize((W, H), Image.Resampling.NEAREST)
    )
    a[np.array(m) == 0] = 0
    a[:, :, :3] = (a[:, :, :3] * np.array([0.30, 0.46, 0.55], dtype="f")).astype(
        "uint8"
    )
    Image.fromarray(a).save(".work/fringe.png", compress_level=2)


canopy()
