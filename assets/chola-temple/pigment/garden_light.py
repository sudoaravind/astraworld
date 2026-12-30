"""A painted tank study. The flight map shares the palms, brush masks and lotus beds."""

import bpy
import random
import numpy as np
from mathutils import Vector
from math import sin, cos, tau, pi, exp, radians
from pathlib import Path
import OpenImageIO as oiio

folder = Path(__file__).resolve().parent
rand = random.Random(3641)
R = rand.uniform
pick = rand.choice
V = lambda x, y, z: Vector((x, y, z))
Y = V(0, 1, 0)


def radial(a):
    return V(cos(a), 0, sin(a))


def rgb(s):
    if type(s) != str:
        return s
    return Vector(tuple(v / 255 for v in bytes.fromhex(s)))


def blend(a, b, t):
    return rgb(a).lerp(rgb(b), min(1.0, max(0.0, t)))


def tufts():
    # Block in a dark centre, then drag a series of flat, serrated strokes
    # across it. The last row is for thin branches, water and high cloud.
    n = 256
    pic = np.zeros((4 * n, 4 * n, 4), np.uint8)
    r = random.Random(9174)
    u = r.uniform
    for k in range(16):
        sheet = pic[(k // 4) * n : (k // 4 + 1) * n, (k % 4) * n : (k % 4 + 1) * n]

        def mark(x, y, w, h, a, value, torn):
            cx, cy = int(n * x), int(n * y)
            dx, dy = (
                int((w * abs(cos(a)) + h * abs(sin(a))) * n * 1.2) + 1,
                int((h * abs(cos(a)) + w * abs(sin(a))) * n * 1.2) + 1,
            )
            x0, x1 = max(4, cx - dx), min(n - 4, cx + dx)
            y0, y1 = max(4, cy - dy), min(n - 4, cy + dy)
            if x1 <= x0 or y1 <= y0:
                return
            v, b = np.mgrid[y0:y1, x0:x1].astype("f")
            v -= cy
            b -= cx
            f = (b * cos(a) + v * sin(a)) / (n * w)
            g = (v * cos(a) - b * sin(a)) / (n * h)
            s = g + np.sin(4 * f) * 0.083
            rag = 0.14 * np.sin(s * 11.13) + 0.082 * np.sin(s * 53.2) + 0.107 * np.sin(s * 107)
            clip = (abs(f + 0.13 * g) + 0.51 * abs(s) ** 3 + 0.16 * f * f + torn * rag < 1) & (
                abs(s) < 1 + 0.057 * np.sin(f * 23)
            )
            val = np.clip(value + g * 9 + 5 * np.sin(59 * g + f), 0, 255).astype("uint8")
            cut = sheet[y0:y1, x0:x1]
            cut[clip, :3] = val[clip, None]
            cut[clip, 3] = 255

        if k <= 11:
            slope = u(-0.58, 0.58)
            for j in range(82 if k < 8 else 23):
                a = u(0, tau)
                d = u(0.02, 0.377)
                z = 0.52 + d * sin(a) * 0.85
                w = u(0.093, 0.203) if k < 8 else u(0.041, 0.114)
                mark(
                    0.5 + d * cos(a),
                    z,
                    w,
                    w * u(0.25, 0.62),
                    slope + u(-0.82, 0.82),
                    u(153, 228) + 34 * (0.5 - z),
                    0.7,
                )
            for j in range(133 if k < 8 else 60):
                a = u(0, tau)
                d = u(0.1, 0.476)
                w = u(0.014, 0.086)
                mark(
                    0.5 + d * cos(a),
                    0.5 + d * sin(a) * 0.88,
                    w,
                    w * u(0.16, 0.39),
                    slope + u(-0.89, 0.89),
                    u(145, 257),
                    0.6,
                )
        else:
            for j in range(15):
                mark(
                    u(0.38, 0.62),
                    u(0.32, 0.65),
                    u(0.19, 0.47),
                    u(0.04, 0.24),
                    u(-0.075, 0.051),
                    u(190, 255),
                    0.89,
                )
    target = folder.parent / ".work" / "fronds.png"
    out = oiio.ImageOutput.create(str(target))
    spec = oiio.ImageSpec(n * 4, n * 4, 4, oiio.UINT8)
    out.open(str(target), spec)
    out.write_image(pic)
    out.close()
    return target


def surface(name, mask=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()

    def node(kind, x, y):
        t = tree.nodes.new("ShaderNode" + kind)
        t.location = (x, y)
        return t

    link = tree.links.new
    color = node("VertexColor", -550, 0)
    color.layer_name = "Wash"
    paint = node("Emission", 100, 65)
    result = paint.outputs[0]
    if mask:
        tex = node("TexImage", -625, 330)
        tex.image = bpy.data.images.load(str(mask))
        tex.image.pack()
        mix = node("MixRGB", -202, 65)
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 1
        link(color.outputs[0], mix.inputs[1])
        link(tex.outputs[0], mix.inputs[2])
        link(mix.outputs[0], paint.inputs[0])
        edge = node("Math", 66, 315)
        edge.operation = "GREATER_THAN"
        edge.inputs[1].default_value = 0.41
        link(tex.outputs[1], edge.inputs[0])
        air = node("BsdfTransparent", 95, 190)
        mix = node("MixShader", 324, 174)
        link(edge.outputs[0], mix.inputs[0])
        link(air.outputs[0], mix.inputs[1])
        link(result, mix.inputs[2])
        result = mix.outputs[0]
    else:
        link(color.outputs[0], paint.inputs[0])
    link(result, node("OutputMaterial", 525, 150).inputs[0])
    return mat


class Paint:
    def __init__(self):
        self.v = []
        self.f = []
        self.c = []
        self.uv = []

    def quad(self, p, c, tile=None):
        i = len(self.v)
        self.v.extend([(x, 17.57591 - z, y) for x, y, z in p])
        self.c.extend(c)
        self.f.append((i, i + 1, i + 2, i + 3))
        if tile != None:
            self.uv.extend(
                [
                    ((tile % 4 + u) * 0.25, 1 - (tile // 4 + v) * 0.25)
                    for u, v in [(0, 1), (1, 1), (1, 0), (0, 0)]
                ]
            )

    def dab(self, p, u, v, c1, c2=None, k=None):
        d = u * 0.5
        g = v * 0.5
        a = rgb(c1)
        b = rgb(c2) if c2 is not None else a
        self.quad([p - d - g, p + d - g, p + d + g, p - d + g], [a, a, b, b], k)

    def emit(self, name, coll, mat):
        if not self.v:
            return
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.v, [], self.f)
        mesh.materials.append(mat)
        col = mesh.color_attributes.new(name="Wash", type="BYTE_COLOR", domain="POINT")
        buffer = np.ones((len(self.c), 4), "f")
        buffer[:, :3] = np.clip(np.array(self.c), 0, 1)
        col.data.foreach_set("color_srgb", buffer.ravel())
        if self.uv:
            layer = mesh.uv_layers.new(name="Spatter")
            layer.data.foreach_set("uv", np.array(self.uv, dtype="f").ravel())
        mesh.update()
        ob = bpy.data.objects.new(name, mesh)
        coll.objects.link(ob)
        ob.visible_shadow = False


def woodland_painter(leaf, sun=lambda a: 0):
    def woodland(x, z, h, w, tone, distant=False):
        o = V(x, h, z)
        # Rising scalloped shelves, then just a few rakes at their lit tips.
        for i in range(10 if distant else 18):
            a = i * 2.4
            b = R(0.11, 0.88)
            p = o + radial(a) * (w * b) + Y * (w * (0.69 - b) * 0.58)
            span = w * R(0.51, 1.03)
            warm = max(0, cos(a + pi) * 0.82 + 0.18) * R(0.25, 1)
            col = blend("071f29", "104842", R(0, 0.68) + warm * 0.46)
            if distant:
                col = blend(col, "599195", 0.34 + 0.41 * sun(a) * 0.4)
            light = blend(col, tone, R(0.14, 0.79) * warm + 0.12)
            d = radial(a + pi / 2) * span + Y * (span * R(-0.19, 0.19))
            l = Y * (span * 0.87) + radial(a) * R(-1, 1)
            leaf.dab(p, d * 1.49, l * 1.1, col, light * 1.33, i % 8)
            leaf.dab(p, d * 1.35, radial(a) * span + Y * (span * 0.28), light, light * 1.25, (i + 4) % 8)
            # The highlights share the first stroke's two axes. Give each
            # its own plane, 2 mm apart, including in the reflected view.
            layer = d.cross(l).normalized() * 0.002
            for j in range(2 if distant else 7):
                q = p + d * R(-0.52, 0.52) + l * R(0.09, 0.39) + layer * (j + 1)
                tint = blend(light, tone, R(0.17, 0.8) * warm)
                brush = R(0.24, 0.74)
                leaf.dab(
                    q,
                    d * brush,
                    l * (brush * 0.61),
                    tint * 1.1,
                    tint * R(1.21, 1.65),
                    pick([0, 1, 3, 6, 9, 10]),
                )

    return woodland


def palm_painter(solid, trunks=None):
    stems = trunks or solid
    def palm(x, z, h, size=1, brightness=1):
        foot = V(x, -1, z)
        lean = radial(R(0, tau)) * R(0.08, 0.27) * h

        def stem(t):
            return foot + Y * (h + 1) * t + lean * (0.7 * t * t + 0.3 * t) + V(0.58 * sin(4 * t), 0, 0)

        for j in range(13):
            for i in range(6):
                pts = []
                cs = []
                for k, l in [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]:
                    r = radial(k * tau / 6)
                    pts.append(stem(l / 13) + r * size * (0.103 + 0.18 * (1 - l / 13) ** 2))
                    cs.append(blend("142530", "b47c44", (l / 13) * max(0, -r.x)) * brightness)
                stems.quad(pts, cs)
        o = stem(1)
        for j in range(16):
            a = j * 2.4
            forward = radial(a)
            side = radial(a + pi / 2)
            tip = R(-0.76, 0.56)
            reach = size * R(2.6, 4.9)
            highlight = min(1, max(0.04, tip + 0.16 - 0.42 * cos(a)))
            base = blend("06222a", "426632", 0.5 * highlight)
            light = blend("0e4538", "e0ca58", highlight)

            def point(t):
                return o + reach * (
                    forward * t + Y * (tip * t + 0.39 * sin(t * 2.96) - 0.28 * t * t) + side * (0.21 * t * t)
                )

            for i in range(14):
                t = i / 14
                p, q = point(t), point(t + 1 / 14)
                for s in (-1, 1):
                    v = side * s * reach * (0.043 + 0.125 * sin(t * pi) ** 0.71)
                    e = (forward * (0.063 + 0.12 * t) + Y * (-0.036 - 0.21 * sin(t * pi))) * reach
                    ink = blend(base, light, R(0.34, 0.91)) * brightness
                    solid.quad(
                        [p, q, q + v * 0.71 + e * 0.71, p + v * 0.67 + e * 0.58],
                        [ink * 1.1, ink, ink * 0.58, ink * 0.6],
                    )
                    for k in range(2):
                        d = (v + e) * R(0.87, 1.25)
                        r = p.lerp(q, k * 0.5)
                        tcol = blend(ink, light * brightness, R(0.08, 0.6))
                        solid.quad(
                            [r, r.lerp(q, 0.44), r.lerp(q, 0.18) + d, r + d],
                            [tcol, tcol, tcol * 0.67, tcol * 0.5],
                        )

    return palm


def lotuses(solid, x, z, r):
    for i in range(int(r * r * 2)):
        p = V(x + R(-r, r), -1.023 + R(0, 0.043), z + R(-r, r))
        size = R(0.13, 0.44)
        hue = pick(["227468", "2e6950", "759838", "29794a"])
        a = R(0, tau)
        for j in range(9):
            point = lambda i: p + radial(a + i * 0.64) * size + Y * (0.01 + 0.022 * sin(a + i * 0.64))
            solid.quad(
                [p, point(j), point(j + 1), p + Y * 0.002],
                [rgb(hue) * 0.8, rgb(hue) * 1.22, rgb(hue) * 1.15, rgb(hue) * 0.81],
            )
        if i % 8 == 0:
            q = p + Y * R(0.11, 0.28)
            w = V(0.015, 0, 0)
            solid.quad(
                [p - w, p + w, q + w, q - w], list(map(rgb, ["376635", "1e5d32", "bb7a45", "bc9645"]))
            )
            for j in range(15):
                axis = radial(j * 2.4)
                wid = radial(j * 2.4 + 1.57) * 0.044
                end = q + axis * R(0.06, 0.184) + Y * R(0.08, 0.203)
                solid.quad(
                    [q, (q + end) * 0.5 - wid, end, (q + end) * 0.5 + wid],
                    list(map(rgb, ["ac2b56", "ff5276", "ffdda5", "ff8295"])),
                )


def stage(scene, coll):
    body = surface("Study • sky and stems")
    bristles = surface("Study • broken paint", tufts())
    solid = Paint()
    leaf = Paint()

    # The bright aperture sits west of the tower, above three receding ridges.
    def ring(radius, rows):
        for i in range(184):
            a = i * tau / 184
            b = (i + 1) * tau / 184
            for j in range(1, len(rows)):

                def point(a, k):
                    y, c = rows[k](a)
                    return radial(a) * radius + Y * y + V(0, 0, max(0, sin(a)) * 58), rgb(c)

                q = [point(a, j - 1), point(b, j - 1), point(b, j), point(a, j)]
                solid.quad([o[0] for o in q], [o[1] for o in q])

    def sun(a):
        return max(0, -0.84 * cos(a) - 0.54 * sin(a)) ** 5

    sky(coll)
    for j, (rad, peak, base, tint) in enumerate(
        [(139, 32, "9ed5d4", "75b5c6"), (114, 23, "76b8b7", "4a8da0"), (86, 12, "478488", "326674")]
    ):

        def edge(a):
            ht = peak * (
                1
                + 0.183 * sin(a * 6 + j)
                + 0.27 * sin(4 * a + 2 * j)
                + 0.127 * sin(12 * a + j)
                + 0.063 * sin(a * 23)
            )
            return ht, blend(tint, "e0eee1", sun(a) * 0.64)

        ring(rad, [lambda a: (-12, base), lambda a: (1, blend(base, "d1eee0", sun(a) * 0.76)), edge])

    woodland = woodland_painter(leaf, sun)
    for i in range(92):
        a = i * tau / 92
        p = radial(a) * R(59, 74)
        if p.z > 19:
            p.z += 85
        woodland(
            p.x,
            p.z,
            R(1, 4 if p.x > 34 and p.z > 100 else 14),
            R(5, 13),
            pick(["86994c", "5f9e75", "357466"]),
            True,
        )
    for i in range(45):
        x = R(-52, 52)
        for z in [R(-47, -34), R(124, 134)]:
            woodland(x, z, R(0, 15 if z < 0 else 9), R(4, 11), pick(["9fbc54", "87a540", "417952"]))
    for s in [-1, 1]:
        for i in range(37):
            z = R(-36, 103)
            if s == 1 and z > 23:
                continue
            woodland(R(35, 46) * s, z, R(0.5, 13), R(3, 9), pick(["6e993c", "497744", "a6b849"]))
    finish(scene, coll, solid, leaf, body, bristles, woodland)
    haze(body, 52, 165, "a3d9de", 0.48)
    haze(bristles, 54, 152, "a3d9de", 0.49)
    haze(next(m for m in bpy.data.materials if "Broken light" in m.name), 16, 155, "85b8c2", 0.078)


def finish(scene, coll, solid, leaf, body, bristles, woodland):
    palm = palm_painter(solid)
    for x, z, h in [
        (-16, -19, 16),
        (-19, 40, 19),
        (-22, 49, 14),
        (-24, 24, 12),
        (20, -17, 16),
        (23, -20, 20),
        (20, 18, 9),
        (27, 8, 16),
        (24, 40, 10),
        (-11, 104, 20),
        (9, 107, 13),
        (-6, 101, 17),
    ]:
        palm(x, z, h, R(0.88, 1.35))
    for k in range(34):
        palm(R(-47, 46), R(-42, -30), R(10, 24), R(0.8, 1.19), R(0.79, 1.1))
    for k in range(20):
        s = pick([-1, 1])
        palm(s * R(31, 36), R(-25, 57 if s < 0 else 19), R(7, 19), R(0.85, 1.4))
    for x, z, h, w in [
        (-23, 47, 6, 8),
        (-21, 50, 2, 5),
        (-21, 29, 3, 5),
        (22, -12, 6, 8),
        (18, -20, 6, 5),
        (20, 19, 3, 6),
        (22, 26, 3, 7),
        (26, 40, 6, 8),
        (-24, -23, 5, 9),
        (18, 50, 1, 5),
        (-18, -17, 2, 7),
    ]:
        woodland(x, z, h, w, "94aa41")
    for s in [-1, 1]:
        for i in range(19):
            woodland(s * R(24, 28), R(53, 106), R(0.03, 3.28), R(2, 5), pick(["9ba537", "749747", "28604c"]))
    for s in [-1, 1]:
        for i in range(22):
            woodland(
                s * R(18, 29), R(-29, 36), R(0.6, 2.8), R(1.5, 5.1), pick(["809832", "4e752b", "639447"])
            )
    for i in range(16):
        woodland(R(20, 29), R(-17, 7), R(5, 11), R(3, 6), pick(["808f2d", "5e9033"]))
    for i in range(28):
        woodland(R(31, 47), R(15, 61), R(0.4, 2.4), R(3.1, 5.8), "456f35")
    # Flakes of amber, loose lotus leaves and protruding buds at the waterline.
    for i in range(1350):
        p = V(R(-22, 22), -1.059 + R(0, 0.018), R(54.4, 99))
        u = V(R(0.12, 1.45), 0, 0)
        c = pick(["bfe2c6", "89cec3", "37838a", "184d5a"]) if p.x < 7 else pick(["1b6065", "123f50"])
        if abs(p.x) < 6 and R(0, 1) < 0.28:
            c = pick(["f9c376", "cb8d5a"])
        leaf.dab(p, u, V(0, 0, R(0.043, 0.29)), c, k=12 + i % 4)
    for x, z, r in [
        (5.75, 84, 1.9),
        (10.65, 83.5, 1.5),
        (8.8, 81.6, 0.8),
        (-13, 57, 5),
        (-14, 65, 4),
        (11, 58, 5),
        (16, 70, 4),
        (-4.2, 66, 1.8),
        (-4.2, 81, 4),
        (7, 59, 1.6),
    ]:
        lotuses(solid, x, z, r)
    banyan(solid, leaf, woodland)
    for i in range(32):
        x = R(-15.3, -11.4)
        a = R(0, tau)
        p = V(x, -1.013 + R(0, 0.033), R(83.5, 87.7))
        d = R(0.089, 0.34)
        tint = rgb(pick(["247353", "274f38", "467137", "336d39"]))
        for j in range(12):
            e = p + radial(a + j * 0.49) * d
            f = p + radial(a + (j + 1) * 0.49) * d
            solid.quad([p, e, f, p + Y * 0.003], [tint * 0.54, tint * 1.25, tint, tint * 0.64])
        if i in (3, 12, 20, 28):
            b = p + Y * 0.24
            solid.quad([p, p + V(0.017, 0, 0), b + V(0.012, 0, 0), b], [tint] * 4)
            for j in range(19):
                e = radial(j * 2.4)
                w = radial(j * 2.4 + 1.57) * 0.055
                f = b + e * R(0.064, 0.171) + Y * R(0.091, 0.222)
                center = b.lerp(f, 0.43) + e * 0.021
                color = blend("b72550", "ff736d", j / 19)
                solid.quad(
                    [b, center - w, f, center + w], [rgb("ab273c"), color, rgb("ffdda2"), color * 1.32]
                )
    # A few seeds are caught by the light spilling through the portico.
    dust = random.Random(35).uniform
    for i in range(290):
        z = dust(17.8, 36.3)
        x = dust(-3.95, 3.92)
        y = dust(2.61, 6.8)
        k = dust(0.002, 0.014)
        if abs(x) < 1 and z < 18.3:
            continue
        p = V(x, y, z)
        a = V(k, 0, k * 0.6)
        b = Y * k * 0.87
        c = blend("a37a42", "ffdf83", dust(0, 1))
        solid.quad([p - a, p + b, p + a, p - b], [c * 0.76, c, c, c * 0.68])
    # Continue the eastern canopy down to the retaining wall.
    for z in range(72, 99, 4):
        woodland(28, z, R(4, 7), R(5, 8), "64853b")
    palm(34, 88, 14, 0.94)
    palm(36, 93, 11, 0.9)
    solid.emit("Banks • hills and palms", coll, body)
    leaf.emit("Grove • brush masses and ripple tips", coll, bristles)
    # Glossy reflection carries the actual colour of the painted building.
    water = bpy.data.materials.new("Study • jade reflection")
    water.use_nodes = True
    nt = water.node_tree
    node = nt.nodes.new
    link = nt.links.new
    bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    output = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    bs.inputs["Metallic"].default_value = 1
    bs.inputs["Base Color"].default_value = (0.46, 0.61, 0.55, 1)
    bs.inputs["Roughness"].default_value = 0.001
    bs.inputs["Emission Color"].default_value = (0.003, 0.043, 0.041, 1)
    bs.inputs["Emission Strength"].default_value = 1
    tc = node("ShaderNodeTexCoord")
    tc.location = (-1230, 320)
    scale = node("ShaderNodeVectorMath")
    scale.location = (-1020, 320)
    scale.operation = "MULTIPLY"
    scale.inputs[1].default_value = (0.37, 2.7, 1)
    link(tc.outputs["Object"], scale.inputs[0])
    tex = node("ShaderNodeTexNoise")
    tex.location = (-766, 320)
    tex.inputs["Scale"].default_value = 2
    tex.inputs["Detail"].default_value = 2
    link(scale.outputs[0], tex.inputs[0])
    bump = node("ShaderNodeBump")
    bump.location = (-433, 320)
    bump.inputs["Strength"].default_value = 0.69
    bump.inputs["Distance"].default_value = 0.012
    link(tex.outputs["Fac"], bump.inputs["Height"])
    link(bump.outputs[0], bs.inputs["Normal"])
    stroke = Paint()
    stroke.dab(V(0, -1.076, 91), V(48, 0, 0), V(0, 0, -81), "082a38")
    stroke.emit("Tank • mirror", coll, water)
    scene.cycles.max_bounces = 2
    scene.cycles.glossy_bounces = 1
    scene.cycles.transparent_max_bounces = 32

    def scout(name, p, q, f, width, height):
        camera = bpy.data.cameras.new(name)
        camera.lens = f
        camera.clip_start = 0.025
        camera.clip_end = 420
        camera["width"] = width
        camera["height"] = height
        ob = bpy.data.objects.new(name, camera)
        coll.objects.link(ob)
        point = lambda p: V(p[0], 17.57591 - p[2], p[1])
        ob.location = point(p)
        ob.rotation_euler = (point(q) - point(p)).to_track_quat("-Z", "Y").to_euler()

    scout("bank", (18.1, -0.71, 86), (1.28, 16, 24), 34, 1800, 1480)
    scout("flight", (-4.9, -0.71, 68), (-0.79, 4.87, 33), 29, 1910, 1040)
    scout("light", (3.8, 3.04, 18.26), (1.26, 4.45, 28), 20, 1810, 1040)
    scout("rise", (30, 14, 95), (1.8, 20, 17), 32, 1860, 1300)
    scout("pond", (10, 0.08, 88), (-4, 17, 15), 32, 1730, 1410)
    scout("low", (5.3, -0.77, 74.4), (-2, 8.1, 16), 28, 1900, 1210)
    scout("pilgrim", (-0.46, 3.18, 16.25), (0.74, 4.55, 23), 22, 1820, 1024)
    scout("petals", (0.42, 2.88, 22.23), (-0.6, 4.06, 29), 19, 1690, 1030)
    scout("roots", (-13.65, -0.55, 91.4), (1.1, 15.35, 18), 29, 1930, 1400)
    scout("reach", (-15.25, 0.06, 88.63), (0.6, 15.1, 10), 28, 1800, 1320)
    scout("shade", (-17.4, -0.8, 92.5), (2.3, 6.2, 19), 36, 1940, 1000)
    scout("shore", (7.85, -0.38, 86.5), (-2.8, 11, 13), 29, 1800, 1300)
    scout("under", (-8.87, 3.48, 21.66), (-2, 4.12, 21.5), 23, 1730, 1070)
    scout("inside", (0.51, 3.12, 24.2), (0.47, 4.46, 33.1), 23, 1770, 1030)
    scout("mural", (0.33, 4.04, 19.04), (1.5, 3.953, 20.04), 32, 1640, 1330)
    scout("foot", (-0.41, 2.805, 16.83), (1.64, 2.96, 19.69), 29, 1660, 1020)
    scout("lantern", (0.39, 3.26, 26.67), (1.31, 3.765, 28.9), 38, 1560, 1020)
    scout("cheek", (-2.28, 3.87, 42.2), (-0.08, 3.42, 44.63), 57, 1540, 1100)
    scout("cornice", (-14, 24.8, 18.2), (-3, 24.1, 7.7), 51, 1710, 1140)
    scout("lintel", (-3.3, 5.3, 39.87), (0, 7.78, 35.4), 33, 1690, 1130)
    scout("court", (24, 3.38, 50), (-0.21, 4.13, 25), 29, 1900, 1000)


def haze(mat, start, end, colour, amount):
    # Air perspective is a property of viewing distance. Keep it out of the export.
    nt = mat.node_tree
    n = next(n for n in nt.nodes if n.type == "EMISSION")
    old = n.inputs[0].links[0].from_socket
    node = nt.nodes.new
    link = nt.links.new
    cam = node("ShaderNodeCameraData")
    cam.location = (-700, -260)
    mix = node("ShaderNodeMixRGB")
    mix.location = (-149, -202)
    slope = node("ShaderNodeMapRange")
    slope.location = (-452, -268)
    slope.inputs[1].default_value = start
    slope.inputs[2].default_value = end
    slope.inputs[4].default_value = amount
    link(cam.outputs[2], slope.inputs[0])
    link(slope.outputs[0], mix.inputs[0])
    link(old, mix.inputs[1])
    mix.inputs[2].default_value = (*[t**2.2 for t in rgb(colour)], 1)
    link(mix.outputs[0], n.inputs[0])


def sky(coll):
    tex = folder.parent / ".work" / "sky.png"
    pixels = np.fromfile(tex.parent / "monsoon.raw", "uint8").reshape(2048, 8192, 3)
    output = oiio.ImageOutput.create(str(tex))
    output.open(str(tex), oiio.ImageSpec(8192, 2048, 3, oiio.UINT8))
    output.write_image(pixels)
    output.close()
    mat = bpy.data.materials.new("Study • monsoon light")
    mat.use_nodes = True
    nt = mat.node_tree
    shade = nt.nodes.new("ShaderNodeEmission")
    brush = nt.nodes.new("ShaderNodeTexImage")
    brush.image = bpy.data.images.load(str(tex))
    brush.image.pack()
    output = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    nt.links.new(brush.outputs[0], shade.inputs[0])
    nt.links.new(shade.outputs[0], output.inputs[0])
    brush.location = (-590, 410)
    shade.location = (-80, 390)
    sky = Paint()
    for i in range(200):
        for k in range(12):
            pos = []
            uv = []
            for x, y in [(i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1)]:
                u = x / 200
                v = y / 12
                pos.append(radial(u * tau) * 191 + Y * (191 * np.tan(v * 1.36 - 0.22)) + V(0, 0, 25))
                uv.append((u, v))
            sky.quad(pos, [rgb("ffffff")] * 4)
            sky.uv += uv
    sky.emit("Cumulus along the coast", coll, mat)


def banyan(solid, leaf, woodland, joint=V):
    # The court remains clear. One long root of the bank's canopy
    # supplies an extreme foreground to the low western flight.
    def limb(points, sizes):
        for i, (a, b) in enumerate(zip(points, points[1:])):
            for j in range(8):
                q = []
                cs = []
                for p, r, k in [
                    (a, sizes[i], j),
                    (a, sizes[i], j + 1),
                    (b, sizes[i + 1], j + 1),
                    (b, sizes[i + 1], j),
                ]:
                    angle = k * tau / 8
                    v = V(cos(angle), -0.63 * cos(angle) + 0.42 * sin(angle), sin(angle))
                    q.append(p + v * r)
                    cs.append(
                        blend("07151a", "23403c", 0.34 * cos(angle) + 0.39 * sin(angle) + R(-0.02, 0.18))
                    )
                solid.quad(q, cs)

    a = [
        joint(-24, -2, 83),
        joint(-22, 0.41, 82),
        joint(-21, 3, 81),
        joint(-19, 4.3, 80),
        joint(-18.1, 6.24, 80),
        joint(-15.1, 7.64, 79),
        joint(-11, 8.83, 80),
        joint(-7, 10.51, 81),
    ]
    limb(a, [2.15, 1.4, 1.12, 0.84, 0.65, 0.55, 0.36, 0.097])
    limb([a[1], joint(-21.5, 2, 83), joint(-21, 7, 84), joint(-20, 10, 86)], [1.4, 0.86, 0.54, 0.066])
    limb([a[3], joint(-20.2, 6.2, 78), joint(-19, 9, 75), joint(-15, 11, 73)], [0.66, 0.56, 0.27, 0.054])
    for i in range(34):
        j = pick([3, 3, 4, 4, 4, 5, 6])
        p = a[j].lerp(a[j + 1], R(0, 1))
        alpha = R(0.4, 5.1)
        if p.x > -14:
            alpha = min(alpha, 1.23)
        width = R(0.015, 0.081)
        limb(
            [
                p,
                p + V(0.14, -alpha * 0.3, 0.07),
                p + V(-0.05, -alpha * 0.72, -0.12),
                p + V(-0.087, -alpha, 0),
            ],
            [width, width * 0.78, width * 0.43, 0.003],
        )
    for p in a[2:] + [joint(-21, 5, 84), joint(-20, 8, 86), joint(-17, 10, 77), joint(-17, 11, 82), joint(-17, 10, 86)]:
        for i in range(43):
            ang = R(0, tau)
            size = R(0.9, 3)
            pt = p + V(R(-2.5, 2.5), R(0.34, 2.45), R(-2, 2))
            v = V(size, R(-0.61, 0.57), R(-0.6, 1.1))
            col = blend("041416", "1c4842", R(0.0, 0.51))
            leaf.dab(pt, v, V(0.2, size * 0.75, 0.47), col, col * 1.65, i % 8)
            if i < 17:
                for j in range(5):
                    t = pt + V(R(-1.12, 1.2), R(-1.36, 0.1), R(-0.5, 0.5))
                    c = blend(col, "6b9043", max(0, R(-0.3, 0.54)))
                    leaf.dab(t, v * R(0.1, 0.43), V(0.21, 0.65, 0.19), c, col, 8 + j % 4)
    for j in range(12):
        woodland(-23, 79 + R(-4, 9), R(0, 3), R(0.9, 3.4), "2f5427")
