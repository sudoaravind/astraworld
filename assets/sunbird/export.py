import bpy, json, struct
from pathlib import Path
D=Path(__file__).resolve().parent
sc=bpy.context.scene
op=bpy.ops.export_scene.gltf
def option(k,v):
    return next(i.identifier for i in op.get_rna_type().properties[k].enum_items if i.identifier==v)
for ob in sc.objects:
    ob.select_set(ob.users_collection[0].name.startswith('01 '))
# glTF multiplies COLOR_0 by baseColorFactor directly. Remove only the preview
# link in this temporary export process so the two factors travel separately.
# Reproduce the painted vertex colors exactly, independent of the host
# engine's lights. Store the character's five palette keys for tinting.
pigments={}
for m in bpy.data.materials:
    if 'native' in m:
        tint=list(m.diffuse_color[:3])
        base=m["native"]
        pigments[m.name]=(tint,[a/b for a,b in zip(tint,base)])
        nodes=m.node_tree.nodes
        paper=next(n for n in nodes if n.type=='TEX_IMAGE').image
        nodes.clear()
        output=nodes.new("ShaderNodeOutputMaterial")
        flat=nodes.new("ShaderNodeBsdfPrincipled")
        m.node_tree.links.new(flat.outputs[0],output.inputs[0])
        texture=nodes.new("ShaderNodeTexImage")
        texture.image=paper
        m.node_tree.links.new(texture.outputs[0],flat.inputs['Base Color'])
    if not m.node_tree:continue
    shader=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if not shader:continue
    shader.inputs['Sheen Weight'].default_value=0
    entry=shader.inputs['Base Color']
    if entry.links and entry.links[0].from_node.type=='MIX_RGB':
        entry.default_value=entry.links[0].from_node.inputs[1].default_value
        m.node_tree.links.remove(entry.links[0])
op(filepath=str(D/'Sunbird.glb'),use_selection=True,export_animations=True,
   export_frame_range=True,export_anim_scene_split_object=False,
   export_animation_mode=option('export_animation_mode','SCENE'),
   export_vertex_color=option('export_vertex_color','ACTIVE'),
   export_optimize_animation_size=True, export_yup=True,export_extras=False)

# Bake saved Blender custom colors into COLOR_0 in the export copy, without
# changing shape keys, weights or normals. glTF normalized colors are unsigned.
path=D/'Sunbird.glb'
data=path.read_bytes()
length=struct.unpack_from('<I',data,12)[0]
doc=json.loads(data[20:20+length])
body=bytearray(data[28+length:])
unlit='KHR_materials_unlit'
doc.setdefault('extensionsUsed',[]).append(unlit)
for mat in doc['materials']:
    if mat['name'] in pigments:
        mat['extensions']={unlit:{}}
        mat['extras']={'pigment':pigments[mat['name']][0]}
        texture=mat['pbrMetallicRoughness']['baseColorTexture']
        mat['pbrMetallicRoughness']={'metallicFactor':0,'roughnessFactor':1,'baseColorTexture':texture}
seen=set()
for mesh in doc['meshes']:
    for prim in mesh['primitives']:
        material=doc['materials'][prim['material']]['name']
        if material not in pigments:continue
        amount=pigments[material][1]
        if all(abs(x-1)<.0001 for x in amount):continue
        ref=prim['attributes']['COLOR_0']
        if ref in seen:continue
        seen.add(ref)
        a=doc['accessors'][ref]
        assert a['componentType']==5123 and a['type']=='VEC4' and a['normalized']
        view=doc['bufferViews'][a['bufferView']]
        pos=view.get('byteOffset',0)+a.get('byteOffset',0)
        for i in range(a['count']):
            rgb=struct.unpack_from('<HHH',body,pos)
            struct.pack_into('<HHH',body,pos,*(min(65535,round(v*f)) for v,f in zip(rgb,amount)))
            pos+=view.get('byteStride',8)
payload=json.dumps(doc,separators=(',',':')).encode()
payload+=b' '*(-len(payload)%4)
path.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(payload)+len(body),len(payload),b'JSON')+payload+struct.pack('<I4s',len(body),b'BIN\0')+body)

# Keep the animated twig in the viewer only. The game model stays independent.
for ob in sc.objects:
    ob.select_set(ob.name.startswith("Tamarind"))
op(filepath=str(D/'.work'/'Twig.glb'),use_selection=True,export_animations=True,
   export_frame_range=True,export_anim_scene_split_object=False,
   export_animation_mode=option('export_animation_mode','SCENE'),
   export_vertex_color=option('export_vertex_color','ACTIVE'),
   export_optimize_animation_size=True,export_yup=True)
for o in sc.objects:
    if o.name.startswith('Tamarind') or o.users_collection[0].name.startswith('01 '):
        o.hide_render=True
sc.cycles.samples=8
sc.render.resolution_percentage=78
sc.render.filepath=str(D/'.work'/'Canopy.png')
bpy.ops.render.render(write_still=True)
