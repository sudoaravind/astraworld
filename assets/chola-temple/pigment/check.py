"""Round-trip the painted GLBs without the garden, lighting or preview shader."""

import bpy
import sys
from pathlib import Path
from mathutils import Vector
import numpy as np

if not bpy.app.background:
    raise RuntimeError("Run using background Blender")
here = Path(__file__).resolve().parent
work = here.parent / ".work"
work.mkdir(exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(here / "Lotus Court - Pigment.blend"))
scene = bpy.context.scene
views = {
    o.name: (o.matrix_world.copy(), o.data.lens, o.data["width"], o.data["height"])
    for o in scene.objects
    if o.type == "CAMERA"
}
print("Packed images", [(i.name, bool(i.packed_file)) for i in bpy.data.images if i.source == "FILE"])
assert all(i.packed_file for i in bpy.data.images if i.source == "FILE")
assert scene.camera.name == "pond"
for far in [False, True]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    glb = "temple-paint" + ("-far" if far else "")
    bpy.ops.import_scene.gltf(filepath=str(here / (glb + ".glb")))
    bpy.context.view_layer.update()
    objs = list(scene.objects)
    assert len(objs) == (1 if far else 8)
    assert all(o.type == "MESH" and o.data.color_attributes and o.data.uv_layers for o in objs)
    assert len(bpy.data.materials) == 1
    print(glb, len(objs), sum(len(o.data.loop_triangles) for o in objs), "triangles")
    points = np.concatenate(
        [np.asarray([tuple(o.matrix_world @ Vector(c)) for c in o.bound_box]) for o in objs]
    )
    lo, hi = points.min(axis=0), points.max(axis=0)
    print("Bounds in Blender", lo, hi)
    assert (
        abs(lo[2]) < 0.001
        and abs(hi[2] - 52.865) < 0.005
        and abs(lo[0] + hi[0]) < 0.004
        and abs(lo[1] + hi[1]) < 0.01
    )
    deps = bpy.context.evaluated_depsgraph_get()

    def test(a, b):
        p = Vector((a[0], -a[2], a[1]))
        d = Vector((b[0], -b[2], b[1])) - p
        hit = scene.ray_cast(deps, p, d.normalized(), distance=d.length)
        assert not hit[0], (a, b, hit[4].name, tuple(hit[1]))

    for k in (-0.27, 0, 0.27):
        for h in (2.98, 3.18, 3.38):
            test((k, h, 24.884), (k, h, -5.226))
            test((-16.27, h, 4.124 + k), (16.27, h, 4.124 + k))
    print("PASS 18 clean rays")
    scene.view_settings.view_transform = "Standard"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 0
    scene.render.resolution_percentage = 73
    sky = scene.world = bpy.data.worlds.new("Unlit daylight")
    sky.color = (0.56, 0.79, 0.81)
    for key in ["tower"] if far else ["tower", "mural", "nandi", "cheek", "cornice", "foot"]:
        matrix, lens, w, h = views[key]
        cam = bpy.data.cameras.new(key)
        cam.lens = lens
        cam.clip_end = 300
        scene.camera = ob = bpy.data.objects.new(key, cam)
        scene.collection.objects.link(ob)
        ob.matrix_world = matrix
        scene.render.resolution_x = w
        scene.render.resolution_y = h
        filename = "proof-" + key + ("-far" if far else "") + ".png"
        scene.render.filepath = str((here if key in ("tower", "mural", "cheek") else work) / filename)
        bpy.ops.render.render(write_still=True)
