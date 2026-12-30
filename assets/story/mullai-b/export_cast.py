"""Build the real-time cast from the self-contained greeting, in Blender.

    blender -b Mullai-B-greeting.blend -P export_cast.py

The compact corrective shapes and arm weights in performance.npz are in
the portrait's vertex order. To rebuild them, set MPFB_DATA to the data
directory containing the CC0 MakeHuman game_engine weights and targets.
"""
from pathlib import Path
import gzip
import json
import os
import struct

import bpy
import numpy as np
from mathutils import Matrix, Vector

here = Path(__file__).resolve().parent
destination = here.parents[2] / 'web/models/note-cast.bin.gz'
scene = bpy.context.scene
graph = bpy.context.evaluated_depsgraph_get()
body = next(o for o in scene.objects if o.name.startswith('Mullai'))
control_count = len(body.data.vertices)
data_file = here / 'performance.npz'
scale = .1
ground = 1.48021
basis = np.array(((1,0,0),(0,0,1),(0,-1,0)))
face_rotation = np.array(Matrix.Rotation(-.032,3,'Z') @ Matrix.Rotation(-.051,3,'X') @
                         Matrix.Rotation(-.034,3,'Y')) * 1.055


def read(values, prop, width, dtype=np.float32):
    data = np.empty(len(values)*width, dtype=dtype)
    values.foreach_get(prop, data)
    return data.reshape(-1, width)


def prepare_weights(folder):
    weights = json.loads((folder/'rigs/standard/weights.game_engine.json').read_text())
    assert weights['license']=='CC0'
    arms = np.zeros((control_count,6),np.float32)
    for name, pairs in weights['weights'].items():
        joint = name.split('_')[0]
        if joint not in ('upperarm','lowerarm','hand','thumb','index','middle','ring','pinky'):
            continue
        col = (0 if name.endswith('_r') else 3) + {'upperarm':0,'lowerarm':1}.get(joint,2)
        for i,w in pairs:
            if i < control_count:
                arms[i,col] += w

    def unit(name):
        delta = np.zeros((control_count,3))
        for group in ('african','asian','caucasian'):
            values = np.loadtxt(folder/f'targets/expression/units/{group}/{name}.target.gz')
            values = values[values[:,0]<control_count]
            delta[values[:,0].astype(int)] += values[:,1:]/3
        return (delta[:,[0,2,1]] * [1,-1,1]) @ face_rotation.T

    # MPFB has matching topology across the hands. Pair in rest space
    # rather than relying on an index offset, which changes at the nails.
    from mathutils.kdtree import KDTree
    base = np.array([line.split()[1:4] for line in (folder/'3dobjs/base.obj').read_text().splitlines()
                     if line.startswith('v ')],float)[:control_count]
    tree = KDTree(control_count)
    for i,point in enumerate(base):
        tree.insert(point,i)
    tree.balance()
    paired = []
    for i in np.flatnonzero(arms[:,2]):
        _,j,dist = tree.find(base[i]*[-1,1,1])
        assert dist<.0001
        paired.append((i,j))
    palm = [i for i,w in weights['weights']['hand_r'] if w>.73 and i<control_count]
    np.savez_compressed(data_file, arms=arms, pairs=np.array(paired,'u2'),palm=np.array(palm,'u2'),
        smile=(unit('mouth-corner-puller')*.62 + unit('mouth-upward-retraction')*.1).astype('f'),
        blink=((unit('eye-left-closure')+unit('eye-right-closure'))*1.206).astype('f'),
        speak=(unit('mouth-part-later')*.64 + unit('mouth-open')*.21).astype('f'),
        round=(unit('mouth-pursing')*.74 + unit('mouth-protusion')*.27).astype('f'))


if os.environ.get('MPFB_DATA'):
    prepare_weights(Path(os.environ['MPFB_DATA']))
weights = np.load(data_file)
# Propagate the six arm weights through the subdivision surface. Interpolating
# these on the body keeps shoulder, wrist and elbow transitions continuous.
for i,w in enumerate(weights['arms'].T):
    attribute = body.data.attributes.new(f'arm{i}','FLOAT','POINT')
    attribute.data.foreach_set('value',np.ascontiguousarray(w))
