"""Local metres. x east, y north, z elevation from the palace terrace."""
import math, random
from math import pi, cos, sin, sqrt, atan2, hypot
import numpy as np
from contextlib import contextmanager

TEAK, EBONY, RED, GRIT, LIME, JADE, BRICK, TILE, BRASS, FRET, LOTUS, WET, FLOOR, CLOTH, GREEN, IVORY, ART, FIRE, BLUE, BEAD, PETAL, SILK, SLATE, KNOT, BUD = range(25)
S=(-1,1)
rng=random.Random(31)
parts=[]
stack=[(0,0,0,1,0)]
lod=False
priority=1.
def group(name,weight=1.):
    global priority
    parts.append((name,[],[],[]))
    priority=weight
@contextmanager
def at(x,y,z=0,a=0):
    X,Y,Z=pos((x,y,z)); *_,c,s=stack[-1]
    stack.append((X,Y,Z,c*cos(a)-s*sin(a),s*cos(a)+c*sin(a)))
    yield
    stack.pop()
def pos(p):
    x,y,z=p
    X,Y,Z,c,s=stack[-1]
    return (X+x*c-y*s,Y+y*c+x*s,Z+z)
def poly(points,k,t=1,uv=None):
    _,P,F,U=parts[-1]
    F.append((len(P),len(points),k,t*priority))
    P.extend(map(pos,points))
    U.extend(uv if uv else [(0.,0.)]*len(points))
def quad(a,b,c,d,k,t=1):
    poly([a,b,c,d],k,t)
def box(x,y,z,w,d,h,k=TEAK,t=1,bottom=True,top=True):
    # z denotes the bottom. Long-axis UV frames are assigned by the painter.
    a,b=x-w/2,x+w/2; u,v=y-d/2,y+d/2; m=z+h
    p=[(a,u,z),(b,u,z),(b,v,z),(a,v,z)]
    q=[(a,u,m),(b,u,m),(b,v,m),(a,v,m)]
    for i in range(4): quad(p[i-1],p[i],q[i],q[i-1],k,t)
    if top: poly(q,k,t)
    if bottom: poly(p[::-1],k,t*.72)
