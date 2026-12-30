"""A small, independent review set. No terrain data or world transforms are used."""
from mathutils import Matrix
from house import face,bar,R,choose,WOOD,BASE,LEAF,SKY,EARTH
shadow=[]
for item,x,y,a in [('Lac',0,0,0),('Reed',-11.994,1.029,.165),('Sheaf',14.65,1.56,-.143)]:
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.import_scene.gltf(filepath=str(root/'models'/(item+'.glb')))
 objs=list(bpy.context.selected_objects)
 tr=Matrix.Translation((x,y,0))@Matrix.Rotation(a,4,'Z')
 for o in objs:
  if not o.parent:o.matrix_world=tr@o.matrix_world
 bpy.context.view_layer.update()
 for o in objs:
  if o.type!='MESH':continue
  verts=[tuple(o.matrix_world@v.co) for v in o.data.vertices]
  shadow.extend([([verts[i] for i in p.vertices],0,0,0) for p in o.data.polygons])
  for c in list(o.users_collection):c.objects.unlink(o)
  hero.objects.link(o)
  o.name=item+'  /  '+o.name
  for m in o.data.materials:
   for node in m.node_tree.nodes:
    if node.type=='TEX_IMAGE' and not node.image.packed_file:node.image.pack()
def blend(a,b,t):
 return sum(round((a>>j&255)*(1-t)+(b>>j&255)*t)<<j for j in [16,8,0])
def direction(t,z=0):return V((cos(t),sin(t),z))
def leaf(a,axis,across,c,tilt=0):
 m=a+axis*.45
 tip=a+axis
 w=across*.52
 mid=m+V((0,0,tilt))
 face(c,LEAF,0,a,m-w,tip,mid)
 face(blend(c,0xffe265,.12),LEAF,0,a,mid,tip,m+w)
def shrub(x,y,z,r,h,keys,n=58):
 hs.group('Thickets')
 # A dark body carries slanted flecks along its rim.
 a=V((x,y,z));m=a+V((0,0,h*.69))
 for j in range(10):
  l=a+direction(j*tau/10)*r+V((0,0,h*.39))
  q=a+direction((j+1)*tau/10)*r+V((0,0,h*.39))
  face(keys[0],LEAF,0,a,q,l)
  face(choose(keys[:2]),LEAF,0,l,q,m)
 for _ in range(n):
  t=R(0,tau);hh=R(.19,1);d=direction(t);w=direction(t+pi/2)
  location=a+d*r*sqrt(1-hh*hh)*R(.63,1.05)+V((0,0,h*hh))
  L=R(.127,.41)*r
  j=max(0,min(len(keys)-1,int((hh-.153*cos(t)-.1*sin(t)+R(-.24,.19))*len(keys))))
  for k in range(3):
   leaf(location,d*L+w*L*R(-1,1)+V((0,0,L*R(.14,.89))),w*L*R(.46,.79)+V((0,0,L*.31)),keys[j],.042)
def palm(x,y,h,lean,frond,dist=0):
 hs.group('Coconut crowns')
 def trunk(t):return V((x+lean*t*t,y+.75*sin(4*t),t*h))
 for j in range(14):
  xx=trunk(j/14);xx.z-=.04
  bar(xx,trunk((j+1)/14),.344-.129*j/14,.323-.116*j/14,blend(0x846038,0x6d9d86,dist),WOOD,36)
 a=trunk(1)
 for i in range(14):
  t=i*2.3999;d=direction(t);w=direction(t+pi/2)
  length=R(.77,1.19)*frond;lift=R(-.39,.48);arch=R(.22,.43)
  col=blend(choose([0x274d36,0x47652e,0x48582e,0x254d3e,0x164638,0x5f781e]),0x779d85,dist)
  def pt(u):return a+d*(u*length)+V((0,0,length*(4*arch*u*(1-u)+u*lift)))
  for j in range(13):
   u=j/13;v=(j+1)/13
   rootp=pt(u);end=pt(v)
   for s in [-1,1]:
    width=length*(.044+.172*sin(u*pi)**.76)
    hang=V((0,0,-.59))
    dest=rootp+(w*s*.67+d*R(.42,.79)+hang)*width
    tip=end+(w*s*.72+d*.56+hang)*width*.933
    val=blend(col,0xe4ce4c,max(0,(.25-.24*cos(t)-.14*sin(t)+R(-.14,.1))*(1-dist)))
    face(val,LEAF,0,rootp,end,tip,dest)
    face(val,LEAF,0,dest,tip,tip+(tip-end)*R(.29,.71))
   bar(rootp,end,.048*(1-.55*u),.041,blend(col,0xcdad3c,.37),BASE)
