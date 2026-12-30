"""Split granite with worn arrises, traces of old red oxide and a tidal stain."""


def course(x, y, z, w, d, h, k, parapet=False):
    a, b = w / 2, d / 2
    X, Y = x - a, y - b
    bevel = 0.026 if not far else 0.008
    # The broken corners are cut in from a common face plane.
    nick = [r(0.8, 1.73) * bevel for j in range(4)]

    def row(z, v):
        c, e, f, g = nick
        return [
            (X + c, Y + v, z),
            (X + w - e, Y + v, z),
            (X + w - v, Y + e, z),
            (X + w - v, Y + d - f, z),
            (X + w - f, Y + d - v, z),
            (X + g, Y + d - v, z),
            (X + v, Y + d - g, z),
            (X + v, Y + c, z),
        ]

    A = row(z, 0)
    B = row(z + h - bevel, 0)
    C = row(z + h, bevel * 0.74)
    for j in range(8):
        a = (j + 1) % 8
        face(
            [A[j], A[a], B[a], B[j]],
            "lime",
            hue(k, 0.85 if j % 2 == 0 else 0.74),
            bake=117 if j in [2, 4, 6] and (parapet or j == 4) else 0,
            flag=1,
        )
        face([B[j], B[a], C[a], C[j]], "lime", hue(k, r(1.01, 1.18)), flag=1)

    # The centre and side strips share one UV projection to keep grain continuous.
    for ring, dz, rev in [(C, z + h, False), (A, z, True)]:
        pts = ring[:]
        if rev:
            pts.reverse()
        idx = [(0, 1, 4, 5), (1, 2, 3, 4), (5, 6, 7, 0)]
        for group in idx:
            q = [pts[i] for i in group]
            uv = [(0.13 + 0.56 * (a - X) / w, 0.1 + 0.31 * (b - Y) / d) for a, b, c in q]
            face(
                q,
                "lime",
                hue(k, 0.59 if rev else 1.07),
                uv,
                bake=124 if group == idx[0] and not rev else 0,
                flag=1,
            )
    if far:
        return
    # Scumbled lines on the lip. Upper courses retain the red pigment.
    if parapet and h > 1:
        color = hue("a9482f", r(0.85, 1.07))
        for sign in [-1, 1]:
            xx = x + sign * w * 0.501
            coord = [
                (xx, y + dy * d, z + h + s)
                for dy, s in [(-0.4, -0.13), (0.4, -0.13), (0.4, -0.068), (-0.4, -0.058)]
            ]
            face(coord, "wash", color, flag=8)
    for j in range(4 if not parapet else 2):
        xx = x + r(-0.39, 0.39) * w
        yy = y + r(0.14, 0.37) * d
        zz = z + h + 0.0016 + r(0.0001, 0.0006)
        v = min(r(0.06, 0.31), x + w * 0.41 - xx)
        face(
            [
                (xx, yy, zz),
                (xx + v * 0.31, yy - 0.017, zz),
                (xx + v, yy - 0.008, zz),
                (xx + v * 0.26, yy + 0.01, zz),
            ],
            "wash",
            pick(["ecc385", "a4977e", "fae0b1"]) if h > 1 else pick(["9dab72", "748966", "b2be82"]),
            flag=8,
        )


for i in range(10):
    top = 1.328 - 0.157 * i
    for j in range(4):
        course(-0.15 + 1.47 * (j - 1.5), 2.323 + i * 0.446, -0.43, 1.46, 0.443, top + 0.43, "c4ab8a")
    for j in [-1, 1]:
        course(
            -0.15 + 3.17 * j,
            2.323 + i * 0.446,
            -0.447,
            0.453,
            0.444,
            max(0.34, 1.513 - 0.159 * i) + 0.447,
            "918b79",
            True,
        )
