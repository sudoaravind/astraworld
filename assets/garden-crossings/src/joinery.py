"""Local X runs along the crossing, Blender Z up. One lengthwise brush chart per face."""
from math import sin,cos,pi,sqrt
from mathutils import Vector as V
from random import Random
from collections import defaultdict
import json
from pathlib import Path

class Shop:
    def __init__(self,name,far):
        self.name=name
        self.w=name=='west'
        self.e=name=='east'
        self.s=name=='south'
        self.far=far
        self.cfg=json.loads(Path('anchors.json').read_text())[name]
        self.L=self.cfg['L']
        self.rng=Random(1794)
        self.batch=defaultdict(list)
        self.group='01 • Landings'
        self.beam='teak' if self.w else 'red' if self.e else 'ironwood'
        self.accent='jade' if self.w else 'gold' if self.e else 'rust'
        self.foot='gneiss' if self.w else 'granite' if self.e else 'laterite'
        self.n=0
    def level(self,x):
        t=x/self.L+.5
        a,b=self.cfg['heights']
        return a+(b-a)*t+.1+self.cfg['rise']*4*t*(1-t)
    def face(self,vs,ink,i,density=1,u=0):
        if len(vs)==3:vs=[*vs,vs[-1]]
        self.batch[self.group].append((vs,ink,i,density,u))
    @staticmethod
    def section(a,b,r):
        a*=.5
        b*=.5
        r=min(a*.84,b*.84,r)
        if r<=0:return [(-a,-b),(a,-b),(a,b),(-a,b)]
        return [(-a+r,-b),(a-r,-b),(a,-b+r),(a,b-r),(a-r,b),(-a+r,b),(-a,b-r),(-a,-b+r)]
    def solid(self,rings,ink,d=1,ends=True,edge=None):
        self.n+=1
        count=len(rings[0])
        n=self.n
        dist=0
        for k,(ring,other) in enumerate(zip(rings,rings[1:])):
            for j,a in enumerate(ring):
                code=edge if edge and count==8 and j%2==0 else ink
                self.face([a,other[j],other[j-1],ring[j-1]],code,n,d,dist)
            dist+=(other[0]-ring[0]).length
        if ends:
            for ring in (rings[0][::-1],rings[-1]):
                if count==4:
                    self.face(ring,ink,n,d*.73)
                else:
                    centre=sum(ring,V())/count
                    for i in range(0,count,2):
                        self.face([ring[i],ring[i+1],ring[(i+2)%count],centre],ink,n,d*.62)
    def timber(self,start,end,w,h,ink,r=.018,d=1,across=None,edge=None):
        a,b=V(start),V(end)
        t=(b-a).normalized()
        if across is None:
            across=V((0,0,1)).cross(t) if abs(t.z)<.98 else V((1,0,0))
        u=V(across).normalized()
        v=t.cross(u).normalized()
        u=v.cross(t)
        shape=self.section(w,h,0 if self.far else r)
        self.solid([[p+u*s+v*q for s,q in shape] for p in (a,b)],ink,d,edge=edge)
    def block(self,x,y,z,a,b,h,ink,r=.018,d=1):
        self.timber((x-a/2,y,z),(x+a/2,y,z),b,h,ink,r,d)
    def leg(self,x,y,z,h,w,ink,r=.033,d=1):
        self.timber((x,y,z),(x,y,h),w,w,ink,r,d)
    def mould(self,x,y,z,profile,ink,d=1.23):
        # Square turned stock. Wrapping a contour rather than stacking
        # boxes lets light slide across a projecting lip and its undercut.
        self.solid([[V((x+a,y+b,z+h)) for a,b in self.section(w,w,0 if self.far else w*.139)]
                    for h,w in profile],ink,d)
    def petals(self):
        # Falling fragments of the same blossom, banked in the lee of
        # a few stanchions. The folded keel gives them a coloured edge.
        rng=Random(178)
        for i,sign,count in [(5,-1,11),(3,1,15),(7,1,6),(2,-1,8),(8,-1,5),(6,-1,6)]:
            self.group='03 • Deck boards'
            for j in range(count):
                r=rng.uniform(.021,.064)
                x=self.L*(i/10-.5)+rng.uniform(-1,1)*(.26 if j<5 else 1.2)
                y=sign*(1.766-rng.random()**2*(.14 if j<5 else .81))
                a=rng.uniform(0,2*pi)
                def pt(u,v,h):
                    q=x+r*(u*cos(a)-v*sin(a))
                    return V((q,y+r*(u*sin(a)+v*cos(a)),self.level(q)+.009+r*h))
                self.n+=1
                for t in (-1,1):
                    fan=[pt(-.76,0,.036),pt(.24,0,0),pt(.93,0,.21),pt(.683,t*.424,.327),pt(.087,t*.451,.108)]
                    if t<0:fan.reverse()
                    self.face(fan[:4],'blossom',self.n,.52)
                    self.face([fan[0],fan[3],fan[4]],'blossom',self.n,.52)
    def sweep(self,x0,x1,y,z,w,h,ink,sections,r=.015,d=1):
        rings=[]
        for k in range(sections+1):
            x=x0+(x1-x0)*k/sections
            rings.append([V((x,y+a,self.level(x)+z+b)) for a,b in self.section(w,h,0 if self.far else r)])
        self.solid(rings,ink,d)
    def turned(self,x,y,z,profile,ink,N=10,axis=(0,0,1),d=1):
        t=V(axis).normalized()
        a=V((1,0,0)) if abs(t.x)<.5 else V((0,1,0))
        b=t.cross(a)
        self.solid([[V((x,y,z))+t*h+r*(a*cos(j*2*pi/N)+b*sin(j*2*pi/N)) for j in range(N)] for h,r in profile],ink,d)
    def stud(self,x,y,z,r,s,ink='gold'):
        self.turned(x,y,z,[(-r*.12,r),(r*.29,r*.94),(r*.54,r*.51)],ink,8,(0,s,0),1.35)
    def foundations(self):
        for sign in [-1,1]:
            h=self.level(sign*self.L*.5)
            xx=lambda c:sign*(self.L*.5-c)
            self.group='01 • Threshold '+('A' if sign<0 else 'B')
            # The blocks end at the anchor plane. Their tops step inwards under the rising deck.
            if self.far:
                self.block(xx(.95),0,(h-.45)/2,1.90,4.59,h+.1,self.foot);continue
            for row in range(4):
                dz=(h+.29)/4
                v=-2.22
                n=4+row%2
                for j in range(n):
                    w=(2.22-v)/(n-j)*(1+self.rng.uniform(-.17,.17) if j<n-1 else 1)
                    depth=1.98-row*.105+self.rng.uniform(-.04,.04)
                    self.block(xx(depth/2),v+w*.5,-.37+dz*(row+.5),depth,w-.012,dz-.011,self.foot,.044,.72)
                    v+=w
            for i in range(3):
                self.block(xx(1.22),(i-1)*1.55,h+.026,1.37,1.54,.23,self.foot,.05)
            for s in [-1,1]:
                self.block(xx(.725),2.186*s,h+.02,1.45,.46,.28,self.foot,.04)
                self.block(xx(.67),2.177*s,h+.215,1.33,.39,.117,'sand',.03)
    def road(self):
        l=self.L
        self.group='02 • Longitudinal girders'
        for k in range(5):
            a,b=(k/5-.5)*l,((k+1)/5-.5)*l
            for y in ([-1.69,0,1.69] if self.far else [-1.69,-.84,0,.84,1.69]):
                self.sweep(a,b,y,-.406,.37,.503,'teak' if abs(y)>1 else 'ironwood',3 if self.far else 7,.036,.79)
            for s in [-1,1]:
                self.sweep(a,b,s*2.01,-.319,.239,.372,self.beam,3 if self.far else 7,.025,1.21)
                if self.far:continue
                self.sweep(a,b,s*2.125,-.409,.039,.049,self.accent,7,.009,1.1)
                self.sweep(a,b,s*2.002,.054,.205,.134,'ironwood',6,.023)
                if self.e:
                    self.sweep(a,b,s*2.15,-.223,.048,.127,'band',7,.008,1.6)
                for off in (.25,.5,.75):
                    x=a+(b-a)*off
                    if s<0:self.timber((x,-2.235,self.level(x)-.544),(x,2.235,self.level(x)-.544),.195,.21,'teak',.022,.74)
                    self.stud(x,2.235*s,self.level(x)-.544,.045,s,'brass')
        self.group='03 • Deck boards'
        if self.far:
            self.sweep(-l*.5,l*.5,0,-.085,4.2,.17,'road',24)
            return
        x=-l*.5
        rng=self.rng
        while x<l*.5-.001:
            b=min(l*.5,x+rng.uniform(.257,.345))
            if l*.5-b<.16:b=l*.5
            z=rng.uniform(-.004,.005)
            col='fresh' if self.s and rng.random()<.115 else 'plank'
            end=rng.uniform(-.014,.014)
            a1=x+.005 if x>-.5*l else x
            b1=b-.005 if b<.5*l else b
            rings=[]
            for side in [-1,1]:
                ring=[]
                for dx,dz in self.section(b1-a1,.173,.014):
                    u=(a1+b1)/2-dx
                    ring.append(V((u,side*(2.092+end),self.level(u)+dz-.0865+z)))
                rings.append(ring)
            self.solid(rings,col,1.15,False)
            # One end grain chart per end. Trim the corners to follow the chamfer.
            for endring in (rings[0][::-1],rings[-1]):
                centre=sum(endring,V())/8
                for i in range(0,8,2):
                    self.face([endring[i],endring[i+1],endring[(i+2)%8],centre],'endgrain',self.n,1.46)
            if self.s and col=='fresh' or rng.random()<.21:
                for s in [-1,1]:
                    q=(b+x)/2
                    self.turned(q,s*1.688,self.level(q)+z,[(-.02,.031),(.006,.026)],'peg',6)
            x=b
    def knee(self,x,y,sign,length,drop,width,ink,curved=True,offset=0):
        rings=[]
        v=self.level(x)
        for t in ([0,.135,.29,.45,.64,.82,1] if curved and not self.far else [0,.33,.66,1] if curved else [0,1]):
            u=x+sign*(offset+t*length)
            lower=v-.565-drop*(1-t)**(2.06 if curved else 1)+(self.level(u)-v)*t
            h=.32+(1-t)**2*.49+.065*t if curved else .227
            ring=[V((u,y+a*sign,lower+b)) for a,b in self.section(width*(1-.18*t),h,0 if self.far else .039)]
            rings.append(ring)
        self.solid(rings,ink,1.13)
    def carving(self,x,y,z,s,w):
        # A pendant below the joint, with two scrolled wings returning
        # under the crosshead. The silhouette is cut into the timber itself.
        face=y+s*(w*.5+.017)
        if self.s:
            for dz in [1.915,2.12]:
                self.leg(x,y,z-dz,z-dz+.064,w+.049,'coir',.08)
            self.stud(x,y+s*w*.5,z-2,.072,s,'brass')
            for a in [-1,1]:
                self.block(x+a*.568,y,z-1.235,.276,.451,.201,'teak',.037)
                self.stud(x+a*.568,y+s*.223,z-1.24,.074,s,'rust')
            return
        for a in [-1,1]:
            rings=[]
            # Section through the stepped, lobed corbel.
            for dx,h,b in [(0,.57,.05),(.26,.531,.031),(.415,.338,.055),(.603,.29,.08),(.696,.173,.093),(.823,.156,.062),(.931,.193,.008),(1.031,.066,0)]:
                top=z-1.012-b
                rings.append([V((x+a*dx,y+u*a,top-h/2+v)) for u,v in self.section(.516,h,.021)])
            self.solid(rings,'red' if self.e else 'teak',1.69)
            # A curled copper insert following the lobe.
            points=[(.226,-1.508,.084),(.36,-1.374,.096),(.554,-1.275,.096),(.726,-1.236,.09),(.871,-1.172,.063),(.918,-1.102,.021)]
            self.solid([[V((x+a*dx,y+s*.27+u*a,z+dh+v)) for u,v in self.section(.036,h,.007)] for dx,dh,h in points],self.accent,1.82)
            self.stud(x+a*.529,y+s*.257,z-1.196,.072,s,'brass')
            if self.e:
                self.turned(x+a*.636,y,z-1.292,[(-.281,.015),(-.226,.055),(-.164,.057),(-.121,.09),(-.077,.056),(-.012,.145),(.071,.14)],'brass',8)
        shaft=y+s*(w*.5+.038)
        # A chamfered boss and a raised, eight-petal rosette.
        h=z-1.832
        self.turned(x,shaft,h,[(-.074,.183),(-.012,.231),(.022,.217),(.035,.17)],'ironwood',12,(0,s,0),1.76)
        self.turned(x,shaft,h,[(.028,.182),(.044,.19),(.057,.162)],'jade' if self.w else 'red',12,(0,s,0),1.73)
        for j in range(8):
            def pt(r,d,v):
                a=j*pi*.25+d
                return V((x+r*cos(a),shaft+v*s,h+r*sin(a)))
            for sign in [-1,1]:
                f=[pt(.031,0,.051),pt(.11,sign*.295,.053),pt(.166,0,.051),pt(.089,0,.091)]
                if sign*s<0:f.reverse()
                self.face(f,'brass' if sign==1 else self.accent,self.n,2.41)
        self.stud(x,shaft+s*.054,h,.045,s,'gold')
        if self.e:
            for dz,r,col in [(2.163,.065,'brass'),(2.243,.041,'ironwood')]:
                self.leg(x,y,z-dz,z-dz+r,w+.043,col,.084)
    def bents(self):
        for k in [1,2,3,4]:
            x=(k/5-.5)*self.L
            z=self.level(x)
            self.group='04 • Bent '+str(k)
            self.timber((x,-2.47,z-.835),(x,2.47,z-.835),.55,.43,self.beam,.048,1.2)
            for s in [-1,1]:
                y=s*1.69
                base=.73 if self.w else 1.16 if self.e else .62
                w=.64 if self.w else .575 if self.e else .53
                shaft=.91 if not self.e else .99
                self.leg(x,y,-.53,base,shaft,self.foot,.111,1.38)
                if not self.far:
                    self.leg(x,y,-.31,.151,shaft+.22,self.foot,.172,1.29)
                    self.leg(x,y,.147,.213,shaft+.099,'gneiss',.14,1.57)
                    if self.e:self.leg(x,y,.76,.817,shaft+.055,'granite',.1,1.27)
                    self.carving(x,y,z,s,w)
                neck=z-.92-base
                if self.far:self.leg(x,y,base-.035,z-.92,w,self.beam)
                else:
                    self.mould(x,y,base,[(-.034,w+.116),(.163,w+.007),(min(.69,neck*.4),w-.018),
                          (neck*.49,w-.022),(neck-.57,w-.008),(neck-.205,w+.006),(neck,w+.093)],self.beam,1.37)
                    self.mould(x,y,base,[(-.377,shaft),(-.29,shaft+.012),(-.221,1.144),(-.184,1.111),(-.11,1.023)],self.foot)
                    if self.w:
                        for side in [-1,1]:
                            rings=[]
                            for lean,dz,wide in [(0,.14,.34),(.085,.35,.307),(.249,.59,.217),(.315,.71,.187),(.411,.903,.112),(.524,1.009,.063)]:
                                rings.append([V((x+side*lean+a,y+s*(.07+lean*.32)+b,base+neck*(1-dz)))
                                    for a,b in self.section(wide*1.43,wide,.051)])
                            self.solid([list(reversed(r)) for r in rings],'teak',1.47)
                self.leg(x,y,base-.133,base+.052,1.056,'sand' if self.e else self.foot,.105)
                for side in [-1,1]:
                    length=self.L*(.083 if self.w else .059 if self.e else .071)
                    self.knee(x,y,side,length,min(z-1.53,2.97 if self.w else 1.84 if self.e else 2.17),.377,self.beam,not self.s,.1)
                if self.far:continue
                self.leg(x,y,base+.05,base+.17,w+.129,'brass' if self.e else 'ironwood',.075)
                self.leg(x,y,base+.165,base+.227,w+.055,self.accent,.064)
                for ht in [z-1.215,z-1.52]:
                    self.leg(x,y,ht,ht+.088,w+.047,self.accent,.069,1.37)
                self.leg(x,y,z-1.377,z-1.13,w+.042,'band' if self.e else 'jade' if self.w else 'teak',.049,1.35)
                self.leg(x,y,z-1.14,z-.995,w+.234,self.beam,.068)
                # Short corbel and a transverse knee, both seated in the post head.
                if self.s:self.block(x,y,z-1.114,1.456,.516,.286,self.beam,.049)
                self.timber((x,y,z-2.025),(x,s*.53,z-.936),.199,.21,'teak',.028)
                self.timber((x,2.393*s,z-.831),(x,2.49*s,z-.831),.445,.345,'ironwood',.036)
                self.stud(x,2.492*s,z-.831,.121,s,self.accent)
                self.stud(x,2.553*s,z-.831,.052,s)
                if self.e:
                    self.turned(x,s*2.237,z-1.035,[(-.406,.018),(-.357,.06),(-.32,.057),(-.246,.128),(-.158,.132),(-.1,.069),(-.05,.18),(.025,.199)],'brass',12)
                    self.leg(x,y,base-.247,base-.134,1.008,'red',.06)
                    self.leg(x,y,.211,.325,1.046,'granite',.108)
                if self.w:
                    for side in [-1,1]:
                        self.knee(x,y+s*.185,side,length*.66,1.832,.149,'jade',True,.065)
                if self.s:
                    for j in range(5):
                        h=base+.326+j*.054
                        self.leg(x,y,h,h+.052,w+.061,'coir',.086)
    def shrine(self,x,y,z,w,s,main):
        # A recessed enamel panel. One small narrative painting on the crown post.
        dy=y+s*(w*.5+.014)
        a=.304 if main else .215
        h=a*1.94
        b=z+.766
        self.block(x,dy,b,a+.042,.044,h+.057,'ironwood',.011,1.35)
        for t in [-1,1]:
            self.leg(x+t*(a/2+.004),dy+s*.026,b-h/2-.009,b+h/2+.009,.024,'brass',.006,1.65)
            self.block(x,dy+s*.026,b+t*(h/2+.008),a+.035,.025,.026,'brass',.007,1.65)
        self.face([V((x+u*s*a,dy+s*.023,b+v*h)) for u,v in [(.5,-.5),(-.5,-.5),(-.5,.5),(.5,.5)]],'panel' if main else 'flower',self.n,7 if main else 4.25)
    def bud(self,x,y,z,size):
        def piece(shape,col,N=10):
            self.turned(x,y,z,[(h*size,r*size) for h,r in shape],col,N)
        if self.e:
            piece([(0,.166),(.057,.183),(.088,.142),(.112,.091),(.15,.09),(.20,.139),(.244,.124),(.365,.018)],'brass',12)
            if not self.far:
                for i in range(8):
                    a=i*pi/4
                    def p(h,r,ang):return V((x+size*r*cos(ang),y+size*r*sin(ang),z+size*h))
                    bot=p(.134,.087,a)
                    tip=p(.289,.108,a)
                    mid=p(.215,.169,a)
                    for s in [-1,1]:
                        v=p(.203,.136,a+s*.43)
                        self.face([bot,mid,tip,v] if s==-1 else [v,tip,mid,bot],'red' if s>0 else 'gold',self.n,1.71)
        elif self.w:
            piece([(0,.13),(.04,.18),(.063,.161),(.078,.115),(.115,.115),(.209,.037),(.225,.012)],'jade',8)
            if not self.far:
                piece([(.064,.155),(.081,.139),(.098,.122)],'brass',8)
                piece([(.176,.07),(.193,.068),(.244,.023)],'gold',8)
        else:
            piece([(0,.159),(.035,.151),(.075,.112),(.114,.12),(.15,.067)],'rust',8)
            if not self.far:piece([(.081,.119),(.104,.13),(.115,.116)],'brass',8)
    def tie(self,x,y,z,s):
        # Square-cut scarf with a lapped winding. The two cross turns sit proud of the coils.
        for k in range(6):
            a=x+(k-2.5)*.036
            self.sweep(a-.017,a+.017,y,z+.009,.231,.232,'coir' if k not in [1,2,3] else 'rust',1,.037,1.2)
        for j in [-1,1]:
            a,b=x+j*.09,x-j*.09
            self.timber((a,y+s*.119,self.level(a)+z+.071),(b,y+s*.119,self.level(b)+z-.07),.024,.024,'coir',.007)
        if abs(x)<.44*self.L:
            for t in (-1,1):
                pts=[]
                for k,(dx,dy,dz,width) in enumerate([(.011,.115,-.029,.043),(.022,.154,-.109,.054),(.042,.147,-.189,.049),(.082,.181,-.254,.058),(.134,.162,-.309,.043)]):
                    height=self.level(x)+z+dz*(1 if t>0 else .78)
                    pts.append([V((x+dx*t+width*m,y+s*(dy+.019*(1-abs(m))),height+m*.012)) for m in (-1,0,1)])
                self.n+=1
                for left,right in zip(pts,pts[1:]):
                    for k in (0,1):
                        face=[left[k],right[k],right[k+1],left[k+1]]
                        self.face(face if s<0 else face[::-1],'rust',self.n,1.47)
    def rails(self):
        l=self.L
        for s in [-1,1]:
            y=s*2.018
            self.group='05 • Rails '+('right' if s<0 else 'left')
            for i in range(10):
                a,b=l*(i/10-.5),l*((i+1)/10-.5)
                for z,w,h,c in [(1.069,.195,.168,self.beam),(.535,.136,.123,'jade' if self.s else self.beam)]:
                    self.sweep(a,b,y,z,w,h,c,2 if self.far else 5,.025,1.25)
                if self.far:
                    if not self.w:
                        x=(a+b)*.5
                        self.leg(x,y,self.level(x)+(.54 if self.e else 0),self.level(x)+1.066,.188 if self.e else .101,self.beam)
                    continue
                self.sweep(a,b,y,1.148,.184,.049,'polish',5,.017,1.71)
                if self.s:
                    self.sweep(a,b,y+s*.097,1.029,.024,.042,'jade',5,.007,1.34)
                if self.e:
                    self.sweep(a,b,y,.599,.136,.034,'gold',5,.007,1.31)
                    for t in (.42,.5,.58):
                        x=a+(b-a)*t
                        z=self.level(x)
                        self.turned(x,y,z,[(.572,.081),(.65,.068),(.723,.042),(.864,.043),(.936,.083),(1.016,.073)],'red',6)
                        self.turned(x,y,z,[(.704,.061),(.775,.052)],'gold',6)
                if self.e:
                    for sign in (-1,1):
                        end=a if sign==1 else b
                        ribs=[]
                        for reach,height,wid in [(.093,.82,.329),(.188,.847,.278),(.24,.858,.259),(.334,.944,.127),(.435,.972,.105),(.474,.96,.139),(.554,1.008,.076),(.582,1.019,.028)]:
                            u=end+sign*reach
                            ribs.append([V((u,y+k*sign,self.level(u)+height+m)) for k,m in self.section(.117,wid,.011)])
                        self.solid(ribs,'red',1.29)
                        q=end+sign*.451
                        self.stud(q,y+s*.059,self.level(q)+.961,.036,s,'gold')
                if self.w:
                    for t in [-1,1]:
                        x=a if t==1 else b
                        end=x+t*.68
                        rings=[]
                        for span,h,w in [(.1,.168,.189),(.184,.294,.151),(.317,.403,.12),(.503,.478,.091),(.687,.54,.068)]:
                            u=x+t*span
                            rings.append([V((u,y+a*t,self.level(u)+h+b)) for a,b in self.section(.102,w,.014)])
                        self.solid(rings,'teak',1.32)
                        self.stud(end,y+s*.055,self.level(end)+.534,.031,s,'brass')
                if self.s:
                    x=(a+b)/2
                    z=self.level(x)
                    self.leg(x,y,z+.052,z+1.04,.105,'ironwood',.019)
                    for t in [-1,1]:
                        q=a if t==1 else b
                        end=q+t*.72
                        self.timber((q,y,self.level(q)+.126),(end,y,self.level(end)+.542),.087,.125,'teak',.014)
                    self.tie(x,y,1.068,s)
            for i in range(11):
                x=l*(i/10-.5)
                z=self.level(x)
                main=i==5
                end=i in (0,10)
                big=main or end or i%2==0
                w=.428 if main or end else .322 if big else .236
                h=1.33 if main or end else 1.265 if big else 1.217
                self.group='06 • Standards '+('right' if s<0 else 'left')+(' • Crown' if main else '')
                self.leg(x,y,z-.52,z+h,w,self.beam,.038,1.67 if main else 1.2)
                size=1 if big else .74
                if self.far:self.leg(x,y,z+h-.064,z+h+.125,w+.135,self.beam,.05)
                else:
                    self.mould(x,y,z+h,[(a*size,w+b*size) for a,b in
                        [(-.079,.009),(-.054,.058),(-.021,.081),(.035,.183),(.062,.181),(.081,.121)]],self.beam,1.8)
                    self.mould(x,y,z+h,[(a*size,w+b*size) for a,b in
                        [(.052,.183),(.073,.19),(.092,.127)]],'brass',1.48)
                    self.mould(x,y,z+h,[(a*size,w+b*size) for a,b in
                        [(.089,.133),(.109,.086),(.113,.008),(.158,-.082)]],self.accent if self.e else 'ironwood')
                if big:self.bud(x,y,z+h+.127,1.28 if main or end else .825)
                if self.far:continue
                self.mould(x,y,z,[(-.044,w+.063),(.04,w+.13),(.095,w+.126),(.161,w+.013)],self.beam)
                for off,dz,extra,col in [(-.458,.124,.056,'ironwood'),(.146,.052,.051,self.accent),(h-.137,.07,.022,self.accent),(h-.068,.017,.056,'brass')]:
                    self.leg(x,y,z+off,z+off+dz,w+extra,col,.051,1.28)
                for f in [-1,1]:
                    self.stud(x,y+f*w*.5,z-.216,w*.235,f,'brass')
                    if main or end:
                        self.shrine(x,y,z,w,f,main)
                        self.stud(x,y+f*w*.5,z+.331,.048,f)
                    else:
                        self.stud(x,y+f*w*.5,z+.55,.052,f,'brass')
                        self.stud(x,y+f*w*.5,z+1.066,.044,f)
                if self.s and not end:
                    self.tie(x+(w*.5+.135)*(-1 if i%2 else 1),y,1.068,s)
                    for j in range(4):
                        q=z-.106+.035*j
                        self.leg(x,y,q,q+.033,w+.035,'coir',.042)
    def build(self):
        self.foundations()
        self.road()
        self.bents()
        self.rails()
        if not self.far:self.petals()
        # A shared low-amplitude warp removes perfectly machined edges
        # while keeping all contact points in register and both ends fixed.
        for pieces in self.batch.values():
            for vs,*_ in pieces:
                for j,(x,y,z) in enumerate(vs):
                    flex=min(1,max(0,(self.L*.5-abs(x))*1.75))
                    vs[j]=V((x+flex*.0032*(sin(5*z+.7*y)+.37*sin(x*5.7-2*y)),
                        y+flex*.015*(sin(1.45*x+z)+.29*sin(4.4*x-5*z)),
                        z+flex*.0076*(sin(2.04*x+1.9*y)+.35*cos(x*6.8+6*y))))
        return self.batch
