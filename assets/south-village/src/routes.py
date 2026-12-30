"""Measure the village roof clearances and ground under each plinth."""
from math import *
import json
from pathlib import Path
SITES=[
(597,756,40,25,.3,'Lac'), (651,761,46,32,.4,'Rain'), (707,785,51,28,-.47,'Sheaf'),
(839,779,34,22,-.28,'Reed'), (882,778,32,22,-.17,'Indigo'),(932,796,42,27,.32,'Lac'),
(975,806,35,28,.14,'Indigo'), (638,831,44,24,-.16,'Lac'),(699,863,34,26,.34,'Reed'),
(754,815,34,27,-.27,'Indigo'), (576,894,43,31,.38,'Rain'),(646,891,63,32,.22,'Sheaf'),
(742,914,37,30,-.54,'Reed')]
# Additional plots along the lanes and landing. Width and depth reserve
# room for the roof. Only the plan dimensions change, never the beam height.
INFILL=[
(599,822,30,21,3.11,'Indigo',.88), (550,856,33,23,-1.41,'Reed',.94),
(677,834,28,20,-2.53,'Indigo',.85), (693,896,30,21,-.4,'Indigo',.89),
(737,864,34,21,.19,'Lac',.85), (627,782,29,20,.22,'Reed',.85),
(803,769,35,22,1.08,'Lac',.87), (744,758,30,21,.05,'Reed',.86),
(994,779,41,28,.18,'Rain',.91)]
# South bridge to paddies, plus three secondary spurs. Pixel centres from sculpt.mjs.
spine=[[(775,745),(778,808),(856,806),(759,882)],[(759,882),(707,919),(621,936)]]
paths=spine+[[(755,885),(863,886),(913,942)],[(819,793),(932,828),(1005,880)],[(562,800),(684,794),(726,843)],[(726,843),(796,854)],[(798,848),(909,813),(1049,873)]]
def interp(xy,t):
 if len(xy)==1:return xy[0]
 return interp([(x+(u-x)*t,y+(v-y)*t) for (x,y),(u,v) in zip(xy,xy[1:])],t)
heights=(Path(__file__).resolve().parents[3]/'web/gardens/relief.bin').read_bytes()
def level(u,v):
 # Same two triangles in each cell as the relief reader.
 x,y=(u+256)/2,(v+256)/2
 i,j=floor(x),floor(y)
 a,b=x-i,y-j
 k=j*1025+i
 n=heights
 return max(0,((1-a-b)*n[k]+a*n[k+1]+b*n[k+1025] if a+b<=1 else (a+b-1)*n[k+1026]+(1-a)*n[k+1025]+(1-b)*n[k+1])/16-1)
def site(n,plot,bounds):
 u0,v0,w,d,a,house,*size=plot
 delta,scale={3:(-6,.92),12:(2,1)}.get(n,(0,size[0] if size else 1))
 u,v=u0,v0+delta
 bounds=[b*scale for b in bounds]
 def distance(xy):
  dx,dy=(xy[0]-u)*.3,(xy[1]-v)*.3
  return hypot(max(0,abs(dx*cos(a)+dy*sin(a))-bounds[0]/2),max(0,abs(-dx*sin(a)+dy*cos(a))-bounds[1]/2))
 clear=[round(min(distance(interp(p,k/800)) for k in range(801)),3) for p in paths]
 w0,d0=dict(Lac=[10.56,5.82],Reed=[8.36,5.1],Indigo=[8.35,5.271],Sheaf=[13.59,6.878],Rain=[11.83,7.432])[house]
 ground=[]
 for i in range(33):
  for j in range(21):
   px=(i/32-.5)*w0*scale;py=(j/20-.5)*d0*scale
   ground.append(level(u+(px*cos(a)-py*sin(a))/.3,v+(px*sin(a)+py*cos(a))/.3))
 assert bounds[0]<w*.3 and bounds[1]<d*.3
 assert min(clear)>2.48
 return dict(uv=[u0,v0],suggested_uv=[u,v],plan_scale=scale,centre_ground=round(level(u,v),3),slab_ground_range=[round(min(ground),3),round(max(ground),3)],plot_m=[round(w*.3,2),round(d*.3,2)],a=a,house=house,x=round((768-u)*.3,2),z=round((512-v)*.3,2),yaw=round(pi-a,6),spine_m=min(clear[:2]),minor_m=min(clear[2:]))
if __name__=='__main__':
 f=Path('review/checks.json')
 data=json.loads(f.read_text())
 items=[]
 for n,plot in enumerate(SITES+INFILL):
  s=site(n,plot,data[plot[5]]['envelope'])
  print(s)
  items.append(s)
 if data:Path('anchors.json').write_text(json.dumps(items,indent=2)+'\n')
