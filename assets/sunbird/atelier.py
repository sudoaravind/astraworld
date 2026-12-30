"""Build the Sunbird character and a six-second animation study in Blender 5.3."""
import bpy, math, random
from mathutils import Vector, Euler
from mathutils.bvhtree import BVHTree
from math import sin, cos, pi, sqrt, radians as rad
from pathlib import Path
D = Path(__file__).resolve().parent
import sys
sys.path.insert(0,str(D))
import bristles
(D/'.work').mkdir(exist_ok=True)
paper=bristles.paper(D/'.work')
V = Vector
rng = random.Random(22)
brush = random.Random(119)
def enum(owner, key, name):
    items = owner.bl_rna.properties[key].enum_items
    return next(i.identifier for i in items if i.identifier == name or i.name == name)
def opt(op,key,name):
    return next(i.identifier for i in op.get_rna_type().properties[key].enum_items if i.identifier == name or i.name == name)

# Keep this study independent of other scenes and their collections.
sc = bpy.data.scenes.new("Sunbird • Flight study")
win = bpy.context.window
if win: win.scene = sc
sc.render.fps = 60
sc.frame_start, sc.frame_end = 0, 360
sc.render.resolution_x,sc.render.resolution_y = 1600, 1000
sc.render.resolution_percentage = 100
sc.unit_settings.scale_length = 1
sc.world = bpy.data.worlds.new("Garden shade")
sc.world.color = (.072, .115, .133)
bird = bpy.data.collections.new("01   SUNBIRD    /    character")
studio = bpy.data.collections.new("02   GARDEN    /    perch & lighting")
for coll in (bird,studio): sc.collection.children.link(coll)

def linear(h):
    return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
mats = {}
def paint(name, color, rough=.7, metal=0.0):
    m = bpy.data.materials.new(name)
    rgb = (*linear(color),1)
    m.diffuse_color = rgb
    m.roughness, m.metallic = rough,metal
    m.use_nodes=True
    tree = m.node_tree
    bs = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value=rgb
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Specular IOR Level'].default_value=.23 if rough>.4 else .5
    attr = tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name = 'Wash'
    attr.location = (-790,260)
    mix = tree.nodes.new('ShaderNodeMixRGB')
    mix.blend_type = enum(mix,'blend_type','MULTIPLY')
    mix.inputs[0].default_value = 1.
    mix.inputs[1].default_value = rgb
    mix.label = "Plumage • edit Color1"
    mix.location=(-510,260)
    tree.links.new(attr.outputs[0],mix.inputs[2])
    tree.links.new(mix.outputs[0],bs.inputs['Base Color'])
    if name in ('Crown','Breast','Mantle','Gorget','Flight','Lacquer','Sun glints'):
        # Native Wash contains the finished light, in linear RGB. Use
        # relative gain for each user tint to keep the brush marks intact.
        m['native']=list(rgb[:3])
        ratio=tree.nodes.new('ShaderNodeVectorMath')
        ratio.operation=enum(ratio,'operation','DIVIDE')
        ratio.inputs[1].default_value=rgb[:3]
        ratio.location=(-410,300)
        tex=tree.nodes.new("ShaderNodeTexImage")
        tex.image=paper
        tex.location=(-790,-110)
        grain=tree.nodes.new('ShaderNodeMixRGB')
        grain.blend_type=enum(grain,'blend_type','MULTIPLY')
        grain.inputs[0].default_value=1.
        grain.location=(-335,64)
        tree.links.new(tex.outputs[0],grain.inputs[2])
        tree.links.new(mix.outputs[0],grain.inputs[1])
        tree.links.new(grain.outputs[0],ratio.inputs[0])
        em=tree.nodes.new('ShaderNodeEmission')
        em.location=(-185,300)
        tree.links.new(ratio.outputs[0],em.inputs[0])
        out=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL')
        tree.links.new(em.outputs[0],out.inputs[0])
        tree.nodes.remove(bs)
    elif name in ['Bark','Tamarind']:
        # Fine barb structure catches grazing light in close-up.
        tex=tree.nodes.new('ShaderNodeTexNoise')
        tex.location=(-780,-160)
        tex.inputs['Scale'].default_value=147 if name!='Bark' else 52
        tex.inputs['Detail'].default_value=2
        bump=tree.nodes.new('ShaderNodeBump')
        bump.location=(-450,-130)
        bump.inputs['Strength'].default_value=.25
        bump.inputs['Distance'].default_value=.000092
        tree.links.new(tex.outputs['Fac'],bump.inputs['Height'])
        tree.links.new(bump.outputs[0],bs.inputs['Normal'])
        bs.inputs['Sheen Weight'].default_value=.09
    mats[name]=m
    return name
GLINT=paint('Sun glints','FFFFFF')
CAP=paint('Crown','398881',.47,.09)
RED=paint('Mantle','C54A2C')
VIO=paint('Gorget','59465C',.48,.06)
SUN=paint('Breast','DEAD64')
INK=paint('Flight','395657')
LAC=paint('Lacquer','201C31')
WARM=paint('Ochre','FFC072')
BLK=paint('Obsidian','100D23',.19)
LIGHT=paint('Pearl','FFF5D9',.35)
BR=paint('Tamarind','955A45')
LEAF=paint('Leaf','71AE72')
def obj(n, p=None, loc=(0,0,0), data=None, coll=bird):
    ob=bpy.data.objects.new(n,data)
    coll.objects.link(ob)
    ob.parent=p
    ob.location=loc
    if not data: ob.empty_display_size=.075
    return ob
base = obj('Sunbird  •  8 cm')
base.scale = (.0125,)*3
root=obj('01   Centre of lift', base)
head=obj('02   Gaze',root,(0,-.94,.46))
tail=obj('03   Rudder',root,(0,1.22,-.04))

class Surface:
    def __init__(self):
        self.v=[]; self.c=[]; self.f=[]; self.m=[]
    def point(self,p,c):
        self.v.append(tuple(p))
        self.c.extend((c,c,c,1) if isinstance(c,(float,int)) else (*c,1))
    def face(self,v,m):
        self.f.append(v); self.m.append(m)
    def patch(self,n,k,fn,mat,rev=False,wrap=False):
        b=len(self.v)
        s=k if wrap else k+1
        for i in range(n+1):
            for j in range(s): self.point(*fn(i/n,j/k))
        for i in range(n):
            for j in range(k):
                a=b+i*s+j
                d=b+i*s+(j+1)%s
                f=(a,a+s,d+s,d)
                self.face(f[::-1] if rev else f,mat((i+.5)/n,(j+.5)/k) if callable(mat) else mat)
    def ball(self,pt,rx,ry,rz,m,c=1,nu=16,nv=10,angle=0):
        def fn(t,u):
            a=(t-.5)*pi*.9999; b=u*2*pi
            x,y,z=rx*cos(a)*cos(b), ry*cos(a)*sin(b), rz*sin(a)
            return (pt[0]+x*cos(angle)-y*sin(angle),pt[1]+x*sin(angle)+y*cos(angle),pt[2]+z),c
        self.patch(nv,nu,fn,m,True,True)
    def tube(self,pts,rs,mat,c=1,k=7):
        pts=list(map(V,pts)); vs=[]
        for i,p in enumerate(pts):
            d=(pts[min(len(pts)-1,i+1)]-pts[max(i-1,0)]).normalized()
            a=d.cross(V((0,0,1)) if abs(d.z)<.92 else V((0,1,0))).normalized()
            if vs: a=(vs[-1][0]-d*vs[-1][0].dot(d)).normalized()
            vs.append((a,d.cross(a)))
        def fn(t,u):
            i=round(t*(len(pts)-1));a,b=vs[i]
            return pts[i]+rs[i]*(a*cos(2*pi*u)+b*sin(2*pi*u)),c
        self.patch(len(pts)-1,k,fn,mat,True,True)
    def finish(self,n,parent,coll=bird):
        mesh = bpy.data.meshes.new(n)
        mesh.from_pydata(self.v,[],self.f)
        ks=list(dict.fromkeys(self.m))
        for k in ks: mesh.materials.append(mats[k])
        mesh.polygons.foreach_set("material_index",[ks.index(k) for k in self.m])
        mesh.polygons.foreach_set("use_smooth",[True]*len(self.m))
        attr=mesh.color_attributes.new(name="Wash",type=enum(bpy.types.FloatColorAttribute,'data_type','FLOAT_COLOR'),domain=enum(bpy.types.FloatColorAttribute,'domain','POINT'))
        if coll==bird:
            coat=[None]*len(self.v)
            for face,key in zip(self.f,self.m):
                for i in face:coat[i]=key
            for i,k in enumerate(coat):
                if k in keys:
                    self.c[4*i:4*i+3]=paint_at(k,self.v[i],self.c[4*i:4*i+3],n,i)
            # Carry the light around the same openings as the geometry.
            if n.startswith('Plumage'):
                for i,(start,d) in socket_paint.items():
                    if coat[i]==RED:
                        self.c[i*4:i*4+3]=mix(self.c[start*4:start*4+3],self.c[i*4:i*4+3],smooth(0,.32,d))
            # Project the dry brush in rest space so it bends and folds
            # with the rig. Shorter strokes wrap the head and breast.
            uv=mesh.uv_layers.new(name='Bristles')
            coords=[]
            for i,(x,y,z) in enumerate(self.v):
                if n.startswith('Plumage') and i in plumes:
                    x,y,z=V((x,y,z))-pivot
                    coords.append((y*.52+z*.31,.5*z+.29*x))
                elif n.startswith('Plumage') and i<len(down):
                    u,a=down[i]
                    coords.append((u*.056+.12*cos(a),.39*sin(a)+.26*cos(a)-u*.018))
                elif n.startswith('Plumage') and i in socket_paint:
                    root,d=socket_paint[i]
                    u,v=coords[root]
                    coords.append((u+.29*d,v-.13*d))
                elif n.startswith('Plumage'):
                    coords.append((x*.326+.19*y+.12*z,y*.36-.111*x+z*.16))
                elif n.startswith(('Tail','Rump')):
                    coords.append((y*.36,x*.42+.102*y))
                else:
                    coords.append((y*.52+z*.31,.5*z+.29*x))
            uv.data.foreach_set('uv',[q for lp in mesh.loops for q in coords[lp.vertex_index]])
        attr.data.foreach_set('color', self.c)
        mesh.update()
        return obj(n,parent,data=mesh,coll=coll)
