"""Build Kadali in a separate Blender process. See README.md for usage."""

import json
import math
import struct
import sys
from math import cos, pi, radians, sin, tau
from pathlib import Path
from random import Random

import bpy
import numpy as np
from mathutils import Vector as V

HOME = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(HOME / "src")]
sys.path.append(str(HOME / ".work/lib"))
from scaffold import extensions, leaders, sculpt, spline, weight

if not bpy.app.background:
    raise RuntimeError("Use a clean background process for this build")
args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
work = HOME / ".work"
work.mkdir(exist_ok=True)
scene = bpy.context.scene
scene.name = "Kadali  •  Queen’s Garden"
bpy.context.preferences.filepaths.save_version = 0
for ob in list(scene.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
for c in list(scene.collection.children):
    bpy.data.collections.remove(c)


def collection(name):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c


tree = collection("01   KADALI   /   export")
studio = collection("02   Inspection   /   excluded from export")
root = bpy.data.objects.new("Kadali  •  ground pivot", None)
root.empty_display_size = 0.18
tree.objects.link(root)


def enum(obj, prop, choice):
    values = obj.bl_rna.properties[prop].enum_items
    return next(e.identifier for e in values if e.identifier.lower() == choice.lower())


def node(nt, kind, x, y):
    n = nt.nodes.new(kind)
    n.location = (x, y)
    return n


def surface(name):
    m = bpy.data.materials.new(name)
    if not m.use_nodes:
        m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Roughness"].default_value = 0.86
    p.inputs["Specular IOR Level"].default_value = 0.18
    return m, m.node_tree, p


def pigment(name, png=None, cutout=False):
    m, t, p = surface(name)
    color = node(t, "ShaderNodeVertexColor", -760, 70)
    color.layer_name = "Pigment"
    base = color.outputs[0]
    if png:
        im = node(t, "ShaderNodeTexImage", -830, 500)
        im.image = bpy.data.images.load(str(HOME / "textures" / png), check_existing=True)
        if not im.image.packed_file:
            im.image.pack()
        # glTF core recognizes a vertex color multiplied into a base map.
        layer = node(t, "ShaderNodeMixRGB", -390, 390)
        layer.blend_type = enum(layer, "blend_type", "multiply")
        layer.inputs[0].default_value = 1
        t.links.new(im.outputs[0], layer.inputs[1])
        t.links.new(base, layer.inputs[2])
        base = layer.outputs[0]
        if cutout:
            gate = node(t, "ShaderNodeMath", -390, -140)
            gate.operation = enum(gate, "operation", "greater_than")
            gate.inputs[1].default_value = 0.39
            t.links.new(im.outputs[1], gate.inputs[0])
            t.links.new(gate.outputs[0], p.inputs["Alpha"])
    t.links.new(base, p.inputs["Base Color"])
    m.use_backface_culling = False
    return m


bark = None
young = pigment("02   New wood and calyx")
ink = pigment("03   Brushwork  /  leaves and flowering panicles", "Sprays.png", True)


def mesh(name, verts, faces, colors, mat, uv=None, normals=None, corner=False):
    me = bpy.data.meshes.new(name)
    # Draw the older arm outward over the water and pull the leader upwind.
    pts = np.asarray(verts, dtype="f")
    x, y, z = pts.T
    left = np.clip((-x - 3) / 3, 0, 1)
    right = np.clip((x - 2) / 4, 0, 1)
    high = np.clip((z - 5.7) / 4, 0, 1)
    z += high * (0.49 - 0.37 * np.sin(x * 1.5 + y * 0.76)) - (0.43 * left + 0.31 * right) * np.clip(z, 0, 1)
    x += 1.13 * right**1.6 - 0.64 * left - 0.53 * high + 0.32 * np.sin(z * 1.19) * np.clip(z / 3, 0, 1)
    me.from_pydata(pts.tolist(), [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    tree.objects.link(ob)
    ob.parent = root
    ob.data.materials.append(mat)
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), dtype=bool))
    indices = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", indices)
    if uv is not None:
        coords = np.asarray(uv, dtype=np.float32)
        if not corner:
            coords = coords[indices]
        me.uv_layers.new(name="Brush").data.foreach_set("uv", coords.ravel())
    c = me.color_attributes.new(
        name="Pigment",
        type=enum(bpy.types.Attribute, "data_type", "byte_color"),
        domain=enum(bpy.types.Attribute, "domain", "point"),
    )
    rgba = np.ones((len(verts), 4), np.float32)
    rgba[:, :3] = np.asarray(colors).clip(0, 1)
    c.data.foreach_set("color", rgba.ravel())
    me.color_attributes.active_color = c
    if normals is not None:
        me.normals_split_custom_set_from_vertices(normals)
    me.update()
    return ob


