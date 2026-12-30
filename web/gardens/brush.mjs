import * as T from '../vendor/three.js'
import { west, north, scale, width, depth, spacing, margin } from './plan.mjs'

// The same branch has two scales. Its broad, broken wash pulls back into
// shadow as the bird approaches. Bent sprays rooted in the wash open out
// over the vacated area. Both use the texture sheets packed with Kadali.
const beds=new WeakMap()
const cellSize=12
export const reach=54
const riceReach=36

export function brushwork(group, material) {
  const simple=group.userData.simplePlanting
  let vertices=[], colours=[], uv=[], growth=[], indices=[]
  function brush(tile,base,tip,side,root,edge=root,arch=0,crop=null) {
    const u=tile%4, v=3-Math.floor(tile/4)
    const r=root>>16&255, g=root>>8&255, b=root&255
    const dr=(edge>>16&255)-r, dg=(edge>>8&255)-g, db=(edge&255)-b
    const dx=tip[0]-base[0], dy=tip[1]-base[1], dz=tip[2]-base[2]
    const span=Math.hypot(dx*scale,dy,dz*scale)
    const width=Math.hypot(side[0]*scale,side[1],side[2]*scale)
    if(!arch && tile>=8 && tile<12 && span>.7)arch=.12*span
    const n=simple || arch===0 ? 1 : 2
    // Small, upright blossom tips used to stay as pink sheets when the
    // bird passed them side-on. Exchange each for one curved raceme.
    const raceme=(tile===10 || tile===11 || tile>=14) && span>.26 && base[1]<7
    const detail=crop || raceme || (tile<8 && span>.56 && width>.29 && (n===2 || span>1.34))
    if(!simple && detail && crop!=='skirt'){
      const x=west(base[0]+.5*dx), z=north(base[2]+.5*dz)
      const size=crop?9:cellSize
      const i=Math.floor(x/size), j=Math.floor(z/size), key=i*1024+j+(crop?100000:0)
      if(!beds.has(group))beds.set(group,new Map())
      const cells=beds.get(group)
      if(!cells.has(key))cells.set(key,{x:(i+.5)*size,z:(j+.5)*size,
        size,range:crop?riceReach:reach,
        marks:[],radius:0,low:Infinity,high:-Infinity})
      const cell=cells.get(key)
      const padding=Math.abs(arch)+Math.abs(side[1])
      cell.low=Math.min(cell.low,base[1]-padding,tip[1]-padding)
      cell.high=Math.max(cell.high,base[1]+padding,tip[1]+padding)
      cell.radius=Math.max(cell.radius,.5*span+width)
      cell.marks.push({tile,base,dx,dy,dz,side,root,edge,arch,span,width,crop,raceme})
    }
    for(let j=0;j<=n;j++) {
      const t=j/n, h=4*t*(1-t)
      const x=base[0]+dx*t, y=base[1]+dy*t+arch*h, z=base[2]+dz*t
      for(let k=0;k<=n;k++) {
        const f=k/n, s=f*2-1, w=s*(n===1 ? 1 : .62+.29*h+.23*t)
        const i=vertices.length/3
        const curl=Math.abs(arch)*(.27+.25*h)*s*s
        vertices.push(west(x+side[0]*w),y+w*side[1]-curl,north(z+w*side[2]))
        const light=(1-.1*s*s)/255
        colours.push((r+t*dr)*light,(g+t*dg)*light,(b+t*db)*light)
        uv.push((u+.012+.976*f)/4,(v+.012+.976*t)/4)
        if(j && k) indices.push(i-n-2,i-n-1,i,i-n-2,i,i-1)
        if(simple)continue
        if(crop || raceme){
          // Collapse the entire distant mark to its planted foot. A
          // residual strip can protrude through a steep rice terrace.
          growth.push((dx*t+side[0]*w)*scale,-dy*t-side[1]*w-arch*h+curl,
            (dz*t+side[2]*w)*scale,crop?riceReach:reach)
        }else if(detail){
          // Delta in world metres. Keep the rib at the back of each spray.
          growth.push((dx*t*.25+side[0]*w*.48)*scale,
            -dy*t*.24-side[1]*w*.48-arch*h*.3+curl*.54,
            (dz*t*.25+side[2]*w*.48)*scale,reach)
        }else growth.push(0,0,0,reach)
      }
    }
  }
  function flush(name) {
    if(!indices.length)return
    const mesh=patch(name+' · gouache',material,vertices,colours,uv,growth,indices)
    mesh.userData.brush=true
    group.add(mesh)
    vertices=[]; colours=[]; uv=[]; growth=[]; indices=[]
    return mesh
  }
  return {brush,flush}
}

