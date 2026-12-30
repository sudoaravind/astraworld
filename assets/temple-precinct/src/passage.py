"""Freestanding long-lens study. Three GLB bays, an original brush landscape and air."""

import bpy, sys, random, math
from mathutils import Vector
from math import *
from studio import reset, here, models, views, work, lens, setshot

assert bpy.app.background
sc = reset()
R = random.Random(443)
rand = R.uniform
final = "final" in sys.argv
grp = bpy.data.collections.new("STUDIO • Air, light and palms")
sc.collection.children.link(grp)


def pigment(s):
    return [((int(s[i : i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in [0, 2, 4]]


def tint(c, v=1):
    return [a * v for a in pigment(c)] + [1.0]


def node(t, k, x, y):
    n = t.nodes.new("ShaderNode" + k)
    n.location = (x, y)
    return n


def air(m, art=False):
    m.use_nodes = True
    t = m.node_tree
    tex = None
    if art:
        tex = next(n.image for n in t.nodes if n.type == "TEX_IMAGE")
        key = next(
            a.name
            for o in sc.objects
            if o.type == "MESH" and o.data.materials[0] == m
            for a in o.data.color_attributes
        )
    else:
        key = "Dabs"
    t.nodes.clear()
    c = node(t, "VertexColor", -992, 28)
    c.layer_name = key
    output = c.outputs[0]
    if tex:
        tex.pack()
        tx = node(t, "TexImage", -1017, 343)
        tx.image = tex
        mx = node(t, "MixRGB", -661, 174)
        mx.blend_type = "MULTIPLY"
        mx.inputs[0].default_value = 1
        t.links.new(tx.outputs[0], mx.inputs[1])
        t.links.new(output, mx.inputs[2])
        output = mx.outputs[0]
    light = node(t, "LightPath", -893, -233)
    v = node(t, "MapRange", -554, -199)
    v.inputs[1].default_value = 4 if art else 2
    v.inputs[2].default_value = 60 if art else 76
    v.inputs[3].default_value = 0
    v.inputs[4].default_value = 0.166 if art else 0.32
    t.links.new(light.outputs["Ray Length"], v.inputs[0])
    mx = node(t, "MixRGB", -242, 124)
    mx.inputs[2].default_value = tint("75b9bd" if art else "fce9a4")
    t.links.new(v.outputs[0], mx.inputs[0])
    t.links.new(output, mx.inputs[1])
    e = node(t, "Emission", 16, 175)
    t.links.new(mx.outputs[0], e.inputs[0])
    out = node(t, "OutputMaterial", 283, 135)
    t.links.new(e.outputs[0], out.inputs[0])


for name, x in [("Walk", 0), ("Quiet", -14.4)]:
    bpy.ops.import_scene.gltf(filepath=str(models / (name + ".glb")))
    ob = bpy.context.selected_objects[0]
    ob.location.x = x
    air(ob.data.materials[0], True)
    if name == "Quiet":
        b = ob.copy()
        sc.collection.objects.link(b)
        b.location.x = -28.8
r = next(n for n in sc.world.node_tree.nodes if n.type == "VALTORGB").color_ramp
for elem, c, v in zip(
    r.elements, ["368797", "9bced1", "fff3bc", "d9deab"], [1, 1.17, 1.47, 1.36]
):
    elem.color = tint(c, v)
V = Vector
from bank import flat

flat(grp, "delta", V((-14.6, -19.56, -1.2)), V((1, 0, 0)), 36.5)
end = flat(grp, "delta", V((-51, 3, -6.2)), V((0, 1, 0)), 31.0, flip=True)
t = end.data.materials[0].node_tree
em = next(q for q in t.nodes if q.type == "EMISSION")
em.inputs["Strength"].default_value = 1.74
wash = node(t, "MixRGB", -324, -176)
wash.inputs[0].default_value = 0.168
wash.inputs[2].default_value = tint("ffe9a5")
t.links.new(
    next(q for q in t.nodes if q.type == "TEX_IMAGE").outputs[0], wash.inputs[1]
)
t.links.new(wash.outputs[0], em.inputs[0])
verts = []
faces = []
colors = []


def poly(ps, c, v=1):
    n = len(verts)
    verts.extend(ps)
    faces.append(tuple(range(n, n + len(ps))))
    colors.extend([tint(c, v)] * len(ps))


def dab(p, d, w, c, v=1):
    poly(
        [
            p - d * 0.44 + w * 0.19,
            p - d * 0.06 + w * 0.51,
            p + d * 0.54 + w * 0.098,
            p + d * 0.23 - w * 0.21,
            p + d * 0.12 - w * 0.146,
            p - d * 0.29 - w * 0.493,
        ],
        c,
        v,
    )


def tree(x, y, z, s, edge=0):
    p = V((x, y, z))
    u = V((1, 0, 0)) if edge == 0 else V((0, 1, 0))
    v = V((0, 0, 1))
    n = u.cross(v) * (1 if edge else -1)
    for j in range(22):
        q = (
            p
            + u * (rand(-1, 1) * s)
            + v * (s * rand(-0.43, 0.41))
            + n * rand(-0.39, 0.39)
        )
        f = rand(0.34, 0.87) * s
        dab(
            q,
            u * f * 1.91 + v * (rand(-0.32, 0.32) * f),
            v * f * 1.52,
            R.choice(["132f34", "153a39", "174540", "215448"]),
            rand(0.8, 1.12),
        )
        for k in range(52):
            t = rand(-1.2, 1.2)
            a = rand(0.047, 0.24) * s
            h = rand(0.017, 1.02) * f
            pt = (
                q
                + u * (t * f)
                + v * (h - 0.317 * t * t * f)
                + n * (0.35 + rand(0, 0.22))
            )
            lit = h / f > 0.627 and t < 0.421
            c = R.choice(
                ["5f8c43", "85a142", "a7b948", "c5cf65"]
                if lit
                else ["356840", "426b36", "325c42", "669240"]
            )
            dab(
                pt,
                u * a + v * (a * rand(-0.68, 0.38)),
                v * a * 0.563,
                c,
                rand(0.65, 1.19),
            )


def palm(p, h, lean, u):
    n = u.cross(V((0, 0, 1)))
    prev = p
    for i in range(1, 16):
        t = i / 15
        q = p + V((0, 0, h * t)) + u * (lean * t * (0.41 + t * 0.59))
        w = 0.015 * h * (1.15 - 0.33 * t)
        poly([prev - u * w, q - u * w, q + u * w, prev + u * w], "203638")
        poly(
            [
                prev - u * w * 1.01,
                q - u * w * 1.02,
                q - u * w * 0.63,
                prev - u * w * 0.71,
            ],
            "987349",
        )
        prev = q
    for j in range(17):
        a = j * 2.399
        d = V((sin(a), cos(a), 0))
        reach = h * rand(0.232, 0.419)
        bend = rand(0.3, 1.11)

        def tip(t):
            return (
                q
                + d * (t * reach)
                + V((0, 0, (bend * t * 1.96 - t * t * 1.61) * reach))
            )

        for i in range(12):
            b = tip(i / 12)
            e = tip((i + 1) / 12)
            poly([b, e, e + V((0, 0, 0.038)), b + V((0, 0, 0.048))], "344a2d")
            for side in [-1, 1]:
                z = rand(0.115, 0.283) * reach * (1 - i / 16)
                f = (
                    b
                    + d * z * 0.317
                    + V((side * d.y * z * 0.42, -side * d.x * z * 0.42, -z))
                )
                poly(
                    [b, e, f + d * 0.093, f],
                    R.choice(
                        ["254e3c", "364f30", "5d772d", "8d982d"]
                        if side > 0
                        else ["377047", "1e4a3c", "366248"]
                    ),
                )


poly(
    [(-87, -64, -0.014), (60, -64, -0.014), (60, 57, -0.014), (-87, 57, -0.014)],
    "a89569",
)
for j in range(2450):
    x = rand(-58, 13)
    y = rand(-30, -2.74)
    k = 0.25 + 0.75 * min(1, (-y - 2.2) / 6)
    dab(
        V((x, y, -0.01 + rand(0, 0.003))),
        V((rand(0.16, 3.52), 0.19, 0)),
        V((0.106, rand(0.025, 0.379), 0)),
        R.choice(["dec280", "f3d68e", "faffb7", "857a50", "c79e5c"]),
        k,
    )
for j in range(17):
    tree(-47, -22 + j * 3.15, rand(-0.32, 0.25), rand(0.81, 1.32), 1)
for j in range(16):
    tree(9 - j * 3.15, -14, rand(0.3, 1.64), rand(1.35, 2.27), 0)
for x, y, h, t in [
    (-12, -9.1, 6.19, -0.94),
    (-4, -9, 6.05, -1.44),
    (2.44, -9, 7.47, 1.17),
    (-29, -8, 9, 1.64),
    (-34, -11, 7, -1.4),
]:
    palm(V((x, y, 0)), h, t, V((1, 0, 0)))
for j in range(24):
    tree(9 - j * 1.45, -8.29, rand(0.01, 0.626), rand(0.426, 0.863), 0)
for j in range(22):
    x = rand(-24, 4)
    y = rand(-7.7, -6.46)
    for a in range(25):
        p = V((x + rand(-0.35, 0.35), y + rand(-0.31, 0.25), rand(0.01, 0.16)))
        h = rand(0.31, 1.18)
        d = V((rand(-0.64, 0.64), rand(-0.31, 0.42), h))
        u = V((0.098, 0, 0.05))
        poly(
            [p, p + d * 0.51 + u, p + d, p + d * 0.63 - u],
            R.choice(["306a4b", "43964a", "507d27", "90a941", "bdd341"]),
        )
for i in range(105):
    x = rand(-23, 6)
    for j in range(7):
        p = V((x + rand(-0.45, 0.45), rand(-7.54, -6.313), rand(0.02, 0.776)))
        dab(
            p,
            V((rand(0.03, 0.132), 0, 0.05)),
            V((-0.025, 0, 0.074)),
            R.choice(["e76152", "eb923c", "f2cc61", "eba090"]),
        )
mesh = bpy.data.meshes.new("Studio brushwork")
mesh.from_pydata(verts, [], faces)
col = mesh.color_attributes.new(name="Dabs", domain="POINT", type="FLOAT_COLOR")
import numpy as np

col.data.foreach_set("color", np.asarray(colors, dtype="f").ravel())
m = bpy.data.materials.new("Distant grove")
air(m)
mesh.materials.append(m)
ob = bpy.data.objects.new("STUDIO • Grove", mesh)
grp.objects.link(ob)
shots = {
    "underwing": ((2.011, -0.911, 1.231), (-7.023, 1.748, 1.771), 25, 1920, 1080),
    "long-walk": ((6.914, 0.53, 0.908), (-10.55, -0.672, 1.891), 32, 1904, 1056),
    "from-shade": ((0.668, 1.743, 1.021), (-1.48, -2.222, 2.044), 30, 1728, 1080),
    "gold-hour": ((3.87, -0.859, 1.37), (-2.963, 0.458, 1.641), 30, 1632, 1016),
}
for key, a in shots.items():
    lens(sc, grp, key, a)
setshot(sc, "underwing")
sc.render.filepath = "//views/underwing.png"
for scr in bpy.data.screens:
    for area in scr.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.region_3d.view_perspective = "CAMERA"
            space.region_3d.view_camera_zoom = -3
            space.overlay.show_overlays = False
            space.shading.type = "MATERIAL"
if final:
    bpy.ops.wm.save_as_mainfile(filepath=str(here / "Passage.blend"), compress=True)
for key in shots:
    setshot(sc, key, final)
    sc.render.filepath = str((views if final else work) / (key + ".png"))
    bpy.ops.render.render(write_still=True)
