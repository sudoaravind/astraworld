def jar(x, y, z, h, style=0):
    m, k = [("slip", 1), ("lime", "80ded1"), ("slip", "ad563f"), ("wash", "68404a"), ("wash", gold)][
        style
    ]
    n = 18 if h > 0.55 else 14
    w = h * (0.37 if style != 1 else 0.47)
    profile = [
        (0.0, 0.53),
        (0.048, 0.62),
        (0.14, 0.65),
        (0.32, 0.88),
        (0.54, 1),
        (0.68, 0.97),
        (0.79, 0.83),
        (0.86, 0.52),
        (0.91, 0.41),
        (0.94, 0.41),
        (0.95, 0.52),
        (0.99, 0.53),
        (1, 0.46),
        (1, 0.35),
        (0.91, 0.32),
        (0.86, 0.37),
    ]
    turn(x, y, [(z + t * h, u * w) for t, u in profile], m, k, n)
    turn(x, y, [(z + 0.86 * h, 0.37 * w), (z + 0.855 * h, 0)], "wash", "271c28", n)
    if style == 1:
        band(x, y, z + h * 0.06, w * 0.68, h * 0.04, "wash", "4b7270", n)
    if h > 0.66:
        band(x, y, z + 0.91 * h, 0.46 * w, h * 0.04, "rope", 1, n)
        for side in [-1, 1]:
            cord(
                [
                    (x + side * w * (0.5 + 0.45 * sin(pi * u / 8)), y, z + h * (0.9 - 0.19 * u / 8))
                    for u in range(7)
                ],
                0.032 * h,
                m,
                k,
            )


def bowl(x, y, z, w, n=2):
    for j in range(n):
        Z = z + j * 0.16 * w
        turn(
            x,
            y,
            [
                (Z, 0.4 * w),
                (Z + 0.14 * w, 0.42 * w),
                (Z + 0.37 * w, 0.84 * w),
                (Z + 0.69 * w, w),
                (Z + 0.73 * w, 0.96 * w),
                (Z + 0.43 * w, 0.77 * w),
                (Z + 0.23 * w, 0.38 * w),
                (Z + 0.23 * w, 0),
            ],
            "wash",
            pick(["90d6bc", "68c7bb", "adf5d6"]),
            16,
        )
        band(x, y, Z + 0.65 * w, w * 1.02, 0.06 * w, "wash", gold, 16)


def basket(x, y, z, w, full=1, tall=1, handle=False):
    h = w * tall
    n = 16
    turn(
        x,
        y,
        [
            (z, w * 0.71),
            (z + h * 0.13, w * 0.79),
            (z + 0.5 * h, w * 0.96),
            (z + h, w),
            (z + h, w * 0.93),
            (z + h * 0.2, w * 0.72),
            (z + h * 0.14, 0),
        ],
        "reed",
        1,
        n,
        5,
    )
    for u, t in [(0.12, 0.82), (0.87, 1), (0.97, 1.023)]:
        band(x, y, z + u * h, w * t, w * 0.078, "wash", "d69147" if u != 0.87 else red, n)
    if handle:
        cord(
            [
                (x + w * cos(i * pi / 20), y, z + h * 0.91 + w * 1.08 * sin(i * pi / 20))
                for i in range(21)
            ],
            w * 0.049,
        )
    if full:
        m, col = {
            1: ("paddy", 1),
            2: ("paddy", "342032"),
            3: ("wash", "a3b346"),
            4: ("wash", "e68228"),
        }[full]
        turn(
            x,
            y,
            [
                (z + 0.91 * h, w * 0.94),
                (z + h + 0.09 * w, w * 0.7),
                (z + h + 0.28 * w, w * 0.28),
                (z + h + 0.31 * w, 0),
            ],
            m,
            col,
            n,
            5,
        )
        if full >= 3:
            for j in range(9):
                a = j * 2.396
                f = 0.27 * sqrt(j)
                X = x + f * w * cos(a)
                Y = y + f * w * sin(a)
                R = 0.24 * w
                Z = z + h + (0.29 - 0.41 * f) * w
                turn(
                    X,
                    Y,
                    [(Z - 0.9 * R, R * 0.4), (Z, R), (Z + 0.69 * R, 0.86 * R), (Z + 0.95 * R, 0)],
                    "wash",
                    hue(col, r(0.85, 1.35)),
                    8,
                )
                face(
                    [
                        (X, Y, Z + R),
                        (X + 0.75 * R, Y - 0.24 * R, Z + R * 1.23),
                        (X + 1.4 * R, Y + 0.4 * R, Z + R),
                        (X + 0.8 * R, Y + 0.2 * R, Z + R),
                    ],
                    "wash",
                    "4d823a",
                )


def bolt(x, y, z, w=0.74, m="madder"):
    box(x, y, z, w, 0.45, 0.091, m, 1)


