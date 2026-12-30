import {onWater} from '../wildlife/wash.mjs'
import { swallowModel } from '../wildlife/swallow.mjs'
import { spotBill } from '../wildlife/waterfowl.mjs'
import { mahseer } from '../wildlife/mahseer.mjs'
import { skimTrail } from '../wake.mjs'
import * as T from '../vendor/three.js'
import {isEvening, isNight} from './daylight.mjs'
import {west, north} from '../gardens/plan.mjs'
import {reedModel, shoalModel, insectModel} from './wildlife-paint.mjs'

const {sin,cos,PI,hypot,atan2,min,max,abs} = Math
const turn=2*PI
const clamp=x=>min(1,max(0,x))
const ease=t=>clamp(t)**2*(3-2*clamp(t))
const mix=(a,b,t)=>a+(b-a)*t
const damp=(a,b,rate,dt)=>mix(a,b,1-Math.exp(-rate*dt))
const angle=a=>atan2(sin(a),cos(a))
const point=(u,v,y=0)=>new T.Vector3(west(u),y,north(v))
const near=(a,b,r)=> (a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2 < r*r

// Pool all wakes, soft contact shadows and small splashes in one draw.
// Break up the highlights with the changing width of a loaded brush.
function makeWakes(parent) {
  const count=6144, geometry=new T.BufferGeometry()
  const xyz=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const rgba=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',xyz)
  geometry.setAttribute('color',rgba)
  const index=[]
  const segments=24, stride=(segments+1)*2
  for(let base=0;base+stride<=count;base+=stride)for(let j=0;j<segments;j++){
    const i=base+j*2
    index.push(i,i+1,i+2,i+1,i+3,i+2)
  }
  geometry.setIndex(index)
  const paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
    toneMapped:false,transparent:true,depthWrite:false,forceSinglePass:true})
  const mesh=new T.Mesh(geometry,paint)
  mesh.name='Rings on the water'
  mesh.frustumCulled=false
  parent.add(mesh)
  let cursor=0
  const highlight=new T.Color(0xffedb8), shadow=new T.Color(0x103b46)
  function ring(x,y,z,w,d,heading,width,alpha,dark=false,wing=0) {
    if(alpha<=0 || cursor+stride>count)return
    const c=cos(heading), s=sin(heading), colour=dark?shadow:highlight
    for(let i=0;i<=segments;i++){
      const a=turn*i/segments, dx=w*sin(a), dz=d*cos(a)
      const u=c*dx+s*dz, v=c*dz-s*dx
      // Fast wing wakes show the outward crest, with the inside of
      // the arc falling back into the reflection.
      const crest=wing ? max(0,wing*sin(a))**3 : 1
      const light=dark?1:crest*(.52+.29*cos(3*a+.2)+.19*sin(7*a+.8))
      const k=dark?0:1-width*light
      xyz.setXYZ(cursor,x+u,y+.006,z+v)
      xyz.setXYZ(cursor+1,x+u*k,y+.006,z+v*k)
      rgba.setXYZW(cursor++,colour.r,colour.g,colour.b,dark?0:light*alpha)
      rgba.setXYZW(cursor++,colour.r,colour.g,colour.b,alpha*light)
    }
  }
  function flush(){
    mesh.visible=cursor>0
    if(cursor){
      geometry.setDrawRange(0,cursor/stride*segments*6)
      for(const a of [xyz,rgba]){
        a.clearUpdateRanges()
        a.addUpdateRange(0,cursor*a.itemSize)
        a.needsUpdate=true
      }
    }
    cursor=0
  }
  return {ring,flush}
}

