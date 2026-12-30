"""Colour on the bark in tree space, before the final gesture is applied."""

import numpy as np


def illuminate(p, n, brush):
    def smooth(a):
        t = np.clip(a, 0, 1)
        return t * t * (3 - 2 * t)

    def dye(rgb):
        return np.array(list(bytes.fromhex(rgb)), np.float32)

    def wash(a, b, t):
        return a + (b - a) * t[:, None]

    x, y, z = p.T
    n = n / np.maximum(1e-5, np.linalg.norm(n, axis=1)[:, None])
    u, v, w = n.T
    cut = (brush[:, 0] * 0.35 + brush[:, 1] * 0.65 - 132) / 72
    # The colour varies with the branch frame. Very little of the near
    # silhouette catches light, just the top edge and a few exfoliating strips.
    norm = -0.55 * u - 0.24 * v + 0.87 * w
    stroke = norm + 0.32 * cut + 0.075 * np.sin(x * 11 + z * 5 - y * 9)
    shade = wash(dye("101526"), dye("382439"), smooth(0.35 + 0.83 * stroke))
    shade = wash(shade, dye("735064"), 0.62 * smooth((stroke - 0.5) * 4))
    water = smooth(-w + 0.48 * u - 0.49 * v - 0.23 + 0.28 * cut) * 0.74
    shade = wash(shade, dye("245065"), water)
    # Tight broken facets in the reflected blue and violet planes.
    shade = wash(shade, dye("895878"), smooth((cut - 0.4) * 4) * smooth(0.44 + 0.63 * norm) * 0.39)
    shade *= np.maximum(0.52, 1 + 0.19 * cut[:, None])
    # Small pools of leaf shadow on the sunward ridge of the lower bough.
    beam = x - 0.74 * z + 0.34 * y + 0.075 * np.sin(6 * y + 2 * z)
    hot = smooth((0.85 - np.abs(beam + 1.26 + 0.084 * cut)) * 6)
    glint = smooth((0.23 - np.abs(beam + 1.37 + 0.09 * np.sin(z * 11 + x * 2) + cut * 0.116)) * 9)
    second = smooth((0.69 - np.abs(beam + 5.83 + 0.14 * cut)) * 4)
    cracks = smooth((0.12 - np.abs(beam + 2.62 + 0.1 * cut)) * 14)
    warm = 0.87 * hot + 0.81 * second + 0.36 * cracks
    face = stroke + 0.18 * np.sin(x * 6 - 3 * z + 8 * y)
    window = smooth(0.22 + 0.72 * warm + 1.73 * (face - 1.09))
    edge = smooth(6 * (norm + 0.21 * cut - 1.02))
    warm = np.clip(warm + 0.46 * glint, 0, 1)
    warm *= 0.33 + 0.67 * smooth((z - 1.35) * 1.3)
    glint *= 0.22 + 0.78 * smooth((z - 1.3) * 1.1)
    shade = wash(shade, dye("9e4e47"), 0.68 * warm * smooth(0.36 + 0.8 * face))
    shade = wash(shade, dye("ef7a46"), window * warm)
    shade = wash(shade, dye("ffdb83"), (edge * 0.82 + 0.18 * smooth((cut - 0.3) * 3)) * window * warm)
    shade = wash(shade, dye("ffbc60"), glint * smooth(4 * (face - 0.6)) * 0.68)
    # A scraped mossy skirt and flecks of fern green on the first shoulders.
    moss = smooth((0.49 - z + cut * 0.34 + 0.15 * np.sin(5 * x - 7 * y) + 0.25 * w) * 3.6)
    fern = wash(dye("0b2429"), dye("486044"), smooth(stroke - 0.16))
    fern = wash(fern, dye("94ad42"), smooth((stroke - 1.02) * 3) * smooth(0.31 + hot + 0.32 * cut))
    shade = wash(shade, fern, moss)
    # Small glazes of moss and ochre. The surface follows the stroke grain,
    # including at the fork where the direction of the brush changes.
    patina = np.sin(8 * x + 4 * y - 10 * z) + np.sin(12 * z - 9 * y + 4 * x) + cut
    shoulder = smooth((w - 0.38) * 3) * smooth((5.88 - z) * 1.2) * smooth((z - 2.3) * 2.0)
    patches = smooth((patina - 1.24) * 2.26) * shoulder
    sage = wash(dye("284348"), dye("c29642"), smooth((norm - 0.14) * 1.8) * warm)
    shade = wash(shade, sage, patches * 0.87)
    stroke_rim = (
        smooth((0.18 - np.abs(beam + 1.91 + cut * 0.12)) * 13) * smooth((face - 0.44) * 3.1) * shoulder
    )
    shade = wash(shade, dye("ffc466"), 0.74 * stroke_rim)
    brush_dust = (
        smooth((0.08 - np.abs(beam + 1.67 + cut * 0.19)) * 19) * smooth((face - 0.4) * 2.3) * shoulder
    )
    shade = wash(shade, dye("f7b752"), brush_dust * 0.82)
    shade *= np.clip(0.48 + z[:, None] * 2, 0.48, 1)
    return shade
