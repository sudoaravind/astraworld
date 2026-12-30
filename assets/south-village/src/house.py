"""Village joinery. Z up. Distances and the paint's grain coordinates are in metres."""
from mathutils import Vector as V,Matrix
from math import *
from random import Random
from contextlib import contextmanager
from collections import defaultdict
rng=Random(4244)
R=rng.uniform
choose=rng.choice
BASE,WOOD,WALL,FLOOR,TILE,STRAW,CLAY,WEAVE,RED,RIBBON,BIRD,CHALK,EARTH,THREAD,LEAF,GRASS,BRASS,SLIP,INDIGO,SKY=range(20)
teak=0x944c28
dark=0x50291e
clay=0xcd6236
lip=0xf3b354
lime=0xffe5b9
chalk=0xfff0cb
slate=0x635755
jade=0x327974
grass=0xe4ac51
rice=0xf7c75e
red=0xa02b20
H=.43
F=defaultdict(list)
part='House'
coarse=defaultdict(list)
@contextmanager
def silhouette():
 global F
 normal=F
 F=coarse
 yield
 F=normal
frame=Matrix.Identity(4)
def group(s):
 global part
 part=s
@contextmanager
def turn(x,y,a,z=0):
 global frame
 f=frame
 frame=f@Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,'Z')
 yield
 frame=f
def face(c,k,d,*pts):
 F[part].append(([tuple(frame@V(p)) for p in pts],c,k,d))
def box(x,y,z,w,d,h,c=teak,k=WOOD,res=0,top=None):
 a,b=x-w/2,x+w/2;l,r=y-d/2,y+d/2;t=z+h
 pts=[(a,l,z),(b,l,z),(b,r,z),(a,r,z)]
 cap=[(u,v,t) for u,v,_ in pts]
 for i in range(4):
  j=(i+1)%4
  face(c,k,res,pts[i],pts[j],cap[j],cap[i])
 face(c,k,0,*pts[::-1])
 face(*(top or (c,k,res)),*cap)
def bar(A,B,width,height=None,c=teak,k=WOOD,res=0):
 a,b=V(A),V(B)
 n=(b-a).normalized()
 r=n.cross(V((0,0,1)))
 if r.length<.01:r=V((0,-1,0))
 r.normalize();up=r.cross(n)*((height or width)/2)
 r*=width/2
 ps=[-r-up,r-up,r+up,-r+up]
 for i in range(4):
  p,q=ps[i-1],ps[i];face(c,k,res,a+p,b+p,b+q,a+q)
 face(c,k,0,*[a+p for p in ps])
 face(c,k,0,*[b+p for p in ps[::-1]])
def lathe(x,y,z,prof,c,k=CLAY,n=12,res=0):
 # Each corner in the profile can carry a new pigment for the next band.
 def ring(r,h):return [(x+r*cos(t*tau/n),y+r*sin(t*tau/n),z+h) for t in range(n)]
 for j,(r,h,*cs) in enumerate(prof):
  v=ring(r,h)
  if j:
   for i in range(n):
    q=(i+1)%n
    if not r:face(pc,k,0,u[i],u[q],v[i])
    elif not pr:face(pc,k,0,u[i],v[q],v[i])
    else:face(pc,k,res if max(r,pr)>.06 and abs(h-ph)>.085 else 0,u[i],u[q],v[q],v[i])
  u=v;pr=r;ph=h;pc=cs[0] if cs else c
def panel(x,y,z,w,h,c,k,res):face(c,k,res,(x-w/2,y,z),(x+w/2,y,z),(x+w/2,y,z+h),(x-w/2,y,z+h))
def slab(x,y,z,w,d,c,k,res):face(c,k,res,(x-w/2,y-d/2,z),(x+w/2,y-d/2,z),(x+w/2,y+d/2,z),(x-w/2,y+d/2,z))
def plinth(w,d,s,entry=0):
 group('01  •  Red earth and lime')
 box(0,0,0,w-.12,d-.12,.17,0x7d5642,SLIP,55)
 box(0,0,.162,w-.06,d-.06,.206,0xb85830,SLIP,80)
 box(0,0,.36,w,d,.07,0xe89350,SLIP,65,top=(s,FLOOR,111))
 box(0,-d/2-.009,.292,w-.09,.02,.021,lime,BASE)
 for i in range(2):
  box(entry,-d/2-.405+.26*i,.0,1.95-i*.23,.323,.143+.142*i,0xb26644,SLIP,154)
  box(entry,-d/2-.565+.26*i,.1+.142*i,1.87-i*.23,.016,.023,lip,BASE)
