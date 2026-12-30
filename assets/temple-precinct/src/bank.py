"""Water-level colour test. One imported GLB, local origin, two painted flats, a few lotus flowers.
The set is in camera space, built without game data, and excluded from the assets.
"""

from studio import reset, work, models, here, views, lens, setshot
import bpy, random, sys, math, numpy as np
from math import sin, cos, tau, pi
from mathutils import Vector as V
from functools import lru_cache
from pathlib import Path

Z = V((0, 0, 1))
R = random.Random(72)
r = R.uniform
pick = R.choice


@lru_cache(None)
def color(hex):
    return V(tuple(((v / 255 + 0.055) / 1.055) ** 2.4 for v in bytes.fromhex(hex)))


def rgba(s, f=1):
    return (*(color(s) * f), 1.0)


def material(name):
    m = bpy.data.materials.new("STUDIO • " + name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    return m, t


def node(t, k, x, y):
    a = t.nodes.new("ShaderNode" + k)
    a.location = (x, y)
    return a


def mesh(grp, name, points, faces, mat, cols=None):
    a = bpy.data.meshes.new(name)
    a.from_pydata(points, [], faces)
    if cols:
        attr = a.color_attributes.new(
            name="Pigment", domain="POINT", type="FLOAT_COLOR"
        )
        attr.data.foreach_set("color", np.asarray(cols, dtype="f").ravel())
    a.materials.append(mat)
    ob = bpy.data.objects.new("STUDIO • " + name, a)
    grp.objects.link(ob)
    return ob


def flat(grp, name, origin, U, R, alpha=False, flip=False):
    m, t = material(name)
    img = bpy.data.images.load(str(work / (name + ".png")), check_existing=True)
    if not img.packed_file:
        img.pack()
    tx = node(t, "TexImage", -535, 218)
    tx.image = img
    em = node(t, "Emission", -195, 207)
    t.links.new(tx.outputs[0], em.inputs[0])
    out = node(t, "OutputMaterial", 292, 173)
    light = em
    if alpha:
        tr = node(t, "BsdfTransparent", -176, -90)
        light = node(t, "MixShader", 56, 122)
        t.links.new(tx.outputs[1], light.inputs[0])
        t.links.new(tr.outputs[0], light.inputs[1])
        t.links.new(em.outputs[0], light.inputs[2])
    t.links.new(light.outputs[0], out.inputs[0])
    a = R * 2112 / 1800
    P = [
        origin + U * f * a + Z * g * R
        for f, g in [(-1, -0.2), (1, -0.2), (1, 1.08), (-1, 1.08)]
    ]
    o = mesh(grp, name, P, [(0, 1, 2, 3)], m)
    o.data.uv_layers.new(name="Paint").data.foreach_set(
        "uv",
        np.array(
            [1, 0, 0, 0, 0, 1, 1, 1] if flip else [0, 0, 1, 0, 1, 1, 0, 1], dtype="f"
        ),
    )
    return o


def ripple(group, U, F):
    m, t = material("Lacquered jade")
    tc = node(t, "TexCoord", -1250, 80)
    stretch = node(t, "VectorMath", -1060, 102)
    stretch.operation = "MULTIPLY"
    stretch.inputs[1].default_value = (13, 46, 1)
    t.links.new(tc.outputs["Generated"], stretch.inputs[0])
    noise = node(t, "TexNoise", -814, 80)
    t.links.new(stretch.outputs[0], noise.inputs[0])
    noise.inputs["Scale"].default_value = 3.7
    noise.inputs["Detail"].default_value = 2.2
    noise.inputs["Roughness"].default_value = 0.448
    bump = node(t, "Bump", -512, -92)
    bump.inputs["Strength"].default_value = 0.31
    bump.inputs["Distance"].default_value = 0.0097
    t.links.new(noise.outputs[0], bump.inputs["Height"])
    spec = node(t, "BsdfAnisotropic", -249, 78)
    spec.inputs["Roughness"].default_value = 0.002
    spec.inputs["Color"].default_value = (0.62, 0.78, 0.73, 1)
    t.links.new(bump.outputs["Normal"], spec.inputs["Normal"])
    gloss = node(t, "ValToRGB", -520, 363)
    gloss.color_ramp.elements[0].color = rgba("071d28")
    gloss.color_ramp.elements[1].color = rgba("217d70")
    t.links.new(noise.outputs[0], gloss.inputs[0])
    under = node(t, "Emission", -152, 324)
    t.links.new(gloss.outputs[0], under.inputs[0])
    under.inputs["Strength"].default_value = 0.22
    mix = node(t, "AddShader", 87, 155)
    t.links.new(under.outputs[0], mix.inputs[0])
    t.links.new(spec.outputs[0], mix.inputs[1])
    t.links.new(mix.outputs[0], node(t, "OutputMaterial", 329, 172).inputs[0])
    pts = [(x, y, 0) for x, y in [(-20, -28), (20, -28), (20, 1), (-20, 1)]]
    ob = mesh(group, "Ripple cloth", pts, [(0, 1, 2, 3)], m)
    ob.rotation_euler.z = math.atan2(U.y, U.x)
    ob.location.z = -0.319


class Paint:
    def __init__(self):
        self.pts = []
        self.fs = []
        self.col = []

    def poly(self, pts, c, v=1):
        i = len(self.pts)
        self.pts.extend(pts)
        self.fs.append(tuple(range(i, i + len(pts))))
        self.col.extend([rgba(c, v)] * len(pts) if isinstance(c, str) else c)

    def dab(self, p, d, w, c, k=1):
        self.poly(
            [
                p - d * 0.56 + w * 0.12,
                p - d * 0.26 + w * 0.41,
                p + d * 0.31 + w * 0.31,
                p + d * 0.59 - w * 0.12,
                p + d * 0.09 - w * 0.54,
                p - d * 0.25 - w * 0.31,
            ],
            c,
            k,
        )

    def flush(self, grp, name):
        mat, t = material(name)
        tx = node(t, "VertexColor", -456, 66)
        tx.layer_name = "Pigment"
        em = node(t, "Emission", -165, 115)
        t.links.new(tx.outputs[0], em.inputs[0])
        t.links.new(em.outputs[0], node(t, "OutputMaterial", 122, 133).inputs[0])
        mesh(grp, name, self.pts, self.fs, mat, self.col)

    def lotus(self, p, s, open):
        for i in range(20):
            t = i * 2.4
            d = V((sin(t), cos(t), 0))
            w = V((d.y, -d.x, 0))
            L = s * (1.02 - i * 0.028) * r(0.88, 1.17) * open
            h = s * r(0.69, 1.13) * (1.42 - 0.51 * open + 0.016 * i)
            a = p + d * s * 0.046
            b = p + d * 0.41 * L + Z * (h * 0.355)
            c = p + d * 0.69 * L + Z * (h * 0.719)
            tip = p + d * L + Z * h
            for sg in [-1, 1]:
                side = w * s * sg
                f = 1 if sg > 0 else 0.71
                n = r(0.76, 1.22)
                if i < 6:
                    cols = [
                        rgba("bb2847", n),
                        rgba("ed5669", n),
                        rgba("ff8781", n * f),
                        rgba("ffe19a", n * f),
                        rgba("fff9ca", n),
                    ]
                else:
                    cols = [
                        rgba("df656c", n),
                        rgba("ff9880", n),
                        rgba("ffc785", n * f),
                        rgba("ffdca1", n * f),
                        rgba("fffbde", n),
                    ]
                v = b + side * 0.283 - Z * 0.08 * s
                u = c + side * 0.218 + d * s * 0.042
                self.poly([a, v, b], [cols[0], cols[1], cols[2]])
                self.poly([b, v, u, c], [cols[2], cols[1], cols[2], cols[4]])
                self.poly([c, u, tip], [cols[4], cols[3], cols[4]])
        for i in range(18):
            self.dab(
                p + V((r(-0.31, 0.31), r(-0.31, 0.31), r(0.56, 0.81))) * s,
                Z * s * 0.157,
                V((0.077, 0.09, 0.02)) * s,
                "ffdf57",
                1.09,
            )

    def pad(self, p, s):
        a = r(0, tau)
        k = r(0.73, 1.14)
        c = pick(["37672e", "4e8737", "3d7550", "2d724b", "265749", "689740"])
        for j in range(17):
            A = a + j * 0.351
            B = A + 0.351
            d = V((sin(A), cos(A), 0.022 + 0.017 * sin(A * 6))) * s
            f = V((sin(B), cos(B), 0.022 + 0.017 * sin(B * 6))) * s
            self.poly(
                [p, p + d, p + f],
                [rgba("13443c"), rgba(c, k), rgba(c, k * r(0.82, 1.18))],
            )
            if j % 3 == 1:
                self.dab(
                    p + d * 0.78 + Z * 0.003,
                    d * 0.39,
                    (f - d) * 0.52,
                    pick(["728d39", "95a744", "64a353"]),
                    k,
                )

    def bank(self, U, F, edge, width):
        def p(x, y, z):
            return U * x + F * y + Z * z

        front = -edge
        self.poly(
            [
                p(x, y, -0.0003)
                for x, y in [(-23, front), (23, front), (23, 17), (-23, 17)]
            ],
            "203237",
        )
        for j in range(-24, 24):
            a = j * 1.01
            b = a + 1.01
            self.poly(
                [p(a, front, -0.5), p(b, front, -0.5), p(b, front, 0), p(a, front, 0)],
                [rgba("0e252d"), rgba("143736"), rgba("304042"), rgba("263638")],
            )
            for i in range(17):
                z = r(-0.31, -0.013)
                self.dab(
                    p(r(a, b), front - r(0.001, 0.009), z),
                    p(r(0.067, 0.91), 0, r(-0.033, 0.024)),
                    p(0.03, 0, r(0.019, 0.103)),
                    pick(["433e43", "192d33", "12252b", "263d37", "1b353a", "344442"]),
                    r(0.65, 1.21),
                )
        for i in range(1797):
            x = r(-15, 15)
            y = r(front + 0.18, 7)
            k = min(1, max(0.041, (abs(x) - 0.32 * width) * 0.78)) * (
                0.76 + 0.24 * sin(x * 1.18 - y)
            )
            self.dab(
                p(x, y, r(0.0001, 0.0004)),
                p(r(0.066, 1.89), r(-0.18, 0.24), 0),
                p(-0.05, r(0.056, 0.51), 0),
                pick(["5e6651", "867952", "cfac63", "6a8044", "8b9358"]),
                max(k, 0.221) * r(0.161, 0.27),
            )
        for sg in [-1, 1]:
            for j in range(121):
                x = sg * r(width * 0.58, width * 1.29)
                y = r(front + 0.53, 3.79)
                start = p(x, y, -0.0003)
                h = max(0.11, r(0.41, 1.28) * (abs(x) / width - 0.41) * 1.84)
                sun = r(0.21, 1.15) * (0.79 + 0.34 * sin(x * 1.53 + y * 0.34))
                for i in range(14):
                    a = r(-1, 1)
                    d = p(
                        a * h * 0.61,
                        r(-0.36, 0.43) * h,
                        h * r(0.56, 1.22) * (1.01 - a * a * 0.521),
                    )
                    w = U * h * r(0.029, 0.111)
                    c = pick(["1c5041", "305733", "25603f", "24553a", "417339"])
                    bend = p(a * 0.34, -0.12, 0.182) * h
                    b = r(0.72, 1.28)
                    for part in range(4):

                        def vein(f):
                            return start + f * d + bend * sin(pi * f)

                        t = part / 4
                        l = vein(t)
                        q = vein(t + 0.25)
                        m = w * (sin(pi * t) ** 0.7)
                        n = w * (abs(sin(pi * (t + 0.25))) ** 0.7)
                        self.poly([l - m, l, q, q - n], c, b * (0.14 + 0.72 * t) * sun)
                        self.poly([l, l + m, q + n, q], c, b * (0.36 + 1.34 * t) * sun)
                        if part == 2:
                            self.dab(
                                l + (q - l) * 0.44 - F * 0.007,
                                q - l,
                                m * 0.68,
                                "92a53f" if sun > 0.49 else "427247",
                                b * 0.82 * sun,
                            )
                    for v in range(4):
                        q = (
                            start
                            + p(r(-0.261, 0.261), r(-0.28, -0.09), r(0.011, 0.18)) * h
                        )
                        self.dab(
                            q,
                            p(r(0.08, 0.56), 0, r(-0.12, 0.28)) * h,
                            p(0, 0, r(0.04, 0.26)) * h,
                            pick(["102823", "173936", "133428", "255138"]),
                            r(0.52, 1.02),
                        )
                if R.random() < 0.133:
                    for i in range(26):
                        self.dab(
                            start
                            + p(r(-0.24, 0.24), r(-0.22, 0.21), r(0.75, 1.13)) * h,
                            p(r(-0.09, 0.083), 0, 0.076),
                            p(0.071, 0, 0.009),
                            pick(["ca4053", "f16749", "ff9367", "eec374"]),
                            sun,
                        )

    def water(self, U, F, dist, width, cam, angle, edge):
        z = -0.298
        for side, x, frac, radius in [
            (-1, 0.44, 0.325, 0.147),
            (1, 0.71, 0.49, 0.119),
            (-1, 0.74, 0.604, 0.095),
            (1, 0.54, 0.627, 0.081),
        ]:
            t = min(dist - edge - 0.61, dist * frac)
            x *= side * t * angle
            if width > 5.25:
                x *= -1
            for j in range(17):
                m = x + r(-1.04, 1.05)
                n = t + r(-0.648, 0.661)
                q = U * m + F * (n - dist) + Z * (z + r(0, 0.006))
                self.pad(q, r(0.065, 0.25))
            for k in range(2 if side < 0 and frac < 0.4 else 1):
                m = x + r(-0.13, 0.14) + k * side * 0.485
                n = t + k * r(0.19, 0.61)
                a = U * m + F * (n - dist)
                root = a + Z * (z + 0.016)
                h = radius * r(1.28, 1.71)
                b = root + Z * h + U * r(-0.109, 0.109)
                self.poly(
                    [root - U * 0.009, root + U * 0.009, b + U * 0.006, b - U * 0.006],
                    "528044",
                )
                self.lotus(b, radius * (1 - k * 0.3), r(0.76, 1.12))
        for i in range(466):
            n = r(2.4, dist - edge)
            x = r(-0.88, 0.88) * n * angle
            k = 0.34 + 0.66 * abs(sin(x * 1.19 + n * 1.78))
            self.dab(
                U * x + F * (n - dist) + Z * (-0.316),
                U * r(0.021, 0.392),
                F * r(0.004, 0.035),
                pick(["245b58", "143d41", "347263", "499080", "123831", "3a7770"]),
                k,
            )
        for i in range(27):
            n = r(dist * 0.25, dist - edge)
            x = r(-0.81, 0.82) * n * angle
            self.dab(
                U * x + F * (n - dist) + Z * (-0.314),
                U * r(0.026, 0.085),
                F * 0.071,
                pick(["dc5043", "a54943", "ffbe89"]),
                r(0.54, 1.1),
            )


# Standalone camera parameters, unrelated to game or map coordinates.
presets = {
    "Pool": (14.04, 0.362, 0.659, 1.908, 29, 3.61, 4.47),
    "Crown": (17.01, 0.345, 0.722, 2.558, 30, 5.044, 5.58),
    "Vault": (16.13, -0.27, 0.86, 2.411, 31, 4.78, 5.45),
    "Square": (16.25, -0.451, 0.76, 2.484, 30, 4.848, 5.69),
    "Lotus": (16.02, 0.291, 0.889, 2.52, 31, 4.804, 5.68),
    "Walk": (21.18, 0.335, 1.581, 1.65, 37, 5.891, 12.54),
}


def shot(key):
    R.seed(481 + list(presets).index(key) * 94)
    d, a, eye, aim, mm, edge, width = presets[key]
    U, F = V((cos(a), -sin(a), 0)), V((sin(a), cos(a), 0))
    sc = reset()
    sc.cycles.max_bounces = 1
    sc.cycles.glossy_bounces = 1
    sc.cycles.transparent_max_bounces = 5
    sc.cycles.use_adaptive_sampling = False
    sc.cycles.use_denoising = False
    grp = bpy.data.collections.new("STUDIO • Painted estuary")
    sc.collection.children.link(grp)
    bpy.ops.import_scene.gltf(filepath=str(models / (key + ".glb")))
    obj = bpy.context.selected_objects[0]
    assert len(bpy.context.selected_objects) == 1
    # Blender imports KHR_materials_unlit with a camera-only switch. Expose
    # the same texture × colour shader to the single reflected bounce as well.
    graph = obj.data.materials[0].node_tree
    shader = next(n for n in graph.nodes if n.type == "EMISSION")
    out = next(n for n in graph.nodes if n.type == "OUTPUT_MATERIAL")
    graph.links.new(shader.outputs[0], out.inputs["Surface"])
    for m in bpy.data.images:
        if m.source == "FILE" and not m.packed_file:
            m.pack()
    name = key + "-bank"
    cam = -F * d + Z * eye
    fov = 18 / mm
    lens(sc, grp, name, (cam, Z * aim, mm, 1940, 1144))
    # Set the two flats in camera space.
    flat(
        grp,
        "delta",
        F * 19 - Z * 2.15,
        (U),
        (d + 19) * fov * 1.094,
        False,
        key in ("Vault", "Square"),
    )
    flat(
        grp,
        "fringe",
        -F * (d * 0.382) + Z * (eye - 0.202),
        U,
        (d * 0.618) * fov * 1.206 if key != "Walk" else (d * 0.618) * fov * 1.297,
        True,
        key in ("Crown", "Pool"),
    )
    ripple(grp, U, F)
    art = Paint()
    art.bank(U, F, edge, width)
    art.water(U, F, d, width, cam, fov, edge)
    art.flush(grp, "Lotuses and bank")
    final = "final" in sys.argv
    setshot(sc, name, final)
    if final and key in ("Pool", "Crown"):
        sc.render.filepath = "//views/" + name + ".png"
        for scr in bpy.data.screens:
            for area in scr.areas:
                if area.type == "VIEW_3D":
                    space = area.spaces.active
                    space.region_3d.view_perspective = "CAMERA"
                    space.region_3d.view_camera_zoom = -3
                    space.overlay.show_overlays = False
                    space.shading.type = "MATERIAL"
        bpy.ops.wm.save_as_mainfile(
            filepath=str(here / (key + "-bank.blend")), compress=True
        )
    sc.render.filepath = str((views if final else work) / (name + ".png"))
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    for key in presets:
        if key in sys.argv or "every" in sys.argv:
            shot(key)