function makeReed(parent,material,site,ring) {
  const {root,body,head,bend,wings,legs}=reedModel(material)
  const shoal=shoalModel(material)
  const home=new T.Vector3(site.x+1.44,0,site.z-.55)
  shoal.position.copy(home)
  root.position.copy(home)
  root.rotation.y=2.33
  parent.add(root,shoal)
  const start=home.clone(), target=home.clone()
  const shyness=[3.35,2.18,1.3,.78,.43]
  let visits=0, visiting=false, progress=1, duration=0, attention=0, gaze=0, dip=0
  function hop(x,z) {
    start.copy(root.position)
    target.set(x,0,z)
    progress=0
    duration=.6+hypot(x-start.x,z-start.z)*.24
  }
  return f=>{
    const {game,dt,time,water,callAge}=f
    const p=root.position
    // Only a real departure starts another visit. A turn, call, pause or
    // crossing through the flight radius should never award extra trust.
    if(dt && !f.cinematic){
      if(!near(home,game,18))visiting=false
      if(!visiting && near(p,game,8)){
        visits=min(shyness.length,visits+1)
        visiting=true
      }
    }
    root.visible=shoal.visible=near(home,game,90)
    if(!root.visible){
      p.copy(home)
      target.copy(home)
      progress=1
      attention=dip=gaze=0
      return
    }
    const dist=hypot(game.x-p.x,game.z-p.z,game.y-p.y-.51)
    const alarm=shyness[max(0,visits-1)]+min(.5,abs(game.speed)*.08)
    const watch=(1-ease((dist-1.5)/6))*(callAge<1.65?1:.67)
    attention=damp(attention,watch,4,dt)
    if(progress===1 && dt && !f.cinematic){
      if(!visiting && !target.equals(home))hop(home.x,home.z)
      else if(visiting && dist<alarm){
        // Vacate the little gravel bar for a clear reach beyond the reeds.
        const away=p.z<home.z-2 || (p.z===home.z && game.z<p.z)
        hop(home.x+(away?5.1:2.4),home.z+(away?4.22:-5.95))
      }
    }
    if(progress<1)progress=min(1,progress+dt/duration)
    const glide=ease((progress-.058)/.88), lift=sin(PI*glide)
    p.x=mix(start.x,target.x,glide)
    p.z=mix(start.z,target.z,glide)
    const surface=water(p.x,p.z)
    const bank=.088*(1-ease(hypot(p.x-home.x,p.z-home.z)/.48))
    const spread=ease(progress*5)*ease((1-progress)*5)
    const stroke=sin(progress*6*PI-.58)
    p.y=max(bank,surface*.62)+lift*1.02+spread*stroke*.053
    const heading=atan2(game.x-p.x,game.z-p.z)
    const bearing=progress<.88?atan2(target.x-start.x,target.z-start.z):
      attention>.16?heading:2.33+.32*sin(time*.49)
    root.rotation.y+=damp(0,angle(bearing-root.rotation.y),progress<1?11:1.55,dt)
    gaze=damp(gaze,attention*min(1,max(-1,angle(heading-root.rotation.y)))+.125*sin(time*2.31),6,dt)
    const catchTime=(time+2.7)%9.8
    const strike=ease((catchTime-5.85)/.33)*ease((7.1-catchTime)/.88)
    const fishing=.11+.095*sin(time*1.21)+strike*.94
    dip=damp(dip,mix(clamp(fishing)*(1-.83*attention),.28,spread),strike>.5?28:8,dt)
    const nod=callAge<1.6?sin(callAge*9.1)*sin(callAge*PI/1.6)*attention:0
    const reach=.36*sin(time*1.67)+attention+.17*nod-(isNight(f.sun)?.47:0)
    body.rotation.x=-.09*spread
    bend(head,dip,reach,gaze)
    head.rotation.set(.16+.055*sin(time*2)+dip*.81+.29*nod-.13*attention,gaze,.11*nod,'YXZ')
    for(let i=0;i<2;i++){
      const s=i*2-1
      legs[i].rotation.x=spread*1.25+s*.027
      const fan=wings[i]
      fan.visible=spread>.018
      fan.scale.set(s*spread,spread,spread)
      fan.rotation.set(-.1*stroke,s*.16,s*(.18+.94*stroke),'YXZ')
    }
    if(dist<35){
      ring(p.x,surface,p.z,.31,.43,root.rotation.y,0,.57-.4*lift,true)
      if(progress===1){
        const t=time*.52%1
        ring(p.x,surface,p.z,.24+t*.47,.24+t*.47,0,.043,(1-t)*.58)
      }else{
        ring(start.x,water(start.x,start.z),start.z,.2+progress,.2+progress,0,.047,1-progress)
      }
      if(catchTime>6.1 && catchTime<7.4 && attention<.4 && progress===1){
        const r=(catchTime-6.1)*.43
        ring(p.x+.73*sin(root.rotation.y),surface,p.z+.73*cos(root.rotation.y),r,r,0,.10,1-r*1.8)
      }
    }
  }
}

