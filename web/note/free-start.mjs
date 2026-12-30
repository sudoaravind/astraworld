import {floor,ceiling} from '../loop.mjs'
import {aim,distance} from '../story/flight.mjs'
import {adjacent,times} from '../story/daylight.mjs'

// The pause menu can be on a cutaway across the valley. In that case
// put Pip at the lens, looking at the subject. Otherwise keep her own
// position and bearing, including the local coordinates below the palace.
export function flightMark(c,view,inside){
  const away=view&&distance(c.g,view.eye)>4
  const p=c.freePoint??(away?view.eye:c.g)
  const heading=c.freePoint?.heading??(away?aim(view.eye,view.target):c.g.heading)
  const angle=Math.atan2(Math.sin(heading),Math.cos(heading))
  const position=[p.x,p.y,p.z,angle].map(x=>+x.toFixed(4))
  const sun=c.sun??'day', phase=c.dayPhase??0
  return [inside?'channel':'garden',...position,sun,+phase.toFixed(3)].join(',')
}

export function readMark(start){
  if(!start)return
  const [room,...values]=start.split(',')
  if(!['channel','garden'].includes(room)||values.length!==6)return
  const [sun]=values.splice(4,1)
  if(!times.includes(sun)||!values.every(x=>x.trim()&&Number.isFinite(Number(x))))return
  const [x,y,z,heading,phase]=values.map(Number)
  if(Math.abs(phase)>1)return
  if(Math.abs(x)>1024||Math.abs(z)>1024||y<0||y>ceiling||Math.abs(heading)>3.142)return
  const next=Math.round(phase)
  return {x,y,z,heading,inside:room==='channel',sun:adjacent(sun,next),phase:phase-next}
}

// A temporary perch, a folded wing or an actor's hand can leave the
// bird against a wall. Find air for both wings before giving control back.
export function clearStart(mark,world){
  const {x,y,z,heading}=mark
  function check(a,b,h){
    const up=Math.max(h,world.height(a,b)+floor)
    if(up<=ceiling&&!world.blocked(a,up,b,.083)){
      return {x:a,y:up,z:b,heading,chase:heading}
    }
  }
  const here=check(x,z,y)
  if(here)return here
  for(const r of [.12,.26,.54,1,2,4,8]){
    const vertical=check(x,z,y+r)??check(x,z,y-r)
    if(vertical)return vertical
    for(let i=0;i<8;i++){
      const angle=heading+i*Math.PI/4
      const place=check(x+Math.sin(angle)*r,z-Math.cos(angle)*r,y)
      if(place)return place
    }
  }
}
