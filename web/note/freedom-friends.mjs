import {onWater} from '../wildlife/wash.mjs'
import * as T from '../vendor/three.js'
import {paddleRoute} from '../wildlife/paddle.mjs'
import {spotBill} from '../wildlife/waterfowl.mjs'
import {forkTail,foldSwallow} from '../wildlife/swallow.mjs'
import {bowl} from './freedom-garden.mjs'
import {bearing,ease,offset} from './freedom-flight.mjs'

const {sin,cos,max,min,hypot,exp,PI}=Math

function wakeRing(name){
  const pen=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
    depthWrite:false,toneMapped:false})
  const wake=new T.BufferGeometry()
  const points=[],colors=[],indices=[]
  for(let j=0;j<=36;j++){
    const a=j*PI/18
    for(const r of [.24,.257]){
      points.push(cos(a)*r,0,sin(a)*r*.78)
      colors.push(.76,.99,.84)
    }
    const k=j*2
    if(j)indices.push(k-2,k-1,k,k,k-1,k+1)
  }
  wake.setAttribute('position',new T.Float32BufferAttribute(points,3))
  wake.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  wake.setIndex(indices)
  const ripple=new T.Mesh(wake,pen)
  ripple.name=name
  return ripple
}

function duckling(c) {
  const home=c.local.spots.pool
  const {root:model,paddle}=spotBill(true),p=model.position
  const swim=paddleRoute(home,c.gardens.lotusPads)
  onWater(model)
  p.copy(home)
  p.y=.012
  const ripple=wakeRing('Duckling · wake')
  c.root.add(model,ripple)
  let run=0,playing=false
  function stop(){
    playing=false
    c.progress(null)
  }
  function call(){
    if(playing)return
    playing=true
    run=0
    c.sound('water',p)
    c.toast(c.flags.freeDuck?'One small wake joins yours again.':'He’s paddling after you!')
  }
  function update(dt){
    if(!playing)return
    const {g}=c
    if(c.distance(home)>22 || c.height(g.x,g.z)>.1 || g.y>2.6)return stop()
    if(g.y<1.2 && !c.height(g.x,g.z) && c.distance(p)<6 && g.speed>0){
      run+=dt*g.speed
      if(run>=6.5){
        stop()
        c.sound('water',p)
        c.toast(c.flags.freeDuck?'He splashes first this time.':'A splash on your tail. A friend at the inlet.')
        c.flags.freeDuck=true
        c.save()
      }
    }
  }
  function draw(dt){
    const t=c.time
    const near=c.flags.freeDuck && c.distance(p)<5
    const goal=playing||near?c.g:offset(home,1.35*cos(t*.74),0,1+sin(t*.74))
    const dx=goal.x-p.x,dz=goal.z-p.z,r=hypot(dx,dz)
    const pace=playing?5.45:near?1.9:1.4
    const gap=playing||near ? .47 : 0
    const k=min(pace*dt,max(0,r-gap))/(r||1)
    const {x,z}=swim(p,k*dx,k*dz)
    const yaw=hypot(x-p.x,z-p.z)>.342*dt?Math.atan2(x-p.x,z-p.z):bearing(p,goal)
    if(!c.height(x,z))p.set(x,.014+.004*sin(t*4),z)
    else p.lerp(new T.Vector3(home.x,.014,home.z),1-exp(-dt))
    paddle(t,yaw,c.callAge)
    const a=(t*1.47)%1
    ripple.position.set(p.x,.012,p.z)
    ripple.scale.setScalar(.7+a)
    ripple.material.opacity=(1-a)*.48
  }
  return {call,stop,draw,update,p,get playing(){return playing},get progress(){return run/6.5}}
}

// A short hop, two mouthfuls and a pause to swallow. The bedside
// challenge can stop during a conversation. Her performance keeps time
// with the other birds, including if Pip leaves and comes back later.
function drinkAtRim(c,model,mat){
  const head=model.getObjectByName('Swallow · head')
  const rim=new T.Vector3().copy(mat).add(bowl)
  rim.x+=.109
  rim.y+=.08
  const ring=wakeRing('Swallow · a sip')
  ring.position.copy(rim)
  ring.position.x-=.049
  ring.position.y-=.01
  ring.visible=false
  c.root.add(ring)
  const toe=new T.Vector3()
  let start,leave,yaw,contact=-Infinity
  function pose(t,flying){
    if(c.flags.freeCare===1 && start===undefined){
      start=t
      yaw=model.rotation.y
    }
    if(start===undefined)return null
    if(c.flags.freeCare!==1)leave??=t
    const age=t-start,back=t-(leave??Infinity)
    if(flying||back>.53){
      ring.visible=false
      leave=start=undefined
      return null
    }
    const progress=min(1,max(0,(age-.259)/.308))*min(1,max(0,1-(back-.195)/.307))
    const lift=4*progress*(1-progress)
    const turn=ease(age/.315)*(1-ease((back-.021)/.224))
    const cycle=max(0,age-.624)%2.657
    const sip=u=>ease(u/.333)*(1-ease((u-.426)/.338))
    const dip=(sip(cycle)+sip(cycle-.891))*(1-ease(back/.138))
    if(dip>.99&&t-contact>.41)contact=t
    const crest=(t-contact)/.47
    ring.visible=crest<1
    if(ring.visible){
      ring.scale.setScalar(.018+.115*crest)
      ring.material.opacity=.926*(1-crest)
    }
    function plant(open){
      const angle=back>0?1.271+.199*sin(t*1.49):yaw
      const heading=angle+turn*Math.atan2(sin(-PI/2-angle),cos(-PI/2-angle))
      const pitch=-.017+.019*sin(t*3)
      model.rotation.set(pitch*(1-dip)+.706*dip+.079*lift,heading,0,'YXZ')
      // Pitch about the toes, not the chest. The gilded lip is 11 mm
      // above the water. At full extension only the short bill breaks it.
      toe.set(0,-.029,.018).applyQuaternion(model.quaternion)
      model.position.copy(mat)
      model.position.y-=.004
      model.position.z+=.039*open
      model.position.lerp(toe.negate().add(rim),progress)
      model.position.y+=(back>0?.055:.092)*lift
      head.rotation.x+=dip*(.51-head.rotation.x)
      head.rotation.y*=1-dip
      head.rotation.z*=1-dip
    }
    return {plant,lift,progress}
  }
  return pose
}