function patch(name,material,vertices,colours,uv,growth,indices){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  // XYZ is the displacement from the stem. W is the outer distance in metres.
  if(growth.length)geo.setAttribute('growth',new T.Float32BufferAttribute(growth,4))
  geo.setIndex(indices)
  const mesh=new T.Mesh(geo,material)
  mesh.userData.solid=false
  mesh.name=name
  return mesh
}

// Only build the fine shoots within flying distance. The seed comes from
// the plant, so a cell looks identical after leaving and returning.
function sprays(marks,material){
  const vertices=[], colours=[], uv=[], growth=[], indices=[]
  // Narrow blades share a root and lean into the prevailing wind. The
  // seed-bearing stalks bend past the vertical at their loaded tips.
  function rice(base,h,side,dark,light,ripe,rand){
    for(let m=-1;m<=1;m++){
      const step=m*.46+.25*(rand()-.5)
      const ox=west(base[0]+step*side[0]), oz=north(base[2]+step*side[2]+rand()-.5)
      const oy=base[1]-.04, angle=rand()*6.28
      function vertex(x,y,z,k,glint=1){
        vertices.push(ox+x,oy+y,oz+z)
        growth.push(x,y,z,riceReach)
        uv.push(.875,.14)
        for(const channel of [16,8,0]){
          const a=dark>>channel&255, b=light>>channel&255
          colours.push((a+k*(b-a))*glint/255)
        }
      }
      for(let j=0;j<7;j++){
        const a=angle+2.4*j, c=Math.cos(a), s=Math.sin(a)
        const r=h*(.24+rand()*.39), lift=h*(.73+.49*rand())
        const w=.011+.018*rand(), sun=.65+.35*rand()
        const lean=.07+.19*rand(), shear=.32+rand()*.8
        const fold=(j%2===0?1:-1)*(.28+.42*rand())
        for(let k=0;k<=6;k++){
          const t=k/6, f=t*t, dx=lean*t+r*f*c+.06*c, dz=r*f*s+.06*s
          const rise=lift*t*(1.61-.61*t)-f*f*r*shear*.45
          const i=vertices.length/3
          if(k===6){
            vertex(dx,rise,dz,1,sun*1.13)
            indices.push(i-2,i-1,i)
          }else{
            const spread=w*(1-.8*f), q=Math.sin(a+fold*t), b=Math.cos(a+fold*t)
            const value=.03+t*.88, light=sun*(.57+.54*t)
            vertex(dx-q*spread,rise,dz+b*spread,value,light*.94)
            vertex(dx+q*spread,rise+.009,dz-b*spread,value,light*1.19)
            if(k)indices.push(i-2,i-1,i+1,i-2,i+1,i)
          }
        }
      }
      if(ripe && m===0){
        const lean=.24+.18*rand(), lift=h*(1.04+.13*rand())
        const s=Math.sin(angle), c=Math.cos(angle)
        let previous
        for(let k=0;k<=12;k++){
          const t=k/12, x=.18*t+lean*t*t, y=lift*(1.84*t-.93*t*t)
          const z=-.17*t, r=k<7?.009:.011+.007*Math.sin(t*3.14)
          const i=vertices.length/3
          vertex(x-r,y-r*.7,z-r,t,.81)
          vertex(x+r,y+r*.7,z+r,t,1.09)
          if(k)indices.push(previous,previous+1,i+1,previous,i+1,i)
          previous=i
          if(k<7)continue
          const side=k%2?1:-1, d=.054*side
          vertex(x+.075+d*c,y-.069,z+d*s,1,1.21)
          vertex(x+.031+d*c,y-.033,z+d*s,.87,1.07)
          indices.push(i,i+3,i+2,i,i+2,i+1)
        }
      }
    }
  }
  for(const {tile,base,dx,dy,dz,side,root,edge,arch,span,width,crop,raceme} of marks){
    const flower=tile>=4
    let seed=(base[0]*21973+base[2]*16337+tile*49157+dy*4738)|0
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    if(crop){
      rice(base,dy,side,root,edge,crop==='ripe',rand)
      continue
    }
    const az=Math.atan2(dz,dx), length=Math.min(span,2.8)
    const shrub=base[1]<7
    const count=raceme ? 1 : span>1.7 && !shrub ? 5 : 3
    const dir=rand()<.5?-1:1
    for(let m=0;m<count;m++){
      const sideShoot=m>0
      const height=raceme ? 0 : sideShoot ? (m>2?.29:.37)+rand()*.12 : .4
      const flank=sideShoot ? dir*(m%2?1:-1) : 0
      const s=.066*flank
      const a=az+flank*(.52+rand()*.83)+(rand()-.5)*.41
      const ax=west(base[0]+dx*height+side[0]*s)
      const ay=base[1]+dy*height+arch*height*(1-height)*2.28+side[1]*s
      const az0=north(base[2]+dz*height+side[2]*s)
      const flowerSpike=flower && (m===0 || (m===2 && span>1.4))
      const index=m>=3 || (m===2 && width<.85) ? 14 : Math.floor(rand()*6)
      const l=raceme ? length : (sideShoot ? Math.min(width*.88,length*.55,index===14?.52:1.3) : length*.57)*(.83+.32*rand())
      const ratio=(raceme?1:.60)*length/span
      const vx=sideShoot ? -Math.cos(a)*l : -dx*scale*ratio
      const vz=sideShoot ? -Math.sin(a)*l : -dz*scale*ratio
      const vy=dy*(sideShoot?.23:ratio*.91)+l*(flowerSpike?.26+rand()*.25:rand()*.42-.16)
      const sweep=sideShoot ? .14 : .21
      const tilt=(rand()-.5)*1.45
      const w=Math.min(.65,Math.hypot(vx,vy,vz)*.5)*(.86+rand()*.33)
      const warm=flowerSpike ? edge : (flower ? 0x89ad63 : edge)
      const deep=flowerSpike ? root : (flower ? 0x194534 : root)
      if(flowerSpike){
        // A stalk and several cupped florets. The widest card used to
        // stretch its whole inflorescence between the outermost buds.
        const azimuth=a+.38*(rand()-.5)
        const lean=raceme?.91:sideShoot?.43:.64
        const lift=raceme ? dy*.94 : Math.max(.18*l,vy*.66)+.12*l
        const radius=Math.min(.165,(raceme?.22:.168)*l)*(.84+.26*rand())
        const stalkWidth=Math.min(.012,.018*l)
        const arc=t=>.35*l*t*(1-t)
        const stem=t=>[vx*t*lean+Math.sin(a)*arc(t),lift*t+arc(t),vz*lean*t-Math.cos(a)*arc(t)]
        function point([x,y,z],s,t,k,scale){
          vertices.push(ax+x,ay+y,az0+z)
          growth.push(x,y,z,reach)
          uv.push(s,t)
          const weight=.19+.76*k
          for(const channel of [16,8,0]){
            const lo=deep>>channel&255, hi=warm>>channel&255
            colours.push((lo+weight*(hi-lo))*scale/255)
          }
        }
        for(let f=0;f<=4;f++){
          const [x,y,z]=stem(f/4)
          const i=vertices.length/3
          for(let k=0;k<3;k++){
            const phi=azimuth+2*Math.PI*k/3
            const u=x+Math.cos(phi)*stalkWidth, v=z+Math.sin(phi)*stalkWidth
            vertices.push(ax+u,ay+y,az0+v)
            growth.push(u,y,v,reach)
            colours.push(.18+.04*k,.26+.05*k,.104)
            uv.push(.875,.14)
            const p=i+k, q=i+(k+1)%3
            if(f)indices.push(p-3,q-3,q,p-3,q,p)
          }
        }
        for(let k=0;k<(raceme?5:sideShoot?2:4);k++){
          const [x,y,z]=stem(1-(raceme?.082:.13)*k)
          const phi=a+2.4*k+rand()*.28, tilt=k===0 ? 1.14 : .24+.67*rand()
          const c=Math.cos(phi),s=Math.sin(phi), v=Math.cos(tilt), h=Math.sin(tilt)
          const r=radius*(k===0?.9:.68+.39*rand())
          const i=vertices.length/3, u=.125+.25*(k%2)
          const opening=.78+.23*rand()
          const tint=1-k*.17
          point([x,y,z],u,.125,tint,.92)
          for(let q=0;q<8;q++){
            const angle=q*Math.PI/4
            const e=Math.cos(angle), f=Math.sin(angle)
            const curl=(.28+.24*(q%2)+.16*rand())/opening
            const push=r*(curl*v-f*h)
            point([x+push*c-s*e*r,y+r*(curl*h+f*v),z+push*s+c*e*r],
              u+e*.121,.125+f*.121,tint,1.13+f*.16)
            indices.push(i,i+q+1,i+(q+1)%8+1)
          }
          // A tiny cone of saffron anthers brings a warm centre forward
          // even when the corolla turns away from the flight camera.
          const crown=vertices.length/3
          for(let j=0;j<5;j++){
            const a=j*Math.PI/2, o=j===4?.48:.07
            const dx=j===4?0:Math.sin(a)*.18, dy=j===4?0:Math.cos(a)*.18
            const reachOut=o*v-dy*h
            const X=x+r*(reachOut*c-dx*s),Y=y+r*(o*h+dy*v),Z=z+r*(reachOut*s+dx*c)
            vertices.push(ax+X,ay+Y,az0+Z)
            growth.push(X,Y,Z,reach)
            uv.push(.875,.14)
            colours.push(1,j===4?.95:.54,j===4?.38:.07)
            if(j<4)indices.push(crown+j,crown+(j+1)%4,crown+4)
          }
        }
        continue
      }
      // A pair of simple folded blades returns across the stem. Keep the
      // pressed, compound spray on the leader, where it reads as a group.
      if(shrub && sideShoot){
        for(let leaf=0;leaf<2;leaf++){
          const turn=a-(leaf?.76:-.17)*flank
          const c=Math.cos(turn), s=Math.sin(turn)
          const size=l*(leaf?.69:.99), across=size*(.25+.091*rand())
          const arc=size*(leaf?.25:.17), twist=rand()-.5
          const rise=vy*(leaf?.55:.73)+size*(.18-.39*leaf)
          for(let j=0;j<=4;j++){
            const t=j*.25, bend=4*t*(1-t)
            for(let k=-1;k<=1;k++){
              const i=vertices.length/3
              const off=k*across*(.84+.16*bend)+size*.126*bend*dir
              const x=-size*t*c+s*off, z=-size*t*s-c*off
              const y=rise*t+arc*bend+off*twist*t-Math.abs(k)*across*.35*bend
              vertices.push(ax+x,ay+y,az0+z)
              growth.push(x,y,z,reach)
              const value=.17+.84*t+.13*bend
              const fold=(leaf?.9:1.05)*(k===flank?.76:1.12)
              for(const shift of [16,8,0]){
                const lo=deep>>shift&255, hi=warm>>shift&255
                colours.push((lo+(hi-lo)*value)*fold/255)
              }
              uv.push(.625+k*.122,.002+.246*t)
              if(j && k>-1)indices.push(i-4,i-3,i,i-4,i,i-1)
            }
          }
        }
        continue
      }
      for(let j=0;j<=3;j++){
        const t=j/3, bend=t*(1-t)*4
        const sway=bend*l*.074*dir
        const colour=.36+.63*t
        const tone=channel=>(((deep>>channel)&255)*(1-colour)+((warm>>channel)&255)*colour)/255
        const r=tone(16),g=tone(8),b=tone(0)
        for(let k=-1;k<=1;k++){
          const lateral=k*w*(.76+.24*bend), i=vertices.length/3
          const off=lateral*Math.cos(tilt)+sway
          const x=t*vx+Math.sin(a)*off
          const y=t*vy+sweep*bend*l+lateral*Math.sin(tilt)-Math.abs(lateral)*.24
          const z=t*vz-Math.cos(a)*off
          vertices.push(ax+x,ay+y,az0+z)
          growth.push(x,y,z,reach)
          const rim=k===0 ? 1 : .89
          colours.push(r*rim,g*rim,b*rim)
          uv.push((index%4+.5+.491*k)/4,(3-Math.floor(index/4)+.009+.982*t)/4)
          if(j && k>-1)indices.push(i-4,i-3,i,i-4,i,i-1)
        }
      }
    }
  }
  return patch('Close leaves and blossom',material,vertices,colours,uv,growth,indices)
}

