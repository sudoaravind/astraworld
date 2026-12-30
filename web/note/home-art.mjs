import * as T from '../vendor/three.js'
import {makeFledgling} from './fledgling.mjs'
import {paint, workshop, gold, ink, light, mix} from '../story/landmark-paint.mjs'
import {insectModel} from '../story/wildlife-paint.mjs'
import {forkTail,flySwallow} from '../wildlife/swallow.mjs'

const {sin,cos,PI,abs}=Math
const {smoothstep}=T.MathUtils

// Shared by the cloth mesh and the birds settling onto it. The folds
// rise almost a foot-length between the centre and the stitched rim.
const lining=(t,a)=>-.004+.028*smoothstep(t,.16,.76)+t*(.003*cos(a*12)+.002*sin(a*7+t))
export function onLining(b,x,z,feet=.029){
  const u=x/1.2
  return {x:b.x+x,z:b.z+z,y:b.y+feet+lining(Math.hypot(u,z)/.191,Math.atan2(z,u))}
}

// After the wrens inherit the old cradle, a new plait folds over the
// wicker. Keep the feather, the sill and the perch at their old marks.
export function newBasket(c){
  const b=c.sites.basket,pen=workshop(c.root,paint(c.gardens),b)
  const indigo=0x183953,pond=0x278e8b,cane=0xffdb8c
  const edge=(i,r,h)=>{
    const a=i*PI/36
    return [1.2*r*cos(a),h,r*sin(a)]
  }
  // A pale bed inside twelve folded lotus points. The little flutes
  // follow the creases in the fabric all the way down to the reed.
  const fold=(i,j)=>{
    const a=i*PI/36,petal=.78-.032*(i%6-3)**2
    const t=j<=8?petal*j/8:petal+(1-petal)*(j-8)/4
    return edge(i,.191*t,lining(t,a))
  }
  const stitch=k=>edge(k,.192,k%2?-.027:.011)
  for(let i=0;i<72;i++){
    const dye=(k,j)=>{
      const color=j<8?0xffe3b0:j===8?gold:j>=11?indigo:k%6<3?pond:0x186574
      const crease=.08*sin(i*4+j*.22)*smoothstep(j,1,7)
      return mix(color,ink,.13+.38*(1-smoothstep(j,0,3))-crease)
    }
    for(let j=0;j<12;j++){
      pen.face([dye(i,j),dye(i+1,j),dye(i+1,j+1),dye(i,j+1)],
        fold(i,j),fold(i+1,j),fold(i+1,j+1),fold(i,j+1))
    }
    const a=edge(i,.19,-.036),d=edge(i+1,.19,-.036)
    pen.face([indigo,indigo,pond,pond],a,d,fold(i+1,12),fold(i,12))
    // Twisted palm binding over a dark, deep cuff.
    pen.rod(fold(i,12),fold(i+1,12),.006,i%2?cane:0xc97a3d,6,false)
    pen.rod(a,d,.004,gold,5,false)
    pen.rod(fold(i,8),fold(i+1,8),.0012,cane,4,false)
    pen.rod(stitch(i),stitch(i+1),.003,i%2?0xd18c51:light,5,false)
  }
  pen.finish('Window · lotus basket',0,b.y)
  c.basket=b
}

// The lowest leaves hug the slope. Keep the near side flat enough to
// see the injured wing from ground level. Raindrops run down the ribs.
// The beads on the raised ribs and the single drop on the spoon use the
// same small lens. A dark reflected canopy sits over the lighter belly.
function bead(honey=false){
  const geometry=new T.SphereGeometry(1,30,20)
  const profile=geometry.attributes.position
  for(let i=0;i<profile.count;i++){
    const x=profile.getX(i),y=profile.getY(i),z=profile.getZ(i)
    const radius=honey?.00298*(1-.312*y-.24*smoothstep(y,.26,1)):.00314*(1-.309*y)
    profile.setXYZ(i,radius*x,honey?.00359*y+.00078*y*y:.00243*(y+.83),radius*z)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{amber:{value:+honey}},
    vertexShader:`
      varying vec3 N,V;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        V=cameraPosition-world.xyz;
        N=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 N,V;
      uniform float amber;
      void main(){
        vec3 n=normalize(N),v=normalize(V);
        float edge=pow(1.-max(0.,dot(n,v)),2.);
        float light=pow(max(0.,dot(n,normalize(v+vec3(-.2,1.,.35)))),59.);
        float streak=smoothstep(.975,.99,dot(n,normalize(v+vec3(.26,.48,-.43))));
        float hall=smoothstep(-.23,.03,n.y);
        vec3 glass=mix(vec3(.55,.93,.89),vec3(.05,.31,.27),hall);
        vec3 gold=mix(vec3(.95,.41,.029),vec3(1.,.845,.19),hall);
        vec3 wash=mix(glass,gold,amber)+edge*vec3(.35,.54,.57);
        gl_FragColor=vec4(mix(wash,vec3(1.,.99,.85),min(1.,1.63*light+.59*streak)),min(1.,.63+.21*amber+.4*edge+light));
      }`,
  }))
}

