"""Open a packed master, then inspect and render the two GLBs in empty background scenes."""
import os,sys,math,json,struct,subprocess
from pathlib import Path
import bpy,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import OpenImageIO as io
assert bpy.app.background and '--factory-startup' in sys.argv
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'src'))
os.chdir(root)
from joinery import Shop
from stage import setup,studio,frame
args=sys.argv[sys.argv.index('--')+1:]
name=args.pop(0)
shop=Shop(name,False)
L=shop.L
report={}
def check_master():
    bpy.ops.wm.open_mainfile(filepath=str(root/(name+'.blend')))
    scene=bpy.context.scene
    assert scene.camera.name=='reach'
    pics=[i for i in bpy.data.images if i.source=='FILE' and i.name!='Render Result']
    assert len(pics)==2 and all(i.packed_file for i in pics)
    assets=[o for o in scene.objects if o.type=='MESH' and not o.users_collection[0].name.startswith('STUDY')]
    assert len(assets)==14
    print(name,'packed images',[(p.name,p.packed_file.size) for p in pics])
    report['master']={'packed':[i.name for i in pics],'meshes':len(assets),'triangles':sum(len(o.data.loop_triangles) for o in assets)}
    if 'refresh' in args:
        # Recheck a paint revision without rendering another flight reel.
        bpy.data.collections['STUDY • Water and backdrop'].hide_render=True
        scene.world=bpy.data.worlds.new('Proof')
        scene.world.use_nodes=True
        next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND').inputs[0].default_value=(.392,.567,.62,1)
        for key in ('proof','detail'):
            frame(scene,key,True)
            scene.render.filepath=str(root/'views'/(name+'-'+key+'.png'))
            bpy.ops.render.render(write_still=True)
    return {o.name:(o.matrix_world.copy(),o.data.lens) for o in scene.objects if o.type=='CAMERA'}
def read_image(path):
    f=io.ImageInput.open(str(path))
    img=f.read_image(format=io.UINT8)
    f.close()
    return img[:,:,:3].astype('f')
def compare(a,b):
    x=read_image(a)
    y=read_image(b)
    assert x.shape==y.shape
    error=abs(x-y)
    result={'meanAbsolute8bit':round(float(np.mean(error)),4),'p99':round(float(np.percentile(error,99)),2),'over5':round(float(np.mean(error>5)),6)}
    print(a.name,b.name,result)
    assert result['meanAbsolute8bit']<1.0,result
    return result
def path(t):
    # Cross the channel low and turn to follow the second row of piers.
    turn=max(0,min(1,(t-.38)/.62))
    angle=.14+2.13*turn*turn*(3-2*turn)
    pos=Vector((L*(.032-.087*t),-13.1+17.3*t,.42+.105*math.cos(2*math.pi*t)))
    direction=Vector((-math.sin(angle),math.cos(angle),.204+.22*turn))
    return pos,direction
def measure(assets):
    deps=bpy.context.evaluated_depsgraph_get()
    maps=[BVHTree.FromObject(o,deps) for o in assets]
    def nearest(p):
        return min(m.find_nearest(p)[3] for m in maps)
    def sweep(positions):
        # Distance to the mesh is 1-Lipschitz along each segment.
        step=max((a-b).length for a,b in zip(positions,positions[1:]))
        ds=[nearest(p) for p in positions]
        return math.floor(1000*(min(ds)-step*.5))/1000
    def ray(o,d):
        return min((m.ray_cast(o,d)[-1] or 100) for m in maps)
    scores={}
    for tag,offset,h in [('centre',0,1),('lowCentre',0,.34),('westOfCrown',-.20*L,1),('eastOfCrown',.20*L,1)]:
        value=sweep([Vector((offset,j/40,h)) for j in range(-320,321)])
        assert value>.105,(tag,value)
        scores[tag]=value
    above=sweep([Vector((x,0,shop.level(x)+.525)) for x in np.linspace(-L*.5,L*.5,1301)])
    assert above>.105
    scores['aboveDeck']=above
    scores['film']=sweep([path(i/900)[0] for i in range(901)])
    assert scores['film']>.105
    scores['centreSoffit']=round(min(ray((0,y,0),(0,0,1)) for y in np.arange(-2.51,2.52,.01)),4)
    for k,x in enumerate([-L*.5,0,L*.5]):
        assert nearest(Vector((x,0,shop.level(x))))<.022
    print('Clear radii excluding water, centre soffit height',scores)
    return scores
