"""Joinery and stonework in Blender coordinates. All markup is specified in the part's own frame."""
import bpy, numpy as np
from mathutils import Vector as V
from math import *
from random import Random
from atlas import sheets
from collections import defaultdict
import sys
assert bpy.app.background
far='far' in sys.argv
r=Random(5028)
U=r.uniform
parts=[]
palette={'red':'bc4528','teak':'a34d31','umber':'5f302a','gold':'ffbd58','celadon':'80cec0','jade':'237e77','ink':'412435','granite':'f4d4a9','copper':'df7840','cream':'fff2c3','clay':'ee7140','paint':'ffffff','petal':'ff6380','bronze':'ac632f'}
def color(s):
    if not isinstance(s,str):return s
    c=palette.get(s,s)
    return tuple(bytes.fromhex(c))
def tint(c,f):return tuple(min(255,v*f) for v in color(c))
def region(key):
    x,y,w,h=sheets[key];return lambda u,v:((x+u*w)/4096,1-(y+v*h)/4096)
def patch(key,l,w):
    X,Y,W,H=sheets[key]
    z=205 if key=='stone' else (260 if key=='wood' else 350)
    a=min(W-2,max(12,l*z)*U(.75,1.28));b=min(H-2,max(12,w*z)*U(.71,1.33))
    x=X+U(1,W-a-1);y=Y+U(1,H-b-1)
    return lambda u,v:((x+a*u)/4096,1-(y+b*v)/4096)
def section(group,name,anchor=(0,0,0)):
    global data,verts,faces,inks,uvs,geo
    verts=[];faces=[];inks=[];uvs=[];geo={}
    data=(group,name,V(anchor),verts,faces,inks,uvs);parts.append(data)
def face(pts,c,key='wood',uv=None,kind=None):
    pts=[V(p) for p in pts]
    if kind is None:kind={'gold':1,'bronze':1,'copper':1,'paint':2,'granite':6,'petal':5}.get(c if isinstance(c,str) else '',0)
    if uv is None:
        # Long member in the direction of the brush.
        i=max(range(len(pts)),key=lambda k:(pts[(k+1)%len(pts)]-pts[k]).length_squared)
        axis=(pts[(i+1)%len(pts)]-pts[i]).normalized()
        n=(pts[i]-pts[i-1]).cross(axis).normalized(); side=n.cross(axis)
        xs=[axis.dot(p-pts[0]) for p in pts];ys=[side.dot(p-pts[0]) for p in pts]
        x=min(xs);y=min(ys);dx=max(.00001,max(xs)-x);dy=max(.00001,max(ys)-y)
        f=patch(key,dx,dy);uv=[f((a-x)/dx,(b-y)/dy) for a,b in zip(xs,ys)]
    ids=[]
    for p in pts:
        k=tuple(p)
        if k not in geo:geo[k]=len(verts);verts.append(k)
        ids.append(geo[k])
    if len(set(ids))<len(ids):raise ValueError((ids,pts,data[1]))
    faces.append(ids); inks.extend([(*color(c),kind)]*len(pts));uvs.extend(uv)
def strip(a,b,c,key='wood',uv=None,kind=None):
    for i in range(len(a)):
        j=(i+1)%len(a)
        face([a[i],a[j],b[j],b[i]],c,key,uv(i) if uv else None,kind)
