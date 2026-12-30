"""Blender -b Mullai-B-greeting.blend -P export_walk.py

Pack the artist's three moving silk panels, figure and rigid accessories.
The clip uses decimetres. Keep the baked pose, but separate the forward
motion so the game can follow the ground and steer through the garden.
"""
import collections
import gzip
import json
from pathlib import Path
import struct

import bpy
import numpy as np
from mathutils import Matrix

scene = bpy.context.scene
destination = Path(__file__).resolve().parents[3] / 'web/models/mullai-walk.bin.gz'
payload = bytearray()
frames = range(scene.frame_start, scene.frame_end + 1)
scene.frame_set(frames[0])
batches = collections.defaultdict(list)
graph = bpy.context.evaluated_depsgraph_get()


def store(data, dtype):
    offset = len(payload)
    payload.extend(np.asarray(data, dtype=dtype).tobytes())
    payload.extend(b'\0' * (-len(payload) % 4))
    return offset


def read(values, prop, width, dtype=np.float32):
    data = np.empty(len(values)*width, dtype=dtype)
    values.foreach_get(prop, data)
    return data.reshape(-1, width)


def surface(material):
    name = material.name.split('  •')[0]
    if name == 'Malachite':
        return 1
    if name in ('Brass', 'Zari', 'Glimmer', 'Thread'):
        return 2
    if name.startswith('Warm clay'):
        return 3
    if name == 'Charcoal':
        return 4
    if name in ('Kumkum', 'Madder', 'Peacock'):
        return 5
    return 0


for obj in scene.objects:
    if obj.type not in ('MESH','CURVE') or not obj.parent or obj.hide_render:
        continue
    moving = bool(obj.data.shape_keys)
    group = obj.name if moving else obj.parent.name
    batches[group].append(obj)
    if obj.type == 'CURVE':
        obj.data.bevel_resolution = min(1, obj.data.bevel_resolution)
        obj.data.resolution_u = min(3, obj.data.resolution_u)
    for modifier in obj.modifiers:
        if modifier.type == 'SUBSURF':
            modifier.levels = int(group.startswith(('Mullai','Look')))
        elif modifier.type == 'SOLIDIFY':
            # The game shades both sides of the same silk surface.
            modifier.show_viewport = False


def build(objects):
    positions, normals, colors, coords, faces = [], [], [], [], []
    count = 0
    dynamic = bool(objects[0].data.shape_keys)
    for obj in objects:
        evaluated = obj.evaluated_get(graph)
        mesh = evaluated.to_mesh()
        mesh.calc_loop_triangles()
        loc = np.array(obj.matrix_local)
        xyz = read(mesh.vertices, 'co', 3)
        nrm = read(mesh.vertices, 'normal', 3)
        if not dynamic:
            xyz = xyz @ loc[:3,:3].T + loc[:3,3]
            nrm = nrm @ np.linalg.inv(loc[:3,:3])
            nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), .00001)
        # Preserve material borders and the single seam of the skirt.
        loops = read(mesh.loop_triangles, 'loops', 3, np.int32).ravel()
        indices = read(mesh.loops, 'vertex_index', 1, np.int32).ravel()[loops]
        uv = np.zeros((len(loops),2),np.float32)
        if 'On the loom' in mesh.uv_layers:
            uv = read(mesh.uv_layers['On the loom'].data, 'uv', 2)[loops]
        mat = read(mesh.loop_triangles,'material_index',1,np.int32).ravel().repeat(3)
        key = (indices*8 + mat)*2 + (uv[:,0] > 14.99)
        _, first, remap = np.unique(key,return_index=True,return_inverse=True)
        ids, slots = indices[first], mat[first]
        rgb = np.array([m.diffuse_color[:3] for m in mesh.materials])[slots]
        if 'Earth' in mesh.color_attributes:
            rgb = read(mesh.color_attributes['Earth'].data,'color',4)[ids,:3]
        if 'Shade' in mesh.color_attributes:
            rgb *= read(mesh.color_attributes['Shade'].data,'color',4)[ids,:3]
        kind = np.array([surface(m) for m in mesh.materials])[slots]
        colors.append(np.c_[np.sqrt(np.clip(rgb,0,1))*255,kind].round())
        positions.append(xyz[ids])
        normals.append(nrm[ids])
        faces.append(remap + count)
        coords.append(uv[first])
        count += len(first)
        evaluated.to_mesh_clear()
    xyz = np.concatenate(positions)
    info = dict(count=count, elements=sum(map(len, faces)),
                index=store(np.concatenate(faces),'u4'),
                paint=store(np.concatenate(colors),'u1'))
    if any(uv.any() for uv in coords):
        info['uv'] = store(np.concatenate(coords),'f4')
    if dynamic:
        info['base'] = store(ids,'u4')
        info['controls'] = len(nrm)
    else:
        info['xyz'] = store(xyz,'f4')
        info['normal'] = store((np.concatenate(normals)*127).round(),'i1')
    return info


bpy.context.view_layer.update()
parts = {name: build(objects) for name,objects in batches.items()}
scale = 2000
cache = {k:np.empty((len(frames),v['controls'],3),np.int16)
         for k,v in parts.items() if 'controls' in v}
transforms = collections.defaultdict(list)
axis = Matrix(((.1,0,0,0),(0,0,.1,1.48021),(0,-.1,0,0),(0,0,0,1)))
track = scene.objects['Track']
for i,f in enumerate(frames):
    scene.frame_set(f)
    m = axis @ track.matrix_world.inverted()
    for name, objects in batches.items():
        obj = objects[0]
        joint = obj if name in cache else obj.parent
        pos, quat, _ = (m @ joint.matrix_world).decompose()
        transforms[name].append([*pos,quat.x,quat.y,quat.z,quat.w])
        if name in cache:
            mesh = obj.evaluated_get(graph).data
            xyz = np.rint(read(mesh.vertices, 'co', 3)*scale)
            assert abs(xyz).max() < 32767
            cache[name][i] = xyz
    if i%30 == 0:
        print('Sampling frame',f,flush=True)
for name,info in parts.items():
    # Finish the greeting once, then cycle the final two steps. Ease the
    # last half-stride into points one cycle earlier, including the fabric.
    joint = np.array(transforms[name])
    cycle = 30
    for i in range(len(frames)-16,len(frames)):
        u = (i+17-len(frames))/16
        w = u*u*(3-2*u)
        prev = joint[i-cycle].copy()
        if np.dot(prev[3:],joint[i,3:])<0:
            prev[3:] *= -1
        joint[i] += (prev-joint[i])*w
        joint[i,3:] /= np.linalg.norm(joint[i,3:])
        if name in cache:
            values = cache[name]
            values[i] = np.rint(values[i]*(1-w)+values[i-cycle]*w)
    info['joint'] = store(joint,'f4')
    if name in cache:
        # Temporal deltas wrap as signed 16-bit values on both ends.
        xyz = cache[name]
        xyz[1:] -= xyz[:-1]
        info['frames'] = store(xyz,'i2')
    print(name,info['count'],info['elements']//3)
header = json.dumps(dict(version=1,frames=len(frames),fps=scene.render.fps,
                         stride=.858,cycle=30,scale=scale,parts=parts)).encode()
header += b' ' * (-len(header) % 4)
with destination.open('wb') as out, gzip.GzipFile(fileobj=out,mode='wb',mtime=0,compresslevel=5) as gz:
    gz.write(struct.pack('<I',len(header)))
    gz.write(header)
    gz.write(payload)
print('Exported',destination,destination.stat().st_size)
