"""Reopen the freestanding passage and test consecutive GLB modules in studio space."""

from studio import here, work, views, models, setshot
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import bpy, json

assert bpy.app.background
bpy.ops.wm.open_mainfile(filepath=str(here / "Passage.blend"))
sc = bpy.context.scene
ims = [im for im in bpy.data.images if im.source == "FILE"]
assert len(ims) == 3 and all(i.packed_file for i in ims)
assets = [ob for ob in sc.objects if ob.type == "MESH" and not ob.name.startswith("STUDIO")]
assert len(assets) == 3
trees = [BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get()) for o in assets]
a = Vector((7.2, 0, 1.57))
b = Vector((-36, 0, 1.57))
d = (
    min(
        tree.find_nearest(o.matrix_world.inverted() @ a.lerp(b, j / 1728))[3]
        for j in range(1729)
        for tree, o in zip(trees, assets)
    )
    - 0.0125
)
assert d > 1
info = {
    "length": 43.2,
    "spacing": 0.025,
    "minRadius": round(d, 4),
    "samples": 1729,
    "textures": [i.name for i in ims],
}
(here / "passage.json").write_text(json.dumps(info, indent=2) + "\n")
print(info)
setshot(sc, "gold-hour", False)
sc.render.filepath = str(work / "reopened.png")
bpy.ops.render.render(write_still=True)
