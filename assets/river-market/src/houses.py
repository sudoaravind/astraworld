def canopy(W, D, H, R, clay, hall):
    section("Tilework")
    w, d = W / 2, D / 2
    end = w - d * 0.85
    for j in [-1, 1]:
        for hip in [0, 1]:
            L = d if hip else w
            N = max(1, round(L * 2 / 2.87))
            T = max(1, round(hypot(R, d) / 3.2))

            def p(t, v):
                g = (0 if hip else end) * (1 - v) + L * v
                h = H + R * (1 - v) - 0.172 * sin(pi * v)
                return (j * (end + (w - end) * v), g * t, h) if hip else (g * t, j * d * v, h)

            steps = 1 if far else 3
            for u in range(N * steps):
                for b in range(T):
                    for v in range(4):
                        uv = [(((u % steps) + i) / steps, (k + v) / 4) for i, k in q0]
                        pts = [p(-1 + 2 * (u // steps + i) / N, (b + k) / T) for i, k in uv]
                        if (j == 1) != hip:
                            uv.reverse()
                            pts.reverse()
                        if hip and b == 0 and v == 0:
                            i = next(a for a in range(4) if pts[a] == pts[(a + 1) % 4])
                            del pts[i]
                            del uv[i]
                        face(
                            pts,
                            "tiles",
                            hue(clay, r(0.96, 1.045)),
                            uv,
                            bake=(0 if len(pts) == 3 else (67 if hall else 49)),
                        )
            # Deep edge beam and an individually stepped lip.
            A, B = V(p(-1, 1)), V(p(1, 1))
            offset = V((j * 0.09, 0, 0.121) if hip else (0, j * 0.09, 0.121))
            bar(A - offset, B - offset, 0.17, 0.228, "teak", 0.78)
            if not far:
                bar(A - offset * 0.67, B - offset * 0.67, 0.16, 0.051, "wash", ochre)
                count = round(2 * L / 0.241)
                for i in range(count):
                    a, b = V(p(2 * i / count - 1, 1)), V(p(2 * (i + 1) / count - 1, 1))
                    e = V((0, 0, -r(0.056, 0.087)))
                    pts = [a, b, b + e, a + e]
                    if (j == 1) != hip:
                        pts.reverse()
                    face(
                        pts, "wash", hue(pick(["d45131", "ec7241", "cc4929", "ff9460"]), r(0.86, 1.19))
                    )
                    # Return to the fascia, leaving the line of air along the eaves.
                    face([a + e, b + e, b - offset, a - offset], "teak", 0.48)
                for i in range(round(L * 2 / 0.47)):
                    t = (i + 0.5) / round(L * 2 / 0.47) * 2 - 1
                    a = V(p(t, 1)) - V((0, 0, 0.179))
                    b = V(p(t, 0.63)) - V((0, 0, 0.15))
                    bar(a, b, 0.122, 0.167, "teak", r(0.68, 1.1))
                    rod(
                        a,
                        a + (a - b).normalized() * 0.048,
                        0.065,
                        "wash",
                        pick([red, ochre, "c16231"]),
                        6,
                        0.054,
                    )
                bar(
                    V(p(-1, 0.636)) - V((0, 0, 0.22)),
                    V(p(1, 0.636)) - V((0, 0, 0.22)),
                    0.164,
                    0.19,
                    "teak",
                    0.56,
                )
            for b in range(8):
                pts = [V(p(2 * i - 1, (k + b) * 0.125)) - V((0, 0, 0.094)) for i, k in q0]
                if (j == -1) != hip:
                    pts.reverse()
                face(pts, "teak", 0.39)
        for k in [-1, 1]:
            a = V((j * end, 0, H + R + 0.025))
            b = V((j * w, k * d, H + 0.012))
            N = 4 if far else round((a - b).length / 0.5)

            def along(t):
                return a.lerp(b, t) - V((0, 0, 0.172 * sin(t * pi)))

            for i in range(N):
                rod(
                    along(i / N),
                    along((i + 1) / N),
                    0.144,
                    "wash",
                    hue("f08b47", r(0.82, 1.11)),
                    7,
                    0.123,
                    False,
                )
            rod(b, b + (b - a).normalized() * 0.052, 0.129, "wash", "e2653d", 8, 0.095)
            if not far:
                rod(b, b + (b - a).normalized() * 0.073, 0.057, "wash", gold, 8, 0.043)
        if not far:
            turn(
                j * end,
                0,
                [
                    (H + R + 0.09, 0.12),
                    (H + R + 0.23, 0.157),
                    (H + R + 0.31, 0.098),
                    (H + R + 0.34, 0.14),
                    (H + R + 0.51, 0.03),
                    (H + R + 0.52, 0),
                ],
                "wash",
                "d06031",
                10,
            )
    bar((-end, 0, H + R + 0.015), (end, 0, H + R + 0.015), 0.32, 0.145, "wash", "bd4428")
    rod((-end - 0.11, 0, H + R + 0.101), (end + 0.11, 0, H + R + 0.101), 0.135, "wash", "ff994a", 9)
    if not far:
        for i in range(round(2 * end / 0.51)):
            x = -end + 0.25 + i * 0.51
            rod(
                (x - 0.025, 0, H + R + 0.102),
                (x + 0.025, 0, H + R + 0.102),
                0.146,
                "wash",
                "d65732",
                9,
                None,
                False,
            )


def pier(x, y, H, accent, hall=False):
    t = 1.18 if hall else 1
    box(x, y, 0.36, 0.47 * t, 0.47 * t, 0.19, "lime", slate)
    box(x, y, 0.55, 0.385 * t, 0.385 * t, 0.173, "lime", "c69e79")
    if far:
        box(x, y, 0.68, 0.23 * t, 0.23 * t, H - 0.78, "teak", 0.7)
        box(x, y, H - 0.42, 0.59, 0.37, 0.21, "wash", accent)
        return
    turn(
        x,
        y,
        [
            (0.71, 0.204 * t),
            (0.79, 0.196 * t),
            (0.85, 0.162 * t),
            (1, 0.146 * t),
            (H - 0.71, 0.113 * t),
            (H - 0.62, 0.172 * t),
            (H - 0.51, 0.172 * t),
        ],
        "teak",
        0.85,
        10,
    )
    for z, R, h, col in [
        (0.71, 0.22, 0.049, ink),
        (0.805, 0.195, 0.072, accent),
        (0.895, 0.17, 0.031, ochre),
        (H - 0.72, 0.146, 0.035, gold),
        (H - 0.65, 0.197, 0.073, accent),
        (H - 0.575, 0.21, 0.064, ochre),
    ]:
        band(x, y, z, R * t, h, "wash", col)
    box(x, y, H - 0.51, 0.443 * t, 0.41 * t, 0.118, "teak", 0.69)
    box(x, y, H - 0.4, 0.512 * t, 0.456 * t, 0.06, "wash", ochre)
    box(x, y, H - 0.35, 0.67 * t, 0.39 * t, 0.157, "teak", 0.97)
    # Stepped corbel, tenon and painted roundel.
    for i in [-1, 1]:
        bar(
            (x + i * 0.145 * t, y, H - 0.445),
            (x + i * 0.59 * t, y, H - 0.156),
            0.196,
            0.138,
            "teak",
            0.76,
        )
        box(x + i * 0.51 * t, y, H - 0.286, 0.19 * t, 0.244, 0.107, "wash", accent)
        rod(
            (x + i * 0.5 * t, y + 0.124, H - 0.235),
            (x + i * 0.5 * t, y + 0.149, H - 0.235),
            0.038,
            "wash",
            ochre,
            7,
        )
    rod((x, y + 0.224, H - 0.42), (x, y + 0.257, H - 0.42), 0.114, "wash", accent, 10)
    rod((x, y + 0.257, H - 0.42), (x, y + 0.285, H - 0.42), 0.062, "wash", gold, 8, flag=4)
    for i in range(8):
        a = tau * i / 8
        X = x + 0.084 * cos(a)
        Z = H - 0.42 + 0.084 * sin(a)
        face(
            [
                (X + 0.023 * cos(a + b), y + 0.261, Z + 0.023 * sin(a + b))
                for b in [0, pi / 2, pi, 1.5 * pi]
            ],
            "wash",
            gold,
            flag=4,
        )


def recess(x, y, w, h, m, accent, style):
    # A shallow reveal, fitting between the storeroom wall and the selling floor.
    box(x, y, 0.36, w, 0.16, h, "teak", 0.27)
    if far:
        return
    for i in [-1, 1]:
        box(x + i * w * 0.491, y + 0.096, 0.36, 0.137, 0.18, h, "teak", 0.79)
        box(x + i * w * 0.428, y + 0.133, 0.48, 0.034, 0.11, h - 0.12, "wash", "ca6834")
    box(x, y + 0.16, h + 0.25, w + 0.193, 0.195, 0.119, "teak", 1)
    box(x, y + 0.12, 0.36, w + 0.17, 0.261, 0.124, "lime", "be8163")
    if style == 0:
        for i in range(8):
            X = x + w * 0.81 * ((i + 0.5) / 8 - 0.5)
            box(X, y + 0.109, 0.48, w * 0.81 / 8 - 0.011, 0.081, h - 0.259, "teak", r(0.49, 0.92))
        for s in [-1, 1]:
            for j in [0.71, 1.82]:
                box(x + s * w * 0.21, y + 0.17, j, w * 0.39, 0.078, 0.115, "teak", 0.91)
                for i in [-1, 1]:
                    X = x + s * w * 0.21 + i * w * 0.14
                    rod((X, y + 0.21, j + 0.054), (X, y + 0.24, j + 0.054), 0.031, "wash", gold, 8)
            X = x + s * 0.129
            rod((X, y + 0.15, 1.46), (X, y + 0.219, 1.46), 0.051, "wash", gold)
            cord(
                [
                    (X + 0.08 * cos(i * pi / 8), y + 0.227, 1.382 + 0.08 * sin(i * pi / 8))
                    for i in range(17)
                ],
                0.014,
                "wash",
                ochre,
            )
    elif style == 1:
        for j in range(10):
            box(x, y + 0.124, 0.59 + j * (h - 0.32) / 10, w * 0.83, 0.161, 0.086, "teak", r(0.8, 1.19))
        for j in [-1, 0, 1]:
            box(x + j * w * 0.27, y + 0.204, 0.48, 0.057, 0.048, h - 0.24, "teak", 0.64)
    else:
        panel(x, y + 0.092, 0.58, min(h - 0.45, w * 0.75), min(h - 0.45, w * 0.75), "heron", 1, flag=4)


def house(id, u, v, W, D, a, H, R, kind):
    unit(id, u, v, a)
    hall = kind == 1
    n = [3, 8, 4, 3, 4, 3, 4][kind]
    cloth = ["saffron", "madder", "cotton", "lagoon", "madder", "cotton", "saffron"][kind]
    accent = [red, blue, red, blue, "8f3532", blue, red][kind]
    clay = [
        (0.93, 0.82, 0.85),
        (1, 0.94, 0.95),
        (0.88, 0.83, 0.9),
        (1.09, 1.11, 0.92),
        (0.96, 0.74, 0.73),
        (0.88, 0.91, 1.05),
        (1, 1, 0.87),
    ][kind]
    tint = ["f6dfa7", "f3d9b3", "ffdfb4", "8bbfb1", "ebb585", "efd399", "f5e8cf"][kind]
    width = W - 1.75
    depth = D - 1.57
    pitch = width / n
    Y = depth / 2
    xs = [-width / 2 + pitch * i for i in range(n + 1)]
    P = 1.1 if hall else max(0.12, Y - 2.46)
    aisle = [1, 2, 1, 1, 2, 1, 1][kind]
    A = xs[aisle] + pitch / 2
    section("Raised shop floor")
    box(0, 0, -0.43, width + 0.5, depth + 0.47, 0.65, "lime", "a07055")
    box(0, 0, 0.206, width + 0.59, depth + 0.54, 0.121, "lime", "cc8659")
    if not far:
        count = ceil(width / 1.45)
        for j in range(count):
            l = (width + 0.55) / count
            box(
                (j + 0.5 - count / 2) * l,
                Y + 0.289,
                -0.07,
                l - 0.015,
                0.048,
                0.307,
                "lime",
                hue("ab684a", r(0.9, 1.13)),
            )
        box(0, Y + 0.286, 0.251, width + 0.57, 0.05, 0.041, "wash", ochre)
    if not far:
        rows = ceil(depth / 0.92)
        count = ceil(width / 1.53)
        for i in range(count):
            for j in range(rows):
                w = (width + 0.59) / count
                d = (depth + 0.54) / rows
                box(
                    (i + 0.5 - count / 2) * w,
                    (j + 0.5 - rows / 2) * d,
                    0.324,
                    w - 0.007,
                    d - 0.007,
                    0.036,
                    "lime",
                    hue("bc9e87", r(0.89, 1.09)),
                    -89 if hall else -38,
                )
    else:
        box(0, 0, 0.32, width + 0.58, depth + 0.53, 0.04, "lime", "cead88")
    for sign in [-1, 1] if hall else [1]:
        for i in range(2):
            box(
                A,
                sign * (Y + 0.404 + i * 0.275),
                -0.17,
                pitch * 0.77 + i * 0.24,
                0.29,
                0.41 - i * 0.12,
                "lime",
                "ce9877",
                54,
            )
        if not far:
            plank(A, sign * (Y - 0.518), 0.363, 1.36, 1.36, "chalk", 0.98)
    canopy(W, D, H, R, clay, hall)
    if hall:
        for dx in (A - pitch, A, A + pitch):
            vent(dx, D, H, R, 1.45 if dx == A else 1.01, accent)
    elif kind in (2, 4, 6):
        for dx in [-1.47, 1.47] if kind == 4 else [0]:
            vent(dx, D, H, R, 1.16, accent)
    section("Arcade")
    for y in [Y, -Y] if hall else [Y]:
        for x in xs:
            pier(x, y, H, accent, hall)
        box(0, y, H - 0.224, width + 0.61, 0.28, 0.275, "teak", 0.82)
        if not far:
            box(0, y, H - 0.157, width + 0.65, 0.31, 0.049, "wash", ochre)
            for i in range(n):
                x = xs[i] + pitch / 2
                box(x, y, H - 0.269, pitch - 0.65, 0.24, 0.087, "teak", 0.65)
                for j in [-1, 1]:
                    for k in range(3):
                        panel(
                            x + j * (0.5 + k * 0.39),
                            y + 0.158,
                            H - 0.142,
                            0.39,
                            0.105,
                            "frieze",
                            1,
                            flag=4,
                        )
        for x in xs:
            if y > 0:
                box(x, 0, H - 0.133, 0.2, 2 * Y + 0.64, 0.14, "teak", 0.74)
                if abs(x) < W / 2 - D * 0.43:
                    for j in [-1, 1]:
                        bar((x, j * Y, H - 0.12), (x, 0, H + R - 0.21), 0.14, 0.186, "teak", 0.75)
                    box(x, 0, H, 0.173, 0.174, R - 0.15, "teak", 0.82)
    section("Lime and joinery")
    boxes = [(xs[0], xs[aisle] - 0.09), (xs[aisle + 1] + 0.09, xs[-1])] if hall else [(xs[0], xs[-1])]
    for lo, hi in boxes:
        # Lime returns with a red oxide plinth. Hall ends are separated by an open passage.
        y0 = -Y + (0.92 if hall else 0.12)
        box(
            (lo + hi) / 2,
            (P + y0) / 2,
            0.362,
            hi - lo,
            P - y0,
            H - 0.28,
            "lime",
            tint,
            62 if hall else 35,
        )
        box((lo + hi) / 2, (P + y0) / 2, 0.36, hi - lo + 0.051, P - y0 + 0.056, 0.35, "lime", "a94231")
        box((lo + hi) / 2, (P + y0) / 2, 0.71, hi - lo + 0.063, P - y0 + 0.068, 0.037, "wash", ochre)
        if not far:
            for j in (-1, 1):
                X = (lo if j < 0 else hi) + j * 0.006
                for y in [P - 0.28, y0 + 0.28]:
                    box(X, y, 0.36, 0.154, 0.186, H - 0.36, "teak", 0.77)
                if hall:
                    for n0 in range(1):
                        Y0 = -1.04 + 2.06 * n0
                        A0 = 1.68
                        for jj in [-1, 1]:
                            box(X, Y0 + jj * 0.867, 0.877, 0.044, 0.052, 1.779, "teak", 1.14)
                            box(X, Y0, 1.75 + jj * 0.867, 0.054, 1.78, 0.049, "wash", ochre)
                        count = 20 if hall and abs(X - A) < 2.5 else 1
                        for ia in range(count):
                            for ib in range(count):
                                uv = [((ia + u) / count, (ib + v) / count) for u, v in q0]
                                face(
                                    [(X, Y0 + (v - 0.5) * A0, 0.91 + (1 - u) * A0) for u, v in uv],
                                    "heron",
                                    1,
                                    [(v if j < 0 else 1 - v, u) for u, v in uv],
                                    flag=4,
                                )
            for j in range(round((hi - lo) / 2.9)):
                X = lo + (j + 0.5) * (hi - lo) / round((hi - lo) / 2.9)
                box(X, y0 - 0.047, 1.02, 1.21, 0.12, 1.13, "teak", 0.3)
                for k in range(6):
                    box(X, y0 - 0.111, 1.09 + k * 0.183, 1.25, 0.109, 0.091, "teak", 1.02)
                box(X, y0 - 0.105, 0.977, 1.39, 0.235, 0.084, "teak", 0.77)
    for i in range(n):
        x = xs[i] + pitch / 2
        if hall and i == aisle:
            continue
        style = (
            0
            if i == aisle or hall and i in (0, 4, 7)
            else (2 if (kind == 4 and i == 0) or (hall and i == 1) else 1)
        )
        recess(x, P + 0.072, pitch * 0.77, min(2.16, H - 0.79), cloth, accent, style)
        if far:
            continue
        section("Merchandise")
        if not hall and i == aisle:
            continue
        y = Y - 0.71
        code = [
            [2, 0, 3],
            [0, 2, 0, 5, 1, 4, 3, 2],
            [1, 0, 1, 5],
            [5, 0, 0],
            [2, 3, 0, 4],
            [0, 1, 4],
            [5, 0, 2, 1],
        ][kind][i]
        if (kind + i) % 4 == 2:
            for j in range(3):
                jar(x - 0.68 + j * 0.675, y + 0.15, 0.36, [0.69, 0.95, 0.6][j], [3, 0, 2][j])
        elif i % 3 == 1 or code in [1, 5]:
            chest(x, y, 0.36, min(2.2, pitch * 0.77), code)
        else:
            display(x, y, 0.36, code)
        if (i == n - 1 and kind in (0, 1, 4, 5)) or kind == 2 and i == 0 or hall and i in [0, 3, 5]:
            bar((x - 0.97, Y - 0.11, H - 0.38), (x + 0.97, Y - 0.11, H - 0.38), 0.057, 0.057)
            for side in [-1, 1]:
                cord([(x + side * 0.85, Y - 0.11, H - 0.38), (x + side * 0.85, Y, H - 0.105)])
            drape(x - 0.31, Y - 0.11, H - 0.368, 0.82, 1.23, cloth)
            drape(
                x + 0.35, Y - 0.11, H - 0.368, 0.44, 0.96, "cotton" if cloth != "cotton" else "madder"
            )
        if hall and i == 1:
            weighing(x + 0.16, Y + 0.08, H - 1.131)
        section("Lime and joinery")
    if hall:
        for side in (-1, 1):
            box(A + side * pitch * 0.5, -0.99, H - 0.27, 0.15, 6.7, 0.31, "teak", 0.8)
            if not far:
                for y in (-1.96, 0.32):
                    pier(A + side * (pitch * 0.5 - 0.11), y, H, accent)
        if not far:
            for j in [-1, 1]:
                bar(
                    (A - 1.64, j * (Y + 0.212), H - 0.174),
                    (A + 1.64, j * (Y + 0.212), H - 0.174),
                    0.178,
                    0.071,
                )
                for i in (-1, 0, 1):
                    drape(
                        A + i * 1.012,
                        j * (Y + 0.297),
                        H - 0.154,
                        0.951,
                        0.47 if i == 0 else 0.314,
                        "saffron" if i == 0 else "madder",
                    )
                for i in [-1, 1]:
                    lamp(A + i * 1.24, j * (Y - 0.095), H - 0.15)
    if not far and kind == 2:
        bar((xs[2] + 0.1, Y + 0.21, H - 0.175), (xs[3] - 0.12, Y + 0.21, H - 0.175), 0.16, 0.062)
        for i in range(4):
            drape(
                xs[2] + 0.44 + i * 0.713,
                Y + 0.279,
                H - 0.154,
                0.681,
                1.56 + 0.21 * sin(i * 3.87),
                ["lagoon", "madder", "saffron", "cotton"][i],
            )
    if not far and kind in (0, 4, 6):
        for x in xs[1:-1]:
            lamp(x + 0.37, Y - 0.06, H - 0.115)
    if not far and kind in (3, 5, 6):
        for i in [0, n - 1] if kind != 5 else [0]:
            x = xs[i] + pitch / 2
            bar(
                (x - pitch * 0.5, Y + 0.08, H - 0.32),
                (x + pitch * 0.5, Y + 0.08, H - 0.32),
                0.07,
                0.08,
            )
            for j in range(8):
                box(x, Y + 0.08, H - 0.41 - j * 0.071, pitch - 0.35, 0.064, 0.057, "reed", 0.95)
            for j in (-1, 1):
                cord(
                    [
                        (x + j * pitch * 0.34, Y + 0.14, H - 0.215),
                        (x + j * pitch * 0.34, Y + 0.14, H - 0.97),
                        (x + j * pitch * 0.34, Y + 0.032, H - 0.97),
                        (x + j * pitch * 0.34, Y + 0.032, H - 0.26),
                    ],
                    0.014,
                )

    accents(xs, Y, H, A, pitch, kind)
    scarf(id, W, D, H)


sites = [
    ("01 Paddy", 790, 922, 34, 21, 0.29),
    ("02 Egret hall", 873, 859, 98, 32, -0.07),
    ("03 Cotton", 956, 850, 46, 23, 0.24),
    ("04 Celadon", 1028, 828, 40, 26, 0.4),
    ("05 Pepper", 1073, 854, 49, 28, 0.66),
    ("06 Oil", 1110, 883, 35, 25, 0.19),
    ("07 Chandlery", 1150, 902, 47, 26, -0.13),
]
for ix, (id, u, v, w, d, a) in enumerate(sites):
    house(
        id,
        u,
        v,
        w * 0.3,
        d * 0.3,
        a,
        2.92 + ((ix + 13) % 4) * 0.26 + (0.68 if ix == 6 else 0),
        d * 0.092,
        ix,
    )
