import * as T from '../vendor/three.js'
import {makeMemory} from '../story/cinema-memory.mjs'
import {paint, workshop, gold, ink, light, mix} from '../story/landmark-paint.mjs'
import {insectModel, swallowModel} from '../story/wildlife-paint.mjs'

const {sin,cos,PI}=Math
const {smoothstep}=T.MathUtils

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
    const h=-.004+.028*smoothstep(t,.16,.76)+t*(.003*cos(a*12)+.002*sin(a*7+t))
    return edge(i,.191*t,h)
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
function shelter(c,paper){
  const pen=workshop(c.root,paper,c.g)
  const ribs=[]
  for(let k=0;k<11;k++){
    const a=k*2.4,r=.088+.043*sin(k*11)**2
    const height=.014+.084*Math.max(0,cos(a)-sin(a))
    const rib=(t,side=0)=>{
      const u=t*r,v=side*.024*sin(t*PI)**.72
      const x=cos(a)*u-sin(a)*v,z=sin(a)*u+cos(a)*v
      const y=c.height(c.g.x+x,c.g.z+z)-c.g.y
      return [x,y+.011+height*t*t+.006*sin(t*PI)+.27*Math.abs(v),z]
    }
    for(let i=0;i<10;i++){
      const t=i/10,u=(i+1)/10
      pen.rod(rib(t),rib(u),.00063,0x94b959,4)
      for(const d of [-1,1]){
        const edge=d>0?0x277456:0x509451
        pen.face([0x113e39,0x216352,edge,0x183841],rib(t),rib(u),rib(u,d),rib(t,d))
        if(i%2 && i<8)pen.rod(rib(t),rib(t+.2,d*.88),.00038,0x6e9e54,3)
      }
    }
    if(k%2===0)ribs.push(rib)
  }
  const leaves=pen.finish('Rain · curled leaves',0,c.g.y)
  pen.turned(0,0,0,[[0,.002,0x096b6e],[.002,.003,0x86cac1],[.004,.001,0xe6fbe1]],7)
  const drop=pen.finish('Rain · beads of water')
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
      m.position.fromArray(ribs[i](.94-.51*t*t))
      m.scale.setScalar(sin(PI*t)**.4)
    })
  }
}

// The wet primaries trail on the leaf. Hinge the fan at the shoulder so
// the tips come off the ground together and then fall under their weight.
function hurtWing(down,paper){
  const pen=workshop(down,paper,{x:0,z:0})
  for(let i=0;i<8;i++){
    const angle=-.59+.13*i, length=.041+.018*sin(.4+i*.5)
    const vane=(t,w=0)=>{
      const span=t*length, width=w*.005*sin(PI*t)**.72
      return [-span*cos(angle)+width*sin(angle),-(.025-.0028*i)*t*t+.004*sin(PI*t)-.001*w*w,
        -span*sin(angle)-width*cos(angle)]
    }
    for(let j=0;j<9;j++){
      const t=j/9,u=(j+1)/9
      for(const side of [-1,1]){
        const edge=j===7?gold:side<0?0x18384c:0x457a78
        const dye=j<3?0xcb763b:j===7?light:0x65afa1
        pen.face([dye,dye,edge,edge],vane(t),vane(u),vane(u,side),vane(t,side))
      }
    }
  }
  const wing=pen.finish('Pip · rain-soaked wing')
  wing.position.set(-.021,.034,-.004)
  return wing
}

