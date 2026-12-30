from mathutils import Vector as V
from math import *
from pathlib import Path
import bpy
shots={
 'refuge':((-27,-16.5,5.15),(0,0,3.62),43),
 'island':((23,-29,21),(0,0,3.48),44),
 'west':((-34,0,5.88),(0,0,4.07),43),'east':((34,0,5.88),(0,0,4.07),43),
 'south':((0,-35,5.9),(0,0,4.09),44),'north':((0,35,5.9),(0,0,4.09),44),
 'shore':((-11.7,-25,1.1),(0,0,3.92),38),
 'paper':((-14.7,23,5.17),(0,0,3.86),34),
 'lanyard':((-10.18,-8.44,3.48),(-7.15,-6.3,3.98),51),
 'lintel':((1.28,2.66,3.8),(0,4.98,4.23),42),
 'water':((-8.45,-4.01,1.12),(-3.67,-4.99,2.31),29),
 'throat':((.36,-8.42,1.12),(-1,1,3.25),22),
 'glide':((-6.5,-1,2.43),(4,.5,3.09),22),
 'bolster':((-1.56,-7.41,2.8),(-3.14,-4.98,3.52),36),
 'reedwater':((-.39,-8.31,3.61),(0,-4.98,4.14),38),
 'heart':((.24,-.47,1.52),(0,0,5.83),34),
 'mat':((3.23,-2.4,1.51),(4.49,-4.06,.4),39),
 'bud':((-3.7,-2.64,9.19),(0,0,8.96),39),
 'crown':((.1,-1.6,5.65),(.12,2.32,6.34),21),
 'floor':((1.4,-4.8,.5),(-2.3,1.84,.7),26),
 'alone':((-24.4,-21.4,10.1),(0,0,3.64),39),
}
def studio(scene):
    scene.render.engine='CYCLES';scene.cycles.samples=4;scene.cycles.max_bounces=0
    scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False
    scene.render.film_transparent=False;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.render.threads_mode='FIXED';scene.render.threads=3
    scene.render.resolution_x=1600;scene.render.resolution_y=960
    scene.world=bpy.data.worlds.new('Pearl grey');scene.world.use_nodes=True
    next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND').inputs[0].default_value=(.39,.608,.641,1)
    cameras=bpy.data.collections.new('09  |  Review cameras');scene.collection.children.link(cameras)
    for name,(eye,at,lens) in shots.items():
        obj=bpy.data.objects.new(name,bpy.data.cameras.new(name));cameras.objects.link(obj)
        obj.location=eye;obj.rotation_euler=(V(at)-V(eye)).to_track_quat('-Z','Y').to_euler()
        obj.data.lens=lens;obj.data.clip_start=.012;obj.data.clip_end=320
        if name=='alone':obj.data.shift_y=-.047
    scene.camera=cameras.objects['refuge']
def render(scene,keys,final=False,suffix=''):
    for key in keys:
        for c in scene.collection.children:
            if 'STUDIO' in c.name:c.hide_render=key=='alone'
        scene.camera=bpy.data.objects[key];scene.cycles.samples=12 if final else 3
        scene.render.resolution_x=1800 if final else 990;scene.render.resolution_y=1080 if final else 594
        scene.render.filepath=str(Path('views' if final else 'work').resolve()/(key+suffix+'.png'))
        bpy.ops.render.render(write_still=True)

def create_set(scene,lights,shader,write):
    import numpy as np
    set=bpy.data.collections.new('08  |  STUDIO • hide for isolation');scene.collection.children.link(set)
    def surface(name,verts,faces,uvs,mat):
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
        obj=bpy.data.objects.new(name,mesh);set.objects.link(obj);mesh.materials.append(mat)
        layer=mesh.uv_layers.new(name='Studio')
        layer.data.foreach_set('uv',np.float32(uvs).ravel());return obj
    verts=[];faces=[];uvs=[]
    for i in range(129):
        a=tau*i/128-1.42
        verts.extend([(72*cos(a),72*sin(a),z) for z in (-2,46)])
        if i<128:
            faces.append((2*i,2*i+1,2*i+3,2*i+2))
            uvs.extend([(i/128,.05),(i/128,1),((i+1)/128,1),((i+1)/128,.05)])
    surface('Acrylic sweep',verts,faces,uvs,shader('Distant palms','textures/Distance.jpg'))
    y,x=np.mgrid[:1024,:1024].astype('f')/36-512/36
    a=np.maximum(0,np.maximum(abs(x)-8.5,abs(y)-7.46))
    light=lights*np.minimum(1,a*1.34)
    c=(.43+.39*light+.075*np.sin(y*11+x*.41+np.cos(y*6-.41*x))+.081*np.sin(x*.84+y*2.1)+.052*np.sin(x*.57+y*23))
    c*=.54+.46*np.minimum(1,a*1.5)
    fade=np.minimum(1,(14.-np.maximum(abs(x),abs(y))).clip(0)/2.4)
    c=.56+(c-.56)*fade
    b=(c[:,:,None]*np.array([31,99,104])).clip(0,255)
    write('textures/Pool.jpg',b.astype('uint8'))
    mat=shader('Rippled mirror','textures/Pool.jpg')
    tree=mat.node_tree
    out=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL')
    emit=next(n for n in tree.nodes if n.type=='EMISSION')
    add=tree.nodes.new('ShaderNodeAddShader');add.location=(207,117);out.location=(461,122)
    gleam=tree.nodes.new('ShaderNodeBsdfAnisotropic');gleam.location=(-30,-155)
    gleam.inputs[0].default_value=(.47,.54,.49,1)
    gleam.inputs['Roughness'].default_value=.037
    tree.links.new(emit.outputs[0],add.inputs[0]);tree.links.new(gleam.outputs[0],add.inputs[1]);tree.links.new(add.outputs[0],out.inputs[0])
    tex=next(n for n in tree.nodes if n.type=='TEX_IMAGE');tex.extension='EXTEND'
    # Small displacements near the subject and longer sweeps near the horizon.
    a=np.concatenate((-np.geomspace(14,73,119)[:0:-1],np.linspace(-14,14,218),np.geomspace(14,73,119)[1:]))
    n=len(a)
    X,Y=np.meshgrid(a,a)
    r=np.sqrt(X**2+Y**2)
    dz=.004*np.sin(X*2.1+Y*8+np.sin(2.7*Y+X))+.0028*np.sin(8*X-11*Y+np.cos(X+Y*4))+.006*np.cos(3.6*X+1.3*Y+2*np.sin(.81*X+Y))+.005*np.sin(r*3.69+np.cos(Y*1.6))
    verts=np.stack((X,Y,dz-.475),-1).reshape(-1,3)
    faces=np.array([(j*n+i,j*n+i+1,j*n+i+n+1,j*n+i+n) for j in range(n-1) for i in range(n-1)])
    uv=.5+verts[faces,:2]*(36/1024)
    obj=surface('Water • studio only',verts.tolist(),faces.tolist(),uv,mat)
    obj.data.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
    scene.cycles.max_bounces=1;scene.cycles.glossy_bounces=1
