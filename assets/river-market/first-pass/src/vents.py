def vent(x, D, H, R, span, accent):
    # A gabled hood over a timber vent. Its back and cheeks die into the tiled slope.
    y = D * 0.33
    z = H + R * 0.34 - 0.091
    rise = 0.55 * span
    for j in [-1, 1]:
        p = V((x + span * j, y, z + 0.14))
        a = V((x, y, z + rise + 0.15))
        back = V((0, -1.64 * span, 0))
        corners = [p, p + back, a + back, a]
        if j < 0:
            corners.reverse()
        uv = [(0, 0.42), (0.74, 0.42), (0.74, 0.99), (0, 0.99)]
        if j < 0:
            uv.reverse()
        face(corners, "tiles", 1, uv)
        bar(a, p, 0.131, 0.138, "teak", 0.71)
        bar(a + V((0, 0.066, 0.029)), p + V((0, 0.066, 0.029)), 0.037, 0.044, "wash", ochre)
        bar(p, p + back, 0.116, 0.143, "teak", 0.71)
        face([p, p + back, p + V((0, 0, -0.181))], "teak", 0.87)
    bar((x - span, y, z + 0.045), (x + span, y, z + 0.045), 0.158, 0.13, "teak", 0.83)
    face(
        [
            (x - span, y - 0.089, z + 0.033),
            (x, y - 0.089, z + rise + 0.151),
            (x + span, y - 0.089, z + 0.033),
        ],
        "teak",
        0.21,
    )
    rod(
        (x, y + 0.091, z + rise + 0.149),
        (x, y - 1.63 * span, z + rise + 0.149),
        0.089,
        "wash",
        "de6238",
        7,
    )
    if far:
        return
    for i in [-4, -3, -2, -1, 0, 1, 2, 3, 4]:
        d = i * 0.16 * span
        bar(
            (x + d, y - 0.03, z + 0.08),
            (x + d, y - 0.03, z + rise * (1 - abs(i) * 0.16) + 0.075),
            0.049,
            0.079,
            "teak",
            1.2,
        )
    rod((x, y, z + rise * 0.55), (x, y + 0.115, z + rise * 0.55), 0.155 * span, "wash", accent, 14)
    rod((x, y + 0.115, z + rise * 0.55), (x, y + 0.14, z + rise * 0.55), 0.09 * span, "wash", gold, 9)


def lamp(x, y, h):
    cord([(x, y, h), (x, y, h - 0.82)], 0.011, "wash", ochre)
    turn(
        x,
        y,
        [(h - 0.89, 0.025), (h - 0.81, 0.036), (h - 0.79, 0.073), (h - 0.76, 0.026)],
        "wash",
        gold,
        10,
    )
    turn(
        x,
        y,
        [
            (h - 1.03, 0),
            (h - 0.94, 0.068),
            (h - 0.91, 0.153),
            (h - 0.857, 0.201),
            (h - 0.846, 0.193),
            (h - 0.90, 0.087),
            (h - 0.891, 0),
        ],
        "wash",
        gold,
        14,
    )
    for i in range(5):
        u = i * tau / 5
        X = x + 0.165 * cos(u)
        Y = y + 0.165 * sin(u)
        turn(X, Y, [(h - 0.875, 0.018), (h - 0.844, 0.027), (h - 0.782, 0)], "wash", "ffe68d", 6, 4)
