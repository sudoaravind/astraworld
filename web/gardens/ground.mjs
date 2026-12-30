import * as T from '../vendor/three.js'
import { width, depth, spacing, scale } from './plan.mjs'

const columns = width/spacing+1, rows = depth/spacing+1, step = spacing*scale
const size = 64

export function relief(bytes) {
  if(bytes.length!==columns*rows) throw new Error('Invalid garden height field')
  // Match the diagonal of the rendered triangles exactly, including at a bank.
  function height(x,z) {
    const u=(columns-1)*.5-x/step, v=(rows-1)*.5-z/step
    if(u<0 || v<0 || u>=columns-1 || v>=rows-1)return 0
    const i=Math.floor(u), j=Math.floor(v), a=u-i, b=v-j, k=j*columns+i
    const y=a+b<=1
      ? bytes[k]*(1-a-b)+bytes[k+1]*a+bytes[k+columns]*b
      : bytes[k+columns+1]*(a+b-1)+bytes[k+1]*(1-b)+bytes[k+columns]*(1-a)
    return Math.max(0,y/16-1)
  }
  return {bytes,height}
}

const row=size+1

function grid(indices,start,span,pos) {
  for(let j=0;j<span;j++)for(let i=0;i<span;i++){
    const a=start+j*row+i
    const b=a+1, c=a+row, d=c+1
    const visible=!pos || pos[b*3+1]>=0 || pos[c*3+1]>=0
    if(visible || pos[a*3+1]>=0)indices.push(a,c,b)
    if(visible || pos[d*3+1]>=0)indices.push(b,c,d)
  }
}

// Retain the exact flight mesh wherever a patch meets the water plane.
// Fan out the adjacent patches to meet every vertex along those edges.
function distantIndex(pos) {
  const stride=4, count=size/stride, patches=new Int8Array(count*count)
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
    const a=(j*row+i)*stride
    let low=Infinity, high=-Infinity
    for(let v=0;v<=stride;v++)for(let u=0;u<=stride;u++){
      const h=pos[3*(a+v*row+u)+1]
      low=Math.min(low,h)
      high=Math.max(high,h)
    }
    patches[j*count+i]=high<0 ? -1 : low<=0 ? 1 : 0
  }
  const indices=[]
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
    const k=j*count+i
    if(patches[k]<0)continue
    const a=(j*row+i)*stride, b=a+stride, c=b+row*stride, d=c-stride
    if(patches[k]>0){grid(indices,a,stride,pos);continue}
    const center=(a+c)/2
    function side(start,end,edge){
      const inc=(end-start)/(edge?stride:1)
      for(let k=start;k!==end;k+=inc)indices.push(center,k,k+inc)
    }
    side(a,d,i===0 || patches[k-1])
    side(d,c,j===count-1 || patches[k+count])
    side(c,b,i===count-1 || patches[k+1])
    side(b,a,j===0 || patches[k-count])
  }
  return new T.BufferGeometry().setIndex(indices).index
}

export function addTerrain(scene,{bytes},material) {
  const indices=[], tiles=[]
  grid(indices,0,size)
  const near=new T.BufferGeometry().setIndex(indices).index
  for(let j=0;j<rows-1;j+=size)for(let i=0;i<columns-1;i+=size){
    const pos=new Float32Array((size+1)**2*3)
    const normals=new Float32Array(pos.length)
    let p=0, high=0
    for(let v=j;v<=j+size;v++)for(let u=i;u<=i+size;u++){
      const k=v*columns+u, h=bytes[k]
      // Both copies of a tile edge sample the same slope across the seam.
      const left=u>0 ? k-1 : k, right=u<columns-1 ? k+1 : k
      const top=v>0 ? k-columns : k, bottom=v<rows-1 ? k+columns : k
      const x=(bytes[right]-bytes[left])/(16*step*(right-left))
      const z=(bytes[bottom]-bytes[top])/(16*step*((bottom-top)/columns))
      const inv=1/Math.hypot(x,1,z)
      normals[p]=x*inv
      normals[p+1]=inv
      normals[p+2]=z*inv
      high=Math.max(high,h)
      pos[p++]=width*scale/2-u*step
      pos[p++]=h/16-1
      pos[p++]=depth*scale/2-v*step
    }
    if(high<=16) continue
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(pos,3))
    geometry.setIndex(near)
    geometry.setAttribute('normal',new T.BufferAttribute(normals,3))
    geometry.computeBoundingSphere()
    const mesh=new T.Mesh(geometry,material)
    mesh.name='Riverbank'
    scene.add(mesh)
    tiles.push({geometry,far:distantIndex(pos)})
  }
  return position=>{
    for(const {geometry,far} of tiles){
      const distance=geometry.boundingSphere.center.distanceTo(position)
      geometry.setIndex(distance<98 ? near : far)
    }
  }
}

// Index the actual faces so galleries and narrow aisles stay open. Store
// offsets into shared geometry buffers instead of allocating three vectors
// and a Triangle per face (over half a million for the close temple alone).
export function obstacles(group) {
  const cells=new Map(), point=new T.Vector3(), closest=new T.Vector3()
  const tri=new T.Triangle()
  const bin=n=>Math.floor(n/2)
  function visit(x0,y0,z0,x1,y1,z1,fn){
    for(let i=bin(x0);i<=bin(x1);i++)for(let j=bin(y0);j<=bin(y1);j++)for(let k=bin(z0);k<=bin(z1);k++){
      if(fn((i*256+j)*4096+k))return true
    }
    return false
  }
  function read({position,index},i){
    tri.a.fromBufferAttribute(position,index?index.getX(i):i)
    tri.b.fromBufferAttribute(position,index?index.getX(i+1):i+1)
    tri.c.fromBufferAttribute(position,index?index.getX(i+2):i+2)
  }
  group.updateMatrixWorld(true)
  group.traverse(mesh=>{
    if(!mesh.isMesh || !mesh.userData.solid)return
    const {attributes:{position},index}=mesh.geometry
    const batch={position:position.clone().applyMatrix4(mesh.matrixWorld),index,flags:mesh.userData}
    function insert(key){
      let cell=cells.get(key)
      if(!cell)cells.set(key,cell=[])
      cell.push(batch,i)
    }
    let i=0
    for(;i<(index||position).count;i+=3){
      read(batch,i)
      const {a,b,c}=tri
      visit(Math.min(a.x,b.x,c.x),Math.min(a.y,b.y,c.y),Math.min(a.z,b.z,c.z),
            Math.max(a.x,b.x,c.x),Math.max(a.y,b.y,c.y),Math.max(a.z,b.z,c.z),insert)
    }
  })
  return (x,y,z,radius=.105)=>{
    point.set(x,y,z)
    return visit(x-radius,y-radius,z-radius,x+radius,y+radius,z+radius,key=>{
      const faces=cells.get(key)
      if(!faces)return false
      for(let i=0;i<faces.length;i+=2){
        // A moving prop can release its baked faces without reindexing the district.
        if(!faces[i].flags.solid)continue
        read(faces[i],faces[i+1])
        const {a,b,c}=tri
        if(y+radius<Math.min(a.y,b.y,c.y) || y-radius>Math.max(a.y,b.y,c.y))continue
        tri.closestPointToPoint(point,closest)
        if(closest.distanceToSquared(point)<radius*radius)return true
      }
      return false
    })
  }
}