def dye(c,g): return tuple(x*g for x in c)
def mix(a,b,t): return tuple(x+(y-x)*t for x,y in zip(a,b))
def clamp(t): return max(0,min(1,t))
# Petrol in the shade. Warm light is shared across neighboring tracts
# so the same sun describes the dome of the head, chest and open fans.
keys={
    CAP:'08171e 112a30 164344 206465 398881 7db19a d6cb8b ffeab2',
    RED:'181e23 38262c 672a29 9f3327 ca3c23 e8682b f4aa4d ffe5a4',
    VIO:'09191f 152633 283242 3c3951 61445f 9d5565 e28f5a ffd797',
    SUN:'13252a 2c3e3e 635044 93613c c68847 e9ae64 f6cf87 fff0bb',
    INK:'061319 10242b 19373d 2c5051 477071 858467 ce9352 ffce7b',
    LAC:'050e12 0b181e 17272e 334044 53605f 88765a cca361 ffe29b',
    GLINT:'201b1c 482821 6a3820 965023 ca7930 f1ae4a ffd97d fff2b0'
}
keys={key:[linear(c) for c in line.split()] for key,line in keys.items()}
def ramp(k,t):
    t=min(6.999,max(0,t));i=int(t)
    return mix(keys[k][i],keys[k][i+1],t-i)
def spot(x,y,px,py,w,h):
    return math.exp(-((x-px)/w)**2-((y-py)/h)**2)
def smooth(a,b,x):
    t=clamp((x-a)/(b-a))
    return t*t*(3.-2.*t)
def paint_at(k,point,old,name,i):
    plume=name.startswith('Plumage') and i in plumes
    x,y,z=V(point)-pivot if plume else point
    b=sum(old)/3
    u=abs(x)
    # Fit the underpainting to the smooth envelope, including the separate
    # tufts. This avoids lighting every individual barb as a little spike.
    grain=.085*sin(13*x+19*z+7*y)+.11*sin(23*x+9*y-11*z)
    if name.startswith('Plumage') and i<len(down):
        row_id,ang=down[i]
        nx,ny,nz=normals[round(row_id*6),round(ang*14)%88]
        facing=.60*nx-.56*ny+.57*nz
        bounce=smooth(.0,1.,.6*nx+.3*ny-.74*nz)
        patch=.37*sin(4.7*y+.6)+.26*sin(5*x+2*z)
        turn=.22*ny+.47*nx+.97*nz
        light=smooth(.31,.80,facing+.14*grain+.11*patch)
        # One broad break of sun over the back, a smaller one below the cheek.
        glade=smooth(-.17,.23,z-.35*x-.24*y-.75+.33*grain)
        flash=smooth(.82,1.,facing+.07*grain)
        if i in cheek:
            return ramp(k, b*4.2+1+.27*turn+grain)
        if k==CAP:
            value=1.02+1.29*turn+1.75*light+1.04*flash+.35*glade
            value+=1.09*spot(x,y,-.16,-1.16,.26,.32)
            value+=.87*(b-.46)
        elif k==LAC:
            value=.56+.81*turn+.91*light+.39*b
            value+=.89*spot(u,y,.47,-1.28,.14,.16)
        elif k==VIO:
            value=1.74+1.03*turn+2.25*light+1.15*flash+.62*b
            value+=1.13*spot(u,z,.345,.3,.11,.09)
        elif k==RED:
            value=2.25+.55*turn+2.46*light+.94*flash+1.85*glade+.47*patch
            value+=.98*(b-.44)+.61*spot(x,y,-.31,-.42,.35,.23)
            value-=.32*spot(u,y,.52,-.46,.15,.32)
        elif k==SUN:
            value=3.81+1.1*turn-1.31*y+2.13*light+.68*flash+.61*(b-.88)
            value+=1.92*spot(y,x,-.61,.49,.49,.42)
            return mix(ramp(k,value+grain),ramp(INK,2.17+grain),.47*bounce)
        elif k==GLINT:
            value=1.85+2.25*light+2.46*glade+1.48*b
        else:
            value=1.02+.8*turn+1.18*light+.61*b
        value+=grain
    elif plume:
        value=.61+4.47*b+.41*grain if k==CAP else 2.78+3.16*b
    elif name.startswith(('Tail','Rump')):
        if k==CAP:return ramp(k,1.32+2.16*b+.25*grain)
        value=.21+2.74*b+.51*sin(y*4.31+3*x)+.46*grain+.48
        value+=.82*spot(x,y,.14,1.82,.25,.36)+.55*spot(x,y,-.18,.14,.21,.41)
    elif name.startswith('Iris'):
        value=.41+3.54*b if k==GLINT else .23+1.46*b
    elif name.startswith('Bill'):
        value=.19+2.18*b+.75*smooth(.85,1.22,b) if k!=GLINT else 1.65+3.69*b
    elif name.startswith('Plumage'):
        # A cool recess behind each overlapping row, with a warm pool
        # skimming the camber. The two wings share the same light direction.
        h=z+.149*y+.022*u
        light=smooth(.24,.52,h+.047*grain)
        across=.68*u+.54*y+.71*z+.075*grain
        wash=spot(u,y,2.48,-.37,.99,.66)
        cut=smooth(1.64,2.02,across)*smooth(2.67,2.33,across)
        right=smooth(-.9,.91,x)
        if k==RED:
            value=1.27+2.22*b+1.83*light+.54*right+.44*grain
            # Carry the sunlit vermilion of the breast over the hinge.
            coat=3.93+.91*right+1.0*z-1.16*(y+.58)+1.44*(b-.41)+grain
            value+=(coat-value)*smooth(1.26,.61,u)
        elif k==CAP:
            value=.37+3.62*b+.51*light+.31*right+.37*grain
        elif k==GLINT:
            value=1.86+2.64*b+1.25*light+.87*wash+.39*right+grain
        else:
            value=.07+2.81*b+.89*light+.52*right+grain
            value+=1.42*wash+.68*spot(u,y,1.51,.23,.67,.42)
            value-=.48*spot(u,y,.42,.61,.6,.49)
            sun=(.48+.46*right)*cut*(.39+.61*light)*smooth(.03,.62,b)
            value+=1.42*sun
            amber=ramp(GLINT,1.36+3.02*b+1.25*light+grain)
            return mix(ramp(k,value),amber,sun*.61)
    else:
        value=.39+1.33*b+grain
    return ramp(k,.44*value+.56*round(value*1.18)/1.18)

# A single envelope runs from the culmen to the vent. The profile is laid out
# in the side elevation of a perched male, then transformed into flight axes.
rest = Euler((rad(36),0,0)).to_matrix()
def profile(x,y,r=0):
    scale=1+.181*smooth(241,164,y)
    x=431+(x-431)*scale
    y=163+(y-163)*scale
    return rest @ V((r*scale,(355-x)/125,(342-y)/125))
