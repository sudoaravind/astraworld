"""Folded mango leaves, broken paint at edges and a few lost flower heads."""


def leaf_pair(start, tip, w, col):
    stem = V(start)
    v = V(tip) - stem
    rib = stem + v * 0.56 + V((0, w * 0.44, w * 0.26))
    on = V(tip)
    width = V((w, 0, v.x * w / max(0.13, -v.z)))
    for sign in [-1, 1]:
        outer = stem + v * 0.43 + sign * width
        face([stem, outer, on, rib], "wash", hue(col, 1 + sign * 0.206), flag=6)
    if w > 0.041:
        face(
            [
                stem + V((0, 0.002, 0)),
                rib + width * 0.071 + V((0, 0.003, 0.002)),
                on + V((0, 0.001, 0)),
                rib - width * 0.064 + V((0, 0.002, 0)),
            ],
            "wash",
            "bdd24c",
            flag=6,
        )


def blossom(p, radius, color):
    x, y, z = p
    for i in range(6):
        a = i * tau / 6
        d = V((cos(a), 0, sin(a))) * radius
        s = V((-d.z, 0, d.x))
        push = V((0, radius * 0.61, 0))
        face(
            [
                p,
                p + d * 0.69 + s * 0.42 + push * 0.57,
                p + d + push,
                p + d * 0.6 - s * 0.39 + push * 0.49,
            ],
            "wash",
            hue(color, r(0.86, 1.14)),
            flag=7,
        )
    face(
        [p + V((dx, 0.47, dz)) * radius for dx, dz in [(0, 0.33), (0.28, 0), (0, -0.33), (-0.33, 0)]],
        "wash",
        "ffd255",
        flag=7,
    )


def hanging(x, y, z, w, sag, style=0):
    if far:
        return
    state = rgen.getstate()
    rgen.seed(int(x * 730 + z * 79 + y * 12))
    section("Mango leaves")

    def arc(t):
        return V(
            (
                x + w * (t - 0.5),
                y + 0.053 * sin(pi * t),
                z - sag * 4 * t * (1 - t) + 0.013 * sin(t * 3 * pi),
            )
        )

    cord([arc(i / 16) for i in range(17)], 0.011, "rope", 0.91, 4)
    count = round(w / 0.145)
    for i in range(1, count):
        p = arc(i / count)
        if i % 6 == 2 or i % 6 == 3:
            blossom(p, r(0.063, 0.08), "ff7930" if i % 6 == 2 else "ffbc23")
            if i % 6 == 2:
                blossom(p - V((0, 0, 0.091)), 0.068, "e14726")
        else:
            length = r(0.176, 0.303) * (0.92 + 0.18 * cos(i * 3))
            leaf_pair(
                p,
                p + V((r(-0.104, 0.09), r(-0.054, 0.096), -length)),
                length * 0.18,
                pick(["469756", "629d3e", "83a542", "396f44", "b7bd41"]),
            )
    rgen.setstate(state)


def chips(x, y, z, w, n, tint0):
    if far:
        return
    for i in range(n):
        a = x + w * r(-0.5, 0.43)
        Z = z + r(-0.019, 0.006)
        L = r(0.066, 0.34)
        h = r(0.011, 0.038)
        face(
            [
                (a, y, Z),
                (a + 0.34 * L, y, Z - h),
                (a + L, y, Z - 0.15 * h),
                (a + 0.24 * L, y, Z + 0.16 * h),
            ],
            "wash",
            hue(tint0, r(0.87, 1.12)),
            flag=8,
        )


def drops(x, y, z, w, d, n):
    for i in range(n):
        a, b = r(-w, w) + x, r(-d, d) + y
        end = r(0.031, 0.11)
        t = r(-pi, pi)
        u = V((cos(t), sin(t), 0)) * end
        side = V((-u.y, u.x, 0)) * r(0.16, 0.32)
        p = V((a, b, z + r(0.001, 0.005)))
        face(
            [p, p + u * 0.34 + side, p + u + V((0, 0, 0.017)), p + u * 0.63 - side],
            "wash",
            pick(["d34621", "ec8424", "ffd55c", "e3ac46", "c34735"]),
            flag=7,
        )


def accents(xs, Y, H, A, pitch, kind):
    if far:
        return
    state = rgen.getstate()
    rgen.seed(957 + kind)
    section("Flecked edge")
    chips(0, Y + 0.294, 0.255, xs[-1] * 2, round(xs[-1] * 3.2), "f7b862")
    chips(0, Y + 0.16, H - 0.152, xs[-1] * 2, round(xs[-1] * 3.1), "ffd286")
    for i in range(0, len(xs) - 1, 2):
        x = xs[i] + pitch * 0.5
        # Discrete, broken lines of kumkum and turmeric at the veranda edge.
        for j in range(3):
            xx = x + (j - 1) * 0.088
            panel(
                xx,
                Y + 0.317,
                0.127,
                0.034,
                0.081 if j != 1 else 0.109,
                "wash",
                "f9cf77" if j != 1 else "cb351b",
                flag=8,
            )
    if kind in [0, 1, 3, 4, 6]:
        drops(A - 0.54, Y - 0.34, 0.365, 0.49, 0.31, 19)
        hanging(A, Y + 0.106, H - 0.337, pitch * 0.93, 0.35)
    if kind == 1:
        hanging(A + pitch * 2, Y + 0.19, H - 0.26, pitch * 0.94, 0.33)
        hanging(A, -Y - 0.11, H - 0.337, pitch * 0.94, 0.35)
    rgen.setstate(state)