def post(x,y,h,rich=False):
 group('03  •  Stone feet and turned timber')
 with silhouette():
  box(x,y,H,.246,.241,h-H,teak,WOOD,38)
  box(x,y,h-.22,.841,.329,.226,teak,WOOD,23)
 h-=H
 box(x,y,H,.39,.39,.096,slate,SLIP,103)
 box(x,y,H+.096,.32,.32,.049,0xbc8a53,SLIP,89)
 lathe(x,y,H,[(.155,.14),(.149,.207),(.11,.25,lip),(.112,.27),(.133,.28),(.145,.352),(.111,h-.46),(.115,h-.4,0xc97433),(.122,h-.37),(.131,h-.34,dark),(.122,h-.32),(.156,h-.247),(.157,h-.21)],teak,WOOD,12 if rich else 8,155 if rich else 101)
 if rich:
  lathe(x,y,H,[(.143,.37,red),(.144,.4,lip),(.145,.42,jade),(.143,.495,lip),(.143,.509)],red,CLAY)
 box(x,y,H+h-.245,.37,.34,.104,teak,WOOD,135)
 for sign in [-1,1]:
  for i in range(3):
   box(x+sign*(.182+i*.089),y,H+h-.195+i*.038,.19,.235,.075,teak,WOOD,113)
 box(x,y,H+h-.145,.98,.3,.145,0x763921,WOOD,105)
 if rich:panel(x,y-.152,H+h-.14,.93,.126,red,RIBBON,241)
def jar(x,y,z,size=1,c=clay):
 group('06  •  Water jars and lamps')
 p=[(.105,0),(.16,.04),(.249,.15),(.271,.285),(.258,.37,0x823524),(.25,.394,0xf4b961),(.232,.422),(.116,.51),(.109,.577,dark),(.143,.589),(.152,.615,0xe99850),(.142,.635),(.11,.63,0x412626),(.082,.55,0x243236),(0,.55)]
 lathe(x,y,z,[(r*size,h*size,*co) for r,h,*co in p],c,CLAY,20,211)
def lamp(x,y,z):
 group('06  •  Water jars and lamps')
 lathe(x,y,z,[(.14,0),(.14,.033),(.11,.05),(.046,.092),(.041,.13),(.06,.155),(.028,.19),(.022,.31),(.045,.33),(.045,.365),(.155,.418),(.167,.447),(.149,.456,0x683220),(.119,.433),(0,.432)],0xeaa53a,BRASS,16)
 for i in range(5):
  a=tau*i/5
  bar((x+.108*cos(a),y+.108*sin(a),z+.433),(x+.181*cos(a),y+.181*sin(a),z+.47),.016,.012,0xfaca88)
def window(x,y,z=1.29,w=1.22,h=1.12,c=jade):
 group('04  •  Shutters and joinery')
 panel(x,y-.007,z,w,h,0x0c1417,BASE,0)
 for s in [-1,1]:
  box(x+s*w/2,y-.055,z-.02,.103,.139,h+.04,teak,WOOD,121)
  box(x,y-.07,z+h*(s+1)*.5-.055,w+.25,.197,.107,dark,WOOD,142)
  xx=x+s*(w*.5+.229)
  box(xx,y-.04,z,.372,.08,h,c,WOOD,153)
  for i in [-1,1]:
   box(xx,y-.093,z+h*.5+.319*i,.354,.03,.067,0x885433,WOOD,85)
   box(xx+.162*i,y-.09,z,.035,.03,h,dark,WOOD,87)
 for i in range(1,8):box(x-w/2+w*i/8,y-.04,z,.039,.05,h,0xae6233,WOOD,62)
 for i in range(1,4):box(x,y-.048,z+h*i/4,w,.028,.023,0x8f4829,WOOD,72)
