"""The flooded gallery • Blender 5.3. Coordinates in metres, y up in the game."""
import bpy
import sys
from math import sin, cos, tau, pi
from mathutils import Vector
from pathlib import Path
from random import Random

here = Path(__file__).resolve().parent
blend = here / 'Cavern.blend'
glb = here.parents[3] / 'web/models/sets/cavern.glb'
rng = Random(813)
rand = rng.uniform
jade, water, iron = 0x36736e, 0x558f87, 0x182d38
stone, slate, clay = 0x395462, 0x223b48, 0x924831
gold, amber, honey, patina = 0xe49b4d, 0xb56c3a, 0xffdd8c, 0x377979
moss = [0x367160, 0x326e63, 0x579573, 0x77995d]

# Build washes in display space. Vary the side planes of a carving and let
# the lamp and river both tint the high points. No textures at runtime.
class Plate:
    def __init__(self, name):
        self.name = name
        self.v, self.f, self.colors = [], [], []

    def dot(self, p, paint, value=1):
        x,y,z = p
        self.v.append((x,-z,y))
        light = 1/(1+(abs(x)-3.25)**2+(y-1.9)**2+min((z-i)**2 for i in [4,16,29,35]))
        river = max(0, 1-.62*y) * (.73+.27*sin(x*6+z*4))
        self.colors.append(tuple(min(1,max(0,(paint>>shift & 255)*value/255+add))
                                 for shift,add in [(16,.42*light),(8,.13*light+.12*river),(0,.09*river)])+(1.,))
        return len(self.v)-1

    def surface(self, rows, dye, closed=True):
        last = None
        for row in rows:
            line = [self.dot(p,dye,k) for p,k in row]
            if last:
                for i in range(len(line) if closed else len(line)-1):
                    j=(i+1)%len(line)
                    self.f.append((last[i],last[j],line[j],line[i]))
            last=line

    def shaft(self, start, end, r, tip, dye, n=6):
        a,b = Vector(start),Vector(end)
        axis=(b-a).normalized()
        u=axis.orthogonal().normalized()
        v=u.cross(axis)
        angles=[tau*i/n for i in range(n)]
        self.surface([[(p+rad*(u*cos(t)+v*sin(t)),k+.23*sin(t)) for t in angles]
                      for p,rad,k in [(a,r,.76),(b,tip,1.05)]],dye)

    def turned(self,x,z,profile,dye,n=40):
        self.surface([[((x+r*sin(i*tau/n),y,z-r*cos(i*tau/n)),
                        k*(.86+.16*cos(i*tau/n)+.06*sin(12*i*tau/n))) for i in range(n)]
                      for r,y,k in profile],dye)

    def leaf(self,a,b,side,lift,dye):
        a,b,side=Vector(a),Vector(b),Vector(side)
        mid=a.lerp(b,.44)
        points=[a,mid+side,b,mid-side,mid+Vector(lift)]
        v=[self.dot(p,dye,k) for p,k in zip(points,[.64,.78,1.16,.94,1.27])]
        for i in range(4):
            self.f.append((v[i],v[(i+1)%4],v[4]))

    def save(self):
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v,[],self.f)
        mesh.update()
        ink=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
        for d,c in zip(ink.data,self.colors):
            d.color_srgb=c
        mesh.materials.append(paint)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name,mesh))

