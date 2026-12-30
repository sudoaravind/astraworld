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
    scene.cycles.min_light_bounces=2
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
    scene.cycles.samples=8 if final else 4
    scene.cycles.pixel_filter_type='BLACKMAN_HARRIS'
    scene.cycles.filter_width=1.34
def studio(scene,shop,work):
    set_=bpy.data.collections.new('STUDY • Water and backdrop')
    scene.collection.children.link(set_)
    L=shop.L
    crown=shop.level(0)
    camera(scene,'reach',(-.44*L,-.83*L,6.4),(-.065*L,0,2.75),30,1920,900)
    camera(scene,'profile',(0,-L,4.7),(0,0,2.97),32,2000,688)
    camera(scene,'proof',(-L*.55,-L*.86,13),(-L*.068,0,2.8),32,1600,720)
    camera(scene,'under',(-.021*L,-8.15,.34),(.009*L,.34,1.71),22,1680,930)
    camera(scene,'pass',(-.067*L,-2.69,.39),(-.026*L,2.2,1.8),21,1680,930)
    camera(scene,'walk',(-L*.245,.975,shop.level(-L*.245)+.88),(2.15,-.43,crown+.51),32,1680,930)
    camera(scene,'joint',(-1.323,-4.6,crown+1.43),(.075,-2.04,crown+(.89 if shop.e else .833)),42,1320,1430)
    camera(scene,'detail',(-.4,-3.5,crown+1.07),(0,-2.23,crown+.76),62,1160,1310)
    camera(scene,'heel',(-.107*L-3.08,-6.2,.82),(-L*.1,-1.66,crown-1.88),34,1536,1152)
    camera(scene,'rim',(-L*.19,-5.6,crown+1.15),(.13*L,-1.65,crown+.21),43,1700,944)
    camera(scene,'capital',(-.1*L-1.59,-4.51,crown-2.81),(-.1*L,-1.86,crown-1.818),43,1510,1320)
    camera(scene,'leap',(-.27*L,-.51*L,1.44),(.039*L,0,2.57),32,1800,848)
    camera(scene,'approach',(-.65*L,-.32*L,6.16),(-.235*L,0,3.75),39,1664,950)
    camera(scene,'landing',(-.63*L,-.242*L,4.36),(-.412*L,0,1.67),43,1552,920)
    water_and_sky(scene,set_,work,shop.name)
    return set_
