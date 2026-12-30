import { CanvasTexture, RepeatWrapping, Float32BufferAttribute, BufferGeometry, Mesh } from '../vendor/three.js'
import { west, north } from './plan.mjs'
import { villageSites, doorway } from './village.mjs'

// Beaten earth, repeated at two different angles. The red
// channel holds relief, the green and blue channels hold dry and fresh litter.
export function pathMarks(){
  const canvas=document.createElement('canvas')
  const size=canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')
  c.fillStyle='#800000'
  c.fillRect(0,0,size,size)
  let seed=37
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function stroke(x,y,length,width,angle,ink){
    c.setTransform(Math.cos(angle),Math.sin(angle),-Math.sin(angle),Math.cos(angle),x,y)
    c.fillStyle=ink
    c.beginPath()
    c.moveTo(-length,0)
    c.lineTo(-length*.61,-width*.81)
    c.quadraticCurveTo(0,-width*1.32,length,-width*.22)
    c.quadraticCurveTo(length*.18,width*1.47,-length*.28,width*.68)
    c.closePath()
    c.fill()
  }
  for(let i=0;i<275;i++){
    const cx=size*rand(),cy=size*rand(),a=rand()-.53
    for(let j=0;j<13;j++){
      const r=rand()**2, x=(size+cx+(rand()-.5)*167)%size,y=(size+cy+(rand()-.5)*74)%size
      const w=1+r*3.4, l=w*(1.4+rand()*2)
      const angle=a+.51*rand()
      stroke(x+1,y+1.2,l,w,angle,'#3d000085')
      stroke(x,y,l*.86,w*.73,angle,j%2?'#ad0000ae':'#ee0000a8')
    }
  }
  for(let i=0;i<33;i++){
    const x=rand()*size,y=rand()*size
    for(let j=0;j<4;j++){
      const u=(size+x+rand()*93)%size,v=(size+y+rand()*52)%size
      const a=rand()*Math.PI*2, l=3+14*rand()**2
      stroke(u+2,v+3,l,.45*l,a,'#280000a0')
      stroke(u,v,l,.42*l,a,i%4?'#78ee00':'#8400ef')
      stroke(u-l*.16*Math.sin(a),v+l*.16*Math.cos(a),l*.83,.16*l,a,'#ff00008c')
    }
  }
  const texture=new CanvasTexture(canvas)
  texture.wrapS=texture.wrapT=RepeatWrapping
  texture.anisotropy=4
  return texture
}

// Twin rice-flour loops at the shaded doors of the village. Lay the
// design directly on the relief's triangle grid so it follows the lane.
export function thresholds(group,paint,terrain){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')
  const tau=2*Math.PI
  function dot(x,y,r,color){
    c.fillStyle=color
    c.beginPath()
    c.arc(x,y,r,0,tau)
    c.fill()
  }
  for(let i=0;i<4;i++){
    c.setTransform(1,0,0,1,256+512*(i%2),256+512*(i>>1))
    c.lineCap='round'
    c.strokeStyle='#fff3ca'
    c.lineWidth=6
    const count=[6,8,4,10][i]
    for(let k=0;k<count;k++){
      c.rotate(tau/count)
      const w=285/count
      for(let j=0;j<2;j++){
        const side=w-j*13
        c.beginPath()
        c.moveTo(0,34+j*12)
        c.bezierCurveTo(-side*1.8,91,-side*1.47,134,0,192-j*24)
        c.bezierCurveTo(side*1.47,134,side*1.8,91,0,34+j*12)
        c.stroke()
      }
      dot(0,109,10,'#cf4b1c')
      dot(0,109,5,'#ffdb72')
      dot(0,213,6,'#fff3ca')
      c.save()
      c.rotate(tau/(count*2))
      c.beginPath()
      c.arc(0,169,29,0,tau)
      c.stroke()
      dot(0,169,7,'#fff3ca')
      c.restore()
    }
    dot(0,0,29,'#fff3ca')
    dot(0,0,22,'#c44722')
    dot(0,0,10,'#ffc232')
  }
  const texture=new CanvasTexture(canvas)
  texture.anisotropy=4
  const material=paint({PAINTED:1,KOLAM:1},texture,.36)
  material.polygonOffset=true
  material.polygonOffsetFactor=-1
  material.polygonOffsetUnits=-1
  const vertices=[],colors=[],uv=[],indices=[]
  for(const [i,site] of villageSites.entries()){
    if(i%3===0)continue
    const [u,v]=doorway(site,1.87)
    const a=site[3], cs=Math.cos(a),sn=Math.sin(a)
    const x=west(u),z=north(v),inv=1/(2.32+.18*Math.sin(i))
    const cx=Math.round(x/.6),cz=Math.round(z/.6)
    for(let j=-4;j<=4;j++)for(let k=-4;k<=4;k++){
      const px=(cx+k)*.6,pz=(cz+j)*.6
      const h=terrain(px,pz)
      const s=inv*((px-x)*cs+(pz-z)*sn),t=inv*((pz-z)*cs-(px-x)*sn)
      const n=vertices.length/3
      vertices.push(px,h,pz)
      colors.push(i%2,1-((i>>1)%2),1)
      uv.push(.5+s,.5+t)
      if(j<4 && k<4)indices.push(n,n+9,n+1,n+1,n+9,n+10)
    }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  const mesh=new Mesh(geometry,material)
  mesh.name='South village · doorstep kolams'
  mesh.userData.solid=false
  group.add(mesh)
  return mesh
}