pivot=profile(419,182)
head.location=pivot
tail.location=(0,1.34,.034)
rows=[
 (517,116, 516,128,.040), (499,110, 498,151,.223),
 (471,99, 489,176,.390), (439,94, 489,191,.470),
 (403,99, 491,207,.506), (375,116, 490,222,.497),
 (352,143, 493,237,.468), (344,175, 500,250,.456),
 (338,200, 508,266,.474), (331,227, 517,283,.521),
 (318,253, 521,304,.587), (297,279, 519,327,.633),
 (275,306, 511,351,.677), (258,335, 496,376,.665),
 (236,368, 476,402,.614), (215,405, 446,428,.541),
 (191,441, 410,451,.469), (170,471, 371,470,.421),
 (147,493, 329,483,.358), (129,506, 274,488,.256),
 (112,519, 214,498,.179), (106,522, 169,514,.117),
 (99,527, 109,532,.045)]
def row(u):
    u=max(0,min(len(rows)-1.00001,u))
    i=int(u); t=u-i
    coeff=(-.5*t*(1-t)**2,1-2.5*t*t+1.5*t**3,.5*t+2*t*t-1.5*t**3,-.5*t*t*(1-t))
    return tuple(sum(x*y for x,y in zip(q,coeff)) for q in zip(*(rows[max(0,min(i+j,len(rows)-1))] for j in range(-1,3))))
def sample(r,a,lift=0):
    xd,yd,xb,yb,w=r
    f=(1-cos(a))/2
    x,y=xd+(xb-xd)*f,yd+(yb-yd)*f
    d=max(.1,math.hypot(xb-xd,yb-yd))
    return profile(x+lift*125*cos(a)*(xd-xb)/d,y+lift*125*cos(a)*(yd-yb)/d,(w+lift)*sin(a))
down=[]
normals={}
for i in range(133):
    for j in range(88):
        u=i/6; a=j*pi/44
        tang=sample(row(u),a+.035)-sample(row(u),a-.035)
        axial=sample(row(u+.14),a)-sample(row(u-.14),a)
        normals[i,j]=tang.cross(axial).normalized()
lo,hi,top,low=55,71,10,18
def pigment(u,a):
    xd,yd,xb,yb,w=row(u); f=(1-cos(a))/2
    x,y=xd+(xb-xd)*f,yd+(yb-yd)*f
    if u<9:
        if y<120+.392*(483-x)+4.8*sin(x*.061): return CAP
        if y<min(194-.711*(x-426),194+.657*(x-420)):return LAC
        if y<253+.298*(x-480) and x>405-.42*(y-248):return VIO
    # The mantle turns around the leading edge of the arm. Keep the
    # belly and the dark edging of the bib clear of the armpit.
    if 7.2<u<12.65-.35*cos(a) and f<.68:return RED
    if x>390+(y-294)*.21 and y<347+.332*(x-457):
        return RED
    if x>383+(y-340)*.16 and y<367+.33*(x-482):return LAC
    if y<274+.75*(360-x) and u<12.42:return RED
    if u>20.2 or f<.147 or (u>16 and f<.21):return INK
    return SUN
def wash(m,u,a,amount):
    ca=cos(a)
    if m==CAP: c=mix((.27,1,.79),(.18,.41,1),.5+.47*cos(u*.82-1.0))
    elif m==LAC: c=(.51,.51,.77)
    elif m==VIO: c=mix((.34,.16,.66),(.76,.18,1),(.5+.48*cos(u*1.92)))
    elif m==SUN:c=mix((1,.59,.26),(1,1,.86),.49+.42*sin(2.25+u*.68))
    elif m==INK:c=(.43,.39,.51)
    else:c=mix((.36,.125,.48),(1,.63,.42),.5+.43*cos(1.3*u+ca))
    return dye(c,amount)
# Lighter shafts on discrete, low-relief, tapered barbs give a soft outline.
s=Surface()
def base_skin(t,v):
    u=t*22;a=v*2*pi; m=pigment(u,a)
    down.append((u,a))
    return sample(row(u),a),wash(m,u,a,.66 if m!=SUN else .94)
s.patch(128,76,base_skin,lambda t,v:pigment(t*22,v*2*pi),True,True)
scalp=BVHTree.FromPolygons(s.v,s.f)
s.face(tuple(reversed(range(76))),LAC)
s.face(tuple(range(76*128,76*129)),INK)
wisps={}
for i in range(7800):
    u=rng.uniform(.06,21.7)
    r=row(u)
    if r[4]<rng.uniform(.02,.677):continue
    a=2*pi*rng.random()
    m=pigment(u,a); length=rng.uniform(.29,.74)
    if u<8:length*=.37
    if u>8:length*=1.03
    if m==SUN:length*=1.21
    width=rng.uniform(.007,.041)/max(.16,r[4])
    if i%5==1:width*=2.36;length*=1.13
    # Strokes converge along the cheek and throat, opening up on the breast.
    slant=.076*sin(a)+rng.uniform(-.032,.028)
    amount=rng.uniform(.55,1.44) if m!=SUN else rng.uniform(.85,1.26)
    if i%7==0: width*=.166;amount*=1.31
    off=rng.uniform(.003,.014)
    if u>10 and m==SUN:off*=rng.uniform(1.29,2.86)
    if u>7 and m==RED:off*=1.21
    if i%7==0:off*=1.64
    if i%5==1:off*=1.36
    if m==LAC and u>10:length*=.43
    def barb(t,v):
        k=u+t*length; b=a+slant*t+width*(2*v-1)*(.76+.52*sin(t*pi)-.76*t*t)
        wisps[len(down)]=t*t
        down.append((min(22,k),b))
        return sample(row(k),b,.002+off*t),wash(m,k,b,amount*(.74+.29*t+.09*v))
    # Leave the inside of the shoulder socket to the moving coverts.
    if lo<u*128/22<hi and top<min(a,2*pi-a)*76/(2*pi)<low:continue
    patch=GLINT if i%37==2 and m==RED and sin(a)<.46 and 7<u<10.6 else m
    s.patch(3,2 if i%5==1 else 1,barb,patch,True)
# A tapered cheek flash continues the arc of the eye into the nape.
cheek=set()
def accent(start,end,angle,tilt,bow,w,k,load):
    def sweep(t,v):
        u=start+(end-start)*t
        a=side*(angle+tilt*t+bow*sin(t*pi)+w*sin(pi*t)**.83*(v-.5))
        cheek.add(len(down))
        down.append((u,a))
        return sample(row(u),a,.032),load+.17*t+.096*v
    s.patch(18,4,sweep,k,side>0)
for side in (-1,1):
    accent(4.48,6.62,1.66,-.52,.158,.148,CAP,.639)
    accent(4.66,5.93,1.874,-.32,.075,.062,GLINT,1.07)
    accent(4.19,4.48,1.94,.018,.006,.085,GLINT,1.19)
torso=s
# Grow the five plumes from the same skin as the brow. Keep the exposed
# curve of each feather, trimming only the portion buried in the head.
plumes={}
roots=set()
def crown(points,w,h,slant,shade,row_id,col):
    def curl(t,u):
        a=2*pi*u
        p=sum((V(q)*f for q,f in zip(points,((1-t)**3,3*t*(1-t)**2,3*t*t*(1-t),t**3))),V((0,0,0)))
        r=(.66+.54*sin(t*pi))*max(.001,1-t**2)**1.22
        v=cos(a)*r
        x,y,z=p
        co=profile(x+v*slant,y-v*h,z+w*r*sin(a))
        return co,shade+.22*cos(a)+.19*sin(a)+.14*t
    def skin(t,u):
        p,_=curl(t,u)
        nearest,normal,_,_=scalp.find_nearest(p)
        return (p-nearest).dot(normal)
    starts=[]
    for j in range(16):
        lo,hi=0.,.5
        for _ in range(12):
            mid=(lo+hi)/2
            if skin(mid,j/16)<0:lo=mid
            else:hi=mid
        starts.append(hi)
    def vane(t,u):
        # The shaft and its painted stripe share a single bend parameter.
        plumes[len(s.v)]=(t,row_id,col)
        return curl(t,u)
    def shell(t,u):
        start=starts[round(16*u)]
        return vane(start+(1-start)*t,u)
    base=len(s.v)
    s.patch(20,16,shell,CAP,True,True)
    # Join the cut edge to an eight-vertex opening in the scalp.
    def grid(i,j):return (row_id+i)*76+(col+j)%76
    roots.update(grid(i,j) for i in (-1,0) for j in (-1,0))
    ring=[grid(i,j) for i,j in ((-1,0),(-1,1),(0,1),(1,1),(1,0),(1,-1),(0,-1),(-1,-1))]
    for k,p in enumerate(ring):
        q=ring[(k+1)%8]
        s.face((p,q,base+2*k+1,base+2*k),CAP)
        s.face((q,base+(2*k+2)%16,base+2*k+1),CAP)
    for side in (1,-1):
        def sweep(t,u):
            q=.12+.85*t
            angle=.162-.11*t+(u-.5)*.062*sin(pi*t)**.68
            pos,_=vane(q,side*angle)
            return pos+V((side*.002,0,.001)),.53+.57*t+.19*u
        s.patch(18,2,sweep,GLINT,side>0)