for name in ('blink','smile','speak','round'):
    a = body.data.attributes.new(name,'FLOAT_VECTOR','POINT')
    a.data.foreach_set('vector',weights[name].ravel())

for obj in scene.objects:
    if obj.type=='CURVE':
        obj.data.bevel_resolution = min(1,obj.data.bevel_resolution)
        obj.data.resolution_u = min(3,obj.data.resolution_u)
    for mod in obj.modifiers:
        if mod.type=='SUBSURF':
            mod.levels = int(obj==body or obj.parent and obj.parent.name=='Look')
        elif mod.type=='SOLIDIFY':
            mod.show_viewport = False
scene.frame_set(111)
bpy.context.view_layer.update()
# The artist posed one hand round the basket and left the other relaxed.
# Reflect the actual fingers onto the opposite palm. Fit only the palm
# (never the fingertips) so the wrist, thumb opposition and nails survive.
def grasp():
    sub = next(m for m in body.modifiers if m.type=='SUBSURF')
    sub.levels = 0
    bpy.context.view_layer.update()
    v = read(body.evaluated_get(graph).data.vertices,'co',3)
    r,l = weights['pairs'].T
    palm = np.isin(r,weights['palm'])
    p,q = v[r[palm]].mean(0), v[l[palm]].mean(0)
    u,_,t = np.linalg.svd((v[r[palm]]-p).T@(v[l[palm]]-q))
    mirror = u@t
    assert np.linalg.det(mirror)<0
    morph = np.zeros_like(v)
    morph[r] = ((v[l]-q)@mirror.T+p-v[r])*weights['arms'][r,2:3]
    morph[l] = ((v[r]-p)@mirror+q-v[l])*weights['arms'][l,5:6]
    key = body.data.attributes.new('grasp','FLOAT_VECTOR','POINT')
    key.data.foreach_set('vector',morph.ravel())
    sub.levels = 1
    bpy.context.view_layer.update()

grasp()
payload = bytearray()


def store(data, dtype):
    offset = len(payload)
    payload.extend(np.asarray(data,dtype=dtype).tobytes())
    payload.extend(b'\0' * (-len(payload)%4))
    return offset


def convert(xyz):
    return xyz @ basis.T * scale + [0,ground,0]


def transform(xyz, matrix):
    m = np.array(matrix)
    return xyz @ m[:3,:3].T + m[:3,3]


def position(name, point):
    return convert(np.array(scene.objects[name].matrix_local @ Vector(point))).round(7).tolist()


# The model faces +Z. Right hand is on the viewer's left.
arms = []
for suffix,s,elbow,wrist,tip in [
    ('',[-1.6076,.1699,-2.1236],[-2.4176,.1347,-4.2339],[-2.874,-.52,-6.202],[-2.704,-1.263,-7.633]),
    ('.001',[1.6076,.1699,-2.2536],[2.5213,-.2322,-4.2819],[3.148,-1.21,-6.06],[2.56,-1.32,-6.97])]:
    e = position('Upper arm'+suffix, elbow)
    w = position('Bangles'+suffix, wrist)
    tip = position('Bangles'+suffix, tip)
    arms.append([convert(np.array(s)).tolist(),e,w,tip])
print('Arms',arms)
# 0 torso, 1 head, 2–7 arms, 8/9 gaze, 10/11 brows, 12/13 lashes,
# 14/15 earrings, 16 pelvis, 17 held basket.
def classify(obj):
    parent = obj.parent.name
    if obj==body:
        return 'skin',0
    if parent=='Weight transfer':
        if obj.data.shape_keys:
            return ('wrap' if obj.name.startswith('I ') else 'sari'),16
        if obj.name.startswith(('Sphere','Line.019')):
            return 'necklace',0
        return 'blouse',0
    if parent=='Look':
        if obj.name in ('Mookuthi','Facet','Sphere.004','Sphere.005','Sphere.016'):
            return 'studs',1
        if obj.name.startswith('Sphere.') and int(obj.name.split('.')[-1])>=27:
            return 'jasmine',1
        return 'head',1
    if parent.startswith('Fine motion'):
        n = int(parent[-1])-1
        return ['eyes','brows','lashes','bells'][n%4], 8+2*(n%4)+n//4
    if parent.startswith('Upper arm'):
        return 'sleeves', 5 if parent.endswith('.001') else 2
    if parent.startswith('Bangles'):
        return 'bracelets', 6 if parent.endswith('.001') else 3
    if parent=='Cane hoop':
        return 'basket',17
    raise ValueError(parent)