// The same open loop that turns up on the indigo cloth. As the
// primaries lift, the loose end comes free and settles on the leaf.
function cutWire(leaves,paper){
  const pen=workshop(leaves,paper,{x:0,z:0})
  const loop=t=>[-.033+.023*cos(t),.015+.0011*sin(3*t)+.00039*t
    +.0063*smoothstep(t,1.66,2.61)-.0031*smoothstep(t,3.4,5.75),.005+.021*sin(t)]
  for(let i=0;i<54;i++){
    const t=.401+i*.101
    pen.rod(loop(t),loop(t+.101),.000625,i%13<3?0xffd685:0xea9441,8,false)
  }
  pen.rod(loop(.401),[-.025,.013,.024],.0006,0xffbd69,8)
  pen.rod(loop(.401+.101*54),[-.009,.014,-.014],.0006,0xffcd7c,8)
  const snare=pen.finish('Rain · severed wire')
  const water=bead()
  snare.add(water)
  const tint=snare.geometry.attributes.color
  const base=tint.array.slice()
  const points=snare.geometry.attributes.position
  return c=>{
    const s=c.local
    const caught=(s.wing||0)*(1-(s.press||0))
    const strain=smoothstep(c.callAge,.61,1.29)-smoothstep(c.callAge,1.33,1.64)
    const loose=smoothstep(s.press||0,.167,.63)
    const lift=.052*strain+.161*caught
    snare.rotation.z=lift
    snare.position.set(-.016*loose,.051*lift-.004*loose,-.003*loose)
    water.position.fromArray(loop(1.16+.114*strain+.283*caught))
    water.scale.setScalar(.691*(1-loose))
    // Move a reflection along the wet copper when it turns.
    const line=-.041-.013*sin(c.time*2.184)-.084*lift
    for(let j=0;j<tint.count;j++){
      const d=(points.getX(j)-line)*197
      const shine=.88/(1+d*d)
      for(let k=3*j;k<3*j+3;k++)tint.array[k]=base[k]+(255-base[k])*shine
    }
    tint.needsUpdate=true
  }
}