// The sun map catches ground shadows cast by tall trees. At shrub height,
// paint a softer pool directly below each spreading leaf mass. Reuse the
// planting coordinates so moving a bed also moves its contact shadow.
export function rootShade(group,height){
  const w=width/spacing, h=depth/spacing, field=new Uint8Array(w*h)
  for(const {marks} of beds.get(group)?.values() || []){
    for(const {base,dx,dz,width:breadth,span,crop,raceme} of marks){
      if(crop || raceme)continue
      const ground=height(west(base[0]),north(base[2]))
      if(ground<.04 || base[1]>ground+1.1)continue
      const x=(base[0]+.28*dx+margin)/spacing-.5
      const z=(base[2]+.28*dz+margin)/spacing-.5
      const r=Math.min(5.4,.45+.86*breadth+.52*span)/(spacing*scale)
      for(let j=Math.max(0,Math.ceil(z-r));j<=Math.min(h-1,z+r);j++){
        for(let i=Math.max(0,Math.ceil(x-r));i<=Math.min(w-1,x+r);i++){
          const k=j*w+i, t=1-((i-x)**2+(j-z)**2)/(r*r)
          if(t>0)field[k]=Math.max(field[k],Math.round(255*t*t*(3-2*t)))
        }
      }
    }
  }
  const wash=new T.DataTexture(field,w,h,T.RedFormat)
  wash.minFilter=wash.magFilter=T.LinearFilter
  wash.needsUpdate=true
  return wash
}

