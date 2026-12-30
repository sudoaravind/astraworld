"""Open the packed work, then load each GLB into its own empty background file."""

import bpy, sys, math, json, os
from pathlib import Path
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
import numpy as np

assert bpy.app.background
root = Path(__file__).resolve().parent.parent
os.chdir(root)
args = sys.argv[sys.argv.index("--") + 1 :]
routes = {
    "From bridge landing through hall and first cloth gap": [
        (-50.4, 2.8, -52.5),
        (-42, 2.62, -39),
        (-33, 2.63, -34),
        (-25.25, 2.73, -31),
        (-24.77, 2.78, -25),
        (-24, 2.78, -16),
        (-24, 2.59, -8),
        (-24, 2.65, 1.9),
        (-24, 1.52, 5),
        (-24, 0.68, 10),
    ],
    "Hall veranda": [(-34.5, 2.91, -20.57), (-4.5, 2.91, -22.673)],
    "Over landing": [(-0.15, 2.57, -5.6), (-0.15, 2.56, 1), (-0.15, 1.42, 5), (-0.15, 0.6, 7.8)],
    "Between timber fingers": [(5, 0.7, 14), (5, 0.81, 5.63), (5, 2.62, 2.91), (5, 2.62, 0.1)],
}
for u in (858, 890, 922, 954, 986):
    x = round((u - 938) * 0.3, 4)
    routes["Cloth gap at u=" + str(u)] = [(x, 3.59, -15), (x, 3.59, -5), (x, 2.42, 0.1)]


def shot(scene, key, ob):
    scene.camera = ob
    scene.render.resolution_x = ob.data["w"]
    scene.render.resolution_y = ob.data["h"]
    scene.render.filepath = str(root / "renders" / f"{key}.png")
    bpy.ops.render.render(write_still=True)


for far in (False, True):
    glb = "Egret" + ("-skyline" if far else "")
    if not (root / (glb + ".blend")).exists():
        continue
    bpy.ops.wm.open_mainfile(filepath=str(root / (glb + ".blend")))
    scene = bpy.context.scene
    files = [i for i in bpy.data.images if i.source == "FILE"]
    assert len(files) >= 2 and all(i.packed_file for i in files)
    assert scene.camera.name == "wharf"
    cameras = {
        ob.name: (ob.matrix_world.copy(), ob.data.lens, ob.data["w"], ob.data["h"])
        for ob in scene.objects
        if ob.type == "CAMERA"
    }
    scene.collection.children["STUDY"].hide_render = True
    which = ["proof", "proof-close", "flight"] if not far else ["flight"]
    if "stills" in args and not far:
        for key in which[:2]:
            shot(scene, "master-" + key, scene.objects[key])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(root / "exports" / (glb + ".glb")))
    scene = bpy.context.scene
    bpy.context.view_layer.update()
    objs = [ob for ob in scene.objects if ob.type == "MESH"]
    expect = json.load(open("exports/" + glb + ".json"))
    assert len(objs) == len(expect) == 14 and len(bpy.data.materials) == 1
    pts = []
    tris = []
    trees = {}
    for ob in objs:
        m = ob.data
        assert len(m.uv_layers) == 1 and len(m.color_attributes) == 1
        assert len(m.loop_triangles) == expect[ob.name]["triangles"]
        N = len(pts)
        pts.extend(ob.matrix_world @ v.co for v in m.vertices)
        tris.extend(tuple(N + i for i in t.vertices) for t in m.loop_triangles)
        trees[ob.name] = BVHTree.FromPolygons(
            pts[N:], [tuple(t.vertices) for t in m.loop_triangles], all_triangles=True
        )
    overlap = {}
    for m, first in trees.items():
        for n, last in trees.items():
            if m < n:
                pairs = first.overlap(last)
                if pairs:
                    overlap[m + " / " + n] = len(pairs)
                    print("Overlap", m, n, len(pairs), flush=True)
    tree = BVHTree.FromPolygons(pts, tris, all_triangles=True)
    arr = np.array([(x, z, -y) for x, y, z in pts])
    report = {
        "intersections": overlap,
        "triangles": len(tris),
        "vertices": len(pts),
        "bounds": [arr.min(0).tolist(), arr.max(0).tolist()],
        "routes": {},
    }
    for title, line in routes.items():
        radius = 100
        steps = 0
        for p, q in zip(line, line[1:]):
            a, b = (V((x, -z, y)) for x, y, z in (p, q))
            length = (a - b).length
            n = math.ceil(length / 0.04)
            for j in range(n + 1):
                check = a.lerp(b, j / n)
                _, _, _, dist = tree.find_nearest(check)
                if dist - length / (2 * n) < radius:
                    radius = dist - length / (2 * n)
                    close = [round(v, 3) for v in (check.x, check.z, -check.y)]
                steps += 1
        print(glb, title, round(radius, 3), close, flush=True)
        report["routes"][title] = {
            "points": line,
            "samples": steps,
            "radius_m": math.floor(radius * 1000) / 1000,
            "nearest_sample": close,
        }
    Path("exports/" + glb + "-checks.json").write_text(json.dumps(report, indent=2))
    scene.view_settings.view_transform = "Standard"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 10
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 0
    scene.render.resolution_percentage = 100
    scene.world = bpy.data.worlds.new("Air")
    scene.world.use_nodes = True
    next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND").inputs[0].default_value = (
        0.35,
        0.58,
        0.68,
        1,
    )
    for key in which:
        mat, lens, w, h = cameras[key]
        cam = bpy.data.cameras.new(key)
        cam.lens = lens
        cam.clip_end = 650
        cam.clip_start = 0.02
        ob = bpy.data.objects.new(key, cam)
        scene.collection.objects.link(ob)
        ob.matrix_world = mat
        cam["w"] = w
        cam["h"] = h
        if "stills" in args:
            shot(scene, ("skyline-" if far else "glb-") + key, ob)
    assert not overlap, overlap
    assert min(entry["radius_m"] for entry in report["routes"].values()) >= 0.28
    if far or "film" not in args:
        continue
    # The reference stage alone is appended. Every shop and pier in the film is a GLB import.
    with bpy.data.libraries.load(str(root / "Egret.blend"), link=False) as (source, dst):
        dst.collections = ["STUDY"]
    stage = dst.collections[0]
    scene.collection.children.link(stage)
    scene.cycles.max_bounces = 2
    scene.cycles.samples = 4
    scene.render.use_persistent_data = True
    scene.camera = ob
    cam.lens = 24
    scene.render.resolution_x = 864
    scene.render.resolution_y = 486
    scene.render.image_settings.file_format = "PNG"
    frames = root / "cache" / "flight"
    frames.mkdir(exist_ok=True)
    # Move along the verified polyline, facing the channel.
    path = [V((x, -z, y)) for x, y, z in next(iter(routes.values()))[3:]]
    lengths = [(q - p).length for p, q in zip(path, path[1:])]

    def along(d):
        for a, b, ll in zip(path, path[1:], lengths):
            if d <= ll:
                return a.lerp(b, d / ll)
            d -= ll
        return path[-1] + V((0, -d, 0))

    for i in range(144):
        t = i / 143
        pos = sum(lengths) * (0.67 * t + 0.33 * t * t)
        ob.location = along(pos)
        target = along(pos + 8)
        target.z = max(target.z, 1.12)
        ob.rotation_euler = (target - ob.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(frames / f"{i:04}.png")
        bpy.ops.render.render(write_still=True)
