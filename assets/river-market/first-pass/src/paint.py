"""Pigment plates. Drawings, interlace, scumbled marks and dry brush in local surface axes."""

from PIL import Image, ImageDraw, ImageColor
from math import *
from random import Random
import numpy as np, json

rng = Random(4491)
r = rng.uniform
pick = rng.choice
atlas = Image.new("RGB", (4096, 2048))
uv = {}


def start(w, h, c):
    global img, d, W, H
    W, H = w, h
    img = Image.new("RGB", (w, h), c)
    d = ImageDraw.Draw(img, "RGBA")


def save(key, x, y):
    atlas.paste(img, (x, y))
    uv[key] = [x + 3, y + 3, W - 6, H - 6]


def rgb(c):
    return ImageColor.getrgb(c) if isinstance(c, str) else tuple(c)


def tint(c, f):
    return tuple(min(255, max(0, round(a * f))) for a in rgb(c))


def stroke(x, y, l, h, col, tilt=0, k=0, a=255):
    # A chisel turn, two narrow drag lines and a broken heel.
    def point(u, v):
        return (x + u * l, y + u * tilt + v * h + k * 4 * u * (1 - u))

    poly = [
        (-0.03, -0.38),
        (0.19, -0.51),
        (0.43, -0.56),
        (0.78, -0.38),
        (1.05, -0.31),
        (0.83, -0.21),
        (1, -0.11),
        (0.92, 0.09),
        (0.97, 0.12),
        (0.76, 0.33),
        (0.41, 0.45),
        (0.14, 0.43),
        (0.02, 0.59),
        (0.08, 0.28),
        (-0.06, 0.17),
    ]
    d.polygon([point(*q) for q in poly], (*rgb(col), int(a)))
    if h > 2:
        d.line(
            [point(0.09, -0.59), point(0.31, -0.64), point(0.65, -0.53)],
            (*tint(col, 1.15), int(a * 0.74)),
            max(1, int(h * 0.08)),
        )
        d.line(
            [point(0.52, 0.46), point(0.84, 0.3), point(1.13, 0.19)],
            (*rgb(col), int(a * 0.6)),
            max(1, int(h * 0.06)),
        )


def pull(n, length, aspect, palette, angle=0.22, alpha=90):
    for _ in range(n):
        x, y = r(-0.25 * length, W), r(0, H)
        l = length * r(0.37, 1.57)
        h = l * aspect * r(0.55, 1.45)
        v = r(-angle, angle) * l
        c = pick(palette)
        stroke(x, y, l, h, c, v, r(-0.43, 0.45) * h, r(0.31, 1) * alpha)
        if rng.random() < 0.42:
            stroke(x + l * 0.28, y + h * 0.7 + v * 0.25, l * 0.61, h * 0.17, c, v * 0.62, 0, alpha)


def aging(s=0.8):
    global img, d
    prev = img
    start(W, H, (128, 128, 128))
    pull(460, 130, 0.19, ["#26283a", "#fff7c5", "#8c291a", "#e9ac96"], 0.38, 76 * s)
    pull(1330, 43, 0.155, ["#201734", "#fff4cc", "#27424b", "#fee5b7"], 0.36, 92 * s)
    pull(930, 21, 0.12, ["#111228", "#ffffda", "#f0d0b2"], 0.27, 98 * s)
    img = Image.fromarray(
        np.uint8(
            np.clip(np.asarray(prev, dtype="f") * (np.asarray(img, dtype="f") / 128) ** 0.68, 0, 255)
        )
    )
    d = ImageDraw.Draw(img, "RGBA")


def line(p, col, w):
    d.line(p, fill=col, width=w, joint="curve")


def oval(x, y, rx, ry, c):
    d.ellipse((x - rx, y - ry, x + rx, y + ry), c)


def curve(p):
    out = [p[0]]
    for a, b, c in zip(p[1::3], p[2::3], p[3::3]):
        e = out[-1]
        for i in range(1, 24):
            t = i / 23
            u = 1 - t
            out.append(
                tuple(
                    u**3 * e[k] + 3 * t * u * u * a[k] + 3 * t * t * u * b[k] + t**3 * c[k]
                    for k in (0, 1)
                )
            )
    return out


def quill(p, c, w=0, edge=None):
    q = curve(p)
    d.polygon(q, c)
    if w:
        line(q + [q[0]], edge, w)


