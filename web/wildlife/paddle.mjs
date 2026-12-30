// A duckling can follow Pip around a raft of leaves even when Pip flies
// straight over it. Keep a side once chosen, until the stem is astern.
export function paddleRoute(home,pads=[]){
  const {hypot,max,min,asin,atan2,sin,cos,abs,sign}=Math
  const leaves=pads.filter(p=>hypot(p.x-home.x,p.z-home.z)<38)
  let passing,side
  return function swim(p,dx,dz){
    const step=hypot(dx,dz)
    if(!step)return p
    const right=dx/step,forward=dz/step
    let obstacle,turn=0,nearest=Infinity
    for(const pad of leaves){
      const x=pad.x-p.x,z=pad.z-p.z,r=pad.radius+.167
      if(abs(x)>r+1.12||abs(z)>r+1.12)continue
      const ahead=x*right+z*forward,across=z*right-x*forward
      if(ahead<=0||ahead>1.12+r||abs(across)>=r)continue
      const gap=hypot(x,z)-r
      if(gap>=nearest)continue
      const avoid=passing===pad?side:sign(across)||1
      const tangent=asin(min(1,r/(gap+r)))
      turn=atan2(across,ahead)-avoid*tangent
      obstacle=pad
      nearest=gap
    }
    if(obstacle!==passing){
      passing=obstacle
      side=-sign(turn)
    }
    const a=max(-1.77,min(1.77,turn))
    let x=p.x+dx*cos(a)-dz*sin(a),z=p.z+dz*cos(a)+dx*sin(a)
    // At the seam between adjacent pads, slide along the nearer rim.
    for(const pad of leaves){
      const u=x-pad.x,v=z-pad.z,r=pad.radius+.128
      if(u*u+v*v>=r*r)continue
      const scale=min(r,hypot(p.x-pad.x,p.z-pad.z))/max(.0001,hypot(u,v))
      x=pad.x+u*scale
      z=pad.z+v*scale
    }
    return {x,z}
  }
}
