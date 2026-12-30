"""Mesh helpers. Design coordinates follow glTF (X, height, south)."""

from math import *
from pathlib import Path
import sys, random
import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parent
SHIFT = 17.57591
V = Vector
I = Matrix.Identity(4)


def tr(x=0, y=0, z=0):
    return Matrix.Translation((x, y, z))


def yaw(a):
    return Matrix.Rotation(a, 4, "Y")


def pitch(a):
    return Matrix.Rotation(a, 4, "X")


def roll(a):
    return Matrix.Rotation(a, 4, "Z")


def scale(x, y=None, z=None):
    return Matrix.Diagonal((x, x if y == None else y, x if z == None else z, 1))


def xyz(p):
    return (p[0], -p[2], p[1])


def world(p):
    return V(xyz(p)) + V((0, SHIFT, 0))


basis = pitch(pi / 2)
rng = random.Random(74)
sides = (-1, 1)
angles = (0, pi / 2, pi, 3 * pi / 2)
scene = bpy.context.scene
groups = {}


def group(name):
    if name not in groups:
        groups[name] = bpy.data.collections.new(name)
        scene.collection.children.link(groups[name])
    return groups[name]


def mat(name, color, r=0.84, metal=0.0, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.diffuse_color = (*color, 1.0)
    bs = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    for key, val in [
        ("Base Color", (*color, 1.0)),
        ("Roughness", r),
        ("Metallic", metal),
        ("Emission Color", (*color, 1.0)),
        ("Emission Strength", emit),
    ]:
        bs.inputs[key].default_value = val
    return m


granite = mat("01  |  Granite, lime and mineral paint", (0.58, 0.32, 0.17))
nt = granite.node_tree
bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
for j, filename in enumerate(("pigments.jpg", "chisel.png")):
    im = bpy.data.images.load(str(ROOT / filename))
    n = nt.nodes.new("ShaderNodeTexImage")
    n.image = im
    n.location = (-650, 320 - j * 390)
    if j:
        im.colorspace_settings.name = "Non-Color"
        norm = nt.nodes.new("ShaderNodeNormalMap")
        norm.inputs["Strength"].default_value = 0.72
        norm.location = (-270, -80)
        nt.links.new(n.outputs[0], norm.inputs["Color"])
        nt.links.new(norm.outputs[0], bs.inputs["Normal"])
    else:
        nt.links.new(n.outputs[0], bs.inputs["Base Color"])
    im.pack()
gold = mat("02  |  Beaten gold", (0.93, 0.43, 0.068), 0.31, 0.78)
bronze = mat("03  |  Oil rubbed bronze", (0.37, 0.14, 0.04), 0.38, 0.79)
flame = mat("04  |  Wick", (1, 0.27, 0.024), 0.5, 0.0, 5.0)
assets = []


def place(data, t=I, name=None, collection=None):
    obj = bpy.data.objects.new(name or data.name, data)
    obj.matrix_world = Matrix.Translation((0, SHIFT, 0)) @ basis @ t @ basis.inverted()
    target = collection or data.get("section", "00 | Court")
    group(target).objects.link(obj)
    if not target.startswith("STUDY"):
        assets.append(obj)
    return obj


class Cut:
    def __init__(self):
        self.v = []
        self.f = []
        self.uv = []
        self.smooth = []
        self.t = I.copy()

    def vert(self, p):
        self.v.append(xyz(self.t @ V(p)))
        return len(self.v) - 1

    def face(self, inds, k, uv=None, smooth=False):
        if uv is None:
            uv = ((0, 0), (1, 0), (1, 1), (0, 1)) if len(inds) == 4 else ((0, 0), (1, 0), (0.5, 1))
        self.f.append(inds)
        if smooth:
            self.smooth.append(len(self.f) - 1)
        u, v = k % 6, 5 - k // 6
        self.uv.extend([((u + 0.042 + 0.916 * a) / 6, (v + 0.042 + 0.916 * b) / 6) for a, b in uv])

    def plane(self, corners, k):
        self.face([self.vert(c) for c in corners], k)

    def panel(self, x, y, z, w, h, k):
        self.plane([(x - w / 2, y, z), (x + w / 2, y, z), (x + w / 2, y + h, z), (x - w / 2, y + h, z)], k)

    def rings(self, loops, k, caps=True, smooth=False):
        rings = [[self.vert(p) for p in row] for row in loops]
        for j, (l, r) in enumerate(zip(rings, rings[1:])):
            n = max(len(l), len(r))
            tint = k if isinstance(k, int) else k[j % len(k)]
            for i in range(n):
                ix = (i + 1) % n
                f = (
                    (l[0], r[ix], r[i])
                    if len(l) == 1
                    else ((l[i], l[ix], r[0]) if len(r) == 1 else (l[i], l[ix], r[ix], r[i]))
                )
                self.face(f, tint, smooth=smooth)
        if caps:
            for ring, flip in [(rings[0], True), (rings[-1], False)]:
                n = len(ring)
                if n < 3:
                    continue
                uv = [
                    (0.5 + 0.49 * sin((i - 0.5) * tau / n), 0.5 - 0.49 * cos((i - 0.5) * tau / n))
                    for i in range(n)
                ]
                if n == 4:
                    uv = [(0, 0), (1, 0), (1, 1), (0, 1)]
                self.face(
                    ring[::-1] if flip else ring, k if isinstance(k, int) else k[0], uv[::-1] if flip else uv
                )

    def block(self, x, h, z, w, y, d, k=0, b=0):
        path = [(0, 0), (y, 0)] if not b else [(0, b), (b, 0), (y - b, 0), (y, b)]
        self.rect(x, h, z, w, d, path, k)

    def rect(self, x, h, z, w, d, path, k=0):
        self.rings(
            [
                [
                    (x + a * (w / 2 - off), h + dy, z + c * (d / 2 - off))
                    for a, c in [(-1, 1), (1, 1), (1, -1), (-1, -1)]
                ]
                for dy, off in path
            ],
            k,
        )

    def lathe(self, x, h, z, path, k=0, n=10, depth=1.0, smooth=False, flutes=0):
        loops = []
        for y, r in path:
            if r == 0:
                loops.append([(x, h + y, z)])
            else:
                row = []
                for i in range(n):
                    a = (i - 0.5) * tau / n
                    radius = r * (1 - flutes * (i % 2))
                    row.append((x + radius * sin(a), h + y, z + depth * radius * cos(a)))
                loops.append(row)
        self.rings(loops, k, smooth=smooth)

    def ball(self, x, h, z, a, b, c, k=0, n=8, steps=5):
        path = (
            [(-b, 0)]
            + [(-b * cos(i * pi / steps), a * sin(i * pi / steps)) for i in range(1, steps)]
            + [(b, 0)]
        )
        self.lathe(x, h, z, path, k, n, c / a, True)

    def sweep(self, points, radii, k=0, n=6, smooth=False):
        loops = []
        p = list(map(V, points))
        ref = V((0, 0, 1))
        for i, P in enumerate(p):
            up = (p[min(len(p) - 1, i + 1)] - p[max(i - 1, 0)]).normalized()
            if abs(up.dot(ref)) > 0.96:
                ref = V((1, 0, 0)) if abs(up.x) < 0.86 else V((0, 1, 0))
            u = up.cross(ref).normalized()
            ref = u.cross(up)
            r = radii[i] if isinstance(radii, (list, tuple)) else radii
            loops.append(
                [P + r * (sin(a * tau / n) * u + cos(a * tau / n) * ref) for a in range(n)] if r else [P]
            )
        self.rings(loops, k, smooth=smooth)

    def mesh(self, name, section, material=granite):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.v, [], self.f)
        me["section"] = section
        me.materials.append(material)
        uv = me.uv_layers.new(name="Chola atlas")
        assert len(uv.data) == len(self.uv), name
        uv.uv.foreach_set("vector", [q for pair in self.uv for q in pair])
        for i in self.smooth:
            me.polygons[i].use_smooth = True
        me.update()
        return me

    def emit(self, name, section, t=I, material=granite):
        return place(self.mesh(name, section, material), t)