def door(x,y,c=teak,paint=False,opened=False):
 group('05  •  The threshold')
 if not opened:
  panel(x,y-.005,H,1.52,2.17,0x25181a,BASE,0)
  for j in range(8):
   xx=x+(j-3.5)*.164
   box(xx,y-.033,H+.035,.159,.056,2.098,c,WOOD,232)
  for s in (-1,1):
   for z in [.3,1.02,1.84]:
    box(x+s*.336,y-.081,H+z,.634,.066,.109,dark,WOOD,155)
    for xx in [.119,.533]:
     box(x+s*xx,y-.125,H+z+.029,.042,.028,.045,lip,BRASS)
   box(x+s*.631,y-.086,H+.08,.052,.095,2,teak,WOOD,105)
   xx=x+s*.176;zz=H+1.131
   for j in range(16):
    q0=j*tau/16;q1=(j+1)*tau/16
    def peg(t,r,depth):return (xx+r*cos(t),y-depth,zz+r*sin(t))
    face(0xb47937,BRASS,0,(xx,y-.132,zz),peg(q0,.087,.089),peg(q1,.087,.089))
    face(0xf9bf58 if j%2 else 0xbc6927,BRASS,0,peg(q0,.065,.1),peg(q0,.094,.088),peg(q1,.094,.088),peg(q1,.065,.1))
    def ring(t):return (xx+.078*cos(t),y-.177-.009*cos(t),zz-.074+.092*sin(t))
    bar(ring(q0),ring(q1),.021,.023,0xe49937,BRASS)
   box(xx,y-.146,zz-.021,.042,.105,.046,0xf8bc58,BRASS)
 for s in [-1,1]:
  box(x+s*.749,y-.086,H,.189,.209,2.235,0x854122,WOOD,182)
  box(x+s*.853,y-.059,H,.07,.15,2.34,0xb4572c,WOOD,145)
  box(x+s*.691,y-.192,H,.018,.025,2.19,lip,BASE)
  for j in [0,.18,1.94,2.063]:
   box(x+s*.756,y-.083,H+j,.232,.25,.094,teak,WOOD,154)
  if paint:
   panel(x+s*.764,y-.193,H+.29,.098,1.628,red,RIBBON,285)
   panel(x+s*1.393,y-.011,H+.501,.865,1.53,lime,BIRD,711)
 box(x,y-.073,H+2.129,1.855,.245,.2,teak,WOOD,163)
 panel(x,y-.201,H+2.142,1.828,.17,red,RIBBON,279)
 box(x,y-.06,H+2.33,2.043,.322,.074,0xab5a26,WOOD,185)
 box(x,y-.139,H,1.437,.308,.094,0xe99836,SLIP,218)
 if not opened:
  slab(x,y-1.016,H+.004,1.41,1.41,0xb74e2c,CHALK,704)
  if paint:
   lamp(x+.94,y-.348,H)
   group('06  •  Falling flowers')
   for j in range(9):
    xx=x+R(.73,1.203);yy=y-R(.521,.913)
    for i in range(5):
     angle=tau*i/5+j
     def petal(r,t,h):return (xx+r*cos(angle+t),yy+r*sin(angle+t),H+h)
     face(choose([0xffb837,0xffe2a3,0xff6743]),LEAF,0,petal(.003,0,.021),petal(.024,-.5,.017),petal(.045,.07,.009),petal(.024,.5,.014))
def room(x,y,w,d,h,c):
 group('02  •  Limewash')
 box(x,y,H,w,d,h-H,c,WALL,75)
 panel(x,y-d/2-.001,H,w,h-H,c,WALL,151)
def bench(x,y,w):
 group('01  •  Red earth and lime')
 box(x,y,H,w-.062,.718,.29,0xb4462a,SLIP,101)
 box(x,y,H+.29,w,.776,.072,0xe78e51,SLIP,128)
 panel(x,y-.362,H+.136,w-.08,.135,red,RIBBON,148)
def gable_end(x,y,w,z,peak,c):
 group('02  •  Limewash')
 face(c,WALL,91,(x-w/2,y,z),(x+w/2,y,z),(x,y,peak))
 box(x,y+.002,z-.079,w+.077,.184,.158,teak,WOOD,97)
 panel(x,y-.0925,z-.068,w,.125,red,RIBBON,139)
 for side in [-1,1]:
  bar((x+side*w*.483,y-.061,z),(x,y-.061,peak-.084),.113,.117,teak,WOOD,95)
  bar((x+side*w*.257,y-.065,z-.006),(x+side*w*.257,y-.065,z+(peak-z)*.466),.067,.073,teak,WOOD,81)
  bar((x+side*w*.372,y-.065,z+.037),(x+side*w*.257,y-.065,z+.412),.089,.085,teak,WOOD,89)
 panel(x,y-.013,z+.14,.68,.362,dark,BASE,0)
 for j in range(-3,4):box(x+.102*j,y-.047,z+.147,.042,.059,.357,teak,WOOD,80)
 for j in (0,.376):box(x,y-.054,z+.119+j,.868,.089,.05,teak,WOOD,80)
