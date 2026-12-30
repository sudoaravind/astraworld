// A shot is a moving eye and a focus point in world space. Actors and the
// foreground therefore move at different rates as the camera goes past.
const {sin,cos,PI,hypot}=Math
const ease=t=>t*t*(3-2*t)
export function direction(view,c){
  if(!view||view.directed||!c.line)return view
  const {eye,target}=view
  const x=eye.x-target.x,y=eye.y-target.y,z=eye.z-target.z
  const h=hypot(x,z),distance=hypot(h,y)
  if(distance<.01)return view
  const u=Math.min(1,c.elapsed/c.line.seconds)
  const t=ease(u)*.7+.3*u
  const sign=(c.line.index+c.id)%2?1:-1
  const wide=distance>3
  const tight=distance<.65 || c.id===18
  const track=(c.id+c.line.index)%4
  const yaw=sign*(t-.5)*(tight?.17:wide?.23:.31)
  const dolly=1+(track===0?1:-1)*(t-.5)*(tight?.093:wide?.18:.132)
  const up=(t-.5)*distance*(track===1?-.107:.05)
  const focus={x:target.x+z*.026*(t-.5),y:target.y+distance*.019*sin(PI*t),z:target.z-x*.026*(t-.5)}
  return {eye:{x:target.x+dolly*(x*cos(yaw)-z*sin(yaw)),y:target.y+dolly*y+up,
    z:target.z+dolly*(x*sin(yaw)+z*cos(yaw))},target:focus,fov:view.fov}
}
