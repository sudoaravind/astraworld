import * as T from '../vendor/three.js'
import { brushwork } from './brush.mjs'
import { villageFootings } from './village.mjs'
import { precinctFootings } from './precinct.mjs'
import { west, north, palace, tanks, market } from './plan.mjs'

// Positions here are [east, elevation in metres, south]. Batch static
// faces by district so a whole gallery costs one draw.
export function masonry(group, material) {
  const { brush,flush }=brushwork(group,material)
  let vertices = [], colors = []
  function vertex([u,h,v],color) {
    vertices.push(west(u),h,north(v))
    colors.push((color>>16&255)/255,(color>>8&255)/255,(color&255)/255)
  }
  function face(color,...points) {
    for(let i=2;i<points.length;i++) {
      vertex(points[0],color)
      vertex(points[i-1],color)
      vertex(points[i],color)
    }
  }
  function gradient(inks,...points) {
    for(let i=2;i<points.length;i++) {
      vertex(points[0],inks[0])
      vertex(points[i-1],inks[i-1])
      vertex(points[i],inks[i])
    }
  }
  function finish(name,solid=true) {
    if(!vertices.length)return flush(name)
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const mesh=new T.Mesh(geometry,material)
    mesh.name=name
    mesh.userData.solid=solid
    group.add(mesh)
    vertices=[]
    colors=[]
    flush(name)
    return mesh
  }
  function box(x,z,w,d,bottom,top,color,a=0) {
    const c=Math.cos(a), s=Math.sin(a)
    const corners=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v]) =>
      [x+(c*u-s*v)*.5,bottom,z+(s*u+c*v)*.5])
    const lid=corners.map(([x,,z])=>[x,top,z])
    face(color,...lid)
    face(color,...corners)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face(color,corners[i],corners[j],lid[j],lid[i])
    }
  }
  function beam([x,h,z],[u,y,v],w,height,color) {
    const a=Math.atan2(v-z,u-x), dx=Math.sin(a)*w*.5, dz=-Math.cos(a)*w*.5
    const sides=[[x+dx,h,z+dz],[u+dx,y,v+dz],[u-dx,y,v-dz],[x-dx,h,z-dz]]
    const low=sides.map(([x,h,z])=>[x,h-height,z])
    face(color,...sides)
    face(color,...low)
    for(let i=0;i<4;i++) {
      const j=(i+1)%4
      face(color,low[i],low[j],sides[j],sides[i])
    }
  }
  return {face,gradient,box,beam,brush,finish}
}

export function buildDistricts(group, material) {
  const {box,finish,gradient}=masonry(group,material)
  // Riser faces meet the same water as the river. The bottom step
  // extends through the waterline so the cut bank is never exposed.
  for(const [x,z,w,d,y,n] of tanks){
    if(y===palace)continue // The painted compound includes the three pool stairs.
    for(let i=0;i<=n;i++){
      const a=w-3.6*i,b=d-3.6*i,h=y*(1-i/n)+.07
      const color=[0x504339,0x514e3b,0x374040,0x3b5051,0x263d46,0x1f353b,0x142e32][i]
      for(const s of [-1,1]){
        box(x,z+s*(b/2-.92),a,1.86,-.25,h,color)
        box(x+s*(a/2-.92),z,1.86,b-3.68,-.25,h,color)
      }
    }
  }
  finish('Stepped temple tank')
  precinctFootings(box)
  finish('Lotus Court · northwest footings')

  villageFootings(box)
  finish('South village · bank footings')

  // The cloth sellers cluster around the two ends of the quay, leaving
  // the long passage from the landing through Egret Hall clear.
  for(const [x,z,r,h,cloth,trim] of [
    [808,878,6,2.7,0x9d3230,0xf09948],[800,892,5,2.3,0x166768,0x66b297],
    [1036,907,7,3,0xbf5928,0xffc569],[1052,898,5,2.4,0x99394a,0xe58a58],
    [1000,870,6,2.65,0x175865,0x77ada2],[971,882,5,2.3,0xbb4426,0xf8a743],
  ]){
    const y=market+h
    box(x,z,.38,.38,market-.1,y+.26,0x643121)
    const rim=(i,f,lift)=>[x+r*f*Math.cos(i*Math.PI/12),y+lift,z+r*f*Math.sin(i*Math.PI/12)]
    for(let i=0;i<24;i++){
      const a=rim(i,1,-.54-.07*(i%2)), b=rim(i+1,1,-.54-.07*((i+1)%2))
      const tone=i%4<2?cloth:trim
      gradient([0xffcf79,tone,tone],[x,y+.15,z],a,b)
      gradient([tone,tone,0xd78e45,0xffdc8d],a,b,rim(i+1,1,-.72),rim(i,1,-.72))
    }
    for(const s of [-1,1]){
      box(x+s*2.2,z,3.6,5,market-.08,market+.45,0x753a27)
      for(let j=0;j<5;j++){
        const top=market+.49+.055*j
        box(x+s*2.2,z+.16*Math.sin(j+x),3.8,4.8,top-.06,top,[cloth,trim,0xffdc9d,0x176364,trim][j])
      }
    }
  }
  finish('Quay · parasols and folded cloth')
}
