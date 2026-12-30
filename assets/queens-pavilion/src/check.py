"""Use in a second background session. Reopen, independently import, trace, and render."""
import bpy,sys,os,numpy as np,struct,json
from math import *
from mathutils.bvhtree import BVHTree
from mathutils import Vector as V
from pathlib import Path
assert bpy.app.background
here=Path(__file__).resolve().parent;os.chdir(here.parent);sys.path.insert(0,str(here))
from studio import render,shots
args=sys.argv[sys.argv.index('--')+1:]
far='far' in args
file=Path('Reedwater-skyline.glb' if far else 'Reedwater.glb')
bpy.ops.wm.open_mainfile(filepath=str(Path('Reedwater.blend').resolve()))
scene=bpy.context.scene
actual=[o for o in scene.objects if o.type=='MESH' and not o.users_collection[0].name.startswith('08')]
packed=[i.name for i in bpy.data.images if i.packed_file]
assert len(packed)==3
assert all(len(m.data.color_attributes) and m.data.uv_layers for m in actual)
print('Reopened',len(actual),'painted objects',packed,flush=True)
# Leave the lights, empty backdrop and cameras, and explicitly remove the source meshes.
for obj in actual:bpy.data.objects.remove(obj,do_unlink=True)
bpy.ops.outliner.orphans_purge(do_recursive=True)
data=file.read_bytes()
doc=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
assert doc['extensionsUsed']==['KHR_materials_unlit']
assert all('KHR_materials_unlit' in m['extensions'] and m['doubleSided'] for m in doc['materials'])
assert len(doc['images'])==1 and doc['images'][0]['mimeType']=='image/jpeg'
assert 'animations' not in doc and 'cameras' not in doc
bpy.ops.import_scene.gltf(filepath=str(file.resolve()))
bpy.context.view_layer.update()
polys=[];verts=[]
for obj in bpy.context.selected_objects:
    if obj.type!='MESH':continue
    me=obj.data
    assert len(me.color_attributes)>0 and len(me.uv_layers)>0
    start=len(verts)
    polys.extend([tuple(start+v for v in f.vertices) for f in me.loop_triangles])
    verts.extend([obj.matrix_world@v.co for v in me.vertices])
tree=BVHTree.FromPolygons(verts,polys,all_triangles=True)
gl=np.asarray([(x,h,-y) for x,y,h in verts])
assert np.isfinite(gl).all()
def fmt(a):return [round(float(v),5) for v in a]
checks=dict(file=str(file),bytes=len(data),master_objects=len(actual),packed=packed,meshes=len(doc['meshes']),vertices=sum(doc['accessors'][p['attributes']['POSITION']]['count'] for m in doc['meshes'] for p in m['primitives']),triangles=len(polys),min=fmt(gl.min(0)),max=fmt(gl.max(0)),size=fmt(np.ptp(gl,axis=0)),routes=[])
routes=[('Skim',(-10,.61,0),(10,.61,0)),('South to north',(0,1.52,9),(0,1.52,-9)),('Bridge direction',(-9,2.3,-1.2),(9,2.3,1.52)),('Under eaves',(-2.12,3.3,8.8),(-2.12,3.3,-8.8)),('Through ties',(-2.55,5.55,1.83),(2.55,5.55,1.83)),('Ivory tree bearing',(0,1.4,0),(-3.8,1.4,-10.2)),('Near tree bearing',(0,1.4,0),(-3,1.4,-9.4)),('Bridge entrance bearing',(0,1.4,0),(10.1,1.4,3)),('Northwest side bay',(0,1.4,0),(-8,1.4,-9))]
def clear(name,nodes):
    samples=0;distance=999;delta=.03
    for pa,pb in zip(nodes,nodes[1:]):
        a=V(pa);b=V(pb)
        n=ceil((a-b).length/delta)
        for i in range(n+1):
            x,h,z=a.lerp(b,i/n)
            distance=min(distance,tree.find_nearest((x,-z,h))[3]-(b-a).length/(2*n));samples+=1
    report=dict(path=name,start=fmt(nodes[0]),end=fmt(nodes[-1]),samples=samples,radius_m=floor(distance*1000)/1000)
    checks['routes'].append(report);print(report,flush=True)
for route in routes:clear(route[0],route[1:])
def flight(t):
    # Soft climb through the south lintel, a bank below the central rose and the north exit.
    y=-10.6+21.2*t
    x=-1.14*sin(2*pi*t)+.29*sin(pi*t)
    h=.96+1.98*sin(pi*t)**2
    eye=V((x,y,h))
    look=V((-.36*cos(2*pi*t),1,.20+.23*sin(1.36*pi*t)-.23*t))
    return eye,look
track=[flight(i/143)[0] for i in range(144)]
clear('Camera polyline',[(v.x,v.z,-v.y) for v in track])
checks['blocked_example']=dict(start=[0,1.4,0],end=[-6.66,1.4,-9.8],intersection=bool(tree.ray_cast(V((0,0,1.4)),V((-6.66,9.8,0)).normalized(),11.85)[0]))
assert min(a['radius_m'] for a in checks['routes'])>.105
print(checks['blocked_example'],flush=True)
Path(file.stem+'-check.json').write_text(json.dumps(checks,indent=2)+'\n')
if 'proof' in args:
    render(scene,['alone'] if far else ['alone','bolster','throat'],True,'-skyline' if far else '-glb')
if 'flight' in args:
    scene.render.use_persistent_data=True
    scene.render.threads=2
    for c in scene.collection.children:
        if 'STUDIO' in c.name:c.hide_render=False
    cam=scene.camera=bpy.data.objects['throat']
    scene.render.resolution_x=1024;scene.render.resolution_y=576
    scene.cycles.samples=4;scene.cycles.max_bounces=1;cam.data.lens=20.5
    frames=Path('work/frames');frames.mkdir(exist_ok=True)
    for i,p in enumerate(track):
        t=i/143;direction=flight(t)[1];cam.location=p
        e=direction.to_track_quat('-Z','Y').to_euler()
        e.rotate_axis('Z',.071*sin(2*pi*t))
        cam.rotation_euler=e
        scene.render.filepath=str((frames/f'{i:04d}.png').resolve())
        bpy.ops.render.render(write_still=True)
