import * as T from '../vendor/three.js'
import {clamp,sides,joint,patch,section,samples,tau,mix} from './mullai-mesh.mjs'
import {makePortrait} from './mullai-head.mjs'
import {makeBodice,makeSari} from './mullai-sari.mjs'

const {sin,cos,abs,PI,max,sqrt}=Math
const down=new T.Vector3(0,-1,0)

// Sections along the bone give the width and a strip of pigment from the
// study. Leave the highlights on the outside of the elbow as the arm folds.
function limb(parent,name,rows,s){
  const b=patch(parent,name)
  const fore=name==='Forearm'
  b.grid(40,rows.length-1,(u,v,i,j)=>{
    const [y,w,x0,x1,py]=rows[j],a=tau*u
    const f=sin(a),c=cos(a)
    const rim=s<0?(fore?-.94*f-.34*c:-.86*f+.46*c):.78*f+.61*c
    const highlight=clamp((rim-.73)*6+.13*sin(4*a+9*v))
    const light=(s<0&&fore?1.02-.1*c:.81+.19*c)-.12*abs(2*v-1)**6+.11*sin(5*a+5*v)
    const sun=highlight*(s<0?1.54:.68)
      + (s<0&&fore ? 1.05*clamp((-f-.76)*6)*sin(PI*v) : 0)
    const px=.5+.49*f
    return [w*f,y,w*c,mix(x0,x1,px),py,light+sun+.23*rim]
  })
  return b.finish()
}

// The open fingers curl toward Pip. The other set folds under the handle,
// keeping the thumb separate from the knuckles, including in silhouette.
function hand(parent,s,closed){
  const b=patch(parent,closed?'Grip':'Palm')
  const rows=[[-21,1,1],[-11,13,13],[0,15.5,15],[12,18,13],[23,20,12],[35,20,10],[41,18,8],[46,3,2]]
  b.grid(28,20,(u,v)=>{
    const a=tau*u,y=mix(-21,46,v),[w,d]=section(rows,y),x=w*sin(a)
    const z=d*cos(a)+.1*y-(closed?0:6*clamp(s*x/18)**2)
    const k=1.06+.08*cos(a)+.14*sin(4*a+v*3)-.24*sin(a)
    if(closed)return [x,y,z,399+x*.82,506+29*v,k+.15]
    return [x,y,z,141+.4*x-.26*y,288-.69*y-.1*x,k+.21]
  })
  for(let i=0;i<4;i++){
    const x=s*(i-1.5)*9.2
    const height=[47,52,47,39][i],curl=[3,4,9,14][i]
    const path=samples(16,t=>{
      const f=s*(i-1.5)*2.05*t
      const a=PI*t
      const y=closed?33+19*sin(a*.87):34+height*t
      const z=closed?5+4*sin(a)-21*(1-cos(a))*.63:3+8*t-(5+curl)*t*t
      const radius=(5.45-.85*t+.35*cos(4*a))*sqrt(clamp((1-t)*8))
      return [x+f,y,z,radius]
    })
    b.tube(path,closed?386+i*8:131+i*3,closed?538:272,3.7,closed?10:13,1.26+.18*cos(i*5),10)
  }
  const thumb=closed?[[10,8,0,5],[16,16,1,8],[23,28,1,6.8],[24,39,-3,5],[23,47,-6,4],[22,49,-7,1]]:
    [[6,5,0,4],[13,16,0,10],[17,25,1,9],[22,34,3,7],[29,46,5,6.7],[36,51,5,5.7],[39,56,5,4.2],[39,58,5,1]]
  b.tube(thumb.map(([x,y,z,r])=>[-s*x,y,z,r]),146,267,5,12,1.09,12)
  return b.finish()
}

