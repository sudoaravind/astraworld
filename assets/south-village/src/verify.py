import bpy,sys,os,math,json,struct
from pathlib import Path
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
import numpy as np
root=Path(__file__).resolve().parent.parent
os.chdir(root)
args=sys.argv[sys.argv.index('--')+1:]
assert bpy.app.background
# Blender uses north-positive Y. Tests cover the full approaches from outside the envelopes.
paths=dict(
 Lac=[[(-6.9,-2.082,1.164),(6.85,-2.082,1.164)]],
 Rain=[[(0,-5.28,1.34),(0,0,1.34)],[(0,0,1.34),(0,0,6.32)]],
 Indigo=[[(-5.13,-1.747,1.539),(3.23,-1.747,1.539)]],
 Reed=[[(-5.49,-1.792,1.532),(5.49,-1.792,1.532)]],
 Sheaf=[[(-1.98,-4.665,1.538),(-1.98,4.665,1.538)],[(-7.77,.203,1.087),(1.56,.203,1.087)]])
def check(name):
 file=root/'models'/(name+'.glb')
 buf=file.read_bytes();sz=struct.unpack_from('<I',buf,12)[0];doc=json.loads(buf[20:20+sz])
 assert buf[:4]==b'glTF' and len(buf)==struct.unpack_from('<I',buf,8)[0]
 assert len(doc['images'])==1 and 'bufferView' in doc['images'][0] and 'KHR_materials_unlit' in doc['materials'][0]['extensions']
 primitives=[p for m in doc['meshes'] for p in m['primitives']]
 def total(path):return sum(doc['accessors'][path(p)]['count'] for p in primitives)
 ntri=total(lambda p:p['indices'])//3
 nvert=total(lambda p:p['attributes']['POSITION'])
 bpy.ops.wm.open_mainfile(filepath=str(root/'models'/(name+'.blend')),load_ui=False)
 sc=bpy.context.scene
 imgs=[i for i in bpy.data.images if i.type=='IMAGE' and i.source=='FILE']
 assert all(i.packed_file for i in imgs) and len(imgs)==2
 model=next(c for c in sc.collection.children if c.name.startswith(name))
 original=sum(len(o.data.polygons) for o in model.objects)
 main=sc.camera
 pose=main.matrix_world.copy();lens=main.data.lens
 print('Reopened',name,original,flush=True)
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(file),merge_vertices=False)
 sc=bpy.context.scene
 points=[];tri=[]
 for o in sc.objects:
  if o.type!='MESH':continue
  k=len(points);points.extend(o.matrix_world@p.co for p in o.data.vertices)
  tri.extend([tuple(i+k for i in poly.vertices) for poly in o.data.polygons])
 assert ntri==len(tri)
 xyz=np.array(points);lo,hi=xyz.min(0),xyz.max(0)
 assert abs(lo[2])<.001
 bb=[round(float(r),4) for r in 2*np.maximum(-lo,hi)[:2]]
 mesh=BVHTree.FromPolygons(points,tri,all_triangles=True)
 def clearance(a,b):
  count=math.ceil((V(a)-V(b)).length/.025)
  rad=min(mesh.find_nearest(V(a).lerp(V(b),i/count))[3] for i in range(count+1))-.01251
  return dict(start=a,end=b,radius_m=math.floor(rad*1000)/1000)
 results=[clearance(a,b) for a,b in paths[name]]
 print(bb,results,flush=True)
 assert min(p['radius_m'] for p in results)>.127
 cam=bpy.data.cameras.new('Proof');cam.lens=lens;cam.clip_start=.015
 ob=bpy.data.objects.new('Proof',cam);sc.collection.objects.link(ob);ob.matrix_world=pose;sc.camera=ob
 sc.world=bpy.data.worlds.new('Isolation');sc.world.color=(.463,.624,.595)
 sc.world.use_nodes=True
 next(n for n in sc.world.node_tree.nodes if n.type=='BACKGROUND').inputs[0].default_value=(.463,.624,.595,1)
 sc.render.engine='CYCLES';sc.cycles.max_bounces=0;sc.cycles.samples=8;sc.cycles.use_denoising=False
 sc.view_settings.view_transform='Standard'
 sc.render.resolution_percentage=100;sc.render.resolution_x=1260;sc.render.resolution_y=798
 sc.render.filepath=str(root/'review'/(name+'-export.png'))
 bpy.ops.render.render(write_still=True)
 image=next(i for i in bpy.data.images if i.type=='IMAGE' and i.source=='FILE')
 atlas=list(image.size)
 bpy.ops.wm.read_factory_settings(use_empty=True)
 path=root/'models'/(name+'-far.glb')
 bpy.ops.import_scene.gltf(filepath=str(path))
 obs=[o for o in bpy.context.scene.objects if o.type=='MESH']
 assert len(obs)==1
 xyz=np.array([obs[0].matrix_world@v.co for v in obs[0].data.vertices])
 assert abs(xyz.min(0)[2])<.001 and np.all(abs(xyz.max(0)-hi)<.55)
 far=dict(triangles=len(obs[0].data.polygons),bytes=path.stat().st_size)
 return dict(skyline=far,triangles=ntri,vertices=nvert,meshes=len(primitives),bytes=len(buf),atlas=atlas,packed=len(imgs),envelope=bb,boundsBlender=[[round(float(t),4) for t in lo],[round(float(t),4) for t in hi]],clearanceBlender=results)
checks={name:check(name) for name in paths}
Path('review/checks.json').write_text(json.dumps(checks,indent=2,default=float)+'\n')