function shelter(c,paper){
  const origin={x:c.g.x,y:c.g.y,z:c.g.z}
  const pen=workshop(c.root,paper,origin)
  const {rand,face,rod}=pen
  const ribs=[]
  // New curled leaves catch the rain. Use one continuous wash across
  // each leaf, with secondary veins set into it and a narrow light rim.
  const ground=(x,z)=>c.height(origin.x+x,origin.z+z)-origin.y
    +.074*(1-smoothstep(Math.hypot(x,z),.093,.286))
  for(let k=0;k<22;k++){
    const a=k*2.4+.21*rand(),r=k<11?.091+.066*rand():.16+.135*rand()
    const behind=Math.max(0,cos(a)-sin(a))
    const height=.014+(.023+rand()*.052)*behind
    const curl=.31+.56*rand(),base=.014+rand()*.006-.012*Number(k>=11)
    const w=.016+.013*rand()+r*.084
    const wave=rand()*PI
    const rib=(t,side=0,vein=0)=>{
      const tip=sin(t*PI)**.742
      const v=side*w*tip*(.93+.11*sin(wave+t*5.3)),u=r*t+.005*side*tip
      const x=cos(a)*u-sin(a)*v,z=sin(a)*u+cos(a)*v
      const leaf=height*t*t+.007*tip+.022*t*tip+.013*t*sin(4*t+wave)
      const y=ground(x,z)+base+leaf+.383*abs(v)+curl*v*v*2.24+.0029*side*sin(9*t+wave)
      // The weight of the chick has pressed the leaves flat under
      // the hurt wing and wire. Keep a soft bank behind her.
      const m=smoothstep(-x,.001,.016)*smoothstep(z,-.054,-.016)
      const pressed=Math.min(y,.012+.053*(-x)-.147*z)
      return [x,y+(pressed-y)*m+vein,z]
    }
    const upper=[0x3a924f,0x428245,0x278467,0x65a94b,0x195944,0x367238][k%6]
    const shade=(t,s)=>{
      const shade=.141+.578*t+.047*sin(17*t+wave)+.234*abs(s)
      const tint=mix(0x0e3231,upper,shade)
      return mix(tint,0xc8d965,(abs(s)>.93?.201:.0)+.13*Number(s>0)*t)
    }
    for(let i=0;i<21;i++){
      const t=i/21,u=(i+1)/21
      for(const d of [-1,1]){
        for(let j=0;j<5;j++){
          const b=j*d/5,m=(j+1)*d/5
          face([shade(t,b),shade(u,b),shade(u,m),shade(t,m)],rib(t,b),rib(u,b),rib(u,m),rib(t,m))
        }
        if(i%3===1&&i<17){
          const v=k=>rib(t+k*.109,d*k*.83,.000148)
          const w=k=>rib(t+k*.109+.0029*(1-k),d*k*.83,.000152)
          for(let l=0;l<5;l++)face(mix(upper,light,.136),v(l/5),v((l+1)/5),w((l+1)/5),w(l/5))
        }
      }
      rod(rib(t),rib(u),.00056*(1-.7*t),mix(0x345e3d,0xcbdb71,.26+.36*t),5,false)
    }
    if(k%2===0)ribs.push(rib)
  }
  const leaves=pen.finish('Rain · curled leaves',0,c.g.y)
  const flex=cutWire(leaves,paper)
  // Her hand follows the slope. The leaves in its path fold down,
  // starting at the tips, then spring back behind her wrist.
  const foliage=leaves.geometry.attributes.position
  const rest=foliage.array.slice()
  const fold=(x,y,z)=>{
    const d=.68*x+.733*z
    const depth=smoothstep(d,-.022,.038)
    const reach=1-smoothstep(abs(.733*x-.68*z),.062,.103)
    return Math.max(0,y+.011+.053*depth)*smoothstep(d,-.027,.005)*reach
  }
  const bend=Float32Array.from({length:foliage.count},(_,i)=>fold(...rest.subarray(3*i,3*i+3)))
  let last=0
  const drop=bead()
  drop.name='Rain · beads of water'
  const drops=ribs.map((rib,i)=>{
    const bead=i?drop.clone():drop
    leaves.add(bead)
    return bead
  })
  // A few near streaks within the tiny patch of ground in the lens.
  const rain=new T.BufferGeometry()
  const streaks=new T.BufferAttribute(new Float32Array(9*42),3)
  rain.setAttribute('position',streaks)
  const shower=new T.Mesh(rain,new T.MeshBasicMaterial({
    color:0xc6f4ff,side:T.DoubleSide,transparent:true,opacity:.43,depthWrite:false,
  }))
  shower.frustumCulled=false
  leaves.add(shower)
  return visible=>{
    leaves.visible=visible
    if(!visible)return
    flex(c)
    const weight=smoothstep(c.local.wing||0,.197,.57)*(1-smoothstep(c.local.up||0,.17,.66))
    if(last!==weight){
      for(let i=0;i<bend.length;i++)foliage.setY(i,rest[3*i+1]-weight*bend[i])
      foliage.needsUpdate=true
      last=weight
    }
    for(let i=0;i<streaks.count/3;i++){
      const t=(i*.62+c.time*(3+.26*sin(i)))%1
      const x=.198*sin(i*2.4)+.047*t,y=.24-.32*t,z=.16*cos(13*i)
      streaks.setXYZ(3*i,x,y,z)
      streaks.setXYZ(3*i+1,x+.003,y-.022,z)
      streaks.setXYZ(3*i+2,x+.0036,y-.022,z+.0006)
    }
    streaks.needsUpdate=true
    drops.forEach((m,i)=>{
      const t=(c.time*.72+i*.38)%1
      const [x,y,z]=ribs[i](.94-.51*t*t)
      m.position.set(x,y-weight*fold(x,y,z),z)
      m.scale.setScalar(sin(PI*t)**.4)
    })
  }
}