function flowerBasket(parent){
  const b=patch(parent,'Flower basket')
  b.grid(48,18,(u,t)=>{
    const a=tau*u,r=51-14*t+1.1*sin(t*36)
    return [r*sin(a),81+55*t,r*.73*cos(a),402+(40-11*t)*sin(a),636+34*t+8*sin(a),1.02+.14*sin(t*38)-.12*sin(a)]
  })
  b.dab(0,134,0,37,3,30,399,669,20,5,.57)
  b.dab(0,82,0,48,7,35,396,644,24,6,.54,18,6)
  for(let i=0;i<24;i++){
    const a=tau*i/24
    b.tube(samples(16,t=>{
      const r=51-14*t+1.6*sin(t*PI*8)
      return [r*cos(a),82+t*52,.73*r*sin(a),1.7]
    }),386,657,4,14,i%2?1.46:.65,6)
  }
  for(let i=0;i<7;i++){
    const r=50-1.8*i
    b.tube(samples(72,t=>{
      const a=tau*t,w=r+.96*sin(12*a+i*PI)
      return [w*cos(a),88+6.5*i,w*.73*sin(a),1.1]
    }),383,644,3,6,1.17,5)
  }
  for(const h of [81,85,135]){
    const r=h===135?37:49
    b.tube(samples(40,t=>[r*cos(tau*t),h,r*.8*sin(tau*t),2]),394,647,4,11,1.15)
  }
  b.tube(samples(30,t=>[41*cos(t*PI),94-94*sin(t*PI),-23*cos(t*PI),3.7]),390,646,5,13,1.3,10)
  for(let i=0;i<26;i++){
    const a=i*2.4,r=42*sqrt(i/26),x=r*sin(a),z=r*.78*cos(a),y=65+r*.19+6*sin(i)
    b.dab(x,y+8,z,11,10,9,203,511,6,9,.80,8,5)
    for(let j=0;j<5;j++){
      const t=j*tau/5+a
      b.dab(x+7*sin(t),y+7*cos(t),z+10*cos(t),6.1,6.4,6.3,x<5?391:438,614,6,5,1.42,8,5)
    }
    b.dab(x,y-2,z+4,3,3,3,277,850,6,4,1.2,7,4)
  }
  return b.finish()
}