crown([(462,119,0),(418,58,.034),(358,111,.056),(325,49,.01)],.182,13,5,.63,19,0)
for side in (1,-1):
    crown([(432,122,side*.133),(411,78,side*.33),(353,132,side*.24),(314,88,side*.225)],.117,10,3,.40,23,side*5)
    crown([(430,130,side*.227),(384,98,side*.393),(357,141,side*.33),(322,123,side*.352)],.102,8,4,.21,27,side*8)


# Each key is a displacement from rest. The geometry at the base stays
# anchored, including the fine painted lines which share the vane parameter.
def flex_keys(obj,*names):
    if not obj.data.shape_keys:obj.shape_key_add(name='Rest')
    keys=[obj.shape_key_add(name=name,from_mix=False) for name in names]
    for block in keys:block.slider_min=-1.0
    return keys

eyes=[]
for side in (-1,1):
    # The orbital patch slopes toward the bill. Seat the cornea in that plane.
    p=obj('Eye '+('L' if side<0 else 'R'),head,profile(456,145,side*.437)-pivot)
    eyes.append(p)
    e=Surface()
    normal=rest@V((side*.936,-.347,.064)).normalized()
    tangent=rest@V((side*.347,.936,0)).normalized()
    up=normal.cross(tangent)*side
    def eye_pos(u,v,d):
        return normal*d+tangent*(1.78*u)+up*(1.59*v+.253*u)
    def lid(t,v):
        a=v*2*pi; r=.098+.043*t
        co=eye_pos(r*cos(a),r*.911*sin(a),.060-.089*t+.015*sin(t*pi))
        return co,dye((.63,.58,.71),.54+.79*sin(pi*t))
    e.patch(5,40,lid,LAC,side<0,True)
    def iris(t,v):
        a=v*2*pi; r=.109*t
        co=eye_pos(r*cos(a),r*.933*sin(a),.052+.039*sqrt(1-.973*t*t))
        if t<.701: return co,(.35,.29,.48)
        return co,dye((1,.61,.39),1.04+.116*cos(17*a)+.059*cos(14*a)-.82*sin(a))
    e.patch(12,48,iris,lambda t,v: BLK if t<.71 else GLINT,side<0,True)
    def orbital(t,v):
        a=v*2*pi
        r=.108+.0045*cos(t*pi)
        co=eye_pos(r*cos(a),r*.933*sin(a),.058+.006*sin(t*pi))
        return co,dye((.56,.57,.62),.33+.33*max(0,-sin(a)))
    e.patch(4,44,orbital,INK,side>0,True)
    # A hooked line above the eye flows into the side of the crest.
    def brow(t,v):
        a=pi*(1.03-t)
        r=.113+.022*v*sin(pi*t)+.021*t**5
        co=eye_pos(r*cos(a)+.117*t**5,r*.916*sin(a)+.017*t**3,.064-.194*t**5)
        return co,.64+.78*t+.25*v
    e.patch(24,3,brow,GLINT,side<0)
    def line(t,v):
        a=pi*(1.05-t)
        r=.106+.011*v+.025*t**6
        co=eye_pos(r*cos(a)+.11*t**5,r*.915*sin(a)+.012*t**3,.068-.188*t**5)
        return co,.35
    e.patch(24,2,line,LAC,side<0)
    e.ball(eye_pos(-.031,.03,.086),.029,.028,.024,LIGHT,1.52,14,10)
    e.ball(eye_pos(.021,-.043,.084),.009,.009,.009,LIGHT,.82,10,8)
    e.finish('Iris  •  orbital ring',p)
s=Surface()
def bill(t,u):
    a=u*2*pi
    # Broader commissure feathers meet the bill along the dark gape line.
    x=476+129*t
    top=116-13.6*sin(pi*t)+21.7*t**2
    y=top+(1-cos(a))*.5*(38*(1-t)**1.18)*(1-.39*sin(t*pi))
    width=.192*(1-t)**1.33*(1-.65*sin(t*pi*.88))
    c=.51+.91*max(0,cos(a))**3+.19*sin(t*pi)
    return profile(x,y,width*sin(a))-pivot,dye((.69,.68,.94),c)
s.patch(34,28,bill,LAC,False,True)
for side in (-1,1):
    for ang,col,g,w in ((1.722,BLK,.13,.114),(.64,GLINT,.87,.105)):
        def edge(t,u):
            p,c=bill(.023+.962*t,side*(ang+w*(u-.5)*2*sin(t*pi))/(2*pi))
            return p+V((side*.001,0,0)),g*(.31+.69*sin(pi*t))
        s.patch(23,1,edge,col,side<0)
    def nostril(t,v):
        p,_=bill(.131+.124*t,side*(1.012+.139*(v-.5)*2*sin(t*pi))/(2*pi))
        return p+V((side*.002,0,0)),.38
    s.patch(8,3,nostril,BLK,side<0)