def plantain(x,y,h):
 hs.group('Plantains')
 bar((x,y,0),(x,y,h*.47),.126,.157,0x708337,WOOD,57)
 for i in range(9):
  a=V((x,y,h*.422));t=i*2.4;d=direction(t);w=direction(t+pi/2)
  col=choose([0x517228,0x387740,0x8eae35,0x285438,0x98ad27,0x236248])
  drop=R(-.19,.71);l=R(.3,.68)
  def point(u):return a+d*(h*l*u)+V((0,0,h*(drop*u+.87*u*(1-u))))
  for j in range(10):
   u=j/10;v=(j+1)/10
   for s in [-1,1]:
    def blade(t):return point(t)+(w*s+d*.18+V((0,0,-.36)))*(sin(t*pi)**.72*h*.106)
    color=blend(col,0xffec5b,R(0,.21) if s==1 else 0)
    if j in (0,9):face(color,LEAF,0,point(u),point(v),blade(v if j==0 else u))
    else:face(color,LEAF,0,point(u),point(v),blade(v),blade(u+R(0,.027)))
   bar(point(u),point(v),.019,.017,0xa5ad4a,BASE)
def clump(x,y,sz):
 a=V((x,y,-.012))
 for i in range(8):
  th=R(0,tau);d=direction(th)
  leaf(a,d*R(.11,.47)*sz+V((0,0,sz*R(.225,.551))),direction(th+pi/2)*sz*.127,choose([0x467039,0x9aab33,0xb7be43,0x677732]),sz*.089)
hs.group('Swept lane')
hs.slab(0,0,-.011,62,62,0xe3b97d,EARTH,47)
for j in range(28):
 d=direction(j*tau/28)*29;e=direction((j+1)*tau/28)*29
 up=V((0,0,29));down=V((0,0,-1))
 face(0xffffff,SKY,24,d+down,e+down,e+up,d+up)
palette=[0x0b2f29,0x173f2e,0x2f5730,0x4f7230,0x92a137]
for j in range(21):
 x=R(-24,24);y=R(9.5,16.8)
 shrub(x,y,-.33,R(2.87,4.49),R(4.4,8.19),[blend(c,0x69b7ac,R(.27,.58)) for c in palette],87)
for j in range(19):
 x=R(-24,24);y=R(5.64,9.69)
 shrub(x,y,-.51,R(1.81,2.76),R(2.6,5.67),palette,87)
for x,y,h,a,l,t in [(-8.32,5.94,9,.93,3.43,.39),(-5.89,1.663,8.59,-1.142,3.06,0),(-6.694,2.94,6.55,.128,2.35,0),(3.93,5.09,7.58,1.135,2.818,.16),(7.201,4.65,10.36,-.33,4.32,.29),(17.43,6.658,9.83,.577,3.66,.41),(-15.2,4.906,8.209,1.106,3.2,.19),(-17.2,2.9,7.14,-.57,2.48,0),(12.41,10.62,8.3,-1.43,2.741,.3),(-14.82,-9.697,6.73,1.544,3.93,0),(15.483,-10.119,6.46,-1.389,3.599,0)]:
 palm(x,y,h,a,l,t)
