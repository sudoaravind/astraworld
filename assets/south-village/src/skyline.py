from pathlib import Path
import bpy
root=Path(__file__).resolve().parent.parent
assert bpy.app.background
for name in ['Rain','Lac','Reed','Sheaf','Indigo']:
 bpy.ops.wm.open_mainfile(filepath=str(root/'models'/(name+'.blend')),load_ui=False)
 sc=bpy.context.scene
 for o in sc.objects:
  if o.type=='MESH':o.hide_render=True
 bpy.ops.import_scene.gltf(filepath=str(root/'models'/(name+'-far.glb')))
 sc.cycles.samples=6;sc.render.threads_mode='FIXED';sc.render.threads=2
 sc.render.resolution_x=600;sc.render.resolution_y=378
 sc.render.filepath=str(root/'review'/(name+'-skyline.png'))
 bpy.ops.render.render(write_still=True)
