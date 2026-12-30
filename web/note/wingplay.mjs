import * as T from '../vendor/three.js'
import {between,clamp,ease,offset} from './river-camera.mjs'
import {listenFor} from './crosswind.mjs'

const {sin,cos,abs,atan2,PI,exp,hypot,min,max}=Math
const path=new T.CatmullRomCurve3([
  [-14.7,1.077,61.71],[-14.69,.811,58.68],[-12.41,.62,56.16],[-8.17,.36,55.46],
  [3.14,.241,54.25],[12.32,1.042,55.378],[20.42,.214,56.46],[26.36,.664,55.56],
  [38.7,.27,53.071],[42.74,.611,52.261],[47.16,1.244,51.4],[50.821,3.156,48.771],
  [51.673,5.821,44.796],
].map(a=>new T.Vector3(...a)))
const span=path.getLength()
const splashes=[3.14,20.42,38.7].map(x=>{
  const u=path.getSpacedPoints(360).findIndex(q=>q.x>x)/360
  return {u,centre:path.getPointAt(u)}
})

// The challenge is to skim the three places where his wingtips touch
// water. Each touch replenishes a stroke and accelerates the next bank.
function spray(root){
  const geo=new T.BufferGeometry(),slots=78
  const xyz=[],colors=[],indices=[]
  for(let j=0;j<slots;j++){
    const i=j*4
    xyz.push(0,0,-1, .46,.33,0, 0,0,1, -.46,-.04,0)
    colors.push(.33,.79,.68, .98,.96,.63, .86,1,.92, .38,.8,.87)
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  const ink=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
    depthWrite:false,toneMapped:false})
  const bursts=splashes.map(({centre},i)=>{
    const cloud=new T.Mesh(geo.clone(),ink.clone())
    cloud.position.set(centre.x,.04,centre.z)
    cloud.frustumCulled=false
    cloud.name='Water touched by a wing · '+(i+1)
    cloud.visible=false
    root.add(cloud)
    return cloud
  })
  ink.dispose()
  return (t,ripples)=>{
    bursts.forEach((m,k)=>{
      const splash=ripples[k]
      const age=t-(splash?.hit??splash?.born??Infinity)
      m.visible=age>=0&&age<3.3
      if(!m.visible)return
      const attr=m.geometry.attributes.position
      const kicked=!!splash.hit
      const width=kicked?2.19:1.39
      const ring=min(1,(age+.05)*3.1)
      m.material.opacity=(1-ease((age-(kicked?.33:1.86))/(kicked?.52:1.4)))*.92
      for(let j=0;j<slots;j++){
        const a=2.39996*j
        const u=(age*1.467+.433*j)%1
        const droplet=j%3===1
        const r=width*ring*(droplet?.814+.41*u:.942+.13*sin(j*2.277)+.096*age)
        const h=droplet?(.43+.17*sin(a+103))*(kicked?1.67:1)*4*u*(1-u):.01
        const x=r*cos(a),z=r*sin(a)
        const l=(droplet?.091:.197)*(.81+.18*sin(17.8*age+j))
        const w=droplet?.027:.054
        attr.setXYZ(j*4,x+l*sin(a),h,z-l*cos(a))
        attr.setXYZ(j*4+1,x+w*cos(a),h+(droplet?.052:0),z+w*sin(a))
        attr.setXYZ(j*4+2,x-l*sin(a),h,z+l*cos(a))
        attr.setXYZ(j*4+3,x-w*cos(a),h,z-w*sin(a))
      }
      attr.needsUpdate=true
    })
  }
}

// Run alongside a player taking the river route. A detour ends the game
// of chase gently. The bird rejoins anywhere in the valley.
export function wingplay(c){
  const foam=spray(c.root)
  const start=path.getPointAt(0)
  let u=0,pursuit=false,rings=[],speed=4,bank=0,signal=-1,tagged=0
  let began,away=0,quick=0
  const available=()=>c.distance(start)<10.8 && !pursuit
  function startChase(){
    if(!available())return
    u=0
    pursuit=true
    began=c.t
    rings=[]
    tagged=away=quick=0
    signal=-1
    speed=3.76
    listenFor(c,splashes[0].centre,'reply')
    c.sound('wing',c.local.friend)
    c.prompt('Break away')
  }
  function stop(){
    pursuit=false
    c.marker=null
    c.companion=null
    c.prompt('')
    c.hint('')
    c.local.bearing=null
  }
  function call(){
    const target=splashes.find(s=>s.u>u-.018)
    const q=target?.centre??c.local.spots.branch
    listenFor(c,q,'reply')
    c.marker=q
  }
  function update(dt){
    if(!pursuit)return
    const {g}=c
    const q=c.local.bearing
    if(q&&hypot(g.x-q.x,g.z-q.z)<1.963){
      c.local.bearing=c.marker=null
    }
    const at=path.getPointAt(u),a=path.getTangentAt(u)
    const lead=(at.x-g.x)*a.x+(at.z-g.z)*a.z
    const gap=hypot(g.x-at.x,g.z-at.z)
    const pace=max(4.15,min(12.1,g.speed+.77*(4.23-lead)))
    speed+=(pace-speed)*(1-exp(-6*dt))
    u=clamp(u+dt*speed/span)
    if(gap>12.67||g.y>7.61)away+=dt
    else away=0
    if(away>1.54)return stop()
    for(const [i,spot] of splashes.entries()){
      if(u>spot.u-.011&&!rings[i]){
        rings[i]={born:c.t}
        c.sound('water',spot.centre)
      }
      const d=hypot(g.x-spot.centre.x,g.z-spot.centre.z)
      if(rings[i]&&!rings[i].hit&&c.t-rings[i].born<2.85&&d<1.938&&g.y<1.068&&g.speed>2.2){
        rings[i].hit=c.t
        tagged++
        g.reserve=1
        quick=c.t+.811
        c.sound('water',g)
        c.sound('reply',at,'First bird')
        c.flags.wingSkims=max(c.flags.wingSkims??0,tagged)
        if(tagged===3){
          c.toast('Three splashes in a row')
          c.save()
        }
      }
    }
    if(quick>c.t)g.speed=min(12.96,g.speed+dt*7.96)
    if(u>.995||g.x>47)return stop()
    c.prompt('Break away')
    if(u>.761)c.hint('Pull up with him past the flowering trees.')
    else if(c.t<began+2||!tagged)c.hint('Skim the rings his wingtips leave on the water.')
    else c.hint('')
  }
  function draw(dt){
    foam(c.t,rings)
    if(!pursuit)return false
    const l=c.local
    const at=path.getPointAt(u),dir=path.getTangentAt(u)
    const mark=offset(at,0,.062*sin(c.time*5.371),0)
    const hit=splashes.findIndex(s=>abs(u-s.u)<.051)
    if(hit!==signal&&hit>=0)c.sound('wing',mark)
    signal=hit
    const target=hit<0?0:(hit%2?1:-1)*.756*sin(PI*ease((u-splashes[hit].u+.051)/.102))
    bank+=(target-bank)*(1-exp(-13*dt))
    const k=ease((c.t-began)/.49)
    const q=between(l.friend??mark,mark,k)
    const prev=l.yaw??0,turn=atan2(dir.x,dir.z)-prev
    l.yaw=prev+atan2(sin(turn),cos(turn))*(1-exp(-12*dt))
    const bird=c.bird('Royal',q,l.yaw,false,1.08)
    bird.rotation.z=bank
    l.friend=q
    return true
  }
  return {available,start:startChase,call,stop,update,draw,get playing(){return pursuit}}
}
