"""Study only. Broken reflections and a handful of floating lotuses."""

random_pool = Random(784)
rand = random_pool.uniform


def reflection(x, y, L, w, c):
    z = 0.009 + rand(0.0002, 0.0012)
    p = V((x, y, z))
    a = V((L, rand(-0.015, 0.015), 0))
    t = V((0, w, 0))
    mark([p - a, p + t, p + a * 0.33 + t * 0.76, p + a, p - t], c)


for basin in [
    (-20, 6, 5.8, 2.8),
    (-13.2, 9.4, 1.72, 3.37),
    (-3, 9.2, 4, 3),
    (5.2, 6.6, 1.6, 2.6),
    (22, 7, 6, 3.8),
]:
    x, y, w, d = basin
    for k in range(15):
        u, v = x + rand(-w, w), y + rand(-d, d)
        col = hue0(
            random_pool.choice(["5d9c8c", "2f6e67", "2f695f", "b1cf9b", "ffe19b", "8eb29a", "4b9692"])
        )
        for j in range(5):
            reflection(
                u + rand(-0.22, 0.22),
                v + rand(-0.14, 0.14),
                rand(0.081, 0.48),
                rand(0.004, 0.023),
                col * rand(0.61, 1.03),
            )


def pad(x, y, R):
    start = V((x, y, 0.019))
    a = rand(-3, 3)
    k = hue0(random_pool.choice(["4b8237", "7f9644", "409369", "518438", "3f7046", "3e7652"]))
    c = k * rand(0.63, 0.94)

    def tip(i):
        t = a + i * 0.392
        return start + V((cos(t) * R, sin(t) * R, rand(0, 0.019)))

    p = tip(0)
    for j in range(1, 16):
        q = tip(j)
        mark([start, p, q], [c * 0.72, c, c * rand(0.93, 1.31)])
        mid = p.lerp(q, 0.18) + up * 0.001
        tapered(start + up * 0.003, mid, (q - p) * 0.061, warm(k, 0.19))
        p = q
    for i in range(3):
        reflection(
            x + rand(-0.18, 0.18),
            y + R + rand(0.01, 0.085),
            R * rand(0.22, 0.91),
            0.011,
            hue0("315944"),
        )


def lotus(x, y, size):
    origin = V((x, y, 0.035))
    for i in range(23):
        a = i * 2.4
        mid = V((cos(a), sin(a), 0))
        side = V((-mid.y, mid.x, 0))
        t = i / 23
        length = size * rand(0.82, 1.1)
        h = 0.46 + 0.79 * t
        radius = 1 - 0.79 * t
        top = origin + length * (mid * radius + up * h)
        m = origin + length * (mid * 0.75 * radius + up * h * 0.44)
        width = side * length * (0.29 - 0.16 * t)
        root = hue0("b53453")
        half = blend(hue0("de4a75"), hue0("ffb36a"), t)
        light = blend(hue0("ff8096"), hue0("fff4bc"), rand(0.12, 0.87))
        for sign in [-1, 1]:
            mark([origin, m + sign * width, m + mid * length * 0.13], [root, half, light])
            mark([m + sign * width, m + mid * length * 0.13, top], [half, light, light * 1.07])


for x, y, size, count in [
    (-17.4, 9.7, 0.21, 11),
    (-13.2, 9.2, 0.145, 9),
    (-4.27, 8.31, 0.19, 14),
    (-2, 6.95, 0.127, 6),
    (4.3, 5.9, 0.174, 11),
    (6.53, 10.6, 0.215, 10),
    (18.6, 4.77, 0.16, 9),
    (-32, 4.3, 0.19, 7),
]:
    for j in range(count):
        t = j * 2.4
        f = sqrt(j + 1) * size * 1.81
        pad(x + cos(t) * f, y + sin(t) * f * 0.7, size * rand(0.57, 1.21))
    lotus(x, y, size)
    if count > 10:
        lotus(x + size * 3.6, y + 0.43 * size, size * 0.64)
flush("Lotus and reflections • stage")