s.finish('Bill  •  nectar curve',head)
# Each vane has a curved shaft and two banks of barbs, with a narrow painted edge.
def vane(s,a,b,w,mat,shade=1,bow=.1,curve=.07,glint=True,tone=0,quill=None):
    a=V(a); b=V(b)
    axis=b-a
    across=V((-axis.y,axis.x,0)).normalized()
    tint=[((.50,.46,.56),(.92,.86,.97)),((.66,.44,.58),(.99,.76,.90)),((.42,.50,.72),(.55,.98,.99))][tone]
    if mat==RED: tint=((.39,.18,.53),(1,.8,.42))
    if mat==CAP: tint=((.20,.33,.80),(.9,1,.94))
    if mat==LEAF: tint=((.26,.58,.57),(.97,.95,.52))
    def sheet(t,u):
        v=u*2-1
        r=(.34+.71*sin(pi*(.09+t*.71))**.68)*max(.001,1-t**6)**.48
        if quill and quill[1]=='primary':
            r*=1-.41*smooth(.73,1.,t)
            if t>.70 and v>.48:r*=1-.054*sin(49*t+quill[0])
        side=across*(curve*sin(pi*t)+v*r*w*(1 if v>0 else .84))
        dz=bow*sin(pi*t)-abs(v)*w*.19*r-.077*v*r*w
        if quill and quill[1]=='primary':
            side+=across*(.227*t**4-.137*t*t)
            dz+=.11*t**4
        pos=a+axis*t+side+V((0,0,dz))
        g=shade*(.92-.26*v-.21*abs(v))*(.53+.44*t+.25*t**5)
        g+=.15*smooth(.72,.97,t)
        return pos,dye(mix(*tint,t),g)
    s.patch(21 if quill else 12,6,lambda t,u: sheet(1-(1-t)**1.46,u),mat)
    if quill is not None:
        # A long loaded stroke and a split tip. Let some of the dark base
        # show between marks, even when a feather is only a few pixels wide.
        index,kind=quill
        strength=(1.13,.93,.82,1.14,.92,1.06,.76,.89,1.03,.82)[index%10]
        shift=.066*cos(4.13*index)
        def blade(start,end,at,bend,width,value,pigment,thickness):
            def stroke(t,u):
                k=start+(end-start)*t
                taper=(.35+.69*sin(pi*t)**.64)*(1-.97*t**5)
                bristle=(2*u-1)*taper*width
                v=clamp(at+bend*t+bristle+shift*sin(pi*t))
                p,c=sheet(k,v)
                return p+V((0,0,thickness)),value*(.84+.27*t+.09*u)
            s.patch(8,2,stroke,pigment)
        # Nested petal markings follow each quill. The washed tips gather
        # into a broad arch across the open wing.
        def petal(from_,to,at,width,mat,g,depth):
            def tip(t,v):
                q=from_+(to-from_)*t
                center=at+.088*t-.05*sin(pi*t)
                p,_=sheet(q,center+width*(v-.5)*sin(pi*t)**.76)
                return p+V((0,0,depth)),g*(.84+.24*t+.076*v)
            s.patch(10,3,tip,mat)
        if kind=='primary':
            end=.84+.056*sin(.33*index)
            petal(.35,end,.414,.66,CAP,.89,.013)
            petal(.48,end-.048,.391,.365,GLINT,1.14,.018)
            petal(.52,end-.092,.375,.195,INK,.22,.024)
            blade(.18,.969,.39,-.184,.157,.957*strength,INK,.009)
            blade(.32+.05*sin(index),.897,.229,-.116,.062,1.23*strength,INK,.014)
            blade(.36,.94,.82,-.16,.12,.115,INK,.008)
            if index in (0,2,5):
                blade(.43+.067*(index%4),.836+.04*cos(index),.252,-.092,.042,.59*strength,GLINT,.015)
            blade(.53,.992,.35,-.11,.054,1.35*strength,INK,-.011)
            petal(.393,end,.431,.54,CAP,1.,-.014)
            petal(.53,end-.045,.426,.292,GLINT,1.21,-.02)
        elif kind=='tail':
            petal(.53,.972,.405,.51,CAP,.92*strength,.009)
            blade(.38,.973,.24,.12,.132,.95*strength,INK,.014)
            blade(.57,.925,.159,.021,.039,1.41*strength,INK,.017)
        else:
            petal(.71,.978,.362,.43,CAP,1.05,.013)
            petal(.818,.94,.355,.244,GLINT,1.14,.017)
            blade(.38,.964,.33,-.16,.141,.84*strength,INK,.014)
            blade(.49,.897,.227,-.066,.05,1.32*strength,INK,.017)
    if mat in (RED,INK,CAP):
        # Broad bristle shapes and broken accents on the scarf and wing
        # edges. Placing them in rest space carries them through the fold.
        count=5 if axis.length>1.5 else 3
        for j in range(count):
            start=brush.uniform(.06,.72)
            ln=brush.uniform(.15,min(.56,.998-start))
            axis_u=brush.uniform(.152,.856)
            width=brush.uniform(.066,.183)
            skew=brush.uniform(-.107,.107)
            lift=brush.uniform(.006,.014)
            g=brush.choice([.49,.67,.84,1.04,1.19])
            if mat==INK: g*=.72
            warm=mat==RED and j==0 and b.x<.75 and b.z>.17
            def stroke(t,u):
                off=(2*u-1)*width*(.48+.48*sin(t*pi)-.44*t**3)
                k=start+ln*t
                l=axis_u+off+skew*t
                p,c=sheet(k,clamp(l))
                return p+V((0,0,lift if bow>0 else -lift)),g*(.54+.42*t+.19*u)
            s.patch(5,2,stroke,GLINT if warm else mat)
    if glint:
        def stripe(t,u):
            f=.19+.77*t
            p,c=sheet(f,.39-.25*t+(.018+.025*t)*sin(pi*t)*(2*u-1))
            return p+V((0,0,.005)),dye(c,1.39)
        s.patch(6,1,stripe,mat)
        def rim(t,u):
            f=.44+.544*t
            p,c=sheet(f,.022+.064*u*sin(t*pi))
            return p+V((0,0,.006)),dye(c,1.45)
        s.patch(5,1,rim,mat)
        if mat in (INK,RED):
            for j in range(10):
                frac=.13+j*.071
                side=(-1)**j
                def line(t,u):
                    p,c=sheet(frac+t*.155,.485+side*(.447*t+.011*(u-.5)*sin(pi*t)))
                    return p+V((0,0,.003)),dye(c,1.27 if j%3==0 else .74)
                s.patch(3,1,line,mat)

# One continuous flight surface. Cut a small patch from each flank of the
# torso and extrude its perimeter along the span, sharing the actual vertices.
shoulder=V((.514,-.520,.214))
wrist=V((1.235,-.078,.015))
def mirror(p,side): return V((side*p.x,p.y,p.z))
def opening(index):
    i,j=divmod(index,76)
    return lo<=i<hi and (top<=j<low or 76-low<=j<76-top)
pairs=[(f,m) for i,(f,m) in enumerate(zip(torso.f,torso.m)) if i not in roots and not opening(i)]
torso.f,torso.m=map(list,zip(*pairs))
body_end=len(torso.v)
weights={}
folded={}
closed_basis=Euler((rad(-82),0,rad(90))).to_matrix().transposed()
def wing_vertex(p,side,c,load=None):
    x,y,z=p
    # Blend over the shoulder and carpus. Feathers on either side of a
    # joint share exactly the same weight field as the skin under them.
    if load is None:load=smooth(.025,.48,x)
    hand=smooth(.74,1.91,x)
    i=len(torso.v)
    weights[i]=(side,load,hand)
    torso.point(mirror(shoulder+p,side),c)
    along=-.563+.715*x+.15*y
    height=.409-.127*x-(.599-.087*x)*y
    out=.659+.049*min(y,1)-.064*(along+.257)**2-.051*along-.102*height-.216*z
    closed=closed_basis@(V((out,along,height))-shoulder)
    folded[i]=mirror(shoulder+p.lerp(closed,load),side)
    return i

socket_paint={}
def flight_surface(side):
    # Register the leading edge, trailing edge and both faces of the wing
    # with their own sections of the shoulder opening.
    loop=([(i,top) for i in range(lo,hi)]+[(hi,j) for j in range(top,low)]+
          [(i,low) for i in range(hi,lo,-1)]+[(lo,j) for j in range(low,top,-1)])
    ring=[i*76+(side*j)%76 for i,j in loop]
    opening_ring=ring
    sections=[ring]
    sockets=[mirror(V(torso.v[i]),side)-shoulder for i in ring]
    # Start nearly tangent to the breast, round the deltoid and flatten
    # towards the wrist. The first eight sections share the load of the hinge.
    stations=[.06*i for i in range(1,9)]+[.52+.1*i for i in range(20)]
    for x in stations:
        u=x/2.42
        start=-.127+.11*u
        end=(.568+.39*sin(u*pi*.85))*(1-.95*u**3.4)
        radius=.101*(1-.94*u)
        current=[]
        for k,origin in enumerate(sockets):
            angle=(k/len(loop)-1/6)*2*pi
            chord=.5+.5*sin(angle)
            y=start+(end-start)*chord
            z=.096-.058*u+.036*sin(chord*pi)-(.156-.088*u)*chord
            z+=radius*cos(angle)*(1.23-.76*chord)
            pt=V((x,y,z))
            if x<.42:
                t=x/.42
                pt=origin.lerp(pt,smooth(0,1,t))
                pt.x=origin.x+(x-origin.x*t)+.064*sin(pi*t)
                pt.y+=.088*sin(pi*t)*sin(angle)
                pt.z+=.092*sin(pi*t)*cos(angle)
            pigment=.45+.18*cos(angle)+.09*sin(x*3)
            load=smooth(0,.48,x)
            ix=wing_vertex(pt,side,(.85*pigment,.66*pigment,.84*pigment),load)
            current.append(ix)
            if x<.52:
                socket_paint[ix]=(opening_ring[k],x)
        for k in range(len(loop)):
            j=(k+1)%len(loop)
            face=(ring[k],current[k],current[j],ring[j])
            mat=RED if x<.51 else INK
            torso.face(face if side==1 else face[::-1],mat)
        ring=current
        sections.append(ring)
    torso.face(tuple(ring[::-1] if side==1 else ring),INK)

    # Tuck short contour feathers into the breast. Sample the bridge in
    # both poses so each tip follows the same bend as the skin underneath.
    def point_at(r,k,pose):
        row=int(r)
        col=math.floor(k)
        a,b=col%len(loop),(col+1)%len(loop)
        def along(ids):
            left,right=ids[a],ids[b]
            p=V(pose.get(left,torso.v[left]))
            q=V(pose.get(right,torso.v[right]))
            return p.lerp(q,k-col)
        return along(sections[row]).lerp(along(sections[row+1]),r-row)
    def tuft_vertex(r,k,lift,amount):
        pts=[]
        for pose in ({},folded):
            origin=point_at(r,k,pose)
            axis=point_at(r+.05,k,pose)-point_at(r-.05,k,pose)
            across=point_at(r,k+.1,pose)-point_at(r,k-.1,pose)
            pts.append(origin+axis.cross(across).normalized()*side*lift)
        ix=len(torso.v)
        torso.point(pts[0],amount)
        folded[ix]=pts[1]
        weights[ix]=(side,smooth(0,8,r),0)
        return ix
    tufts=random.Random(139)
    for j in range(148):
        base=tufts.uniform(24,53)
        t0=tufts.uniform(.08,3.24)
        length=tufts.uniform(1.63,3.48)
        width=tufts.uniform(.26,1.18)
        slant=tufts.uniform(-3.56,-.72)
        shade=tufts.uniform(.18,.83)
        if j%6==0:
            width*=.38
            shade+=.20
        first=len(torso.v)
        for a in range(6):
            t=a/5
            r=t0+t*length
            for b in (-1,0,1):
                k=base+t*slant+b*width*(.51+.63*sin(t*pi)-.49*t*t)
                amt=shade*(.75+.41*t-.12*b)
                tuft_vertex(r,k,.006+.012*t+.005*(1-abs(b)),amt)
        for a in range(5):
            for b in range(2):
                i=first+a*3+b
                f=(i,i+3,i+4,i+1)
                torso.face(f if side==1 else f[::-1],RED)