def display(x, y, z, code, s=1):
    if far:
        return
    if code == 0:
        jar(x - 0.44, y, z, 0.81)
        jar(x + 0.12, y + 0.09, z, 0.59, 3)
        bowl(x + 0.59, y - 0.04, z, 0.204, 3)
        jar(x + 0.32, y + 0.25, z, 0.37, 1)
    if code == 1:
        for i, m in enumerate(["lagoon", "saffron", "cotton", "madder"]):
            bolt(x - 0.31 + r(-0.03, 0.03), y, z + i * 0.091, 0.87, m)
        for i in range(2):
            bolt(x + 0.53, y - 0.05, z + i * 0.091, 0.72, ["cotton", "lagoon"][i])
    if code == 2:
        basket(x - 0.43, y, z, 0.405, 1, 1.22)
        basket(x + 0.39, y + 0.04, z, 0.34, 2, 0.89)
        rod((x - 0.33, y, z + 0.59), (x - 0.24, y + 0.03, z + 0.83), 0.027, "teak", 1, 7, 0.047)
    if code == 3:
        basket(x - 0.38, y, z, 0.36, 3, 0.84, True)
        basket(x + 0.39, y, z, 0.33, 4, 0.69)
    if code == 4:
        jar(x - 0.37, y, z, 0.77, 2)
        jar(x + 0.25, y, z, 0.46, 4)
        jar(x + 0.59, y + 0.13, z, 0.31, 0)
    if code == 5:
        bowl(x - 0.53, y, z, 0.23, 4)
        jar(x, y, z, 0.52, 1)
        bowl(x + 0.42, y, z, 0.201, 2)


def weighing(x, y, z):
    cord([(x, y, z + 0.94), (x, y, z + 0.22)], 0.015)
    bar((x - 0.57, y, z + 0.15), (x + 0.57, y, z + 0.26), 0.044, 0.055, "wash", gold)
    for a in [-1, 1]:
        X = x + a * 0.48
        Z = z + a * 0.045
        band(X, y, Z + 0.17, 0.058, 0.065, "wash", gold)
        for j in range(3):
            b = tau * j / 3
            cord(
                [(X, y, Z + 0.2), (X + 0.24 * cos(b), y + 0.24 * sin(b), Z - 0.508)],
                0.008,
                "rope",
                1,
                4,
            )
        turn(
            X,
            y,
            [
                (Z - 0.63, 0),
                (Z - 0.6, 0.15),
                (Z - 0.49, 0.25),
                (Z - 0.475, 0.244),
                (Z - 0.59, 0.14),
                (Z - 0.62, 0),
            ],
            "wash",
            "ffb34f",
            14,
            4,
        )


def chest(x, y, z, w, code):
    if far:
        return
    box(x, y, z + 0.12, w, 0.79, 0.6, "teak", 0.64, -76)
    for j in [-1, 1]:
        box(x, y, z + 0.40 + j * 0.28, w + 0.04, 0.84, 0.064, "teak", 1.15)
        for i in [-1, 1]:
            X = x + j * (w / 2 - 0.12)
            box(X, y + i * 0.36, z, 0.09, 0.112, 0.78, "teak", 0.83)
            if i == 1:
                rod((X, y + 0.404, z + 0.57), (X, y + 0.43, z + 0.57), 0.024, "wash", gold, 7)
    box(x, y, z + 0.739, w + 0.11, 0.92, 0.067, "teak", 1.17, -110)
    if code in [1, 4, 5]:
        m = ["madder", "saffron", "cotton"][code % 3]
        plank(x + 0.24, y, z + 0.808, 0.61, 0.926, m)
        panel(x + 0.24, y + 0.464, z + 0.18, 0.61, 0.63, m)
    display(x, y, z + 0.81, code)


def drape(x, y, z, w, h, m, shift=0):
    U = 14
    T = 6

    def p(u, v):
        return (
            x + (u - 0.5) * w + shift * v,
            y + 0.048 * cos(6 * pi * u + 0.67 * v) * min(1, v * 4) + 0.036 * v * v,
            z - h * v + 0.048 * sin(6 * u + 0.41) * v + 0.046 * sin(pi * 4 * u) * (v - 0.5),
        )

    for j in range(T):
        for i in range(U):
            uv = [((i + a) / U, (j + b) / T) for a, b in q0[::-1]]
            face([p(u, v) for u, v in uv], m, 0.89 + 0.114 * cos((i + 0.5) * tau * 3 / U), uv, flag=2)


def coil(x, y, z, R):
    cord(
        [
            (
                x + R * (0.45 + 0.55 * t / 74) * cos(t * 0.31),
                y + R * (0.44 + 0.56 * t / 74) * sin(t * 0.31),
                z + 0.036 + 0.005 * cos(0.4 * t),
            )
            for t in range(75)
        ],
        0.035,
    )
