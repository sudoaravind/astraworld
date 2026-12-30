from pathlib import Path
from math import *
from random import Random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import map_coordinates, zoom
from atlas import sheets
from patterns import *
import patterns
patterns.walk();patterns.lotus()
start(1024,192,'#6e2222')
for i in range(8):
    petal(64+i*128,155,1.52,0,leaf,sun)
    dot(i*128,56,16,och,ink,5);dot(i*128,53,7,pearl)
for j in (9,172):line('M0 %s h1024'%j,sun,11)
save('Petal')
start(1440,1034,'#ca8145')
for k in [0,1]:
    g(0,k*1034,1,0,1-2*k)
    for j in [0,23,63,77,136]:line('M0 %s h1440'%j,'#963630',9)
    for i in range(36):
        g(i*40,43);p('M-19 0 L0 -16 L19 0 L0 16 Z',leaf,ink,1);dot(0,0,5,pearl);end()
    end()
for k in [0,1]:
    g(k*1440,0,1-2*k,0,1)
    for i,c in [(0,ink),(10,rose),(40,leaf),(89,leaf),(100,ink),(120,rose),(148,ink),(201,rose),(228,leaf)]:
        line('M%s 0 v1034'%i,c,22 if i in (40,89,120,201) else 5)
    end()
g(720,517,2);fish(-43,-38,1.45,-13);fish(39,40,-1.45,-13);end()
save('Reeds')
R=Random(785)
npR=np.random.default_rng(73)
def marks(w,h,scale,aspect=.23,slope=.22,quantity=2.3):
    # chisel held obliquely to the pull. Two broken whiskers and the raised lip carry paint.
    img=Image.new('L',(w,h),126);d=ImageDraw.Draw(img)
    for size,n,contrast in [(1,.52,66),(.51,.41,59),(.26,.19,54),(.109,.044,67)]:
        for i in range(int(w*h/(scale**2*aspect)*quantity*n/size**2)):
            x=R.uniform(-scale*size,w);y=R.uniform(-scale*size*.24,h*1.13)
            L=scale*R.uniform(.46,1.55)*size; W=L*R.uniform(.3,1.31)*aspect
            a=R.uniform(-.85,1.15)*slope+.52*slope*sin(y/81)
            yb=R.uniform(-.67,.55)*W; v=R.uniform(-contrast,contrast)
            def xy(t,b):return (x+t*L,y+a*t*L+W*b+yb*t*(1-t)*4)
            def cast(t):return max(0,min(255,int(126+t)))
            e=R.uniform(-.2,.2)
            path=[(-.02,-.14),(.09+e,-.42),(.47,-.54),(.84,-.36),(.99,-.30),(.88,-.21),(1.16,-.15),(.92,.04),(1.03,.15),(.77,.25),(.69,.43),(.36,.52),(.24,.42),(.12+e,.47)]
            d.polygon([xy(t,b) for t,b in path],cast(v))
            d.line([xy(t,b) for t,b in ((.06+e,-.38),(.51,-.46),(.8,-.38),(.96,-.29))],cast(v*1.28+9),max(1,int(W*.081)))
            if R.random()<.66:d.polygon([xy(.22,.28),xy(.6,.35),xy(1.17,.17),xy(.55,.27)],cast(v*.66))
            if R.random()<.37:d.line([xy(.28,.64),xy(.5,.62),xy(.81,.48)],cast(v*.96),int(.04*W)+1)
    return (np.array(img.filter(ImageFilter.GaussianBlur(.48)),dtype='f')-126)/80
def warp(w,h,skew=1):
    def field(q):
        a=npR.normal(size=(int(h/q)+2,int(w/q)+2)).astype('f')
        return zoom(a,(h/a.shape[0],w/a.shape[1]),order=3)
    return skew*(field(3.8)*.49+field(39)*1.03+field(230)*1.3)
