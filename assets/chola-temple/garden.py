"""Local lighting study only. No landscaping, paving or water goes in the GLB."""

from atelier import *
from study import PRE


def context():
    rng.seed(74)
    # A modest run of steps and a reflecting plane to orient the camera.
    m = Cut()
    m.block(0, -3.43, 0, 1150, 1.67, 1150, 9)
    m.block(0, -0.462, 3, 96, 0.373, 99.5, 7)
    m.block(0, -2.2, 4, 96, 1.88, 97, 3)
    for i in range(9):
        m.block(0, -2.36, 52.6 + i * 0.39, 95, 2.32 - 0.21 * i, 0.426, 2 if i < 4 else 11, 0.043)
    for x in sides:
        m.block(x * 36, -1.77, 82, 24, 1.767, 61, 2)
        for i in range(12):
            m.block(x * (24 - i * 0.37), -2.4, 82, 0.419, 2.36 - 0.19 * i, 60, 2 if i < 5 else 11, 0.025)
    m.emit("Ghat • waterline", PRE)
    m = Cut()
    for j in range(59):
        z = 51.9 - j * 1.368
        for i in range(35):
            x = (i - 17) * 1.92 + 0.48 * (j % 2)
            k = rng.choice([2, 0, 4, 5, 7, 2, 5, 4, 0, 0])
            if abs(x) < 4 and z > 35:
                k = rng.choice([1, 4, 0, 6])
            m.block(x, -0.096, z, 1.904, 0.093, 1.357, k, 0.014)
    m.emit("Sanded courtyard flags", PRE)
    m = Cut()
    for s in sides:
        for j in range(39):
            x = 4.362 * s
            m.block(x, -0.012, 36.47 + j * 0.407, 0.324, 0.014, 0.409, 29)
    m.emit("Procession • stone inlay", PRE)
    water = mat("STUDY • emerald water", (0.013, 0.189, 0.173), 0.169, 0.29)
    m = Cut()
    for j in range(2):
        m.plane(
            [
                (-46, -1.076, 180 - j * 67),
                (46, -1.076, 180 - j * 67),
                (46, -1.076, 113 - j * 67),
                (-46, -1.076, 113 - j * 67),
            ],
            1,
        )
    mesh = m.emit("Tank • reflection only", PRE, material=water)
    mesh.visible_shadow = False
    nt = water.node_tree
    tex = nt.nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = 2.1
    tex.inputs["Detail"].default_value = 3
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.37
    bump.inputs["Distance"].default_value = 0.089
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(tc.outputs["Object"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Fac"], bump.inputs["Height"])
    bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    nt.links.new(bump.outputs["Normal"], bs.inputs["Normal"])
    # One low enclosure keeps sky between the tree crowns.
    for x, y, z, w, d in [(0, 0, -29, 64, 1.32), (-32, 0, 10, 1.12, 79), (32, 0, 10, 1.12, 79)]:
        m = Cut()
        m.block(x, -0.15, z, w, 2.01, d, 2)
        m.block(x, 1.8, z, w + 0.39, 0.169, d + 0.39, 1)
        m.block(x, 1.96, z, w + 0.11, 0.228, d + 0.11, 0)
        m.emit("Low granite boundary", PRE)
    leaves = [
        mat("Canopy " + str(i), color)
        for i, color in enumerate(
            [
                (0.011, 0.072, 0.053),
                (0.032, 0.126, 0.066),
                (0.131, 0.234, 0.056),
                (0.264, 0.353, 0.081),
                (0.444, 0.552, 0.102),
                (0.039, 0.17, 0.107),
            ]
        )
    ]
    bark = mat("Teak shade", (0.104, 0.054, 0.032))

    # Irregular painted leaf masses. They sit beyond the court, clear of the approach.
    def crown():
        ms = [Cut() for _ in leaves]
        for i in range(15):
            a = rng.random() * tau
            r = rng.random() ** 0.5
            x, z = r * 4.6 * sin(a), r * 4.6 * cos(a)
            y = 2.1 * (1 - r) + rng.random() * 1.5
            ms[0].ball(x, y, z, 2.5, 1.55, 2.32, 0, 8, 5)
            for _ in range(17):
                b = rng.random() * tau
                rr = rng.random() ** 0.5
                xx = x + rr * 2.49 * sin(b)
                zz = z + rr * 2.49 * cos(b)
                yy = y + (1 - rr) * 1.37 + rng.uniform(0.051, 1.75)
                val = rng.choice([1, 2, 2, 3, 5]) if yy > y + 1.41 else rng.choice([0, 1, 1, 5])
                ms[val].ball(
                    xx,
                    yy,
                    zz,
                    rng.uniform(0.52, 1.22),
                    rng.uniform(0.35, 0.832),
                    rng.uniform(0.58, 1.17),
                    0,
                    5,
                    3,
                )
                for _ in range(4):
                    val = rng.choice([2, 3, 4, 5]) if yy > y + 1.41 else rng.choice([1, 2, 5])
                    px = xx + rng.uniform(-0.91, 0.91)
                    pz = zz + rng.uniform(-0.78, 0.78)
                    py = yy + rng.uniform(0.16, 0.695)
                    ms[val].ball(px, py, pz, 0.4, 0.12, 0.363, 0, 4, 2)
        return [m.mesh("Canopy dab", PRE, leaves[i]) for i, m in enumerate(ms)]

    can = crown()

    def palm():
        ms = [Cut() for _ in leaves]
        for j in range(18):
            a = j * 2.4
            tilt = rng.uniform(-0.5, 0.81)
            reach = rng.uniform(2.9, 4.18)

            def loc(u):
                return V((0.38 * u * u, tilt * 4 * u + 2.6 * sin(u * 2.45) - 1.69 * u * u, reach * u))

            main = ms[rng.choice([1, 2])]
            main.t = yaw(a)
            main.sweep([loc(i / 10) for i in range(11)], [0.075 - 0.006 * i for i in range(11)], 1, 5)
            for i in range(24):
                u = i / 25 + 0.03
                for s in sides:
                    m = ms[rng.choice([0, 1, 2, 2, 3, 4]) if tilt > 0.05 else rng.choice([0, 1, 1, 5])]
                    m.t = yaw(a)
                    size = (1.14 - u) * rng.uniform(0.84, 1.3)
                    p, q = loc(u), loc(u + 0.039)
                    b = V((s * size * 0.78, -0.23 * size, 0.24))
                    c = V((s * size, -size * 0.69, 0.41))
                    m.plane([p, q, q + b, p + b], 0)
                    m.plane([p + b, q + b, q + c, p + c], 0)
        return [m.mesh("Areca • pinnae", PRE, leaves[i]) for i, m in enumerate(ms)]

    palm_tops = palm()

    def tree(x, z, h, is_palm):
        a = rng.random() * tau
        r = rng.uniform(0.61, 1.22)
        dx, dz = rng.uniform(-1.7, 1.7), rng.uniform(-1.2, 1.4)
        m = Cut()
        m.sweep(
            [
                (x, -2, z),
                (x + 0.09 * dx, h * 0.38, z),
                (x + dx * 0.68, h * 0.78, z + dz * 0.62),
                (x + dx, h, z + dz),
            ],
            [0.356, 0.254, 0.19, 0.143] if is_palm else [0.86, 0.63, 0.43, 0.19],
            1,
            8,
        )
        m.emit("Avenue", PRE, material=bark).visible_shadow = False
        for data in palm_tops if is_palm else can:
            place(data, tr(x + dx, h, z + dz) @ yaw(a) @ scale(r)).visible_shadow = x > 0 or z < 18 or z > 74

    # Continuous low canopy at the far bank and behind the enclosure.
    m = Cut()
    for i in range(475):
        x, z = rng.uniform(-125, 125), rng.choice([rng.uniform(-108, -38), rng.uniform(104, 132)])
        m.ball(x, rng.uniform(-3, 4), z, rng.uniform(7, 12), rng.uniform(6, 13), rng.uniform(8, 15), 0, 9, 6)
    for i in range(159):
        x, z = rng.choice(sides) * rng.uniform(50, 86), rng.uniform(-89, 128)
        if x > 0 and 18 < z < 111:
            continue
        m.ball(x, 0, z, rng.uniform(8, 13), rng.uniform(6, 14), rng.uniform(8, 13), 0, 9, 6)
    m.emit("Distant groves", PRE, material=leaves[1])
    for i in range(54):
        x, z = rng.uniform(-89, 85), rng.uniform(-60, -32)
        tree(x, z, rng.uniform(6, 17), False)
    for i in range(60):
        s = rng.choice(sides)
        x, z = s * rng.uniform(35, 52), rng.uniform(-34, 120)
        if s > 0 and z > 22 and z < 110:
            continue
        tree(x, z, rng.uniform(5, 14), False)
    for i in range(13):
        tree(-44 + 7.18 * i, rng.uniform(-33, -31), rng.uniform(10, 23), True)
        tree(-32, rng.choice([rng.uniform(-31, 10), rng.uniform(43, 61)]), rng.uniform(9, 21), True)
    for i in range(15):
        tree(-46 + 6.17 * i, 106, rng.uniform(8, 17), False)
    for i in range(17):
        tree(38, 83 + 2.1 * i, rng.uniform(1, 3), False)
    for i in range(8):
        tree(26, 76 + 4.3 * i, rng.uniform(10, 14), True)
    for i in range(10):
        tree(26, 74 + 5.21 * i, rng.uniform(0.2, 1.4), False)
    for x, z, h in [
        (-22, 29, 11),
        (-19, 49, 10),
        (-18, -18, 19),
        (20, -17, 17),
        (23, -12, 13),
        (39, 33, 13),
        (39, 42, 11),
        (42, 39, 12),
        (-18, 52, 6),
        (18, 81, 19),
        (-20, 79, 18),
        (-14, 95, 23),
        (4, 99, 15),
        (11, 101, 16),
        (-5, 105, 18),
    ]:
        tree(x, z, h, True)
    for x, z in [(39, 35), (-21, 46), (-23, 39), (23, -21), (-20, -26), (22, -15), (-12, 107), (13, 109)]:
        tree(x, z, rng.uniform(2.9, 5.8), False)
    for i in range(12):
        tree(46, 16 + i * 1.52, rng.uniform(1, 4.8), False)
    for i in range(9):
        tree(48, 46 + i * 2.22, rng.uniform(2, 8), False)