def water_and_sky(scene,c,work,route):
    m=bpy.data.meshes.new('Studio pool')
    m.from_pydata([(-330,-330,0),(330,-330,0),(330,330,0),(-330,330,0)],[],[[0,1,2,3]])
    c.objects.link(bpy.data.objects.new('Water',m))
    mat=bpy.data.materials.new('Ripples')
    m.materials.append(mat)
    mat.use_nodes=True
    mat.cycles.emission_sampling='NONE'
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
    path=work/'clearing.jpg'
    panorama(path)
    # The painted surround is supported on a temporary cyclorama, outside
    # all camera positions. The pool meets it just inside the hem.
    R=68
    steps=192
    offset={'west':.0,'east':.115,'south':-.09}[route]
    verts=[]
    for i in range(steps+1):
        t=(2*i/steps-1)*pi+offset
        for z in (-.18,R*1536*2*pi/8192):
            verts.append((R*sin(t),R*cos(t),z))
    scrim=bpy.data.meshes.new('Forest clearing')
    scrim.from_pydata(verts,[],[(2*i,2*i+2,2*i+3,2*i+1) for i in range(steps)])
    uv=scrim.uv_layers.new(name='Panorama')
    for loop in scrim.loops:
        j=loop.vertex_index
        uv.data[loop.index].uv=((j//2)/steps,j%2)
    c.objects.link(bpy.data.objects.new('Painted surround',scrim))
    backdrop=bpy.data.materials.new('Distant crowns')
    scrim.materials.append(backdrop)
    backdrop.use_nodes=True
    backdrop.cycles.emission_sampling='NONE'
    t=backdrop.node_tree
    t.nodes.clear()
    sky=node('TexImage',-600,0)
    sky.image=bpy.data.images.load(str(path))
    sky.extension='EXTEND'
    sky.image.pack()
    glow=node('Emission',-300,0)
    link(sky,glow)
    link(glow,node('OutputMaterial',0,0))
    scene.world.color=(.03,.214,.32)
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
    ramp.color_ramp.elements[1].color=(.004,.084,.106,1)
    link(b,ramp)
    link(ramp,em,'Color')
    ramp2=node('ValToRGB',449,-410)
    ramp2.color_ramp.elements[0].position=.29
    ramp2.color_ramp.elements[0].color=(.104,.235,.238,1)
    ramp2.color_ramp.elements[1].position=.97
    ramp2.color_ramp.elements[1].color=(.64,.77,.69,1)
    link(b,ramp2)
    link(ramp2,gloss,'Color')
    gloss.inputs['Roughness'].default_value=0
    bump.inputs['Strength'].default_value=.121
    scale.inputs[1].default_value=(.74,4.72,1)
    noise.inputs['Scale'].default_value=.74
    noise.inputs['Detail'].default_value=.59

    flotsam(c,route)

def flotsam(stage,route):
    """A few floating leaves in the test pool give the flight a scale cue."""
    from random import Random
    rng=Random(242)
    vertices=[]
    faces=[]
    colours=[]
    def tri(a,b,c,col,value,light):
        n=len(vertices)
        vertices.extend([a,b,c])
        faces.append((n,n+1,n+2))
        for k in (value,light,light*.97):
            colours.append([min(1,(((col>>shift)&255)/255)**2.2*k) for shift in (16,8,0)]+[1])
    def leaf(x,y,r,tint,value):
        angle=rng.uniform(0,6.28)
        c=(x,y,.006)
        ring=[]
        for j in range(16):
            a=angle+j*.389
            b=r*rng.uniform(.94,1.05)
            ring.append((x+cos(a)*b,y+sin(a)*b*.92,.011+r*(.086+.052*sin(3*a+angle))))
        for j,(a,b) in enumerate(zip(ring,ring[1:])):
            shade=(.91+.42*sin(j*.389+angle))*.94
            tri(c,a,b,tint,value*.61,value*shade*rng.uniform(.91,1.04))
    def petal(x,y,r):
        base=rng.uniform(0,6.28)
        u,v=r*cos(base),r*sin(base)
        a=(x-u,y-v,.006)
        b=(x+u,y+v,.019)
        c=(x-v*.53,y+u*.53,.021)
        d=(x+v*.47,y-u*.47,.011)
        tri(a,b,c,0xff8390,.38,1.05)
        tri(b,a,d,0xef4865,1.1,.65)
    # Keep the centre of each flight empty.
    for x,y,scale in [(-4.61,-3.18,.84),(5.4,-3.08,.94),(3.12,3.51,.51),(-12.6,-5.12,1.1),(12,-8.7,1.2),(-17,-14.95,1.4)]:
        bright=.82 if x>0 else .59
        for i in range(12):
            dx=scale*rng.uniform(-1.45,1.45)
            dy=scale*rng.uniform(-.79,.79)
            r=scale*rng.uniform(.126,.357)
            leaf(x+dx,y+dy,r,rng.choice([0x98b63c,0x9da537,0x5b953c,0x347958]),bright)
        for i in range(8):
            petal(x+rng.uniform(-2.1,2.1),y+rng.uniform(-1.17,1.17),rng.uniform(.032,.068))
    m=bpy.data.meshes.new('Drift')
    m.from_pydata(vertices,[],faces)
    layer=m.color_attributes.new(name='colour',type='FLOAT_COLOR',domain='CORNER')
    layer.data.foreach_set('color',np.array(colours,dtype='f').ravel())
    mat=bpy.data.materials.new('Pad and petal')
    mat.use_nodes=True
    mat.cycles.emission_sampling='NONE'
    t=mat.node_tree
    t.nodes.clear()
    e=t.nodes.new('ShaderNodeEmission')
    attr=t.nodes.new('ShaderNodeVertexColor')
    attr.layer_name='colour'
    attr.location=(-310,0)
    out=t.nodes.new('ShaderNodeOutputMaterial')
    out.location=(280,0)
    t.links.new(attr.outputs[0],e.inputs[0])
    t.links.new(e.outputs[0],out.inputs[0])
    m.materials.append(mat)
    stage.objects.link(bpy.data.objects.new('Floating colour • studio only',m))

def panorama(path):
    from pathlib import Path
    W,H=8192,1536
    img=np.memmap(Path(__file__).resolve().parents[1]/'.work'/'clearing.rgb',dtype='uint8',mode='r',shape=(H,W,3))
    src=io.ImageOutput.create(str(path))
    spec=io.ImageSpec(W,H,3,io.UINT8)
    spec.attribute('CompressionQuality',93)
    src.open(str(path),spec)
    src.write_image(img)
    src.close()
