"""Editable wood and a compact unlit glTF for the browser."""
import bpy
import json
import numpy as np
import struct
from pathlib import Path

assert bpy.app.background, "Use a separate Blender process"
here = Path(__file__).resolve().parent
work = here.parent / ".work/fig"
bpy.ops.wm.read_factory_settings(use_empty=True)
data = np.load(work / "mapped.npz")
mesh = bpy.data.meshes.new("Aal · fused bark and buttresses")
p=data["p"].copy()
p[:,2] -= 4.0625  # at (160,490), the ground is 4.0625 metres above the pool
mesh.from_pydata(p.tolist(),[],data["f"].tolist())
obj=bpy.data.objects.new("Aal · the pool fig",mesh)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj
obj.select_set(True)
mesh.uv_layers.new(name="Grain").data.foreach_set("uv",data["uv"].astype(np.float32).ravel())
for poly in mesh.polygons:
    poly.use_smooth=True
mat=bpy.data.materials.new("Amber light · indigo shade")
if not mat.node_tree:
    mat.use_nodes=True
nodes=mat.node_tree.nodes
links=mat.node_tree.links
bsdf=next(n for n in nodes if n.type=="BSDF_PRINCIPLED")
bsdf.inputs["Roughness"].default_value=1
tex=nodes.new("ShaderNodeTexImage")
tex.location.x=-630
tex.image=bpy.data.images.load(str(work / "Bark.jpg"))
tex.image.name="Aal · canopy light"
tex.image.pack()
links.new(tex.outputs["Color"],bsdf.inputs["Base Color"])
mesh.materials.append(mat)
scene=bpy.context.scene
scene.unit_settings.system="METRIC"
scene.view_settings.view_transform="Standard"
dest=here.parents[2] / "web/models/aal.glb"
bpy.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_yup=True,
    export_animations=False,export_texcoords=True,export_normals=True,export_lights=False,export_cameras=False)
blob=dest.read_bytes()
length=struct.unpack_from("<I",blob,12)[0]
model=json.loads(blob[20:20+length])
assert "TEXCOORD_0" in model["meshes"][0]["primitives"][0]["attributes"]
assert len(model["images"])==1
model["materials"][0]["extensions"]={"KHR_materials_unlit":{}}
model["extensionsUsed"]=["KHR_materials_unlit"]
header=json.dumps(model,separators=(",",":"),ensure_ascii=False).encode("utf8")
header+=b" "*(-len(header)%4)
payload=blob[20+length:]
dest.write_bytes(struct.pack("<4sIII4s",b"glTF",2,20+len(header)+len(payload),len(header),b"JSON")+header+payload)
emission=nodes.new("ShaderNodeEmission")
output=next(n for n in nodes if n.type=="OUTPUT_MATERIAL")
links.new(tex.outputs["Color"],emission.inputs["Color"])
links.new(emission.outputs[0],output.inputs["Surface"])
nodes.remove(bsdf)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(here / "Aal.blend"),compress=True)
print('Exported',len(mesh.polygons),'triangles',dest.stat().st_size,'bytes')
