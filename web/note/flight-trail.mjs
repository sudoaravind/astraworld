import {Vector3} from '../vendor/three.js'

const {atan2,min,max,sin,cos,exp}=Math
const bearing=(a,b)=>atan2(b.x-a.x,b.z-a.z)
const turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t

// Keep metres of actual flight, not just a smoothed copy of Pip. When
// she ducks under the old drain the other bird has to follow her line.
// He can close the gap while she hovers, then draw alongside in clear air.
export function wake(start,heading,bird='Royal',size=1.08){
  const trail=[new Vector3().copy(start)]
  const position=trail[0].clone()
  let yaw=heading,bank=0,length=0,settled=0
  function trace(g){
    const last=trail[trail.length-1],move=last.distanceTo(g)
    if(move>.031){
      length+=move
      trail.push(new Vector3(g.x,g.y,g.z))
    }
    return move
  }
  function follow(c,offset=.764){
    const dt=c.dt,g=c.g,move=trace(g)
    settled=move<.012?min(1,settled+dt*1.2):max(0,settled-dt)
    const space=offset-.53*settled
    const speed=min(14.6,max(1.3,g.speed+3.06*(length-space)))
    let chase=min(dt*speed,max(0,length-max(.241,space)))
    const before=position.clone()
    while(chase>.00001&&trail.length>1){
      const next=trail[1],d=position.distanceTo(next)
      const ds=min(d,chase)
      chase-=ds
      length-=ds
      if(ds===d){position.copy(next);trail.shift()}
      else position.lerp(next,ds/d)
    }
    const nose=position.distanceTo(before)>.001?bearing(before,position):bearing(position,g)
    const a=turn(yaw,nose,1-exp(-dt*13))
    bank+=(min(.449,max(-.449,(yaw-a)/max(.001,dt)*.27))-bank)*(1-exp(-dt*8))
    yaw=a
    const body=c.bird(bird,position,yaw,false,size)
    body.rotation.z=bank
    return position
  }
  return {trace,follow,position,get heading(){return yaw}}
}