function patient(c) {
  const model=forkTail(), p=model.position
  const mat=c.local.spots.mat
  p.copy(mat)
  model.rotation.y=1.271
  c.root.add(model)
  const visit=drinkAtRim(c,model,mat)
  let invited=-Infinity,flight=-Infinity,launch,wing=0,drink=0,width=0
  const preparation=()=>ease((c.time-invited)/.84)
  function join(){
    invited=c.time
    flight=c.t
    c.sound('rustle',p)
  }
  function taste(t){
    const attend=ease((t-.124)/.566)*(1-ease((t-1.746)/.621))
    const reach=ease((t-.614)/.313)*(1-ease((t-1.073)/.324))
    const gulp=ease((t-1.104)/.283)*(1-ease((t-1.451)/.419))
    const head=model.getObjectByName('Swallow · head')
    model.rotation.set(model.rotation.x*(1-attend),model.rotation.y+(PI/2-model.rotation.y)*attend,0,'YXZ')
    head.rotation.y*=1-attend
    head.rotation.z*=1-attend
    head.rotation.x+=(-.386+.31*reach-.234*gulp-head.rotation.x)*attend
  }
  function draw(dt){
    const {g,time:t,local:l}=c
    if(l.leading)flight=c.t
    const following=l.leading || (c.flags.freeCare===3 && c.t-flight<24)
    const waiting=l.leading && c.perched && c.distance(l.beside)<.08
    const flying=following&&!waiting
    const open=waiting?preparation():0
    const rim=visit(t,flying)
    drink=rim?.progress??0
    let yaw,pitch=0
    if(flying){
      // Keep her feet on the cotton for the first upstroke. The short
      // arc clears the hem before she draws alongside a diving Pip.
      if(!launch||launch.returning){
        launch={at:t,origin:p.clone(),start:p.clone()}
        c.sound('wing',p)
      }
      const age=t-launch.at
      const travel=ease((age-.136)/.435)
      const h=g.chase
      const side=.43+.11*sin(3*t), lead=.33+g.speed*.125+.21*sin(t*2.24)
      const end=offset(g,side*cos(h)-lead*sin(h),.12+.084*cos(t*5),side*sin(h)+lead*cos(h))
      end.y=max(end.y,c.height(end.x,end.z)+.22)
      launch.start.lerp(end,1-exp(-9*dt))
      const lift=ease((age-.069)/.248)
      const home=offset(launch.origin,0,.146*lift,.112*lift)
      p.lerpVectors(home,launch.start,travel)
      wing=ease(age/.177)
      pitch=-.24*sin(Math.PI*lift)
      yaw=-h+.19*cos(t*2.6)
    }else if(!rim){
      const q=offset(mat,0,-.004,.039*open)
      if(launch){
        // Fly back under her own power, settling only when she reaches
        // the cloth. A distant landing must not drag her across the lens.
        launch.returning=true
        const range=p.distanceTo(q)
        if(range<.031)launch=null
        else{
          const returnTo=offset(q,0,min(.42,range*.53),0)
          if(range>1)returnTo.y=max(returnTo.y,c.height(p.x,p.z)+.28)
          yaw=bearing(p,q)
          wing=ease(range/.26)
          p.lerp(returnTo,min(.99,dt*min(8,8/range)))
        }
      }
      if(!launch){
        p.lerp(q,1-exp(-7*dt))
        wing=max(0,wing-dt*4)
        yaw=(1-open)*(1.271+.199*sin(t*1.49))+open*.196
      }
    }
    // Hold the pair in frame through the first turn over the inlet.
    const wider=flying?.228*(1-ease((t-launch.at-2.09)/1.57)):waiting?.19:0
    width+=(wider-width)*(1-exp(-6*dt))
    const stretch=c.flags.freeCare===2?.33*(.5+.5*sin(t*5))*(1-drink):0
    foldSwallow(model,t,max(wing,(rim?.lift??0)*.277),max(stretch,open*(.64+.12*sin(t*7))),!c.flags.freeCare)
    if(rim)return rim.plant(open)
    const angle=yaw-model.rotation.y
    const heading=model.rotation.y+Math.atan2(sin(angle),cos(angle))*(1-exp(-9*dt))
    model.rotation.set(pitch+.016*sin(3*t)-(c.flags.freeCare?.127:.046)*(1-wing),heading,0,'YXZ')
    if(l.offering)taste(l.sipTime)
  }
  return {join,draw,position:p,
    get preparation(){return preparation()},
    get drinking(){return ease((drink-.013)/.844)},
    get width(){return width},
  }
}

export function makeFriends(c) {
  return {duck:duckling(c),swallow:patient(c)}
}
