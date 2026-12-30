"""Run only in a disposable background process."""
import sys,os,subprocess,struct,json
from pathlib import Path
import bpy,numpy as np,OpenImageIO as oi
assert bpy.app.background
here=Path(__file__).resolve().parent;os.chdir(here.parent);sys.path.insert(0,str(here))
from loom import assemble
from studio import studio,render,shots,create_set
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
far='far' in args
for ob in list(bpy.context.scene.objects):bpy.data.objects.remove(ob,do_unlink=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
labels=['Stone and lime','Polished timber','Carved capitals','Ties and lintels','Soffits','Earthenware and copper','Garden service']
groups={}
objects=[]
def array(pool,field,dim,dtype='f'):
    v=np.empty(len(pool)*dim,dtype=dtype);pool.foreach_get(field,v);return v.reshape(-1,dim)
def make():
    samples=[];tris=[];off=0
    for tag,name,org,vertices,faces,tints,uvs in assemble(far):
        if tag not in groups:
            coll=bpy.data.collections.new(f'{tag:02d}  |  {labels[tag-1]}');scene.collection.children.link(coll);groups[tag]=coll
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(vertices,[],faces);mesh.update()
        assert not mesh.validate(verbose=True), name
        obj=bpy.data.objects.new(name,mesh);groups[tag].objects.link(obj)
        objects.append(obj)
        loop=array(mesh.loops,'vertex_index',1,'i').ravel()
        co=array(mesh.vertices,'co',3);pos=co[loop];norm=array(mesh.corner_normals,'vector',3)
        tris.append(array(mesh.loop_triangles,'loops',3,'i')+off)
        samples.append(np.column_stack([pos,norm,np.array(tints,dtype='f')]))
        off+=len(loop)
        tex=mesh.uv_layers.new(name='Design');tex.data.foreach_set('uv',np.array(uvs,dtype='f').ravel())
        obj.location=org;mesh.vertices.foreach_set('co',(co-np.array(org,dtype='f')).ravel());mesh.update()
    t=np.concatenate(tris)
    print('Surface samples',off,'triangles',len(t),flush=True)
    with open('work/surfaces.bin','wb') as file:
        file.write(struct.pack('<ii',off,len(t)));np.concatenate(samples).astype('f').tofile(file);t.tofile(file)
    subprocess.run(['work/day']+(['skyline'] if far else []),check=True)
    with open('work/light.bin','rb') as file:
        coeff=np.fromfile(file,'f',off*3).reshape(-1,3)
        stage=None
        if not far:
            paving=np.fromfile(file,'f',2032*2032*3).reshape(2032,2032,3)
            stage=np.fromfile(file,'f',1024*1024).reshape(1024,1024)
    if far:
        # Reuse the exact floor shadows of the detailed model, even where
        # the silhouette omits tiny woodwork. Reduce in linear light.
        handle=oi.ImageInput.open('textures/Lily.jpg')
        img=handle.read_image(format=oi.UINT8)[:,:,:3];handle.close()
        lut=np.linspace(0,1,256,dtype='f')**2.2
        reduced=np.empty((1024,1024,3),'uint8')
        for row in range(0,1024,64):
            block=lut[img[4*row:4*(row+64)]].reshape(64,4,1024,4,3)
            reduced[row:row+64]=255*block.mean(axis=(1,3))**(1/2.2)+.5
        img=reduced
    else:
        handle=oi.ImageInput.open('work/pigment.png');img=handle.read_image(format=oi.UINT8)[:,:,:3].copy();handle.close()
        current=img[2056:4088,8:2040]
        current[:]=np.minimum(255,(current*.61+np.float32([89,90,91]))*paving/255)
        img[720:1323,8:3052]=img[720:1323,8:3052]*.89+24
        img[2056:3030,2058:4086]=img[2056:3030,2058:4086]*.93+15
        img[1552:2030,2062:4088]=img[1552:2030,2062:4088]*.78+46
        # Refresh the seven-pixel gutters after lighting and colour correction.
        from atlas import sheets
        for x,y,w,h in sheets.values():
            img[y-7:y+h+7,x-7:x+w+7]=np.pad(img[y:y+h,x:x+w],((7,7),(7,7),(0,0)),mode='edge')
    filename='textures/'+('Skyline' if far else 'Lily')+'.jpg'
    write(filename,img)
    material=shader('Copper and lake • colour in sunlight',filename,True)
    offset=0
    for obj in objects:
        m=obj.data;count=len(m.loops)
        paint=m.color_attributes.new(name='Daylight',type='BYTE_COLOR',domain='CORNER')
        rgba=np.ones((count,4),'f');rgba[:,:3]=np.clip(coeff[offset:offset+count]/255,0,1)
        paint.data.foreach_set('color_srgb',rgba.ravel());m.color_attributes.active_color=paint
        m.materials.append(material);offset+=count
    bpy.context.view_layer.update()
    return stage
def write(path,im):
    spec=oi.ImageSpec(im.shape[1],im.shape[0],3,oi.UINT8)
    spec.attribute('CompressionQuality',91);spec.attribute('jpeg:subsampling','4:4:4')
    out=oi.ImageOutput.create(path);out.open(path,spec);out.write_image(im);out.close()
def shader(name,fn,col=False):
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    t=mat.node_tree;t.nodes.clear()
    def node(type,x,y):
        obj=t.nodes.new('ShaderNode'+type);obj.location=(x,y);return obj
    tex=node('TexImage',-630,260);tex.image=bpy.data.images.load(str(Path(fn).resolve()));tex.image.pack()
    last=tex
    if col:
        light=node('VertexColor',-630,-130);light.layer_name='Daylight'
        mix=node('MixRGB',-265,160);mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
        t.links.new(tex.outputs[0],mix.inputs[1]);t.links.new(light.outputs[0],mix.inputs[2]);last=mix
    emit=node('Emission',0,100);out=node('OutputMaterial',210,100)
    t.links.new(last.outputs[0],emit.inputs[0]);t.links.new(emit.outputs[0],out.inputs[0])
    return mat
stage=make()
studio(scene)
if not far:create_set(scene,stage,shader,write)
if 'export' in args:
    from exporter import deliver
    deliver(groups,far)
if 'save' in args and not far:
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    scene.render.resolution_x=1800;scene.render.resolution_y=1080;scene.cycles.samples=12
    scene['Study']='Reedwater • Queen’s Garden. 1 m units. Z up, -Y south. Hide 08 for architecture alone.'
    scene['Pivot']='Soil plane at 0. Lower skirt to -0.57 m for embedding. Paving +0.2725 m.'

    for screen in bpy.data.screens:
        for ar in screen.areas:
            if ar.type=='VIEW_3D':
                s=ar.spaces.active;s.region_3d.view_perspective='CAMERA';s.shading.type='MATERIAL';s.shading.use_scene_world=True;s.overlay.show_overlays=False
    scene.render.filepath='//views/refuge.png'
    bpy.ops.wm.save_as_mainfile(filepath=str(Path('Reedwater.blend').resolve()),compress=True)
render(scene,[k for k in args if k in shots],'final' in args,'-far' if far else '')