// Keep the sling on the breathing part of this instance, clear of the head.
export function sickbed(c) {
  const memory=makeFledgling(c.root,c.sunbird),sill=c.sites.basket
  const {group,down,silk}=memory
  const paper=paint(c.gardens), origin={x:0,z:0}
  const leaves=shelter(c,paper)
  const band=workshop(down,paper,origin)
  for(let i=0;i<20;i++){
    const p=(i,j)=>{
      const a=i*PI/10
      return [-.0071+.0049*cos(a),.0142+.0093*sin(a)+.0012*j,-.005+.0038*j]
    }
    for(let j=-1;j<=1;j++){
      const dye=j===0?0xcb6934:0xffe8b3
      band.face([dye,dye,light,light],p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1))
    }
  }
  const sling=band.finish('Pip · cotton sling')

  // A split leaf curled into a spoon. A bead rests under its lip until
  // the player reaches for it, then the leaf slips back over the rim.
  const pen=workshop(memory.group,paper,origin)
  const leaf=(i,a=0)=>{
    const t=i/14, width=.022*sin(PI*t)**.8
    return [a*width,.005*sin(PI*t)+.015*t*t+.24*width*a*a,.14*t]
  }
  for(let i=0;i<14;i++){
    pen.rod(leaf(i),leaf(i+1),.0008,0xf4d15b,4)
    for(const s of [-1,1]){
      pen.face([0xadb23f,0xfadd62,0x44884c,0x196754],leaf(i),leaf(i+1),leaf(i+1,s),leaf(i,s))
      if(i%2 && i<11)pen.rod(leaf(i),leaf(i+3,s*.92),.00035,0xaec754,3)
    }
  }
  const spoon=pen.finish('Pip · folded leaf')
  const dew=bead(true)
  dew.name='Pip · flower nectar'
  memory.group.add(dew)
  const bill=new T.Vector3()
  function tend(){
    const s=c.local,found=s.phase==='rain'
    leaves(found)
    const age=c.time-(s.sip??Infinity), lift=smoothstep(age,.51,1.2)
    const sip=smoothstep(age,0,.23)-smoothstep(age,.445,.82)
    const beadSize=1-smoothstep(age,.23,.44)
    const peep=smoothstep(c.callAge,0,.32)-smoothstep(c.callAge,.57,1.32)
    const waking=s.phase==='nurse' && c.line?.index===0
    const awake=waking?smoothstep(c.elapsed,.5,1.42):1
    const blink=found&&s.lifting?smoothstep(c.elapsed,.34,.806)-smoothstep(c.elapsed,.931,1.58):0
    const strain=smoothstep(c.callAge,.61,1.29)-smoothstep(c.callAge,1.33,1.64)
    const chirp=smoothstep(c.callAge,0,.137)*(1-smoothstep(c.callAge,.26,.526))
    group.position.copy(found?s.chickAt||c.g:sill)
    down.visible=c.hidePip
    sling.visible=silk.visible=!found
    down.rotation.x=-.101*sip
    down.position.y=(found?.0049:-.00326)+.00038*sin(c.time*6.52)+.00064*peep
    const raise=(s.wing||0)*(.178+.822*smoothstep(s.press||0,.234,.795))
    memory.pose({time:c.time,found,peep,awake,blink,sip,strain:.38*strain,lift,chirp,raise,up:s.up||0})
    const offer=s.phase==='nurse'&&(!c.line||c.line.shot===s.pip)
    const away=offer && c.line?1-smoothstep(c.elapsed,.16,2.02):lift
    spoon.position.set(-.0006+away*.115,.027+.072*away+.0006*sin(c.time*2),.035+.183*away)
    if(sip){
      memory.tip(bill)
      // The last bead runs off the leaf onto the tip of the bill.
      bill.z+=.00116+.00158*beadSize
      bill.y+=.00257+.00061*(1-beadSize)
      spoon.position.lerp(bill,sip)
    }
    spoon.rotation.set(-.2,.37+.21*lift,.08*sin(c.time))
    dew.position.copy(spoon.position)
    dew.position.y-=.00395+.00035*(1-beadSize)
    dew.scale.setScalar(beadSize)
    spoon.visible=offer || (s.phase==='fed' && age<1.51)
    s.spoon=spoon.visible?spoon.localToWorld(new T.Vector3(0,.014,.139)):null
    dew.visible=spoon.visible && age<.44
  }
  tend.dispose=memory.dispose
  return tend
}