def flight(scene):
    directory=root/'.work'/('film-'+name)
    directory.mkdir(exist_ok=True)
    scene.render.threads=2
    scene.render.use_persistent_data=True
    scene.camera=ob=bpy.data.objects['under']
    ob.data.lens=19.5
    scene.render.resolution_x=960
    scene.render.resolution_y=504
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.cycles.samples=4
    scene.cycles.use_denoising=False
    scene.cycles.max_bounces=2
    scene.cycles.min_light_bounces=2
    for mat in bpy.data.materials:
        if not mat.node_tree:continue
        mat.cycles.emission_sampling='NONE'
        # Blender's glTF importer hides unlit materials from glossy rays.
        # After the untouched comparisons, show their existing emission in the pool too.
        if any(a.type=='LIGHT_PATH' for a in mat.node_tree.nodes):
            t=mat.node_tree
            t.links.new(next(a for a in t.nodes if a.type=='EMISSION').outputs[0],
                        next(a for a in t.nodes if a.type=='OUTPUT_MATERIAL').inputs[0])
        for node in mat.node_tree.nodes:
            if node.bl_idname=='ShaderNodeBsdfAnisotropic':node.inputs['Roughness'].default_value=0
    scene.cycles.seed=145
    for i in ([18,55,88] if 'sample' in args else range(96)):
        target=directory/('%03d.png'%i)
        ob.location,d=path(i/95)
        ob.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=str(target)
        bpy.ops.render.render(write_still=True)
    if 'sample' in args:return
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','24','-i',str(directory/'%03d.png'),'-threads','2','-pix_fmt','yuv420p','-c:v','libx264','-crf','15','-movflags','+faststart','-an','views/'+name+'-flight.mp4'],check=True)
cams=check_master()
for far in [True,False]:
    slug=name+('-far' if far else '')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    setup(scene)
    bpy.ops.import_scene.gltf(filepath=str(root/(slug+'.glb')))
    bpy.context.view_layer.update()
    assets=list(scene.objects)
    assert len(assets)==(1 if far else 14)
    assert all(o.type=='MESH' and o.data.uv_layers and o.data.color_attributes and o.matrix_world.is_identity for o in assets)
    triangles=sum(len(o.data.loop_triangles) for o in assets)
    if not far:assert triangles==report['master']['triangles']
    xyz=np.array([tuple(c) for o in assets for c in o.bound_box])
    glb=xyz[:,[0,2,1]]*[1,1,-1]
    lo,hi=glb.min(axis=0),glb.max(axis=0)
    print(slug,'GLB metres',lo,hi)
    assert abs(hi[0]-L/2)<.33 and abs(lo[0]+L/2)<.33 and hi[1]>shop.level(0)+1
    data=report[slug]={'min':lo.round(4).tolist(),'max':hi.round(4).tolist(),'triangles':triangles,'clearance':measure(assets)}
    proofwork=root/".work"/"proof"
    proofwork.mkdir(exist_ok=True)
    study=studio(scene,shop,proofwork)
    study.hide_render=True
    backdrop=scene.world
    neutral=bpy.data.worlds.new('Proof')
    neutral.use_nodes=True
    next(n for n in neutral.node_tree.nodes if n.type=='BACKGROUND').inputs[0].default_value=(.392,.567,.62,1)
    scene.world=neutral
    for key in ['proof'] if far else ['proof','detail']:
        file=root/'views'/(slug+'-glb-'+key+'.png')
        frame(scene,key,True)
        scene.camera.matrix_world,scene.camera.data.lens=cams[key]
        scene.render.filepath=str(file)
        bpy.ops.render.render(write_still=True)
        data[key]=compare(root/'views'/(slug+'-'+key+'.png'),file)
    if not far and 'film' in args:
        study.hide_render=False
        scene.world=backdrop
        flight(scene)
(root/(name+'-checks.json')).write_text(json.dumps(report,indent=2)+'\n')
