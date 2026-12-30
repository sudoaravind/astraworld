"""Build the editable set first. Export only the structural meshes."""
import bpy,sys,os,struct,json,subprocess
from pathlib import Path
from math import pi
import numpy as np
import OpenImageIO as io
assert bpy.app.background and '--factory-startup' in sys.argv
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'src'))
os.chdir(root)
from joinery import Shop
from stage import studio,frame,setup
args=sys.argv[sys.argv.index('--')+1:]
name=args.pop(0)
far='far' in args
final='final' in args
slug=name+('-far' if far else '')
work=root/'.work'
dest=root if final else work
scene=bpy.context.scene
for o in list(scene.objects):bpy.data.objects.remove(o,do_unlink=True)
bpy.context.preferences.filepaths.save_version=0
scene.name='The crossings • '+name.title()
setup(scene)
model=bpy.data.collections.new(name.title()+' • Joinery')
scene.collection.children.link(model)
shop=Shop(name,far)
parts=shop.build()
# Butt joints between identical sections share a cap in opposite directions.
# Remove both interior faces before allocating their paint.
for key,qs in parts.items():
    unique={}
    for q in qs:
        fk=tuple(sorted(tuple(v) for v in q[0]))
        unique[fk]=None if fk in unique else q
    parts[key]=[q for q in unique.values() if q is not None]
palette='teak red ironwood jade gold rust gneiss granite laterite sand brass band road plank fresh peg polish coir panel flower endgrain blossom'.split()
count=sum(map(len,parts.values()))
with (work/'in').open('wb') as f:
    f.write(struct.pack('i',count))
    for qs in parts.values():
        for vs,col,k,d,u in qs:
            f.write(struct.pack('12f2i2f',*(x for p in vs for x in p),palette.index(col),k,d,u))
size=1024 if far else 4096
with (work/'out').open('wb') as f,(work/'in').open('rb') as g:
    subprocess.run(['.work/pigment',str(size),str(['west','east','south'].index(name)),'.work/'+name+'.rgba','.work/flower.rgba'],stdout=f,stdin=g,check=True)
with (work/'out').open('rb') as f:
    uv=np.fromfile(f,dtype='f',count=count*8).reshape(-1,4,2)
    rgb=np.fromfile(f,dtype='uint8').reshape(size,size,3)
texture=work/(slug+'-colour.jpg')
img=io.ImageOutput.create(str(texture))
spec=io.ImageSpec(size,size,3,io.UINT8)
spec.attribute('CompressionQuality',95)
spec.attribute('jpeg:subsampling','4:4:4')
img.open(str(texture),spec)
img.write_image(rgb)
img.close()
def ink():
    mat=bpy.data.materials.new('Resin, oxide and river light')
    mat.use_nodes=True
    mat.cycles.emission_sampling='NONE'
    t=mat.node_tree
    t.nodes.clear()
    def node(kind,x,y):
        o=t.nodes.new('ShaderNode'+kind)
        o.location=x,y
        return o
    image=node('TexImage',-670,290)
    image.image=bpy.data.images.load(str(texture))
    image.image.pack()
    attr=node('VertexColor',-660,-90)
    attr.layer_name='Wash'
    mul=node('MixRGB',-273,163)
    mul.blend_type='MULTIPLY'
    mul.inputs[0].default_value=1
    t.links.new(image.outputs[0],mul.inputs[1])
    t.links.new(attr.outputs[0],mul.inputs[2])
    em=node('Emission',-45,150)
    t.links.new(mul.outputs[0],em.inputs[0])
    t.links.new(em.outputs[0],node('OutputMaterial',188,150).inputs[0])
    return mat
mat=ink()
i=0
if far:parts={'Crossing • skyline':sum(list(parts.values()),[])}
for group,qs in parts.items():
    vertices={}
    faces=[]
    uv_data=[]
    rgba=[]
    for vs,col,k,d,u in qs:
        idx=[]
        for j,v in enumerate(vs):
            key=tuple(v)
            vi=vertices.setdefault(key,len(vertices))
            if vi in idx:continue
            idx.append(vi)
            uv_data.append(uv[i,j])
            # A separate linear layer keeps the final glaze editable in vertex paint.
            wash=max(0,1-abs(v.x)/(shop.L/2))
            rgba.append((.921+.076*wash,.952+.046*wash,1-.057*wash,1))
        if len(idx)<3:raise ValueError((group,i,col))
        faces.append(idx)
        i+=1
    m=bpy.data.meshes.new(group)
    m.from_pydata(list(vertices.keys()),[],faces)
    m.update()
    assert not m.validate()
    m.uv_layers.new(name='Cut').data.foreach_set('uv',np.asarray(uv_data,dtype='f').ravel())
    c=m.color_attributes.new(name='Wash',type='FLOAT_COLOR',domain='CORNER')
    c.data.foreach_set('color',np.asarray(rgba,dtype='f').ravel())
    obj=bpy.data.objects.new(group,m)
    m.materials.append(mat)
    model.objects.link(obj)
    obj.select_set(True)
print('Parts',len(model.objects),'triangles',sum(len(o.data.loop_triangles) for o in model.objects))
bpy.context.view_layer.update()
if 'save' in args:
    bpy.context.view_layer.objects.active=model.objects[0]
    path=dest/(slug+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(path),use_selection=True,export_yup=True,export_animations=False,
                              export_vertex_color='ACTIVE',export_normals=False,export_materials='EXPORT')
    # The emission preview is exported as unlit base paint, with exactly the same vertex layer.
    blob=path.read_bytes()
    n=struct.unpack_from('<I',blob,12)[0]
    data=json.loads(blob[20:20+n])
    assert len(data['materials'])==len(data['textures'])==1
    assert all('COLOR_0' in p['attributes'] for m in data['meshes'] for p in m['primitives'])
    data['materials']=[dict(name='River light',doubleSided=True,extensions={'KHR_materials_unlit':{}},
                 pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=1))]
    data['extensionsUsed']=['KHR_materials_unlit']
    data.pop('extensionsRequired',None)
    binary=blob[28+n:]
    if not far:
        from grain import attach
        binary=attach(data,binary,parts,uv,size)
    raw=json.dumps(data,separators=(',',':')).encode()
    raw+=b' '*(-len(raw)%4)
    path.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(raw)+len(binary),len(raw),b'JSON')
                    +raw+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
for o in model.objects:o.select_set(False)
study=studio(scene,shop,work)
frame(scene,'reach',final or 'save' in args)
if 'save' in args and not far:
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                sp=area.spaces.active
                sp.region_3d.view_perspective='CAMERA'
                sp.region_3d.view_camera_zoom=-4
                sp.shading.type='MATERIAL'
                sp.shading.use_scene_world=True
    scene.render.filepath='//views/'+slug+'-reach.png'
    bpy.ops.wm.save_as_mainfile(filepath=str(dest/(slug+'.blend')),compress=True)
backdrop=scene.world
neutral=bpy.data.worlds.new('Proof')
neutral.use_nodes=True
next(n for n in neutral.node_tree.nodes if n.type=='BACKGROUND').inputs[0].default_value=(.392,.567,.62,1)
for key in args:
    if key in ['save','far','final']:continue
    frame(scene,key,final)
    study.hide_render=key in ('proof','detail')
    scene.world=neutral if study.hide_render else backdrop
    scene.render.filepath=str((root/'views' if final else work)/(slug+'-'+key+'.png'))
    bpy.ops.render.render(write_still=True)
