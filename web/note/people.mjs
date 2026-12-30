// Character collisions follow the staging marks and the same crouch and
// lean as the rig. They are independent of the displayed costume or GLB.
const {min,max,abs,sin,cos}=Math

// The gardener keeps her old patrol in Free Flight. Both casts use
// these same dimensions while she bends, walks or rises to whistle.
export function measure(shape,p,yaw,action,amount,blocking){
  const h=shape.child?.704:shape.keeper?1.059:1
  const crouch=action==='kneel'?amount:0
  const lean=(blocking?.lean??0)+.34*crouch+.21*Number(action==='work')
  shape.x=p.x;shape.y=p.y;shape.z=p.z
  shape.head=(1.674+(shape.keeper?.095:0)-.442*crouch-.36*Number(action==='sit')-(blocking?.sink??0))*h
  shape.scale=h
  const nose=(.06*crouch+.69*sin(lean))*h
  shape.dx=nose*sin(yaw)
  shape.dz=nose*cos(yaw)
}

export function touchesPerson(a,g,x,y,z,r=.068,camera=false){
  if(a.figure.visible===false||abs(x-a.x)>r+.65||abs(z-a.z)>r+.65)return false
  const u=y-a.y
  if(u< -r||u>a.head+r)return false
  const t=min(1,max(0,(u-.83*a.scale)/.64))
  const cx=a.x+t*a.dx,cz=a.z+t*a.dz
  const width=u>a.head-.327*a.scale?.153:a.woman&&u<.87?.245:.211
  const size=width*a.scale+r
  const d=(x-cx)**2+(z-cz)**2
  if(d>=size*size)return false
  // A moving actor can step toward a hovering bird. Always let Pip
  // climb or move back out. The camera also needs an exit tangent.
  const now=(g.x-cx)**2+(g.z-cz)**2
  return !(now<size*size&&d>=now&&(y>g.y||d>now||camera))
}

// A follower is offset to one side of Pip. Deflect the inside wing
// along a shoulder or a fold of cloth even if Pip's own line is clear.
function skirt(a,point,from,r){
  if(!a.figure.visible||abs(point.x-a.x)>.81||abs(point.z-a.z)>.81)return
  const u=point.y-a.y
  if(u< -r||u>a.head+r)return
  const t=min(1,max(0,(u-.83*a.scale)/.64))
  const x=a.x+t*a.dx,z=a.z+t*a.dz
  const crown=max(0,u-a.head,-u)/r
  const radius=((a.woman?.248:.222)*a.scale+r)*(1-crown*crown)
  const dx=point.x-x,dz=point.z-z,d=Math.hypot(dx,dz)
  const margin=.064
  if(d>=radius+margin)return
  // Ease onto the tangent over one wingspan. Limit the change of
  // side when a long frame takes the goal past the centre line.
  const vx=from.x-x,vz=from.z-z
  const turn=Math.atan2(vx*dz-vz*dx,vx*dx+vz*dz)
  const angle=Math.atan2(vz,vx)+max(-.83,min(.83,turn))
  const soft=max(0,d-radius+margin)
  const reach=radius+soft*soft/(4*margin)
  point.x=x+Math.cos(angle)*reach
  point.z=z+Math.sin(angle)*reach
}

export function people(c){
  const place=c.actor
  const cast=new Map()
  c.skirtPeople=(point,from,r=.096)=>{
    for(const a of cast.values())skirt(a,point,from,r)
  }
  const marks=new Float32Array(8)
  // Keep the fine brush on both faces of a two-shot. At the market the
  // nearest pair can change from one stall to the next.
  c.portraitsAt=p=>{
    let first=Infinity,second=Infinity
    marks.fill(0)
    for(const a of cast.values()){
      if(!a.figure.visible)continue
      const head=a.y+a.head-.213*a.scale
      const d=(p.x-a.x-a.dx)**2+(p.z-a.z-a.dz)**2+(p.y-head)**2
      if(d>64||d>=second)continue
      const i=d<first?0:4
      if(!i){
        marks.copyWithin(4,0,4)
        second=first
        first=d
      }else second=d
      marks[i]=a.x+a.dx
      marks[i+1]=head-1.46*a.scale
      marks[i+2]=a.z+a.dz
      marks[i+3]=a.scale
    }
    return marks
  }
  c.actor=(name,p,yaw=0,action='idle',amount=1,blocking)=>{
    const figure=place(name,p,yaw,action,amount,blocking)
    if(!figure)return figure
    let shape=cast.get(name)
    if(!shape){
      shape={figure,child:name==='Child',woman:name==='Gardener',keeper:name==='Keeper'}
      cast.set(name,shape)
    }
    measure(shape,p,yaw,action,amount,blocking)
    return figure
  }
  return (x,y,z,r,camera)=>{
    for(const a of cast.values())if(touchesPerson(a,c.g,x,y,z,r,camera))return true
    return false
  }
}
