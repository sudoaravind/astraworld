"""Paint an atmospheric cyclorama, matching the studio view direction.
The sweep, shallow water and framing leaves all stay in collection 08."""
import numpy as np
from random import Random
from math import *
from PIL import Image,ImageDraw,ImageFilter
r=Random(724);U=r.uniform
W,H=8192,1880
def col(s):return tuple(bytes.fromhex(s)) if isinstance(s,str) else s
def tint(c,b):
    return tuple(max(0,min(255,int(v*b))) for v in col(c))
def mix(a,b,t):
    t=min(1,max(0,t))
    return tuple(int(x+(y-x)*t) for x,y in zip(col(a),col(b)))
def eye(x):
    return exp(-((x-2860)/512)**2)+.82*exp(-((x-3840)/465)**2)+.37*exp(-((x-6410)/571)**2)
# The lightest break in the valley is seen through the centre of the pavilion.
def sky():
    y=np.arange(H)[:,None]/H
    alpha=np.minimum(1,y/.78)**1.4
    cold=col('217991')+alpha*(np.float32(col('bae0db'))-col('217991'))
    warm=col('5895a8')+alpha*(np.float32(col('fff1c9'))-col('5895a8'))
    canvas=Image.new('RGB',(W,H))
    for x in range(0,W,256):
        a=np.array([min(1,eye(t)*1.1) for t in range(x,x+256)],'f')
        c=cold[:,None,:]+(warm-cold)[:,None,:]*a[None,:,None]
        canvas.paste(Image.fromarray(c.astype('uint8')),(x,0))
    return canvas
im=sky();d=ImageDraw.Draw(im)
def pick(x,y):return im.getpixel((max(0,min(W-1,int(x))),max(0,min(H-1,int(y)))))
def cut(x,y,l,b,a,c,rag=.18):
    ex=cos(a);ey=sin(a)
    z=U(-.14,.14);k=U(-rag,rag)
    def at(u,v):
        v+=4*k*u*(1-u)
        return x+ex*l*u-ey*b*v,y+ey*l*u+ex*b*v
    pts=[(-.11,-.03),(.08+z,-.41),(.42,-.46),(.57,-.53),(.73,-.32),(.96,-.23),(.77,-.14),(1.03,0),(.58,.21),(.84,.22),(.54,.39),(.2,.38),(.15,.21),(-.11+z,.29)]
    d.polygon([at(i,j) for i,j in pts],c)
    if b>6 and r.random()<.67:
        d.line([at(i,j) for i,j in [(.06,-.52),(.41,-.48),(.78,-.26)]],tint(c,U(.93,1.11)),max(1,int(b*.075)))
for i in range(5000):
    x=U(0,W);y=U(430,H-180)
    cut(x,y,U(12,274),U(3,58),U(-.3,-.12),tint(pick(x,y),U(.975,1.028)))
for x,y in [(1450,890),(1980,1130),(2600,850),(3610,883),(4700,715),(7400,920)]:
    for i in range(65):
        a=U(-.26,-.14);u=U(-267,373);v=y+u*sin(a)+U(-10,71)
        cut(x+u,v,U(72,301),U(1,17),a,mix(pick(x+u,v),'fff3d2',U(.08,.36)))
# Cut the high mountains like upright marks on wet paper, leaving slices of sky.
def rangeline(level):
    floor=1450+level*138
    haze=['82aeb9','558fa1','216276'][level]
    pts=[(i,U(210,574)/(1+.25*level),U(130,373),U(-.15,.35)) for i in range(-160,8480,255)]
    pts=[(i+U(-87,87),h,b,k) for i,h,b,k in pts]
    def edge(x):
        peak=max([0]+[h*max(0,1-abs((x-i)/b)**1.6)**1.65 for i,h,b,k in pts if abs(x-i)<b])
        return floor-peak-80*sin(.0077*x+level*2)-7*sin(x/19)-6*sin(x/8)-sin(x*.61)*4
    for x in range(0,W,3):
        y=edge(x)+U(-5,5)
        c=mix(haze,'f5f3de',(.59-.17*level)*eye(x))
        d.rectangle((x,y,x+2,H),c)
    for i in range(16200):
        x=U(0,W);q=U(.02,.92)**1.7
        y=edge(x)*(1-q)+floor*q
        c=mix(haze,'e6efe1',(.57-.17*level)*eye(x)+.13*q)
        angle=1.48+.36*cos(x/83)
        cut(x,y,U(7,128),U(2,44),angle,tint(c,U(.91,1.09)))
    for i in range(2100):
        x=U(0,W);y=floor+U(-35,58)
        cut(x,y,U(48,227),U(4,39),U(-.13,.09),mix(pick(x,y),'dfedda',U(.06,.21)))
for i in range(3):rangeline(i)
def palm(x,y,l,lean,base,lit):
    q=x+l*lean
    def stem(t):return (x+l*lean*(1.58*t-.58*t*t),y-l*t)
    d.line([stem(i/14) for i in range(15)],col(base),max(3,int(.027*l)))
    d.line([(stem(i/14)[0]-2,stem(i/14)[1]) for i in range(15)],mix(base,lit,.49),max(1,int(.007*l)))
    for k in range(12):
        a=U(.21,.47)*l*(1 if k%2 else -1);b=U(.13,.42)*l
        if k>8:a*=.47;b*=1.36
        fall=U(.26,.43)*l
        c=mix(base,lit,U(.03,.72))
        pts=[]
        for j in range(25):
            t=j/24
            xx=q+a*t;yy=y-l-b*t+fall*t*t
            pts.append((xx,yy))
            idx=sin(t*pi)**.59
            cut(xx,yy,l*U(.037,.135)*idx+1,1+.015*l*idx,U(.71,1.45) if a>0 else U(1.69,2.44),tint(c,U(.83,1.06)))
        d.line(pts,tint(c,1.12),3)
