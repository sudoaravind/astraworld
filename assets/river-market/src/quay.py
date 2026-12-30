def shade(i):
    unit(
        f"{8 + i:02d} " + ["Panai", "Rice", "Cloth", "Betel and fruit", "Bowls", "Measure"][i],
        842 + i * 32,
        908 - i % 2 * 8,
    )
    m = ["madder", "cotton", "saffron", "madder", "cotton", "saffron"][i]

    # Each stitched sail is tensioned at six points. Eave and ridge share the same tie.
    def top(u, v):
        arch = sin((u - 0.5) * tau * 8.4 / 7.2) ** 2
        return (
            8.4 * u - 4.2,
            5.7 * v - 3,
            3.23
            - 0.65 * v
            - (0.204 + 0.032 * sin(i + v * 2)) * arch
            - (0.265 + 0.064 * sin(i)) * sin(pi * v)
            + 0.061 * sin(u * tau * (6.2 + i * 0.32) + 1.6 * v + i) * (0.48 + arch)
            + 0.083 * sin(u * 13.1 + v * 3.7) * sin(v * pi)
            + 0.024 * sin(16 * v + 31 * u) * arch,
        )

    U = 8 if far else 48
    T = 3 if far else 12
    for j in range(U):
        for b in range(T):
            coords = [((j + a) / U, (b + t) / T) for a, t in q0[::-1]]
            tex = [(((j % (U // 4)) + a) / (U // 4), (b + t) / T) for a, t in q0[::-1]]
            face(
                [top(*p) for p in coords],
                m,
                0.936 + 0.051 * sin(8 * pi * (j + 0.5) / U + i * 0.81) + 0.026 * sin(j * 1.8),
                tex,
                bake=0 if not far else 28,
                flag=2,
            )
        if not far:
            for side in (0, 1):
                p, q = V(top(j / U, side)), V(top((j + 1) / U, side))
                hem = lambda t: V(
                    (
                        0,
                        0.037,
                        0.133
                        + 0.041 * cos(t * 0.27 + i)
                        + (0.084 + 0.055 * sin(i)) * sin(pi * (t % 6) / 6),
                    )
                )
                uv = [((j % 6 + u) / 6, 0.86 + 0.139 * v) for u, v in q0[::-1]]
                pts = [p, q, q - hem(j + 1), p - hem(j)]
                if not side:
                    pts.reverse()
                    uv.reverse()
                face(pts, m, 1, uv, flag=2)
    section("Posts and lashings")
    for v, y, h in [(0, -2.78, 3.23), (1, 2.4, 2.58)]:
        for x in [-3.6, 0, 3.6]:
            rod((x, y, -0.24), (x, y, h - 0.237), 0.117, "teak", 0.82, 8, 0.078)
            if far:
                continue
            band(x, y, 0.025, 0.15, 0.22, "lime", slate)
            band(x, y, h - 0.444, 0.118, 0.133, "rope")
            for j in (1, -1):
                bar((x, y, h - 0.63), (x + 0.48 * j, y, h - 0.292), 0.066, 0.081, "teak", 0.85)
        if not far:
            bar((-4.11, y, h - 0.296), (4.11, y, h - 0.296), 0.078, 0.101, "teak", 0.74)
            for j in (-1, 1):
                xx = 3.97 * j
                cord([(xx, y, h - 0.29), top(0.5 + xx / 8.4, v), (xx - 0.075 * j, y, h - 0.29)], 0.013)
                cord([(xx, y, h - 0.296), (xx, y, h - 0.463)], 0.011)
                turn(
                    xx,
                    y,
                    [(h - 0.61, 0.064), (h - 0.496, 0.027), (h - 0.461, 0.05), (h - 0.442, 0.017)],
                    "wash",
                    ochre if i % 3 == 0 else red,
                    8,
                )
            for xx in [-3.6, 0, 3.6]:
                cord([(xx, y, h - 0.28), top(0.5 + xx / 8.4, v), (xx, y, h - 0.16)], 0.024)
    for x in [-3.6, 0, 3.6]:
        if not far:
            for j in (0, 1):
                y, k, h = (-2.78, 0.48, 3.23) if j == 0 else (2.4, -0.51, 2.58)
                endY = y + k
                bar(
                    (x, y, h - 0.609),
                    (x, endY, top(0.5 + x / 8.4, (endY + 3) / 5.7)[2] - 0.113),
                    0.073,
                    0.082,
                )
        X = 0.5 + x / 8.4
        for j in range(6):
            a, b = [
                V(top(X, (j + t) / 6)) - V((0, 0, 0.121 if j + t not in (0, 6) else 0.258))
                for t in (0, 1)
            ]
            bar(a, b, 0.072, 0.098)
    if far:
        box(-1.74, -0.41, 0, 2.6, 0.88, 0.79, "teak", 0.91)
        box(1.83, 0.47, 0, 2.29, 0.97, 0.8, "teak", 0.86)
        return
    if i in (0, 2, 5):
        hanging(-1.8, 2.409, 2.256, 3.63, 0.238)
    section("Trades")
    a, b = [(0, 4), (2, 3), (1, 1), (3, 2), (5, 0), (4, 2)][i]
    chest(-1.83, -0.49, 0, 2.51, a)
    chest(1.81, 0.46, 0, 2.34, b)
    # Open light between the posts. One fixed screen at the back of each booth.
    side = 1 if i % 2 == 0 else -1
    for j in range(3):
        box(side * 1.79, -2.716, 0.37 + j * 0.77, 3.54, 0.094, 0.096, "teak", 0.92)
    for j in range(12):
        X = side * (0.26 + j * 0.279)
        box(X, -2.732, -0.042, 0.135, 0.053, 2.17, "teak", r(0.8, 1.27))
    for j in [-1, 1]:
        x = side * 1.79 + j * 0.49
        bar((x - 0.451, -2.561, 1.927), (x + 0.451, -2.561, 1.927), 0.251, 0.079)
        drape(
            x,
            -2.428,
            1.948,
            0.83,
            [1.31, 1.63][j > 0],
            m if j == -1 else ["cotton", "lagoon", "madder"][i % 3],
        )
    if i in (1, 5):
        weighing(-1.76, 0.435, 1.28)

        bar((-3.62, 0.435, 2.22), (0, 0.435, 2.22), 0.061)
        for X in [-3.6, 0]:
            cord([(X, 0.435, 2.22), (X, 0.435, top(0.5 + X / 8.4, 3.435 / 5.7)[2] - 0.093)], 0.022)
    elif i in (2, 4):
        for j in range(3):
            jar(-3.11 + 0.49 * j, -1.73, 0, 0.56 + 0.13 * j, j)
    else:
        display(-1.92, 1.52, 0, 2)
    for j in range(2):
        basket(2.25 + 0.81 * j, -1.6, 0, 0.37, j, 1.29, j == 0)
    if i in (0, 3):
        # A hanging trade cloth on the inside of one bay.
        bar((0.02, 2.39, 2.163), (3.61, 2.39, 2.163), 0.107)
        drape(2.82, 2.309, 2.203, 0.95, 0.97, "heron")


for i in range(6):
    shade(i)
unit("14 Wharf", 938, 938, 0, 0)


def piling(x, y, high):
    rod((x, y, -0.47), (x, y, high), 0.192, "teak", 0.71, 10, 0.164, True, 1)
    if far:
        return
    for z in [1.08, high - 0.21]:
        band(x, y, z, 0.192, 0.093, "rope")
        if z > 1.3:
            band(x, y, z + 0.091, 0.189, 0.048, "rope")
    rod((x, y, high), (x, y, high + 0.017), 0.15, "lime", "a4724f", 10)


def deck(x, y, w, d, id):
    section(id)
    long = id == "Quay"
    W, D = (w, d) if long else (d, w)

    def pt(a, b, z):
        return (x + a, y + b, z) if long else (x + b, y + a, z)

    for j in [-1, 0, 1]:
        bar(
            pt(-W * 0.5, j * D * 0.404, 1.123),
            pt(W * 0.5, j * D * 0.404, 1.123),
            0.238,
            0.208,
            "teak",
            0.62,
            1,
        )
    N = round(W / 0.32) if not far else 1
    for i in range(N):
        X, Y, Z = pt(W * ((i + 0.5) / N - 0.5), 0, 1.216)
        a = W / N - 0.01
        b = D - r(0, 0.043)
        box(
            X,
            Y,
            Z,
            a if long else b,
            b if long else a,
            0.114,
            "teak",
            hue("efd4c3", r(0.79, 1.07)),
            -49,
        )
        if not far:
            rng = Random(9371 + i * 151 + int(x))
            # Pale broken knife marks run with the timber, clustered at the nail line.
            for j in range(3 if -26 < X < -20 else 1):
                sh = rng.uniform(-a * 0.42, a * 0.42)
                edge = rng.choice([-1, 1])
                mid = edge * b * rng.uniform(0.23, 0.39)
                length = rng.uniform(0.093, 0.36)
                width = rng.uniform(0.008, 0.022)

                def tip(t, v):
                    return (
                        (X + sh + v, Y + mid + t, 1.3316)
                        if long
                        else (X + mid + t, Y + sh + v, 1.3316)
                    )

                face(
                    [
                        tip(-length, 0),
                        tip(length * 0.19, width),
                        tip(length, 0),
                        tip(-length * 0.3, -width * 0.38),
                    ],
                    "wash",
                    rng.choice(["b79069", "a5835c", "764739", "cd9254"]),
                    flag=9,
                )
        if not far and i % 2 == 0:
            for j in (-1, 1):
                px, py, z = pt(W * ((i + 0.5) / N - 0.5), j * D * 0.398, 1.333)
                plank(px, py, z, 0.038, 0.038, "wash", "463435")
    N = 17 if long else 2
    for i in range(N + 1):
        a = (W - 0.68) * (i / N - 0.5)
        if long and any(
            abs(a - X) < w * 0.5 + 0.21
            for X, w in [(-10.5, 5.1), (10.5, 4.5), (33.3, 4.8), (-0.15, 6.6)]
        ):
            continue
        for side in (-1, 1):
            X, Y, _ = pt(a, side * (D / 2 - 0.29), 0)
            piling(X, Y, 1.73)
            if not far and side == 1 and i % 3 == 0:
                coil(X + (0.65 if i == 0 and long else -0.65), Y - 0.38 * side, 1.33, 0.40)
        bar(pt(a, -D * 0.49, 0.937), pt(a, D * 0.49, 0.937), 0.255, 0.184, "teak", 0.81, 1)
        if not far:
            for j in [-1, 1]:
                bar(
                    pt(a, j * (D / 2 - 0.29), 0.22),
                    pt(a, j * (D / 2 - 1.04), 1.058),
                    0.14,
                    0.16,
                    "teak",
                    0.85,
                    1,
                )


deck(0, 0, 75.9, 4.2, "Quay")
for i, (u, v, w, d) in enumerate([(903, 959, 17, 36), (973, 947, 15, 34), (1049, 943, 16, 37)]):
    end = (v + d / 2 - 938) * 0.3
    deck((u - 938) * 0.3, (2.1 + end) / 2, w * 0.3, end - 2.1, "Jetty " + str(i + 1))
section("Landing")
read("steps.py")
if not far:
    section("Cargo")
    for i in (-1, 0, 1):
        jar(-22.4 + i * 0.82, -0.98, 1.33, 0.81 + 0.1 * i, i + 1)
    display(19.12, -0.79, 1.33, 2)
    coil(-7.28, 1.25, 1.33, 0.47)
    coil(9.44, 4.15, 1.33, 0.38)
    drops(-22.32, -0.75, 1.33, 1.36, 0.82, 22)
    drops(-2.36, 2.32, 1.328, 0.61, 0.23, 21)
    drops(-2.25, 3.21, 1.014, 0.67, 0.19, 13)
    drops(0.93, 2.8, 1.171, 0.43, 0.18, 9)

# The overlapping portion uses the main deck. Carry the two longer landward
# ends back to their layout coordinates without laying coplanar boards.
state = rgen.getstate()
for i, (u, v, w, d) in enumerate([(973, 947, 15, 34), (1049, 943, 16, 37)], start=2):
    section("Jetty " + str(i))
    x = (u - 938) * 0.3
    depth = (931 - (v - d / 2)) * 0.3
    n = 1 if far else round(depth / 0.32)
    for j in range(n):
        y = -2.1 - (j + 0.5) * depth / n
        box(x, y, 1.216, 0.3 * w, depth / n - 0.008, 0.114, "teak", hue("efd4c3", r(0.79, 1.07)), -49)
    for sign in (-1, 0, 1):
        box(x + 0.3 * w * sign * 0.404, -2.1 - depth / 2, 1.03, 0.234, depth, 0.192, "teak", 0.69)
rgen.setstate(state)
