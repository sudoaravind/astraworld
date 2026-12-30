"""Original dabs of foliage for scale, in the removable studio collection only."""
from random import Random
from math import *
from mathutils import Vector as V
import bpy,numpy as np
up=V((0,0,1))
def bank(group):
    r=Random(8851);U=r.uniform
    points=[];faces=[];colors=[]
    def pigment(c):return np.float32(list(bytes.fromhex(c))) if isinstance(c,str) else c
    def mark(pts,paints):
        faces.append(tuple(range(len(points),len(points)+len(pts))))
        points.extend(pts)
        colors.extend([pigment(c) for c in paints])
    def reed(a,b,w,c):
        v=(b-a).cross(V((1,.21,.45))).normalized()*w
        mark([a-v,a+v,b+v*.62,b-v*.62],[c,c,c,c])
    def disk(p,radius,heat):
        # A slit turns up on one side. Varied watered strokes radiate from the vein.
        start=U(-pi,pi);n=r.randrange(19,32)
        edge=[]
        light=pigment('88ab53')*heat;sun=pigment('cdd858')*heat
        dark=pigment('174e40')*(.51+.43*heat)
        for i in range(n+1):
            a=start+(tau-.17)*i/n
            q=p+radius*V((cos(a),sin(a),.067+.07*sin(3*a)+.07*sin(a)+.045*cos(5*a)))*U(.958,1.04)
            edge.append(q)
        for i in range(n):
            a,b=edge[i:i+2]
            t=U(.33,.7);v=p.lerp(a,t);q=p.lerp(b,t)
            shine=U(.7,1.1)*(.74+.34*sin(i/n*4+.36))
            k=dark+(light-dark)*shine
            mark([p,v,q],[dark,k,k*1.12])
            mark([v,a,b,q],[k,sun*shine,light*shine,k])
            if i%3==1:mark([v+up*.003,a+up*.003,a.lerp(b,.32)+up*.003],[dark,sun*1.18,sun])
    def bloom(p,s):
        root=p+up*(s*U(.63,1.24));reed(p-up*.08,root,.012,'557840')
        for j in range(3):
            n=(8,7,5)[j];off=U(0,pi)
            for i in range(n):
                a=tau*i/n+off+U(-.12,.12);u=V((cos(a),sin(a),0));v=V((-u.y,u.x,0))
                length=s*U(.78,1.17)*(1-j*.31);h=s*(.46+j*.32)*U(.82,1.29)
                tip=root+u*length+up*h
                m=root+u*length*.53+up*h*.28
                f=U(.71,1.22)
                for side in (-1,1):
                    q=m+side*v*s*(.26-j*.034)+up*h*.18
                    a0=root.lerp(q,.57)+up*.01
                    pink=pigment('fa6681')*f
                    lit=pigment('ffe69a')*U(1.01,1.25)
                    edge=pigment('ffb597')*U(.97,1.28)
                    mark([root,a0,m],['8e234d',pink,pink*1.13])
                    mark([a0,q,tip,m],[pink,edge,lit,pink])
                    if side==1:mark([q,q.lerp(m,.3)+up*.002,tip],[edge,lit,lit])
    for x,y,m,n in [(-14,-5,16,2),(-10.7,-9,9,1),(-8.3,-14,18,2),(-5,-17,8,1),(4.2,-12.8,10,1),(11,-4,16,1),(13,10,11,1),(-9,10,12,2),(-3,13,6,0)]:
        for i in range(m):
            a=U(0,tau);d=U(.14,3.06)
            p=V((x+d*cos(a),y+.63*d*sin(a),U(-.468,-.446)))
            disk(p,U(.13,.57),U(.45,1.18))
            if i<n:bloom(p,U(.16,.33))
    for i in range(12):
        p=V((-12.75+U(-1.12,1.21),-15.6+U(-1.17,1.34),U(-.46,-.441)))
        disk(p,U(.15,.49),U(.33,.79))
        if i==0:bloom(p,.287)
    name='Floating colour • studio scale cues'
    me=bpy.data.meshes.new(name);me.from_pydata(points,[],faces);me.update()
    ob=bpy.data.objects.new(name,me);group.objects.link(ob)
    ink=me.color_attributes.new(name='Bloom',type='BYTE_COLOR',domain='CORNER')
    rgba=np.ones((len(colors),4),'f');rgba[:,:3]=np.clip(np.float32(colors)/255,0,1)
    ink.data.foreach_set('color_srgb',rgba.ravel())
    material=bpy.data.materials.new('Flecks of sky • studio only');material.use_nodes=True
    t=material.node_tree;t.nodes.clear()
    a=t.nodes.new('ShaderNodeVertexColor');a.layer_name='Bloom';a.location=(-400,0)
    e=t.nodes.new('ShaderNodeEmission');e.location=(-180,0)
    t.links.new(a.outputs[0],e.inputs[0]);t.links.new(e.outputs[0],t.nodes.new('ShaderNodeOutputMaterial').inputs[0])
    me.materials.append(material)

