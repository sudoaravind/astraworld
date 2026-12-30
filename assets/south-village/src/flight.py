"""Projection check in the reopened lane and silent review flight."""
from pathlib import Path
import bpy,sys,json,os
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parent.parent
assert bpy.app.background
bpy.ops.wm.open_mainfile(filepath=str(root/'models'/'Lane.blend'),load_ui=False)
sc=bpy.context.scene
files=[im for im in bpy.data.images if im.type=='IMAGE' and im.source=='FILE']
print('Lane images',[(i.name,bool(i.packed_file)) for i in files],flush=True)
assert len(files)>=4 and all(i.packed_file for i in files)
sc.camera=next(o for o in sc.objects if o.name.startswith('06') and o.type=='CAMERA')
points=[];faces=[]
for ob in sc.objects:
 if ob.type!='MESH':continue
 offset=len(points);points.extend([ob.matrix_world@p.co for p in ob.data.vertices])
 faces.extend([tuple(i+offset for i in p.vertices) for p in ob.data.polygons])
mesh=BVHTree.FromPolygons(points,faces)
prev=None;rad=999
for frame in range(1,181):
 sc.frame_set(frame)
 p=sc.camera.matrix_world.translation.copy()
 if prev is not None:
  distance=(p-prev).length
  for i in range(6):
   rad=min(rad,mesh.find_nearest(prev.lerp(p,i/5))[3]-distance*.1)
 prev=p
print('Clear path in set',rad,flush=True)
assert rad>.21
(root/'review/flight.json').write_text(json.dumps(dict(radius_m=rad,frames=180,packed=len(files),fps=24),indent=2)+'\n')
sc.render.threads_mode='FIXED';sc.render.threads=3
sc.render.resolution_percentage=100;sc.render.resolution_x=1152;sc.render.resolution_y=648
sc.render.image_settings.file_format='PNG';sc.render.image_settings.compression=16
sc.render.use_persistent_data=True;sc.cycles.samples=4
directory=root/'.work'/'frames';directory.mkdir(exist_ok=True)
sc.render.filepath=str(directory)+'/'
if 'movie' in sys.argv:
 bpy.ops.render.render(animation=True)
else:
 for i in (1,57,86,108,146,180):
  sc.frame_set(i)
  sc.render.filepath=str(directory/('%04d.png'%i))
  bpy.ops.render.render(write_still=True)
