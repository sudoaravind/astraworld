import bpy, numpy as np, architecture as arch, studio, subprocess, json, struct, sys
import OpenImageIO as oiio
from pathlib import Path
s=studio.reset()
far='far' in args
dry='draft' in args
name='Palace'+('-skyline' if far else '')
folder='cache' if dry else 'export'
parts=arch.design(far)
cache=root/'cache'
total=0; P=[]; F=[]
for key,verts,faces,uv in parts:
    field=np.asarray(faces,'f')
    field[:,0]+=total;total+=len(verts)
    P.append(np.column_stack((verts,uv)).astype('f')); F.append(field)
with (cache/'form.bin').open('wb') as f:
    f.write(struct.pack('ii',total,sum(map(len,F))))
    for a in P:a.tofile(f)
    for a in F:a.tofile(f)
print('Faces:',sum(map(len,F)),'Corners:',total,flush=True)
del P,F
size=(1536 if dry else 2048) if far else (4096 if dry and "fine" not in args else 8192)
subprocess.run([str(cache/'bake'),str(size),str(int(far))],check=True,cwd=cache)
if not far:
    grain=np.fromfile(cache/'grain.bin','f').reshape((total,2))/65536
with (cache/'light.bin').open('rb') as f:
    colors=np.fromfile(f,'f',count=total*5).reshape((-1,5))
    pix=np.fromfile(f,'uint8').reshape((size,size,3))
img=root/folder/(name+'.jpg')
oi=oiio.ImageOutput.create(str(img));spec=oiio.ImageSpec(size,size,3,oiio.UINT8);spec.attribute('CompressionQuality',94)
oi.open(str(img),spec);oi.write_image(pix);oi.close();del pix
mat=studio.material(img)
meshes=[];collections={}
for (key,verts,faces,uv) in parts:
    start=faces[0][0]
    colname=key.split(' / ')[0]
    if colname not in collections:
        collections[colname]=bpy.data.collections.new(colname);s.collection.children.link(collections[colname])
    mesh=bpy.data.meshes.new(key)
    # Keep connected pieces editable within each mesh, including individually UV'd faces.
    points={}; rings=[]
    for i,n,_,_ in faces:
        rings.append([points.setdefault(p,len(points)) for p in verts[i:i+n]])
    # Neighbouring lengths of screen or beam share a concealed end cap.
    # Keep one polygon per such junction, with its original corner paint.
    seen=set();keep=[];unique=[]
    for ring,(i,n,_,_) in zip(rings,faces):
        token=tuple(sorted(ring))
        if token in seen:continue
        seen.add(token);unique.append(ring);keep.extend(range(i,i+n))
    mesh.from_pydata(list(points),[],unique);mesh.update()
    assert not mesh.validate(verbose=True),key
    data=colors[keep];colors=colors[len(verts):]
    assert len(mesh.loops)==len(data)
    uv=mesh.uv_layers.new(name='Paint');uv.data.foreach_set('uv',data[:,:2].ravel())
    if not far:
        layer=mesh.uv_layers.new(name='Grain')
        layer.data.foreach_set('uv',grain[keep].ravel())
        grain=grain[len(verts):]
        mesh.uv_layers.active_index=0
        mesh.uv_layers[0].active_render=True
    ca=mesh.color_attributes.new(name='Wash',type='BYTE_COLOR',domain='CORNER')
    rgba=np.ones((len(data),4),'f');rgba[:,:3]=data[:,2:]
    ca.data.foreach_set('color_srgb',rgba.ravel());mesh.color_attributes.active_color=ca
    mesh.materials.append(mat)
    obj=bpy.data.objects.new(key,mesh);collections[colname].objects.link(obj);meshes.append(obj)
    obj.select_set(True)
    verts.clear();faces.clear()
print('Mesh assembled',flush=True)
if far:
    bpy.context.view_layer.objects.active=meshes[0]
    bpy.ops.object.join()
    meshes=[bpy.context.object]
    meshes[0].name='Three courts · skyline';meshes[0].data.name=meshes[0].name
if not dry:
    path=root/folder/(name+'.glb')
    bpy.context.view_layer.objects.active=meshes[0]
    bpy.ops.export_scene.gltf(filepath=str(path),use_selection=True,export_yup=True,export_animations=False,export_vertex_color='ACTIVE',export_normals=False,export_materials='EXPORT')
    b=path.read_bytes();n=struct.unpack_from('<I',b,12)[0];doc=json.loads(b[20:20+n]);rest=b[20+n:]
    assert len(doc['materials'])==len(doc['textures'])==1
    assert all('COLOR_0' in p['attributes'] and 'TEXCOORD_0' in p['attributes'] for m in doc['meshes'] for p in m['primitives'])
    if not far:
        # The extra frame is used only for brushwork in the flight shader.
        # Pack it into four bytes per corner. Undo glTF's texture V flip.
        packed={}
        for m in doc['meshes']:
            for primitive in m['primitives']:
                attr=primitive['attributes']
                attr['_CRAFT']=attr.pop('TEXCOORD_1')
                acc=doc['accessors'][attr['_CRAFT']]
                i=acc['bufferView']
                if i in packed:continue
                view=doc['bufferViews'][i]
                assert not acc.get('byteOffset') and view['byteLength']==8*acc['count']
                a=np.frombuffer(rest,'<f4',count=2*acc['count'],offset=8+view.get('byteOffset',0)).reshape((-1,2)).copy()
                a[:,1]=1-a[:,1]
                packed[i]=np.rint(a*65536).astype('<u2').tobytes()
                acc['componentType']=5123
                acc.pop('min',None);acc.pop('max',None)
        data=bytearray()
        for i,view in enumerate(doc['bufferViews']):
            offset=view.get('byteOffset',0)+8
            chunk=packed[i] if i in packed else rest[offset:offset+view['byteLength']]
            view.update(byteOffset=len(data),byteLength=len(chunk))
            data.extend(chunk);data.extend(b'\0'*(-len(data)%4))
        doc['buffers'][0]['byteLength']=len(data)
        rest=struct.pack('<I4s',len(data),b'BIN\0')+data
    doc['materials']=[dict(name='Silk, teak and fired clay',doubleSided=True,extensions={'KHR_materials_unlit':{}},pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=1))]
    doc['extensionsUsed']=['KHR_materials_unlit']
    for sam in doc.get('samplers',[]):sam.update(magFilter=9729,minFilter=9987)
    txt=json.dumps(doc,separators=(',',':')).encode();txt+=b' '*(-len(txt)%4)
    path.write_bytes(struct.pack('<4sIIII',b'glTF',2,20+len(txt)+len(rest),len(txt),0x4e4f534a)+txt+rest)
bpy.ops.object.select_all(action='DESELECT');studio.cameras(s);studio.view(s,'Hall',0,16)
for screen in bpy.data.screens:
    for a in screen.areas:
        if a.type=='VIEW_3D':
            v=a.spaces.active;v.region_3d.view_perspective='CAMERA';v.shading.type='MATERIAL';v.shading.use_scene_world=True;v.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(root/('cache' if dry or far else '.')/(name+'.blend')),compress=True)
studio.shots(s,[a.replace('_',' ') for a in args if a not in ('draft','far','fine')],folder if dry else 'render','sky-' if far else '',(1152 if 'fine' in args else 800) if dry else 0,(9 if 'fine' in args else 3) if dry else 12)
