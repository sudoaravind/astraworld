import * as T from '../vendor/three.js'
import {clamp,ease,offset,frame} from './river-camera.mjs'

const {sin,cos,max,min,hypot,PI,atan2,exp}=Math
const turns=[
  ['Fly forward past the twig.','Drag left past the twig.'],
  ['Dip below the branch.','Drag down below the branch.'],
  ['Back under the twig with S.','Drag right under the twig.'],
  ['Rise behind the branch.','Drag up behind the branch.'],
]

// The inlet nest hangs from a fork. The free end travels around a second
// spur and back over it. Letting go keeps the lining and starts a new loop.
export function startLoop(c){
  c.local.loop={step:0,y:0,z:0,vy:0,vz:0}
  c.coasting=true
  c.perched=false
  c.local.bearing=c.marker=null
}
export function release(c){
  c.local.loop=c.local.pulling=null
  c.coasting=false
  c.progress(null)
}
export function instruction(c){
  const k=c.local.loop?.step
  if(k==null)return 'Dive gently to draw the strand tight.'
  return turns[k][+!!c.touch]
}

export function wrapLoop(c,dt,input){
  const {loop:l,spots:{fork:p}}=c.local
  const first=l.step===0
  const respond=1-exp(-10.6*dt)
  l.vy+=((input.lift||0)*.49-l.vy)*respond
  // The lens faces across the fork, so forward is screen left. A
  // finger can draw the entire loop without steering Pip into the bark.
  const along=input.touch?-(input.turn||0):input.thrust||0
  l.vz+=(along*.59-l.vz)*respond
  l.z=min(.35,max(-.35,l.z+dt*l.vz))
  l.y=min(.23,max(-.41,l.y+dt*l.vy))
  // The bark stops a diagonal shortcut. Slide along it until Pip has
  // enough room to open her wings on the other side of the branch.
  if(first)l.y=max(l.y,.002)
  if(l.step===1)l.z=max(.141,l.z)
  if(l.step===2)l.y=min(-.221,l.y)
  if(l.step===3)l.z=min(-.142,l.z)
  const {g}=c
  const side=ease(hypot(l.z,l.y)/.147)
  const yaw=PI/2+atan2(l.z,.239)
  const angle=atan2(sin(yaw-g.heading),cos(yaw-g.heading))
  Object.assign(g,offset(p,.193*side,l.y,l.z),
    {heading:g.heading+angle*respond,bank:.32*l.vz,speed:.67,climb:l.vy,pitch:.29*l.vy})
  const fraction=first?l.z/.195:l.step===1?-l.y/.264:l.step===2?(.197-l.z)/.398:(l.y+.269)/.28
  c.progress((l.step+clamp(fraction))*.25)
  if(fraction>=1){
    c.sound('rustle',g)
    if(++l.step===4)return true
  }
  return false
}

// A tiny cylindrical strand stays visible when its profile turns edge on.
// Slide its contact round the twig as the loose end crosses underneath.
export function thread(c){
  const sides=6,n=17,geo=new T.BufferGeometry(),index=[]
  const positions=new T.Float32BufferAttribute(new Float32Array(3*n*sides),3)
  for(let i=1;i<n;i++)for(let j=0;j<sides;j++){
    const a=i*sides+j,b=i*sides+(j+1)%sides
    index.push(a-sides,b-sides,a,b-sides,b,a)
  }
  geo.setAttribute('position',positions.setUsage(T.DynamicDrawUsage))
  geo.setIndex(index)
  const silk=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffcd63,side:T.DoubleSide,toneMapped:false}))
  c.root.add(silk)
  silk.visible=false
  silk.frustumCulled=false
  silk.name='Nest · final loop'
  const points=Array.from({length:n},()=>new T.Vector3())
  const side=new T.Vector3(),up=new T.Vector3(),axis=new T.Vector3()
  function wind(){
    const l=c.local,p=l.spots[l.pulling]
    const wrap=l.loop
    const tip=c.pip?.getObjectByName('Bill_point')
    const end=tip?tip.getWorldPosition(points[n-1]):points[n-1].set(c.g.x,c.g.y,c.g.z)
    const a=wrap?max(0,atan2(wrap.z,wrap.y+.051)+(wrap.step>=2&&wrap.z<0?2*PI:0)):0
    for(let i=0;i<n-1;i++){
      const t=i/(n-2),theta=a*t
      if(wrap){
        points[i].set(p.x+.134+.035*t,p.y-.052+.033*cos(theta),p.z+.013+.033*sin(theta))
      }else{
        points[i].set(p.x-.039,p.y-.18,p.z+.047).lerp(end,i/(n-1))
        points[i].z+=.018*sin(PI*t)
      }
    }
    for(let i=0;i<n;i++){
      axis.subVectors(points[min(n-1,i+1)],points[max(0,i-1)]).normalize()
      side.set(1,0,0)
      if(Math.abs(axis.x)>.925)side.set(0,0,1)
      side.cross(axis).normalize()
      up.crossVectors(axis,side).normalize()
      const p=points[i]
      for(let j=0;j<sides;j++){
        const u=.0021*sin(2*PI*j/sides),v=.0021*cos(2*PI*j/sides)
        positions.setXYZ(i*sides+j,p.x+u*side.x+v*up.x,p.y+u*side.y+v*up.y,p.z+u*side.z+v*up.z)
      }
    }
    positions.needsUpdate=true
  }
  // Update after bird animation but before WebGL uploads vertex buffers.
  const update=silk.updateMatrixWorld.bind(silk)
  silk.updateMatrixWorld=force=>{if(silk.visible)wind();update(force)}
  return ()=>{
    const l=c.local
    silk.visible=!!l.pulling
    if(!silk.visible)return
    const p=l.spots[l.pulling]
    if(l.loop)c.shot=frame(offset(p,1.096,.245,-.678),offset(p,.166,-.174,.007),44)
    else c.shot=frame(offset(p,-.53,-.2,1.25),offset(p,-.09,-.34,0),47)
  }
}
