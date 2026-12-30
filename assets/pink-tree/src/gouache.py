"""A set of dry filbert and flat-brush impressions for 3-D washes."""

from math import cos, sin, tau
from random import Random
from pathlib import Path
import sys

home = Path(__file__).resolve().parents[1]
sys.path.append(str(home / ".work/lib"))
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates

r = Random(34886)
u = r.uniform
N = 512


def tile(i):
    page = Image.new("RGBA", (N, N))
    pen = ImageDraw.Draw(page)

    def daub(x, y, a, length, width, value, paint=0, rough=0.058):
        # An asymmetric swelling body, chisel at the end, a few dry bristles.
        v = complex(sin(a), -cos(a))
        offset = complex(x, y)
        skew = u(-0.22, 0.18)
        bend = u(-0.26, 0.26)

        def p(t, s):
            h = offset + v * complex(length * t, width * (s + 4 * bend * t * (1 - t)))
            return h.real, h.imag

        def c(b):
            return tuple(max(3, min(255, int(b + m))) for m in (paint * 6, -paint * 3, -paint * 11))

        def fill(pts, f):
            pen.polygon([p(t + u(-rough, rough) * 0.56, s + u(-rough, rough)) for t, s in pts], c(f))

        fill(
            [
                (0, -0.07),
                (0.28, -0.32),
                (0.58, -0.44),
                (0.79 + skew * 0.45, -0.43),
                (0.91 + skew * 0.26, -0.26),
                (0.90, -0.13),
                (1, 0.07),
                (0.94, 0.14),
                (0.9 - skew * 0.3, 0.29),
                (0.74, 0.33),
                (0.64, 0.48),
                (0.45, 0.39),
                (0.31, 0.29),
                (0.14, 0.14),
            ],
            value,
        )
        if width > 16:
            w = u(0.19, 0.4)
            fill(
                [
                    (0.14, -0.2),
                    (0.54, -0.44),
                    (0.83, -0.4),
                    (0.93, -0.25),
                    (0.79, -0.32 + w),
                    (0.57, -0.41 + w),
                    (0.45, -0.29 + w),
                ],
                value + u(7, 37),
            )
            for j in range(3):
                s = u(-0.49, 0.39)
                t = u(0.19, 0.46)
                z = u(0.012, 0.065)
                fill([(t, s), (0.86, s - z), (0.92, s - 0.012), (0.48, s + z)], value + u(-31, 34))

    if i >= 12:
        # Open, broken silhouettes for the final dry layer. Clusters of broad
        # folded leaf blades alternate with low lacy flowerheads and pollen.
        for j in range(3 if i % 2 else 5):
            x = u(132, 388)
            y = u(118, 354)
            if i < 14:
                n = 3 + j % 3
                for k in range(n):
                    a = (k - (n - 1) * 0.5) * 0.61 + u(-0.31, 0.23)
                    l = u(64, 124)
                    w = u(0.36, 0.68) * l
                    ox = x + u(-28, 28)
                    oy = y + u(-45, 75)
                    value = u(153, 236)
                    daub(ox, oy, a, l, w, value)
                    daub(ox, oy - 3, a, l * 0.9, w * 0.49, value + 18, 1)
                    daub(ox, oy - 3, a + 0.144, l * 0.88, w * 0.13, 248, 1)
            else:
                for k in range(6):
                    cx = x + u(-77, 77)
                    cy = y + u(-69, 85)
                    radius = u(18, 48)
                    v = u(170, 249)
                    rot = u(0, tau)
                    for h in range(6):
                        a = h * tau / 6 + rot
                        l = radius * u(0.78, 1.21)
                        daub(cx, cy, a, l, l * u(0.72, 1.12), v + cos(a) * 37, 1.8)
                        if h % 2 == 0:
                            daub(cx, cy, a - 0.22, l * 0.94, l * 0.32, v + cos(a) * 46 + 13, 2)
                    daub(cx, cy + radius * 0.33, 0, radius * 0.69, radius * 0.58, v * 0.48, 2)
                    for _ in range(3):
                        px = cx + u(-0.2, 0.17) * radius
                        py = cy + u(-0.2, 0.19) * radius
                        pen.ellipse((px - 3, py - 2, px + 3, py + 4), (255, 230, 125))
            for _ in range(10):
                daub(x + u(-122, 115), y + u(-104, 118), u(-2, 2), u(6, 22), u(5, 17), u(165, 255), 2)
        return page

    leafy = i in [0, 1, 2, 3, 8, 9, 12, 13]
    small = i >= 8
    air = i >= 12
    handed = 1 if i % 2 else -1
    if not air:
        for j in range(6 if small else 13):
            a = handed * u(-0.74, 0.58)
            daub(
                251 + u(-30, 43),
                426 + u(-5, 40),
                a,
                u(200, 360) if abs(a) < 0.47 else u(174, 267),
                u(81, 152) if small else u(133, 240),
                u(163, 214),
                u(-0.9, 1),
            )
    # Off-centre spurs, raised at the outside. Leave clear air between the fingers.
    for j in range(5 if air else 11 if small else 19):
        a = handed * u(-0.94, 0.86)
        length = u(0.58, 1) * min(404, 199 / (0.01 + abs(sin(a))))
        x = 249 + length * sin(a) + u(-10, 10)
        y = 446 - length * cos(a)
        value = u(176, 238) + 16 * cos(a)
        if air:
            x = 251 + u(-0.39, 0.39) * min(370, length * 0.9)
            y = 432 - u(56, 340)
        else:
            daub(249, 451, a, length, u(33, 56) if small else u(57, 116), value - 28, -1)
        for k in range(5 if leafy else 8):
            t = 1 - k * 0.12
            off = (-1 if k % 2 else 1) * u(0.31, 1.18)
            l = u(45, 91) if leafy else u(23, 64)
            w = l * (u(0.29, 0.62) if leafy else u(0.62, 1.23))
            az = a + off
            px = x - (1 - t) * length * sin(a) * 0.73
            py = y + (1 - t) * length * cos(a) * 0.73
            if air:
                py = y + k * 7
            c = value + u(-20, 18) + 13 * (t - 0.4)
            daub(px, py, az, l, w, c, u(-1, 1))
            if not leafy and r.random() < 0.61:
                for f in range(3):
                    daub(
                        px + l * 0.65 * sin(az),
                        py - l * 0.65 * cos(az),
                        az + (f - 1) * 0.88,
                        l * 0.4,
                        l * 0.29,
                        c + 23,
                        u(0.2, 1),
                    )
        for _ in range(6):
            daub(x + u(-65, 65), y + u(-49, 45), a + u(-1.5, 1.5), u(6, 25), u(4, 19), u(195, 255))
    return page