def heartwood():
    global bark
    cache = work / "heart.npz"
    if not cache.exists() or cache.stat().st_mtime < (HOME / "src/scaffold.py").stat().st_mtime:
        p, f = sculpt()
        np.savez(cache, p=p, f=f)
    data = np.load(cache)
    pts, f = data["p"], data["f"]
    from bake import bake

    uvfile = work / "uv.npy"
    if (
        not uvfile.exists()
        or cache.stat().st_mtime > uvfile.stat().st_mtime
        or not (HOME / "textures/Heartwood.png").exists()
    ):
        uv = bake(pts, f)
    else:
        uv = np.load(uvfile)
    bark = pigment("01   Cambium  /  cinnamon, ash and moss", "Heartwood.png")
    tris = pts[f]
    x, y, z = pts.T
    a, b, c = tris.transpose(1, 0, 2)
    n = np.zeros_like(pts)
    for i in range(3):
        np.add.at(n, f[:, i], np.cross(b - a, c - a))
    n /= np.maximum(0.00001, np.linalg.norm(n, axis=1)[:, None])
    # Broad petrol water bounce, oxidized ridges and lichen confined to the roots.
    glaze = (
        0.68
        + 0.23 * n[:, 2]
        + 0.13 * np.sin(7 * x + 2 * z + 6 * y)
        + 0.058 * np.sin(16 * x - 19 * y + 4 * z)
    ).clip(0.2, 1)
    glaze *= np.clip(0.62 + 0.29 * z, 0.52, 1)
    colors = glaze[:, None] * np.array([0.92, 0.86, 0.91])
    lichen = np.clip(0.88 - 1.21 * z + 0.33 * np.sin(4 * y + 7 * x + 2 * z) + 0.37 * n[:, 2], 0, 0.9)
    colors = colors * (1 - lichen[:, None]) + np.array([0.23, 0.53, 0.27]) * lichen[:, None]
    return mesh(
        "I    Heartwood   •   nine flared roots", pts.tolist(), f.tolist(), colors, bark, uv, corner=True
    )


Z = V((0, 0, 1))


def polar(a):
    return V((cos(a), sin(a), 0))


