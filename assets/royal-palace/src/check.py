"""Measure both exported LODs after native glTF import into a separate factory process."""
import bpy, json,struct
from math import ceil,floor
import studio
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
from collections import defaultdict
import numpy as np
far='far' in args
name='Palace'+('-skyline' if far else '')
filename=root/'export'/(name+'.glb')
data=filename.read_bytes()
doc=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
assert 'cameras' not in doc and len(doc['images'])==1 and 'bufferView' in doc['images'][0]
assert all('KHR_materials_unlit' in m.get('extensions',{}) for m in doc['materials'])
assert all(set(['COLOR_0','TEXCOORD_0','POSITION'])<=set(p['attributes']) for m in doc['meshes'] for p in m['primitives'])
del data
if not far:
    bpy.ops.wm.open_mainfile(filepath=str(root/'Palace.blend'))
    packed=[(i.name,list(i.size)) for i in bpy.data.images if i.packed_file]
    print('Packed',packed,flush=True)
    assert len(packed)==3 and [8192,8192] in [d for _,d in packed]
    old=sum(len(o.data.loop_triangles) for o in bpy.context.scene.objects if o.type=='MESH' and not o.name.startswith('Backdrop'))
    if 'still' in args:studio.shots(bpy.context.scene,['Proof','Hall','Durbar','Frieze','Passage'],'render','',0,12)
s=studio.reset()
bpy.ops.import_scene.gltf(filepath=str(filename))
verts=[];tri=[];counts={}
for o in s.objects:
    if o.type!='MESH':continue
    assert o.location.length<.0001
    m=o.data
    i=len(verts);verts.extend(tuple(o.matrix_world@v.co) for v in m.vertices)
    tri.extend(tuple(i+j for j in f.vertices) for f in m.loop_triangles)
    counts[o.name]=[len(m.vertices),len(m.loop_triangles)]
if not far:
    print('Saved triangles',old,'GLB',len(tri),flush=True)
    assert old==len(tri)
tree=BVHTree.FromPolygons(verts,tri,all_triangles=True)
lo=np.min(verts,0);hi=np.max(verts,0)
assert np.isfinite(verts).all()
report={'name':filename.name,'bytes':filename.stat().st_size,'vertices':len(verts),'triangles':len(tri),'meshes':len(counts),'materials':len(doc['materials']),'primitives':sum(len(m['primitives']) for m in doc['meshes']),'min_XYZ_blender':lo.tolist(),'max_XYZ_blender':hi.tolist(),'size_XYZ_blender':(hi-lo).tolist(),'counts_by_mesh':counts,'routes':{}}
def check(label,*path):
    low=1e6
    for a,b in zip(path,path[1:]):
        start=Vector(a);d=Vector(b)-start
        count=ceil(d.length/.04)
        for j in range(count+1):
            p=start+d*(j/count)
            safe=tree.find_nearest(p)[3]-.5*d.length/count
            if safe<low:low=safe;where=list(p)
    value=floor(low*1000)/1000
    print(label,value,'at',[round(v,3) for v in where],flush=True)
    report['routes'][label]={'radius_lower_bound_m':value,'points_XYZ_blender':path,'bottleneck_sample':where}
check('South gate to inner pool',(0,-23,1.94),(0,19,1.94),(0,27,-.38))
check('West screen walk',(-22.2,-8,1.83),(-22.2,45.49,1.83))
check('West side',(-87.6,-7,1.95),(-87.6,45.49,1.95))
check('Eastern passage',(28.2,-8,1.79),(28.2,45.49,1.79))
check('Eastern return',(87.9,-8,1.92),(87.9,45.49,1.92))
check('North verandas',(-87.3,45.49,1.9),(87.74,45.49,1.9))
check('Reception route',(-90.8,-3.16,2.12),(-15.6,-3.16,2.12),(-14.92,-4.51,2.12),(-.3,-4.51,2.12),(-.3,0,2.12),(-6.14,0,2.12))
check('East pool to apartments',(59,8,-.57),(59,14,1.9),(59,28,1.9))
check('Western basin',(-50.7,14,-.56),(-50.7,27,-.56))
check('Across the reading gallery',(-21.43,12.3,1.76),(28.1,12.3,1.76))
check('South walk',(-88,-3.16,2.2),(-15.65,-3.16,2.2),(-14.92,-4.51,2.2),(14.92,-4.51,2.2),(15.65,-3.16,2.2),(88,-3.16,2.2))
check('Eastern suite passage',(28.16,32.56,1.84),(32.02,32.56,1.84),(35.4,31.21,1.84),(39.68,28.61,1.84),(88,28.61,1.84))
(root/'export'/(name+'-inspection.json')).write_text(json.dumps(report,indent=2)+'\n')
studio.cameras(s)
if 'still' in args:
    studio.shots(s,['Three courts'] if far else ['Proof','Hall','Durbar','Frieze','Passage'],'render','GLB-sky-' if far else 'GLB-',0,12)
if 'flight' in args and not far:
    import flight
    studio.view(s,'Aisle')
    flight.movie(s,root,tree)