def crown(x,y,w,cold,warm,glow=1,rose=False):
    # Horizontal sweeps form a connected dark mass, then work from large to small.
    for i in range(13):
        u=U(-.74,.04);a=U(-.27,.25)
        cut(x+u*w,y+U(-.33,.34)*w,w*U(.5,.99),w*U(.26,.54),a,mix(cold,warm,U(.01,.17)*glow))
    for j in range(18):
        a=U(0,tau);t=U(.24,1)
        xx=x+.72*w*cos(a)*t;yy=y+.44*w*sin(a)*t
        l=U(.12,.37)*w;z=U(-.71,.43)
        light=glow*max(.04,.28-.43*sin(a)*t+.08*cos(a)+U(-.1,.17))
        c=mix(cold,warm,light)
        for k in range(7):
            cut(xx+U(-.85,.33)*l,yy+U(-.36,.49)*l,l*U(.41,1.31),l*U(.19,.62),z+U(-.33,.33),tint(c,U(.75,1.14)),.38)
        for k in range(15):
            u=xx+U(-.95,.95)*l
            v=yy-l*U(.16,.7)+.34*z*(u-xx)
            cut(u,v,U(.06,.49)*l,U(.04,.29)*l,z+U(-.41,.47),mix(cold,warm,light*U(.67,1.68)),.42)
        if rose:
            for k in range(10):
                u=xx+U(-.69,.43)*l;v=yy+U(-.71,.23)*l
                cut(u,v,U(.14,.36)*l,U(.06,.19)*l,U(-1.45,.2),mix(cold,warm,light*U(.38,1.76)),.37)
for x in range(0,W,58):
    xx=x+U(-30,30);y=1654+68*sin(x*.0073)+56*sin(x*.02)
    if r.random()<.28:
        palm(xx,y+70,U(152,406),U(-.41,.49),'276775','91b5a6')
    crown(xx,y,U(99,194),'104254','739d74',.69)
# Linear drift of warm air over the distant planting.
def veil(im):
    for x in range(0,W,256):
        a=np.asarray(im.crop((x,0,x+256,H))).astype('f')
        u=np.arange(x,x+256)[None,:];v=np.arange(H)[:,None]
        gl=np.array([eye(k) for k in range(x,x+256)])
        streak=.5+.24*np.cos(.023*(u+.27*v))+.21*np.cos(.057*(u+.27*v))
        b=((.07+.47*gl+.15*gl*streak)*np.minimum(1,np.maximum(0,(v-567)/860)))[:,:,None]
        c=np.array([mix('a2d5dc','fff8c9',min(1,t)) for t in gl])
        im.paste(Image.fromarray((a*(1-b)+np.array(c)*b).astype('uint8')),(x,0))
veil(im)
for x in range(-100,W+130,82):
    y=1751-65*sin(x*.013)-58*cos(x*.0051)
    if x%3==0:palm(x,y+82,U(139,286),U(-.41,.49),'17454c','87b073')
    crown(x,y,U(97,193),'103646','acc458',.48+.52*eye(x))
    crown(x,y+84,187,'102c38','376959',.72)
# Two tall silhouettes on the shaded bank. Quiet breaks in between.
for x,y,s in [(2254,1729,475),(2361,1754,328),(3320,1751,481),(3420,1740,329),(4340,1743,380),(5850,1729,462),(7100,1754,352),(1278,1758,282)]:
    palm(x,y,s*1.14,U(-.42,.32),'0c2d3b','468277')
    for j in range(4):
        crown(x+U(-108,107),y-s*U(.14,.53),U(.32,.61)*s,'0b2435','336954',U(.5,.97))
    for j in range(5):
        crown(x+U(-166,189),y+U(-57,42),U(92,188),'081f2b','517e3e',U(.55,1.1))
for x,y,b in [(2530,1631,176),(3120,1636,124),(3550,1545,153),(4170,1618,127),(1660,1696,128),(6800,1567,155)]:
    for j in range(4):
        xx=x+U(-1,1)*b
        c='702e52' if j%2 else '443251'
        crown(xx,y+U(-.32,.14)*b,b*U(.56,.94),c,'ff9284',U(.74,1.08),True)
    for j in range(7):crown(x+U(-1.5,1.5)*b,y+U(.26,1)*b,b*U(.47,.87),'112a37','6b973e',U(.41,.93))
for x in range(-100,W+180,78):
    crown(x,1750+U(-36,57),U(68,108),'0d2634','8eb250',.48+.4*eye(x))
# The seam and the edge of the studio pool sit in shadow.
a=np.asarray(im).copy()
for x in range(0,W,256):
    y=np.arange(H)[:,None]
    u=np.arange(x,x+256)[None,:]
    g=np.array([eye(k) for k in u[0]])
    shadow=np.clip((y-1660)/142,0,1)**2
    ray=np.minimum(1,np.maximum(0,(y-1120)/580))*(.2+.5*g**2)*(.77+.14*np.cos((u+.26*y)*.023)+.07*np.sin((u+.26*y)*.073))
    ray*=.09+.91*g
    c=a[:,x:x+256]*(1-ray[:,:,None])+np.array([246,244,177])*ray[:,:,None]
    a[:,x:x+256]=(c*(1-shadow[:,:,None]*.54)+np.array([8,36,48])*shadow[:,:,None]*.54).clip(0,255)
a[:,:256]=a[:,:256]*np.linspace(0,1,256)[None,:,None]+a[:,-256:]*np.linspace(1,0,256)[None,:,None]
Image.fromarray(a[:,:-256]).filter(ImageFilter.GaussianBlur(.47)).save('textures/Distance.jpg',quality=93)