# Feather rows sit on the wing skin. Their tips keep separate silhouettes.
a=Surface(); h=Surface()
# Swept primaries and shorter, rounded secondaries.
for j in range(10):
    t=j/9
    x=3.293-.857*t-1.88*t*t+.04*sin(j*2.3)
    y=-.119+2.63*t-.726*t*t
    vane(h,(.025+.21*t,.04+.33*t,.026-.09*t),(x,y,-.135-.032*j+.13*t*t),.183+.042*t,INK,.91-.23*t,.175,.147,True,j%3,(j,'primary'))
for j in range(8):
    t=j/7
    vane(a,(1.19-1.06*t,.066,.026-.02*t),(1.77-1.67*t,1.57-.57*t**2,-.30+.09*t),.222,INK,.71+.16*t,.078,-.025,True,j%2,(j,'secondary'))
# Broad leading edges. Short overlapping coverts break up the silhouettes.
vane(a,(.328,.122,.067),(1.46,-.012,.036),.24,INK,1.13,.1,-.082)
vane(h,(-.14,-.048,.021),(1.78,.005,.014),.235,INK,.94,.106,-.045)
for j in range(8):
    t=j/7
    vane(h,(.012,.043+t*.069,.127),(1.46-1.25*t**1.48,.234+.97*t-.12*t*t,.189-.21*t),.174,INK,rng.uniform(.79,1.21),.079,.032,True,2 if j<4 else 0)
for j in range(8):
    t=j/7
    vane(a,(1.12-1.11*t,-.025,.128),(1.511-1.336*t,1.082-.19*t,-.006+.033*t),.216, INK,rng.uniform(.79,1.13),.111,.036,True,j%3)
for j in range(9):
    t=j/8
    vane(a,(1.12-1.13*t,-.133,.115),(1.438-1.264*t,.56+.145*t,.151-.047*t),.162,RED if j>=4 else INK,1.18,.113,.027,True,2)
for j in range(6):
    t=j/5
    vane(a,(-.138,.17*t,.154),(.97-.642*t,.014+.5*t,.238-.014*t),.183,RED,1.18,.092,-.028)
for j in range(5):
    t=j/4
    vane(h,(.083,-.07,.149),(1.063-.67*t,.084+.56*t,.217-.048*t),.142,INK,1.24,.055,.035,True,2)
# Underwing coverts follow the camber, concealing the change from shoulder
# to wrist even when the wing is seen from below or folded at rest.
under=Surface()
for j in range(11):
    t=j/10
    vane(under,(-.104+1.36*t,.027,.023),
        (.19+1.59*t,.608+.475*t,-.15-.046*t),
        .185,RED if j<4 else INK,.86+.10*cos(j),-.091,.029,False,j%3)
for j in range(8):
    t=j/7
    vane(under,(1.17+.09*t,.045,-.005),
        (2.56-.63*t,.039+.977*t,-.02-.18*t),
        .139,INK,.77+.14*cos(j),-.062,.02,False,j%3)
for j in range(8):
    t=j/7
    vane(under,(-.125+1.16*t,-.111,.042),
        (.306+1.153*t,.332+.196*t,-.132),
        .161,RED if j<4 else INK,.928,-.083,.024,False,j%2)
# Short coverts curl over the leading edge into the underwing.
# Their bases sit inside the rounded shoulder.
for j in range(6):
    t=j/5
    vane(under,(.028,-.07+.246*t,.107-.192*t),
         (.802-.336*t,-.115+.822*t,.061-.22*t),
         .178-.024*t,RED,1.12,-.117,.012)
for side in (1,-1):
    flight_surface(side)
    for sheet,offset in [(a,V((0,0,0))),(h,wrist),(under,V((0,0,0)))]:
        first=len(torso.v)
        for i,v in enumerate(sheet.v):
            wing_vertex(V(v)+offset,side,sheet.c[4*i:4*i+3])
        for f,m in zip(sheet.f,sheet.m):
            torso.face(tuple(first+i for i in (f if side==1 else f[::-1])),m)

# Drop the unreferenced points inside the shoulder and crown openings.
used=sorted({v for face in torso.f for v in face})
idx={v:i for i,v in enumerate(used)}
cheek={idx[i] for i in cheek}
socket_paint={idx[i]:(idx[root],d) for i,(root,d) in socket_paint.items()}
plumes={idx[i]:data for i,data in plumes.items()}
down=[down[i] for i in used if i<len(down)]
torso.v=[torso.v[i] for i in used]
torso.c=[x for i in used for x in torso.c[i*4:i*4+4]]
torso.f=[tuple(idx[i] for i in f) for f in torso.f]
body=torso.finish('Plumage  •  body and wings',root)
body.shape_key_add(name='Spread')
tucked=body.shape_key_add(name='Closed')
for i,v in folded.items():tucked.data[idx[i]].co=v


# Only the free ends move. The skinned shoulder and feather bases have
# zero displacement in both keys, even as the wing folds.
wing_lift,wing_cross=flex_keys(body,'Updraft','Crosswind')
for i,original in enumerate(used):
    if original in wisps or i in plumes:
        if i in plumes:
            t,r,j=plumes[i]
            u,a=r*22/128,j*2*pi/76
            flex=smooth(.5,1,t)**2
        else:
            u,a=down[i]
            flex=wisps[original]
        tip=flex*smooth(2,5,u)
        normal=normals[round(u*6),round(a*14)%88]
        wing_lift.data[i].co+=tip*(.024*normal+V((0,.018,.012)))
        wing_cross.data[i].co+=tip*V((.035,.006,.017*sin(a)))
    elif original>=body_end:
        x,y,z=torso.v[i]
        # The long primaries bend more at the tip than the short coverts.
        lag=smooth(1.45,4.6,abs(x)+.38*y)**1.8
        side=1 if x>0 else -1
        wing_lift.data[i].co+=lag*V((-.036*side,.096,.482-.11*y))
        wing_cross.data[i].co+=lag*V((.064,.18*side,-.258*side))

rigdata=bpy.data.armatures.new('Flight skeleton')
rig=obj('Flight rig',root,data=rigdata)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode=opt(bpy.ops.object.mode_set,'mode','EDIT'))
def bone(name,origin,parent=None):
    b=rigdata.edit_bones.new(name)
    b.head=origin
    b.tail=origin+V((0,.4,0))
    b.parent=parent
    return b
chest=bone('Chest',V((0,0,0)))
bone('Skull',pivot,chest)
for side,suffix in [(1,'R'),(-1,'L')]:
    arm=bone('Humerus '+suffix,mirror(shoulder,side),chest)
    bone('Wrist '+suffix,mirror(shoulder+wrist,side),arm)
bpy.ops.object.mode_set(mode=opt(bpy.ops.object.mode_set,'mode','OBJECT'))
for b in rig.pose.bones:
    b.rotation_mode=enum(b,'rotation_mode','XYZ')
    body.vertex_groups.new(name=b.name)
bins={}
def bind(name,i,portion):
    w=round(portion*100)
    if w:bins.setdefault((name,w),[]).append(i)
for i,original in enumerate(used):
    if original<body_end:
        h=(rest.transposed()@V(torso.v[i])).z
        t=smooth(.50,1.29,h)
        bind('Chest',i,1-t)
        bind('Skull',i,t)
    else:
        side,load,hand=weights[original]
        suffix='R' if side>0 else 'L'
        bind('Chest',i,1-load)
        bind('Humerus '+suffix,i,load-hand)
        bind('Wrist '+suffix,i,hand)
for (name,w),ids in bins.items():
    body.vertex_groups[name].add(ids,w*.01,'REPLACE')
body.parent=rig
mod=body.modifiers.new('Flight',type=enum(bpy.types.Modifier,'type','ARMATURE'))
mod.object=rig
neck=rig.pose.bones['Skull']
wings=[(side,rig.pose.bones['Humerus '+suffix],rig.pose.bones['Wrist '+suffix]) for side,suffix in ((1,'R'),(-1,'L'))]


