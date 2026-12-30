"""Keep the painted surfaces and simplify the smaller silhouettes at island scale."""
from loom import *

def surfaces():
    # Preserve the exact vertices, tint and brush crop on each tile and the finial.
    # Cull the subpixel flecks and hidden clay returns at the sides of each tile.
    original=parts[:]
    parts.clear()
    for part in original:
        tag,name,origin,vertices,faces,tints,uvs=part
        if 'Gilded bud' in name:
            parts.append(part)
        if 'flat tiles' not in name:continue
        polys=[];inks=[];tex=[];start=0
        for poly in faces:
            end=start+len(poly)
            if tints[start][3] in (8,11):
                polys.append(poly);inks.extend(tints[start:end]);tex.extend(uvs[start:end])
            start=end
        parts.append((tag,name,origin,vertices,polys,inks,tex))

def eaves():
    for side,u,v,k in directions():
        section(5,side+' • fascia and boarding')
        a,b=(7.05,8.1) if k else (8.1,7.05)
        def coord(t,s):return u*t+v*b*(1-s)+Z*(hip(s)-.072)
        for j in range(8):
            s=j/8;q=min(.9999,(j+1)/8)
            x=a*(1-s);y=a*(1-q)
            for i in range(-4,4):
                lo=i/4;hi=(i+1)/4
                face([coord(x*lo,s),coord(y*lo,q),coord(y*hi,q),coord(x*hi,s)],'af5e36')
        rim=v*(b-.14)
        mural(rim-u*(a-.121)+4.27*Z,rim+u*(a-.121)+4.27*Z,.154,.208,'vine',16,skin=True)
        bar(rim-u*(a-.11)+4.452*Z,rim+u*(a-.11)+4.452*Z,.258,.079,'red',div=12)
        bar(rim-u*(a-.13)+4.228*Z,rim+u*(a-.13)+4.228*Z,.164,.105,'umber',div=12)
        section(6,side+' • ribbed hip and drops')
        corner=u*a+v*b
        for j in range(13):
            p=corner*(1-j/12)+Z*hip(j/12)
            ring=loop(p,-corner+Z*4,.156,6)
            if j:strip(last,ring,'e87432','clay')
            last=ring
        axis=corner.normalized()
        centre=corner+Z*4.532
        turn(centre,[(-.105,.155,'bronze'),(.053,.214,'gold'),(.136,.146,'copper')],8,axis-Z*.246,'metal')
        for i in (-1,0,1):
            stem=Z+Z.cross(axis)*i*.39
            turn(centre,[(.085,.075,'bronze'),(.28,.121,'copper'),(.665-.142*abs(i),.012,'gold')],5,stem,'metal')
        turn(corner-axis*.25,[(3.61,.021,'gold'),(3.77,.026,'bronze'),(3.80,.173,'gold'),(3.96,.095,'copper'),(4.03,.033,'bronze'),(4.39,.028,'gold')],6)

def outline():
    surfaces()
    section(1,'Foundation')
    box(0,0,16.95,14.87,-.57,.51,'a96d52','stone',8)
    box(0,0,17.02,14.93,-.061,.168,'a67e62','stone',12)
    for side,u,v,k in directions():
        x,y=(7.04,8.32) if k else (8.55,7.27)
        for i in range(12):
            t=x*(i-5.5)/6
            bar(u*(t-x/12+.004)+v*y+Z*.089,u*(t+x/12-.004)+v*y+Z*.089,
                .455,.094,tint('granite',U(.95,1.03)),'stone',kind=6)
    # A single painted lid. A second, nearly coplanar box top flickered in flight.
    q=octrect(0,0,16.16,14.04,deck,.025)
    strip(octrect(0,0,16.16,14.04,.103,.025),q,'granite','stone')
    face(q,(244,239,231),uv=[region('deck')(.5+p.x*118/2032,.5-p.y*118/2032) for p in q],kind=3)
    section(3,'Posts and bolsters')
    for x,y in posts:
        box(x,y,.96,.96,deck,.12,'granite','stone')
        box(x,y,.81,.81,.39,.161,'cf9672','stone')
        turn((x,y,0),[(.55,.41,'granite'),(.81,.338,'granite'),(.91,.34,'gold'),(1.05,.269,'red')],8,phase=pi/8)
        turn((x,y,0),[(1.04,.269,'teak'),(1.52,.274,'cd6b3a'),(2,.249,'cd6b3a'),(2.46,.226,'cd6b3a'),(2.64,.24,'cd6b3a')],8,key='post',phase=pi/8)
        f=region('band')
        strip(loop((x,y,2.64),Z,.24,8,pi/8),loop((x,y,2.80),Z,.236,8,pi/8),'paint',
              uv=lambda i:[f(i/8,1),f((i+1)/8,1),f((i+1)/8,0),f(i/8,0)])
        turn((x,y,0),[(2.8,.236,'red'),(2.93,.29,'gold'),(3.09,.31,'red'),(3.27,.45,'jade'),(3.34,.42,'gold')],8,phase=pi/8)
        box(x,y,.92,.92,3.333,.108,'a34528')
        box(x,y,.85,.85,3.44,.057,'gold')
        box(x,y,.596,.596,3.49,.48,'umber')
        for u in [(1,0,0),(-1,0,0),(0,1,0),(0,-1,0)]:
            bracket((x,y,3.965),u,simple=True)
    section(4,'Painted ties')
    for side,u,v,k in directions():
        x,y=(4.98,5.94) if k else (5.94,4.98)
        p=v*y+Z*3.977;span=(3.14,2.56)[k]
        for t,b in [(-x-.19,-span),(-span,span),(span,x+.19)]:
            mural(p+u*t,p+u*b,.425,.365,'birds' if t==-span else 'vine',12 if t==-span else 5,skin=True)
        bar(p-u*(x+.20)-Z*.019,p+u*(x+.20)-Z*.019,.410,.041,'gold',div=9)
        bar(p-u*(x+.22)+Z*.557,p+u*(x+.22)+Z*.557,.42,.27,'red',div=9)
        # Keep the short plate under the swept tiles, including at the hips.
        bar(p-u*x+Z*.868,p+u*x+Z*.868,.26,.37,'umber',div=8)
    eaves()
    section(7,'The morning string and garden service')
    for i in range(61):
        t=i/60
        ring=loop(strand(t),strand(t+.01)-strand(t-.01),.058,3)
        if i:strip(last,ring,flowers(i-1)[1],kind=12)
        last=ring
    turn(strand(.5),[(-.31,.02,'gold'),(-.26,.052,'gold'),(-.105,.047,'petal'),(.012,.024,'bronze')],5)
    x,y=4.48,-4.13
    ring=[(0,0),(1,0),(1,1),(0,1)]
    face([(x+(u-.5)*1.62,y+(v-.5)*1.12,deck+.021) for u,v in ring],'paint',uv=[region('mat')(u,1-v) for u,v in ring],kind=4)
    turn((4.953,-4.027,deck),[(.02,.079,'jade'),(.15,.227,'celadon'),(.2,.22,'cream')],8)
    turn((4.721,-4.401,deck),[(.02,.115,'bronze'),(.26,.185,'gold'),(.43,.07,'bronze'),(.54,.09,'gold')],8)