// The chick and the folded silk are the same ones seen in the old window.
// Keep the sling on the breathing part of this instance, clear of the head.
export function sickbed(c) {
  const memory=makeMemory(c.root), sill=c.sites.basket
  const [down,silk]=memory.group.children[0].children
  const head=down.children[0]
  const paper=paint(c.gardens), origin={x:0,z:0}
  const leaves=shelter(c,paper)
  const wing=hurtWing(down,paper)
  const band=workshop(down,paper,origin)
  for(let i=0;i<20;i++){
    const p=(i,j)=>{
      const a=i*PI/10
      return [-.022+.014*cos(a),.027+.019*sin(a)+.003*j,-.013+.008*j]
    }
    for(let j=-1;j<=1;j++){
      const dye=j===0?0xe5954e:0xffe8b3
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
  pen.turned(0,0,0,[[-.006,.001,0xeb721d],[-.003,.005,gold],[.001,.006,0xffffab],[.008,.001,light]],14)
  const dew=pen.finish('Pip · flower nectar')
  const bill=new T.Vector3()
  return ()=>{
    const s=c.local,found=s.phase==='rain'
    leaves(found)
    const age=c.time-(s.sip??Infinity), lift=smoothstep(age,.43,1.51)
    const sip=smoothstep(age,0,.23)-smoothstep(age,.43,.82)
    const peep=smoothstep(c.callAge,0,.32)-smoothstep(c.callAge,.57,1.32)
    const waking=s.phase==='nurse' && c.line?.index===0
    const awake=waking?smoothstep(c.elapsed,1.93,3.32):1
    const pose=found?.46+.97*peep:waking?.28+1.48*awake:
      c.callAge<1.7?3.9+c.callAge:1.6+(c.time%2.2)
    memory.update(pose,found?c.g:sill)
    down.visible=c.hidePip
    wing.visible=found
    sling.visible=!found
    silk.visible=!found
    down.rotation.x=-.112*sip
    if(found){
      const strain=smoothstep(c.callAge,.61,1.29)-smoothstep(c.callAge,1.33,1.64)
      wing.rotation.z=-.44*strain+.024*sin(c.time*28)
      head.rotation.z+=.09*sin(c.time*10)*peep
      head.rotation.x+=.06*sin(c.time*6)-.14*peep
      down.position.y+=.001*sin(c.time*7)
    }else{
      head.rotation.x+=.046*sin(c.time*3)-.16*(smoothstep(age,.5,.74)-smoothstep(age,.74,1.21))
      head.rotation.y+=.11*lift+.09*peep
    }
    const offer=s.phase==='nurse'&&(!c.line||c.line.shot===s.pip)
    const away=offer && c.line?1-smoothstep(c.elapsed,.16,2.02):lift
    spoon.position.set(.013+away*.13,.079+.084*away+.001*sin(c.time*2),.057+.205*away)
    if(sip){
      head.updateMatrix()
      down.updateMatrix()
      bill.set(0,.002,.045).applyMatrix4(head.matrix).applyMatrix4(down.matrix)
      bill.y+=.006
      spoon.position.lerp(bill,sip)
    }
    spoon.rotation.set(-.2,.37+.21*lift,.08*sin(c.time))
    dew.position.copy(spoon.position)
    dew.position.y-=.006+.002*smoothstep(age,0,.3)
    dew.scale.setScalar(1-smoothstep(age,.23,.44))
    spoon.visible=offer || (s.phase==='fed' && age<1.51)
    dew.visible=spoon.visible && age<.44
  }
}

const wildlifePaint=()=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
function flap(model,angle){
  model.children[0].rotation.z=-angle
  model.children[1].rotation.z=angle
}

// Linger and the butterflies settle around the bird. Whistle and they
// scatter in a turning column. The closest one hesitates on the rim.
export function butterflies(c) {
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
      const b=c.sites.basket
      m.position.set(b.x+r*sin(a),b.y+.019+(1-fold)*(.24+.15*sin(t*3))+flee*(.63+.36*sin(i)),
        b.z+Math.max(-.12,r*cos(a))+.45*flee)
      m.rotation.set(.12*sin(t),a+PI,.21*sin(t*2),'YXZ')
      flap(m,.72+(.17+.56*smoothstep(1-fold+flee,0,.36))*sin(t*(30-18*fold)))
      m.visible=flee<3
    }
  }
}

export function swallows(c,start,track,end,high) {
  const first=swallowModel(wildlifePaint()), flock=[first,first.clone(),first.clone()]
  c.root.add(...flock)
  // Approach the arch level with the eaves, then cut around its river
  // side. Distance along the curve keeps the birds moving through the turn.
  const path=new T.CatmullRomCurve3([new T.Vector3().copy(start),...track,new T.Vector3().copy(end)])
  const pathLength=path.getLength(),pos=new T.Vector3(),dir=new T.Vector3()
  // The flock flies on to the hat but the timer stops at the final garland,
  // on the same plane as Pip. Sample arc length at each authored control point.
  const lengths=path.getLengths((track.length+1)*48)
  const run=lengths[track.length*48],duration=high?4.64:5.17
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
      flap(m,.15+(.63+.35*cos(3*t+i))*sin(35*t+2*i))
    }
  }
  // At the line only the fork-tail that set the time is in the close-up.
  function rival(p,yaw,bank,t){
    first.visible=true
    first.position.copy(p)
    first.scale.setScalar(1)
    first.rotation.set(-.04,yaw,bank,'YXZ')
    flap(first,.16+.79*sin(15*t+.8))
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

// The Captain's binding silk carries the same saffron stripes as the
// gardener's sling. Keep the loose end hanging down as the wrist turns.
export function binding(c){
  const pen=workshop(c.root,paint(c.gardens),{x:0,z:0})
  const fold=(i,j)=>{
    const u=i/10,t=j/28
    const width=.057+.057*smoothstep(t,0,.4)
    return [(u-.5)*width+.025*sin(t*5),-.34*t+.013*t*sin(u*5),
      .014*sin(9*u+t*3)+.018*sin(t*8)]
  }
  for(let i=0;i<10;i++)for(let j=0;j<28;j++){
    const thread=i===0||i===9?gold:j===22||j===24?0xd97839:0xffedcc
    pen.face([thread,light,thread,thread],fold(i,j),fold(i+1,j),fold(i+1,j+1),fold(i,j+1))
  }
  const sash=pen.finish('Captain · binding silk')
  let hand
  return (actor,unroll)=>{
    hand??=actor?.getObjectByName?.('Spine')?.children.filter(o=>o.name==='Wrist').at(-1)
    sash.visible=!!hand && unroll>0
    if(!sash.visible)return
    hand.localToWorld(sash.position.set(0,-62,0))
    sash.scale.y=unroll
    sash.rotation.set(.11*sin(5*c.time),-.48+.14*cos(3*c.time),.18*sin(4*c.time))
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
