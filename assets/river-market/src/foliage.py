"""Planting at the rear and either end of the studio. All excluded from the assets.
Broad blades, torn tips and separate strokes of reflected colour.
"""


def hue0(c):
    return V(hue(c))


def blend(a, b, t):
    return a.lerp(b, max(0, min(1, t)))


def warm(q, f):
    return blend(q, hue0("efdb72"), f)


pencil = []
faces = []
colors = []


def mark(vertices, c):
    ix = len(pencil)
    pencil.extend(vertices)
    faces.append(tuple(range(ix, ix + len(vertices))))
    if isinstance(c, list):
        colors.extend(c)
    else:
        colors.extend([c] * len(vertices))


def tapered(a, b, side, c):
    v = b - a
    mark([a, a + v * 0.31 + side, b, a + v * 0.62 - side * 0.48], c)


def flush(name):
    m, nt, out = blank(name)
    tint = node(nt, "VertexColor", -385, 134)
    tint.layer_name = "Field"
    em = node(nt, "Emission", -125, 134)
    nt.links.new(tint.outputs[0], em.inputs[0])
    nt.links.new(em.outputs[0], out.inputs[0])
    obj = canvas(name, pencil, faces, m)
    db = obj.data.color_attributes.new(name="Field", type="FLOAT_COLOR", domain="POINT")
    rgb = np.clip(np.array(colors, dtype="f"), 0, 1) ** 2.23
    db.data.foreach_set("color", np.column_stack([rgb, np.ones(len(rgb), "f")]).ravel())
    pencil.clear()
    faces.clear()
    colors.clear()


up = V((0, 0, 1))


def spray(x, y, h, size, light=1, amount=10):
    start = V((x, y, h))
    for j in range(amount):
        a = j * 2.399 + size * 7
        d = V((cos(a), sin(a), 0))
        u = V((-d.y, d.x, r(-0.43, 0.43)))
        l = size * r(0.66, 1.21)
        prominence = 1 - j / amount
        reach = 0.49 + 0.61 * (1 - prominence)
        lift = 1.36 * prominence + 0.72
        concave = 0.98 - 0.29 * prominence
        width = l * r(0.072, 0.156)
        sun = (0.45 - 0.35 * d.x + 0.18 * d.y) * r(0.9, 1.21)
        color = blend(hue0("075052"), hue0("d1d343"), sun * light)

        def blade(t):
            return start + d * (l * t * reach) + up * l * t * (lift - concave * t)

        def edge(t, side):
            return blade(t) + ((u * side - up * 0.32 + d * 0.42) * width * sin(t * pi) ** 0.64)

        def value(t, side):
            shade = blend(hue0("0c282d"), color, t**0.73)
            return shade * (0.9 + 0.17 * side)

        # Two halves with a midrib and a fringe of broken marks
        for side in (-1, 1):
            n = 9
            for i in range(n):
                t = i / n
                a, b = blade(t), blade((i + 1) / n)
                p, q = edge(t, side), edge((i + 1) / n, side)
                if r(0, 1) < 0.16 and i > 3:
                    p = p.lerp(a, 0.56)
                k = value(t, side) * r(0.88, 1.08)
                mark([a, b, q, p], [k * 0.96, k * 1.07, k * 1.11, k])
                if i >= 2 and i < n - 1:
                    v = q - b
                    pos = a.lerp(b, r(0.1, 0.84)) + up * 0.009
                    mark(
                        [
                            pos,
                            pos + v * 0.63 + (b - a) * 0.22,
                            pos + v * 0.91 + (b - a) * 0.54,
                            pos + v * 0.43 + (b - a) * 0.22,
                        ],
                        warm(k, r(0.04, 0.36) * light),
                    )
            tapered(
                blade(0.52) + up * 0.014,
                blade(0.86) + up * 0.014,
                u * width * 0.024,
                warm(color, 0.11 * light),
            )