// Allow a full second of lead at boost speed. Build what is already in
// view on a jump, then use spare frames for the nearest unexposed cells.
export function closePlanting(group,material){
  const cells=Array.from(beds.get(group)?.values() || [])
  function open(cell,visible){
    cell.mesh=sprays(cell.marks,material)
    cell.mesh.visible=visible
    group.add(cell.mesh)
  }
  const reserved=new Set()
  function distance(cell,eye){
    const dx=Math.max(0,Math.abs(cell.x-eye.x)-cell.size*.5-cell.radius)
    const dz=Math.max(0,Math.abs(cell.z-eye.z)-cell.size*.5-cell.radius)
    const dy=Math.max(0,cell.low-eye.y,eye.y-cell.high)
    return Math.hypot(dx,dy,dz)-cell.range
  }
  function update(eye,aerial){
    let next, lead=12
    for(const cell of cells){
      const gap=distance(cell,eye)
      if(cell.mesh){
        cell.mesh.visible=!aerial && gap<1
        if(gap>22&&!reserved.has(cell)){
          group.remove(cell.mesh)
          cell.mesh.geometry.dispose()
          cell.mesh=null
        }
      }else if(!aerial && gap<1){
        open(cell,true)
      }else if(!aerial && gap<lead){
        next=cell
        lead=gap
      }
    }
    if(next)open(next,false)
  }
  update.reserve=eye=>{
    reserved.clear()
    if(!eye)return
    for(const cell of cells)if(distance(cell,eye)<2)reserved.add(cell)
    const pending=reserved.values()
    return ()=>{
      for(let item=pending.next();!item.done;item=pending.next()){
        if(item.value.mesh)continue
        open(item.value,false)
        return true
      }
      return false
    }
  }
  return update
}