const wildlifePaint=()=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
function flap(model,angle){
  model.children[0].rotation.z=-angle
  model.children[1].rotation.z=angle
}

// Linger and the butterflies settle around the bird. Whistle and they
// scatter in a turning column. The closest one hesitates on the rim.
export function butterflies(c,centre=c.sites.basket) {
  const paint=wildlifePaint()
  const models=[insectModel(paint,'blue'),insectModel(paint,'gold')]
  const cloud=Array.from({length:7},(_,i)=>models[i%2].clone())
  c.root.add(...cloud)
  return (rest,away)=>{
    for(const [i,m] of cloud.entries()){
      const t=c.time+i*8.7
      const fold=smoothstep(rest,.13*i,.13*i+1.45)
      const flee=Math.max(0,away-.043*i)
      const a=2.4*i+.25*sin(t)+1.1*flee+(1-fold)*sin(t*1.6)
      const r=.143+.018*(i%3)+(1-fold)*(.35+.15*cos(t*2.4))+flee*(.67+.15*cos(i))
      const b=centre
      // Gather beyond the open hand, leaving the lane to the lens clear.
      m.position.set(b.x+r*sin(a),b.y+.067+(1-fold)*(.24+.15*sin(t*3))+flee*(.63+.36*sin(i)),
        b.z-.18-.39*Math.abs(r*cos(a))-.19*flee)
      m.scale.setScalar(.58+.11*(i%3))
      m.rotation.set(.12*sin(t),a+PI,.21*sin(t*2),'YXZ')
      flap(m,.72+(.17+.56*smoothstep(1-fold+flee,0,.36))*sin(t*(30-18*fold)))
      m.visible=flee<3
    }
  }
}

export const raceTime=high=>high?4.64:5.17

export function swallows(c,start,track,end,high) {
  const flock=Array.from({length:3},forkTail),first=flock[0]
  c.root.add(...flock)
  // Approach the arch level with the eaves, then cut around its river
  // side. Distance along the curve keeps the birds moving through the turn.
  const path=new T.CatmullRomCurve3([new T.Vector3().copy(start),...track,new T.Vector3().copy(end)])
  const pathLength=path.getLength(),pos=new T.Vector3(),dir=new T.Vector3()
  // The flock flies on to the hat but the timer stops at the final garland,
  // on the same plane as Pip. Sample arc length at each authored control point.
  const lengths=path.getLengths((track.length+1)*48)
  const run=lengths[track.length*48],duration=raceTime(high)
  const pace=(run-1.17)/duration
  const distance=t=>t*pace+1.17+(high?.7:3.15)*sin(PI*Math.min(1,t/duration))
  const splits=track.map((point,i)=>{
    if(i===track.length-1)return duration
    let lo=0,hi=duration
    for(let j=0;j<14;j++){
      const t=(lo+hi)/2
      if(distance(t)<lengths[(i+1)*48])lo=t
      else hi=t
    }
    return hi
  })
  function draw(seconds){
    for(const [i,m] of flock.entries()){
      const t=c.time,metres=distance(seconds)-(.29+.31*seconds)*i
      const k=Math.min(1,metres/pathLength)
      const a=Math.max(0,metres-pathLength)/2.9
      path.getPointAt(k,pos)
      path.getTangentAt(k,dir)
      const side=.68*(i-1)+.29*sin(13*k+i)+2.6*(1-cos(a))
      const travel=2.6*sin(a)
      const h=.06*sin(7*t+i)+.22*sin(15*k+i)+.16*i+.44*sin(a)
      m.position.set(pos.x+travel*dir.x+side*dir.z,pos.y+h,pos.z+travel*dir.z-side*dir.x)
      const proximity=c.camera?m.position.distanceTo(c.camera.position):1
      const scale=smoothstep(proximity,.19,.54)
      m.visible=scale>0
      m.scale.setScalar(scale)
      m.rotation.set(.07*sin(7*t+i),Math.atan2(dir.x,dir.z)+a,.16*sin(17*k+i)-.44*Math.min(1,a),'YXZ')
      flySwallow(m,35*t+2*i,smoothstep(cos(3*t+i),-.91,.39))
    }
  }
  // At the line only the fork-tail that set the time is in the close-up.
  function rival(p,yaw,bank,t){
    first.visible=true
    first.position.copy(p)
    first.scale.setScalar(1)
    first.rotation.set(-.04,yaw,bank,'YXZ')
    flySwallow(first,15*t+.8,.94)
  }
  return {draw,duration,splits,rival,hide(){for(const m of flock)m.visible=false}}
}

