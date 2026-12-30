import { Vector3 } from '../vendor/three.js'
import { scale } from './plan.mjs'

// Smooth the line of each buttress before interpolating between its
// bends. The radius goes through the same curve as the centreline.
export function round(path,steps,soften=true) {
  if(steps===1)return path
  const knots=path.map((p,i)=>!soften || i===0 || i===path.length-1 ? p :
    p.map((x,k)=>x*.8+.1*(path[i-1][k]+path[i+1][k])))
  const curve=[]
  for(let i=0;i<knots.length-1;i++){
    const p=knots[i], q=knots[i+1], a=knots[i-1]||p, b=knots[i+2]||q
    for(let j=0;j<steps;j++){
      const t=j/steps, u=1-t
      curve.push(p.map((x,k)=>x+((q[k]-x)*(3-2*t)*t+
        .5*u*(u*(q[k]-a[k])-t*(b[k]-x)))*t))
    }
  }
  return [...curve,path.at(-1)]
}

// Control points in plan coordinates, radii in metres. Keep branch joins
// fixed on the curve and transport the cross-section through each bend.
export function bough(batch,path,radii,sides,steps,phase,palette,flare=0) {
  const samples=round(path.map(([u,y,v],i)=>[u*scale,y,v*scale,radii[i]]),steps,false)
  const points=samples.map(p=>new Vector3(...p))
  const across=new Vector3(), along=new Vector3(), other=new Vector3()
  let last
  for(let j=0;j<points.length;j++){
    const origin=points[j], t=j/(points.length-1)
    along.subVectors(points[j+1]||origin,points[j-1]||origin).normalize()
    if(j===0)across.set(Math.cos(phase),0,Math.sin(phase))
    across.addScaledVector(along,-along.dot(across))
    if(across.lengthSq()<1e-6){
      across.set(0,1,0)
      if(Math.abs(along.y)>.8)across.set(1,0,0)
      across.addScaledVector(along,-along.dot(across))
    }
    across.normalize()
    other.crossVectors(along,across)
    const ring=[]
    for(let i=0;i<sides;i++){
      const a=i*2*Math.PI/sides+t*.69
      const contour=Math.sin(3*a+phase-1.7*t)+.48*Math.sin(5*a+4*t)
      const fluting=Math.max(0,Math.cos(3*a+phase))**2
      const r=samples[j][3]*(1+.075*contour+flare*fluting*Math.max(0,1-4*t)**2)
      const n=across.clone().multiplyScalar(Math.cos(a)).addScaledVector(other,Math.sin(a))
      const p=origin.clone().addScaledVector(n,r)
      const sun=-.58*n.x+.8*n.y-.64*n.z
      const value=(.39+.324*sun+.069*contour+.06*Math.sin(7*t+phase)-.16*flare*(1-t)**6)*(palette.length-1)
      const ink=palette[Math.max(0,Math.min(palette.length-1,Math.round(value)))]
      ring.push({point:[p.x/scale,p.y,p.z/scale],ink})
    }
    if(last)for(let i=0;i<sides;i++){
      const k=(i+1)%sides, a=last[i], b=last[k], c=ring[k], d=ring[i]
      batch.gradient([a.ink,b.ink,c.ink,d.ink],a.point,b.point,c.point,d.point)
    }
    last=ring
  }
  batch.face(palette[1],...last.map(p=>p.point))
}