def plate(name,source=None):
    _,_,w,h=sheets[name]
    y,x=np.mgrid[:h,:w].astype('f')
    if source:
        f=Image.open('work/'+source+'.png').convert('RGB').resize((w,h),Image.Resampling.LANCZOS)
        a=np.float32(f)
        # Vary the line very slightly, as on an uneven surface. Leave the eye clear.
        shift=.85 if name in ('birds','vine') else 1.16
        uv=np.array([y+warp(w,h,shift),x+warp(w,h,shift)])
        a=np.stack([map_coordinates(ch,uv,order=1,mode='nearest') for ch in a.transpose(2,0,1)],2)
        z=marks(w,h,197,.164,.21)*.185+marks(w,h,74)*.064+marks(w,h,390)*.15
        a=a*(.97+z[:,:,None])+np.clip(26*z[:,:,None],-10,16)
        if name not in ('mat','birds'):
            a+=np.float32([-6,18,26])*(1-np.minimum(1,a[:,:,0]/134))[:,:,None]
        if name=='birds':
            # Streak of warm light falling on the heron's upturned head.
            k=np.exp(-((x/w+.10*y/h-.487+z*.08)/.105)**4)[:,:,None]
            a=a*(np.array([.82,.83,.87])+.28*k)+np.array([16,9,6])*k
        scratches=marks(w,h,35,.12,.35,1.2)
        a+=np.clip((scratches[:,:,None]-.63)*.5,0,.26)*([246,161,94]-a)
        if name=='mat':a*= (.87+.081*np.sin(x*1.7)+.04*np.sin(y*2.14+x*.013))[:,:,None]
    else:
        width={'post':.053,'stone':.27,'clay':.23,'deck':.27,'wood':.11,'metal':.17}[name]
        slope={'post':.027,'wood':.08,'metal':.1}.get(name,.23)
        L={"post":402,"wood":330,"clay":97,"metal":122,"stone":240,"deck":172}[name]
        z=marks(w,h,L,width,slope)*.78+marks(w,h,L*1.97,width*1.51,slope*.48)*.61+marks(w,h,L*.41,width,slope)*.30
        if name in ('wood','post'):
            f=Image.new('L',(w,h),128);d=ImageDraw.Draw(f)
            for i in range(h//4):
                u=R.random()*w;v=R.random()*h;l=R.uniform(45,833)
                k=R.uniform(1.5,6)
                d.line([(u+l*t,v+sin(l*t*.014)*k) for t in np.arange(-.47,.52,.025)],R.randrange(28,231),R.randint(1,3))
            z+=.20*(np.array(f,dtype='f')-128)/100
            z=map_coordinates(z,[y+warp(w,h,.35)+5*np.sin(x*.012+y*.023)+6*np.cos(x*.01-y*.018),x],order=1,mode='reflect')
        a=np.array([220.,220.,222.],dtype='f')+z[:,:,None]*np.float32([68,55,41])
        a+=marks(w,h,L*2.4,width*1.66,slope)[:,:,None]*np.float32([-24,5,33])
        if name=='clay':
            a+=np.float32([8,-2,-11]);a+=14*np.sin(x[:,:,None]*.007+y[:,:,None]*.025)
        if name=='deck':
            a*=np.float32([1.0,1.0,.998])
            # A fine two-colour inlay. Coordinates match the stone joints and painted floor.
            X=(x-w/2)/118;Y=(y-h/2)/118
            dist=np.hypot(X,Y);theta=np.arctan2(Y,X);r=dist+.006*z
            for i,j,c in [(2.096,.027,[81,53,58]),(2.16,.008,[104,68,64]),(2.05,.019,[241,193,124]),(1.75,.01,[142,96,73]),(1.68,.019,[98,57,45]),(.62,.02,[137,76,52])]:
                a[np.abs(r-i)<j]=c
            a[(abs(1.91-r)+.108*abs(np.sin(theta*18)))<.099]=[135,86,61]
            a[(abs(1.91-r)+.057*abs(np.sin(theta*18)))<.043]=[248,186,105]
            for theta0 in [0,pi/12]:
                v=(theta+theta0)*6
                u=abs(np.sin(v))+.76*((r-.97)/.7)**2
                a[(u<.61)&(u>.565)&(r>.64)]=[140,91,65]
            a+=z[:,:,None]*8
    return a.astype('f').clip(0,255).astype('uint8')
def lightmarks():
    # Large rakes compose the shadow edge. Smaller broken marks are reserved for the sun.
    w=1024
    z=marks(w,w,138,.22,.37)*.6+marks(w,w,60,.24,.31)*.44+marks(w,w,276,.35,.24)*.71
    z.astype('f').tofile('work/cuts.f32')
lightmarks()
page=Image.new('RGB',(4096,4096),(84,49,40))
for name,(x,y,w,h) in sheets.items():
    print(name,flush=True)
    bitmap=plate(name,{'birds':'Reedwater','vine':'Runner','lotus':'Open-lily','scroll':'Bracket','mat':'Reeds','band':'Petal'}.get(name))
    page.paste(Image.fromarray(np.pad(bitmap,((7,7),(7,7),(0,0)),mode='edge')),(x-7,y-7))
page.save('work/pigment.png',compress_level=2)
