"""Colour wash on the studio cyclorama. Nothing from this file travels with the asset."""
import numpy as np
from random import Random
from math import *
from PIL import Image,ImageDraw,ImageFilter
r=Random(41);U=r.uniform
w,h=6144,1536
def col(a):
    return np.array(tuple(bytes.fromhex(a)),dtype='f') if isinstance(a,str) else np.array(a,dtype='f')
def rgb(c):return tuple(int(k) for k in np.clip(c,0,255))
def mix(c,d,t):return col(c)*(1-t)+col(d)*t
def sky():
    y=np.arange(h)[:,None]/h
    a=np.minimum(1,(y/.87)**2)
    back=mix('31769a','ffe8ad',a)
    x=np.arange(w)[None,:,None]*tau/w
    glow=.5+.5*np.cos(x-2.05)
    wash=back[:,None,:]*glow+mix('225a73','99dcdd',a)[:,None,:]*(1-glow)
    return Image.fromarray(np.uint8(wash))
im=sky();d=ImageDraw.Draw(im)
def stroke(x,y,l,b,a,c):
    ex=cos(a);ey=sin(a)
    q=r.choice((-.08,.12));s=r.random()*.33
    pts=[(0,-.07),(.15+q,-.41),(.42,-.46),(.8,-.29),(.96,-.21),(.7,-.14),(1.06,-.094),(.82,.015),(.94,.05),(.85,.26),(.54,.39),(.1,.5),(.07,.23),(-.14+s,.39)]
    def at(t,v):return (x+l*t*ex-b*v*ey,y+l*t*ey+b*v*ex)
    d.polygon([at(i,j) for i,j in pts],rgb(c))
    if b>6:d.line([at(i,j) for i,j in [(.08,.46),(.47,.37),(.7,.31)]],rgb(c*1.06),int(b*.063)+1)
for i in range(2400):
    x=r.randrange(w);y=r.randrange(1300)
    stroke(x,y,U(32,344),U(4,72),U(-.49,-.22),col(im.getpixel((x,y)))*U(.955,1.048))
for x in range(0,6300,480):
    u=x+U(-124,124);v=U(540,990)
    for j in range(60):
        t=U(-1,1)
        stroke(u+t*320,v-t*91+U(-40,30),U(65,335),U(2,44),U(-.4,-.25),mix(col(im.getpixel((x%w,int(v)))),[255,248,215],U(.11,.61)))
def palm(x,y,l,angle,base,rim):
    q=x+l*angle
    d.polygon([(x-6,y),(x-3+l*angle*.73,y-l*.51),(q-2,y-l),(q+2,y-l),(x+4+l*angle*.73,y-l*.51),(x+5,y)],rgb(base))
    y-=l;x=q
    for i in range(11):
        u=U(.22,.4)*l*(1 if i%2 else -1)
        if i>8:u*=.37
        b=U(.09,.37)*l if i<9 else .48*l
        fall=U(.19,.4)*l
        tints=mix(base,rim,U(0,.34))
        pts=[]
        for j in range(21):
            t=j/20;xx=x+u*t;yy=y-b*t+fall*t*t
            e=sin(t*pi)**.62
            pts.append((xx,yy))
            stroke(xx,yy-2,2+l*U(.038,.112)*e,2+l*.031*e,(.87-.24*t if u>0 else 2.27+.24*t),tints*U(.91,1.12))
        d.line(pts,rgb(tints*1.14),2)
def mass(x,y,scale,dark,lit):
    for j in range(8):
        a=U(0,2*pi);xx=x+.51*scale*cos(a);yy=y+.39*scale*sin(a)
        c=mix(dark,lit,U(.13,.49)-.15*sin(a))
        for i in range(7):
            stroke(xx+U(-.6,0)*scale,yy+U(-.29,.25)*scale,scale*U(.35,.94),scale*U(.3,.74),U(-.6,.54),c*U(.85,1.13))
        for i in range(9):
            stroke(xx+U(-.44,.4)*scale,yy+U(-.4,-.15)*scale,scale*U(.084,.46),scale*U(.036,.24),U(-.93,.38),mix(c,lit,U(.09,.83)))
for level,(base,rim,y) in enumerate([('558895','ffdeb2',1055),('286479','b5d9ac',1125),('195156','95b559',1205),('0b303d','5d914e',1305)]):
    dark=col(base);lit=col(rim)
    for x in range(-20,w+100,13):
        t=x*tau/w
        elev=y+64*sin(t*5+level*2)+57*sin(11*t+level)+22*sin(18*t)+U(-14,14)
        elev+=103*max(0,cos(t-2)) if level==3 else 0
        d.rectangle((x,elev,x+14,h),rgb(dark))
    for x in range(-40,w+100,39):
        t=x*tau/w
        elev=y+64*sin(t*5+level*2)+57*sin(11*t+level)+22*sin(18*t)
        elev+=103*max(0,cos(t-2)) if level==3 else 0
        if level>=1 and r.random()<.24:
            palm(x,elev+35,U(90,245),U(-.46,.35),dark,lit)
        if level>0:mass(x,elev,U(64,116),dark,lit)
        else:
            for i in range(15):
                stroke(x+U(-32,32),elev+U(-12,6),U(40,100),U(25,52),U(-.31,.45),mix(dark,lit,U(0,.17)))
    if level<3:
        im=im.filter(ImageFilter.GaussianBlur(2.3))
        veil=Image.new('RGB',im.size,(167,209,189))
        im=Image.blend(im,veil,.135)
        d=ImageDraw.Draw(im)
a=np.asarray(im).astype('f');v=np.arange(w)*tau/w
dist=np.maximum(0,np.cos(v-2.04))**2
haze=((np.arange(h)[:,None]-650)/760).clip(0,1)**2
a=a*(1-.56*haze[:,:,None]*dist[None,:,None])+np.float32([247,224,154])*(.56*haze[:,:,None]*dist[None,:,None])
# Wrap the brush field optically, with no visible vertical join behind a camera.
fade=(1-np.cos(np.linspace(0,np.pi,376)))*.5
b=a[:,:376].copy()
a[:,:376]=b*fade[None,:,None]+a[:,-376:]*(1-fade[None,:,None])
Image.fromarray(np.uint8(a[:,:-376].clip(0,255))).filter(ImageFilter.GaussianBlur(1.3)).save('textures/Distance.jpg',quality=92)