def ridge(w,y,z,c=clay):
 group('08  •  Ridge caps')
 n=round(w/.38)
 for j in range(n):
  l=-w/2+w*j/n;r=l+w/n+.011
  zz=z+R(-.006,.006)
  for t in range(5):
   def q(x,a):return (x,y+.13*cos(a*pi/5),zz+.13*sin(a*pi/5))
   face(c,CLAY,0,q(l,t),q(l,t+1),q(r,t+1),q(r,t))
  for xx in ([l,r] if j==0 or j==n-1 else [l]):
   for t in range(5):face(dark,CLAY,0,(xx,y,zz),q(xx,t),q(xx,t+1))
def slope(w,front,run,h,rise,c):
 group('07  •  Fired courses')
 def point(x,t,dz=0):return (x,front+t*run,h+t*rise+dz)
 # A slight change of pitch where a course sits over the lower tiles.
 face(c,TILE,127,point(-w/2,0),point(w/2,0),point(w/2,1),point(-w/2,1))
 face(0x873a22,WOOD,69,point(w/2,0,-.081),point(-w/2,0,-.081),point(-w/2,1,-.081),point(w/2,1,-.081))
 for s in (-1,1):
  x=s*w/2
  bar(point(x,0,-.046),point(x,1,-.046),.108,.162,0x953c23,WOOD,98)
  bar(point(x,0,.037),point(x,1,.037),.111,.063,clay,WOOD,93)
 # Curved cover tiles project beyond the last batten.
 n=round(w/.174)
 for i in range(n):
  x=(i+.29)*w/n-w/2;L=R(.126,.18);v=R(.046,.067);c1=choose([c,c,0xc95930,0xeb7a40,0xba492c])
  def e(a,d,off):
   return (x+a,front+d,h+d*rise/run+off)
  pts=[(-.086,-.029),(-.061,v*.53),(-.016,v),(.038,v*.68),(.073,-.029)]
  for j in range(4):
   a,b=pts[j];u,t=pts[j+1]
   face(c1,CLAY,0,e(a,-L*.49,b),e(u,-L*.49,t),e(u,L,t*.35),e(a,L,b*.35))
   face(c1,CLAY,0,e(a,-L*.49,b-.022),e(u,-L*.49,t-.022),e(u,-L*.49,t),e(a,-L*.49,b))
   face(dark,BASE,0,e(a,-L*.36,-.083),e(u,-L*.36,-.083),e(u,-L*.36,t-.02),e(a,-L*.36,b-.02))
 box(0,front+.044,h-.159,w+.044,.139,.14,0x823e25,WOOD,113)
 panel(0,front-.03,h-.116,w,.025,0xef994a,BASE,0)
 group('09  •  Rafter tails and battens')
 for i in range(round(w/.476)+1):
  x=(i/round(w/.476)-.5)*(w-.24)
  bar(point(x,0,-.16),point(x,1,-.16),.086,.124,teak,WOOD,74)
  box(x,front-.005,h-.215,.086,.089,.095,teak,WOOD)
 for j in range(1,round(run/.34)+1):
  t=j*.34/run
  box(0,front+t*run,h+t*rise-.132,w-.2,.058,.066,0x62321d,WOOD)
def gable(x,y,w,d,h,rise,c=clay,a=0,wall=None):
 with turn(x,y,a):
  for j in (0,pi):
   with turn(0,0,j):
    slope(w,-d/2,d/2,h,rise,c)
    box(0,-d/2+.465,h+.465*rise*2/d-.37,w-1.14,.174,.19,dark,WOOD,85)
    if wall:
     with turn(w*.5-.54,0,pi/2):
      gable_end(0,0,d-.86,h+.046,h+rise-.009,wall)
  ridge(w+.132,0,h+rise+.007,c)
