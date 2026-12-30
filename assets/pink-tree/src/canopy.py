"""Crown blocking, local colour and lifted dry strokes for Kadali."""

import math
from math import sin, cos, pi, tau
from random import Random
from mathutils import Vector as V

Z = V((0, 0, 1))


def polar(a):
    return V((cos(a), sin(a), 0.0))


def lin(rgb):
    return tuple(((v / 255 + 0.055) / 1.055) ** 2.4 for v in bytes.fromhex(rgb))


def mix(a, b, t):
    return tuple(i + (j - i) * t for i, j in zip(a, b))


# Stepped colour keys, left to right from deep occlusion to direct light.
petal = list(map(lin, "20172e 341b3a 63294b 9f3459 da4a6a f77084 ffa096 ffc898 fff1bb".split()))
blade = list(map(lin, "091726 0c2331 103c3e 195449 427246 82943b c8bc49 f7db69".split()))


def paint(key, t):
    t = max(0, min(t, len(key) - 1.01))
    return mix(key[int(t)], key[int(t) + 1], t - int(t))


# Compose by groups across the whole tree. The upwind crest, west spur, and
# returning elbow receive the three lightest accents. Leave space between them.
exposure = [
    5.6,
    4.5,
    5.8,
    4.4,
    2.2,
    6.25,
    2.4,
    5.7,
    4.7,
    3.2,
    3.4,
    3.0,
    5,
    2.5,
    2.9,
    5.3,
    6.2,
    3.0,
    5.4,
    5.9,
    7.32,
    5,
    6.7,
    2.9,
    5.7,
    6.35,
    4.9,
    4.5,
    4,
    4.1,
    2.5,
    3.6,
    5.7,
    5.2,
    1.8,
    2.4,
    4.7,
    3.4,
    4.3,
    3.4,
    4,
    3.1,
    5.2,
    3.2,
    4.8,
    3.4,
    3.9,
    4.4,
    5,
    6.3,
    3.6,
    3,
]
greens = {4, 6, 11, 13, 14, 23, 24, 30, 32, 34, 35, 36, 39, 41, 43, 46, 181, 183, 186, 189}


