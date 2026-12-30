"""Measure the exported GLB in a fresh Blender process, including the cutout cards."""

import json
import struct
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

BASE = Path(__file__).resolve().parents[1]
if not bpy.app.background:
    raise RuntimeError("Run in a background session")
args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
for obj in list(bpy.context.scene.objects):
    bpy.data.objects.remove(obj, do_unlink=True)
file = BASE / "Kadali.glb"
raw = file.read_bytes()
data = json.loads(raw[20 : 20 + struct.unpack_from("<I", raw, 12)[0]])
bpy.ops.import_scene.gltf(filepath=str(file))
scene = bpy.context.scene
assert not data.get("cameras") and not data.get("lights")
root = next(o for o in scene.objects if not o.parent)
assert root.location.length < 1e-6
assert all("KHR_materials_unlit" in m.get("extensions", {}) for m in data["materials"])
assert sum(m.get("alphaMode") == "MASK" and m.get("doubleSided") for m in data["materials"]) == 2
assert all(o.location.length < 1e-6 for o in scene.objects if o.type == "MESH")
assert len(data["images"]) == 3 and all("bufferView" in t for t in data["images"])
assert all("COLOR_0" in p["attributes"] for m in data["meshes"] for p in m["primitives"])
pts = []
faces = []
counts = {}
for obj in scene.objects:
    if obj.type != "MESH":
        continue
    geom = obj.data
    offset = len(pts)
    pts.extend([tuple(obj.matrix_world @ v.co) for v in geom.vertices])
    faces.extend([tuple(offset + i for i in f.vertices) for f in geom.loop_triangles])
    counts[obj.name] = dict(vertices=len(geom.vertices), triangles=len(geom.loop_triangles))
a = np.array(pts)
assert abs(a[:, 2].min()) < 1e-5 and np.isfinite(a).all()
bvh = BVHTree.FromPolygons(pts, faces, all_triangles=True)


def corridor(x, z, dx=0, step=0.04):
    # From -8 m to +8 m. Subtract half a step to bound the clearance between samples.
    return (
        min(bvh.find_nearest((x + dx * y, y, z))[3] for y in np.arange(-8, 8 + 0.5 * step, step))
        - 0.5 * step * (1 + dx * dx) ** 0.5
    )


if "scout" in args:
    for left, right, low, high in [
        (-1.52, -0.43, 4.07, 5.31),
        (0.46, 2.34, 4.06, 5.27),
        (-3.8, -1.9, 5.09, 6.5),
    ]:
        choices = []
        for x in np.arange(left, right, 0.12):
            for z in np.arange(low, high, 0.12):
                for dx in [-0.32, -0.18, 0, 0.18, 0.32]:
                    y = np.arange(-5, 5, 0.18)
                    if all(bvh.find_nearest((x + dx * h, h, z), 0.17)[0] is None for h in y):
                        choices.append((corridor(x, z, dx, 0.14), float(x), float(z), dx))
        print("Scout", sorted(choices, reverse=True)[:3], flush=True)
result = {
    "file": file.name,
    "bytes": file.stat().st_size,
    "bounds_Blender_m": [a.min(0).tolist(), a.max(0).tolist()],
    "dimensions_XYZ_Blender_m": np.ptp(a, axis=0).tolist(),
    "vertices": len(pts),
    "triangles": len(faces),
    "draws": len(data["meshes"]),
    "materials": len(data["materials"]),
    "meshes": counts,
    "flight_lines": [],
}
for x, z, dx in [(1.54, 5.02, 0.18), (-0.68, 4.91, -0.18)]:
    result["flight_lines"].append(
        {
            "x_at_Y0": x,
            "z": z,
            "dx_dy": dx,
            "min_radius_m": float(np.floor(corridor(x, z, dx) * 1000) / 1000),
        }
    )
print(json.dumps(result, indent=2), flush=True)
(BASE / "inspection.json").write_text(json.dumps(result, indent=2) + "\n")
assert result["flight_lines"][0]["min_radius_m"] >= 0.47
assert result["flight_lines"][1]["min_radius_m"] >= 0.25
if "still" in args:
    # No material modifications. A neutral world and sun only.
    from mathutils import Vector

    cam = bpy.data.cameras.new("GLB check")
    scene.camera = bpy.data.objects.new("GLB check", cam)
    scene.collection.objects.link(scene.camera)
    cam.lens = 39
    scene.camera.location = (-9.2, -24.6, 7.7)
    scene.camera.rotation_euler = (
        (Vector((0, 0, 5.7)) - scene.camera.location).to_track_quat("-Z", "Y").to_euler()
    )
    sun = next(
        k.identifier for k in bpy.types.Light.bl_rna.properties["type"].enum_items if k.name == "Sun"
    )
    lamp = bpy.data.lights.new("Sun", sun)
    lamp.energy = 4.1
    ob = bpy.data.objects.new("Sun", lamp)
    scene.collection.objects.link(ob)
    ob.rotation_euler = Vector((0.45, 0.8, -1)).to_track_quat("-Z", "Y").to_euler()
    scene.world.use_nodes = True
    bg = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (0.52, 0.71, 0.79, 1)
    try:
        scene.render.engine = "CYCLES"
    except TypeError as e:
        raise RuntimeError("GLB still requires Cycles") from e
    scene.view_settings.view_transform = "Standard"
    scene.cycles.samples = 6
    scene.cycles.max_bounces = 2
    scene.cycles.transparent_max_bounces = 96
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 830
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(BASE / "views/glb-check.png")
    bpy.ops.render.render(write_still=True)
