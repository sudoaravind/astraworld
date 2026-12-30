"""Read back both delivered formats. Validate a moving sphere along real mesh routes."""

import bpy, numpy as np, sys, json
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
from math import ceil, floor
from studio import reset, lens, opts, extras, views, models, work, here, setshot

assert bpy.app.background


def render(sc, path, key):
    setshot(sc, key, True)
    sc.cycles.samples = 7
    sc.render.filepath = str(views / (path + ".png"))
    bpy.ops.render.render(write_still=True)


def scan(obs):
    pts = []
    fs = []
    for obj in obs:
        m = obj.data
        start = len(pts)
        pts.extend([obj.matrix_world @ v.co for v in m.vertices])
        fs.extend([tuple(start + x for x in f.vertices) for f in m.loop_triangles])
    tree = BVHTree.FromPolygons(pts, fs, all_triangles=True)
    lo = np.min(pts, axis=0)
    hi = np.max(pts, axis=0)
    assert abs(lo[2]) < 0.001
    return tree, len(fs), len(pts), np.round(lo, 5).tolist(), np.round(hi, 5).tolist()


def routes(name, tree):
    # In Blender xyz. A distance field changes by at most the distance travelled.
    lines = []

    def probe(label, a, b):
        a = Vector(a)
        b = Vector(b)
        length = (b - a).length
        steps = ceil(length / 0.025)
        radius = min(
            tree.find_nearest(a.lerp(b, i / steps))[3] for i in range(steps + 1)
        ) - length / (steps * 2)
        assert radius > 0.119, (label, a, b, radius)
        lines.append(
            dict(
                route=label,
                start=list(a),
                end=list(b),
                samples=steps + 1,
                minimumRadius=floor(radius * 1000) / 1000,
            )
        )

    if name in ("Walk", "Quiet"):
        probe("Aisle", (-7.31, 0, 1.57), (7.31, 0, 1.57))
        probe("Court into aisle", (1.58, -3.62, 1.19), (1.58, 0, 1.19))
        probe("Pedestal height", (-7.31, -0.913, 0.78), (7.31, -0.913, 0.78))
    if name == "Turn":
        probe("Bend in", (-3.4, 0, 1.57), (0, 0, 1.57))
        probe("Bend out", (0, 0, 1.57), (0, -3.4, 1.57))
    if name in ("Lotus", "Square", "Vault", "Crown"):
        probe("Stair approach", (0, -4.84, 1.19), (0, -1.624, 1.78))
        probe("Porch cross flight", (-2.74, -1.484, 1.875), (2.74, -1.484, 1.875))
    if name == "Pool":
        probe("Above the flower seat", (0, -3.71, 1.91), (0, 2.43, 1.91))
        probe("Side opening", (-2.76, 0, 1.97), (2.76, 0, 1.97))
    return lines


def check(name):
    bpy.ops.wm.open_mainfile(filepath=str(models / (name + ".blend")))
    sc = bpy.context.scene
    packed = [i for i in bpy.data.images if i.source == "FILE"]
    assert len(packed) == 1 and packed[0].packed_file and sc.camera.name == "Eye • " + name
    data = {"packed": packed[0].name, "size": list(packed[0].size)}
    original = [o for o in bpy.data.collections[name + " • Flight model"].objects]
    assert all(not o.data.validate() for o in original)
    orig = scan(original)
    for o in list(sc.objects):
        if o.name.startswith("STUDIO"):
            o.hide_render = True
    if name in ("Crown", "Walk"):
        render(sc, name + "-source", name)
    for far in [False, True]:
        tag = name + ("-far" if far else "")
        sc = reset()
        file = models / (tag + ".glb")
        bpy.ops.import_scene.gltf(filepath=str(file))
        bpy.context.view_layer.update()
        obs = list(sc.objects)
        assert len(obs) == 1 and all(
            o.type == "MESH" and o.data.color_attributes and o.data.uv_layers for o in obs
        )
        tree, n, v, lo, hi = scan(obs)
        assert not obs[0].data.validate()
        if not far:
            assert (
                n == orig[1]
                and np.allclose(lo, orig[3], atol=0.0001)
                and np.allclose(hi, orig[4], atol=0.0001)
            )
        rec = dict(
            triangles=n,
            verticesImported=v,
            low=lo,
            high=hi,
            dimensions=np.round(np.subtract(hi, lo), 4).tolist(),
            bytes=file.stat().st_size,
            routes=routes(name, tree),
        )
        print(tag, rec, flush=True)
        data["far" if far else "near"] = rec
        lens(sc, sc.collection, name, opts[name])
        if far:
            if name in ("Walk", "Crown", "Pool", "Square"):
                render(sc, tag + "-proof", name)
        else:
            render(sc, tag + "-proof", name)
            for key in ["monsoon", "offering", "pool-eye", "passage"]:
                if key in extras.get(name, {}):
                    lens(sc, sc.collection, key, extras[name][key])
                    render(sc, key + "-proof", key)
    return data


report = {}
for name in opts:
    report[name] = check(name)
    (work / "checks.json").write_text(json.dumps(report, indent=2))
(here / "checks.json").write_text(json.dumps(report, indent=2) + "\n")