def rosette(x, y, t, c, bg, n=8):
    for i in range(n):
        a = i * tau / n
        d.polygon(
            [
                (x + t * f * cos(a + v), y + t * f * sin(a + v))
                for f, v in [(0.22, 0), (0.67, -0.28), (1, 0), (0.67, 0.28)]
            ],
            c,
        )
    oval(x, y, t * 0.33, t * 0.33, bg)
    oval(x, y, t * 0.21, t * 0.21, c)


def border(top, bh, count, c, ink, bg):
    end = top + bh
    Y = top + bh / 2
    pitch = W / count
    d.rectangle((0, top, W, end), bg)
    for a in (top + 2, end - 2):
        line([(0, a), (W, a)], c, 3)
    for i in range(count):
        x = i * pitch
        line(
            [(x, Y), (x + pitch / 2, top + 6), (x + pitch, Y), (x + pitch / 2, end - 6), (x, Y)],
            c,
            max(2, int(bh / 18)),
        )
        rosette(x + pitch / 2, Y, bh * 0.31, c, ink)
        for j in (-1, 1):
            oval(x, Y + j * bh * 0.25, bh * 0.08, bh * 0.08, ink)


# Flat overlapping fired tiles. Crowns are caught on one side only.
start(1024, 1024, "#69303a")
for j in range(10, -1, -1):
    for i in range(-1, 13):
        x = (i + 0.5 * (j % 2)) * 1024 / 12
        y = j * 102.4
        h = 102.4
        w = 1024 / 12
        c = tint(pick(["#dc693f", "#eb8147", "#df7241", "#bc4f30", "#dc6735", "#ea8952"]), r(0.85, 1.12))
        d.rectangle([x, y - 6, x + w, y + h], "#7b352e")
        b = y + h - r(3, 11)
        d.polygon([(x + 4, y - 4), (x + w - 1, y - 4), (x + w - 3, b - 2), (x + 8, b + 2)], c)
        for _ in range(17):
            a = r(5, 70)
            k = r(4, 78)
            stroke(
                x + a, y + k, min(77 - a, r(8, 40)), r(4, 17), tint(c, r(0.69, 1.27)), r(-12, 4), 0, 145
            )
        stroke(x + 4, b - 2, r(46, 76), 6, "#ffb964", -2, 0, 197)
        line([(x + 6, b - 9), (x + 7, y + 21), (x + 12, y + 6)], tint(c, 1.28), 3)
        line([(x + w - 9, b - 5), (x + w - 8, y + 14)], tint(c, 0.73), 5)
aging(0.61)
save("tiles", 0, 0)
# Grain with tapered knots and warm grazes follows the beam.
start(1024, 1024, "#bc7652")
woods = ["#422239", "#5b3535", "#e4a357", "#f8bc78", "#823735", "#f49d56", "#543033", "#f5ad80"]
for i in range(4):
    pull(
        [130, 310, 800, 1800][i],
        [607, 268, 137, 69][i],
        [0.11, 0.067, 0.053, 0.036][i],
        woods,
        0.037,
        [142, 158, 123, 111][i],
    )
for _ in range(24):
    x, y = r(0, W), r(0, H)
    l = r(30, 100)
    s = r(6, 13)
    for j in range(5):
        a = s * (1 + j * 0.46)
        line(
            curve(
                [
                    (x - l * 1.6, y - j),
                    (x - l * 0.38, y - j),
                    (x - l * 0.5, y - a),
                    (x, y - a),
                    (x + l * 0.33, y - a),
                    (x + l * 0.28, y),
                    (x + l * 1.6, y + j * 2),
                ]
            ),
            (*rgb(pick(woods)), 148),
            rng.randint(1, 5),
        )
    stroke(x - l * 0.28, y, l * 0.55, s, "#4e2831", 0, -1, 190)
save("teak", 1024, 0)
start(1024, 1024, "#ffdfa9")
for n, l in [(150, 250), (610, 98), (900, 44), (1100, 26)]:
    pull(
        n,
        l,
        0.27,
        ["#d57e49", "#9e5743", "#b4ada0", "#fffedc", "#fffff4", "#ffdf99", "#ffffe4"],
        0.52,
        95,
    )
save("lime", 2048, 0)
# Egret bending after a fish, with lotus, aureole and a stroke of indigo water.
start(1024, 1024, "#a53a28")
gold, light, red, black, leaf, blue = "#ffbd53", "#fff2bc", "#b94427", "#391f30", "#559181", "#103c49"
d.rectangle((23, 22, 1001, 1001), black)
d.rectangle((31, 31, 994, 993), gold)
d.rectangle((37, 37, 988, 987), "#ac3626")
for rad, c in [(460, black), (450, gold), (443, red), (421, gold), (413, black), (405, blue)]:
    oval(510, 513, rad, rad, c)