def fan_keys(obj,j,length):
    up,side=flex_keys(obj,'Updraft','Crosswind')
    for i,point in enumerate(obj.data.vertices):
        x,y,z=point.co
        tip=smooth(.08,1,y/length)**1.7
        up.data[i].co+=tip*V((.017*j,.027,.13*length))
        side.data[i].co+=tip*V((.146*length,-.053*x,-.26*x))
    return up,side
fan_wind=[]

rudders=[]
# A short, graduated fan. Each overlap falls toward the outside so the
# feather along the spine stays uppermost when the bird brakes.
for j in range(-4,5):
    r=obj('Rectrix %02d'%(j+5),tail)
    rudders.append((j,r))
    s=Surface()
    t=abs(j)/4
    length=2.22-.49*t**1.42
    vane(s,(.038*j,0,.067-.042*abs(j)),(.114*j,length,-.063-.184*t),.224-.045*t,INK,1.08-.22*t,.093,-.014*j,True,2 if j%2==0 else 1,(j+4,'tail'))
    obj_tail=s.finish('Tail feather %02d'%(j+5),r)
    fan_wind.append((j,fan_keys(obj_tail,j,length)))
s=Surface()
for j in range(-3,4):
    vane(s,(.08*j,-.398,.245),(.117*j,.932-.16*abs(j),.063-.024*abs(j)),.168,INK,1.35,.07,0,True,2)
fringe=s.finish('Rump  •  teal fringe',tail)
fan_wind.append((0,fan_keys(fringe,0,.932)))

# Tarsus to a cylindrical twig. The two forward toes and hallux wrap around the bark.
legs=[]
for side in [-1,1]:
    leg=obj('06   Tarsus '+str(side),root,(.213*side,.655,-.538))
    foot=obj('07   Claws '+str(side),leg,(0,-.245,-.584))
    legs.append((leg,foot))
    s=Surface()
    s.tube([(0,0,0),(0,-.09,-.217),(0,-.232,-.545),(0,-.245,-.59)],[.096,.054,.037,.041],LAC,1.5)
    s.finish('Ankle',leg)
    s=Surface()
    for j in (-1,0,1):
        s.tube([(0,0,0),(.051*j,-.098,.005),(.077*j,-.17,-.065),(.085*j,-.155,-.16),(.079*j,-.122,-.2)],[.035,.027,.021,.015,.002],LAC,1.51)
    s.tube([(0,0,0),(0,.127,-.01),(0,.162,-.10),(0,.123,-.194)],[.037,.025,.015,.001],LAC,1.64)
    s.finish('Grasp',foot)

# Decorative perch, kept in its own collection so it never enters the bird GLB.
perch=obj('Tamarind  •  demonstration perch',coll=studio)
perch.scale=base.scale
s=Surface()
wood=paint("Bark",'6F4A37')
bark=paint("Lichen",'CFAB72')
def twig(points,radii,n=10):
    pts=list(map(V,points))
    q=Surface()
    for i in range(len(pts)-1):
        a,b=pts[i],pts[i+1]
        for k in range(n):
            t=k/n
            p=a.lerp(b,t)
            r=radii[i]*(1-t)+radii[i+1]*t
            q.v.append(p)
            q.c.append(r*rng.uniform(.964,1.04))
    q.v.append(pts[-1]);q.c.append(radii[-1])
    s.tube(q.v,q.c,wood,1,18)
    for j in range(n*23):
        v=rng.uniform(0,2*pi)
        i=rng.randint(0,len(q.v)-3)
        k=1+rng.randrange(3)
        ids=range(i,min(i+k+1,len(q.v)))
        c=[q.v[l]+q.c[l]*V((0,sin(v),cos(v))) for l in ids]
        r=rng.uniform(.003,.014)
        s.tube(c,[.001]+[r]*(len(c)-2)+[.001],bark if j%4==0 else BR,rng.uniform(.31,1.31),4)
twig([(-11,5,-3.2),(-6,2.5,-1.75),(-3,1.4,-.55),(-1.14,.145,-.102),(-.4,0,-.016),(.39,0,0),(1.27,-.143,.055),(2.4,-1.03,.13),(3.28,-1.28,.39),(4.37,-2.71,.545),(5.36,-3.13,.74)],[.55,.335,.22,.171,.156,.145,.117,.082,.057,.032,.004])
twig([(2.363,-1.03,.121),(2.88,-1.61,.016),(3.41,-2.19,.15)],[.061,.039,.002],4)
for j in range(11):
    t=j/10
    x=2.67+2.19*t
    y=-1.02-1.912*t
    z=.147+.52*t
    a=(x,y,z)
    b=(x+rng.uniform(-.081,.512),y+(.66 if j%2 else -.83),z+(.42 if j%2 else -.48)+.28*cos(j*4))
    vane(s,a,b,.213,LEAF,rng.uniform(.81,1.42),.153,.095)
s.finish('Tamarind leaves',perch,studio)
def ease(a,b,x):
    t=clamp((x-a)/(b-a))
    return t*t*(3-2*t)
def span(t,a,b,c,d): return ease(a,b,t)*(1-ease(c,d,t))
def key(ob,k,v):
    setattr(ob,k,v)
    ob.keyframe_insert(data_path=k,frame=frame)
def rotate(ob,x=0,y=0,z=0):
    key(ob,'rotation_euler',(rad(x),rad(y),rad(z)))
def rotate_wing(bone,side,x,y,z):
    # Reflected local angles keep both bones in a right-handed rest frame.
    rotate(bone,x,y*side,z*side)
# A drawn wingbeat in twelfths. Hold the high silhouette, let the elbow
# lead the push, then fold the wrist back until it catches up at the top.
# Columns: lift, shoulder sweep, twist, wrist lift, wrist sweep, twist,
# vertical recoil. The last key wraps into the first.
poses=[
    (58,  7,  5, -2,   2,  -3, -.4),
    (56,  4,  3,  1,   1,  -4, -.7),
    (39, -3, -3, 16,  -3, -10, -.9),
    ( 7,-12,-13, 25,  -4, -19, -.6),
    (-26,-14,-21, 18, -2, -22,  .4),
    (-43, -6,-27,  1,  4, -13, 1.0),
    (-42,  3,-24, -8,  9,  -4,  .9),
    (-29, 14,-16,-19, 20,   9,  .7),
    ( -4, 23, -5,-33, 35,  21,  .4),
    ( 27, 27,  5,-38, 38,  23,  .2),
    ( 48, 22, 11,-25, 26,  15,  .0),
    ( 56, 12,  8, -9, 10,   6, -.2),
]
def beat(t):
    # One second is a complete hover phrase. The final beat hangs a
    # little longer before the next group begins.
    f=(t%1)*60
    times=(0,12,23,34,46,60)
    i=next(i for i in range(5) if f<times[i+1])
    return i+(f-times[i])/(times[i+1]-times[i])
def stroke(phase):
    p=(phase%1)*len(poses)
    i=int(p)
    return mix(poses[i],poses[(i+1)%len(poses)],p-i)
for name,f in [('Hover',0),('Sight',60),('Bank',94),('Flare',144),('Touch',190),('Fold',207),('Head tilt',218),('Double blink',243),('Tail flick',271),('Leap',292),('Climb',309),('Recover',342)]:
    sc.timeline_markers.new(name,frame=f)