def wall():
    # Recessed chariot-wheel relief, behind the bell cage. The two angled
    # courses either side catch light from the last pair of lamps.
    a=Plate('Wheel of the sun • river shrine')
    for i in range(7):
        for j in range(11):
            x=(j-5)*1.035+(i%2)*.51
            y=.34+i*.86
            z=38.16+rand(-.06,.055)
            a.surface([[((x+dx*r,y+.415+dy*r*.82,z+depth),value+dy*.28)
                        for dx,dy in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                       for r,depth,value in [(.52,.3,.5),(.51,0,.93),(.425,-.06,.86),(.001,-.062,.83)]],
                      rng.choice([stone,slate,0x324957]))
    def circle(r,z,t):
        return (r*sin(t),3.12+r*cos(t),z)
    for r,w,z,dye in [(2.52,.185,38.06,stone),(2.32,.065,38,amber),(1.96,.09,37.99,jade),
                      (1.82,.037,37.98,amber),(.73,.11,37.96,gold),(.48,.46,37.93,clay)]:
        a.surface([[(circle(r-w*k,z+offset,i*tau/80),v+.09*cos(tau*i/80)) for i in range(80)]
                   for k,offset,v in [(-1,.07,.53),(0,-.075,1.06),(1,.014,.68)]],dye)
    for i in range(32):
        t=i*tau/32
        for low,high,w,dye in [(1.96,2.32,.09,gold if i%4==0 else patina),(.68,1.8,.09,clay if i%2 else amber)]:
            a.leaf(circle(low,37.985,t),circle(high,37.99,t),
                   (cos(t)*w,-sin(t)*w,0),(0,0,-.12),dye)
    for i in range(12):
        t=i*tau/12
        a.leaf(circle(.02,37.9,t),circle(.56,37.88,t),
               (cos(t)*.07,-sin(t)*.07,0),(0,0,-.12),honey)
    a.save()

def cloister():
    a=Plate('Carved capitals • lamplight')
    for z in [4,16,29,35]:
        for side in [-1,1]:
            x=3.74*side
            for radius,base,h in [(.43,1.1,.49),(.437,4.45,.5),(.62,5.14,.44)]:
                a.turned(x,z,[(.37,base,.61),(radius,base+.04,1.2),(radius*.94,base+.08,.93),
                              (radius*.90,base+h-.08,.81),(radius,base+h,1.12)],slate,16)
                for i in range(16):
                    t=tau*i/16
                    a.leaf((x+radius*sin(t),base+.05,z+radius*cos(t)),
                           (x+radius*sin(t),base+h,z+radius*cos(t)),
                           (.15*radius*cos(t),0,-.15*radius*sin(t)),
                           (.05*sin(t),0,.05*cos(t)),amber if i%4==0 else jade)
            for i in range(8):
                t=tau*(i+.5)/8
                a.leaf((x+.393*sin(t),1.58,z+.393*cos(t)),(x+.363*sin(t),4.5,z+.363*cos(t)),
                       (.1*cos(t),0,-.1*sin(t)),(.034*sin(t),0,.034*cos(t)),stone)
    a.save()
    a=Plate('Waterline • wet basalt')
    for sign in [-1,1]:
        for i in range(85):
            z=rand(-4.3,38)
            x=sign*rand(5.18,5.82)
            y=rand(1.2,5.99)
            a.turned(x,z,[(.56,-.03,.62),(.61,.25,1.35),(.53,.47,.84),
                          (.55,y*.69,.87),(.46,y*.95,1.04),(.01,y,1.28)],
                     rng.choice([slate,stone,iron,jade,0x1e4450]),6)
            for j in range(6):
                h=rand(.08,.79)
                a.leaf((x-.65*sign,h,z),(x-.67*sign,h+.04,z+rand(.08,.54)),
                       (0,rand(.007,.04),0),(-.03*sign,.002,0),water)
    a.save()

def open_water():
    a=Plate('Beyond the roots • mist at daybreak')
    # Low bands of headland converge on a narrow strip of open river.
    for layer in range(3):
        for sign in [-1,1]:
            z=-5.1+.095*layer
            color=[0x77bcac,0x478e88,0x245961][layer]
            bank=[]
            for i in range(50):
                x=i*.14+layer*.52+.16
                h=(.47+sin(x*3.1+layer)*.14+rand(-.07,.13))*x*(1.26-layer*.25)
                bank.append([((sign*x,y,z),v) for y,v in
                             [(0,.85),(.31*h,.93),(.81*h,1.07),(h,1.24)]])
            a.surface(bank,color,False)
            for j in range(32):
                x=rand(.32+layer*.64,5)*sign
                y=rand(.025,.44)
                a.leaf((x,y,z+.02),(x+rand(.08,.5)*sign,y,z+.02),(0,.018,0),(0,0,.015),color)
    a.save()
    a=Plate('Roots • creeping figs')
    for i in range(82):
        side=rng.choice([-1,1])
        portal=i<24
        z=rand(-4.88,-4.25) if portal else rand(-2,37)
        x=side*(rand(1.4,5.4) if portal else rand(4.5,5.42))
        lo=(6.84-abs(x)*1.13 if portal else rand(.72,4.56))
        height=rand(6.3,7.1)
        p=(x,height,z)
        for j in range(1,8):
            s=j/7
            r=(1-s)**2
            q=(x+side*.33*sin(4*s+i), height*(1-s)+lo*s, z+.29*cos(5*s+i))
            a.shaft(p,q,.14*r+.026,.11*r+.008,iron if portal else slate,4)
            for sign in [-1,1]:
                w=rand(.11,.43)
                end=(q[0]+w*sign,q[1]-rand(.12,.34),q[2]+w*.67)
                a.leaf(q,end,(w*.17*sign,w*.2,-w*.24),(0,w*.15,w*.28),rng.choice(moss))
            p=q
    a.save()

def cage(x,z,r,title):
    a=Plate(title)
    # Leave the working silk latch, moving screen and the keeper's perch clear.
    for y in [.9,2.16]:
        a.turned(x,z,[(r+.03,y-.023,.83),(r+.038,y,1.05),(r+.033,y+.044,.59)],clay,64)
        for i in range(64):
            t=tau*i/64
            dx,dz=sin(t),-cos(t)
            xx,zz=x+dx*(r+.037),z+dz*(r+.037)
            a.leaf((xx,y-.02,zz),(xx,y+.04,zz),(.023*dz,0,-.023*dx),
                   (.01*dx,0,.01*dz),honey if i%2 else patina)
    for i in range(32):
        t=tau*i/32
        dx,dz=sin(t),-cos(t)
        def at(d,y):
            return (x+dx*d,y,z+dz*d)
        a.leaf(at(.33,.51),at(r+.016,.866),(.044*dz,0,-.044*dx),
               (dx*.061,.054,dz*.061),gold if i%2 else patina)
        a.leaf(at(.17,2.78),at(r*.798,2.56),(.032*dz,0,-.032*dx),
               (.04*dx,.035,.04*dz),jade if i%2 else gold)
        if 2<i<30:
            for y in [1.004,2.037]:
                a.shaft(at(r,y-.044),at(r,y+.035),.024,.019,amber)
                a.shaft(at(r,y),at(r,y+.012),.026,.026,honey)
        if i%2==0 and 2<i<30:
            sign=1 if i%4 else -1
            for j in range(4):
                h=1.088+.035*j
                a.leaf(at(r,h-.06),Vector(at(r,h+.08))+Vector((sign*.043*dz,0,-sign*.043*dx)),
                       (.018*dz,.008,-.018*dx),(.009*dx,0,.009*dz),gold if j%2 else patina)
                sign*=-1
    a.turned(x,z,[(.495,.433,.85),(.513,.446,1.24),(.467,.498,.76)],gold)
    a.turned(x,z,[(0,2.72,.84),(.275,2.75,1.1),(.13,2.82,.89),(.165,2.893,1.15)],patina)
    # A small shallow offering bowl is the only thing the prisoner owns.
    bx,bz=x+r*.48,z+r*.54
    a.turned(bx,bz,[(.068,.919,.75),(.091,.946,.98),(.142,1.015,1.07),
                    (.147,1.027,1.25),(.132,1.029,.79),(.13,1.012,.67)],clay)
    a.turned(bx,bz,[(.133,1.009,1),(.002,1.009,1.27)],water)
    a.save()

if __name__ == '__main__':
    if '--export-only' in sys.argv:
        bpy.ops.wm.open_mainfile(filepath=str(blend))
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.preferences.filepaths.save_version=0
        paint=bpy.data.materials.new('Hand-painted stone, leaf and enamel')
        paint.use_nodes=True
        tree=paint.node_tree
        color=tree.nodes.new('ShaderNodeVertexColor')
        color.layer_name='Color'
        tree.links.new(color.outputs[0],tree.nodes['Principled BSDF'].inputs['Base Color'])
        wall()
        cloister()
        open_water()
        cage(0,35,.68,'Bell cage • kingfisher enamel')
        cage(-2.9,19.5,1.05,'Roost • kingfisher enamel')
        for area in bpy.context.screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.shading.color_type='VERTEX'
                view.shading.light='FLAT'
                view.region_3d.view_location=(0,-34.8,1.72)
                view.region_3d.view_distance=5.8
                view.region_3d.view_rotation=Vector((0,-1,-.12)).to_track_quat('-Z','Y')
        bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
    glb.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_yup=True,
        export_materials='NONE',export_vertex_color='ACTIVE',export_texcoords=False,
        export_normals=False,export_animations=False,export_lights=False,export_cameras=False)
