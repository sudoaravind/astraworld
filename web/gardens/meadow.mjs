import * as T from '../vendor/three.js'
import { width, depth, scale, margin } from './plan.mjs'

const size=9
const longGrass=48, shortGrass=32
const rows=90
export const fineGrass=25
const clamp=n=>Math.max(0,Math.min(1,n))

// Use the same painting as the ground shader. A single byte per texel
// records how much room a blade has between earth, sand and open lawn.
export function grassMask(image){
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=depth
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0,width,depth)
  const pixels=ctx.getImageData(0,0,width,depth).data
  return turfPixels(pixels)
}

export function turfPixels(pixels){
  const mask=new Uint8Array(pixels.length/4)
  for(let i=0;i<mask.length;i++){
    const r=pixels[i*4], g=pixels[i*4+1], b=pixels[i*4+2]
    const u=i%width-margin, v=Math.floor(i/width)-margin
    if(!plantable(u,v))continue
    // Between the rice rows the dry fields read straw-gold. Keep a
    // shorter layer there without painting any of the flooded plots.
    const crop=isField(u,v) && g-b>75 && g>119
    mask[i]=255*clamp((g-r+(crop?46:11))/23)*clamp((g-b-9)/24)
  }
  return mask
}

function lawn(mask,x,z){
  const i=Math.floor(width/2-x/scale), j=Math.floor(depth/2-z/scale)
  if(i<0 || i>=width || j<0 || j>=depth)return 0
  return mask[i+j*width]/255
}

function isField(u,v){
  return u<571 && v>704 && v>819-u*.24
}

function plantable(u,v){
  // Paving and raised floors replace the ground wash.
  return !(Math.abs(u-1349)<173 && Math.abs(v-426)<143 ||
     Math.abs(u-778)<326 && Math.abs(v-133)<120 ||
     Math.abs(u-930)<33 && Math.abs(v-483)<30 ||
     Math.abs(u-867)<305 && Math.abs(v-837)<104 ||
     Math.abs(u-1350)<144 && Math.abs(v-644)<84)
}

// Reuse staging space. Only final, compact slices travel to the GPU.
// The longest blade fits in one metre and pigment needs 1% precision.
function staging(){
  const n=rows*rows
  return {foot:new Float32Array(3*n), arc:new Int16Array(4*n), stain:new Int8Array(4*n),grade:new Int8Array(2*n)}
}

// A folded blade with a raised midrib, surrounded by four finer blades.
// The positions of their feet form a staggered carpet about 4 cm apart.
// They share a draw call, while each blade has its own lean and length.
const ribbon=[
  -1,0,0, 1,0,0, -1,.33,0, 0,.33,.62, 1,.33,0,
  -.87,.62,0, .82,.62,0, -.46,.81,0, .34,.89,0, -.13,1,0,
]
const offsets=Array(ribbon.length/3*4).fill(0)
const faces=[0,1,3, 0,3,2, 3,1,4, 2,3,5, 3,6,5, 3,4,6, 5,6,7, 7,6,8, 7,8,9]
const mainCount=faces.length
for(const offset of [
  [-.039,.011,.78,-.71],[.012,.042,.94,.44],[.041,-.009,.69,1.09],[-.013,-.038,1.04,-.34],
]){
  const start=ribbon.length/3
  ribbon.push(-1,0,0, 1,0,0, -.87,.46,.19, .93,.46,0, -.34,.83,0, .49,.76,0, .16,1,0)
  for(let k=0;k<7;k++)offsets.push(...offset)
  for(const idx of [0,1,2, 1,3,2, 2,3,4, 3,5,4, 4,5,6])faces.push(start+idx)
}

// Press the sward just under the actual fallen objects and soft silt
// edges. Index their small footprints once instead of testing every leaf.
function groundCover(items=[]){
  const cells=new Map()
  for(const [x,z,r] of items){
    const reach=r+.13
    for(let i=Math.floor((x-reach)/size);i<=(x+reach)/size;i++){
      for(let j=Math.floor((z-reach)/size);j<=(z+reach)/size;j++){
        const key=i*1024+j
        if(!cells.has(key))cells.set(key,new Float32Array(rows*rows).fill(1))
        const map=cells.get(key)
        const x0=(x/size-i)*rows-.5, z0=(z/size-j)*rows-.5, d=reach*rows/size
        for(let a=Math.max(0,Math.ceil(x0-d));a<=x0+d && a<rows;a++){
          for(let b=Math.max(0,Math.ceil(z0-d));b<=z0+d && b<rows;b++){
            const t=clamp((Math.hypot(a-x0,b-z0)*size/rows-r-.006)/.12)
            map[a*rows+b]=Math.min(map[a*rows+b],t*t*(3-2*t))
          }
        }
      }
    }
  }
  return cells
}