def pigment_id(name):
    n = name.split('  •')[0]
    if n=='Malachite': return 1
    if n in ('Brass','Zari','Glimmer','Thread'): return 2
    if n.startswith('Warm clay'): return 3
    if n=='Charcoal': return 4
    if n=='Kumkum': return 5
    if n=='Madder': return 6
    if n=='Peacock': return 7
    return 0


def sample(obj):
    return read(obj.evaluated_get(graph).data.vertices,'co',3)


# Use the original, physically simulated silk and toes. Carry the hip
# displacement in the animation, independently of the feet on the ground.
moving = [o for o in scene.objects if o.type=='MESH' and o.parent and o.data.shape_keys]
loop = {o:[] for o in moving}
lean = scene.objects['Weight transfer']
for f in range(105,151,2):
    scene.frame_set(f)
    for obj in moving:
        loop[obj].append(convert(transform(sample(obj),lean.matrix_local)))
for obj in moving:
    values = np.array(loop[obj])
    for i in range(8):
        u = (i+1)/8
        values[i] = values[i+15]*(1-u*u*(3-2*u)) + values[i]*u*u*(3-2*u)
    loop[obj] = values[:15]
scene.frame_set(111)
# Read rest portrait in the artist's frame without the walk's gaze curve.
keys = body.data.shape_keys
posed = sample(body)
keys.animation_data_clear()
keys.eval_time = 0
bpy.context.view_layer.update()
neutral = sample(body)
print('rest',neutral.min(0),neutral.max(0))
groups = {}
for obj in scene.objects:
    if obj.type not in ('MESH','CURVE') or not obj.parent or obj.hide_render: continue
    name,joint = classify(obj)
    groups.setdefault(name,[]).append((obj,joint))


def smooth(x):
    t = np.clip(x,0,1)
    return t*t*(3-2*t)