def straw_face(w,end,front,run,h,rise,c,over=0):
 group('07  •  Bound palm courses')
 def p(u,v,dz=0):return ((u-.5)*(w+(end-w)*v),front+run*v,h+rise*v+dz)
 # Impenetrable inner skin, mats on successive battens, and the projecting cut ends.
 face(0xad6b30,STRAW,69,p(1,0,-.169),p(0,0,-.169),p(0,1,-.169),p(1,1,-.169)) if end else face(0x915323,BASE,0,p(1,0,-.17),p(0,0,-.17),p(.5,1,-.17))
 layers=round(hypot(run,rise)/.66)
 for j in range(layers):
  v=j/layers;t=min((j+1.11)/layers,1)
  a=.025+R(-.01,.012)
  cc=choose([c,c,0xd89a42,0xe3a852])
  if end or t!=1:face(cc,STRAW,128,p(0,v,a),p(1,v,a),p(1,t,-.044),p(0,t,-.044))
  else:face(cc,STRAW,0,p(0,v,a),p(1,v,a),p(0,1,.024))
  with silhouette():
   face(0xc6903d,STRAW,43,p(0,v,-.21 if j==0 else -.089),p(1,v,-.21 if j==0 else -.089),p(1,v,a),p(0,v,a))
  n=max(4,round((w+(end-w)*v)/(.091 if j==0 else .149)))
  for i in range(n):
   u=i/n;r=(i+1)/n
   lo=v-R(.024,.092)/run;dp=R(.043,.108) if j else R(.105,.223)
   co=choose([cc,0xcb8439,0xf5c067,0xb67b39,0xeab24d])
   face(co,STRAW,92 if not j else 0,p(u,lo,-dp),p(r,lo,-dp*.91),p(r,v,a),p(u,v,a))
   face(co,BASE,0,p(u+.09/n,lo,-dp*.76),p(r-.42/n,lo,-dp),p(r-.26/n,v+.17/layers,a-.006),p(u,v+.22/layers,a+.008))
   if not j:
    for _ in range(2):
     U=R(u,r)
     face(co,BASE,0,p(U-.016/w,lo,-dp*.6),p(U+.019/w,lo,-dp*.64),p(U+R(-.018,.018)/w,lo-.035/run,-dp-R(.05,.14)))
 for u in (0,1):
  bar(p(u,0,-.079),p(u,1,-.079),.215,.296,0xb47831,WOOD,95)
  if end!=w:
   bar(p(u,0,.016),p(u,1,.04),.233,.12,0xc99647,WOOD,105)
   for i in range(1,9):
    t=i/9
    bar(p(u,t,.108),p(u,t+.029,.104),.247,.031,0xa77030,WOOD)
 group('09  •  Rafter tails and battens')
 n=round(w/.48)
 for j in range(n+1):
  u=.02+.96*j/n
  bar(p(u,0,-.237),p(u,1,-.237),.061,.073,teak,WOOD,52)
 box(0,front+.081,h-.258,w,.145,.105,dark,WOOD,76)
 for j in range(1,layers*2):
  t=j/layers/2
  box(0,front+t*run,h+t*rise-.279,w+(end-w)*t,.064,.069,0xaa6734,WOOD)
def thatch(x,y,w,d,h,rise,hip=0,a=0):
 with turn(x,y,a):
  for j in [0,pi]:
   with turn(0,0,j):
    straw_face(w,w-hip*2,-d/2,d/2,h,rise,grass)
    if hip:
     with turn(w/2-hip,0,pi/2):
      straw_face(d,0,-hip,hip,h,rise,0xcb893b)
    else:
     # Plaited end mats and open truss beneath the ridge.
     xx=w/2-.18
     for s in [-1,1]:
      bar((xx,s*d/2,h-.21),(xx,0,h+rise-.18),.194,.19,dark,WOOD,95)
      bar((xx,.32*s,h+.15),(xx,s*d*.272,h+rise*.41),.099,.096,teak,WOOD,74)
      for i in range(7):
       t=i/7
       face(0xce893e,WEAVE,98,(xx,s*t*.46*d,h-.04),(xx,s*(t+1/7)*.46*d,h-.04),(xx,s*(t+1/7)*.46*d,h+rise*(1-t-.142)),(xx,s*t*.46*d,h+rise*(1-t)))
     box(xx,0,h-.27,.181,d-.28,.181,teak,WOOD,113)
  group('08  •  Ridge lashings')
  for flip in [0,pi]:
   with turn(0,0,flip):
    for i in range(1,round((w-2*hip)/1.162)):
     t=i/round((w-2*hip)/1.162)
     xx=(t-.5)*(w-hip*2)
     bar((xx,-d/2+.011,h+.085),(xx,0,h+rise+.081),.042,.039,0xa37633,WOOD,65)
     for side in (-1,1):
      bar((xx,-d/2+.135,h+.082+.27*rise/d),(xx+side*.04,-d/2-.043,h-.175),.023,.022,0x996028,WOOD)

  length=w-hip*2+.25
  box(0,0,h+rise-.18,length,.32,.31,0xbb7e34,STRAW,83)
  for s in [-1,1]:
   bar((-length*.5,s*.118,h+rise+.089),(length*.5,s*.118,h+rise+.089),.19,.16,grass,WOOD,83)
  for j in range(round(length/.57)):
   xx=(j+.5)*length/round(length/.57)-length/2
   for s in [-1,1]:
    bar((xx,-s*.069,h+rise+.201),(xx,s*.404,h+rise-.47*rise*2/d),.042,.046,0x7c5326,WOOD)