for i in range(64):
    a = tau * i / 64
    oval(510 + 432 * cos(a), 513 + 432 * sin(a), 5, 5, light)
for x in [122, 902]:
    for y in [121, 903]:
        rosette(x, y, 73, gold, black)
for y in [735, 771, 795, 825, 854]:
    for x in range(310, 741, 112):
        stroke(x + r(-45, 0), y, 110, 10, pick([leaf, "#89b9a0", "#1e6266"]), -4, -6)
for x, y in [(635, 293), (428, 283), (724, 475), (774, 425), (325, 612), (214, 543), (571, 676)]:
    rosette(x, y, 19, gold, red, 5)
for p in [
    [(381, 782), (472, 625), (437, 536), (380, 467)],
    [(515, 749), (476, 628), (497, 561), (521, 495)],
]:
    line(curve(p), black, 21)
    line(curve(p), gold, 10)
quill(
    [
        (241, 330),
        (397, 406),
        (472, 341),
        (572, 440),
        (710, 538),
        (513, 615),
        (392, 534),
        (279, 466),
        (307, 390),
        (241, 330),
    ],
    light,
    10,
    black,
)
quill(
    [
        (521, 495),
        (702, 450),
        (557, 343),
        (722, 317),
        (870, 293),
        (800, 449),
        (768, 515),
        (743, 575),
        (759, 622),
        (722, 653),
        (657, 596),
        (784, 466),
        (764, 396),
        (737, 331),
        (671, 375),
        (688, 447),
        (724, 591),
        (588, 609),
        (475, 554),
    ],
    light,
    9,
    black,
)
quill(
    [
        (282, 245),
        (271, 344),
        (400, 284),
        (538, 436),
        (561, 463),
        (506, 520),
        (428, 488),
        (311, 434),
        (256, 381),
        (282, 245),
    ],
    gold,
    9,
    black,
)
for j in range(6):
    x = 255 + 4 * j
    y = 235 + j * 34
    quill(
        [
            (x, y),
            (x + 59, y + 102 - j * 8),
            (398, 342 + j * 18),
            (493 - j * 6, 429 + j * 11),
            (350, 426 + j * 13),
            (x + 14, y + 134 - j * 15),
            (x, y),
        ],
        light if j % 2 == 0 else "#f8bf65",
        5,
        black,
    )
for j in range(3):
    line(
        curve([(750 - j * 10, 340), (796, 295 - j * 19), (838, 321 - j * 19), (824, 255 - j * 11)]),
        light,
        6 - j,
    )
oval(719, 624, 41, 47, black)
oval(719, 624, 35, 41, light)
d.polygon([(696, 628), (714, 651), (578, 765)], gold)
line([(708, 640), (591, 750)], black, 4)
for rad, c in [(16, black), (12, gold), (7, black)]:
    oval(723, 613, rad, rad, c)
oval(725, 610, 3, 3, light)
for x, y, t in [(341, 712, 1), (227, 641, 0.73), (773, 717, 0.53)]:
    for j in range(-3, 4):
        a = x + 34 * j * t
        b = y - (102 - 20 * abs(j)) * t
        quill(
            [
                (x, y),
                (x - 36 * t, y - 23 * t),
                (a - 19 * t, b + 30 * t),
                (a, b),
                (a + 25 * t, b + 36 * t),
                (x + 38 * t, y),
                (x, y),
            ],
            gold if j % 2 else "#fa7951",
            4,
            black,
        )
    oval(x, y, 43 * t, 8 * t, leaf)
