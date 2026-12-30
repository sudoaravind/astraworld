"""Paint an orthographic canopy stencil above the model, aligned to the sun.
Black = no direct sun. Broad openings first, then broken light and frond edges.
All coordinates below are metres in the solar projection of day.cpp.
"""

from PIL import ImageFilter

S = 36
start(180 * S, 90 * S, "#020202")


def dab(x, y, w, h, v, angle, alpha=255):
    shade = max(0, min(255, round(v)))
    stroke(
        S * (x + 90 - w * 0.5),
        S * (y + 60 - w * angle * 0.5),
        w * S,
        h * S,
        (shade,) * 3,
        w * S * angle,
        r(-0.15, 0.15) * h * S,
        alpha,
    )


def cloud(x, y, w, h, d, level):
    for n in range(29):
        t = r(-0.45, 0.45)
        f = sqrt(1 - 4 * t * t)
        length = r(0.22, 0.81) * w * f
        offset = r(-0.36, 0.36) * h * f
        dab(
            x + t * w,
            y + t * w * d + offset,
            length,
            r(0.19, 0.58) * h,
            level * r(0.73, 1.07),
            d + r(-0.075, 0.075),
            r(130, 250),
        )
    for n in range(round(w * 3)):
        t = r(-0.66, 0.66)
        off = r(-0.65, 0.65) * h * sqrt(1 - 2 * t * t)
        l = r(0.46, 2.13)
        for j in range(6):
            dx = r(-0.75, 0.75) * l
            dab(
                x + t * w + dx,
                y + t * w * d + off + dx * d + r(-0.35, 0.35),
                l * r(0.05, 0.58),
                r(0.037, 0.24),
                level * r(0.48, 1.22),
                d + r(-0.47, 0.43),
                r(91, 224),
            )


# Gaps at the north side of the roofs, the crossing and the wet steps.
for x, y, w, h, slope in [
    (-44, -11, 14, 7, -0.25),
    (-10, -33, 33, 6, -0.235),
    (-24, -31, 10, 4, -0.5),
    (24, -39, 22, 9, 0.33),
    (43, -36, 24, 6, -0.15),
    (58, -23, 25, 9, -0.42),
    (70, -16, 17, 7, -0.19),
    (11, -29, 18, 4, 0.33),
    (-10, -23, 15, 4, 0.14),
    (-22, -24.5, 14, 0.63, -0.27),
    (-28, -20, 9, 3, -0.42),
    (-10, -16.1, 35, 5, -0.26),
    (-26, -14, 8, 3.1, -0.47),
    (18, -17, 16, 5, 0.33),
    (4, -10, 22, 3.8, 0.16),
    (36, -14, 13, 5, -0.23),
    (52, -16, 16, 5, 0.19),
    (-35, -6, 13, 4, -0.39),
    (-23, -3.6, 10, 1.5, -0.3),
    (-3, -1, 24, 5, -0.52),
    (23, -3, 26, 3, 0.21),
    (3, 4, 18, 9, -0.4),
    (-9, 7, 11, 4, -0.48),
    (32, 5, 13, 6, -0.47),
    (37, -28, 22, 2, 0.12),
]:
    cloud(x, y, w, h, slope, 255)
# Scissors of foliage across the sunlight.
for x, y in [
    (-30, -31),
    (-9, -28),
    (8, -34),
    (23, -36),
    (44, -33),
    (57, -23),
    (67, -15),
    (-29, -18),
    (-14, -15),
    (1, -16),
    (12, -9),
    (-14, -1),
    (-5, 1),
    (24, -1),
    (34, 4),
    (-45, -11),
    (-28, -21),
]:
    for j in range(8):
        a = j * 2.39 + r(-0.7, 0.7)
        u, v = cos(a), sin(a)
        length = r(1.7, 5.2)
        for k in range(1, 30):
            t = k / 30
            x1 = x + u * t * length
            y1 = y + v * t * length * 0.65 + 0.66 * t * t
            for side in [-1, 1]:
                if rng.random() < 0.085:
                    continue
                w = length * (0.047 + 0.083 * sin(t * 3.14)) * r(0.72, 1.14)
                dx = w * (0.61 * u - v * side)
                dy = w * (0.68 * v + u * side + 0.49) * 0.79
                dx = dx if abs(dx) > 0.035 else 0.035
                dab(x1 + dx * 0.5, y1 + dy * 0.5, dx, r(0.054, 0.119), 7, dy / dx, r(152, 238))
# Two long narrow openings at the water and through the threshold.
for x, y, w, h, s in [
    (-23.5, -24.52, 5.6, 0.33, -0.21),
    (-22, -3.1, 8, 0.77, -0.3),
    (-6, 0.4, 11, 0.39, -0.42),
    (-15.8, -27, 11, 0.58, -0.31),
    (-22, -12.8, 9, 0.61, -0.45),
]:
    dab(x, y, w, h, 252, s)
    dab(x - w * 0.21, y - h * 0.68 - w * 0.21 * s, w * 0.53, 0.08, 225, s + 0.01)
img = img.convert("L").filter(ImageFilter.GaussianBlur(1.05))
img.save("cache/sun.png")
open("cache/sun.dat", "wb").write(img.tobytes())