function makeFamily(parent,centre,rx,rz,phase,ring,backs) {
  const family=new T.Group()
  const back=new T.Vector3()
  backs.push(back)
  family.name='Duck family'
  const swimmers=Array.from({length:5},(_,i)=>spotBill(i>0))
  const ducks=swimmers.map(bird=>bird.root)
  family.add(...ducks)
  onWater(family)
  parent.add(family)
  let scatter=0, surge=0
  return ({game,dt,time,sun,storm,water,callAge,mode})=>{
    family.visible=near(game,centre,44)
    if(!family.visible)return
    const {x,z}=centre
    const close=ducks.some(duck=>near(duck.position,game,1.9))
    scatter=damp(scatter,close?1:0,close?5:.8,dt)
    surge+=dt*scatter*.36
    const night=isNight(sun)
    const tight=1-.24*storm-(night?.22:0)
    const clock=phase+(time*.41+surge)/rx
    for(let i=0;i<ducks.length;i++){
      const duck=ducks[i]
      const a=clock-i*.475*tight/rx
      const dx=-rx*sin(a), dz=rz*cos(a)
      const yaw=atan2(dx,dz), c=cos(yaw), s=sin(yaw)
      const lane=(i%2?1:-1)*(i?.16+.09*sin(2*time+i)+scatter*.19:0)*tight
      const u=x+rx*cos(a)+lane*c, v=z+rz*sin(a)-lane*s
      const surface=water(u,v)
      const bob=sin(time*(3.3+.08*i)+i*2.4+phase)
      const r=i?(mode==='after'?.64:.48):1
      if(i)duck.scale.setScalar(r)
      duck.position.set(u,surface+.006*r*bob,v)
      duck.rotation.set(.037*bob+.08*scatter,yaw+.04*bob,.037*sin(time*2.48+i),'YXZ')
      if(!i)duck.localToWorld(back.set(0,.186,-.056))
      const response=(1-ease(callAge/2))*(1-ease(hypot(game.x-u,game.z-v)/11))
      const forage=(time+i*2.3+phase)%13
      const nibble=ease((forage-10)/.71)*ease((12.6-forage)/.88)*(1-response)*(1-scatter)
      const turnToPip=angle(atan2(game.x-u,game.z-v)-yaw)
      swimmers[i].look(time+i*2.3,.08*bob+.82*nibble-.2*response,
        .32*sin(time*1.82+i*1.27)+response*max(-1.33,min(1.33,turnToPip))*.54+(night?.71:0),
        .05*bob,nibble,.024*response)
      ring(u,surface,v,.164*r,.314*r,yaw,0,.77,true)
      for(let j=0;j<2;j++){
        const t=(time*.81+surge+.33*i+.5*j)%1, behind=t*.39
        ring(u-behind*s,surface,v-behind*c,r*(.125+.245*t),r*(.23+.18*t),
          yaw,.064+.045*scatter,(1-t)*.93)
      }
    }
  }
}

