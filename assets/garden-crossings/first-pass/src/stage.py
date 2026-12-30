from math import pi,sin,cos
from mathutils import Vector
import bpy
import OpenImageIO as io
import numpy as np

def setup(scene):
    scene.view_settings.view_transform='Standard'
    scene.view_settings.exposure=0
    scene.render.engine='CYCLES'
    scene.render.threads_mode='FIXED'
    scene.render.threads=3
    scene.cycles.use_denoising=False
    scene.cycles.max_bounces=2
    scene.cycles.diffuse_bounces=0
    scene.cycles.glossy_bounces=1
    scene.cycles.use_adaptive_sampling=False
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGB'
    scene.world=bpy.data.worlds.new('Studio • Cyan')
    scene.world.color=(.432,.656,.68)
def camera(scene,name,location,target,lens,width,height):
    c=bpy.data.cameras.new(name)
    c.lens=lens
    c.clip_start=.018
    c.clip_end=380
    c['width']=width
    c['height']=height
    o=bpy.data.objects.new(name,c)
    scene.collection.objects.link(o)
    o.location=location
    o.rotation_euler=(Vector(target)-Vector(location)).to_track_quat('-Z','Y').to_euler()
    return o
def frame(scene,key,final):
    scene.camera=o=bpy.data.objects[key]
    scene.render.resolution_x=o.data['width']
    scene.render.resolution_y=o.data['height']
    scene.render.resolution_percentage=100 if final else 52
    scene.cycles.samples=12 if final else 4
    scene.cycles.pixel_filter_type='BLACKMAN_HARRIS'
    scene.cycles.filter_width=1.34
def studio(scene,shop,work):
    set_=bpy.data.collections.new('STUDY • Water and backdrop')
    scene.collection.children.link(set_)
    L=shop.L
    crown=shop.level(0)
    camera(scene,'reach',(-.44*L,-.83*L,10.3),(-.065*L,0,2.75),30,1920,900)
    camera(scene,'profile',(0,-L,4.7),(0,0,2.97),32,2000,688)
    camera(scene,'proof',(-L*.55,-L*.86,13),(-L*.068,0,2.8),32,1600,720)
    camera(scene,'under',(-.021*L,-8.15,.34),(.009*L,.34,1.71),22,1680,930)
    camera(scene,'pass',(-.058*L,-2.64,.39),(-.056*L,2.2,2.01),19,1680,930)
    camera(scene,'walk',(-L*.245,.975,shop.level(-L*.245)+.88),(2.15,-.43,crown+.51),32,1680,930)
    camera(scene,'joint',(-1.323,-4.6,crown+1.43),(.075,-2.04,crown+.833),44,1320,1430)
    camera(scene,'detail',(-.4,-3.5,crown+1.07),(0,-2.23,crown+.76),62,1160,1310)
    camera(scene,'heel',(-.107*L-3.08,-6.2,.82),(-L*.1,-1.66,crown-1.88),34,1536,1152)
    camera(scene,'rim',(-L*.19,-5.6,crown+1.15),(.13*L,-1.65,crown+.21),43,1700,944)
    camera(scene,'capital',(-.1*L-1.59,-4.51,crown-2.81),(-.1*L,-1.86,crown-1.818),43,1510,1320)
    camera(scene,'leap',(-.27*L,-.51*L,1.44),(.039*L,0,2.57),32,1800,848)
    camera(scene,'approach',(-.65*L,-.32*L,6.16),(-.235*L,0,3.75),39,1664,950)
    camera(scene,'landing',(-.63*L,-.242*L,4.36),(-.412*L,0,1.67),43,1552,920)
    water_and_sky(scene,set_,work)
    return set_
