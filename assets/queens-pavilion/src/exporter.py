"""Export static batches. Convert the Blender emission preview to plain unlit base colour."""
import bpy,json,struct
from pathlib import Path
from mathutils import Matrix

def deliver(groups,far):
    scene=bpy.context.scene
    selection=[]
    batches=[('Queen’s pavilion',sum([list(c.objects) for c in groups.values()],[]))] if far else [(c.name,list(c.objects)) for c in groups.values()]
    bpy.ops.object.select_all(action='DESELECT')
    for title,items in batches:
        for master in items:
            temp=master.copy();temp.data=master.data.copy()
            scene.collection.objects.link(temp)
            temp.data.transform(master.matrix_world);temp.matrix_world=Matrix.Identity(4)
            temp.select_set(True)
        bpy.context.view_layer.objects.active=temp
        if len(items)>1:bpy.ops.object.join()
        temp.name=title;temp.data.name=title
        selection.append(temp);temp.select_set(False)
    file=Path('Reedwater-skyline.glb' if far else 'Reedwater.glb').resolve()
    for obj in selection:obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(file),use_selection=True,export_yup=True,export_animations=False,export_vertex_color='ACTIVE',export_normals=False,export_materials='EXPORT')
    for obj in selection:bpy.data.objects.remove(obj,do_unlink=True)
    raw=file.read_bytes()
    n=struct.unpack_from('<I',raw,12)[0]
    data=json.loads(raw[20:20+n])
    assert len(data['textures'])==len(data['materials'])==1
    assert all('COLOR_0' in p['attributes'] and 'TEXCOORD_0' in p['attributes'] for m in data['meshes'] for p in m['primitives'])
    data['extensionsUsed']=['KHR_materials_unlit']
    data['materials']=[dict(doubleSided=True,name='Teak and mineral colour',extensions={'KHR_materials_unlit':{}},pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=1))]
    encoded=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
    encoded+=b' '*(-len(encoded)%4)
    file.write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(raw)-n+len(encoded),len(encoded),b'JSON')+encoded+raw[20+n:])
