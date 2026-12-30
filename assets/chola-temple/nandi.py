"""The bull is built as one voxel sculpture. Jewellery and silk are surface-fitted afterwards."""

from atelier import *
from mathutils.bvhtree import BVHTree


def sculpture(section):
    rock = mat("05  |  Burnished green-black granite", (0.064, 0.055, 0.048), 0.56)
    body_stone = rock.copy()
    body_stone.name = "05a  |  Mineral flecks"
    node = body_stone.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = bpy.data.images.load(str(ROOT / "stone.jpg"))
    node.image.pack()
    node.location = (-380, 240)
    shader = next(n for n in body_stone.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    body_stone.node_tree.links.new(node.outputs[0], shader.inputs["Base Color"])
    shade = mat("06  |  Recesses in dark stone", (0.012, 0.009, 0.008), 0.48)
    saffron = mat("07  |  Vermilion silk", (0.58, 0.032, 0.012), 0.79)
    milk = mat("08  |  Ivory silk", (0.88, 0.779, 0.566), 0.86)
    t = tr(0, 0.89, 46) @ yaw(pi)
    m = Cut()

    def loft(profile):
        # Longitudinal stations, horizontal and vertical demi-axes.
        rows = []
        for z, center, width, height in profile:
            rows.append(
                [(width * sin(a * tau / 32), center - height * cos(a * tau / 32), z) for a in range(32)]
            )
        m.rings(rows, 0, smooth=True)

    def vol(x, y, z, w, h, d):
        m.ball(x, y, z, w, h, d, 0, 24, 18)

    def muscle(pts, rr):
        m.sweep(pts, rr, 0, 16, True)

    # The belly is solid to the plinth. The spine rises into the short, forward-leaning hump.
    loft(
        [
            (-1.89, 0.844, 0.15, 0.17),
            (-1.83, 0.86, 0.466, 0.495),
            (-1.69, 0.91, 0.73, 0.70),
            (-1.49, 0.92, 0.878, 0.842),
            (-1.10, 0.92, 0.942, 0.902),
            (-0.5, 0.896, 0.965, 0.874),
            (0.03, 0.905, 0.96, 0.858),
            (0.47, 0.98, 0.949, 0.947),
            (0.82, 0.99, 0.882, 0.961),
            (1.12, 0.978, 0.75, 0.884),
            (1.37, 0.931, 0.526, 0.769),
            (1.52, 0.924, 0.328, 0.528),
            (1.563, 0.949, 0.15, 0.318),
        ]
    )
    vol(0, 0.186, -0.115, 0.8, 0.22, 1.442)
    vol(0, 1.78, -0.054, 0.504, 0.495, 0.513)
    vol(0, 1.707, 0.193, 0.584, 0.436, 0.549)
    m.rings(
        [
            [(w * sin(i * tau / 32), h, z + d * cos(i * tau / 32)) for i in range(32)]
            for h, z, w, d in [
                (0.46, 0.846, 0.512, 0.56),
                (1.04, 0.886, 0.78, 0.705),
                (1.39, 0.897, 0.743, 0.761),
                (1.674, 0.898, 0.713, 0.714),
                (1.99, 0.912, 0.612, 0.58),
                (2.19, 0.987, 0.567, 0.497),
                (2.51, 1.096, 0.49, 0.404),
                (2.74, 1.108, 0.362, 0.306),
            ]
        ],
        0,
    )
    # The raised chin, broad forehead and nasal bridge form a single changing section.
    loft(
        [
            (0.711, 2.48, 0.264, 0.266),
            (0.834, 2.466, 0.436, 0.439),
            (1.028, 2.484, 0.557, 0.515),
            (1.215, 2.482, 0.589, 0.519),
            (1.385, 2.457, 0.579, 0.477),
            (1.513, 2.454, 0.524, 0.416),
            (1.688, 2.402, 0.438, 0.348),
            (1.835, 2.395, 0.417, 0.33),
            (1.932, 2.4, 0.428, 0.335),
            (2.036, 2.391, 0.41, 0.296),
            (2.137, 2.373, 0.314, 0.205),
            (2.2, 2.362, 0.113, 0.083),
        ]
    )
    vol(0, 2.166, 1.829, 0.335, 0.179, 0.289)
    vol(0, 2.355, 1.996, 0.392, 0.186, 0.222)
    for s in sides:
        vol(s * 0.319, 2.302, 1.34, 0.244, 0.287, 0.332)
        vol(s * 0.267, 2.472, 1.953, 0.161, 0.124, 0.173)
        muscle(
            [
                (s * 0.343, 2.684, 1.078),
                (s * 0.444, 2.857, 1.028),
                (s * 0.56, 2.966, 0.944),
                (s * 0.614, 3.121, 0.897),
            ],
            [0.222, 0.178, 0.097, 0.011],
        )
        # The folded rear hock presses into the belly. The shin returns under the raised knee.
        vol(s * 0.612, 0.64, -1.11, 0.432, 0.643, 0.744)
        muscle(
            [
                (s * 0.707, 0.423, -1.551),
                (s * 0.81, 0.229, -1.15),
                (s * 0.851, 0.186, -0.683),
                (s * 0.865, 0.17, -0.155),
            ],
            [0.239, 0.222, 0.188, 0.147],
        )
        vol(s * 0.849, 0.143, -0.053, 0.167, 0.162, 0.263)
        vol(s * 0.606, 0.91, 0.58, 0.359, 0.689, 0.509)
        muscle(
            [(s * 0.651, 0.832, 0.66), (s * 0.711, 0.538, 1.084), (s * 0.72, 0.423, 1.321)],
            [0.289, 0.244, 0.215],
        )
        vol(s * 0.72, 0.38, 1.323, 0.223, 0.231, 0.257)
        muscle(
            [(s * 0.723, 0.278, 1.377), (s * 0.751, 0.184, 1.051), (s * 0.787, 0.141, 0.61)],
            [0.187, 0.148, 0.14],
        )
        vol(s * 0.799, 0.143, 0.461, 0.164, 0.173, 0.253)
    muscle(
        [
            (0, 1.315, -1.68),
            (-0.293, 1.07, -1.837),
            (-0.614, 0.771, -1.734),
            (-0.815, 0.389, -1.586),
            (-0.987, 0.244, -1.321),
            (-1.037, 0.19, -1.08),
        ],
        [0.085, 0.084, 0.079, 0.065, 0.082, 0.131],
    )
    body = m.emit("Nandi • continuous carved granite", section, t, body_stone)
    bpy.context.view_layer.objects.active = body
    body.select_set(True)
    body.data.remesh_voxel_size = 0.023
    body.data.use_remesh_preserve_volume = True
    bpy.ops.object.voxel_remesh()
    sm = body.modifiers.new("Stone smoothing", "SMOOTH")
    sm.factor = 0.79
    sm.iterations = 9
    bpy.ops.object.modifier_apply(modifier=sm.name)
    dec = body.modifiers.new("Silhouette budget", "DECIMATE")
    dec.ratio = min(1, 15500 / max(1, len(body.data.polygons) * 2))
    bpy.ops.object.modifier_apply(modifier=dec.name)
    for p in body.data.polygons:
        p.use_smooth = True
    for p in body.data.vertices:
        p.co.z = max(p.co.z, 0.0)
    uv = body.data.uv_layers.new(name="Stone")
    for loop in body.data.loops:
        x, z, h = body.data.vertices[loop.vertex_index].co
        uv.data[loop.index].uv = ((z + 2.45 + 0.28 * x + 0.14 * h) / 5.31, 0.061 + 0.258 * h + 0.046 * x)
    body.select_set(False)
    bpy.context.view_layer.update()
    bvh = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())

    def hit(origin, direction, off=0.0):
        p, n, _, _ = bvh.ray_cast(V(xyz(origin)), V(xyz(direction)))
        if p is None:
            raise ValueError(("missing stone", origin, direction))
        p += n * off
        return V((p.x, p.z, -p.y))

    def front(x, h, off=0.0):
        return hit((x, h, 3), (0, 0, -1), off)

    def side(s, z, h, off=0.0):
        return hit((s * 2, h, z), (-s, 0, 0), off)

    def curve(mesh, pts, r=0.014, n=6):
        mesh.sweep(pts, r, 0, n, True)

    m = Cut()
    incision = Cut()
    brass = Cut()
    ash = Cut()
    red = Cut()
    for s in sides:
        # Paired arched lids with the brow following the brow ridge up towards the horn.
        def eye(u, v, off):
            return hit((s * (1.24 + 0.77 * u), 2.573 + v, 2.13 - 0.638 * u), (-s * 0.76, 0, -0.65), off)

        for j in range(2):
            arc = [
                eye(u, 0.007 + 0.131 * (1 - (u / 0.18) ** 2) + j * 0.068, 0.018 if j == 0 else 0.006)
                for u in [-0.18 + i * 0.02 for i in range(19)]
            ]
            curve(m, arc, [0.004 + (0.026 if j == 0 else 0.016) * sin(i * pi / 18) ** 0.5 for i in range(19)])
        pts = [
            eye(u, 0.005 - 0.065 * (1 - (u / 0.18) ** 2), 0.011) for u in [-0.18 + i * 0.02 for i in range(19)]
        ]
        curve(m, pts, 0.019)
        curve(
            incision,
            [
                eye(u, 0.01 + 0.09 * (1 - (u / 0.165) ** 2), 0.014)
                for u in [-0.165 + i * 0.022 for i in range(16)]
            ],
            0.009,
        )
        # Sculpt the eye as a shallow almond, carved from the same stone.
        for i in range(12):

            def lid(j, k):
                a = -1 + j / 6
                b = max(0.002, 1 - a * a)
                return eye(a * 0.164, 0.01 + (-0.059 + 0.156 * k / 5) * b, 0.008 + 0.049 * b * sin(k * pi / 5))

            for k in range(5):
                p = [lid(i, k), lid(i + 1, k), lid(i + 1, k + 1), lid(i, k + 1)]
                m.face([m.vert(x) for x in (p if s == 1 else p[::-1])], 0, smooth=True)
        # Concave, shell-shaped ears above the neck band.
        edge = []
        for j in range(19):
            a = tau * j / 18
            edge.append(
                (
                    s * (0.724 + 0.278 * cos(a)),
                    2.513 + 0.139 * sin(a) - 0.084 * cos(a),
                    1.029 - 0.154 * cos(a) + 0.072 * sin(a),
                )
            )
        curve(m, edge, 0.045, 8)
        center = (s * 0.755, 2.483, 0.904)
        back = (s * 0.719, 2.487, 0.837)
        for a, b in zip(edge, edge[1:]):
            for tri in [(a, b, center), (b, a, back)]:
                m.face([m.vert(q) for q in (tri if s == 1 else tri[::-1])], 0, smooth=True)
        curve(
            m,
            [(s * 0.499, 2.475, 1.09), (s * 0.683, 2.455, 1.006), (s * 0.898, 2.42, 0.913)],
            [0.064, 0.033, 0.009],
        )
        # Deep lip seam and shortened crescent nostril.
        curve(
            incision,
            [
                front(s * x, 2.288 + 0.026 * cos(x * 7), 0.008)
                for x in [0.0, 0.057, 0.112, 0.167, 0.225, 0.286, 0.35, 0.374]
            ],
            0.013,
        )
        curve(
            incision,
            [
                side(s, z, 2.263 + 0.037 * ((1.979 - z) / 0.213) ** 2, 0.005)
                for z in [2.015, 1.957, 1.912, 1.869, 1.825, 1.793, 1.762]
            ],
            [0.013, 0.015, 0.014, 0.012, 0.011, 0.007, 0.002],
        )
        curve(
            incision,
            [
                front(s * (0.25 + 0.065 * cos(a)), 2.49 + 0.036 * sin(a) + 0.013 * cos(a), 0.009)
                for a in [j * pi / 8 for j in range(9)]
            ],
            [0.008, 0.016, 0.021, 0.024, 0.025, 0.022, 0.014, 0.01, 0.005],
        )
        curve(
            m,
            [
                front(s * (0.248 + 0.09 * cos(a)), 2.486 + 0.064 * sin(a) + 0.02 * cos(a), 0.005)
                for a in [j * pi / 9 for j in range(10)]
            ],
            0.014,
        )
        # Paired brow folds sweep around the forehead.
        for j in range(2):
            curve(
                m,
                [
                    front(s * x, 2.699 + 0.043 * j + 0.016 * (x / 0.3) ** 2, 0.004)
                    for x in (0, 0.065, 0.121, 0.188, 0.254, 0.313, 0.368)
                ],
                0.012,
            )
        for j in range(3):
            curve(ash, [front(s * x, 2.781 + j * 0.049, 0.011) for x in (0, 0.046, 0.097, 0.154)], 0.012)
        for y in (0.334, 0.424):
            curve(
                m,
                [
                    (s * (0.72 + 0.227 * sin(a)), y, 1.314 + 0.234 * cos(a))
                    for a in [i * pi / 13 for i in range(-3, 14)]
                ],
                0.021,
            )
    red.ball(*front(0, 2.821, 0.022), 0.044, 0.05, 0.022, 0, 9, 6)

    # Draw the rows around a sloping section of the real neck.
    def necklace(a, row, off):
        c = cos(a)
        y = 1.829 - 0.245 * c + row
        return hit((0.0, y, 0.968), (sin(a), 0, c), off)

    for j, h in enumerate([-0.087, -0.038, 0.01, 0.146, 0.196, 0.264]):
        for s in sides:
            pts = [necklace(i * s * 0.074, h, -0.009) for i in range(30)]
            curve(m, pts, 0.033 if j != 4 else 0.021, 7)
    for i in range(-19, 20):
        p = necklace(i * 0.106, 0.084, -0.024)
        m.ball(*p, 0.068, 0.074, 0.068, 0, 7, 5)
    for s in sides:
        curve(brass, [necklace(s * i * 0.066, -0.121, 0.005) for i in range(33)], 0.012)
    for i in range(-9, 10):
        p = necklace(i * 0.222, -0.136, 0.009)
        brass.ball(*p, 0.046, 0.051, 0.046, 0, 7, 5)

    # The silk is fitted from the outside in so the folds clear the haunches.
    def wrap(a, v):
        c = cos(a)
        s = sin(a)
        y = 1.414 - 0.427 * abs(s) ** 0.61 - 0.104 * (1 - c)
        y += v * (0.207 - 0.167 * max(0, c) ** 4)
        off = 0.041 + 0.013 * sin(v * 15 + 0.7 * sin(a * 4)) + 0.014 * cos(11 * a) * v**2
        return hit((3 * s, y, 5.1 * c), (-s, 0, -1.7 * c), off)

    for l, r, mesh, n in [
        (-1, -0.884, red, 1),
        (-0.884, -0.843, brass, 1),
        (-0.843, 0.833, ash, 13),
        (0.833, 0.882, brass, 1),
        (0.882, 1, red, 1),
    ]:
        for j in range(n):
            u = l + (r - l) * j / n
            w = u + (r - l) / n
            for i in range(96):
                a, b = tau * i / 96, tau * (i + 1) / 96
                mesh.plane([wrap(a, u), wrap(b, u), wrap(b, w), wrap(a, w)], 0)
    # Tightly strung jasmine buds, punctuated by red and turmeric coloured flowers.
    buds = Cut()
    for i in range(-39, 40):
        a = i * 0.0395
        h = 1.536 - 0.714 * max(cos(a), 0) ** 2.27
        p = hit((3 * sin(a), h, 5.1 * cos(a)), (-sin(a), 0, -1.7 * cos(a)), 0.084)
        if abs(i) > 7 and abs(i) < 20:
            p.x += copysign(0.047, p.x)
        color = 15 if abs(i) % 21 in (0, 1, 2, 3) else 13 if abs(i) % 21 in (4, 5, 17, 18) else 14
        buds.ball(*p, 0.051, 0.055, 0.055, color, 6, 4)
    for sign in (-1, 1):
        a = sign * 39 * 0.0395
        p = hit((3 * sin(a), 1.536, 5.1 * cos(a)), (-sin(a), 0, -1.7 * cos(a)), 0.084)
        prev = p
        for j in range(1, 15):
            u = pi * 0.5 * j / 14
            zz = p.z - (0.4 + p.z) * sin(u) * sin(u)
            xx = p.x * cos(u) * 0.968
            q = hit((xx, 3, zz), (0, -1, 0), 0.05)
            color = 13 if j < 4 else 14 if j < 12 else 15
            cnt = ceil((q - prev).length / 0.084)
            for i in range(cnt):
                if j == 14 and i == cnt - 1 and sign == 1:
                    continue
                buds.ball(*prev.lerp(q, (i + 1) / cnt), 0.05, 0.054, 0.053, color, 6, 4)
            prev = q
    buds.emit("Nandi • jasmine mala", section, t)
    knot = wrap(0, 0)
    ash.ball(*knot, 0.136, 0.099, 0.072, 0, 11, 6)
    for s in sides:
        curve(
            ash,
            [knot, knot + V((s * 0.12, -0.062, 0.047)), knot + V((s * 0.199, -0.162, 0.045))],
            [0.054, 0.076, 0.032],
        )
    brass.lathe(
        0,
        1.003,
        knot.z + 0.037,
        [
            (0, 0.141),
            (0.029, 0.154),
            (0.048, 0.149),
            (0.069, 0.112),
            (0.153, 0.1),
            (0.224, 0.047),
            (0.244, 0.057),
            (0.346, 0.023),
        ],
        0,
        16,
    )
    brass.ball(0, 0.99, knot.z + 0.022, 0.043, 0.041, 0.043, 0)
    m.emit("Nandi • ears, eyelids and carved mala", section, t, rock)
    incision.emit("Nandi • nostrils and lip seam", section, t, shade)
    brass.emit("Nandi • neck bells and gold braid", section, t, gold)
    ash.emit("Nandi • pleated silk and sacred ash", section, t, milk)
    red.emit("Nandi • silk selvedge and vermilion", section, t, saffron)