def mat(x,y,z,w,d):
 group('10  •  Mats and measures')
 slab(x,y,z+.008,w,d,0xe6ae5d,THREAD,215)
 for s in [-1,1]:
  box(x+s*(w/2-.065),y,z+.009,.032,d,.008,red,BASE)
  box(x+s*(w/2-.125),y,z+.009,.016,d,.008,red,BASE)
  for j in range(round(w/.05)):
   box(x-w/2+j*.05,y+s*(d/2+.026),z+.009,.022,R(.065,.112),.012,grass,BASE)
def basket(x,y,z,r,h,full=False):
 group('10  •  Mats and measures')
 lathe(x,y,z,[(r*.71,0),(r*.84,h*.32),(r,h*.92,dark),(r*1.028,h,lip),(.952*r,h*1.01,0x89502d),(.73*r,.04,0x6e4125),(0,.034)],0xedb557,WEAVE,20,236)
 if full:
  def grainpoint(j,t):
   return (x+r*t*cos(j*tau/24),y+r*t*sin(j*tau/24),z+h+.081-.114*t*t)
  for j in range(24):
   face(rice,GRASS,314,grainpoint(j,.59),grainpoint(j+1,.59),grainpoint(j,.0))
   face(rice,GRASS,314,grainpoint(j,.96),grainpoint(j+1,.96),grainpoint(j+1,.59),grainpoint(j,.59))
  for j in range(131):
   a=R(0,tau);q=sqrt(rng.random())*r*.884
   xx=x+q*cos(a);yy=y+q*sin(a);zz=z+h+.082-.114*(q/r)**2-.009*sin(q/r*pi/.59)
   angle=R(0,tau);co=choose([0xffdb7a,rice,0xe9b44f,0xffedab])
   with turn(xx,yy,angle,zz):
    t=(0,0,.007)
    outline=[(-.017,0,-.002),(0,-.005,0),(.017,0,-.002),(0,.005,0)]
    for j in range(4):face(co,BASE,0,outline[j-1],outline[j],t)
def lac():
 plinth(10.56,5.82,0xb96740)
 room(0,.976,10.38,3.84,3.62,lime)
 door(0,-.944,0x28685f,True)
 for s in [-1,1]:
  window(s*3.591,-.944)
  bench(s*3.49,-1.365,2.93)
  with turn(s*5.19,1.017,s*pi/2):window(0,0,1.33,.903,1.03,teak)
 with turn(0,2.896,pi):
  window(-2.5,0);window(2.5,0)
 jar(-3.95,-1.407,.792,1.19)
 jar(-3.387,-1.41,.792,.77,0x893629)
 mat(3.445,-1.37,.794,2.46,.61)
 basket(4.122,-1.392,.807,.276,.19)
 for x in [-4.91,-2.205,2.205,4.91]:post(x,-2.674,2.526,True)
 group('03  •  Stone feet and turned timber')
 box(0,-2.674,2.526,10.841,.192,.322,teak,WOOD,125)
 panel(0,-2.775,2.544,10.66,.147,0x77261b,RIBBON,152)
 with turn(0,0,0):
  slope(11.09,-3.408,2.573,2.708,.994,0xc85b32)
 gable(0,1.015,11.436,4.69,3.428,1.737,clay,0,lime)
def rail(x,y,w,h,c=teak):
 group('03  •  Stone feet and turned timber')
 box(x,y,h,w,.164,.17,c,WOOD,87)
def screen(x,y,z,w,h):
 group('04  •  Tied bamboo screens')
 for i in range(3):
  v=.015+i*.096
  box(x,y-v*.34,z+h-.045+i*.035,w+.057,.117,.058,0xa96a36,WOOD,125)
 for j in range(round(h/.066)):
  t=j/round(h/.066)
  box(x,y,z+t*h,w,.033,.044,choose([0xb9702f,0xe7a256,0xd8993f]),WOOD,72)
 for xx in [-w*.38,0,w*.38]:
  box(x+xx,y-.024,z,.019,.023,h+.135,dark,BASE)
 box(x,y,z-.056,w+.046,.074,.074,dark,WOOD,87)
