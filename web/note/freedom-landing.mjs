import {CatmullRomCurve3,MathUtils,Vector3} from '../vendor/three.js'
import {aim,distance,glidePath,rest} from '../story/flight.mjs'
import {between,ease,offset} from './river-camera.mjs'

const {sin,cos,atan2,min,max,hypot}=Math
const turn=a=>atan2(sin(a),cos(a))

// A request to land can come from beneath a table, behind a branch
// or on the far side of the horns. Test the whole approach before
// taking the controls. Keep a normal short glide whenever it fits.
export function gardenLanding(c,target,final){
  const {g,local:l}=c
  const direct=()=>glidePath(g,target,{height:c.height},true,final)
  const blocked=p=>p.y<c.height(p.x,p.z)+.021||c.blocked(p.x,p.y,p.z,.047)
  const probe=direct(),q={...g}
  const span=distance(g,target)
  const dt=1/max(120,span*66)
  while(!probe(q,dt)){
    if(!blocked(q))continue
    const via=[]
    const mat=l.spots.mat
    if(target===l.beside){
      // Stay below the apron until the wingtips pass its hanging edge.
      const at=(...args)=>offset(mat,...args)
      const x=MathUtils.clamp(g.x-mat.x,-.308,.308)
      const y=MathUtils.clamp(g.y-mat.y,-.39,-.296)
      if(g.y<mat.y-.219){
        via.push([at(x,y,.346),at(.17,-.158,.49),at(.209,.092,.367)])
        for(const s of [-1,1])via.push([at(.687*s,y,0),at(.76*s,.061,.024),at(.453*s,.228,.16)])
      }
      via.push([at(.21,.189,.468)],[at(.819,.347,.112)])
    }
    for(const [x,y,z] of [[0,.22,.91],[0,.74,0],[.74,.42,.14],[-.74,.42,.14],[0,.32,-.91],[0,.63,1.53]]){
      via.push([offset(between(g,target,.42),x,y,z)])
    }
    let path,length=Infinity
    for(const points of via){
      const curve=new CatmullRomCurve3([g,...points,target].map(p=>new Vector3().copy(p)))
      const metres=curve.getLength()
      if(metres>=length)continue
      const steps=Math.ceil(metres/.026)
      let clear=true
      for(let i=1;i<steps;i++){
        if(blocked(curve.getPointAt(i/steps))){clear=false;break}
      }
      if(clear){path=curve;length=metres}
    }
    if(!path)return null
    const duration=min(1.34,.342+length/7.9),p=new Vector3()
    const start=g.heading,chase=g.chase
    let u=0
    return (bird,step)=>{
      if(!step)return false
      u=min(1,u+step/duration)
      path.getPointAt(ease(u),p)
      const speed=hypot(p.x-bird.x,p.z-bird.z)/step
      const climb=MathUtils.clamp((p.y-bird.y)/step,-5,5)
      const pitch=MathUtils.damp(bird.pitch,atan2(climb,3+speed),7,step)
      const face=aim(bird,p),k=ease((u-.4)/.6)
      const yaw=face+turn(final-face)*k
      const blend=ease(u/.37)
      bird.heading=start+turn(yaw-start)*blend
      bird.chase=chase+turn(final-chase)*ease(u)
      Object.assign(bird,{x:p.x,y:p.y,z:p.z,speed,climb,pitch,yawSpeed:0})
      if(u===1)rest(bird,target)
      return u===1
    }
  }
  return direct()
}