function swath(i,j,material,mask,height,{foot,arc,stain,grade},pressed){
  let seed=(Math.imul(i,73856093)^Math.imul(j,19349663)^812047)>>>0
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const roots=[]
  let blades=0, low=Infinity, high=-Infinity
  function blade(a,b,tall){
    const x=size*(i+(a+.22+.56*rand())/rows), z=size*(j+(b+.22+.56*rand())/rows)
    const cover=lawn(mask,x,z)
    if(!cover)return
    const y=height(x,z)
    if(y<.07)return
    // Keep the ground wash's wave, then break the long runs of grass
    // into shorter locks. World coordinates carry the sweep across tiles.
    const wave=Math.sin(.95*x+.45*z+.87*Math.sin(1.62*z))
    const drift=Math.sin(.41*z-.19*x+.8*Math.sin(.32*x+.17*z))
    const sweep=Math.sin(2.48*z-.72*x+1.21*wave+drift)
    const lock=Math.sin(7.6*z-3.7*x+2.3*wave+1.7*sweep)
    const mass=clamp(.45+.32*drift+.26*wave+.31*sweep+.13*lock)
    // Break the highlights into smaller ribbons along the tallest locks.
    const rim=clamp(2.6*mass-1.43+.37*lock-.32*sweep)
    const wind=.48+.54*wave+.34*drift+.18*lock
    const free=pressed?.[a*rows+b]??1
    const crop=isField(width/2-margin-x/scale,depth/2-margin-z/scale)
    const h=(.084+.133*mass)*(.87+.27*rand())*(.32+.68*cover)*free*(crop?.69:1)
    const gold=(crop?.78+.19*mass:.1+.36*mass+.42*rim)+.09*wave+.1*(rand()-.5)
    const plume=!crop && tall && rim>.45 && rand()<.032*rim
    const rise=h*(plume?1.8:tall?1.04+.32*mass:1)
    if(tall && rise>.25)roots.push(x,z,h)
    const turn=wind+(rand()-.5)*(tall?.94:.68)
    const lean=h*(plume?.3:1.02-.58*mass+.28*rand())
    const w=plume?-.011:(.004+.019*h)*(.8+.35*rand()+.19*rim)
    const f=3*blades, a4=4*blades
    grade[2*blades]=Math.max(-127,Math.min(127,1000*(height(x+.05,z)-y)))
    grade[2*blades+1]=Math.max(-127,Math.min(127,1000*(height(x,z+.05)-y)))
    blades++
    foot[f]=x
    foot[f+1]=y-.016
    foot[f+2]=z
    arc[a4]=Math.cos(turn)*lean*32767
    arc[a4+1]=rise*32767
    arc[a4+2]=Math.sin(turn)*lean*32767
    arc[a4+3]=w*32767
    stain[a4]=79+11*mass+17*rim+rand()*17
    stain[a4+1]=Math.min(126,100*gold+rand()*18-9)
    stain[a4+2]=34*lock+rand()*130-65
    stain[a4+3]=tall?longGrass:shortGrass
    low=Math.min(low,y)
    high=Math.max(high,y+rise)
  }
  // Interleave the long blades. Even the farthest layer has full ground
  // coverage instead of isolated clumps when flying toward a clearing.
  for(let a=0;a<rows;a+=2)for(let b=0;b<rows;b+=2)blade(a,b,true)
  const tips=blades
  for(let a=0;a<rows;a++)for(let b=0;b<rows;b++)if(a%2 || b%2)blade(a,b,false)
  if(!blades)return null
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(ribbon,3))
  geo.setAttribute('offset',new T.Float32BufferAttribute(offsets,4))
  geo.setIndex(faces)
  geo.setAttribute('grade',new T.InstancedBufferAttribute(grade.slice(0,2*blades),2))
  geo.setAttribute('foot',new T.InstancedBufferAttribute(foot.slice(0,3*blades),3))
  geo.setAttribute('arc',new T.InstancedBufferAttribute(arc.slice(0,4*blades),4,true))
  geo.setAttribute('stain',new T.InstancedBufferAttribute(stain.slice(0,4*blades),4))
  geo.instanceCount=blades
  geo.computeBoundingSphere()
  geo.boundingSphere.center.set((i+.5)*size,(high+low)/2,(j+.5)*size)
  geo.boundingSphere.radius=Math.hypot(size*.71,(high-low)*.5)+.8
  const mesh=new T.Mesh(geo,material)
  mesh.name='Meadow · folded grass and seed heads'
  mesh.userData.solid=false
  return {mesh,tips,blades,low,high,roots}
}

// The sun map covers hundreds of metres. Capture contacts smaller than
// a shadow texel from the buried edges of the actual granite meshes.
function stoneFeet(nature,height){
  const points=[], seen=new Set()
  for(const mesh of nature.children){
    if(!mesh.userData.granite)continue
    const p=mesh.geometry.attributes.position
    for(let k=0;k<p.count;k++){
      const x=p.getX(k), z=p.getZ(k), y=p.getY(k)
      if(y>height(x,z)+.028)continue
      const key=Math.round(x*20)*16384+Math.round(z*20)
      if(seen.has(key))continue
      seen.add(key)
      points.push(x,z,.24)
    }
  }
  return points
}