def reed():
 plinth(8.36,5.1,0xa86542,-.72)
 room(0,.786,7.57,3.47,3.093,0xe4ab64)
 door(-.72,-.949,0x884123)
 window(2.137,-.949,1.264,.986,1.05,0x45786a)
 with turn(0,2.521,pi):window(-1.19,0,1.42,.98,.9,0x79361f)
 for s in [-1,1]:
  with turn(s*3.785,.82,s*pi/2):window(0,0,1.278,.93,.872,teak)
 bench(2.14,-1.35,2.98)
 mat(2.04,-1.397,.794,2.23,.58)
 basket(1.372,-1.347,.804,.29,.311,True)
 jar(-3.137,-1.384,H,1.37,0xb45429)
 jar(-2.595,-1.522,H,.741)
 for x in [-3.78,-2.059,.62,3.78]:post(x,-2.19,2.746)
 rail(0,-2.19,8.314,2.746)
 box(0,-2.19,2.914,8.1,.139,.18,dark,WOOD,76)
 screen(-2.935,-2.19,1.76,1.386,.966)
 thatch(0,0,9.293,6.169,2.47,2.79,2.351)
def hanging(x,y,h,w,length,color):
 group('11  •  Cloth on the beam')
 bar((x-w*.56,y,h),(x+w*.56,y,h),.059,.051,teak,WOOD)
 def p(u,t):
  return (x+(u-.5)*w,y-.011-.052*sin(u*5*pi+.8*t)*min(1,t*3)-t*.03,h-t*(length+.061*sin(pi*u)+.023*cos(tau*u*2)))
 n=20
 for i in range(n):
  a=i/n;b=(i+1)/n
  c=red if i in (1,n-2) else lip if i in (2,n-3) else color
  for start,end,fill in [(0,.837,c),(.837,.862,lip),(.862,.904,c),(.904,.966,red),(.966,1,c)]:
   face(fill,WOOD,157 if end-start>.1 else 0,p(a,end),p(b,end),p(b,start),p(a,start))
  for j in range(4):
   t=a+j*(b-a)*.25
   face(c,BASE,0,p(t,1),p(t+.006,1),p(t+.005,1+R(.032,.06)))
def indigo():
 plinth(8.35,5.271,0xb96945,-1.425)
 room(-1.43,.812,5.23,3.54,3.462,0xa8cdc0)
 door(-1.425,-.958,0x853122)
 with turn(-4.045,.82,-pi/2):window(0,0,1.26,.933,.973,teak)
 with turn(-1.43,2.582,pi):window(0,0,1.292,1.35,1.191)
 with turn(1.185,1.05,pi/2):window(0,0,1.144,1.103,.864)
 bench(-3.262,-1.41,1.417)
 jar(-3.52,-1.37,.792,.959)
 jar(-3.019,-1.38,.792,.676,0x91351f)
 for x in [-3.941,1.056]:
  post(x,-2.291,2.931,True)
  with turn(x,0,pi/2):rail(0,0,5.51,2.931)
 rail(-1.43,-2.291,5.861,2.931)
 panel(-1.43,-2.376,2.946,5.6,.134,red,RIBBON,153)
 gable(-1.43,0,6.192,6.299,3.11,1.992,0xc4502c,pi/2,0xa8cdc0)
 # Covered return for drying cloth.
 for y in [-2.235,.234,2.27]:post(3.799,y,2.533)
 with turn(3.799,0,pi/2):rail(0,0,5.462,2.533)
 with turn(1.115,0,pi/2):straw_face(5.659,5.659,-3.477,3.477,2.737,.867,grass)
 for x in [1.32,3.784]:bar((x,-.718,2.113),(x,-.718,3.323 if x<2 else 2.813),.057,.07,dark)
 bar((1.31,-.718,2.113),(3.81,-.718,2.113),.052,.065,teak)
 hanging(2.272,-.719,2.119,1.247,1.343,0x265675)
 hanging(3.302,-.719,2.119,.55,1.068,0xd45b27)
 mat(2.519,-1.695,H,2.227,.827)
 basket(1.913,-1.695,H+.011,.323,.242)
def rain():
 plinth(11.83,7.432,0xc78255)
 for s in [-1,1]:
  x=4.118*s
  room(x,.0,3.57,6.912,3.567,chalk)
  window(x,-3.456,1.42,1.225,1.183,0x8a3c24)
  with turn(x,3.456,pi):window(0,0,1.31,1.268,1.135)
  with turn(s*5.903,0,s*pi/2):
   window(-1.56,0,1.53,1.138,.883)
   window(1.56,0,1.53,1.138,.883)
  with turn(s*2.333,.126,-s*pi/2):
   window(0,0,1.31,1.057,.913,teak)
   bench(0,-.41,2.39)
  gable(x,0,7.908,4.342,3.351,1.735,0xc95b32,pi/2,chalk)
  for y in (-3.369,-1.791,1.799):
   post(1.867*s,y,2.677,True)
  with turn(s*1.87,-2.544,pi/2):rail(0,0,2.073,2.677)
  jar(1.87*s,.12,.792,.88)
  jar(1.871*s,-.337,.792,.721,0x974426)
 group('02  •  Limewash')
 room(0,3.039,4.705,1.128,3.274,0xd38b48)
 door(0,2.475,0x247472)
 for y in [-3.37,-1.797,1.809]:rail(0,y,4.784,2.677)
 panel(0,-3.459,2.699,4.551,.118,red,RIBBON,178)
 gable(0,-2.618,4.692,2.735,2.75,.812,0xac4124)
 gable(0,2.59,4.675,2.869,2.818,.877,0xc65c32)
 group('01  •  Red earth and lime')
 slab(0,0,H+.006,2.85,2.622,0xc96844,SLIP,156)
 slab(0,0,H+.011,2.517,2.32,0xc57d52,FLOOR,171)
 lamp(1.214,.935,H+.012)
 basket(-1.02,-.626,H+.01,.328,.136,True)
