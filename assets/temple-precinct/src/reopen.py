"""Reopen both camera studies, verify their linked data and compare fresh renders."""

import bpy, json
from studio import here, work, views
from pathlib import Path
from mathutils import Matrix
import numpy as np

assert bpy.app.background
results = {}


def read(path):
    img = bpy.data.images.load(str(path), check_existing=False)
    data = np.empty(len(img.pixels), dtype="f")
    img.pixels.foreach_get(data)
    bpy.data.images.remove(img)
    return data


for key in ["Pool", "Crown"]:
    name = key + "-bank"
    bpy.ops.wm.open_mainfile(filepath=str(here / (name + ".blend")))
    sc = bpy.context.scene
    images = [im for im in bpy.data.images if im.source == "FILE"]
    assert len(images) == 3 and all(im.packed_file for im in images)
    meshes = [
        ob
        for ob in sc.objects
        if ob.type == "MESH" and not ob.name.startswith("STUDIO")
    ]
    assert len(meshes) == 1 and meshes[0].matrix_world == Matrix.Identity(4)
    assert sc.camera.name == "Eye • " + name
    dest = work / (name + "-check.png")
    sc.render.filepath = str(dest)
    bpy.ops.render.render(write_still=True)
    diff = np.abs(read(dest) - read(views / (name + ".png")))
    assert float(diff.mean()) < 0.00003
    results[key] = dict(
        images=[im.name for im in images],
        maxDelta=float(diff.max()),
        meanDelta=float(diff.mean()),
    )
    print(key, results[key], flush=True)
(here / "studio.json").write_text(json.dumps(results, indent=2) + "\n")
