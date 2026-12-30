// Interpolate the lens and its mark independently. Both stop on the last
// composition when a reader holds a line. A moving mark can be a live actor.
export const point=(x,y,z)=>({x,y,z})
export const offset=(p,x,y,z)=>point(p.x+x,p.y+y,p.z+z)
export const blend=(a,b,t)=>a+(b-a)*t
export const between=(a,b,t)=>point(blend(a.x,b.x,t),blend(a.y,b.y,t),blend(a.z,b.z,t))
export const clamp=t=>Math.min(1,Math.max(0,t))
export const ease=t=>clamp(t)**2*(3-2*clamp(t))
export const beat=c=>ease(c.elapsed/c.line.seconds)
export const frame=(eye,target,fov=40)=>({eye,target,fov,directed:true})
export const track=(from,to,mark,fov,end=mark)=>c=>{
  const u=beat(c)
  return frame(between(from,to,u),between(mark,end,u),fov)
}
export const close=(mark,from,to,fov=35)=>c=>{
  const d=between(from,to,beat(c))
  return frame(offset(mark,d.x,d.y,d.z),mark,fov)
}