// Paint soft contact under actual bunches. Keep the texture snapped to
// world cells, with a fully faded border, even when the bird turns back.
function grassShade(cells,stones){
  const span=size*7, n=896, data=new Uint8Array(n*n)
  const map=new T.DataTexture(data,n,n,T.RedFormat)
  map.minFilter=map.magFilter=T.LinearFilter
  const origin=new T.Vector3(Infinity,Infinity,span)
  function update(eye){
    const x=(Math.floor(eye.x/size)-3)*size, z=(Math.floor(eye.z/size)-3)*size
    if(x===origin.x && z===origin.y)return
    origin.set(x,z,span)
    data.fill(0)
    function dab(roots){
      for(let k=0;k<roots.length;k+=3){
        const h=roots[k+2], r=(.161+.58*h)*n/span
        const u=(roots[k]-x-h*.14)*n/span-.5, v=(roots[k+1]-z-h*.18)*n/span-.5
        if(u<-r || u>n+r || v<-r || v>n+r)continue
        for(let j=Math.max(0,Math.ceil(v-r));j<=v+r && j<n;j++){
          for(let i=Math.max(0,Math.ceil(u-r));i<=u+r && i<n;i++){
            const t=1-((i-u)**2+(j-v)**2)/(r*r)
            if(t>0)data[j*n+i]=Math.max(data[j*n+i],Math.min(255,118+460*h)*t*t)
          }
        }
      }
    }
    dab(stones)
    for(const {i,j,patch} of cells.values()){
      if(patch && i*size>=x && i*size<x+span && j*size>=z && j*size<z+span)dab(patch.roots)
    }
    map.needsUpdate=true
  }
  return {map,origin,update}
}

export function meadow(nature,material,mask,height,bank){
  const cells=new Map(), buffers=staging()
  const shade=grassShade(cells,stoneFeet(nature,height))
  const pressed=groundCover(nature.userData.fallen)
  const group=new T.Group()
  group.name='Meadow'
  nature.add(group)
  const growth=new T.DataTexture(mask,width,depth,T.RedFormat)
  growth.minFilter=growth.magFilter=T.LinearFilter
  growth.needsUpdate=true
  bank.uniforms.lawn={value:growth}
  bank.uniforms.turf={value:shade.map}
  bank.uniforms.turfBounds={value:shade.origin}
  const radius=longGrass+11
  const reserved=new Set()
  function build(i,j,key){
    const patch=swath(i,j,material,mask,height,buffers,pressed.get(key))
    cells.set(key,{i,j,patch})
    if(patch)group.add(patch.mesh)
    return patch
  }
  function distance(i,j,eye,dy){
    return Math.hypot(Math.max(0,Math.abs((i+.5)*size-eye.x)-size/2),
                      Math.max(0,Math.abs((j+.5)*size-eye.z)-size/2),dy)
  }
  function update(eye,aerial){
    if(aerial){
      group.visible=false
      return
    }
    group.visible=true
    const dy=Math.max(0,eye.y-16)
    const gap=(i,j)=>distance(i,j,eye,dy)
    for(const [key,cell] of cells){
      const distance=gap(cell.i,cell.j)
      if(distance>=radius && cell.patch)cell.patch.mesh.visible=false
      if(distance>radius+9&&!reserved.has(key)){
        if(cell.patch){
          group.remove(cell.patch.mesh)
          cell.patch.mesh.geometry.dispose()
        }
        cells.delete(key)
      }
    }
    let lead=radius, next
    for(let i=Math.floor((eye.x-radius)/size);i<=(eye.x+radius)/size;i++){
      for(let j=Math.floor((eye.z-radius)/size);j<=(eye.z+radius)/size;j++){
        const d=gap(i,j)
        if(d>=radius)continue
        const key=i*1024+j
        const cell=cells.get(key)
        if(!cell && d>longGrass+1){
          if(d<lead){ lead=d; next=[i,j,key] }
          continue
        }
        const patch=cell ? cell.patch : build(i,j,key)
        if(!patch)continue
        const {mesh,low,high,tips,blades}=patch
        const away=Math.max(d,low-eye.y,eye.y-high)
        mesh.geometry.instanceCount=away>shortGrass+1?tips:blades
        mesh.geometry.setDrawRange(0,away>fineGrass+1?mainCount:faces.length)
        mesh.visible=away<longGrass+1 && mesh.geometry.instanceCount>0
      }
    }
    const spare=next && build(...next)
    if(spare)spare.mesh.visible=false
    if(eye.y<40)shade.update(eye)
  }
  update.reserve=eye=>{
    reserved.clear()
    if(!eye)return
    const pending=[],dy=Math.max(0,eye.y-16)
    for(let i=Math.floor((eye.x-radius)/size);i<=(eye.x+radius)/size;i++){
      for(let j=Math.floor((eye.z-radius)/size);j<=(eye.z+radius)/size;j++){
        if(distance(i,j,eye,dy)>=longGrass+2)continue
        const key=i*1024+j
        reserved.add(key)
        if(!cells.has(key))pending.push([i,j,key])
      }
    }
    return ()=>{
      while(pending.length){
        const tile=pending.pop()
        if(cells.has(tile[2]))continue
        const patch=build(...tile)
        if(patch)patch.mesh.visible=false
        return true
      }
      return false
    }
  }
  return update
}