def water_and_sky(scene,c,work):
    m=bpy.data.meshes.new('Studio pool')
    m.from_pydata([(-330,-330,0),(330,-330,0),(330,330,0),(-330,330,0)],[],[[0,1,2,3]])
    c.objects.link(bpy.data.objects.new('Water',m))
    mat=bpy.data.materials.new('Ripples')
    m.materials.append(mat)
    mat.use_nodes=True
    t=mat.node_tree
    t.nodes.clear()
    def node(kind,x,y,**params):
        n=t.nodes.new('ShaderNode'+kind)
        n.location=x,y
        for k,v in params.items():n.inputs[k].default_value=v
        return n
    def link(a,b,i=0,o=0):t.links.new(a.outputs[o],b.inputs[i])
    geo=node('NewGeometry',-980,170)
    scale=node('VectorMath',-777,201)
    scale.operation='MULTIPLY'
    scale.inputs[1].default_value=(1.07,5.9,1)
    link(geo,scale)
    noise=node('TexNoise',-574,121,Scale=1.41,Detail=1.63,Roughness=.43)
    link(scale,noise)
    bump=node('Bump',-360,128,Strength=.14,Distance=.043)
    link(noise,bump,'Height')
    gloss=node('BsdfAnisotropic',-94,98,Roughness=.05,Color=(.38,.51,.52,1))
    link(bump,gloss,'Normal')
    em=node('Emission',-80,-223,Color=(.011,.142,.134,1))
    mix=node('AddShader',141,96)
    link(gloss,mix,0);link(em,mix,1)
    link(mix,node('OutputMaterial',360,115))
    # The studio horizon wraps once around the model. Its loose horizontal
    # brush marks extend into the pool in the glossy bounce.
    path=work/'mist.jpg'
    panorama(path)
    scene.world.use_nodes=True
    t=scene.world.node_tree
    sky=node('TexEnvironment',-615,260)
    sky.image=bpy.data.images.load(str(path))
    sky.image.pack()
    back=next(a for a in t.nodes if a.type=='BACKGROUND')
    link(sky,back)
    # A long pool of blue shadow beneath the deck. Very still water except
    # for small changes of slope splitting up the reflections.
    t=mat.node_tree
    sep=node('SeparateXYZ',-783,-305)
    link(geo,sep)
    def math(op,one,two,x,y,out=0):
        f=node('Math',x,y)
        f.operation=op
        for i,v in enumerate((one,two)):
            if type(v) in (float,int):f.inputs[i].default_value=v
            else:link(v,f,i,out if i==0 else 0)
        return f
    along=math('ABSOLUTE',sep,0,-402,-851)
    ends=math('SUBTRACT',along,18,-202,-851)
    ends.use_clamp=False
    ends=math('MAXIMUM',ends,0,0,-851)
    distance=math('ABSOLUTE',sep,0,-562,-354,1)
    distance=math('ADD',distance,ends,203,-815)
    factor=math('MULTIPLY',distance,.117,-360,-370)
    a=math('MULTIPLY',noise,.83,-315,-695)
    b=math('ADD',factor,a,-113,-479)
    ramp=node('ValToRGB',141,-515)
    ramp.color_ramp.elements[0].position=.26
    ramp.color_ramp.elements[0].color=(.002,.014,.022,1)
    ramp.color_ramp.elements[1].position=1
    ramp.color_ramp.elements[1].color=(.012,.114,.112,1)
    link(b,ramp)
    link(ramp,em,'Color')
    ramp2=node('ValToRGB',449,-410)
    ramp2.color_ramp.elements[0].position=.29
    ramp2.color_ramp.elements[0].color=(.041,.084,.091,1)
    ramp2.color_ramp.elements[1].position=.97
    ramp2.color_ramp.elements[1].color=(.217,.37,.354,1)
    link(b,ramp2)
    link(ramp2,gloss,'Color')
    gloss.inputs['Roughness'].default_value=.012
    bump.inputs['Strength'].default_value=.085
    scale.inputs[1].default_value=(.95,6.2,1)
    noise.inputs['Scale'].default_value=.94
    noise.inputs['Detail'].default_value=1.3

def panorama(path):
    # Low painted ridges on a cyclorama. Only the centre of the latitude
    # range will be in view. Make the air paler above the water.
    W,H=4096,2048
    rng=np.random.default_rng(149)
    m=np.zeros((768,1024),np.float32)
    for l,count in [(116,450),(67,1300),(29,3600)]:
        for j in range(count):
            a,b=rng.integers(0,1024),rng.integers(0,768)
            w=int(l*rng.uniform(.53,1.3))
            h=max(2,int(w*rng.uniform(.036,.116)))
            x=np.arange(w)[None,:]
            y=np.arange(-h,h)[:,None]
            t=x/w
            v=y/h+rng.uniform(-.65,.65)*t-.18*np.sin(3.1*t)
            dry=rng.random((2*h,1))
            mask=(np.abs(v)<.77-.17*t)*(t<.98-.26*np.abs(v)+dry*.13)*(t>.12*dry)*(.32+.28*dry)
            idx=((y+b)%768,(x+a)%1024)
            m[idx]+=mask*(rng.uniform(-1,1)-m[idx])
    x=np.linspace(-pi,pi,W,endpoint=False,dtype='f')[None,:]
    img=np.empty((H,W,3),np.uint8)
    def blend(a,b,t):return a+(b-a)*np.clip(t,0,1)[...,None]
    rgb=lambda *x:np.array(x,dtype='f')
    for i in range(0,H,128):
        y=(H*.5-np.arange(i,i+128,dtype='f')[:,None])*pi/H
        dry=m[np.int32((y+.17*x)*760)%768,np.int32(635*x)%1024]
        wash=m[np.int32((y-.45*x)*331)%768,np.int32(294*x)%1024]
        clouds=m[np.int32((y+.34*x)*1404)%768,np.int32(1296*x)%1024]
        sun=np.exp(3.5*(np.cos(x+1.91)-1)-6*np.abs(y-.074))
        col=blend(rgb(241,231,192),rgb(51,133,153),y*1.89+dry*.063+wash*.085)
        col=blend(col,rgb(255,238,183),sun*.86+.32*np.clip(wash+clouds-.22,0,1))
        for j,(h,color) in enumerate([(.105,rgb(153,193,188)),(.064,rgb(116,172,171)),(.033,rgb(76,134,142))]):
            edge=h*(1+.19*np.sin(13*x+3*j)+.29*np.sin(6*x+j*1.72)+.12*np.sin(27*x-4*j)+.06*np.sin(59*x+j))
            fur=.0023*clouds+.0032*dry+.0022*wash
            v=blend(color,rgb(211,228,208),.25+.68*sun+.107*dry+.064*wash-.19*y/h)
            col=blend(col,v,(edge+fur-y)*450)
        col=blend(col,rgb(100,171,172),(.011-y)*28)
        img[i:i+128]=np.uint8(np.clip(col+rgb(12,10,9)*dry[...,None]+rgb(6,4,4)*clouds[...,None],0,255))
    src=io.ImageOutput.create(str(path))
    spec=io.ImageSpec(W,H,3,io.UINT8)
    spec.attribute('CompressionQuality',93)
    src.open(str(path),spec)
    src.write_image(img)
    src.close()
