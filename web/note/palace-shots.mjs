// One take can cross several marks within an existing line. A held line
// rests on the last mark. Keep the opening view available for scouting.
export const p=(x,y,z)=>({x,y,z})
export const mixPoint=(a,b,t)=>p(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t)
export function ease(t,start=0,end=1){
  const u=Math.max(0,Math.min(1,(t-start)/(end-start)))
  return u*u*(3-2*u)
}

export const frame=(eye,target,fov)=>({eye,target,fov,directed:true})
export function take(eye,target,fov,end,look=target,lens=fov){
  const view=frame(eye,target,fov)
  if(!end)return view
  return Object.assign(c=>{
    const t=ease(c.elapsed/c.line.seconds)
    return frame(mixPoint(eye,end,t),mixPoint(target,look,t),fov+(lens-fov)*t)
  },view)
}

export function cut(at,before,after){
  return Object.assign(c=>{
    const first=c.elapsed<c.line.seconds*at
    const shot=first?before:after
    if(typeof shot!=='function')return shot
    const seconds=c.line.seconds*(first?at:1-at)
    const elapsed=c.elapsed-(first?0:c.line.seconds*at)
    return shot({...c,elapsed,line:{...c.line,seconds}})
  },{eye:before.eye,target:before.target,fov:before.fov})
}