def sheaves(x,y,z,scale=1):
 group('12  •  The new rice')
 S=scale
 lathe(x,y,z,[(r*S,h*S,*c) for r,h,*c in [(.269,0),(.092,.515,dark),(.114,.551,red),(.105,.627),(.15,.865),(.24,1.119),(0,1.17)]],0xe19c3b,STRAW,12,112)
 for i in range(34):
  a=R(0,tau);r=R(.24,.43)*S;t=R(.982,1.32)*S
  def p(u,h):return (x+u*cos(a),y+u*sin(a),z+h)
  bar(p(.088*S,.611*S),p(r*.591,t),.013,.015,0xeac047,BASE)
  bar(p(r*.591,t),p(r,t-.115*S),.041,.043,choose([rice,0xf49532,grass]),BASE)
  bar(p(r,t-.115*S),p(r*1.026,t-.216*S),.033,.029,grass,BASE)
def sheaf():
 plinth(13.59,6.878,0xa85a35,-1.91)
 room(4.414,.961,4.432,4.824,3.538,0xedc091)
 door(4.441,-1.451,0x6c3820)
 with turn(6.63,.46,pi/2):window(0,0)
 with turn(4.414,3.373,pi):window(0,0)
 with turn(2.198,1,-pi/2):window(0,0,1.37,1.14,1)
 gable(4.405,.039,7.864,5.378,3.364,1.946,0xb84c2b,pi/2,0xedc091)
 for x in (2.498,6.283):
  post(x,-3.086,3.123)
  with turn(x,0,pi/2):rail(0,0,6.565,3.123)
 rail(4.405,-3.086,4.746,3.123)
 for y in [-3.028,3.028]:
  for x in [-6.342,-3.635,-.15,1.706]:post(x,y,2.868)
  rail(-2.307,y,8.895,2.868)
 for x in [-6.342,-3.635,-.15,1.706]:
  box(x,0,3.028,.165,6.602,.249,teak,WOOD,92)
  box(x,0,3.168,.148,.136,2.345,teak,WOOD,79)
  for s in [-1,1]:
   bar((x,s*2.96,3.123),(x,0,5.37),.133,.132,teak,WOOD,78)
   bar((x,s*2.424,3.082),(x,s*2.98,2.524),.091,.112,teak,WOOD,89)
 with turn(-2.551,0,0):
  box(0,0,5.428,8.911,.26,.23,teak,WOOD,83)
 thatch(-2.575,0,9.079,7.799,2.946,2.86)
 for x in [-5.688,-4.96,-4.232,-3.44]:
  sheaves(x,2.405,H,R(.833,1.19))
 screen(-4.995,3.041,1.512,2.301,1.273)
 mat(-3.526,-1.661,H,3.621,1.764)
 for x,y,r,h in [(-4.65,-1.621,.438,.462),(-3.741,-1.723,.37,.223),(-2.851,-1.626,.452,.14)]:
  basket(x,y,H+.011,r,h,True)
 for x,y,r in [(.223,-1.855,.81),(.903,-1.965,.958),(1.473,-1.62,.79)]:
  sheaves(x,y,H,r)
 # Hollow mortar with a resting pestle.
 group('12  •  The new rice')
 lathe(-5.91,-1.202,H,[(.294,0),(.304,.155),(.236,.248),(.303,.588),(.315,.647,0xd9a45a),(.234,.669,dark),(.174,.341),(0,.313)],0x77412a,WOOD,16,161)
 bar((-5.91,-1.21,.803),(-6.312,-.9,2.14),.088,.093,0xce8746,WOOD,139)
 jar(5.987,-2.284,H,1.127)
 jar(5.407,-2.159,H,.782)
