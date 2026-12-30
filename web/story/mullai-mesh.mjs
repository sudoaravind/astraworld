import * as T from '../vendor/three.js'

export const tau=2*Math.PI
export const mix=(a,b,t)=>a+(b-a)*t
export const clamp=(t,lo=0,hi=1)=>Math.max(lo,Math.min(hi,t))
export const sides=[-1,1]
export const samples=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))

// A neutral dry-brush pass adds the fine broken marks that would otherwise
// disappear on the smaller painting's sleeves, hands, skirt and basket.
function bristles(){
  const n=256,data=new Uint8Array(n*n).fill(192)
  let state=4001
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  for(let i=0;i<4200;i++){
    const x=n*random(),y=n*random(),len=4+random()*24,width=1+random()*7
    const tilt=random()*1.75-1,shade=157+random()*75
    for(let k=0;k<width;k++){
      const start=random()*3,stop=len-random()*3,ink=shade+random()*23-12
      for(let j=start;j<stop;j++){
        const at=((x+k+tilt*j)&255)+n*((y+j)&255)
        data[at]=Math.min(255,ink+random()*12-6)
      }
    }
  }
  const grain=new T.DataTexture(data,n,n,T.RedFormat)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.minFilter=T.LinearMipmapLinearFilter
  grain.magFilter=T.LinearFilter
  grain.generateMipmaps=grain.needsUpdate=true
  grain.channel=1
  return grain
}
const grain=bristles()

// Pixel coordinates in the original full-length study, measured from the
// top left. The face and cloth share the texture even on a cold start.
const map=new T.CanvasTexture()
map.colorSpace='srgb'
map.anisotropy=4
export const figure=new T.MeshBasicMaterial({map,aoMap:grain,vertexColors:true,side:T.DoubleSide,toneMapped:false})
export async function loadMullaiPaint(){
  if(typeof Image==='undefined')return
  const image=new Image()
  image.src=new URL('../paint/mullai.webp',import.meta.url).href
  await image.decode()
  map.image=image
  map.needsUpdate=true
}

// Interpolate horizontal sections, keeping landmarks such as the undercut
// of the nose and the ridge of the collar at their specified heights.
export function section(rows,y){
  let j=1
  while(j<rows.length-1 && y>rows[j][0])j++
  const a=rows[j-1], b=rows[j], t=clamp((y-a[0])/(b[0]-a[0]))
  return a.slice(1).map((v,i)=>mix(v,b[i+1],t))
}

export function joint(parent,name,x=0,y=0,z=0){
  const g=new T.Group()
  g.name=name
  g.position.set(x,-y,z)
  parent.add(g)
  return g
}

// Each joint batches its different surfaces into one draw. Points use the
// illustrator's downward y axis. Rotations use Three's right-handed axes.
export function patch(parent,name){
  const xyz=[],uv=[],rgb=[],indices=[]
  function grid(nx,ny,point){
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const [x,y,z,u,v,k=1]=point(i/nx,j/ny,i,j)
      const n=xyz.length/3
      xyz.push(x,-y,z)
      uv.push(u/512,1-v/1024)
      if(Array.isArray(k))rgb.push(k[0],k[1],k[2])
      else rgb.push(k,k,k)
      if(i&&j)indices.push(n-nx-2,n-1,n,n-nx-2,n,n-nx-1)
    }
  }
  // Sample a patch of pigment on an ellipsoid, with a darker return
  // underneath. Small irregularities in the ring break up smooth highlights.
  function dab(x,y,z,w,h,d,u,v,du,dv,light=1,n=10,m=6){
    grid(n,m,(a,b)=>{
      const t=tau*a,p=Math.PI*(b-.5)
      const r=Math.cos(p),s=Math.sin(t)*r,c=Math.cos(t)*r,f=Math.sin(p)
      return [x+w*s,y+h*f,z+d*c,u+du*s,v+dv*f,light*(.82-.32*f-.13*s+.09*c)]
    })
  }
  function tube(path,u,v,du,dv,light=1,n=8){
    const tangent=new T.Vector3(), across=new T.Vector3(0,0,1), side=new T.Vector3()
    grid(n,path.length-1,(a,b,i,j)=>{
      if(!i){
        tangent.fromArray(path[Math.min(path.length-1,j+1)]).sub(new T.Vector3().fromArray(path[Math.max(0,j-1)])).normalize()
        if(Math.abs(across.dot(tangent))>.99)across.set(1,0,0)
        side.crossVectors(tangent,across).normalize()
        across.crossVectors(side,tangent)
      }
      const [x,y,z,r]=path[j],s=Math.sin(tau*a),c=Math.cos(tau*a)
      const dx=s*side.x+c*across.x,dy=s*side.y+c*across.y,dz=s*side.z+c*across.z
      return [x+r*dx,y+r*dy,z+r*dz,u+s*du,v+(2*b-1)*dv,light*(.84-.29*dy-.17*dx+.11*dz)]
    })
  }
  function finish(){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    const grainUV=[]
    for(let i=0;i<xyz.length;i+=3){
      grainUV.push((xyz[i]+.48*xyz[i+2])/89,(xyz[i+1]+.29*xyz[i+2])/91)
    }
    geometry.setAttribute('uv1',new T.Float32BufferAttribute(grainUV,2))
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geometry.setIndex(indices)
    const mesh=new T.Mesh(geometry,figure)
    mesh.name=name
    parent.add(mesh)
    return mesh
  }
  return {grid,dab,tube,finish}
}

// The same hammered flower setting on the ear studs and the necklace.
// Take the gold from a sunlit thread, the stone from the green silk.
export function rosette(b,x,y,z,r){
  b.dab(x,y,z,r,r,.55*r,326,300,4,2,1.15,10,5)
  for(let i=0;i<6;i++){
    const a=tau*i/6
    b.dab(x+.79*r*Math.sin(a),y+.79*r*Math.cos(a),z+.26*r,
      .33*r,.36*r,.28*r,321,618,4,6,1.55+.45*Math.cos(a+2),6,4)
  }
  b.dab(x,y,z+.53*r,.53*r,.59*r,.38*r,354,372,6,7,1.75,9,5)
  b.dab(x-.15*r,y-.22*r,z+.85*r,.15*r,.12*r,.08*r,369,321,1,1,2.3,5,3)
}