function makeArm(spine,s){
  const shoulder=new T.Vector3(s<0?-67:71,s<0?146:120,0)
  const upper=joint(spine,'Shoulder',shoulder.x,-shoulder.y)
  const fore=joint(spine,'Elbow'),wrist=joint(spine,'Wrist')
  limb(upper,'Sleeve',[
    [-38,2,209,219,313],[-33,18,208,226,314],[-24,31,201,233,321],
    [-9,40,195,230,327],[11,42,188,233,334],[32,40,181,222,340],
    [43,39,179,218,343],[47,39,181,211,344],[47,40,379,385,359],
    [59,39,379,385,362],[59,38,214,236,332],[64,37,209,226,339],[64,35,172,191,384],
    [77,34,171,191,379],[85,31,173,192,389],[101,29,164,187,396],[114,24,152,182,403],[123,16,148,173,408],[128,1,155,165,410]
  ],s)
  const forearm=limb(fore,'Forearm',[
    [-25,1,151,160,411],[-21,14,145,172,404],[-12,23,134,183,401],
    [1,27,126,179,393],[18,28,121,161,373],[42,25,121,155,352],
    [62,19,132,155,338],[79,16,135,153,334],[93,14.8,135,151,334],[97,13,135,151,334],[102,1,139,145,334]
  ],s)
  const foreLength=s<0?108:98
  forearm.scale.y=foreLength/98
  const bands=patch(fore,'Bangles')
  for(const [h,v] of [[76,324],[82,318],[88,312],[94,307]]){
    const r=19-(h-76)*.13
    bands.grid(28,7,(u,t)=>{
      const a=tau*u,w=r-1.7+3.9*sin(PI*t)
      return [w*sin(a),h+6*t+(s<0?3:-2),w*cos(a),141+11*sin(a),v+3*t,1.29+.31*sin(PI*t)-.15*sin(a)]
    })
  }
  bands.finish()
  const palm=hand(wrist,s,false),grip=s>0?hand(wrist,s,true):null
  const basket=s>0?flowerBasket(spine):null
  const axis=new T.Vector3(),pole=new T.Vector3(),target=new T.Vector3()
  return (time,action,k,stride,lift,carrying)=>{
    const beat=sin(time*3.1),sway=sin(time*1.8+s)
    const hold=s>0 && carrying
    if(basket)basket.visible=grip.visible=hold
    palm.visible=!hold
    const idleX=s*152+10,idleY=-45+sway*4
    let x=idleX,y=idleY,z=44,dx=-s*.09,dy=-1,dz=.14,twist=-s*1.15
    if(hold){
      x=121;y=-4+3*sway;z=105;dx=-.18;dy=-1;dz=.2;twist=-.21
    }else if(action==='walk'){
      y+=18*abs(stride);z-=s*stride*89
      dz-=.36*s*stride
    }else if((action==='look'||action==='wave')&&s<0){
      x=-142+2*sway;y=213+3*beat;z=97
      dx=-.39;dy=.84;dz=.48;twist=-2.47
    }else if(action==='whistle'&&s<0){
      x=-134;y=192+5*beat;z=81;dx=-.24;dy=.84;dz=.48;twist=-2.47
    }else if(action==='whistle'||(action==='look'&&s>0)){
      x=83;y=5+6*sway;z=107;dx=-.92;dy=-.26;dz=-.12;twist=-1.48
    }else if(action==='point'&&s<0){
      x=-96;y=138+90*lift;z=217;dx=.15;dy=.4*lift;dz=1;twist=.86
    }else if(action==='open'){
      x=s*79;y=131+58*beat+18*s;z=195+24*cos(time*3.1);dx=-s*.16;dy=1;dz=.23;twist=s*.7
    }else if(action==='work'||action==='kneel'){
      x=s*(68+10*beat);y=(action==='kneel'?20:-40)+23*sin(time*2.9+s)
      z=(action==='kneel'?208:163)+23*cos(time*2.9+s)
      dx=-s*.44;dy=-.6;dz=.77;twist=s*.52
    }
    const greet=s<0 && (action==='look'||action==='whistle')
    const amount=hold || action==='look' ? 1 : k
    target.set(mix(idleX,x,amount),mix(idleY,y,amount),mix(44,z,amount))
    axis.subVectors(target,shoulder)
    const distance=clamp(axis.length(),18,105+foreLength)
    axis.normalize()
    target.copy(shoulder).addScaledVector(axis,distance)
    const along=(distance*distance+106**2-foreLength**2)/(2*distance)
    pole.set(s*.89,-1,-.76)
    if(greet)pole.set(-.64,-1,.73)
    if(hold)pole.set(1.1,-1,0)
    pole.addScaledVector(axis,-axis.dot(pole)).normalize()
    fore.position.copy(shoulder).addScaledVector(axis,along).addScaledVector(pole,sqrt(max(0,106**2-along**2)))
    upper.quaternion.setFromUnitVectors(down,axis.subVectors(fore.position,shoulder).normalize())
    fore.quaternion.setFromUnitVectors(down,axis.subVectors(target,fore.position).normalize())
    // Keep the painted outer edge on the same side as the arm lifts past vertical.
    const q=fore.quaternion
    fore.rotateY(-Math.atan2(2*q.w*q.y+2*q.z*q.x,1-2*(q.y*q.y+q.z*q.z)))
    wrist.position.copy(target)
    wrist.quaternion.setFromUnitVectors(down,axis.set(dx,dy,dz).normalize())
    wrist.rotateY(twist)
    if(greet)wrist.rotation.set(-3.12,-.61,(action==='whistle'?.42:.445)+.025*sway,'ZXY')
    if(hold){
      basket.position.set(0,-35,-4).applyQuaternion(wrist.quaternion).add(target)
      basket.rotation.set(-spine.rotation.x+.025,-.21,-spine.rotation.z-.19+.06*sway,'ZXY')
    }
  }
}

