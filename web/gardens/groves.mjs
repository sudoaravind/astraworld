import { bankFlowers } from './blossoms.mjs'
import forest from './forest.mjs'
import banyan from './banyan.mjs'
import spring from './spring.mjs'
import flowering from './flowering.mjs'
import parterres from './parterres.mjs'
import pond from './pond.mjs'
import islet from './islet.mjs'
import cascades from './cascades.mjs'
import palms from './palms.mjs'
import lotus from './lotus.mjs'
import lakeside from './lakeside.mjs'
import paddies from './paddies.mjs'
import orchards from './orchards.mjs'
import hedges from './hedges.mjs'
import riverbanks from './riverbanks.mjs'
import delta from './delta.mjs'
import rubble from './rubble.mjs'
import { brushwork } from './brush.mjs'
import { scale, court, lotusCourt } from './plan.mjs'

// The tank banyan's painted sprays face the low approach. Cap the same
// limbs with curved fans so the crown also reads from above the tank.
function tankCanopy(group,material){
  const {brush,flush}=brushwork(group,material)
  const u=768-lotusCourt.x/scale, v=512-lotusCourt.z/scale
  // Offsets in metres from the court origin in court-garden.glb.
  for(const [east,south,h,r] of [
    [-36,63.5,6,3.3],[-32,66.6,9.8,3.6],[-28,62.6,8.2,3.2],
    [-25,58.6,11,3.1],[-21,62.5,9.1,3.5],[-18,60,12,3.3],
    [-20,68,11.6,2.9],[-14,62.6,11,2.7],[-10,63.6,12.4,2.8],
  ]){
    const x=u+east/scale,z=v+south/scale,y=court+h
    for(let i=0;i<13;i++){
      const angle=east+i*2.4, dx=Math.cos(angle), dz=Math.sin(angle)
      const length=r*(.84+.23*Math.sin(i*7+south))/scale
      const light=dx+dz<-.4
      brush(i%4,[x,y-.6,z],[x+dx*length,y+.9*Math.sin(i*4),z+dz*length],
        [-dz*length*.57,.32*dx,dx*length*.57],0x103338,light?0x759c45:0x33704b,r*.38)
    }
  }
  flush('Lotus Court · banyan crown')
}

// The stems, bark ridges and blades are painted face by face. Share light
// across coincident corners, retaining some of the original colour break.
// The two faces of a folded leaf can have opposite winding.
function joinLight(geometry) {
  const {position,color,normal}=geometry.attributes
  if(normal || geometry.index)return
  geometry.computeVertexNormals()
  const n=geometry.attributes.normal.array, c=color.array, p=position.array
  const corners=new Map(), lookup=[]
  for(let i=0;i<p.length;i+=3){
    // Five millimetres. Each component stays within 17 signed bits.
    const key=(Math.round(p[i]*200)*131072+Math.round(p[i+1]*200))*131072+Math.round(p[i+2]*200)
    let sum=corners.get(key)
    if(!sum)corners.set(key,sum=[0,0,0,0,0,0,0])
    lookup.push(sum)
    const sign=sum[0]*n[i]+sum[1]*n[i+1]+sum[2]*n[i+2]<0?-1:1
    for(let k=0;k<3;k++){
      sum[k]+=n[i+k]*sign
      sum[k+3]+=c[i+k]
    }
    sum[6]++
  }
  for(let j=0;j<lookup.length;j++){
    const i=j*3, sum=lookup[j]
    if(sum[6]===1)continue
    const sign=sum[0]*n[i]+sum[1]*n[i+1]+sum[2]*n[i+2]<0?-1:1
    const weight=.83*sign/(Math.hypot(sum[0],sum[1],sum[2])||1)
    for(let k=0;k<3;k++){
      n[i+k]=.17*n[i+k]+weight*sum[k]
      c[i+k]=.27*c[i+k]+.73*sum[k+3]/sum[6]
    }
  }
  geometry.normalizeNormals()
}

// Preserve the collision boundary at trunks while leaving foliage flyable.
export function groves(group, material, height, simple=false) {
  group.userData.simplePlanting=simple
  const start=group.children.length
  forest(group,material,height)
  banyan(group,material,height)
  spring(group,material,height)
  flowering(group,material,height)
  parterres(group,material,height)
  pond(group,material,height)
  islet(group,material,height)
  const streams=cascades(group,material,height)
  palms(group,material,height)
  group.userData.lotusCrowns=lotus(group,material,height)
  lakeside(group,material,height)
  paddies(group,material,height)
  orchards(group,material,height)
  hedges(group,material,height)
  riverbanks(group,material,height)
  delta(group,material,height)
  rubble(group,material,height)
  tankCanopy(group,material)
  if(simple)return streams
  bankFlowers(group,material,height)
  for(const part of group.children.slice(start)){
    if(part.isMesh && !part.userData.brush && !part.userData.stream)joinLight(part.geometry)
  }
  return streams
}