def rod(a,b,w,d,k=TEAK,t=.6):
    x,y,z=a; X,Y,Z=b
    length=hypot(X-x,Y-y); r=hypot(length,Z-z)
    with at(x,y,z,atan2(Y-y,X-x)):
        p=[(u*(z-Z)*d/(2*r),v*w/2,u*length*d/(2*r)) for v,u in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        q=[(i+length,j,l+Z-z) for i,j,l in p]
        for i in range(4):quad(p[i-1],p[i],q[i],q[i-1],k,t)
        poly(p[::-1],k,t);poly(q,k,t)
def turned(x,y,levels,n=8,t=.65):
    # Alternating facets follow a turned timber or metal profile.
    for z,r,k in levels:
        q=[(x+r*cos((i+.5)*2*pi/n),y+r*sin((i+.5)*2*pi/n),z) for i in range(n)]
        if k is not None:
            for i in range(n):quad(p[i-1],p[i],q[i],q[i-1],k,t)
        p=q
    poly(q,k,t)
def carving(outline,thick,k,t=.7):
    p=[(x,-thick/2,z) for x,z in outline]
    q=[(x,thick/2,z) for x,z in outline]
    if sum(x*zz-xx*z for (x,z),(xx,zz) in zip(outline,outline[1:]+outline[:1]))<0:p.reverse();q.reverse()
    poly(p,k,t);poly(q[::-1],k,t)
    for i in range(len(p)):quad(q[i-1],q[i],p[i],p[i-1],k,t)
def finial(x,y,z,f=1,k=BRASS):
    levels=[(-.08,.145,None),(.04,.19,RED),(.075,.20,k),(.11,.105,k),(.21,.169,k),(.28,.158,k),(.41,.05,k),(.44,.071,k),(.59,.006,k)] if not lod else [(0,.16,None),(.25,.15,k),(.59,.005,k)]
    turned(x,y,[(z+u*f,r*f,c) for u,r,c in levels],8 if not lod else 5,.3)
def rosette(x,y,z,r):
    with at(x,y,z):
        for rad,offset,k in ((1,0,RED),(.84,.009,BRASS),(.62,.011,JADE),(.34,.017,BRASS)):
            poly([(r*rad*cos(i*pi/6),-offset,r*rad*sin(i*pi/6)) for i in range(12)],k,.25)
        for i in range(8):
            a=i*pi/4
            poly([(r*t*cos(a+b),-.014,r*t*sin(a+b)) for t,b in ((.16,0),(.58,-.21),(.72,0),(.58,.21))],IVORY,.25)
def post(x,y,h,hero=False,screen=False):
    # granite shoe, octagonal timber swelling into a flower and timber corbel
    s=1.39 if hero else (.81 if screen else 1.)
    with at(x,y):
        if lod:
            box(0,0,0,.36*s,.36*s,h,TEAK,0);box(0,0,h-.6*s,.7*s,.7*s,.52*s,RED,0);return
        box(0,0,0,.78*s,.78*s,.16*s,GRIT)
        box(0,0,.132*s,.72*s,.72*s,.059*s,RED)
        box(0,0,.16*s,.665*s,.665*s,.43*s,SLATE if hero else GRIT)
        if hero:
            box(0,0,.197*s,.683*s,.683*s,.057*s,FRET)
            box(0,0,.52*s,.68*s,.68*s,.05*s,BRASS)
            for i in range(4):
                with at(0,0,0,i*pi/2):rosette(0,-.334*s,.381*s,.137*s)
        levels=[(.56*s,.37*s,None),(.64*s,.416*s,GRIT),(.745*s,.25*s,GRIT),(.81*s,.262*s,BRASS),
                (.885*s,.248*s,RED),(.925*s,.256*s,BRASS),
                (h-1.12*s,.203*s,TEAK),(h-1.055*s,.248*s,BRASS),(h-.93*s,.223*s,RED),
                (h-.80*s,.358*s,TEAK),(h-.72*s,.36*s,BRASS),(h-.65*s,.256*s,RED)]
        turned(0,0,levels,12 if hero else 8)
        if hero:
            for iz in (1.044,h/s-1.255):
                turned(0,0,[(iz*s,.25*s,None),((iz+.044)*s,.265*s,BRASS),((iz+.085)*s,.252*s,RED)],12)
        box(0,0,h-.66*s,.62*s,.62*s,.34*s,RED)
        box(0,0,h-.35*s,1.37*s,.57*s,.25*s,TEAK)
        box(0,0,h-.13*s,.77*s,.77*s,.14*s,FRET)
        if hero:box(0,0,h-.143*s,2.47*s,.35*s,.147*s,TEAK)
        for j in (range(4) if hero else (0,2)):
            with at(0,0,h,j*pi/2):
                edge=[(.16,-.48),(.2,-1.39),(.33,-1.2),(.36,-1),(.52,-.84),(.75,-.79),(.86,-.61),(1.13,-.57),(1.26,-.34),(.58,-.31)]
                carving([(u*s,v*s) for u,v in edge],.235*s,TEAK)
                if hero:
                    with at(0,0):
                        carving([(s*u,v*s) for u,v in ((.25,-1.14),(.29,-.75),(.7,-.49),(1.16,-.415),(.68,-.635),(.435,-.79))],.246*s,BRASS)
                    for b in S:
                        with at(.66*s,b*.125*s,-.6*s,0 if b<0 else pi):rosette(0,0,0,.15*s)
                if hero:
                    rod((.286*s,0,-1.17*s),(.34*s,0,-.963*s),.251*s,.035*s,RED,.27)
                    rod((.34*s,0,-.963*s),(.516*s,0,-.809*s),.255*s,.031*s,RED,.27)
                    rod((.794*s,0,-.714*s),(.869*s,0,-.594*s),.251*s,.026*s,BRASS,.27)
                box(1.1*s,0,-.347*s,.32*s,.29*s,.246*s,RED,.25)
                box(1.1*s,0,-.126*s,.38*s,.34*s,.11*s,BRASS,.35)
def shutter(a,b,y,z,h,flip=1):
    x=(a+b)/2; w=b-a
    box(x,y,z,w,.21,.48,JADE)
    box(x,y,z+.48,w,.3,.12,RED)
    if not lod:box(x,y,z+.364,w,.228,.093,FRET)
    box(x,y,z+h-.15,w,.25,.15,TEAK)
    if lod:
        box(x,y,z+.6,w,.08,h-.79,EBONY,0);return
    # set back the top rail and cant the louvres below it
    m=round((h-.82)/.23)
    for j in range(m):
        u=j/m
        box(x,y+flip*(.26*u-.11),z+.68+u*(h-.82),w,.088,.102,TEAK,.65)
    for l in (-.29,0,.29):
        rod((x+l*w,y-flip*.11,z+.55),(x+l*w,y+flip*.15,z+h-.12),.11,.11,EBONY)
        box(x+l*w,y+flip*.11,z+h-.3,.155,.16,.082,BRASS,.3)
def fan(x,y,z,f):
    # Pierced, gabled vent backed with dark vertical laths
    with at(x,y,z):
        box(0,0,0,3.5*f,.21*f,.23*f,FRET)
        if not lod:
            for i in range(-7,8):
                u=i*.195*f; box(u,0,.22*f,.108*f,.13*f,(1.27-abs(i)*.153)*f,EBONY)
        for s in S:
            rod((s*1.87*f,-.145*f,.09*f),(0,-.145*f,1.63*f),.27*f,.22*f,RED)
            rod((s*1.87*f,-.17*f,.22*f),(0,-.17*f,1.76*f),.28*f,.071*f,BRASS)
            quad((0,-.12*f,1.68*f),(s*1.84*f,-.12*f,.17*f),(s*1.84*f,1.45*f,.17*f),(0,2.96*f,1.68*f),TILE)
        if not lod:rosette(0,-.198*f,.74*f,.475*f)
        finial(0,-.15*f,1.76*f,.71*f)
def roof(w,d,eave,rise,hero=False,vents=(),cap=False):
    if d>w:
        with at(0,0,0,pi/2):roof(d,w,eave,rise,hero,vents,cap)
        return
    a=w/2; b=d/2; r=max(.25,a-.91*b)
    # Slightly bellied four-plane hip. Roof pigment is parameterized in physical metres.
    def ring(u):
        X=a+(r-a)*u; Y=b*(1-u); H=eave+rise*(.72*u+.28*u*u)
        return [(-X,-Y,H),(X,-Y,H),(X,Y,H),(-X,Y,H)]
    with at(0,0):
        for j in range(4):
            with at(0,0,0,j*pi/2):
                A,B=(a,b) if j%2==0 else (b,a)
                box(0,-B+.115,eave-.34,2*A,.225,.34,RED)
                if not lod:
                    box(0,-B-.008,eave-.242,2*A+.035,.036,.155,FRET)
                    box(0,-B-.022,eave-.085,2*A+.058,.116,.094,BRASS)
                    box(0,-B+.38,eave-.445,2*A-.34,.13,.14,TEAK)
                    cnt=int(2*A/(.53 if hero else .73))
                    for i in range(cnt):
                        u=(2*(i+.5)/cnt-1)*(A-.28)
                        box(u,-B+.25,eave-.526,.15,.45,.21,TEAK,.25)
                        if hero:
                            box(u,-B+.012,eave-.481,.12,.036,.104,BRASS,.25)
                            if i%2==0:turned(u,-B+.16,[(eave-.78,.014,None),(eave-.635,.073,BRASS),(eave-.51,.033,BRASS)],6,.2)
    p=ring(0)
    for frac in ([1.] if lod else [.31,.7,1.]):
        q=ring(frac)
        for j in range(4):
            l=(j+1)%4
            face=[p[j],p[l],q[l],q[j]]
            if q[l]==q[j]:face.pop()
            # Carry tile rows across all three segments, including the small hips
            poly(face,TILE,1,[(pt[j%2],(b if j%2==0 else a)-abs(pt[(j+1)%2])) for pt in face])
            poly([(x,y,z-.115) for x,y,z in face[::-1]],TEAK,.59)
            if not lod or hero:
                X,Y,H=p[j];x,y,z=q[j]
                rod((X,Y,H+.036),(x,y,z+.036),.235 if hero else .174,.173 if hero else .144,RED,.65)
                if hero:rod((X,Y,H+.142),(x,y,z+.142),.107,.065,BRASS)
        p=q
    h=eave+rise
    box(0,0,h-.09,2*r+.75,.36,.29,RED)
    if not lod:
        box(0,0,h+.135,2*r+.68,.295,.112,BRASS if hero else GRIT)
        box(0,0,h+.24,2*r+.48,.19,.083,RED)
    for s in S:
        finial(s*(r+.21),0,h+(.555 if hero else .24),1.52 if hero else .89)
        if not lod:
            with at(s*(r+.2),0,h+(.29 if hero else 0),0 if s>0 else pi):
                carving([(0,0),(.48,.115),(.82,.5),(.84,.795),(.68,.545),(.42,.38),(0,.28)],.161,RED)
                rod((.34,0,.28),(.796,0,.62),.177,.065,BRASS)
        if hero:
            for u in vents:
                with at(0,0,0,0 if s<0 else pi):fan(u,-b+.16,eave-.036,1.09 if cap else .88)
    if hero:
        for u in [-.5,0,.5]:finial(u*r,0,h+.29,.91)
        if not lod:
            for j in range(4):
                x,y,z=ring(0)[j]
                with at(x,y,z,atan2(y,x)):
                    carving([(-.62,.08),(0,-.19),(.31,.07),(.475,.65),(.207,.35),(-.29,.24)],.216,RED)
                    rod((.12,0,.022),(.46,0,.59),.24,.061,BRASS)
    if hero and not lod:
        # Raised, stepped clay crest over the ridge. Its ends are higher than the back.
        for s in S:
            span=r+.18
            def z1(u):return h+.281+.37*u**4
            outline=[(0,h+.19),(s*span,h+.19)]+[(s*span*u,z1(u)) for u in (1.,.95,.881,.78,.64,.49,.26,0)]
            carving(outline,.228,RED,.7)
            for i in range(10):
                u=i/10;v=(i+1)/10
                rod((u*s*span,0,z1(u)),(v*s*span,0,z1(v)),.248,.068,BRASS,.3)
        # Projecting tiles at the eave. Vary the cut and lip a few centimetres.
        for j in range(4):
            with at(0,0,0,j*pi/2):
                A,B=(a,b) if j%2==0 else (b,a)
                count=round(2*A/.355)
                for i in range(count):
                    L=-A+2*A*i/count;R=L+2*A/count
                    depth=.083+.019*sin(i*1.84+j)+.016*sin(L*2.31)
                    top=eave+.018+.011*sin(i*2.872);front=-B-depth
                    k=RED if i%4 else TEAK
                    quad((L,front,top),(R,front,top),(R,-B+.16,eave+.054),(L,-B+.16,eave+.054),k,.24)
                    poly([(L,front,top),(L,front,top-.047),(.42*L+.58*R,front,top-.084),(R,front,top-.063),(R,front,top)],k,.22)
def base(w,d,h,stone=FLOOR):
    box(0,0,-.09,w-.145,d-.145,h-.043,GRIT,.76,False,False)
    box(0,0,h-.133,w,d,.133,stone,1,False)
    if h>.8 and not lod:
        box(0,0,.09,w+.14,d+.14,.18,GRIT)
        box(0,0,.345,w-.03,d-.03,.174,RED)
        box(0,0,h-.288,w-.03,d-.03,.12,FRET)
def circuit(name,x0,x1,y,d,e,h=.44,screen=0,room=False,axis=0,spine=False,door=None):
    w=x1-x0
    with at((x0+x1)/2 if not axis else y,y if not axis else (x0+x1)/2,0,axis):
        group(name+' / veranda',1 if not spine else .9)
        h-=.014 if spine else 0.
        base(w+.03,d-.89,h)
        n=round((w-2.3)/3.94)
        v=(d-2.37)/2
        steps=[(i/n-.5)*(w-2.3) for i in range(n+1)]
        for j,side in enumerate(S):
            box(0,v*side,e-.59,w-1.36,.375,.525,TEAK)
            if not lod:box(0,v*side,e-.633,w-1.38,.4,.087,FRET)
            for i,a in enumerate(steps):
                junction=name.startswith(('04','05')) and min(abs(a+(x0+x1)/2-q) for q in (-87.6,-22.2,28.2,87.9))<1.67
                if not junction:
                    with at(a,v*side,h):post(0,0,e-h-.59)
                elif not lod:
                    # The tie beam is borne by the adjacent pair in the cross walk.
                    box(a,v*side,e-.81,.71,.49,.239,RED)
                if i==n:continue
                b=steps[i+1]
                centre=(x0+x1+a+b)/2
                if (not name.startswith("05") or min(abs(centre-q) for q in (-87.6,-22.2,28.2,87.9))>3.67) and (not spine or abs(centre-30.8)>3.2) and (not name.startswith("06") or abs((a+b)/2+4.5)>3.4) and screen==side and i not in (0,n,n//2,n-1) and i%4!=1:
                    shutter(a,b,v*side,h,e-h-.59,side)
            if room and side==-1:box(0,-d/2+.16,-.055,w-.68,.96,.29,GRIT)
        for i,a in enumerate(steps):
            box(a,0,e-.392,.22,d-.66,.27,RED,.85)
            if not lod:
                for s in S:rod((a,s*(v+.62),e-.205),(a,0,e+.486*(d/2-1)),.15,.22,EBONY,.56)
        if room:
            group(name+' / chambers',1.13)
            # Private suite with an open side aisle, offset doors and solid crosswalls.
            total=4 if w>52 else 3
            L=w-6.7; span=L/total; ry=d*.235;front=-.84
            for i in range(total+1):
                a=-L/2+span*i
                box(a,(front+ry)/2,h,.25,ry-front+.26,e-h,JADE)
                if i==total:break
                m=a+span/2
                box(m,ry,h,span,.28,e-h,JADE)
                box(m,front,h+2.98,span,.32,e-h-2.98,JADE)
                for s in S:
                    width=span/2-1.055
                    b=m+s*(1.055+.5*width)
                    box(b,front,h,width,.31,1.108,JADE)
                    box(b,front,h+2.46,width,.31,.52,JADE)
                    for side in S:
                        box(b+side*(.368+width*.25),front,h+1.108,width*.5-.736,.31,1.352,JADE)
                    box(b,front-.04,h,width,.39,.44,GRIT)
                    box(b,front-.16,h+.49,width,.091,.099,FRET)
                    box(m+s*1.11,front-.08,h,.2,.53,3.03,RED)
                    if not lod:
                        box(m+s*1.015,front-.16,h,.048,.43,3.01,BRASS)
                        box(b,front,h+1.052,1.65,.58,.115,RED)
                        box(b,front,h+2.454,1.65,.43,.109,TEAK)
                        for t in S:box(b,front-.211,h+1.77+t*.69,1.77,.171,.159,RED)
                        for j in range(7):box(b+(j-3)*.212,front-.223,h+1.15,.061,.079,1.357,TEAK,.42)
                        box(b,ry-.21,h+.02,2.65,1.33,.26,TEAK)
                        box(b,ry-.26,h+.28,2.57,1.16,.084,GREEN)
                box(m,front-.13,h+2.91,2.64,.48,.23,FRET)
                if not lod:
                    for sign in S:
                        box(m+sign*1.19,ry-.249,h,.306,.263,.329,GRIT)
                        box(m+sign*1.19,ry-.249,h+.32,.336,.283,.115,FRET)
                        box(m+sign*1.19,ry-.25,h+3.18,.234,.223,.125,BRASS)
                    box(m,ry-.22,h+.582,2.28,.266,.128,FRET)
                if i==1:
                    box(m,ry-.19,h+.88,1.55,.115,2.24,ART,1.6)
                else:
                    box(m,ry-.19,h+.88,1.98,.115,1.98,LOTUS)
                if not lod:
                    for sign in S:
                        box(m+sign*1.19,ry-.24,h,.17,.19,3.57,RED)
                        box(m+sign*1.19,ry-.22,h+2.98,.203,.22,.13,BRASS)
                    box(m,ry-.24,h+3.45,2.86,.39,.18,FRET)
                    box(m,ry-1.54,h+.011,2.23,1.82,.048,SILK)
                    # Low writing stand and bundles tied in dark cord.
                    with at(m-2.094,ry-1.546,h):
                        for sign in S:box(sign*.518,0,0,.125,.67,.357,TEAK)
                        box(0,0,.357,1.359,.77,.117,RED)
                        for j in range(3):
                            box(.071,-.05,.474+j*.046,.63,.203,.044,LIME)
                        for sign in S:box(.071+sign*.211,-.05,.473,.037,.21,.145,EBONY)
                    lamp(m+1.59,ry-1.549,h,1.17)
        group(name+' / tilework',.79)
        roof(w+.29,d,e,d*.268,False,(-.29*w,.29*w))
        if room:
            for b in (-w*.27,w*.27): fan(b,-d/2+.08,e,.825)
def surroundings():
    xs=[-87.6,-22.2,28.2,87.9]
    for i,x in enumerate(xs):
        circuit('03 · Spine '+str(i+1),-2.39,47.9,x,9.68,5.07,axis=pi/2,screen=(1 if i in (1,3) else -1),spine=True)
    for i,(a,b) in enumerate(zip(xs,xs[1:])):
        circuit('04 · North suite '+str(i+1),a-1,b+1,47.7,10.8,5.535,room=True)
    for i,(a,b) in enumerate(((-88.75,-15.65),(15.65,89.05))):
        circuit('05 · South walk '+str(i+1),a,b,-3.16,7.69,4.63,screen=-1)
    circuit('06 · Reading gallery',-14.25,23.25,12.3,6.6,3.92,screen=-1)
    circuit('07 · Eastern apartments',40.05,83.55,30.9,10.8,4.77,room=True)
    group('07b · Linking porches',1.)
    for a,b,y in ((-18.3,-14.04,12.3),(23.03,24.35,12.3),(32.26,40.34,30.9)):
        w=b-a
        with at(.5*(a+b),y):
            base(w,4.67,.40)
            for side in S:
                box(0,side*1.96,3.16,w+.6,.28,.33,TEAK)
                if w>6:
                    with at(0,side*1.96,.4):post(0,0,2.76,False,True)
            roof(w+.48,5.16,3.66,1.22)
    group('08 · Walled precinct',1.)
    def wall(a,b,y,angle):
        with at((a+b)/2 if not angle else y,y if not angle else (a+b)/2,0,angle):
            length=b-a
            count=round(length/14.9)
            box(0,0,-2.081,length,1.21,2.29,GRIT,.79)
            box(0,0,.197,length,1.096,.367,GRIT,.79)
            if not lod:
                box(0,0,-.178,length,1.325,.157,RED)
                box(0,0,-.982,length,1.392,.138,WET)
            box(0,0,.55,length,.84,1.96,BRICK)
            box(0,0,2.51,length,1.05,.206,LIME)
            box(0,0,2.716,length,.86,.12,RED)
            if not lod:box(0,0,2.298,length,.97,.12,FRET)
            for i in range(count+1):
                x=(i/count-.5)*length
                if angle and i in (0,count):continue
                box(x,0,-.35,1.29,1.29,3.36,BRICK)
                box(x,0,0,1.52,1.52,.58,GRIT)
                box(x,0,2.79,1.49,1.49,.28,LIME)
                box(x,0,3.07,1.17,1.17,.215,RED)
                if not lod:
                    finial(x,0,3.286,.97,GRIT)
                    for s in S:
                        with at(x,.653*s,1.719,0 if s<0 else pi):
                            box(0,0,-.664,.826,.093,1.348,RED)
                            rosette(0,-.056,0,.343)
    wall(-97.2,97.2,57,0)
    for s in S:
        wall(-13.8,57,s*97.2,pi/2)
        wall(*sorted([s*4.2,s*97.2]),-13.8,0)
        for y in (-13.8,57):
            with at(s*97.2,y):
                box(0,0,-2.09,2.04,2.04,5.77,BRICK)
                box(0,0,-2.09,2.35,2.35,2.53,GRIT)
                box(0,0,3.44,2.3,2.3,.29,FRET)
                box(0,0,3.73,2,2,.77,TEAK)
                box(0,0,4.01,2.68,2.68,.14,RED)
                roof(3.62,3.62,4.47,1.15)
    tanks=[(-50.7,21,24,22.5),(6.6,28.5,24.6,18),(60.9,10.2,22.8,18.6)]
    for label,(x,y,w,d) in zip(('Western','Inner','Eastern'),tanks):
        group('09 · '+label+' pool',1.22)
        with at(x,y):
            for i in range(8):
                j=i
                a=w-j*1.08;b=d-j*1.08;z=.07-1.8*j/7
                for s in S:
                    for side in range(2):
                        length=a if not side else b-1.08
                        k=WET if j>=4 else GRIT
                        with at(0,0,0,side*pi/2):
                            off=s*((b if not side else a)/2-.27)
                            box(0,off,-2.069+j*.001,length,.54,z+2.069-j*.001,k,1,False)
                            if not lod:
                                box(0,off-.235*s,z-.077,length,.096,.06,SLATE if j<4 else WET,.63)
            for a in S:
                for b in S:
                    with at(a*(w/2-.31),b*(d/2-.32),.07):
                        box(0,0,0,.79,.79,.22,GRIT)
                        box(0,0,.22,.62,.62,.35,JADE)
                        box(0,0,.57,.78,.78,.12,FRET)
                        finial(0,0,.69,1.36)
    # Dress the terrace with jointed flagstones. Split at the exact outer limits of each tank.
    group('10 · Paving',.85)
    def pave(x0,y0,x1,y1):
        box((x0+x1)/2,(y0+y1)/2,-.12,x1-x0,y1-y0,.147,SLATE,1,False)
    for (x,y,w,d),a,b in zip(tanks,[-97.21,-22.2,28.2],[-22.2,28.2,97.21]):
        pave(a,-13.9,x-w/2,57);pave(x+w/2,-13.9,b,57)
        if abs(x-6.6)<.1:
            pave(x-w/2,-9.26,x+w/2,y-d/2)
            pave(4.91,-13.9,x+w/2,-9.26)
            box((x-w/2+4.91)*.5,-11.58,-.12,4.91-(x-w/2),4.64,.147,SLATE,4.46,False)
        else:pave(x-w/2,-13.9,x+w/2,y-d/2)
        pave(x-w/2,y+d/2,x+w/2,57)
def gate():
    group('01 · Gate of the two standards',1.65)
    with at(0,-13.8):
        for s in S:
            with at(s*3.045,0):
                box(0,0,-.53,1.99,3.64,4.52,BRICK)
                for z,w,h,k in ((.02,2.32,.33,GRIT),(.35,2.24,.21,LIME),(.575,2.07,.11,FRET),(3.29,2.15,.15,FRET),(3.44,2.35,.2,GRIT),(3.64,2.46,.34,RED)):
                    box(0,0,z,w,w+1.54,h,k)
                for b in S:
                    with at(0,1.96*b,.55,0 if b<0 else pi):
                        post(0,0,3.45)
                        if not lod:
                            for c in S:box(.716*c,.12,.386,.28,.094,2.02,FRET)
                if not lod:
                    with at(-s*1.024,0,0,pi/2*-s):
                        box(0,0,1.1,1.42,.072,1.99,ART,2.32)
                        for u in S:
                            box(u*.761,0,1.01,.098,.104,2.16,RED)
                            box(0,0,2.095+u*1.046,1.6,.128,.11,BRASS)
            with at(s*27.6,-1.8):
                box(0,0,-2.085,1.487,1.487,2.345,GRIT)
                box(0,.77,-2.081,1.22,1.26,2.142,GRIT)
                box(0,0,.174,1.574,1.574,.147,RED)
                box(0,0,.26,1,1,.75,RED)
                box(0,0,1,.98,.98,.15,FRET)
                turned(0,0,[(1.12,.23,None),(1.43,.197,BRASS),(2.94,.133,TEAK),(11.79,.079,TEAK),(11.96,.15,BRASS)],8)
                finial(0,0,11.96,1.35)
                rod((-.18,0,11.72),(2.12,0,11.72),.081,.08,BRASS)
                cloth(1,0,11.7,1.88,8.96,1,True)
        if not lod:
            with at(0,-2.298):offering(4.61,3.847,.51,.83)
        box(0,0,3.99,9.84,4.19,.4,TEAK)
        box(0,0,4.12,9.77,4.28,.27,FRET)
        roof(11.18,5.34,4.63,1.405,True,())
        for i in range(3):
            box(0,-2.97+i*.37,-.38,5.9-1.28*i,.41,.46+i*.082,GRIT)
        box(0,-.115,.03,4.37,4,.218,FLOOR,3.27)
        box(0,-.28,-2.087,8.49,5.567,2.122,GRIT)
        for k in range(9):
            box(0,-3.269-k*.348,-2.091,6.34+.266*k,.351,2.112-.217*k,GRIT)
        for side in S:
            box(side*3.772,-2.94,-2.091,1.326,1.707,2.386,GRIT)
            box(side*3.772,-2.94,.27,1.432,1.731,.178,RED)
            finial(side*3.772,-3.094,.448,1.143)
            rod((side*3.133,-3.28,.187),(side*4.27,-6.127,-1.531),.375,.29,RED)
            for i in range(9):
                box(side*(3.14+i*.136),-3.269-i*.348,-2.09,.42,.372,2.211-i*.217,GRIT)
            box(side*4.272,-6.139,-2.094,.59,.62,.641,GRIT)
            finial(side*4.272,-6.139,-1.445,.754,GRIT)
        for s in S:
            box(0,1.82*s,3.802,5.01,.59,.31,RED)
            box(0,1.82*s,3.717,5.09,.65,.091,BRASS)
            with at(0,s*2.19,4.00,pi if s>0 else 0):
                rosette(0,0,0,.473)
                for side in S:
                    with at(2.037*side,0,-.15,pi if side>0 else 0):
                        carving([(0,0),(.9,0),(.924,-.179),(.63,-.23),(.5,-.41),(.23,-.53),(.157,-.94),(0,-1.024)],.26,TEAK)
                        rosette(.237,-.132,-.245,.182)
        for i in range(-4,5):box(i*.507,0,3.856,.143,3.47,.151,RED)
        for i in range(-3,4):
            box(i*.524,-2.212,4.48,.29,.24,.12,RED)
def offering(span,z,fall,size=1.):
    """A tied jasmine strand. Compact clusters break up the dark lintel."""
    r=random.Random(round(span*301))
    steps=int(span/(.084*size))
    def curve(t):
        return ((t-.5)*span,-.05-.16*sin(t*pi),z-4*t*(1-t)*fall+.018*sin(t*13))
    def bud(x,y,z,d,k):
        a=r.random()*2*pi
        # Overlapping serrated petals, in front of the denser tied core.
        if k in (CLOTH,PETAL,IVORY) and d>.072:
            for j in range(5):
                angle=j*pi*.4+a
                def loc(length,width,rise):
                    return (x+d*(length*cos(angle)-width*sin(angle)),y-d*rise,z+d*(length*sin(angle)+width*cos(angle)))
                poly([loc(.08,.02,1.22),loc(.54,-.34,.88),loc(1.14,.05,.71),loc(.65,.31,1.02)],k,.04)
        v=[(x+d*cos(a+i*pi/2),y+d*sin(a+i*pi/2),z+r.uniform(-.14,.14)*d) for i in range(4)]
        for j in range(4):
            poly([v[j-1],v[j],(x,y-.15*d,z+d*.96)],k,.04)
            poly([v[j],v[j-1],(x,y+.07*d,z-d*.95)],k,.04)
    for i in range(steps+1):
        t=i/steps
        x,y,h=curve(t)
        accent=min(abs(t-j/4) for j in range(5))
        k=CLOTH if accent<.036 else (BEAD if accent<.059 else IVORY)
        d=r.uniform(.073,.115)*size
        bud(x,y,h,d,k)
        for j in (-1,1):bud(x+r.uniform(-.031,.031),y-d*.51,h+j*.67*d,d*r.uniform(.55,.83),PETAL if k==CLOTH and r.random()>.47 else k)
        if r.random()<.33:
            side=r.choice(S)
            poly([(x-.034,y,h),(x+.049,y+.038,h),(x+.13*side,y-.11,h-.25*size),(x-.038,y-.042,h-.125*size)],GREEN,.13)
    for t in (0.,.25,.5,.75,1.):
        x,y,h=curve(t)
        for i in range(1,5 if t!=.5 else 8):
            bud(x+.017*sin(i*1.32),y,h-i*size*.093,size*(.081+.028*r.random()),[CLOTH,BEAD,IVORY,IVORY][i%4])
def petal_drift(x,y,z,spread,n,seed):
    r=random.Random(seed)
    for i in range(n):
        a=r.uniform(0,2*pi);d=r.random()**1.7*spread
        with at(x+cos(a)*d,y+sin(a)*d*.64,z+.002+r.random()*.009,r.random()*2*pi):
            u=r.uniform(.03,.071)
            p=[(0,0,0),(.7*u,-.44*u,.12*u),(1.38*u,-.28*u,.31*u),(1.47*u,.21*u,.39*u),(.44*u,.37*u,.08*u)]
            poly(p,r.choice([PETAL,PETAL,CLOTH,IVORY,BEAD]),.02)
def cloth(x,y,z,w,h,wind=0,standard=False,k=CLOTH):
    n=22 if not lod else 7;m=19 if not lod else 10
    def corner(i,j):
        u=i/n;v=j/m
        gust=wind*v*(1.24+.64*sin(v*7+u*.97))
        return (x+w*(u-.5)+gust,y+w*(.057*sin(u*17+v*4)+.066*sin(u*7+v*2))*(.45+v)+.37*gust,z-v*(h+(.617 if standard else .263)*sin(pi*u)**2)+.085*v*sin(u*12+v*4))
    for j in range(m):
        for i in range(n):
            kind=27 if standard else 26 if k==GREEN else 25
            poly([corner(i,j+1),corner(i+1,j+1),corner(i+1,j),corner(i,j)],kind,0,[(i/n,(j+1)/m),((i+1)/n,(j+1)/m),((i+1)/n,j/m),(i/n,j/m)])
    if not lod:
        for i in range(1,n,2):
            u,v,p=corner(i,m);turned(u,v,[(p-.238,.015,None),(p-.17,.044,BRASS),(p,.016,RED)],5,.2)
def parrot():
    # A thumb-sized brass parakeet, cast as the handle of the lamp.
    turned(0,0,[(0,.071,None),(.035,.086,BRASS),(.075,.048,RED),(.099,.075,BRASS)],10)
    rod((-.083,0,.098),(.078,0,.098),.047,.025,BRASS)
    outline=[(-.236,.085),(-.127,.177),(-.077,.242),(-.036,.264),(-.025,.313),(.014,.346),(.064,.356),(.107,.338),(.132,.296),(.113,.252),(.083,.233),(.096,.184),(.077,.149),(.032,.121),(-.054,.127)]
    # Both flanks taper into a rounded breast and crown, retaining a crisp beak.
    for sign in S:
        def hull(u,x,y,z):return (.013+(x-.013)*u,y*sign,.217+(z-.217)*u)
        for r0,r1,q0,q1 in ((1,.89,.0,.026),(.89,.72,.026,.039),(.72,.35,.039,.051),(.35,0,.051,.057)):
            for i,(x,z) in enumerate(outline):
                X,Z=outline[i-1]
                points=[hull(r0,X,q0,Z),hull(r0,x,q0,z),hull(r1,x,q1,z)]
                if r1:points.append(hull(r1,X,q1,Z))
                poly(points if sign>0 else points[::-1],BRASS,.24)
    carving([(.103,.32),(.152,.318),(.171,.285),(.151,.254),(.147,.278),(.118,.28)],.066,RED)
    carving([(-.207,.095),(-.076,.123),(.033,.198),(.003,.238),(-.062,.215)],.117,JADE)
    for j in range(3):
        with at(.006-j*.026,0,.208-j*.009):
            carving([(.001,.006),(-.011,.014),(-.033,-.009),(-.017,-.008)],.119,BRASS)
    carving([(-.161,.123),(-.061,.165),(-.015,.2),(-.055,.189)],.122,BRASS)
    for s in S:
        with at(.071,s*.052,.302,0 if s<0 else pi):
            for r,y,k in [(.028,-.002,IVORY),(.021,-.004,RED),(.013,-.006,EBONY),(.004,-.008,IVORY)]:
                poly([(r*cos(i*pi/6),y,r*sin(i*pi/6)) for i in range(12)],k,.3)
        rod((s*.031,0,.099),(s*.032,0,.139),.017,.021,BRASS)
    carving([(.004,.241),(.028,.232),(.078,.248),(.095,.259),(.085,.239),(.03,.216),(.004,.225)],.113,RED)
def lamp(x,y,z,h):
    with at(x,y,z):
        turned(0,0,[(0,.37,None),(.108,.386,BRASS),(.19,.221,BRASS),(.28,.176,RED),(.34,.202,BRASS),(.491,.08,BRASS),(h-.29,.063,BRASS),(h-.21,.145,BRASS),(h-.185,.103,BRASS),(h-.065,.334,BRASS),(h,.371,BRASS)],12)
        if h>1.4:
            with at(0,0,h,pi/5 if x<0 else pi*.8):parrot()
        else:finial(0,0,h,.58)
        for j in range(5):
            with at(0,0,h,j*2*pi/5):
                turned(.308,0,[(-.004,.041,None),(.005,.042,RED),(.016,.023,EBONY),(.028,.013,EBONY)],8)
                if h>1.4:
                    for X,Z,R in ((.306,.024,.011),(.302,.043,.02),(.303,.055,.018),(.309,.068,.013),(.313,.091,.006),(.309,.126,.0006)):
                        q=[(X+R*cos(i*pi/4),R*sin(i*pi/4),Z) for i in range(8)]
                        if Z>.024:
                            for j in range(8):quad(p[j-1],p[j],q[j],q[j-1],FIRE,.1)
                        p=q
                else:turned(.308,0,[(.024,.012,None),(.058,.019,FIRE),(.117,.001,FIRE)],6,.2)
def audience():
    group('02a · Hall / stair and floor',2.1)
    base(30.10,14.59,1.04)
    for s in S:
        with at(0,0,0,0 if s<0 else pi):
            for i in range(6):
                box(0,-9.17+i*.34,-.09,9.52-i*.47,.357,.285+.169*i,GRIT)
                box(0,-9.32+i*.34,.14+.169*i,9.54-i*.47,.058,.057,LIME,.7)
            for t in S:
                with at(t*4.997,-8.19):
                    box(0,0,.02,.624,2.05,.64,GRIT)
                    rod((0,-1,.66),(0,1.02,1.36),.65,.298,RED)
                    finial(0,-.926,.824,1.04)
    group('02b · Hall / carved columns',1.96)
    xs=(-13.52,-9.72,-5.9,-2.15,2.15,5.9,9.72,13.52)
    for j,v in enumerate((-6.35,-2.79,2.79,6.35)):
        inner=j in (1,2)
        e=6.99 if inner else 5.849
        for i,x in enumerate(xs):
            with at(x,v,1.04):
                post(0,0,e-1.04,True)
            if not inner and i in (0,6):shutter(x,xs[i+1],v,1.04,e-1.04,-1 if v<0 else 1)
        # Separate the outer lengths so they can drop under the two short hips.
        def beam(y,z,length,d,h,k):
            if not inner:return box(0,y,z,length,d,h,k)
            box(0,y,z,19.44,d,h,k)
            span=length*.5-9.72
            for side in S:box((9.72+.5*span)*side,y,z,span,d,h,k)
        beam(v,e,28.69,.55,.471,TEAK)
        beam(v,e+.106,28.78,.586,.226,FRET)
        if inner:
            beam(v,e+.47,28.63,.59,.3,RED)
            for sign in S:beam(v+sign*1.525,e-.074,28.17,.243,.27,TEAK)
    group('02c · Hall / painted ceiling',1.415)
    for x in xs:
        box(x,0,5.95,.49,15.88,.34,RED)
        for s in S:
            rod((x,s*7.64,6.19),(x,s*2.89,7.35),.415,.26,TEAK)
    if not lod:
        for i in range(7):
            x=(xs[i]+xs[i+1])/2; w=xs[i+1]-xs[i]
            for j in range(-1,2):
                y=j*1.854
                box(x,y,7.59,w-.2,1.85,.165,LOTUS,1.42)
                box(x,y-.91,7.436,w,.137,.179,TEAK)
                box(x,y,7.47,.161,1.85,.15,TEAK)
            box(xs[i],0,7.41,.286,5.57,.36,RED)
        for j in range(35):
            x=(j-17)*.79
            for s in S:rod((x,s*7.85,6.148),(x,s*2.84,7.63),.159,.154,EBONY)
    # Fold the end bays down into the hip. Keep the outer lintels and aisle intact.
    for _,points,_,_ in parts[-2:]:
        for i,(x,y,z) in enumerate(points):
            if abs(x)>9.72 and z>5.51 and abs(y)<5.34:
                dz=.222*(abs(x)-9.72)*min(1.,(z-5.51)/1.13)
                points[i]=(x,y,z-dz)
    group('02d · Hall / clerestory',1.52)
    roof(31.8,16.2,6.515,3.19,True,(-10.27,10.27))
    for s in S:
        box(0,s*3.246,8.11,23.5,.26,1.18,EBONY)
        box(0,s*3.286,8.28,23.56,.28,.17,FRET)
        for i in range(-20,21):
            box(i*.557,s*3.407,8.23,.173,.159,1.1,RED)
        box(s*11.6,0,8.18,.34,6.42,1.05,TEAK)
    roof(25.56,8.32,9.378,2.72,True,(0,),True)
    if lod:return
    group('02e · Hall / silk and lamps',1.72)
    for side in S:
        for i in (-1,1):
            cloth(i*7.815,side*6.588,5.83,2.09,2.72,.18,False,GREEN)
            cloth(i*3.95,side*6.62,5.845,1.255,1.886,.17)
            lamp(i*3.385,side*6.938,1.04,1.472)
        for bay in (4.57,):
            with at(side*13.52,bay,1.04,pi/2):
                shutter(-1.79,1.79,0,0,4.57)
    for side in S:
        with at(0,side*6.93,0,0 if side==-1 else pi):
            offering(4.34,5.513,.883)
            for sign in S:
                with at(sign*4.019,0):offering(3.73,5.466,.65,.846)
    for side in S:
        petal_drift(side*3.25,-6.74,1.04,.72,47,137+side)
        petal_drift(side*1.74,-7.468,1.04,.122,14,37+side)
    group('02f · Hall / western dais',2.3)
    # A seat of audience faces across the aisle. Its canopy is suspended clear of the bird route.
    with at(-9.5,0,1.04,pi/2):
        box(0,0,0,5.44,5.78,.196,GRIT)
        box(0,.36,.196,4.93,5.23,.237,RED)
        box(0,.36,.365,4.97,5.27,.125,FRET)
        box(0,.52,.49,4.57,4.85,.145,TEAK)
        box(0,.52,.635,3.96,4.364,.033,SILK)
        petal_drift(0,-1.168,.668,.863,78,301)
        for x in (-1.605,1.605):
            lamp(x,-1.873,.49,1.365)
            box(x,1.861,.64,.28,.32,4.2,TEAK)
        for s in S:
            cloth(s*1.236,1.8,4.87,.692,3.76,0,False,GREEN)
        box(0,1.98,.618,3.25,.155,4.24,RED)
        box(0,1.841,1.401,1.982,.108,3.13,ART,2.72)
        for s in S:
            box(s*1.001,1.811,1.349,.067,.175,3.274,BRASS)
            box(0,1.811,2.965+s*1.592,2.068,.186,.071,FRET)
        box(0,1.87,4.681,3.74,.523,.26,FRET)
        for s in S:
            for t in S:
                x=s*.936;y=t*.456+.183
                turned(x,y,[(.655,.129,None),(.77,.137,BRASS),(.86,.081,TEAK),(.993,.127,BRASS),(1.17,.089,TEAK)],10)
                finial(x,y,1.516,.528)
                box(x,y,1.245,.138,.139,.287,BRASS)
            box(s*.935,.2,1.52,.189,1.176,.093,RED)
            box(s*.935,.2,1.602,.17,1.163,.045,BRASS)
        box(0,.173,1.06,2.14,1.214,.184,FRET)
        box(0,.173,1.244,1.864,1.113,.126,CLOTH)
        box(0,.765,1.328,1.884,.178,.468,GREEN)
        # A silk parasol with individual gores, silk scallops and copper drops.
        h=4.626
        turned(0,.21,[(h,.034,None),(6.52,.034,BRASS)],8)
        for i in range(24):
            def P(j,r,z):return (r*cos(j*pi/12),.21+r*sin(j*pi/12),z)
            a=P(i,1.534,h-.337);b=P(i+1,1.534,h-.337)
            poly([(0,.21,h),a,b],IVORY if i%2 else LIME)
            rod((0,.21,h-.035),a,.024,.044,BRASS,.37)
            poly([a,P(i,1.529,h-.52),P(i+.5,1.535,h-.604),P(i+1,1.529,h-.52),b],RED)
            X,Y,Z=P(i+.5,1.53,h-.653)
            turned(X,Y,[(Z-.12,.017,None),(Z-.067,.052,BRASS),(Z+.067,.023,BRASS)],6,.22)
def design(far=False):
    global lod
    lod=far;parts.clear()
    gate();audience();surroundings()
    return parts
if __name__=='__main__':
    design()
    for name,P,F,U in parts:
        print(name,len(P)-2*len(F))
    print('all',sum(len(P)-len(F)*2 for _,P,F,U in parts))