quill(
    [(480, 791), (495, 739), (561, 716), (600, 750), (586, 787), (512, 794), (480, 791)],
    "#ef7446",
    5,
    black,
)
d.polygon([(481, 784), (442, 767), (467, 813)], gold)
oval(577, 748, 6, 6, black)
aging(1.32)
save("heron", 3072, 0)
for k, (name, c, edge, f) in enumerate(
    [
        ("madder", "#d94227", blue, gold),
        ("cotton", "#fff0c3", red, "#ffda87"),
        ("saffron", "#ffa52d", red, light),
        ("lagoon", "#167473", "#172f47", "#ffb849"),
    ]
):
    start(512, 1024, c)
    pull(115, 187, 0.18, [tint(c, 0.64), tint(c, 1.4), "#eed99e"], 0.37, 58)
    border(37, 73, 6, f, c, edge)
    border(889, 84, 6, f, c, edge)
    for y in [12, 23, 121, 135, 862, 876, 984, 998]:
        line([(0, y), (W, y)], edge, 4)
    for x in [9, 21, 28, 483, 491, 502]:
        line([(x, 142), (x, 856)], edge, 4)
    for y in [159, 839]:
        for j in range(9):
            x = 48 + j * 52
            s = 1 if y < 512 else -1
            d.polygon([(x - 24, y - s * 15), (x + 24, y - s * 15), (x, y + s * 24)], edge)
            oval(x, y, 4, 5, f)
    for y in range(233, 811, 116):
        for x in range(88 + (y // 116 % 2) * 56, 451, 112):
            rosette(x, y, 10, f, edge, 4)
    for x in range(0, W, 4):
        line([(x, 0), (x, 1024)], (66, 18, 32, rng.randint(9, 36)), 1)
    for y in range(0, H, 5):
        line([(0, y), (W, y)], (255, 233, 147, rng.randint(13, 30)), 2)
    aging(0.72)
    save(name, 512 * k, 1024)
start(1024, 512, "#783a29")
for j in range(33):
    for i in range(-1, 66):
        x, y = i * 16, j * 16
        v = (i + j) % 4 in [0, 1]
        c = tint(pick(["#f8bf65", "#ffdc91", "#ffc876"]), r(0.84, 1.05))
        if (j // 4) % 5 == 1:
            c = tint(c, 0.69)
        if v:
            d.rectangle([x + 2, y, x + 14, y + 15], c)
            line([(x + 4, y), (x + 4, y + 15)], tint(c, 1.15), 2)
            line([(x + 11, y), (x + 13, y + 15)], tint(c, 0.67), 3)
        else:
            stroke(x - 1, y + 7, 19, 15, c, 1, 0)
            line([(x, y + 13), (x + 16, y + 13)], tint(c, 0.72), 3)
aging(0.6)
save("reed", 2048, 1024)
start(1024, 512, "#e57a3d")
pull(390, 122, 0.14, ["#7b2932", "#efa643", "#904034", "#fac070"], 0.08, 110)
border(87, 106, 10, "#ffcf77", "#f69345", "#83302a")
for y in (31, 51, 67, 212, 224, 418, 441, 456):
    line([(0, y), (1024, y)], "#72342d", 7)
    line([(0, y + 6), (1024, y + 6)], gold, 4)
aging(0.87)
save("slip", 2048, 1536)
start(1024, 256, red)
border(20, 216, 4, gold, red, blue)
aging(1.06)
save("frieze", 3072, 1024)
start(1024, 128, "#844330")
for x in range(-120, 1120, 90):
    d.polygon([(x, 115), (x + 75, 12), (x + 138, 8), (x + 82, 120)], "#ebac5b")
    for j in range(6):
        a = x + j * 11
        line([(a, 114), (a + 68, 12)], pick(["#cf893a", "#ffe496", "#ffce77"]), 4)
save("rope", 3072, 1280)
start(1024, 128, "#efcb8b")
for _ in range(3300):
    x = r(0, 1024)
    y = r(0, 128)
    stroke(x, y, 12, 5, pick(["#ffffc1", "#bd7938", "#d39445", "#fff3ad"]), r(-8, 8))
save("paddy", 3072, 1408)
start(512, 512, "#e59b66")
pull(150, 83, 0.16, ["#ffdfab", "#78393c"], 0.31, 82)
for n in range(1):
    for i in range(4):
        pts = []
        for j in range(181):
            a = j * tau / 180
            t = 4 * a + i * tau / 4
            radius = 145 + 59 * cos(t)
            pts.append((256 + radius * cos(a), 256 + radius * sin(a)))
        line(pts, "#fff8cd", 4)
for i in range(5):
    for j in range(5):
        oval(76 + i * 90, 76 + j * 90, 6, 6, light)
rosette(256, 256, 70, light, red)
aging(0.7)
save("chalk", 3072, 1536)
start(512, 512, "#fff3d6")
pull(340, 100, 0.16, ["#9c6757", "#ffe397", "#fff8cd"], 0.19, 100)
save("wash", 3584, 1536)
atlas.save("cache/plates.png")
atlas.save("cache/plates.raw", format="PPM")
json.dump(uv, open("cache/marks.json", "w"))
# Painted cyclorama for the photographic stage. Width is the full horizon.
start(8192, 1160, "#f8d699")


def blend(a, b, f):
    return tuple(int(x * (1 - f) + y * f) for x, y in zip(rgb(a), rgb(b)))


for y in range(H):
    t = min(1, y / 921)
    line([(0, y), (W, y)], blend("#4c8caa", "#ffefbf", t**1.38), 1)
for _ in range(1150):
    x = r(0, W)
    y = r(0, H)
    l = r(13, 258)
    h = l * r(0.055, 0.171)
    stroke(x, y, l, h, pick(["#fff3c8", "#def5df", "#647f97"]), r(-35, 7), r(-7, 3), r(13, 53))
for _ in range(45):
    x = r(0, W)
    y = r(315, 880)
    for j in range(70):
        t = r(0, 1)
        stroke(
            x + t * 222,
            y + sin(t * pi) * r(-56, 37) - 51 * t,
            r(13, 157),
            r(3, 31),
            "#fff6d4",
            -r(0.6, 40),
            r(-4, 5),
            r(12, 80),
        )
for j, c in enumerate(["#99baba", "#749a9f", "#527f81", "#346366"]):
    high = 550 + j * 118
    for x in range(W):
        a = (
            sin(x * 0.008 - j) * 0.32
            + 0.32 * sin(x * 0.015 + j * 2)
            + 0.15 * sin(x * 0.042 - j)
            + 0.062 * sin(x * 0.112)
        )
        h = high + 135 * a + 52 * sin(x * 0.006) + r(-4, 4)
        h += (1 - max(0, -cos(x * tau / W))) ** 2 * 156
        line([(x, h), (x, H)], c, 1)
    for _ in range(950):
        x = r(0, W)
        y = high + 135 + r(0, 94)
        stroke(x, y, r(27, 128), r(12, 62), pick(["#3d7075", "#8bc499", "#6b9592"]), r(-18, 45), 6, 46)
for j in range(3):
    base = ["#4f8380", "#326361", "#1f4849"][j]
    for x in range(0, W, 17):
        z = (1 + cos(x * tau / W)) * 0.5
        t = 1.06 - 0.86 * z
        y = 1048 - t * (207 + 46 * sin(x * 0.032) + 63 * cos(x * 0.013) - j * 73 + r(0, 53))
        c = blend(base, "#b7dcc0", 0.19 * z)
        oval(x, y + 190, 52 * t, 202, c)
        for k in range(21):
            a = x + r(-42, 32) * t
            b = y + r(-23, 44)
            stroke(a, b, r(7, 54) * t, r(4, 23), tint(c, r(0.89, 1.28)), r(-8, 19), r(-5, 4))
        if r(0, 1) < 0.103:
            X = x + r(-40, 40) * t
            Y = y - r(40, 135) * t
            line(curve([(x, y + 135), (x, y + 50), (X + 9, Y + 38), (X, Y)]), c, 5)
            for i in range(12):
                s = (-1) ** i
                L = r(32, 111) * t
                D = r(-55, 87) * t
                for b in range(18):
                    f = b / 18
                    U = X + s * L * f
                    B = Y + D * f - 136 * t * f * (1 - f)
                    line(
                        [(U, B), (U + s * 12 * t, B + r(7, 38) * t * sin(pi * f))],
                        tint(c, r(0.9, 1.27)),
                        4,
                    )
# Blend the join of the cylindrical sweep. Leave a bright break over the water.
for y in range(1030, H):
    line([(0, y), (W, y)], "#1a4147", 2)
horizon = np.asarray(img).astype("f")
for y in range(600, H):
    u = np.arange(W) / W
    a = (0.5 - 0.5 * np.cos(tau * u)) ** 7 * min(1, (y - 600) / 385) * 0.61
    horizon[y] = horizon[y] * (1 - a[:, None]) + a[:, None] * np.array([246, 233, 185])
for x in range(317):
    t = (1 - x / 317) ** 2 * 0.5
    p = horizon[:, x].copy()
    q = horizon[:, W - 1 - x].copy()
    horizon[:, x] = p * (1 - t) + q * t
    horizon[:, W - 1 - x] = q * (1 - t) + p * t
Image.fromarray(np.uint8(horizon)).save("cache/estuary.jpg", quality=94)