function makeSchool(parent,centre,phase,ring) {
  const {fish,swim}=mahseer()
  onWater(fish)
  parent.add(fish)
  return ({game,time,sun,water,storm,callAge})=>{
    const t=(time+phase)%6.9
    fish.visible=false
    if(!near(centre,game,22) || t>1.66 || storm>.65 || isNight(sun))return
    const a=phase+Math.floor((time+phase)/6.9)*2.4
    const u=sin(a), v=cos(a), {x,z}=centre, y=water(x,z)
    const fly=(t-.066)/.58, h=4*fly*(1-fly), r=.03+.46*t
    // A call before takeoff startles the fish into staying submerged.
    // Once airborne it always completes its arc.
    const jump=callAge<t || callAge>t+1
    if(t<.746 && jump){
      fish.visible=true
      fish.position.set(x+u*fly*.9,y+h*.26,z+v*fly*.9)
      fish.rotation.set(atan2((2*fly-1)*1.04,.9),a+.096*sin(t*28),.2*sin(t*11),'YXZ')
      swim(t*33+phase,.69)
    }
    if(t>.04)ring(x,y,z,r,r,0,.09,1-t)
    if(t>.628 && jump){
      const d=.53*(t-.628)
      ring(x+u*.9,y,z+v*.9,d,d,0,.096,1-d*1.7)
    }
  }
}

// Each kind shares a pair of streamed instance buffers, one for bodies
// and one for wings. A whole flight of swallows costs two draws.
function flight(parent,model,locations,kind,height) {
  const bird=kind==='swallow', dragon=kind==='dragonfly'
  const patches=locations.map(([u,v,h,count])=>({
    centre:point(u,v,h), seed:u*.27+v*.45,
    alarm:new Float32Array(count)
  }))
  const capacity=patches.reduce((n,p)=>n+p.alarm.length,0)
  function batch(mesh,count) {
    const instances=new T.InstancedMesh(mesh.geometry,mesh.material,count)
    instances.instanceMatrix.setUsage(T.DynamicDrawUsage)
    instances.name=mesh.name
    instances.frustumCulled=false
    parent.add(instances)
    return instances
  }
  const bodies=batch(model,capacity), wings=batch(model.children[0],capacity*2)
  const radius=bird?48:15
  return ({game,time,dt,storm,water,sun,callAge,mode})=>{
    bodies.count=wings.count=0
    const active=!isNight(sun) && storm<(bird?.86:dragon?.61:.37)
    if(active)for(const {centre,seed,alarm} of patches){
      if(!near(centre,game,radius))continue
      const {x,y,z}=centre
      const level=max(0,water(x,z)-y+.48)
      for(let i=0;i<alarm.length;i++){
        if(!bird && isEvening(sun) && i>0)break
        if(!dragon && !bird && sun==='dawn' && i>1)break
        const initial=seed+i*2.4
        const a=time*(bird?.53:dragon?1.22:.91)+initial
        let u,v,h,yaw,pitch,bank,flap
        const react=alarm[i]
        if(bird){
          // Tilt into a wide oval, trade a few quick beats for a long
          // sweeping glide, climb back out in answer to a passing Pip.
          const rx=7.7+i*.76, rz=4.9+i*.44
          const rise=sin(2*a+.2)
          u=rx*cos(a)
          v=rz*sin(a)
          h=1.16*rise+.24*i+2.2*react+.55*storm
          yaw=atan2(-rx*sin(a),rz*cos(a))
          pitch=-.28*cos(2*a+.2)-.15*react
          bank=.39+.22*cos(2*a)+.09*rise
          const beats=max(react,ease((sin(time*2.63+initial)+.17)*2))
          flap=.17+beats*(.24+.92*sin(36*time+initial))
        }else{
          const radius=1.32+.31*i
          const k=dragon?a+.49*sin(a*1.88):a
          u=radius*cos(k)+.23*sin(2.7*k)
          v=radius*.67*sin(2*k)+.29*cos(k)
          h=.26*sin(2.3*a)+.094*sin(6*a)+.083*i+react*(dragon?.84:1.07)
          yaw=atan2(-radius*sin(k)+.62*cos(2.7*k),1.34*radius*cos(2*k)-.29*sin(k))
          pitch=-.19*cos(2.3*a)-.21*react
          bank=.44*sin(a*2.8)
          flap=dragon?.16+.31*sin(98*time+initial):.43+.83*sin(32*time+sin(4*a)+initial)
        }
        const p=model.position
        const clearance=height(x+u,z+v)+(bird?1.1:.2)
        p.set(x+u,max(clearance,y+level+h),z+v)
        const startled=near(game,p,bird?2.1:1.07) || (callAge<.52 && near(game,p,bird?12:4))
        alarm[i]=damp(react,startled?1:0,startled?6:1.28,dt)
        model.rotation.set(pitch,yaw,bank,'YXZ')
        model.scale.setScalar((1+.108*sin(initial))*(mode==='after'&&!bird?1.08:1))
        model.children[0].rotation.z=-flap
        model.children[1].rotation.z=flap
        model.updateMatrixWorld(true)
        bodies.setMatrixAt(bodies.count++,model.matrixWorld)
        for(const feather of model.children)wings.setMatrixAt(wings.count++,feather.matrixWorld)
      }
    }
    bodies.visible=wings.visible=!!bodies.count
    if(bodies.visible)bodies.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true
  }
}