def blockprint():
    rng = np.random.default_rng(852)
    out = Image.new("RGBA", (2048, 2048))
    for i in range(16):
        im = tile(i)
        a = np.asarray(im)
        # Let the outer shoots trail off before the atlas gutter.
        y, x = np.mgrid[:N, :N]
        field = np.minimum.reduce((x, y, N - 1 - x, N - 1 - y))
        drift = rng.standard_normal((N, N))
        coords = np.stack([y, x]).astype(float)
        for axis in range(2):
            for k, w in [(6, 1.65), (1.2, 0.82)]:
                s = gaussian_filter(rng.standard_normal((N, N)), (k, k * 0.58))
                coords[axis] += s / s.std() * w
        b = np.stack([map_coordinates(ch, coords, order=1) for ch in a.transpose(2, 0, 1)], axis=2)
        b[:, :, 3][field < 12 + np.abs(gaussian_filter(drift, 4)) * 113] = 0
        tooth = gaussian_filter(drift, (2, 0.6)) * 24 + drift * 3
        b[:, :, :3] = np.clip(b[:, :, :3] + tooth[:, :, None], 0, 255)
        m = b[:, :, 3] < 80
        iy, ix = distance_transform_edt(m, return_distances=False, return_indices=True)
        b[m, :3] = b[iy[m], ix[m], :3]
        out.paste(Image.fromarray(b), (N * (i % 4), N * (i // 4)))
    out.save(home / "textures/Gouache.png")


if __name__ == "__main__":
    blockprint()
