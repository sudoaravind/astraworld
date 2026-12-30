"""Round-trip each GLB in a fresh Blender process and check the two flight paths."""

from pathlib import Path
import bpy, sys, json

if not bpy.app.background:
    raise RuntimeError("Use a fresh background Blender")
root = Path(__file__).resolve().parent
sys.path.insert(0, str(root))
args = sys.argv[sys.argv.index("--") + 1 :]
name = args[0]
if name not in ("temple", "temple-far"):
    raise ValueError("Choose temple or temple-far")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root / (name + ".glb")))
from atelier import scene, world, V

bpy.context.view_layer.update()
objects = list(scene.objects)
assert all(ob.type == "MESH" for ob in objects)
deps = bpy.context.evaluated_depsgraph_get()


def clear(start, end):
    a, b = world(start), world(end)
    result = scene.ray_cast(deps, a, (b - a).normalized(), distance=(b - a).length)
    if result[0]:
        raise AssertionError((start, end, result[4].name, tuple(result[1])))


for offset in (-0.27, 0, 0.27):
    for h in (2.98, 3.18, 3.38):
        clear((offset, h, 42.46), (offset, h, 12.35))
        clear((-16.27, h, 21.7 + offset), (16.27, h, 21.7 + offset))
print("PASS • 18 clear flight rays")
pts = [ob.matrix_world @ v.co for ob in objects for v in ob.data.vertices]
lo = [min(v[i] for v in pts) for i in range(3)]
hi = [max(v[i] for v in pts) for i in range(3)]
assert abs(lo[2]) < 0.001 and abs(hi[2] - 52.865) < 0.005
assert max(abs(lo[i] + hi[i]) for i in (0, 1)) < 0.39
if name == "temple":
    nandi = next(ob for ob in objects if ob.name.startswith("Nandi • continuous"))
    assert nandi.location.y < -28
    assert min(ob.location.y for ob in objects if ob.name.startswith("Tala ")) > 17


def tris(me):
    return sum(len(p.vertices) - 2 for p in me.polygons)


unique = {ob.data for ob in objects}
print(
    name,
    len(objects),
    "objects",
    len(unique),
    "mesh data blocks",
    sum(map(tris, unique)),
    "stored triangles",
    sum(tris(ob.data) for ob in objects),
    "visible triangles",
    lo,
    hi,
)
if "render" in args:
    from study import setup, render, PRE

    setup()
    (root / ".work").mkdir(exist_ok=True)
    for camera in ["tower", "hall", "nandi"] if name == "temple" else ["tower"]:
        scene.camera = bpy.data.objects[camera]
        c = scene.camera.data
        scene.render.resolution_x = c["width"]
        scene.render.resolution_y = c["height"]
        scene.render.resolution_percentage = 55
        scene.view_settings.exposure = 0.84 if camera == "hall" else -0.19
        scene.render.filepath = str(root / ".work" / ("import-" + name + "-" + camera + ".png"))
        bpy.ops.render.render(write_still=True)