def bar(a,b,w,h,c,key='wood',div=1,kind=None):
    a=V(a);b=V(b);u=(b-a).normalized();v=V((-u.y,u.x,0)).normalized() if abs(u.z)<.999 else V((1,0,0))
    z=u.cross(v).normalized()
    def corners(p):return [p+v*(s*w/2)+z*(t*h/2) for s,t in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    a0=corners(a);face(a0[::-1],c,key,kind=kind)
    ff=[patch(key,(a-b).length,max(w,h)) for _ in range(4)]
    for i in range(div):
        a1=corners(a.lerp(b,(i+1)/div))
        strip(a0,a1,c,key,lambda j:[ff[j](i/div,0),ff[j](i/div,1),ff[j]((i+1)/div,1),ff[j]((i+1)/div,0)],kind);a0=a1
    face(a0,c,key,kind=kind)
def box(x,y,w,d,z,h,c,key='wood',div=1):
    if w>=d:bar((x-w/2,y,z+h/2),(x+w/2,y,z+h/2),d,h,c,key,div)
    else:bar((x,y-d/2,z+h/2),(x,y+d/2,z+h/2),w,h,c,key,div)
def loop(p,axis,rad,n,phase=0):
    a=V(axis).normalized()
    b=V((1,0,0)) if abs(a.z)>.999 else V((a.y,-a.x,0)).normalized()
    d=a.cross(b)
    return [V(p)+rad*(b*cos(phase+tau*i/n)+d*sin(phase+tau*i/n)) for i in range(n)]
def turn(p,profile,n=12,axis=(0,0,1),key='wood',phase=0,caps=True):
    origin=V(p);u=V(axis).normalized()
    for k,(t,rad,c) in enumerate(profile):
        top=loop(origin+t*u,u,rad,n,phase)
        if k==0:
            if caps:face(top[::-1],c,key)
        else:strip(last,top,c,key)
        last=top
    if caps:face(last,c,key)
def disk(p,axis,radius,n=24,key='lotus',scale=.5):
    uv=region(key);ring=loop(p,axis,radius,n)
    face(ring,'paint',uv=[uv(.5+scale*cos(tau*i/n),.5-scale*sin(tau*i/n)) for i in range(n)])
def octrect(x,y,w,d,h,cut):
    a=w/2;b=d/2;s=cut
    return [V((x+i,y+j,h)) for i,j in [(-a+s,-b),(a-s,-b),(a,-b+s),(a,b-s),(a-s,b),(-a+s,b),(-a,b-s),(-a,-b+s)]]
def stone(x,y,w,d,z,h,c,top=False,cut=.03):
    def draw(q):return [region('deck')(.5+p.x*118/2032,.5-p.y*118/2032) for p in q]
    a=octrect(x,y,w,d,z,cut);b=octrect(x,y,w,d,h-.018,cut);e=octrect(x,y,w-.036,d-.036,h,cut*.9)
    if not top:face(a[::-1],c,'stone')
    for j in range(8):
        k=(j+1)%8
        side=[a[j],a[k],b[k],b[j]]
        rim=[b[j],b[k],e[k],e[j]]
        if top:
            face(side,(115,96,80),'stone',kind=6)
            face(rim,(254,246,228),uv=draw(rim),kind=3)
        else:
            face(side,c,'stone',kind=6);face(rim,'cream','stone')
    if top:face(e,c,uv=draw(e),kind=3)
    else:face(e,c,'stone',kind=6)
deck=.2725
def steps():
    section(1,'Two broad treads • lower footing')
    # Embedded skirt allows compact steps even on an exposed edge.
    for z,h,w,d,c in [(-.57,.12,17.08,14.99,'ad7863'),(-.45,.065,17,14.91,'granite'),(-.385,.058,16.82,14.72,'a96546'),(-.327,.18,16.74,14.64,'da975c'),(-.147,.044,16.9,14.8,'b9522f'),(-.103,.104,17.01,14.91,'granite')]:
        box(0,0,w,d,z,h,c,'stone',22)
    box(0,0,17.02,14.93,0,.124,'a67e62','stone',18)
    box(0,0,16.09,13.98,.12,.106,'8f5e45','stone',24)
    box(0,0,16.15,14.05,.167,.035,'granite','stone',19)
    for k in range(4):
        x,y=((8.55,7.50) if k%2==0 else (7.50,8.55))
        u=V((round(cos(pi/2*k)),round(sin(pi/2*k)),0))
        v=V((u.y,-u.x,0));a=x-.46 if k%2==1 else x
        for i in range(12):
            t=-a+2*a*(i+.5)/12; p=v*(y-.23)+t*u
            w,d=(2*a/12-.011,.455)[::1 if k%2==0 else -1]
            stone(p.x,p.y,w,d,.042,.13625,tint('granite',U(.91,1.07)),cut=.014)
    for i in range(4):
        u=V(((1,0,-1,0)[i],(0,1,0,-1)[i],0))
        for j in (-1,1):
            for t in (2.35,4.7,7.02):
                x,y=(8.376,7.33)[i%2],j*t
                q=u*x+V((-u.y,u.x,0))*y-Z*.238
                turn(q,[(-.008,.088,'red'),(.032,.093,'bronze'),(.042,.078,'gold')],12,u)
                disk(q+u*.043,u,.075,12)
    section(1,'Lime and honey • upper pavement')
    if far:
        q=octrect(0,0,16.15,14.05,deck,.05)
        face(q,'paint',uv=[region('deck')(.5+p.x*118/2032,.5-p.y*118/2032) for p in q],kind=3)
        strip(octrect(0,0,16.15,14.05,.2,.05),q,'granite','stone');return
    for iy in range(12):
        xs=[-8.08]+[(i-5+(.31 if iy%2 else -.16))*1.344 for i in range(11)]+[8.08]
        for x,b in zip(xs,xs[1:]):
            y=(iy-5.5)*1.17
            stone((x+b)/2,y,b-x-.009,1.162,.206,deck,tint((255,251,243),U(.88,1.02)),True,U(.017,.044))
def bracket(p,u):
    # A full-height ogee in two cheeks carries the end roll of each bolster.
    u=V(u);v=V((-u.y,u.x,0));p=V(p);D=V((0,0,-1))
    poly=[(0,0),(1,0),(1,.41),(.95,.536),(.862,.61),(.784,.639),(.703,.61),(.631,.543),(.545,.544),(.436,.60),(.325,.737),(.232,.862),(.133,.928),(0,.935)]
    f=region('scroll')
    def side(s):return [p+u*(1.16*x)+v*(.134*s)+D*(.57*y) for x,y in poly]
    a=side(-1);b=side(1)
    face(a[::-1],'paint',uv=[f(x,y) for x,y in poly[::-1]])
    face(b,'paint',uv=[f(x,y) for x,y in poly])
    strip(a,b,'teak')
    if far:return
    q=p+.962*u+.202*D
    turn(q,[(-.17,.107,'bronze'),(-.143,.152,'gold'),(-.112,.143,'jade'),(.112,.143,'teak'),(.143,.152,'jade'),(.17,.107,'gold')],12,v)
    for s in (-1,1):disk(q+v*s*.171,v*s,.098,12)
def column(x,y,num):
    section(2,f'{num:02d} • Granite foot and turned shaft',(x,y,deck))
    stone(x,y,.96,.96,deck,.39,'granite',cut=.07)
    stone(x,y,.81,.81,.39,.553,'cf9672',cut=.045)
    turn((x,y,0),[(.55,.389,'granite'),(.605,.424,'cream'),(.66,.349,'granite'),(.755,.322,'granite'),(.785,.353,'cream'),(.83,.348,'granite')],8,key='stone',phase=pi/8)
    turn((x,y,0),[(.827,.296,'umber'),(.878,.327,'bronze'),(.919,.333,'gold'),(.955,.286,'red'),(1.03,.269,'teak'),(1.062,.284,'gold'),(1.093,.255,'red')],10)
    n=10; m=4 if far else 20
    fs=[patch('post',3,.24) for _ in range(n)]
    def shaft(t):return loop((x,y,1.085+t*1.718),(0,0,1),.257-.034*t+.015*sin(pi*t),n,pi/n)
    for j in range(m):
        a=j/m;b=(j+1)/m
        strip(shaft(a),shaft(b),'cd6b3a','post',lambda k:[fs[k](a,0),fs[k](a,1),fs[k](b,1),fs[k](b,0)])
    section(3,f'{num:02d} • Waterlily capital and crossed bolsters',(x,y,2.8))
    turn((x,y,0),[(2.785,.235,'red'),(2.836,.269,'gold'),(2.881,.277,'red'),(2.908,.291,'gold'),(2.968,.255,'jade'),(3.027,.251,'red'),(3.055,.30,'gold'),(3.108,.333,'copper'),(3.26,.438,'jade'),(3.298,.454,'gold'),(3.34,.422,'red')],12,phase=pi/12)
    if not far:
        # Painted neckband and feathered petal ridge
        f=region('band')
        a=loop((x,y,2.636),Z,.24,10,pi/10);b=loop((x,y,2.801),Z,.236,10,pi/10)
        strip(a,b,'paint',uv=lambda i:[f(i/10,1),f((i+1)/10,1),f((i+1)/10,0),f(i/10,0)])
        turn((x,y,0),[(2.602,.236,'red'),(2.624,.242,'gold'),(2.641,.241,'copper')],10,phase=pi/10)
        for i in range(12):
            a=tau*i/12;u=V((cos(a),sin(a),0));v=V((-u.y,u.x,0))
            def leaf(t,d,z):return V((x,y,z))+u*t+v*d
            left=leaf(.367,-.09,3.184);right=leaf(.367,.09,3.184);tip=leaf(.44,0,3.302);foot=leaf(.269,0,3.035);knee=leaf(.43,0,3.156)
            for ra,rb,c in [(left,foot,'jade'),(foot,right,'copper'),(right,tip,'gold'),(tip,left,'gold')]:face([ra,rb,knee],c,'metal')
    stone(x,y,.92,.92,3.333,3.44,'a34528',cut=.083)
    box(x,y,.85,.85,3.433,.065,'gold')
    for i in range(4):
        axis=V((cos(i*pi/2),sin(i*pi/2),0)); other=Z.cross(axis)
        q=V((x,y,3.382))+axis*.461
        for j in range(-4,5):
            p=q+other*(j*.082)
            face([p-other*.031,p-Z*.028,p+other*.031,p+Z*.028],'gold')
    for u in [(1,0,0),(-1,0,0),(0,1,0),(0,-1,0)]:
        bracket((x,y,3.965),u)
    box(x,y,.596,.596,3.496,.465,'umber')
    for i in range(4):
        axis=V((cos(i*pi/2),sin(i*pi/2),0))
        v=V((x,y,3.714))+axis*.299
        turn(v,[(-.004,.128,'red'),(.028,.123,'gold'),(.045,.105,'copper')],12,axis)
        disk(v+axis*.046,axis,.105,12)
Z=V((0,0,1))
def mural(a,b,h,w,key='birds',div=18):
    a=V(a);b=V(b);u=(b-a).normalized();out=V((u.y,-u.x,0));f=region(key)
    bar(a+Z*h/2,b+Z*h/2,w,h,'umber',div=div)
    length=(b-a).length
    if key=='birds':
        w0=1.53/length
        panels=[(0,.5-w0,'vine'),(.5-w0,.5+w0,'birds'),(.5+w0,1,'vine')]
        for t in [.5-w0,.5+w0]:
            q=a.lerp(b,t)
            verts=[q+v*u+t*out for v,t in [(-.022,-w/2-.008),(-.022,w/2+.008),(.022,w/2+.008),(.022,-w/2-.008)]]
            strip(verts,[a+Z*h for a in verts],'gold')
    else:
        segments=max(1,round(length/h/13))
        panels=[(j/segments,(j+1)/segments,key) for j in range(segments)]
    for s in (-1,1):
        p=(a if s==1 else b)+s*out*(w/2+.002)
        for st,ed,pattern in panels:
            f=region(pattern)
            stretch=1 if pattern=='birds' else min(1,round(max(1,(ed-st)*length/h*6/13.65))/6)
            n=max(4,round(div*(ed-st)))
            for i in range(n):
                t=i/n;q=(i+1)/n
                e=p+u*s*length*(st+t*(ed-st));k=p+u*s*length*(st+q*(ed-st))
                face([e,k,k+Z*h,e+Z*h],'paint',uv=[f(stretch*t,1),f(stretch*q,1),f(stretch*q,0),f(stretch*t,0)])
    for z,c in [(-.019,'gold'),(h+.019,'copper')]:
        bar(a+Z*z,b+Z*z,w+.044,.041,c,div=div)
def directions():
    for i in range(4):
        yield ('South','East','North','West')[i],V(((1,0,-1,0)[i],(0,1,0,-1)[i],0)),V(((0,1,0,-1)[i],(-1,0,1,0)[i],0)),i%2
def frame():
    for side,u,v,k in directions():
        section(4,side+' • painted lintel')
        x,y=(5.94,4.98) if not k else (4.98,5.94)
        span=(3.14,2.56)[k]
        p=v*y+Z*3.977
        for t,b in [(-x-.19,-span),(-span,span),(span,x+.19)]:
            mural(p+u*t,p+u*b,.425,.365,'birds' if t==-span else 'vine',12 if t==-span else 5)
        for i in (-x,-span,span,x):
            if abs(i)==x and k:continue
            for s in (-1,1):
                axis=v*s
                base=p+u*i+Z*.22
                turn(base,[(.174,.179,'red'),(.204,.192,'gold'),(.221,.163,'copper')],16,axis)
                if not far:disk(base+axis*.222,axis,.159,16)
        bar(p-u*(x+.235)+Z*.54,p+u*(x+.235)+Z*.54,.42,.204,'red',div=22)
        bar(p-u*(x+.24)+Z*.666,p+u*(x+.24)+Z*.666,.445,.056,'gold',div=22)
        # plate supports and the inner crossed ties sit on the ring beam
        section(4,side+' • upper gallery')
        for t in (-x,-span,span,x):
            q=v*y+u*t
            box(q.x,q.y,.447,.447,4.65,.442,'teak')
            box(q.x,q.y,.543,.543,4.99,.103,'bronze')
        bar(v*y-u*(x+.10)+Z*5.156,v*y+u*(x+.10)+Z*5.156,.32,.203,'umber',div=14)
        offset=(2.56,3.14)[k]
        q=v*offset+Z*(4.644+.348*k)
        mural(q-u*(x+.073),q+u*(x+.073),.319,.293,'vine',26)
        for t in (-3.14,3.14) if k==0 else (-2.56,2.56):
            a=q+u*t
            if not k:
                box(a.x,a.y,.55,.51,4.96,.135,'gold')
                turn((a.x,a.y,0),[(5.35,.26,'red'),(5.44,.34,'gold'),(5.58,.241,'jade'),(5.95,.19,'teak'),(6.02,.305,'gold'),(6.09,.35,'red')],8)
        if k:
            for t in (-4.98,4.98):
                a=q+u*t;box(a.x,a.y,.39,.39,4.636,.423,'red')
        # Diminishing frame beneath the roof, open over the main beams
        x,y=(3.14,2.56) if k==0 else (2.56,3.14)
        bar(v*y-u*(x+.089)+Z*6.168,v*y+u*(x+.089)+Z*6.168,.279,.203,'teak',div=9)
        for t in (-x,0,x):
            a=v*y+u*t
            box(a.x,a.y,.25,.25,6.23,.21,'teak')
        bar(v*y-u*(x+.089)+Z*6.41,v*y+u*(x+.089)+Z*6.41,.279,.155,'red',div=9)
    section(4,'Ceiling rose • pendant lotus')
    for s in (-1,1):
        bar((-3.18,.74*s,6.23),(3.18,.74*s,6.23),.212,.242,'teak')
    turn((0,0,0),[(5.821,1.09,'bronze'),(5.91,1.19,'gold'),(5.977,1.24,'red'),(6.04,1.17,'jade'),(6.089,1.25,'gold'),(6.153,1.27,'umber')],32)
    disk((0,0,5.817),(0,0,-1),1.09,32)
    turn((0,0,0),[(5.61,.025,'gold'),(5.672,.094,'gold'),(5.725,.122,'copper'),(5.779,.081,'gold'),(5.825,.165,'bronze')],16)
def hip(s):
    return 4.53+3.855*s-1.21*s*(1-s)
def roof():
    for side,u,v,k in directions():
        section(5,side+' • fascia and exposed rafters')
        a,b=(8.1,7.05) if not k else (7.05,8.1)
        def coord(t,s,z=0):return u*t+v*(b-b*s)+Z*(hip(s)+z)
        def width(s):return a*(1-s)
        rim=v*(b-.14)
        bar(rim-u*(a-.13)+4.228*Z,rim+u*(a-.13)+4.228*Z,.164,.105,'umber',div=23)
        for i in (-1,1):
            mural(rim+(a-.121)*min(i,0)*u+4.27*Z,rim+(a-.121)*max(i,0)*u+4.27*Z,.154,.208,'vine',16)
        bar(rim-u*(a-.11)+4.452*Z,rim+u*(a-.11)+4.452*Z,.258,.079,'red',div=16)
        for i in range(0 if far else 25):
            t=(i-12)*(a-.58)/12
            d=1-abs(t)/a
            if far and i%2:continue
            for j in range(5):
                s=.011+(d-.011)*j/5; q=.011+(d-.011)*(j+1)/5
                bar(coord(t,s,-.195),coord(t,q,-.195),.135,.205,'teak')
            # Gilt rafter shoes emerge below the painted lip.
            p=coord(t,.038,-.21)
            bar(p-v*.205-Z*.088,p+v*.145+Z*.08,.163,.117,'bronze')
        for j in range(16):
            s=j/16;q=(j+1)/16*.997
            x=a*(1-s);y=a*(1-q)
            # Underside of overlapping clay on timber boarding.
            face([coord(-x,s,-.072),coord(-y,q,-.072),coord(y,q,-.072),coord(x,s,-.072)],tint('copper',U(.72,1.04)),'wood')
            if not far:bar(coord(-x,s,-.115),coord(x,s,-.115),.096,.11,'umber',div=4)
        section(6,side+' • flat tiles')
        rows=21
        for j in range(rows):
            s=j/rows;q=min(.999,(j+1)/rows+.0019)
            w=width(s);l=width(q)
            count=round(w*2/(.354 if not far else .81));pitch=2*w/count
            tt=[-w]+[-w+pitch*(i+.5*(j%2)+U(-.053,.053)) for i in range(1,count)]+[w]
            tt=[-w]+[x for x in tt[1:-1] if -l+.051<x<l-.051]+[w]
            for a0,b0 in zip(tt,tt[1:]):
                # Clip the last tile at each hip. The cap course overlaps the joint.
                if b0<=-l or a0>=l:continue
                u0=max(-l,a0);u1=min(l,b0)
                if u1-u0<.001:continue
                k0=U(-.012,.015)
                f=U(.958,1.054)+.08*sin(a0*.6+j*.36)+.04*cos(.5*a0-j*.27)
                hue=tint(r.choices(['ff8044','ed6533','d85230','fc9048','da5b36','bf4829'],[4,6,3,1,3,1])[0],f)
                e=coord(a0,s,.042+k0);h=coord(b0,s,.042+k0)
                A=coord(u0,q,-.014);B=coord(u1,q,-.014)
                uv=patch('clay',(A-e).length,(h-e).length)
                if far:
                    face([e,h,B,A],hue,'clay')
                    face([e-Z*.061,h-Z*.061,h,e],'bf5524','clay')
                else:
                    m=e.lerp(h,.48)+Z*.021+v*.017;n=A.lerp(B,.48)+Z*.019
                    face([e,m,n,A],hue,uv=[uv(0,0),uv(0,.48),uv(1,.48),uv(1,0)])
                    face([m,h,B,n],tint(hue,.93),uv=[uv(0,.48),uv(0,1),uv(1,1),uv(1,.48)])
                    for a1,b1 in [(e,m),(m,h)]:
                        face([a1-Z*.081,b1-Z*.081,b1,a1],'b64528','clay')
                    for t1,t2 in [(h,B),(A,e)]:face([t1-Z*.08,t2-Z*.08,t2,t1],'a53d25','clay')
        section(6,side+' • ribbed hip and drops')
        corner=u*a+v*b
        for j in range(12):
            p=corner*(1-j/12)+Z*hip(j/12);q=corner*(1-(j+1)/12)+Z*hip((j+1)/12)
            if not far:bar(p-Z*.17,q-Z*.17,.273,.301,'teak')
            d=(q-p).normalized();length=(q-p).length
            if far:
                turn(p,[(-.06,.161,'gold'),(length+.05,.152,'copper')],6,d,'clay')
            else:
                turn(p,[(-.066,.154,'gold'),(.004,.172,'copper'),(.088,.168,'gold'),(.112,.147,'bronze'),(length+.034,.134,'e87432')],8,d,'clay')
        if far:
            axis=corner.normalized()
            turn(corner-axis*.25,[(3.69,.028,'bronze'),(3.79,.154,'gold'),(3.96,.062,'bronze'),(4.29,.025,'gold')],6)
            turn(corner+Z*4.66,[(-.17,.143,'bronze'),(.023,.131,'gold'),(.327,.047,'copper')],6,axis+Z)
        if not far:
            # Bronze bird's-tail cap and a pendant rain bell
            axis=corner.normalized()
            for i,(d,e) in enumerate([(-.35,4.69),(-.18,4.77),(-.026,4.89)]):
                q=corner.normalized()*d+corner+Z*e
                turn(q,[(-.126,.123,'bronze'),(-.064,.138,'gold'),(.092,.104,'copper'),(.18,.026,'gold')],8,(axis+Z*.87))
            q=corner-axis*.25
            turn(q,[(3.608,.024,'gold'),(3.682,.056,'gold'),(3.758,.018,'bronze'),(3.772,.157,'bronze'),(3.801,.177,'gold'),(3.828,.142,'copper'),(3.957,.095,'bronze'),(3.991,.07,'gold'),(4.032,.025,'bronze'),(4.388,.028,'gold')],12)
    section(6,'Gilded bud • lotus bowl')
    turn((0,0,0),[(8.139,.18,'teak'),(8.38,.436,'bronze'),(8.466,.473,'gold'),(8.534,.411,'jade'),(8.596,.391,'gold'),(8.678,.235,'copper'),(8.72,.244,'gold'),(8.829,.129,'bronze'),(8.906,.209,'gold'),(9.015,.28,'copper'),(9.173,.288,'gold'),(9.277,.24,'gold'),(9.48,.085,'bronze'),(9.514,.123,'gold'),(9.582,.089,'gold'),(9.677,.063,'bronze'),(9.8925,.01,'gold')],16,key='metal')
    for j in range(12):
        a=j*tau/12;u=V((cos(a),sin(a),0));v=V((-u.y,u.x,0))
        tip=u*.31+Z*9.268;foot=u*.186+Z*8.873
        m=u*.341+Z*9.048
        for s in (-1,1):
            pt=u*.273+Z*9.106+s*v*.085
            face([m,pt,tip][::s],'gold' if s==1 else 'copper','metal')
            face([m,foot,pt][::s],'gold','metal')
            face([pt,u*.247+Z*9.156,tip][::s],'bronze','metal')
def traces():
    section(7,'Pause • rush mat and celadon')
    x,y=4.48,-4.13
    base=deck+.016
    box(x,y,1.62,1.12,deck,.013,'copper')
    f=region('mat')
    for i in range(22):
        for j in range(15):
            ring=[(i/22,j/15),((i+1)/22,j/15),((i+1)/22,(j+1)/15),(i/22,(j+1)/15)]
            face([(x+(u-.5)*1.62,y+(v-.5)*1.12,base) for u,v in ring],'paint',uv=[f(u,1-v) for u,v in ring],kind=4)
    for j in range(33):
        for s in (-1,1):
            p=V((x+.81*s,y+(j-16)*.032,base))
            bar(p,p+V((s*U(.044,.085),U(-.009,.009),-.009)),.012,.008,'cream')
    turn((4.953,-4.027,base),[(0,.079,'jade'),(.021,.087,'celadon'),(.045,.09,'jade'),(.122,.214,'celadon'),(.17,.227,'cream'),(.181,.222,'jade'),(.175,.213,'celadon'),(.14,.198,'celadon'),(.068,.065,'jade')],28,key='metal')
    turn((4.953,-4.027,base),[(.089,.063,'jade'),(.122,.173,'467f73')],24)
    turn((4.721,-4.401,base),[(0,.115,'bronze'),(.034,.141,'gold'),(.068,.092,'bronze'),(.126,.163,'copper'),(.25,.185,'gold'),(.313,.172,'bronze'),(.423,.07,'gold'),(.49,.064,'bronze'),(.504,.101,'gold'),(.529,.091,'gold'),(.527,.072,'ink'),(.471,.049,'umber')],20,key='metal')
    def petal(p,d,w,s):
        u=V((cos(d),sin(d),0));v=V((-u.y,u.x,0));p=V(p)
        tip=p+s*(u*.088+Z*.026);knee=p+s*(u*.044+Z*.005)
        for t in (-1,1):
            a=p+s*(u*.045+v*t*w+Z*.023)
            face([p,knee,a][::t],'ae2045')
            face([knee,tip,a][::t],'petal')
    for j in range(3):
        for i in range(8):
            petal((4.946,-4.028,base+.128+j*.021),tau*i/8+j*.4,.021,1.28-.264*j)
    for i in range(7):
        turn((4.946+.024*cos(tau*i/7),-4.028+.024*sin(tau*i/7),base),[(.139,.004,'gold'),(.208,.004,'gold'),(.216,.007,'cream')],6)
    for z,rad,accent in [(.108,.152,'bronze'),(.137,.168,'gold'),(.267,.185,'gold'),(.288,.181,'bronze'),(.409,.084,'copper')]:
        turn((4.721,-4.401,base),[(z-.006,rad,accent),(z,rad+.004,'gold'),(z+.006,rad,accent)],20,caps=False)
    for j in range(68):
        t=U(0,1);x=4.7-t*3.14+U(-.25,.25);y=-3.75-.7*t+U(-.52,.58)
        if (x-4.721)**2+(y+4.401)**2<.037 or (x-4.953)**2+(y+4.027)**2<.054:continue
        petal((x,y,base+.003 if 3.65<x<5.3 and -4.7<y<-3.56 else deck+.004),U(0,tau),.022,U(.5,1.01))
def trim_joints():
    # End faces that meet exactly inside a joint disappear as a pair.
    from collections import Counter
    for group,name,org,vertices,polys,tints,uv in parts:
        ids=[tuple(sorted(p)) for p in polys]
        counts=Counter(ids)
        if len(counts)==len(polys): continue
        offset=0;retained=[];col=[];tex=[]
        for p,i in zip(polys,ids):
            if counts[i]==1:
                retained.append(p);col.extend(tints[offset:offset+len(p)]);tex.extend(uv[offset:offset+len(p)])
            offset+=len(p)
        polys[:]=retained;tints[:]=col;uv[:]=tex
    return parts

def assemble():
    if far:
        from skyline import outline
        outline()
        roof()
        return trim_joints()
    steps()
    for i,(x,y) in enumerate([(a,b) for a in (-5.94,-3.14,3.14,5.94) for b in (-4.98,4.98)]+[(a,b) for a in (-5.94,5.94) for b in (-2.56,2.56)]):
        column(x,y,i+1)
    frame();roof()
    if not far:traces()
    return trim_joints()