function makeLeg(body,s){
  const leg=joint(body,'Leg')
  const b=patch(leg,'Bare feet')
  b.grid(20,10,(u,t)=>{
    const a=tau*u,r=16+6*sin(PI*t)
    return [r*sin(a)+(s===-1?72*(1-t)**1.29:9*(1-t)),-184+168*t,r*cos(a)-(s<0?52:0)*(1-t),159+10*sin(a),902+28*t,(s<0?1.06:.73)+.14*cos(a)+clamp((-sin(a)-.46)*4)*(s<0?1.32:.24)]
  })
  const instep=[[-21,2,7,11],[-16,12,2,18],[-6,16,0,29],[4,17,1,36],[15,17,3,34],
    [26,18,3,26],[40,22,0,20],[50,22,0,17],[57,16,1,13],[61,3,5,7]]
  b.grid(28,28,(u,t)=>{
    const a=tau*u,z=mix(-21,61,t),[w,sole,h]=section(instep,z)
    const x=w*sin(a),y=mix(sole,h,.5+.5*cos(a))
    const light=(s<0?1.25:.53)+.33*cos(a)-.29*sin(a)
    return [x,-y,z,153+.53*x-19*t,935+19*t,light]
  })
  for(let i=-2;i<=2;i++)b.dab(i*8.7*s,-6,57-2*i,5.4-i*.5,5.5-i*.25,11.5-i,136,958,8,7,s<0?1.36:1.03)
  b.finish()
  return (stride,step,kneel,sit)=>{
    leg.visible=kneel<.72
    leg.position.set(s===-1?-129+29*abs(stride):4,step*29+kneel*73,52*s*stride-25*s+161*sit-74*kneel)
    leg.rotation.set(1.39*kneel+.12*step,s===-1?-.42:1.09,0)
  }
}

export function makeMullai(){
  const root=new T.Group()
  root.name='Mullai'
  const body=joint(root,'Figure')
  body.scale.setScalar(.00206)
  const hips=joint(body,'Hips',0,-475)
  const spine=joint(hips,'Spine')
  const head=joint(spine,'Head',16,-218)
  const face=makePortrait(head)
  makeBodice(spine)
  const drape=makeSari(hips)
  const arms=sides.map(s=>makeArm(spine,s))
  const legs=sides.map(s=>makeLeg(body,s))
  const gaze=new T.Vector3()
  function pose(time,action='idle',amount=1,look,carrying=false){
    const k=clamp(amount),breath=sin(time*2.24),sway=sin(time*1.41+.7)
    const walk=action==='walk'?k:0,cycle=time*7.4,stride=walk*sin(cycle)
    const sit=action==='sit'?k:0,kneel=action==='kneel'?k:0,bend=sit+kneel
    const work=action==='work'?k:0,open=action==='open'?k:0,sing=action==='whistle'?k:0
    const reach=action==='look'?1:sing
    hips.position.set(4*sway+8*stride,475-181*sit-204*kneel-12*stride*stride,0)
    spine.position.y=1.7*breath
    spine.rotation.set(.055*walk+.39*work+.24*kneel+.15*open-.036*sing+.012*breath,
      -.121*stride+.085*work*sin(time*3.1),.023*sway-.04*sing)
    let yaw=.072*sway,lift=.06+.028*breath
    if(look && Number.isFinite(look.y)){
      gaze.copy(look)
      root.worldToLocal(gaze)
      yaw=clamp(Math.atan2(gaze.x,gaze.z),-.91,.91)
      lift=clamp(Math.atan2(gaze.y-1.48,Math.hypot(gaze.x,gaze.z)),-.37,.417)
    }else if(reach)lift=.422
    body.rotation.y=look ? .52*reach : 0
    head.rotation.set(-(lift+.09*reach)-spine.rotation.x*.8+.029*sway-.027*sing*sin(3.1*time),
      clamp(yaw-.704*reach-.3*spine.rotation.y,-1.08,1.08),-.165*reach+.024*sway,'YXZ')
    const blink=clamp(1-abs((time+1.3)%4.38-2.96)/.107)
    face(blink,sing*(.89+.1*sin(8*time)),reach)
    drape(stride,bend,sit)
    for(let i=0;i<2;i++){
      arms[i](time,action,k,stride,lift,carrying)
      legs[i](stride,walk*max(0,cos(cycle)*sides[i]),kneel,sit)
    }
  }
  pose(0)
  return {root,pose}
}