// Catch sunlight on the actual moving barbs. A separate pass shares Pip's
// pose, leaving her paint, flight animation and original material alone.
export function wingFlash(c){
  let feathers
  c.root.parent?.getObjectByName('Flight_rig')?.traverse(part=>{
    if(part.isSkinnedMesh && part.material.name==='Flight')feathers=part
  })
  if(!feathers)return ()=>{}
  const sheen=feathers.clone(false)
  sheen.name='Falls · sun on the primaries'
  sheen.geometry=feathers.geometry.clone()
  sheen.morphTargetInfluences=feathers.morphTargetInfluences
  sheen.material=new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    blending:T.AdditiveBlending,toneMapped:false,forceSinglePass:true,
  })
  const {position,color}=sheen.geometry.attributes
  for(let i=0;i<position.count;i++){
    const span=Math.abs(position.getX(i))-.65*position.getZ(i)
    const bright=smoothstep(span,.019,.039)*(.23+.77*smoothstep(color.getY(i),.026,.13))
    color.setXYZ(i,bright,.485*bright,.028*bright)
  }
  sheen.frustumCulled=false
  sheen.onBeforeRender=()=>sheen.matrixWorld.copy(feathers.matrixWorld)
  c.root.add(sheen)
  return strength=>{
    sheen.visible=strength>0
    sheen.material.opacity=strength
  }
}

// Two brass oil lamps hung from the eaves. Feathered, camera-facing
// washes over the flame leave a warm halo against the blue of night.
export function lamplight(c){
  const b=c.sites.basket, pen=workshop(c.root,paint(c.gardens),b)
  const lamps=[]
  for(const x of [-1.93,1.59]){
    for(const d of [-1,1])pen.rod([x,1.46,.07],[x+d*.108,.85,.07],.008,gold)
    pen.turned(x,0,.07,[[.69,.012,light],[.76,.045,ink],[.78,.035,gold],[.81,.105,0x923c20],
      [.86,.134,gold],[.87,.13,light],[.872,.117,0xbc511b]],18)
    pen.turned(x,0,.07,[[.868,.021,0xf64b19],[.93,.037,0xffc031],[1.012,.004,0xfff8bd]],10)
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{strength:{value:1}},
      vertexShader:`varying vec2 p;
        void main(){p=uv-.5; gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy,.05,0.));}`,
      fragmentShader:`varying vec2 p; uniform float strength;
        void main(){float a=max(0.,1.-2.*length(p));
          gl_FragColor=vec4(1.,.49,.091,strength*(.42*pow(a,4.)+pow(a,24.)));}`
    })
    const glow=new T.Mesh(new T.PlaneGeometry(1.2,1.2),material)
    glow.position.set(b.x+x,b.y+.93,b.z+.07)
    glow.name='Window · lamplight'
    c.root.add(glow)
    lamps.push(material)
  }
  pen.finish('Window · two hanging lamps',0,b.y)
  return ()=>lamps.forEach((m,i)=>m.uniforms.strength.value=1+.1*sin(c.time*9+i)+.06*cos(c.time*27+i))
}