def build(name,objects):
    vertices, normals, colors, coords, skin, faces = [],[],[],[],[],[]
    count = 0
    keys, runs = {}, []
    for obj,joint in objects:
        evaluated = obj.evaluated_get(graph)
        mesh = evaluated.to_mesh()
        mesh.calc_loop_triangles()
        loops = read(mesh.loop_triangles,'loops',3,np.int32).ravel()
        indices = read(mesh.loops,'vertex_index',1,np.int32).ravel()[loops]
        uv = np.zeros((len(loops),2),np.float32)
        if 'On the loom' in mesh.uv_layers:
            uv = read(mesh.uv_layers['On the loom'].data,'uv',2)[loops]
        mat = read(mesh.loop_triangles,'material_index',1,np.int32).ravel().repeat(3)
        _,first,remap = np.unique((indices*16+mat)*2+(uv[:,0]>14.99),return_index=True,return_inverse=True)
        ids,slots = indices[first],mat[first]
        rgb = np.array([m.diffuse_color[:3] for m in mesh.materials])[slots]
        if 'Earth' in mesh.color_attributes:
            rgb = read(mesh.color_attributes['Earth'].data,'color',4)[ids,:3]
        if 'Shade' in mesh.color_attributes:
            rgb *= read(mesh.color_attributes['Shade'].data,'color',4)[ids,:3]
        kind = np.array([pigment_id(m.name) for m in mesh.materials])[slots]
        colors.append(np.c_[np.sqrt(np.clip(rgb,0,1))*255,kind].round())
        coords.append(uv[first])
        m = obj.matrix_local
        if joint in (2,3,5,6,17): m = obj.parent.matrix_local @ m
        xyz = convert(transform(read(mesh.vertices,'co',3)[ids],m))
        nrm = read(mesh.vertices,'normal',3)[ids] @ np.linalg.inv(np.array(m)[:3,:3]) @ basis.T
        nrm /= np.maximum(.00001,np.linalg.norm(nrm,axis=1,keepdims=True))
        influence = np.tile([joint,joint,0.],(len(ids),1))
        tris = remap.reshape(-1,3)
        if obj==body:
            xyz = convert(neutral[ids])
            for shape in ('blink','smile','speak','round','grasp'):
                delta = read(mesh.attributes[shape].data,'vector',3)[ids] @ basis.T * scale
                keys[shape] = store(np.clip((delta*10000).round(),-32767,32767),'i2')
                if shape=='smile': xyz -= delta*.8
            w = np.stack([read(mesh.attributes[f'arm{i}'].data,'value',1)[ids,0] for i in range(6)],axis=1)
            arm = np.minimum(1,w.sum(axis=1))
            xyz += (convert(posed[ids])-xyz)*np.minimum(1,arm[:,None]*1.8)
            head = smooth((xyz[:,1]-1.321)/.086)
            ww = np.c_[1-arm-head,head,w]
            largest = np.argsort(ww,axis=1)[:,::-1][:,:2]
            strength = np.take_along_axis(ww,largest,axis=1)
            influence = np.c_[largest, strength[:,1]/np.maximum(strength.sum(axis=1),.001)]
            # Keep the neck, hands and legs. The opaque cut of the garment
            # covers the rest, including the elbows' inside shoulder seam.
            x, y = np.abs(xyz[:,0]), xyz[:,1]
            covered = (y>.186)&(y<1.279)&(arm<.53)
            # The cap of the sleeve and the yoke overlap here. Crop the
            # hidden shoulder through a raised arm and during the oar pull.
            covered |= (x>.108)&(y>1.182)&(y<1.342)
            tris = tris[~covered[tris].all(axis=1)]
        if obj in loop:
            v = loop[obj][:,ids]
            rest = v.mean(axis=0)
            if obj==body:
                lower = (xyz[:,1]<.56)&(arm<.01)
                rest[lower,1] -= rest[lower,1].min()
                xyz[lower] = rest[lower]
                influence[lower] = [16,16,0]
                run = lower
            else:
                t = smooth((xyz[:,1]-.775)/.26)
                influence = np.c_[np.full(len(ids),16),np.zeros(len(ids)),t]
                xyz = rest*(1-t[:,None])+xyz*t[:,None]
                run = t<1
            t = smooth((1.035-xyz[run,1])/.26)
            index = np.where(run)[0]
            runs.append(dict(at=store(index+count,'u4'),count=len(index),
                values=store(((v[:,run]-xyz[run])*t[None,:,None]*10000).round(),'i2')))
        vertices.append(xyz)
        normals.append(nrm)
        faces.append(tris.ravel()+count)
        skin.append(influence)
        count += len(ids)
        evaluated.to_mesh_clear()
    pos = np.concatenate(vertices)
    joints = np.concatenate(skin)
    info = dict(count=count,elements=sum(map(len,faces)),
        xyz=store((pos*10000).round(),'i2'),normal=store((np.concatenate(normals)*127).round(),'i1'),
        index=store(np.concatenate(faces),'u4'),paint=store(np.concatenate(colors),'u1'),
        joints=store((joints*[1,1,255]).round(),'u1'))
    if any(u.any() for u in coords):
        info['uv'] = store(np.concatenate(coords),'f4')
    if keys: info['shapes'] = keys
    if runs: info['walk'] = runs
    print(name,count,info['elements']//3)
    return info


header = json.dumps(dict(version=1,arms=arms,cycle=15,
    parts={name:build(name,objects) for name,objects in groups.items()})).encode()
header += b' '*(-len(header)%4)
# A running game can request the model while an artist rebuilds the cast.
# Publish only after the compressor has written the complete trailer.
temporary = destination.with_name(f'.{destination.name}.{os.getpid()}.tmp')
try:
    with temporary.open('wb') as out, gzip.GzipFile(filename=destination.name,
            fileobj=out,mode='wb',mtime=0,compresslevel=6) as gz:
        gz.write(struct.pack('<I',len(header)))
        gz.write(header)
        gz.write(payload)
    temporary.replace(destination)
finally:
    temporary.unlink(missing_ok=True)
print('Exported',destination,destination.stat().st_size)
