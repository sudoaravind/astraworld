import * as T from '../vendor/three.js'
import {ease} from './river-camera.mjs'

const {sin,cos,hypot,min,max}=Math

// Use a single dynamic mesh for a fan of broken highlights. The ordinary
// river shader already leaves a continuous wake under the bird.
export function wingSpray(root){
  const pos=[],color=[],tri=[]
  const n=136
  for(let j=0;j<n;j++){
    const a=pos.length/3
    pos.push(0,0,0,0,0,0,0,0,0,0,0,0)
    color.push(.37,.71,.75, .75,1,.86, 1,.96,.73, .64,.94,.89)
    tri.push(a,a+1,a+2,a,a+2,a+3)
  }
  const geometry=new T.BufferGeometry()
  const xyz=new T.Float32BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',xyz)
  geometry.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geometry.setIndex(tri)
  const glints=new T.Mesh(geometry,new T.MeshBasicMaterial({
    transparent:true,opacity:.86,side:T.DoubleSide,depthWrite:false,toneMapped:false,vertexColors:true,
  }))
  glints.name='Silver on the wing'
  glints.frustumCulled=glints.visible=false
  root.add(glints)
  let index=0,born=0,behind=0
  const scatter=Array.from({length:n},()=>({t:-80}))
  return (t,dt,g,flying)=>{
    if(flying){
      born=t
      behind+=dt*min(291,g.speed*26)
      const a=cos(g.heading),b=sin(g.heading)
      while(behind>=1){
        behind--
        const i=index++%n,side=(i&1)?-1:1
        const reach=(.067+.014*sin(t*33))*side
        const u=2.36*i
        const r=side*(.22+.61*(.5+.5*cos(1.81*i)))
        const v=g.speed*(.11+.043*sin(u))
        const h=.53+.72*(.5+.5*cos(i*1.671))
        scatter[i]={t,x:g.x+a*reach,z:g.z+b*reach,y:g.y,dx:a*r+b*v,dz:b*r-a*v,h}
      }
    }
    if(!flying&&t-born>.37){
      glints.visible=false
      return
    }
    glints.visible=true
    for(const [j,m] of scatter.entries()){
      const a=t-m.t,i=j*4
      if(a>m.h*.25||!m.h){
        for(let k=i;k<i+4;k++)xyz.setXYZ(k,0,0,0)
        continue
      }
      const x=m.x+a*m.dx,z=m.z+a*m.dz,y=max(.013,m.y-.098)+a*(m.h-4*a)
      const w=.0027*(1-ease(4*a)),l=w*2.12
      xyz.setXYZ(i,x-m.dx*l,y-l,z-m.dz*l)
      xyz.setXYZ(i+1,x-m.dz*w,y,z+m.dx*w)
      xyz.setXYZ(i+2,x+m.dx*l,y+l,z+m.dz*l)
      xyz.setXYZ(i+3,x+m.dz*w,y,z-m.dx*w)
    }
    xyz.needsUpdate=true
  }
}

// The bird carries speed from the dive. Run out of speed, land, or bank
// across dry ground and the pass ends. A small hop over a swell is fine.
export function riverSkim(c){
  const g=c.g,spray=wingSpray(c.root)
  let distance=0,lastX,lastZ,dry=0,splash=-9,air=0,active=false
  const score=n=>n.toFixed(1)+' m'
  function stop(){
    if(distance>=5){
      const best=c.flags.riverSkim??0
      if(distance>best)c.longestSkim(distance)
      c.toast((distance>best?'Longest pass · ':'River skim · ')+score(distance)+
        (best>=distance?'   ·   Best '+score(best):''))
    }
    active=false
    distance=0
    dry=0
  }
  function update(dt){
    const skim=g.z< -33&&g.speed>6.14&&g.y<.614&&!c.perched&&!c.height(g.x,g.z)
    const touch=skim&&g.y<.286&&g.fold<.38
    if(skim){
      if(!active){
        c.sound('water',g)
        active=true
      }else{
        distance+=min(g.speed*dt*1.12,hypot(g.x-lastX,g.z-lastZ))
      }
      lastX=g.x
      lastZ=g.z
      dry=0
      if(touch){
        if(c.t>splash+1.867){
          splash=c.t
          c.sound('rustle',g)
        }
        g.reserve=min(1,g.reserve+.179*dt)
      }
    }else if(active){
      dry+=dt
      if(dry>.31||g.speed<2.11||c.height(g.x,g.z)>.1)stop()
    }
    const k=1-Math.exp(-4.51*dt)
    air+=((active?1:0)-air)*k
    c.wakeRange=.291*air
    c.broadside=.262*air
    spray(c.t,dt,g,touch)
    if(active&&distance>1.7){
      const best=c.flags.riverSkim
      c.hint('River skim   ·   '+score(distance)+(best?'    Best   '+score(best):''))
      return true
    }
    return false
  }
  return {stop,update}
}