export function makeWildlife({scene,sites,gardens}) {
  const root=new T.Group()
  root.name='Garden wildlife'
  scene.add(root)
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  const {ring,flush}=makeWakes(root)
  const {height}=gardens
  const trail=skimTrail(ring)
  const backs=[]
  const updates=[
    makeReed(root,material,sites.lake,ring),
    makeFamily(root,point(1440,131),6.8,3.4,1.85,ring,backs),
    makeFamily(root,point(213,571),5.7,3.8,.12,ring,backs),
    makeFamily(root,point(797,574),2.95,1.65,.63,ring,backs),
    makeSchool(root,point(1333,120),2.75,ring),
    makeSchool(root,point(274,572),.63,ring),
    makeSchool(root,point(816,566),.16,ring),
    makeSchool(root,point(1305,647),4.37,ring),
    flight(root,swallowModel(),[
      [637,321,5.4,3],[820,350,4.6,3],[431,484,4.7,2],[771,691,6.8,3],
      [247,571,5.8,2],[1324,133,3.9,3],[1408,625,4.3,2],[465,748,4.4,3],
      [879,738,9.6,2],[1078,439,4.7,2],[788,243,7.7,2],
    ],'swallow',height),
    flight(root,insectModel(material,'gold'),[
      [634,377,2.36,4],[620,386,2.65,3],[662,369,6.43,3],[592,492,2.8,4],
      [759,458,2.5,4],[951,578,2.02,3],[872,604,2.1,3],[560,553,2.3,4],
      [722,565,1.09,3],[1181,556,2.46,3],[456,714,2.15,3],[1335,97,1.19,2],
    ],'gold',height),
    flight(root,insectModel(material,'blue'),[
      [648,378,2.42,3],[614,384,4.26,3],[697,442,2.72,4],[853,482,2.32,3],
      [791,521,1.34,3],[883,586,1.1,3],[284,592,1.12,3],[1312,175,1.17,3],
    ],'blue',height),
    flight(root,insectModel(material,'dragonfly'),[
      [292,583,.77,4],[240,559,.68,3],[755,546,.64,4],[818,573,.57,3],
      [878,589,.74,4],[1263,154,.77,3],[1348,116,.62,3],[1369,133,.7,3],
      [651,343,.68,3],[418,729,1.63,3],[1328,587,.67,4],[1352,649,.64,3],
    ],'dragonfly',height),
  ]
  function update(f) {
    root.visible=!f.aerial && !f.editing
    if(!root.visible)return
    trail(f)
    for(const run of updates)run(f)
    flush()
  }
  return {update,backs}
}