def tint(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def mul(c, t):
    return tuple(x * t for x in c)


class Batch:
    def __init__(self):
        self.p = []
        self.f = []
        self.c = []
        self.uv = []
        self.n = []

    def point(self, p, color, normal=None, uv=None):
        self.p.append(tuple(p))
        self.c.append(color)
        if normal is not None:
            self.n.append(tuple(normal))
        if uv is not None:
            self.uv.append(uv)

    def finish(self, name, mat):
        if self.f:
            return mesh(name, self.p, self.f, self.c, mat, self.uv or None, self.n or None)


stems, leaves, petals, florets = Batch(), Batch(), Batch(), Batch()


def limb(points, rs, sides=5):
    a0 = len(stems.p)
    T = (points[1] - points[0]).normalized()
    A = T.orthogonal().normalized()
    dry = tint((0.105, 0.051, 0.048), (0.22, 0.105, 0.06), min(1, rs[0] * 12))
    for i, (p, w) in enumerate(zip(points, rs)):
        T = (points[min(len(points) - 1, i + 1)] - points[max(0, i - 1)]).normalized()
        A = (A - A.dot(T) * T).normalized()
        B = T.cross(A)
        for j in range(sides):
            a = tau * j / sides
            off = cos(a) * A + sin(a) * B
            color = tint(dry, (0.25, 0.26, 0.064), 0.72 if w < 0.012 else 0.08)
            stems.point(p + w * off, mul(color, 0.69 + 0.3 * off.z + 0.09 * sin(2 * a)))
            if i:
                m = a0 + (i - 1) * sides
                k = (j + 1) % sides
                stems.f.append((m + j, m + k, m + k + sides, m + j + sides))
    stems.f.append(tuple(range(len(stems.p) - sides, len(stems.p))))


def spray(batch, tile, p, axis, side, bow, width, light, shade):
    # Bent, three-station strokes. A common lobe normal keeps each group legible.
    offset = len(batch.p)
    face = side.cross(axis).normalized()
    if face.dot(shade) < 0:
        side = -side
        face = -face
    for j in range(3):
        t = j * 0.5
        q = p + t * axis + bow * (4 * t * (1 - t))
        n = (0.63 * shade + 0.37 * face + 0.33 * (t - 0.5) * axis.normalized()).normalized()
        for s in [-1, 1]:
            uv = ((tile % 4 + 0.5 + s * 0.494) / 4, 1 - (tile // 4 + 1 - 0.006 - 0.988 * t) / 4)
            batch.point(q + 0.5 * width * s * side, mul(light, 0.59 + 0.47 * t), n, uv)
        if j:
            a = offset + 2 * j - 2
            batch.f.append((a, a + 1, a + 3, a + 2))


def plate(center, n, radius, tile, color, angle):
    n = n.normalized()
    A = n.orthogonal().normalized()
    B = n.cross(A)
    A = A * cos(angle) + B * sin(angle)
    B = n.cross(A)
    off = len(florets.p)

    def pt(x, y):
        v = x * A + y * B
        florets.point(
            center + radius * (v + 0.17 * v.length * n),
            color,
            (n - 0.18 * v).normalized(),
            ((tile % 4 + 0.5 + 0.49 * x) / 4, 1 - (tile // 4 + 0.5 - 0.49 * y) / 4),
        )

    pt(0, 0)
    for x, y in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
        pt(x, y)
    for i in range(4):
        florets.f.append((off, off + 1 + i, off + 1 + (i + 1) % 4))


def pod(center, rad, base):
    # Ribbed capsule, green under the clasp of the pink sepals.
    start = len(stems.p)
    for j, (height, wide) in enumerate(
        [(-0.98, 0.29), (-0.53, 0.85), (0.07, 1), (0.68, 0.76), (0.98, 0.24)]
    ):
        for i in range(8):
            amount = 0.55 + 0.128 * j + 0.09 * (i % 2)
            color = tint((0.16, 0.24, 0.027), mul(base, amount), min(1, j * 0.48))
            stems.point(center + rad * (height * Z + wide * polar(tau * i / 8 + 0.09 * j)), color)
            if j:
                a = start + 8 * (j - 1)
                k = (i + 1) % 8
                stems.f.append((a + i, a + k, a + k + 8, a + i + 8))
    stems.f.append(tuple(start + i for i in range(7, -1, -1)))
    stems.f.append(tuple(start + 32 + i for i in range(8)))


def grain(center, rad, base):
    a = len(stems.p)
    stems.point(center + Z * rad, base)
    stems.point(center - Z * rad, mul(base, 0.48))
    for i in range(5):
        stems.point(center + polar(tau * i / 5) * rad, mul(base, 0.75))
        x = a + 2 + i
        y = a + 2 + (i + 1) % 5
        stems.f.extend([(a, x, y), (a + 1, y, x)])


def bouquet(p, axis, R):
    tip = p + axis
    limb([p, tip], [0.009, 0.003], 4)
    for j in range(9):
        t = 0.19 + j * 0.089
        a = j * 2.4 + R.random() * 0.6
        aim = (polar(a) + Z * (0.25 + t * 0.53)).normalized()
        q = p + axis * t
        end = q + aim * (0.142 - 0.086 * t)
        limb([q, end], [0.004, 0.002], 3)
        if j < 7:
            plate(end, aim, R.uniform(0.069, 0.102), 12 + j % 2, (1, 0.86, 0.92), a)
            grain(end + aim * 0.01, 0.012, (0.99, 0.58, 0.032))
        else:
            grain(end, 0.021, (0.77, 0.16, 0.21))
    grain(tip, 0.015, (0.7, 0.09, 0.18))


def crown(index, tip, direction, size, richness):
    R = Random(1851 + index * 127)
    u = R.uniform
    a0 = R.random() * tau
    base = (Z * 0.58 + direction * 0.62).normalized()
    ran = u(0.83, 1.19)
    tilt = polar(a0) * u(-0.27, 0.27)
    hue = u(0, 1)
    # Irregular shelves of growth. Offset the joints, then alternate the pairs.
    for j in range(round(u(9, 14) * size)):
        a = a0 + j * 2.4 + u(-0.39, 0.39)
        ray = polar(a)
        length = u(0.51, 1.17) * size
        rise = u(0.08, 0.67) - 0.32 * length + ray.dot(tilt)
        if j < 3:
            rise += 0.46
            length *= 0.62
        end = tip + size * (0.3 * base + Z * rise) + length * ray
        d = end - tip
        mid = tip + 0.51 * d + 0.13 * size * polar(a + 0.94) + Z * u(-0.14, 0.04)
        limb([tip, mid, end], [size * 0.036, size * 0.022, 0.008], 4)
        n = (0.78 * ray + Z * (0.66 + 0.88 * rise) + base * 0.25).normalized()
        lit = min(
            1,
            max(
                0, 0.43 + 0.49 * rise + 0.14 * ray.dot(polar(3.78)) + 0.139 * (tip.z - 6.1) + u(-0.15, 0.17)
            ),
        )
        vigor = u(0.68, 1.16)
        # Raised tips over an ink-dark underside. Petioles hang below their shoot.
        for k in range(R.randint(8, 13)):
            t = u(0.48, 1.04)
            start = mid.lerp(end, 2 * t - 1) if t > 0.5 else tip.lerp(mid, 2 * t)
            az = a + 2.39 * k + u(-0.37, 0.37)
            side = polar(az + pi / 2)
            L = u(0.51, 0.93) * size**0.4 * vigor
            axis = (polar(az) + ray * 0.28 + Z * u(-0.88, 0.48)).normalized() * L
            shade = (n + polar(az) * 0.36 + Z * u(-0.17, 0.54)).normalized()
            value = max(0.05, min(1, 0.67 * lit + 0.31 * t + 0.34 * axis.z + u(-0.24, 0.18)))
            green = tint((0.071, 0.26, 0.38), (0.74, 0.88, 0.68), value)
            if R.random() < 0.08:
                green = tint(green, (1, 0.67, 0.34), 0.54)
            spray(
                leaves,
                R.randrange(6),
                start,
                axis,
                (side + u(-0.64, 0.64) * Z).normalized(),
                Z * u(0.061, 0.17),
                L * u(0.7, 1.03),
                green,
                shade,
            )
        for k in range(R.randint(1, 4)):
            az = u(0, tau)
            axis = (polar(az) + Z * u(-0.84, 0.54)).normalized() * u(0.26, 0.45)
            spray(
                leaves,
                14,
                end,
                axis,
                polar(az + pi / 2),
                Z * 0.049,
                axis.length * u(0.48, 0.91),
                tint((0.13, 0.38, 0.32), (0.91, 0.92, 0.66), lit),
                n,
            )
        if R.random() > richness + 0.1 * rise:
            continue
        for k in range(R.randint(4, 7)):
            az = a + k * 2.4 + u(-0.7, 0.7)
            t = u(0.65, 1)
            start = mid.lerp(end, 2 * t - 1)
            L = u(0.57, 1.04) * ran * size**0.24
            axis = (Z * u(0.32, 1.1) + polar(az) * u(0.26, 1.06) + ray * 0.55).normalized() * L
            side = polar(az + pi / 2 + u(-1.2, 1.2))
            side = (side - axis.normalized() * side.dot(axis.normalized())).normalized()
            blush = tint((0.71, 0.27, 0.60), (1, 0.96, 1), min(1, 0.24 + 0.63 * lit + u(-0.16, 0.21)))
            blush = mul(blush, 0.82 + 0.18 * hue)
            if k == 0 and j % 4 == 0 and (j > 0 or index % 5 == 0) and index % 3 == 0:
                bouquet(start, axis * 0.91, R)
            else:
                spray(
                    petals, 6 + R.randrange(6), start, axis, side, ray * 0.059, L * u(0.86, 1.21), blush, n
                )
    if index % 5 == 0:
        bouquet(tip + V((0, 0, 0)), base * 0.58, R)


def spread():
    targets = []
    for i, stem in enumerate(leaders):
        tip = V(stem[-1][:3])
        targets.append((tip, (tip - V(stem[-2][:3])).normalized(), weight[i], 0.92))
    for i, (parent, k, tip, size, richness) in enumerate(extensions):
        if i in [5, 10, 16, 20, 23, 28, 35, 37]:
            continue
        revised = {
            4: (7.15, -1.57, 4.95),
            7: (-6.21, 0.8, 6.64),
            9: (-6.86, -2.05, 5.42),
            11: (2.09, 3.9, 8.16),
            14: (0.94, -1.11, 7.49),
            18: (-3.3, -2.01, 8.14),
            24: (-4.95, -3.49, 5.09),
            25: (-4.61, -2.73, 5.78),
            29: (3.7, -3.82, 4.19),
            30: (2.84, -2.92, 4.5),
            36: (4.99, 3.92, 5.27),
            41: (0.04, -3.9, 6.65),
        }
        if i in revised:
            tip = revised[i]
        if i in [0, 2, 4, 7, 9, 14, 18, 21, 24, 25, 27, 29, 30, 33, 36, 41]:
            size *= 0.82
        R = Random(499 + i)
        p = V(leaders[parent][k][:3])
        end = V(tip)
        d = end - p
        side = d.cross(Z).normalized()
        points = [
            p,
            p + d * 0.29 + side * R.uniform(-0.28, 0.18) + Z * R.uniform(-0.24, 0.08),
            p + d * 0.52 + Z * R.uniform(-0.18, 0.19),
            p + d * 0.74 + side * R.uniform(-0.18, 0.21) + Z * R.uniform(-0.24, 0.13),
            end,
        ]
        path = spline([(*x, r) for x, r in zip(points, [0.089, 0.072, 0.064, 0.044, 0.025])], 2)
        limb([V(x[:3]) for x in path], path[:, 3].tolist(), 7)
        targets.append((end, (end - points[-2]).normalized(), size, richness))
    for i, target in enumerate(targets):
        p, d, size, rich = target
        if i in [2, 4, 6, 7, 9, 10, 13, 17]:
            size *= 0.81
        crown(i, p, d, size, rich)
    # A few older, recurved branchlets break the outline below the main fans.
    for i, (parent, k, tip, size) in enumerate(
        [
            (1, 9, (6.56, -0.58, 4.18), 0.65),
            (2, 7, (-6.92, 0.05, 5.34), 0.58),
            (7, 4, (-5.46, 1.35, 6.98), 0.79),
            (8, 3, (-5.67, -2.9, 4.37), 0.5),
            (10, 4, (5.24, -3.72, 3.69), 0.51),
            (0, 9, (-2.66, 0.42, 6.05), 0.55),
            (11, 4, (-2.81, 4.36, 5.43), 0.72),
            (6, 4, (-2.89, -3.46, 5.38), 0.59),
            (13, 3, (-4.07, 1.87, 5.28), 0.56),
            (9, 5, (4.87, 0.98, 5.23), 0.61),
        ]
    ):
        a = V(leaders[parent][k][:3])
        b = V(tip)
        limb(
            [a, a.lerp(b, 0.32) + 0.05 * Z, a.lerp(b, 0.82) - 0.13 * Z, b], [0.067, 0.047, 0.028, 0.018], 6
        )
        crown(i + 181, b, (b - a + 1.21 * Z).normalized(), size, 0.74)
    # Young shoots inside the gallery offer landmarks at hummingbird height.
    for i, (parent, k, tip) in enumerate(
        [
            (1, 5, (2.77, -1.87, 3.26)),
            (1, 8, (4.2, -2.21, 4.55)),
            (6, 1, (-0.7, -1.74, 4.7)),
            (2, 3, (-3.56, -1.86, 4.35)),
            (8, 2, (-3.96, -2.53, 4.77)),
            (4, 3, (0.8, -0.24, 5.91)),
            (10, 4, (4.11, -3.96, 3.88)),
            (3, 3, (1.06, 1.7, 4.7)),
            (10, 3, (3.01, -3.35, 3.69)),
        ]
    ):
        from corolla import pendant

        pendant(
            V(leaders[parent][k][:3]),
            V(tip),
            [-0.83, -0.3, -1.95, -2.6, -1.96, -0.51, 0.23, 0.56, -0.67][i],
            i,
            stems,
            leaves,
            limb,
            spray,
            grain,
            spline,
            pod,
        )
    from accents import details

    details(work / "heart.npz", stems, leaves, limb, spray)
    stems.finish("II   Laterals   •   stems, sepals and pollen", young)
    leaves.finish("III   Foliage   •   paired blades", ink)
    petals.finish("IV   Bloom   •   upright sprays", ink)
    florets.finish("V   Near bloom   •   cupped corollas", ink)


def deliver():
    for ob in scene.objects:
        ob.select_set(ob.name in tree.objects)
    bpy.context.view_layer.objects.active = root
    dest = HOME / "Kadali.glb"
    props = bpy.ops.export_scene.gltf.get_rna_type().properties
    setting = next(
        e.identifier for e in props["export_vertex_color"].enum_items if e.name.lower().startswith("active")
    )
    bpy.ops.export_scene.gltf(
        filepath=str(dest),
        use_selection=True,
        export_yup=True,
        export_vertex_color=setting,
        export_animations=False,
        export_lights=False,
        export_cameras=False,
        export_texcoords=True,
        export_normals=True,
        export_keep_originals=False,
    )
    blob = dest.read_bytes()
    size = struct.unpack_from("<I", blob, 12)[0]
    manifest = json.loads(blob[20 : 20 + size])
    (work / "manifest.json").write_text(json.dumps(manifest, indent=2))
    print("GLB", [(m["name"], m.get("alphaMode")) for m in manifest["materials"]], flush=True)


def orient(ob, target):
    ob.rotation_euler = (V(target) - ob.location).to_track_quat("-Z", "Y").to_euler()


def camera(name, pos, target, lens):
    data = bpy.data.cameras.new(name)
    data.lens = lens
    data.clip_start = 0.018
    data.clip_end = 300
    ob = bpy.data.objects.new(name, data)
    studio.objects.link(ob)
    ob.location = pos
    orient(ob, target)
    return ob


def light(name, loc, color, power, size, kind="sun"):
    data = bpy.data.lights.new(name, enum(bpy.types.Light, "type", kind))
    data.color = color
    data.energy = power
    if kind == "sun":
        data.angle = radians(size)
    else:
        data.shape = enum(data, "shape", "disk")
        data.size = size
    ob = bpy.data.objects.new(name, data)
    studio.objects.link(ob)
    ob.location = loc
    orient(ob, (0, 0, 4.3))


def setup():
    try:
        scene.render.engine = "CYCLES"
    except TypeError as exc:
        raise RuntimeError("Cycles is needed for the inspection studio") from exc
    scene.cycles.samples = 5 if "draft" in args else 24
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 3
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 1
    scene.cycles.transparent_max_bounces = 36
    scene.cycles.sample_clamp_indirect = 2
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        opts = prefs.get_device_types(bpy.context)
        metal = next(k[0] for k in opts if k[0].lower() == "metal")
        prefs.compute_device_type = metal
        prefs.refresh_devices()
        for device in prefs.devices:
            device.use = device.type == metal
        if any(d.use for d in prefs.devices):
            scene.cycles.device = enum(scene.cycles, "device", "gpu")
    except Exception as err:
        print("Cycles local backend", err)
    print("Renderer", scene.cycles.device, flush=True)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = enum(scene.render.image_settings, "file_format", "png")
    scene.render.image_settings.color_mode = enum(scene.render.image_settings, "color_mode", "rgb")
    scene.view_settings.exposure = 0
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass
    world = scene.world
    if not world.use_nodes:
        world.use_nodes = True
    nt = world.node_tree
    bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (0.31, 0.54, 0.73, 1)
    bg.inputs[1].default_value = 0.82
    # The sunlit opening is visible to the lens only. Keep the normal sky for lighting.
    direction = node(nt, "ShaderNodeTexCoord", -1170, -370)
    sep = node(nt, "ShaderNodeSeparateXYZ", -965, -365)
    nt.links.new(direction.outputs["Normal"], sep.inputs[0])
    height = node(nt, "ShaderNodeMapRange", -763, -358)
    nt.links.new(sep.outputs[2], height.inputs[0])
    height.inputs[1].default_value = -0.9
    height.inputs[2].default_value = 0.45
    sky = node(nt, "ShaderNodeValToRGB", -542, -389)
    sky.color_ramp.elements[0].color = (0.084, 0.379, 0.55, 1)
    sky.color_ramp.elements.new(0.4).color = (0.53, 1.29, 1.58, 1)
    sky.color_ramp.elements.new(0.62).color = (2.97, 2.54, 1.64, 1)
    sky.color_ramp.elements[1].color = (0.26, 0.65, 0.72, 1)
    nt.links.new(height.outputs[0], sky.inputs[0])
    haze = node(nt, "ShaderNodeBackground", -171, -331)
    nt.links.new(sky.outputs[0], haze.inputs[0])
    eye = node(nt, "ShaderNodeLightPath", -559, 446)
    comb = node(nt, "ShaderNodeMixShader", 125, 162)
    nt.links.new(eye.outputs[0], comb.inputs[0])
    nt.links.new(bg.outputs[0], comb.inputs[1])
    nt.links.new(haze.outputs[0], comb.inputs[2])
    out = next(n for n in nt.nodes if n.type == "OUTPUT_WORLD")
    out.location = (389, 190)
    nt.links.new(comb.outputs[0], out.inputs[0])
    light("Window through the monsoon", (-10, -7, 12.4), (1, 0.83, 0.71), 7.4, 4)
    light("Backlight", (3, 6, 10), (1, 0.79, 0.6), 4.6, 6)
    light("Water bounce", (1, -6, 2.85), (0.39, 0.79, 0.95), 280, 5, "area")
    light("Low window", (-5, -9, 6.4), (1, 0.77, 0.61), 580, 5, "area")
    # A little reflected colour inside the shaded side of the crown.
    for mat, factor in [(ink, 0.155), (bark, 0.028)]:
        m = mat.node_tree
        shader = next(n for n in m.nodes if n.type == "BSDF_PRINCIPLED")
        m.links.new(shader.inputs["Base Color"].links[0].from_socket, shader.inputs["Emission Color"])
        shader.inputs["Emission Strength"].default_value = factor
    plane = bpy.data.meshes.new("Shadow table")
    sweep = (
        [(-72, -0.007), (5, -0.007)]
        + [(5 + 10 * sin(pi * j / 48), 9.993 - 10 * cos(pi * j / 48)) for j in range(1, 25)]
        + [(15, 60)]
    )
    plane.from_pydata(
        [(x, y, z) for y, z in sweep for x in [-125, 125]],
        [],
        [(a, a + 1, a + 3, a + 2) for a in range(0, 2 * (len(sweep) - 1), 2)],
    )
    for f in plane.polygons:
        f.use_smooth = True
    ob = bpy.data.objects.new("Matte   /   preview only", plane)
    studio.objects.link(ob)
    m, nt, p = surface("Matte  /  preview only")
    geom = node(nt, "ShaderNodeNewGeometry", -1100, 0)
    sep = node(nt, "ShaderNodeSeparateXYZ", -880, 0)
    nt.links.new(geom.outputs[0], sep.inputs[0])
    mapping = node(nt, "ShaderNodeMapRange", -680, 0)
    nt.links.new(sep.outputs[2], mapping.inputs[0])
    mapping.inputs[2].default_value = 15
    ramp = node(nt, "ShaderNodeValToRGB", -480, 50)
    ramp.color_ramp.elements[0].color = (0.032, 0.061, 0.063, 1)
    ramp.color_ramp.elements[1].color = (0.009, 0.027, 0.044, 1)
    ramp.color_ramp.elements.new(0.23).color = (0.065, 0.146, 0.166, 1)
    nt.links.new(mapping.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], p.inputs[0])
    # Keep contact shadows but let the upper seamless wall fall into haze.
    p.inputs["Emission Strength"].default_value = 0.87
    nt.links.new(ramp.outputs[0], p.inputs["Emission Color"])
    ob.data.materials.append(m)
    return {
        "crown": camera("01   From the landing", (5.7, -26.4, 7.44), (0.04, 0, 5.66), 40),
        "gate": camera("02   Above old wood", (1.68, -3.43, 3.68), (0.41, 1.66, 5.5), 19),
        "flight": camera("03   Under the east arm", (1.32, -4.35, 1.5), (0.18, 0.23, 4.47), 20),
        "pollen": camera("04   The near side", (3.74, -3.21, 3.14), (2.78, -2.09, 3.36), 45),
        "silk": camera("05   Folds", (0.21, -3.14, 3.65), (-0.95, -1.82, 4.94), 59),
        "reverse": camera("06   From above the river", (-12.6, 16.7, 17.6), (0, 0, 5.65), 39),
        "foot": camera("07   Root fan", (-3.19, -5.51, 2.4), (-0.05, 0, 1.08), 32),
        "tunnel": camera("08   Through the upper gap", (0.84, -3.92, 5.02), (1.94, 2.19, 5.17), 22),
    }


def render():
    shots = setup()
    scene.camera = shots["crown"]
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1364
    scene.render.filepath = "//views/"
    stage = next(o for o in studio.objects if o.type == "MESH")
    stage.rotation_euler.z = math.atan2(scene.camera.location.x, -scene.camera.location.y)
    (HOME / "views").mkdir(exist_ok=True)
    for name, dist, fstop in [
        ("pollen", 1.42, 2.65),
        ("silk", 2.03, 1.93),
        ("tunnel", 4.8, 2),
        ("flight", 5, 1.3),
        ("gate", 4, 1.3),
    ]:
        dof = shots[name].data.dof
        dof.use_dof = True
        dof.focus_distance = dist
        dof.aperture_fstop = fstop
    for ob in scene.objects:
        ob.select_set(False)
    bpy.context.view_layer.objects.active = root
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                sp = area.spaces.active
                sp.overlay.show_overlays = False
                sp.region_3d.view_location = (0, 0, 5.6)
                sp.region_3d.view_distance = 22
                sp.region_3d.view_rotation = scene.camera.rotation_euler.to_quaternion()
                sp.shading.type = enum(sp.shading, "type", "material")
    for ob in studio.objects:
        ob.hide_set(True)
    for cam in shots.values():
        cam.data.display_size = 0.37
    if "save" in args:
        for img in bpy.data.images:
            if img.packed_file:
                img.filepath = "//textures/" + Path(img.filepath).name
        bpy.ops.wm.save_as_mainfile(filepath=str(HOME / "Kadali.blend"), compress=True)
    for name, cam in shots.items():
        if name not in args and "all" not in args:
            continue
        scene.camera = cam
        stage = next(o for o in studio.objects if o.type == "MESH")
        stage.rotation_euler.z = math.atan2(cam.location.x, -cam.location.y)
        close = cam.location.length < 9 and name not in ("foot",)
        stage.hide_render = close
        if close:
            bg = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
            bg.inputs[0].default_value = (0.29, 0.57, 0.8, 1)
        else:
            bg = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
            bg.inputs[0].default_value = (0.31, 0.54, 0.73, 1)
        for ob in studio.objects:
            if ob.type == "LIGHT" and ob.name.startswith("Low window"):
                ob.data.energy = 320 if close else 580
            if ob.type == "LIGHT" and ob.name.startswith("Backlight"):
                ob.data.energy = 6.7 if close else 4.6
        width = 900 if "draft" in args else 1920
        scene.render.resolution_x = width
        scene.render.resolution_y = round(width * (0.71 if name in ["crown", "reverse"] else 0.58))
        scene.render.filepath = str((work if "draft" in args else HOME / "views") / (name + ".png"))
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    heartwood()
    if "bare" not in args:
        spread()
    print(
        "Meshes",
        [(o.name, len(o.data.vertices), len(o.data.loop_triangles)) for o in tree.objects if o.data],
        flush=True,
    )
    bpy.context.view_layer.update()
    if "export" in args:
        deliver()
    render()