def fan(index, tip, direction, size, richness, ground, leaves, petals, limb, spray, bouquet):
    # The low returning branch reaches out over the river. Keep the ends
    # of its inward-sweeping brushes clear of the approach to the gap.
    R = Random(1560 + index * 379)
    J = Random(index * 87 + 129)
    u = R.uniform
    power = (
        exposure[index] if index < 100 else [3.2, 4.1, 4.1, 3.5, 2.9, 2, 3.1, 1.9, 2.2, 2.6][index - 181]
    )
    forward = math.atan2(direction.y, direction.x)
    if index in (0, 5, 18, 20, 25, 32):
        forward = u(2.7, 3.63)
    lead = polar(forward)
    wide = index in (1, 2, 5, 7, 10, 16, 20, 21, 22, 27, 33, 35, 49)
    width = 1.29 if wide else 1.06
    breadth = u(0.92, 1.22) * size
    lime = index in greens or richness < 0.6
    tier = R.choice([0.03, 0.13, 0.21, 0.31])
    rise = u(0.6, 1.1) if index < 100 else u(0.34, 0.69)
    arch = polar(forward + u(-0.5, 0.5)) * u(0.1, 0.3)

    def passcolor(uv, origin, d, side, w, bow, key, val, contrast, twist=0):
        # Double-curved, tapered patches. Colour belongs to the mass, while
        # streaks and torn edges belong to its texture. No camera-facing cards.
        offset = len(ground.p)
        bend = d.cross(side).normalized()
        if bend.z < 0:
            bend = -bend
        curl = u(0.04, 0.17) * w
        slant = u(-0.11, 0.13)
        for j, t in enumerate([0, 0.48, 1]):
            b = (0.72, 1.03, 0.90)[j]
            q = origin + t * d + bow * 4 * t * (1 - t)
            for k in [-1, 0, 1]:
                pt = (
                    q
                    + side * (w * 0.5 * k * b)
                    + bend * ((1 - abs(k)) * curl + w * k * (t - 0.5) * twist)
                    + d * (slant * t * k)
                )
                if index == 42:
                    pt.x += 0.57 * max(0, min(1, (tip.x - pt.x) / 1.27))
                uv0 = ((uv % 4 + 0.5 + 0.49 * k) / 4, 1 - (uv // 4 + 0.992 - 0.984 * t) / 4)
                h = val + contrast * (t - 0.63) - 0.22 * abs(k) - 0.35 * k * side.x
                col = paint(key, h)
                ground.point(pt, col, None, uv0)
            if j:
                for k in [0, 1]:
                    base = offset + (j - 1) * 3 + k
                    ground.f.append((base, base + 1, base + 4, base + 3))

    # Broad sides emerge from an off-centre crotch. The lower skirts begin in
    # shadow. Only one of each pair of raised shoulders is usually in light.
    for j in range(10 if index < 100 else 7):
        a = forward + j * 2.4 + u(-0.27, 0.27)
        ray = polar(a)
        side = polar(a + pi / 2)
        aim = (ray + lead * 0.37).normalized()
        s = side * 0.97 + Z * u(-0.46, 0.46)
        dark = j < 4
        top = j >= 7
        height = rise * (u(0.55, 0.98) if top else u(0.14, 0.56)) + (tier if not dark else -0.32)
        if index >= 181:
            height -= 0.17
        reach = (0.77 if top else 1.0) * u(0.66, 1.08) * width
        if dark:
            reach *= 0.95
        d = (aim * reach + Z * height + arch) * breadth
        end = tip + d * 0.86
        corner = tip + d * 0.46 + breadth * (0.10 * side + Z * u(-0.13, 0.11))
        limb([tip, corner, end], [0.04 * size, 0.021 * size, 0.007], 4)
        facing = -0.72 * aim.x - 0.29 * aim.y
        lit = power + facing * 0.9 + u(-0.55, 0.38) - (0.38 if not top else 0)
        tilt = u(-0.25, 0.25)
        if dark:
            lit -= 2.1
        green = dark or (R.random() < (0.73 if lime else 0.09) and not top)
        # A continuous velvet underside in deep petrol with bronze and lime tips.
        grow = aim * breadth * 0.54 + Z * breadth * u(-0.48, 0.02)
        base = tip - 0.1 * d
        vec = d * 0.90 + grow
        shadow = min(4.2, 0.52 + lit * 0.57)
        passcolor(
            R.randrange(4),
            base,
            vec,
            s,
            breadth * u(1.12, 1.81),
            Z * breadth * 0.22,
            blade,
            shadow,
            1.67,
            tilt,
        )
        if dark:
            sheet = (side * 0.60 + Z * 0.84).normalized()
            passcolor(
                R.randrange(4),
                base,
                vec * 0.95,
                sheet,
                breadth * u(0.72, 1.2),
                Z * breadth * 0.13,
                blade,
                shadow + 0.12,
                1.36,
                -tilt,
            )
        # Petal planes lean apart like a handful of brushes. Alternate slopes
        # across the canopy so the long strokes run downwind in the lit areas.
        if not green:
            start = tip + d * 0.04 - Z * size * 0.02 + side * size * J.uniform(-0.34, 0.35)
            vec = d * 0.83 + (aim * J.uniform(0.02, 0.34) + Z * u(0.24, 0.69)) * breadth
            slope = (side + Z * u(-0.66, 0.66)).normalized()
            shift = (lead * 0.19 + Z * J.uniform(0.21, 0.39)) * size
            passcolor(
                R.randrange(4, 8),
                start,
                vec,
                slope,
                breadth * u(1.16, 1.74),
                shift,
                petal,
                lit - 0.52,
                2.34,
                tilt,
            )
            side1 = (side * 0.60 + aim * 0.56 + Z * u(-0.38, 0.38)).normalized()
            passcolor(
                R.randrange(4, 8),
                start + d * 0.13,
                vec * 0.85 + 0.24 * side * breadth,
                side1,
                breadth * u(0.93, 1.43),
                shift * 0.47,
                petal,
                lit - 0.14,
                2.14,
                -tilt,
            )
            # Bunches of flower heads at the flared rim, tumbling across the
            # larger patches. Group into bright and muted edges at shoot scale.
            for k in range(J.randint(3, 6)):
                t = J.uniform(0.49, 0.96)
                q = start + t * vec + shift * (4 * t * (1 - t))
                dr = polar(a + J.uniform(-1.78, 1.78))
                swing = J.uniform(-0.46, 0.52)
                h = J.uniform(0.31, 0.84) if k > 1 else J.uniform(-0.22, 0.51)
                lift = Z * h + dr * 0.54 + lead * 0.21
                sweep = (polar(a + pi / 2 + swing) + Z * J.uniform(-0.91, 0.89)).normalized()
                value = lit + J.uniform(-0.81, 1.44)
                offset = slope * (breadth * J.uniform(-0.48, 0.48))
                width1 = J.uniform(0.43, 0.93) * size**0.49
                passcolor(
                    J.randrange(14, 16),
                    q + offset - lift * 0.31,
                    lift * width1,
                    sweep,
                    width1 * 1.08,
                    Z * 0.075,
                    petal,
                    value + 0.37,
                    1.47,
                    J.uniform(-0.31, 0.31),
                )
        if green or j in (2, 6):
            for k in range(J.randint(2, 4)):
                az = a + J.uniform(-1.54, 1.29)
                q = base + vec * J.uniform(0.62, 0.97) + s * breadth * J.uniform(-0.47, 0.52)
                dr = polar(az)
                lift = Z * J.uniform(-0.71, 0.38) + dr * J.uniform(0.32, 0.88)
                slope = (polar(az + pi / 2) + Z * J.uniform(-0.9, 0.95)).normalized()
                value = shadow + J.uniform(0.15, 1.8)
                if lime and j >= 4:
                    value += 1.39
                passcolor(
                    J.randrange(12, 14),
                    q - lift * 0.27,
                    lift,
                    slope,
                    J.uniform(0.5, 0.89),
                    Z * 0.11,
                    blade,
                    value,
                    1.7,
                    J.uniform(-0.25, 0.25),
                )

        # Secondary strokes break the perimeter in a different rhythm.
        for k in range(R.randint(2, 4)):
            az = a + u(-1.26, 1.26)
            leaf = green or (k == 0 and not top)
            t = u(0.4, 1)
            anchor = corner.lerp(end, 2 * t - 1) if t > 0.5 else tip.lerp(corner, 2 * t)
            r = polar(az)
            jump = u(-0.64, 0.19) if leaf else u(0.3, 0.92)
            axis = (r * 0.69 + aim * 0.51 + Z * jump).normalized() * size**0.62 * u(0.52, 0.89)
            flat = polar(az + pi / 2)
            tilt = (flat + Z * u(-0.88, 0.94)).normalized()
            bow = Z * (0.133 * size)
            ink = blade if leaf else petal
            value = (lit - 1.49 if leaf else lit + 0.27) + u(-0.49, 0.65)
            if leaf and lime and not dark:
                value += 1.38
            if leaf and dark:
                value += 0.7
            mark = R.randrange(8, 10) if leaf else R.randrange(10, 12)
            if k == 2:
                mark += 4
            passcolor(
                mark, anchor, axis, tilt, axis.length * u(0.69, 1.28), bow, ink, value, 1.7, u(-0.24, 0.24)
            )
            # Detail is most visible against the sky or while entering the fork.
            if R.random() < (0.52 if dark else 0.27):
                light = paint(ink, value + 0.65)
                boost = (1.82, 1.42, 2.45) if leaf else (1.2, 1.53, 1.51)
                if leaf:
                    light = mix(light, paint(ink, min(5, value + 1.2)), 0.52)
                color = tuple(min(1, a * b) for a, b in zip(light, boost))
                spray(
                    leaves if leaf else petals,
                    R.randrange(6) if leaf else R.randrange(6, 12),
                    anchor,
                    axis * 1.17,
                    tilt,
                    bow,
                    axis.length * 0.88,
                    color,
                    (aim + Z).normalized(),
                )
        if not green and (j == 6 or (index % 4 == 0 and j == 4)):
            bouquet(end, (Z * 0.61 + 0.25 * ray) * size, R)

    # Loose lateral shoulders run across the radial fans. In the overhead view
    # these off-axis strokes connect neighbouring clumps from different leaders.
    for j in range(6 if index < 100 else 2):
        a = forward + u(-1.07, 1.87)
        dr = polar(a)
        cross = polar(a + pi / 2)
        side = (cross + Z * u(-0.76, 0.63)).normalized()
        green = lime and j in [0, 1, 4, 5]
        alt = u(0.27, 0.63) if green else u(0.51, 0.97)
        sh = Z * (alt * rise + tier) + arch
        off = cross * u(-0.59, 0.53)
        start = tip + size * (sh + off - dr * u(0.31, 0.96))
        d = breadth * (dr * u(1.4, 2.1) + Z * u(-0.3, 0.29))
        color = blade if green else petal
        val = power + u(-0.75, 0.68) - 0.62 * dr.x
        tile = R.randrange(4) if green else R.randrange(4, 8)
        passcolor(
            tile,
            start,
            d,
            side,
            breadth * u(0.73, 1.28),
            Z * breadth * u(0.21, 0.51),
            color,
            val - 0.36,
            1.44,
            u(-0.25, 0.25),
        )
        for k in range(R.randint(3, 5)):
            t = u(0.32, 0.87)
            p = start + t * d + side * u(-0.3, 0.36) + Z * 0.29 * breadth
            q = polar(u(0, tau))
            newside = (q.cross(Z) + Z * u(-0.54, 0.88)).normalized()
            axis = q * u(0.42, 0.72) + Z * u(0.32, 0.61)
            passcolor(
                R.randrange(12, 14) if green else R.randrange(14, 16),
                p - axis * 0.23,
                axis,
                newside,
                u(0.71, 0.96),
                Z * 0.13,
                color,
                val + u(-0.3, 1.34),
                1.3,
                u(-0.12, 0.12),
            )

    # A few exposed tips interrupt the big sweeps of colour. Each has a
    # real wood path back into the branch, and a different fall and pitch.
    cuts = {
        2: (3.57, 0.45),
        5: (4.54, 0.68),
        8: (3.96, 0.47),
        20: (2.98, 0.69),
        21: (4.42, 0.32),
        22: (-0.28, 0.62),
        25: (4.1, 0.56),
        26: (3.13, 0.48),
        29: (-0.31, 0.31),
        30: (5.72, 0.27),
        33: (4.87, 0.51),
        34: (3.33, 0.17),
        35: (4.02, 0.23),
        37: (4.23, 0.37),
        38: (3.29, 0.41),
        41: (4.62, 0.38),
        42: (5.14, 0.53),
        43: (1.42, 0.44),
        46: (2.71, 0.45),
        48: (1.98, 0.48),
        51: (4.81, 0.47),
        182: (3.61, 0.33),
        183: (3.71, 0.48),
        185: (5.74, 0.38),
        190: (0.26, 0.41),
    }
    if index in cuts:
        a, key = cuts[index]
        ray = polar(a)
        side = polar(a + pi / 2)
        t = tip + size * (ray * 1.18 + Z * u(-0.35, 0.03))
        elbow = tip + 0.62 * (t - tip) - 0.27 * Z
        limb([tip, elbow, t], [0.023, 0.014, 0.004], 5)
        for k in range(7):
            flank = 1 if k % 2 else -1
            mid = elbow.lerp(t, k / 6)
            d = (ray * u(0.12, 0.62) + side * flank * u(0.35, 0.72) + Z * u(-0.7, 0.46)).normalized()
            l = u(0.36, 0.76)
            axis = d * l
            across = d.cross(Z).normalized()
            v = (across + Z * u(-1.2, 1.2)).normalized()
            color = paint(blade, 1.9 + key * 5.6 + u(-0.9, 0.5))
            spray(
                leaves,
                R.randrange(6),
                mid,
                axis,
                v,
                Z * 0.1,
                l * 0.91,
                (min(1, color[0] * 1.72), min(1, color[1] * 1.26), min(1, color[2] * 2.31)),
                (ray + Z).normalized(),
            )
        if index not in [8, 30, 34, 35, 41, 43, 51, 183, 185]:
            for k in range(4):
                d = (ray * 0.47 + Z * u(0.32, 0.76) + side * u(-0.48, 0.38)).normalized()
                l = u(0.39, 0.78)
                v = (d.cross(Z) + Z * u(-1.06, 1.2)).normalized()
                spray(
                    petals,
                    R.randrange(6, 12),
                    elbow.lerp(t, k * 0.31),
                    d * l,
                    v,
                    ray * 0.054,
                    l * 0.79,
                    (min(1, 0.3 + key), key * 0.79, key),
                    (Z + ray).normalized(),
                )