for x,y,r in [(-6.53,2.77,1.14),(-6.07,.052,.782),(-5.76,-3.506,.642),(6.364,1.74,1.056),(6.49,-.087,.742),(4.28,-8.266,.906),(-5.83,-9.061,.858),(-14.18,-3.12,.629),(16.132,-4.3,.976),(-16.122,-1.025,.903)]:
 shrub(x,y,-.144,r,1.13*r,palette)
 plantain(x+.06,y+.106,2.69*r)
for j in range(53):
 x=R(-22,22);y=R(-16,-10)
 shrub(x,y,-.19,R(.62,1.61),R(.72,1.912),palette,52)
hs.group('Grass and petals')
for j in range(272):
 x=R(-20,20);y=choose([R(-10.55,-7.573),R(-3.694,-3.222)])
 if abs(x)<1.647 or abs(x-12.64)<1.53:continue
 clump(x,y,R(.28,1))
for j in range(320):
 x=R(-13,13);y=R(-8.716,-3.644)
 if abs(cos(x*.6+y*1.03))<.64:continue
 a=V((x,y,.003));t=R(0,tau)
 leaf(a,direction(t)*R(.054,.184),direction(t+pi/2)*R(.046,.087),choose([0x995127,0xcc7e34,0x69843b,0xf4c54b,0xde6039]),.009)
hs.group('Flame flowers')
for x,y,h in [(-5.731,-3.639,.61),(5.722,-3.398,.787),(6.45,.088,1.089),(-3.05,-8.675,.95),(10.767,-3.407,.67),(-10.51,-3.398,.548)]:
 for j in range(29):
  a=V((x+R(-.51,.54),y+R(-.36,.36),0))
  ht=R(.38,1.2)*h
  d=direction(R(0,tau),1.8)*(.55*ht)
  bar(a,a+d,.013,.012,0x3d522b,BASE)
  for k in range(5):
   t=R(0,tau)
   leaf(a+d*R(.31,.932),direction(t,.63)*R(.11,.231),direction(t+pi/2)*.085,choose([0x546b20,0x568324,0x124537,0x296338]),.037)
  for k in range(7):
   t=R(0,tau)
   leaf(a+d,direction(t,R(.17,.886))*R(.041,.091),direction(t+pi/2)*.064,choose([0xff723c,0xd72c23,0xfc4b2b,0xfba629]),.014)
meshes(hs.F,studio,*bake('Morning at the field edge',hs.F,size,56,shadow))
main=camera('01   The lane',(-9.159,-23.515,7.907),(.76,.32,2.31),34)
walk=camera('02   The crossing',(-9.643,-7.467,1.569),(.685,-1.022,2.101),29)
porch=camera('03   In the shade',(-5.061,-2.082,1.164),(1.01,-1.79,1.396),22)
overview=camera('04   Eaves',(1.125,-26.782,14.991),(2.103,0,2.552),23)
bay=camera('05   Sheaves',(13.861,-1.662,1.29),(8.829,-.174,1.599),24)
fly=camera('06   Passing the parakeets',(-6.9,-2.082,1.164),(0,0,1),23)
scene.frame_start=1;scene.frame_end=180;scene.render.fps=24
for j in range(180):
 t=j/179
 x=-6.9+13.75*t+.6*sin(t*tau);y=-2.082
 yaw=.045+.54*exp(-((t-.443)/.171)**2)-.15*exp(-((t-.841)/.161)**2)
 eye=V((x,y,1.164));look=V((cos(yaw),sin(yaw),.041+.104*exp(-((t-.465)/.195)**2)))
 fly.location=eye;fly.rotation_euler=look.to_track_quat('-Z','Y').to_euler()
 for key in ['location','rotation_euler']:fly.keyframe_insert(data_path=key,frame=j+1)
scene.frame_set(1)
save(main,'Lane')
if 'stills' in args:
 for ob,key in [(main,'Lane'),(walk,'Crossing'),(porch,'Passage'),(overview,'Distance'),(bay,'Bay')]:
  render(ob,key,*( (1032,585) if 'draft' in args else (1800,1009)))