def canopy(group):
    """Overhanging branch at the edge of the waterline camera. No alpha cards."""
    r=Random(2936);U=r.uniform
    eye=V((-18,-29,1.22));forward=(V((0,0,3.47))-eye).normalized()
    across=forward.cross(up).normalized();rise=across.cross(forward)
    def screen(x,y,d):return eye+(forward+across*x+rise*y)*d
    points=[];faces=[];colors=[]
    def pigment(c):return np.float32(list(bytes.fromhex(c))) if isinstance(c,str) else c
    def mark(pts,paints):
        faces.append(tuple(range(len(points),len(points)+len(pts))))
        points.extend(pts)
        colors.extend([pigment(c) for c in paints])
    def twig(a,b,w,c):
        side=(b-a).cross(forward).normalized()
        mark([a-side*w,a+side*w,b+side*w*.77,b-side*w*.77],[c,pigment(c)*1.5,pigment(c)*1.26,c])
    def leaf(p,t,l,hue):
        t.normalize()
        f=t.cross(forward).normalized()
        w=l*U(.14,.32)
        q=p+t*l+forward*U(-.15,.21)*l
        k=p.lerp(q,.51)+up*U(-.06,.2)*l
        c=pigment(hue);lit=c*U(.92,1.7)
        for direction in [-1,1]:
            a=k+direction*f*w+forward*w*.28
            b=q.lerp(a,.3)+direction*f*w*.15
            mark([p,k,a],[c*.38,c,lit])
            mark([k,a,b,q],[c*.82,lit,lit*1.17,c*.93])
            if direction==1 and r.random()<.2:
                mark([a,b,b.lerp(k,.15)+f*.002],[lit,lit*2,c])
            lit=c*U(.54,.81)
    def drape(p,l,h):
        q=p
        for j in range(19):
            t=(j+1)/19
            v=p-up*t*l+across*(l*(.02*sin(8*t)+.077*t))
            twig(q,v,.013*(1-.58*t),'0b1b25')
            if j<h or (j<h+5 and j%2):
                leaf(v,across*U(-.8,.64)-up*U(.34,1),U(.13,.34),'124037')
            q=v
    path=[screen(i,j,k) for i,j,k in [(-.64,.096,9),(-.465,.21,9.2),(-.402,.253,9.5),(-.29,.277,9.8),(-.194,.324,10.2),(-.066,.318,10.7)]]
    for j,(a,b) in enumerate(zip(path,path[1:])):
        twig(a,b,.183-.024*j,'0c1923')
        for i in range(11):
            v=a.lerp(b,U(.07,.96))
            u=v+across*U(.01,.44)+rise*U(-.23,.63)+forward*U(-.48,.77)
            twig(v,u,U(.015,.038),'10202a')
            for k in range(24):
                c=r.choice(['123430','0a2526','0a2530','102431','154438','123534'])
                leaf(u,across*U(-.77,.97)+rise*U(-.71,1.0),U(.095,.49),c)
        if j in [0,1,2,4]:drape(a.lerp(b,.66),[1.32,1.62,.82,0,.72][j],4 if j==1 else 8)
    for j in range(11):
        a=path[0].lerp(path[1],U(.18,1.0))
        b=a+V((U(-.26,.26),U(-.33,.37),U(-2,-.2)))
        twig(a,b,.034,'071825')
        for i in range(16):leaf(b,across*U(-.34,.73)-up*U(-.16,1.1),U(.08,.52),'103231')
    for v in [(-.457,.217,9.7,1.81,7),(-.401,.257,9.7,1.34,11),(-.372,.275,9.87,1.59,9),(-.266,.3,10,.86,4),(-.222,.305,10,.79,6)]:
        drape(screen(*v[:3]),v[3],v[4])
    for j in range(160):
        a=r.choice(path[:5]);w=U(.02,.56)
        o=a+rise*U(-.29,.1)+across*U(-.36,.42)
        twig(a,o,.01,'0a1a20')
        c=r.choice(['1c3932','0e2828','112739','2c5947'])
        for k in range(4):leaf(o,across*U(-.9,1.2)-rise*U(.09,.99),w*U(.16,.64),c)
    name='Bough • pool camera only'
    me=bpy.data.meshes.new(name);me.from_pydata(points,[],faces);me.update()
    ob=bpy.data.objects.new(name,me);group.objects.link(ob)
    ink=me.color_attributes.new(name='Bloom',type='BYTE_COLOR',domain='CORNER')
    rgba=np.ones((len(colors),4),'f');rgba[:,:3]=np.clip(np.float32(colors)/255,0,1)
    ink.data.foreach_set('color_srgb',rgba.ravel())
    me.materials.append(bpy.data.materials['Flecks of sky • studio only'])
    ob.hide_render=True;ob.hide_set(True)
