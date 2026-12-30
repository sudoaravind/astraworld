import * as T from '../vendor/three.js'
import {duckModel,swallowModel} from '../story/wildlife-paint.mjs'
import {bearing,ease,offset} from './freedom-flight.mjs'

const {sin,cos,max,min,hypot,exp,PI}=Math

function duckling(c,material) {
  const home=c.local.spots.pool
  const model=duckModel(material,true), p=model.position
  p.copy(home)
  p.y=.012
  model.scale.setScalar(.63)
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
  ripple.name='Duckling · wake'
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
    const x=p.x+k*dx,z=p.z+k*dz
    if(!c.height(x,z))p.set(x,.014+.004*sin(t*4),z)
    else p.lerp(new T.Vector3(home.x,.014,home.z),1-exp(-dt))
    model.rotation.set(.045*sin(t*4),bearing(p,goal),.04*sin(t*3),'YXZ')
    model.children[0].rotation.x=.14*sin(t*3)-.46*(1-ease(c.callAge))
    const a=(t*1.47)%1
    ripple.position.set(p.x,.012,p.z)
    ripple.scale.setScalar(.7+a)
    pen.opacity=(1-a)*.48
  }
  return {call,stop,draw,update,p,get playing(){return playing},get progress(){return run/6.5}}
}

function patient(c,material) {
  const model=swallowModel(material)
  const mat=c.local.spots.mat
  model.position.copy(mat)
  c.root.add(model)
  let flight=-Infinity, wing=0
  function join(){
    flight=c.t
    c.sound('wing',model.position)
  }
  function draw(dt){
    const {g,time:t}=c
    if(c.local.leading)flight=c.t
    const flying=c.local.leading || (c.flags.freeCare===3 && c.t-flight<24)
    wing=flying ? min(1,wing+dt*3) : max(0,wing-dt*2)
    const h=g.chase
    if(flying){
      const side=.43+.11*sin(3*t), lead=.33+g.speed*.125+.21*sin(t*2.24)
      const end=offset(g,side*cos(h)-lead*sin(h),.12+.084*cos(t*5),side*sin(h)+lead*cos(h))
      end.y=max(end.y,c.height(end.x,end.z)+.22)
      model.position.lerp(end,1-exp(-8*dt))
      model.rotation.y=-h+.19*cos(t*2.6)
    }else{
      model.position.lerp(mat,1-exp(-6*dt))
      model.rotation.y=1.06+.25*sin(t*1.49)
    }
    const stretch=c.flags.freeCare===2?.42*(.5+.5*sin(t*5)):0
    const spread=max(stretch,wing)
    const flap=wing*(.14+.8*sin(t*36))
    model.rotation.x=.032*sin(3*t)+(c.flags.freeCare?.035:.18)*(1-wing)
    for(let i=0;i<2;i++){
      const s=i*2-1, panel=model.children[i]
      panel.scale.x=s*(.048+.142*spread)
      panel.rotation.set(0,s*.68*(1-spread),s*flap,'YXZ')
    }
  }
  return {join,draw,position:model.position}
}

export function makeFriends(c) {
  const ink=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  return {duck:duckling(c,ink),swallow:patient(c,ink)}
}
