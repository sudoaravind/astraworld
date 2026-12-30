"""Original painted studio sweep. Never exported on the tree."""

import sys
from pathlib import Path
from random import Random
import numpy as np

home = Path(__file__).resolve().parents[1]
sys.path.append(str(home / ".work/lib"))
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter


def underpaint():
    N = 1536
    f = np.arange(N, dtype="f") / N
    x = (f - 0.5)[None, :] * 46
    d = (1 - f)[:, None] * 51 - 15

    def rgb(s):
        return np.array(tuple(bytes.fromhex(s)), dtype="f")

    def lerp(a, b, t):
        return a + t[:, :, None] * (b - a)

    def spot(h, k, w, b):
        return np.exp(-(((x - h) / w) ** 2) - ((d - k) / b) ** 2)

    def fade(t):
        return np.clip(t, 0, 1)

    c = lerp(rgb("0e1c30"), rgb("264e63"), spot(-4, 18, 17, 17))
    c = lerp(c, rgb("4B9698"), spot(-4, 15, 19, 8) * 0.88)
    c = lerp(c, rgb("bbd5b0"), spot(-1, 17, 13, 4.9) * 0.69)
    c = lerp(c, rgb("b8e3d6"), spot(3, 18, 6, 5) * 0.67)
    c = lerp(c, rgb("142338"), fade((7 - d) / 6) * 0.84)
    c = lerp(c, rgb("4a8173"), 0.72 * spot(-4, 1, 5, 4))
    c = lerp(c, rgb("161d31"), spot(0.55, -0.32, 2.96, 1.75) * 0.93)
    c = lerp(c, rgb("f2d6ac"), 0.125 * spot(12 - d * 0.81, 19, 2.94, 9))
    c = lerp(c, rgb("b4eeca"), 0.084 * spot(7 - d * 0.81, 21, 1.37, 8))
    c = lerp(c, rgb("f2d6ac"), 0.062 * spot(4 - d * 0.81, 19, 2.27, 11))
    gradient = c
    im = Image.fromarray(np.uint8(c))
    pen = ImageDraw.Draw(im, "RGBA")
    r = Random(8937)
    u = r.uniform
    for j in range(21000):
        x, y = u(0, N), u(0, N)
        near = y > N * 0.55
        m = u(3, 175) if near else u(13, 124)
        w = u(0.6, 11) if near else u(5, 29)
        slope = u(-0.05, 0.06) if near else u(0.62, 1.85)
        c = r.choice([(145, 231, 234), (191, 217, 212), (37, 62, 83), (5, 10, 36)])
        alpha = r.randint(2, 9) if near else r.randint(1, 5)
        if near and abs(x - N * 0.427) < 173 and abs(y - N * 0.694) < 66 and r.random() < 0.48:
            c = r.choice([(184, 182, 106), (48, 89, 74), (11, 33, 51), (114, 219, 186)])
            alpha = r.randint(9, 31)
        pen.polygon(
            [
                (x + m * t, y + m * t * slope + w * q)
                for t, q in [
                    (0, 0),
                    (0.19, 0.21),
                    (0.54, 0.04),
                    (1, 0.48),
                    (0.74, 0.66),
                    (0.92, 0.84),
                    (0.46, 1),
                    (0.13, 0.74),
                    (0.23, 0.49),
                ]
            ],
            c + (alpha,),
        )
    seed = np.random.default_rng(2301)
    a = np.array(im, dtype="f") * 0.54 + 0.46 * gradient
    x = (f - 0.5)[None, :] * 46
    a *= 1 - 0.68 * spot(0.32, -0.31, 2.57, 1.52)[:, :, None]
    grain = seed.normal(0, 1.2, (N, N))
    a += grain[:, :, None] + gaussian_filter(grain, (1, 4))[:, :, None] * 4
    Image.fromarray(np.uint8(a.clip(0, 255))).save(home / "textures/Studio.png")


if __name__ == "__main__":
    underpaint()