for frame in range(361):
    t=frame/60
    phase=beat(t)
    recoil=stroke(phase)[6]
    glide=span(t,1.787,1.949,2.171,2.32)
    flight=span(t,1.025,1.51,2.33,2.73)
    bank=span(t,1.34,1.87,1.95,2.51)
    anticipate=span(t,1.01,1.235,1.46,1.925)
    brake=span(t,2.27,2.78,3.01,3.28)
    fold=span(t,3.10,3.37,4.784,5.039)
    sit=span(t,2.834,3.167,4.88,5.26)
    compress=span(t,3.12,3.23,3.24,3.46)+span(t,4.607,4.82,4.834,4.983)
    leap=span(t,4.797,5.04,5.11,5.57)
    look=span(t,3.46,3.608,4.13,4.276)
    tilt=span(t,3.56,3.721,4.174,4.353)+.24*span(t,3.602,3.70,3.71,3.84)
    peek=span(t,4.245,4.36,4.57,4.765)
    hop=span(t,3.427,3.601,3.65,3.91)
    flick=span(t,3.61,3.71,3.73,3.94)+.78*span(t,4.34,4.47,4.5,4.71)
    nod=span(t,3.95,4.062,4.1,4.24)+.45*span(t,4.137,4.2,4.21,4.34)
    blink=max(span(t,a,a+.041,a+.067,a+.135) for a in (.627,2.89,3.27,3.99,4.15,5.259))
    oscillate=sin(2*pi*t)
    bob=.094*oscillate+.047*recoil*(1-glide)
    pitch=-22+19*flight-21*brake-14*sit+10*compress-11*leap-(1-sit)*1.36*recoil*(1-glide)-5*hop+4*nod
    roll=-34*bank+7*span(t,2.23,2.57,2.67,2.94)
    yaw=14*bank+6*anticipate
    rotate(root,pitch,roll,yaw)
    # Once the claws meet bark, compute the body position from the planted feet.
    peg=V((0,-.391,-1.797))
    anchor=peg+V((0,0,.146))-Euler((rad(pitch),0,0)).to_matrix()@V((0,.41,-1.122))
    fly=V((.28*bank,.064*oscillate-.41*flight+.15*brake,.14+bob-.29*bank+.264*leap+.11*brake))
    key(root,'location',fly.lerp(anchor,sit))
    rotate(head,-36-pitch*.964+7.4+1.42*oscillate-6*brake-7*look+4*compress+8*nod-5*peek,
           -.76*roll-19*tilt+9*peek,21*anticipate+9*bank+37*look-22*peek+1.4*oscillate)
    key(neck,'rotation_euler',head.rotation_euler)
    for e in eyes: key(e,'scale',(1,1,1-blink*.95))
    for side,arm,hand in wings:
        lift,sweep,twist,tip,trail,twirl,_=stroke(phase+.046*side*bank)
        power=(1-glide)*(1-.24*flight+.067*brake)*(1+side*.12*bank)
        high=10+7*brake+(lift-10)*power
        turn=-8-16*brake+(twist+8)*power
        reach=7+15*flight+(sweep-7)*power+side*bank*10
        rotate_wing(arm,side,turn*(1-fold)-82*fold,-high*(1-fold),reach*(1-fold)+90*fold)
        rotate_wing(hand,side,twirl*power*(1-fold),-tip*power*(1-fold),(trail*power+7*flight)*(1-fold))
    tucked.value=ease(.25,1,fold)
    tucked.keyframe_insert(data_path='value',frame=frame)
    rotate(tail,-9+7*flight-24*brake+9*sit-8*leap+3.3*stroke(phase-.18)[6]*(1-sit)*(1-glide)+19*flick-6*nod,.23*roll,-12*bank+6*look-9*peek)
    # The crown and surrounding feathers share one current.
    breeze=2*pi*t/6
    draft=.57*sin(5*breeze)+.26*sin(9*breeze-.42)+.15*sin(17*breeze)
    cross=.55*sin(3*breeze)+.24*sin(11*breeze-.48)-.42*bank
    key(wing_lift,'value',(.43*draft+.51*sin(phase*2*pi)*(1-glide))*(1-.92*fold))
    key(wing_cross,'value',cross*(1-.94*fold))
    for j,(up,side) in fan_wind:
        lag=.63+abs(j)*.12
        key(up,'value',.53*sin(5*breeze-lag)+.19*sin(11*breeze-2*lag)+.26*flick)
        key(side,'value',.47*sin(3*breeze-lag)+.27*sin(11*breeze-lag)-.21*bank)
    for j,r in rudders:
        wave=.98*sin(2*pi*t-.36*abs(j))
        rotate(r,wave,.51*j*wave,-j*(1.78-.91*flight+6.7*brake-1.25*sit+1.24*leap+.34*oscillate*(1-sit)+2.9*flick))
    deployed=span(t,2.68,3.098,4.987,5.286)
    for leg,foot in legs:
        key(leg,'location',(leg.location.x,.655-.23*(1-deployed),-.538+.26*(1-deployed)))
        rotate(leg,94*(1-deployed))
        rotate(foot,-65*(1-deployed)-pitch*deployed)
    twig=span(t,2.59,3.098,5.009,5.485)
    key(perch,'location',(peg+V((0,0,-10*(1-twig))))*.0125)

def aim(o,pt): o.rotation_euler=(V(pt)-o.location).to_track_quat('-Z','Y').to_euler()
camdata=bpy.data.cameras.new('Sunbird portrait')
camera=obj('Portrait',loc=(.166,-.076,.045),data=camdata,coll=studio)
camdata.lens=39
camdata.clip_start=.0008
aim(camera,(0,.0005,.004))
sc.camera=camera
for label,pos,power,color,size in [
    ('Sun',(.034,-.076,.113),.432,(1,.765,.535),.053),
    ('Sky',(.079,.058,.052),.143,(.46,.73,1),.079),
    ('Edge',(-.068,.054,.061),.57,(1,.66,.36),.054),
    ('Water',(.04,-.044,-.054),.037,(.46,.75,.91),.08)]:
    data=bpy.data.lights.new(label,type=opt(bpy.ops.object.light_add,'type','AREA'))
    data.energy=power; data.color=color; data.size=size
    l=obj(label,loc=pos,data=data,coll=studio)
    aim(l,(0,0,0))
# Distant canopy. Vary hue, depth and leaf size to produce optical bokeh.
sc.render.engine=next(k.bl_idname for k in bpy.types.RenderEngine.__subclasses__() if 'Cycles' in k.__name__)
sc.cycles.samples=24
sc.cycles.preview_samples=10
sc.cycles.use_denoising=True
# Match the project studio. Keep the original paint packed in the blend
# so no external file is needed when opening the character.
sc.view_settings.view_transform='Standard'
camdata.dof.use_dof=False
canvas=bpy.data.images.load(str(D.parent/'pink-tree'/'textures'/'Studio.png'))
canvas.pack()
bg=bpy.data.materials.new('Water garden • studio')
bg.use_nodes=True
tree=bg.node_tree
tree.nodes.clear()
out=tree.nodes.new('ShaderNodeOutputMaterial')
em=tree.nodes.new('ShaderNodeEmission')
tex=tree.nodes.new('ShaderNodeTexImage')
tex.image=canvas
tex.location=(-320,0)
em.location=(0,0)
out.location=(220,0)
tree.links.new(tex.outputs[0],em.inputs['Color'])
tree.links.new(em.outputs[0],out.inputs['Surface'])
mats[bg.name]=bg
s=Surface()
s.patch(1,1,lambda t,u: (((t-.5)*1.61,(u-.5)*1.2,-1.4),1),bg.name)
canopy=s.finish('Painted sweep',camera,studio)
uv=canopy.data.uv_layers.new(name='Canvas')
for loop in canopy.data.loops:
    v=loop.vertex_index
    uv.data[loop.index].uv=(v//2,.102+(v%2)*.821)
canopy.visible_shadow=False
canopy.visible_diffuse=False
canopy.visible_glossy=False
canopy.visible_transmission=False
canopy.visible_volume_scatter=False
canopy.hide_select=True
canopy.hide_set(True)
# Store the palette in one place. Drivers update the rendered and viewport tones.
for name in (CAP,RED,VIO,SUN,INK):
    mat=mats[name]
    base[name]=list(mat.diffuse_color[:3])
    base.id_properties_ui(name).update(min=0.,max=1.,subtype='COLOR',default=list(mat.diffuse_color[:3]))
    mix=next(n for n in mat.node_tree.nodes if n.type=='MIX_RGB')
    for j in range(3):
        for owner,prop in ((mix.inputs[1],'default_value'),(mat,'diffuse_color')):
            fcu=owner.driver_add(prop,j)
            dr=fcu.driver
            var=dr.variables.new();var.name='pigment'
            var.targets[0].id=base
            var.targets[0].data_path='["%s"][%d]'%(name,j)
            dr.type=enum(dr,'type','AVERAGE')
bpy.context.view_layer.objects.active=base
rig.select_set(False)
base.select_set(True)

sc.frame_set(0)
bpy.context.view_layer.update()
for area in bpy.context.screen.areas if bpy.context.screen else []:
    if area.type!='VIEW_3D': continue
    space=area.spaces.active
    space.clip_start=.0006
    space.overlay.show_overlays=False
    space.shading.color_type=enum(space.shading,'color_type','MATERIAL')
    space.region_3d.view_distance=.132
    space.region_3d.view_location=(0,0,0)
    space.region_3d.view_rotation=camera.rotation_euler.to_quaternion()
    space.region_3d.view_perspective=enum(space.region_3d,'view_perspective','CAMERA')
# A library write includes only the generated scene and its dependencies.
(D/'.work').mkdir(exist_ok=True)
bpy.data.libraries.write(str(D/'.work'/'Sunbird-library.blend'),{sc},fake_user=True,compress=True)
print('Sunbird ready:', len(bird.objects), 'objects',sum(len(o.data.polygons) for o in bird.objects if o.type=='MESH'),'faces')