def palm(x, y, height, lean, lit):
    base = V((x, y, 1.17))

    def pos(t):
        return base + V((lean * t * (2 - t), sin(pi * t) * height * 0.06, height * t))

    for i in range(37):
        T = i / 37
        A, B = pos(T), pos(T + 1 / 37)
        R = (0.027 - 0.013 * T) * height
        for j in range(8):
            a, b = tau * j / 8, tau * (j + 1) / 8
            m, n = V((cos(a), sin(a), 0)) * R, V((cos(b), sin(b), 0)) * R
            light = sat0((-0.6 * cos(a) + 0.62 * sin(a) + 0.4) * T)
            color = blend(hue0("112e30"), hue0("996c47"), light * lit) * r(0.76, 1.19)
            mark(
                [A + m, A + n, B + n * 1.019, B + m * 1.019],
                [color * 0.8, color * 0.79, color, color * 1.1],
            )
    origin = pos(1)
    for j in range(22):
        a = 2.4 * j + x
        f = j / 22
        length = height * r(0.31, 0.53) * (0.59 + 0.55 * sin(f * pi))
        d = V((cos(a), sin(a), 0))
        u = V((-d.y, d.x, 0.14 * cos(a * 3)))
        slope = 1.04 - 1.99 * f + r(-0.25, 0.23)

        def front(t):
            return origin + d * (length * t) + up * length * t * (slope + 0.7 - 0.96 * t)

        k = blend(hue0("102f33"), hue0("b1b847"), lit * (1 - f) * (0.5 - 0.49 * d.x + 0.17 * d.y))
        for i in range(24):
            t = i / 24
            A, B = front(t), front(t + 1 / 24)
            width = (1 - t) * 0.04 * length
            mark([A - width * u, B - u * width, B + width * u, A + u * width], k)
            for side in (-1, 1):
                if i == 0 or r(0, 1) < 0.045:
                    continue
                w = length * (0.06 + 0.15 * sin(pi * t) ** 0.55) * r(0.74, 1.13)
                C = A + (u * side + d * r(0.29, 0.64) - up * (0.84 + f * 0.16)) * w
                center = A.lerp(C, 0.42) + up * w * 0.149
                v = (B - A) * r(0.58, 1.31)
                col = k * r(0.79, 1.15)
                mark([A, A + v, center + 0.71 * v, center - v * 0.15], col)
                mark([center + v * 0.71, C, center - v * 0.15], [col, col * 1.31, col * 0.95])
                if r(0, 1) < 0.34:
                    tapered(
                        A + up * 0.012,
                        center + 0.31 * v + up * 0.011,
                        v * 0.19,
                        warm(k, 0.26 * lit * (1 - f)),
                    )


def sat0(t):
    return max(0, min(1, t))


# A few coconut crowns breaking the painted skyline.
for tree in [
    (-46, -17, 12, 2.9, 0.98),
    (-42, -27, 14, 3.8, 0.69),
    (-32, -34, 9.9, -2, 0.72),
    (-9, -32, 12, -2.9, 1),
    (-5, -35, 10, 2.6, 0.86),
    (15, -35, 13.1, -3.7, 0.96),
    (39, -33, 10.5, -2.7, 0.66),
    (59, -24, 14, 1.8, 0.87),
    (69, -14, 11, -2, 0.82),
]:
    palm(*tree)
flush("Coconut fronds • stage")
for x, y, size in [
    (-40, -19, 4),
    (-42, -11, 4.3),
    (-49, -6, 3.4),
    (-53, -4, 4),
    (-37, -17, 2.4),
    (-6.7, -21, 2.3),
    (-6.8, -29, 4),
    (10, -22, 2.4),
    (19, -29, 3.9),
    (25, -20, 3.5),
    (36, -15, 2),
    (55, -11, 2.4),
    (69, -7, 4),
    (23.5, -4.5, 1.8),
    (-36.5, -4, 2.21),
    (37, -6, 1.7),
]:
    spray(x, y, 1.18, size, 0.81)
    for j in range(7):
        spray(x + r(-1.5, 1.5), y + r(-0.8, 1.5), 1.18, r(0.31, 0.79) * size, r(0.61, 1.21), 7)
for x, y in [
    (-34, -7),
    (-28.9, -6.7),
    (-36, -12),
    (-33, -19),
    (-20, -14.2),
    (-15, -6.47),
    (-12.7, -4.8),
    (-3.55, -12.5),
    (3.6, -8.9),
    (13.8, -13.7),
    (16, -6.6),
    (21, -6.9),
    (-33, -3.6),
    (-18, -3.5),
    (-1.9, -2.32),
    (4.2, -2.43),
    (17, -3),
    (22, -4),
]:
    for j in range(6):
        spray(x + r(-0.79, 0.79), y + r(-0.42, 0.42), 1.18, r(0.25, 0.76), r(0.65, 1.03), 6)
flush("Folded leaves • stage")
# Traces on the ground, in small families that leave the walking path clear.
for i in range(62):
    x, y = r(-39, 44), r(-16, -2.3)
    if abs(x + 24) < 0.83:
        continue
    for j in range(19):
        a = V((x + r(-1.31, 1.31), y + r(-0.31, 0.31), 1.19 + r(0, 0.002)))
        b = a + V((r(0.09, 0.65), r(-0.17, 0.039), 0))
        tapered(
            a,
            b,
            V((0.019, r(0.012, 0.069), 0)),
            hue0(pick(["345355", "375053", "3a4e4a", "5a5c46", "a57e47", "6c6a42"])) * r(0.69, 1.28),
        )
flush("Bank litter • stage")
