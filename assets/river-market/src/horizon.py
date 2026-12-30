"""A painted paper cyclorama for the studio. The southern opening is pale sky."""

start(8192, 1160, "#ffedb9")


def blend(a, b, t):
    t = max(0, min(1, t))
    return tuple(round(x + (y - x) * t) for x, y in zip(rgb(a), rgb(b)))


for y in range(H):
    c = blend("#548eaa", "#b6dcd3", (y / 910) ** 1.4)
    line([(0, y), (W, y)], blend(c, "#fff3c5", ((y - 560) / 443) ** 3), 1)
for _ in range(3300):
    x, y = r(0, W), r(0, H)
    w = r(60, 507)
    stroke(
        x,
        y,
        w,
        w * r(0.028, 0.14),
        pick(["#fffada", "#ddf6ef", "#87a2b4"]),
        w * r(-0.25, 0.02),
        r(-5, 7),
        r(8, 31),
    )
for _ in range(55):
    x, y = r(0, W), r(370, 998)
    for j in range(46):
        t = r(0, 1)
        stroke(
            x + t * 352,
            y + sin(t * pi) * r(-36, 41) - 34 * t,
            r(50, 285),
            r(4, 22),
            "#fffadc",
            r(-38, -2),
            r(-5, 4),
            r(11, 103),
        )

# Low blue ridges; broad strokes follow the falling slope.
for j, c in enumerate(["#a9cdd0", "#85b4b9", "#619ba1", "#467b80"]):

    def hill(x):
        u = x / W * tau
        return (
            778
            + j * 58
            + sin(7 * u + j) * 34
            + cos(13 * u - 2 * j) * 23
            + cos(27 * u + j) * 11
            + sin(57 * u) * 7
            + sin(109 * u) * 4
            + 128 * (0.5 - 0.5 * cos(u)) ** 12
        )

    for x in range(W):
        line([(x, hill(x) + r(-1, 1)), (x, H)], c, 1)
    for _ in range(2400):
        x = r(-80, W)
        l = r(16, 132)
        stroke(
            x,
            hill(x) + r(4, 97),
            l,
            r(6, 32),
            tint(c, r(0.95, 1.24)),
            hill(x + l) - hill(x),
            r(-5, 5),
            r(24, 114),
        )
# Broken treeline of the far shore.
for j in range(3):
    for x in range(-150, W + 120, 15):
        u = x * tau / W
        break1 = (0.5 - 0.5 * cos(u - 0.007)) ** 19
        base = 1022
        factor = 1 - 0.87 * break1
        y = base - factor * (80 + 53 * sin(u * 12 + j) + 29 * sin(u * 39 + j * 3) + r(0, 34) - 12 * j)
        c = blend(["#4d8785", "#316962", "#175452"][j], "#bbd599", r(0, 0.14))
        line([(x, y + 14), (x, H)], c, 39)
        for i in range(4):
            xx = x + r(-24, 24)
            yy = y + r(-15, 21)
            h = r(21, 55)
            oval(xx, yy + h * 0.64, h * 0.83, h, c)
            top = blend(c, "#cfe787", r(0.06, 0.52))
            for k in range(20):
                t = r(-1, 1)
                stroke(
                    xx + t * h * 0.64,
                    yy + h * (t * t * 0.62 + r(-0.36, 0.69)),
                    r(4, 23),
                    r(3, 10),
                    tint(top, r(0.65, 1.3)),
                    r(-9, 6),
                    r(-3, 1),
                    r(91, 199),
                )
        if r(0, 1) < 0.066:
            a = x + r(-30, 21)
            b = y - r(49, 98) * factor
            line(curve([(x, y + 38), (a + 2, b + 39), (a, b)]), c, 4)
            for i in range(12):
                h = r(-26, 53)
                L = r(26, 75) * (-1) ** i
                for k in range(26):
                    t = k / 26
                    xx = a + L * t
                    yy = b + h * t - 99 * t * (1 - t)
                    line(
                        [(xx, yy), (xx + L * 0.1, yy + sin(pi * t) * r(7, 22))],
                        tint(c, r(0.83, 1.24)),
                        3,
                    )
horizon = np.asarray(img).astype("f")
u = np.arange(W) / W * tau
for y in range(450, H):
    a = (0.5 - 0.5 * np.cos(u - 0.02)) ** 9 * min(1, max(0, (y - 619) / 369)) * 0.77 + 0.063
    horizon[y] = horizon[y] * (1 - a[:, None]) + a[:, None] * np.array([234, 249, 218])
for x in range(233):
    t = (1 - x / 233) ** 2 * 0.5
    p, q = horizon[:, x].copy(), horizon[:, W - 1 - x].copy()
    horizon[:, x] = p * (1 - t) + q * t
    horizon[:, W - 1 - x] = q * (1 - t) + p * t
Image.fromarray(np.uint8(horizon)).save("cache/estuary.jpg", quality=94)
