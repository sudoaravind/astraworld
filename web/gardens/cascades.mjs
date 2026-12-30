import { Float32BufferAttribute, Vector3 } from '../vendor/three.js'
import { masonry } from './build.mjs'
import { ravinePlants } from './blossoms.mjs'
import { west, north, scale } from './plan.mjs'

// Centre of each cross section on the plan, elevation in metres and
// half-width in pixels. Closely spaced sections mark the lips of falls.
const spring = [
  [643,409,4.27,4],[652,415,4.13,5],[656,418,3.46,5.6],
  [664,421,3.42,7],[677,425,3.32,5],[690,431,3.23,6.5],
  [702,436,3.15,4.7],[707,438,2.54,5.5],[715,442,2.52,6.2],
  [720,447,2.48,5],[721,453,2.45,4.4],[716,459,2.42,5.6],
  [707,465,2.39,5.2],[705,470,2.36,3.8],[708,475,2.32,4.7],
  [716,480,2.26,6],[726,485,2.19,5.6],[737,490,2.11,7.2],
  [747,496,2.05,6],[753,502,2.01,7],[755,508,1.97,6.7],[755,514,0,7.3],
]
const ravine = [
  [174,135,13.2,5],[181,141,12.9,5.8],[187,146,10.6,8.9],
  [193,150,10.4,10],[197,154,10.2,7.3],[202,159,7.43,11.8],
  [210,164,7.18,10.4],[216,170,6.85,6.2],[221,177,4.54,10.3],
  [229,181,4.27,11],[234,185,4.1,8.1],[238,191,2.15,12],
  [245,195,1.83,9.6],[250,203,0,10.8],
]

const { sin, cos, hypot, PI, round, min } = Math
const mix = (a,b,t) => a+(b-a)*t
const clamp = t=>Math.max(0,min(1,t))
const granite = [0x976155,0xba7950,0x79575c,0xc98653,0x816359]
const moss = [0x317055,0x5b8144,0x96a43d,0xc2ad45]
const foam = [.46,.76,.98,.59]

// Slant the openings in the canopy across the stream. Adjacent stones
// share a pool of light, with only their upstream bevels catching gold.
const sunlight=(x,z)=>clamp(.29+.57*sin(.113*x+.079*z)+.32*sin(.29*z-.13*x))

function wash(a,b,t) {
  const channel=n=>round(mix(a>>n&255,b>>n&255,t))
  return channel(16)<<16 | channel(8)<<8 | channel(0)
}

// Masonry emits one copy per face. Share normals across the copies of
// each rim and waterline vertex so lighting wraps around their curves.
function smooth({geometry},facet=0) {
  geometry.computeVertexNormals()
  const {position,normal}=geometry.attributes
  const sums=new Map(), normals=[]
  for(let i=0;i<position.count;i++){
    const x=round(position.getX(i)*1000),y=round(position.getY(i)*1000),z=round(position.getZ(i)*1000)
    const key=(x*32768+y)*262144+z
    let n=sums.get(key)
    if(!n)sums.set(key,n=[0,0,0])
    n[0]+=normal.getX(i)
    n[1]+=normal.getY(i)
    n[2]+=normal.getZ(i)
    normals.push(n)
  }
  // Masonry fans each painted face out from one corner. Keep a little
  // of its plane in the light, without drawing the diagonal of each quad.
  for(let i=0;i<position.count;){
    let end=i+3
    let u=normal.getX(i),v=normal.getY(i),w=normal.getZ(i)
    while(facet && normals[end]===normals[i]){
      if(u*normal.getX(end)+v*normal.getY(end)+w*normal.getZ(end)<.5)break
      u+=normal.getX(end)
      v+=normal.getY(end)
      w+=normal.getZ(end)
      end+=3
    }
    const span=hypot(u,v,w)||1
    for(;i<end;i++){
      const [x,y,z]=normals[i], length=hypot(x,y,z)||1
      const f=facet && x*u+y*v+z*w<0 ? 1 : facet
      normal.setXYZ(i,mix(x/length,u/span,f),mix(y/length,v/span,f),mix(z/length,w/span,f))
    }
  }
  if(facet)geometry.normalizeNormals()
}

// A drop can curl back across itself. Use the topmost projected triangle,
// including the rolling crest, but ignore the painted foam on the river.
export function cascadeSurfaces(streams) {
  return {
    water:projectHeight(streams.map(s=>s.mesh)),
    bank:projectHeight(streams.flatMap(s=>[s.shelves,s.patches])),
  }
}

function projectHeight(meshes) {
  const cells=new Map()
  const bin=n=>Math.floor(n*2)
  const key=(i,j)=>i*4096+j
  for(const mesh of meshes){
    const {position,channel}=mesh.geometry.attributes
    for(let k=0;k<position.count;k+=3){
      if(channel && !channel.getY(k))continue
      const x=position.getX(k),z=position.getZ(k),y=position.getY(k)
      const bx=position.getX(k+1),bz=position.getZ(k+1)
      const cx=position.getX(k+2),cz=position.getZ(k+2)
      const dx=bx-x,dz=bz-z,ex=cx-x,ez=cz-z
      const area=dx*ez-dz*ex
      if(!area)continue
      const face={x,z,y,dx,dz,ex,ez,area,dy:position.getY(k+1)-y,ey:position.getY(k+2)-y}
      for(let i=bin(min(x,bx,cx));i<=bin(Math.max(x,bx,cx));i++){
        for(let j=bin(min(z,bz,cz));j<=bin(Math.max(z,bz,cz));j++){
          const id=key(i,j)
          if(!cells.has(id))cells.set(id,[])
          cells.get(id).push(face)
        }
      }
    }
  }
  return (x,z)=>{
    const faces=cells.get(key(bin(x),bin(z)))
    let top=0
    if(faces)for(const f of faces){
      const a=x-f.x,b=z-f.z
      const u=(a*f.ez-b*f.ex)/f.area,v=(f.dx*b-f.dz*a)/f.area
      if(u>=-1e-8 && v>=-1e-8 && u+v<=1+1e-8)top=Math.max(top,f.y+u*f.dy+v*f.ey)
    }
    return top
  }
}

export default function cascades(group,material,height) {
  const ledges=[]
  const soil=(x,z)=>height(west(x),north(z))
  const rock=masonry(group,material), detail=masonry(group,material), water=masonry(group,material)
  let seed=1248
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=colors=>colors[Math.floor(colors.length*rand())]

  const paint=(batch,...points)=>batch.gradient(points.map(p=>p[3]),...points)

  // The long axis of a bank stone follows the current. Let the moss
  // spill over its downstream shoulder and tuck back against the rock.
  function cushion(peak,rim,r,phase,crown,light) {
    const lobes=Array.from({length:3},()=>[rand(),pick([0xffd765,0xd8c64b,0x96b744,0x72ae58])])
    const start=round(-1.7+1.45*sin(phase))+rim.length
    const steps=r>6.5?11:r>5?9:4
    const between=(a,b,t,h,color)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)+h,mix(a[2],b[2],t),color]
    let last
    for(let j=0;j<=steps;j++){
      const f=j*(r>5?2.82:2.15)/steps, i=start+Math.floor(f)
      const a=rim[i%rim.length], b=rim[(i+1)%rim.length]
      const edge=k=>between(a.at(k),b.at(k),f%1,0)
      const cap=edge(-1), shoulder=edge(-2)
      const [reach,sun]=lobes[Math.floor(j*3/(steps+1))]
      const swell=sin(PI*j/steps), lobe=.5+.5*cos(5.7*PI*j/steps+phase)
      const h=r*swell*(.018+.019*reach+.013*lobe)
      const roll=between(peak,shoulder,.86+swell*(.18+.09*lobe),h*.53,
        wash(0x185451,sun,.09*lobe+(.28+.53*lobe)*light))
      const tail=min(r,2.5*peak[1])*swell*(.023+(.037+.069*reach)*lobe)
      const fold=[
        between(peak,cap,.73-(.32+.24*lobe)*swell,-.017*r,0x174342),
        between(peak,cap,.91+.12*lobe,h,wash(crown,sun,.81*light)),
        roll,
        between(cap,roll,1.02+.17*lobe,-tail-.012*r,wash(0x104453,0x62913b,lobe*light)),
        between(peak,roll,.82,-tail-.035*r,0x102b40),
      ]
      if(last)for(let k=0;k<fold.length;k++){
        const n=(k+1)%fold.length
        paint(detail,last[k],fold[k],fold[n],last[n])
      }
      if(j===0)paint(detail,...fold)
      if(j===steps)paint(detail,...fold.reverse())
      last=fold
    }
  }

  // The projecting lip breaks away on one side of a slab. A recessed
  // seam runs into the shadow below it, above the darker wet foot.
  function stone(x,z,y,r,depth,angle,span=r) {
    const size=r>5?10:r>3?8:6
    const c=cos(angle),s=sin(angle),aspect=.62+rand()*.32
    const light=sunlight(x,z)
    const lichen=rand()<.57, sand=pick(granite)
    const crown=wash(lichen?0x205653:0x34455e,lichen?pick(moss):sand,light)
    const phase=rand()*2*PI
    const tilt=.03+rand()*.042
    const peak=[x-r*.13,y,z-r*.07,crown]
    if(r>3.2)ledges.push([peak,span])
    let foot=min(soil(x,z)-r*.22,y-depth,y-.4*r)
    const rim=Array.from({length:size},(_,j)=>{
      const a=(j+rand()*.48)*PI*2/size
      const radius=span*(.93+.09*sin(3*a+phase)-.061*cos(4*a-phase))
      const dx=cos(a)*radius, dz=sin(a)*radius*aspect
      const split=.5+.5*cos(2*a+phase)
      const patina=.5+.45*cos(a*3+phase)
      const glint=light*clamp(.51-.64*cos(a+angle)-.77*sin(a+angle))
      const bevel=wash(0x293552,sand,glint*(.27+.71*patina))
      const cap=wash(crown,0xffca76,glint*(.06+.37*split))
      const cut=wash(0x335366,0xffb562,glint*(.38+.62*split))
      const profile=r>5 ? [
        [1.09,0,0x213d42],
        ...(r>6.5?[[1+.12*patina,.225,wash(0x19344b,sand,.61*split*glint)]]:[]),
        [.96-.17*split,.197,wash(0x233843,bevel,.3*patina)],
        [1.02+.061*split,.147,bevel],[.89+.069*split,.068,cut],[.67,.024,cap],
      ] : [[1.12,0,0x213d42],[1.01,.152,bevel],[.71,.036,cap]]
      return profile.map(([f,h,tint],k)=>{
        const u=mix(peak[0],x+c*dx-s*dz,f),v=mix(peak[2],z+s*dx+c*dz,f)
        if(!k)foot=min(foot,soil(u,v)-.18)
        const level=y-min(r,.8+4.6*y)*h*(1+tilt*6*cos(a)+.15*sin(4*a+phase))
        return [u,level,v,tint]
      })
    })
    for(const side of rim)side[0][1]=foot
    for(let j=0;j<size;j++){
      const a=rim[j],b=rim[(j+1)%size]
      for(let k=1;k<a.length;k++){
        paint(rock,a[k-1],a[k],b[k],b[k-1])
      }
      paint(rock,b.at(-1),a.at(-1),peak)
      rock.face(0x243940,[x,foot,z],a[0],b[0])
    }
    if(lichen && r>=3)cushion(peak,rim,r,phase,crown,light)
  }

  // A broken plate, two chips and a smaller splinter along the same
  // fault. Sink all four through the local beach or the raised rill.
  function rubble(x,z,r,angle,level=0) {
    const c=cos(angle),s=sin(angle)
    for(const [along,across,size,turn] of [[0,0,1,0],[1.09,.24,.61,.35],[-.72,.56,.48,-.47],[1.78,-.13,.29,-.23]]){
      const u=x+r*(c*along-s*across),v=z+r*(s*along+c*across)
      const base=Math.max(soil(u,v),level), w=r*size
      const crown=[u-.22*c*w,base+.17*w,v-.22*s*w,0xbc996e]
      const top=[],low=[]
      for(let j=0;j<5;j++){
        const a=2*PI*j/5+turn
        const dx=w*(cos(a)+.17*sin(2*a+angle)), dz=w*.66*sin(a)
        const p=u+c*dx-s*dz,q=v+s*dx+c*dz
        const cut=.5+.45*cos(a+.7*angle)
        low.push([p,min(base-.24-.13*w,Math.max(level,soil(p,q))-.08),q,0x203640])
        top.push([mix(u,p,.78),base+w*(.035+.107*cut),mix(v,q,.78),wash(0x504856,0xac8965,cut)])
      }
      for(let j=0;j<5;j++){
        const n=(j+1)%5
        paint(detail,low[j],top[j],top[n],low[n])
        paint(detail,top[n],top[j],crown)
      }
      paint(detail,...low)
    }
  }

  // Cross sections carry distance across and along the current, foam
  // coverage and local depth in metres. A zero depth marks foam floating
  // on an existing surface, including the river beyond the last drop.
  const uv=[],channel=[]
  // The lowland water is a background pass. Its foam needs only enough
  // height to clear the waterline and keep overlapping strokes in order.
  const foamHeight=i=>.0003+i*.00002
  const clearance=.0025
  function wet(...p) {
    // The bank capture sees the curtain in front of the dark ledge.
    // This tint is only for its reflection in the pool below.
    water.gradient(p.map(q=>wash(wash(0x40d7c5,0x123e5e,q[6]??.38),0xd4fff0,q[5])),...p)
    for(let i=2;i<p.length;i++){
      for(const q of [p[0],p[i-1],p[i]]){
        uv.push(q[3],q[4])
        channel.push(q[5],q[6]??0)
      }
    }
  }

  function stroke(n,at) {
    let left=at(0,-1),right=at(0,1)
    for(let j=1;j<=n;j++){
      const next=at(j/n,-1),edge=at(j/n,1)
      wet(left,right,edge,next)
      left=next
      right=edge
    }
  }

  // On a twisted span a straight brush mark can either cut through the
  // sheet or hover above it. Measure the bend across the shared diagonal.
  // On the sharpest folds put both edges of the mark on that diagonal.
  function trace(path,ink) {
    const point=([x,y,z])=>new Vector3(x*scale,y,z*scale)
    const sections=[path[0]]
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i]
      const p=point(a.p),q=point(a.q),u=point(b.p),v=point(b.q)
      const n=v.clone().sub(p).cross(u.clone().sub(q)).normalize()
      const bend=.25*n.dot(q.sub(p).add(u).sub(v))
      a.normal.add(n)
      b.normal.add(n)
      if(Math.abs(bend)>.0095){
        const cut=a.edge.map((f,j)=>f/(1+f-b.edge[j]))
        sections.push({p:a.p,q:b.q,edge:cut,normal:n,lift:clearance,
          paint:mix(a.paint,b.paint,(cut[0]+cut[1])*.5)})
      }else if(bend<0){
        a.lift=Math.max(a.lift,clearance-bend)
        b.lift=Math.max(b.lift,clearance-bend)
      }
      sections.push(b)
    }
    for(const row of sections)row.normal.setLength(row.lift)
    stroke(sections.length-1,(t,f)=>{
      const {p,q,edge,normal,paint}=sections[round(t*(sections.length-1))]
      const s=edge[f<0?0:1]
      return [mix(p[0],q[0],s)+normal.x/scale,mix(p[1],q[1],s)+normal.y,
        mix(p[2],q[2],s)+normal.z/scale,mix(p[3],q[3],s),mix(p[4],q[4],s),
        ink*paint]
    })
  }

  // Carry the eddy paint on the triangles of the receiving pool. Its
  // height and moving grain both follow the current around a bend.
  function settle(p,rows) {
    function project(a,b,c) {
      const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2]
      const x=p[0]-a[0],z=p[2]-a[2],area=dx*ez-dz*ex
      if(!area)return false
      const u=(x*ez-z*ex)/area,v=(dx*z-dz*x)/area
      if(u<0 || v<0 || u+v>1)return false
      for(const k of [1,3,4])p[k]=a[k]*(1-u-v)+b[k]*u+c[k]*v
      return true
    }
    for(let k=1;k<rows.length;k++){
      const a=rows[k-1],b=rows[k]
      for(let j=1;j<a.length;j++){
        if(project(a[j-1],a[j],b[j]) || project(a[j-1],b[j],b[j-1]))return
      }
    }
  }

  function splash({x,z,y,w,c,s,length},drop,next,eddies) {
    const slope=next?(next.y-y)/hypot(next.x-x,next.z-z):0
    const at=(side,run,rise,froth,depth)=>[x+c*run-s*side,y+rise+slope*run,z+s*run+c*side,side*scale,length+run*scale,froth,depth]

    // One low rolling crest under each fall. Thin pale threads curl away
    // across the darker skirt where the white water settles to jade.
    const froth=[.44,.94,1,.68,.02]
    const heights=[.025,.115,.104,.049,.015]
    const runs=[-.5,.12,.48,1.18,2.36]
    let prev
    for(let j=0;j<=32;j++){
      const f=j/16-1
      const curl=sin(f*11+y+sin(f*4))+.41*sin(f*18)
      const edge=1-f**4
      const row=runs.map((d,k)=>{
        const swell=heights[k]*Math.sqrt(drop)*(.9+.3*curl)*edge
        const plume=clamp(.76+.26*curl+.12*cos(23*f-y))
        return at(w*f*(.83+.063*k),d*(.91+.28*curl)*(.5+.5*edge),swell+.009,
          froth[k]*edge*plume,.57-.4*plume)
      })
      if(prev)for(let k=1;k<row.length;k++)wet(prev[k-1],row[k-1],row[k],prev[k])
      prev=row
    }
    for(let i=0;i<(next?10:23);i++){
      const d=.66+rand()*(next?3.2:10),start=rand()*2.14-1.44,span=.31+rand()*.75
      const breadth=.09+rand()**2*.42, strength=pick(foam)
      const radius=next?min(w*.58+d,w*.91):w*.58+d
      const curl=(t,f,rows)=>{
        const a=start+span*t
        const brush=.02+sin(PI*t)*(.82+.15*cos(7*t+i))
        const run=d*cos(a)*(.94+.18*sin(a*3+y))+.61*t
        const p=at(radius*sin(a),run-f*breadth*brush,0,strength*.94*brush)
        if(rows)settle(p,rows)
        p[1]+=rows ? .005+i*.00016 : foamHeight(i)
        return p
      }
      if(next)eddies.push(curl)
      else stroke(5,curl)
    }
  }

  // Carry one closed section through pools and drops alike. The bed
  // recedes behind each curtain, leaving a bevel on the underside.
  function ledge(row,c,s,arc) {
    function bank([x,y,z],sign) {
      const du=-s*sign, dv=c*sign
      const seam=.5+.5*sin(x*.64+z*.48+sign)
      const lip=1+.37*seam
      const u=x-c*arc, v=z-s*arc, h=y-.17-.35*arc
      const toe=min(h-.86,soil(x+du*4,z+dv*4)-.21)
      return [
        [u,h,v,0x20415a],
        [x,y,z,0x30474d],
        [x+du*lip,y+.1+.09*seam,z+dv*lip,0x5d655c],
        [x+du*4,toe,z+dv*4,0x273d40],
        [u-du*(.46+seam),h-.28-.24*seam,v-dv*(.46+seam),0x29374a],
      ]
    }
    return [...bank(row[0],-1).reverse(),...bank(row.at(-1),1)]
  }

  function seal(section) {
    paint(rock,section[4],...section.slice(0,4))
    paint(rock,section[0],section[4],section[5],section[9])
    paint(rock,...section.slice(5))
  }

  function fall(name,course) {
    ledges.length=0
    let length=0
    const banks=course.map(([x,z,y,w],i)=>{
      const [px,pz,py]=course[Math.max(0,i-1)]
      const [nx,nz]=course[Math.min(course.length-1,i+1)]
      const a=Math.atan2(nz-pz,nx-px)
      length+=hypot((x-px)*scale,(z-pz)*scale,y-py)
      return {x,z,y,w,c:cos(a),s:sin(a),length}
    })
    const head=banks[0]
    const eddies=[]
    let shelf
    stone(head.x-5*head.c,head.z-5*head.s,head.y+1.8,9,4,1.8)
    for(const [i,b] of banks.entries()){
      const {x,z,y,w,c,s}=b
      for(const sign of [-1,1]){
        const r=course===ravine ? 2.8+rand()*6.5 : 3.6+rand()*5
        const side=sign*(w+.43*r),u=x-s*side,v=z+c*side
        const top=Math.max(y,soil(u,v))+.22+rand()*.19*r
        // Limit the projecting rim at narrow turns in the spring.
        stone(u,v,top,r,3,Math.atan2(s,c)+rand()-.5,min(r,1.16*w))
        const dx=u-s*sign*r*.78,dz=v+c*sign*r*.78
        stone(dx,dz,mix(soil(dx,dz),top,.4)+.23,r*.78,2,rand()*PI)
        if(i%3===0)stone(x-s*sign*w*.81,z+c*sign*w*.81,y+.22,2.1,1,rand()*PI)
      }
      if(!i)continue
      const a=banks[i-1],drop=a.y-y, rapid=drop>.48
      const large=drop>1.4
      const segments=rapid?(large?10:7):3, width=rapid?(large?24:16):8
      const below=i>=2 && course[i-2][2]-a.y>.48
      const above=course[i+1] && y-course[i+1][2]>.48
      const bed=(t,f)=>{
        const run=mix(a.length,b.length,t)
        const arc=rapid?sin(PI*t):0
        const travel=t+arc*.185
        const flare=course===ravine ? .11*sin(y+f*2.7) : -.082
        const side=mix(a.w,w,travel)*f*(1+flare*arc)
        const tangent=mix(a.c,c,travel), normal=mix(a.s,s,travel)
        // The finer mesh of the falls meets the eight pool spans exactly.
        const edge=Math.floor(f*4)*.25
        const swell=q=>(.84*sin(4*q+run*.38)+.24*sin(8*q-run*.38))*(1-q*q)
        const ripple=mix(swell(edge),swell(edge+.25),(f-edge)*4)
        const flute=cos(f*10+b.length*.3+.89*sin(4*f+y))+.36*cos(f*19-a.length)
        const impact=rapid?t**4:below?(1-t)**4:0
        const bow=ripple*(1-impact)+arc*(.61*flute+.35*sin(5*f+y))
        const u=mix(a.x,x,travel)-side*normal+bow*tangent
        const v=mix(a.z,z,travel)+side*tangent+bow*normal
        const h=a.y-drop*(rapid?t*t:t)+sin(t*PI)*sin(f*12+run)*.012
        // Bend the painted bands and the moving grain together. The
        // sideways sweep dies away at both seams with the flat pools.
        const sweep=arc*(1-f*f)*(.13*sin(b.length*.63)-.15*f)
        const across=side*scale+sweep*w*scale
        let depth=.68-.39*f*f, froth=0
        const lip=.32*(1-f**4), foot=.46*(1-f**4)
        if(rapid){
          // Broad turquoise tongues split into narrower pale tips,
          // separated by deep, nearly clear folds of the curtain.
          const lane=f+sweep
          const fold=cos(9.7*lane+b.length*.3+.83*sin(4*lane+y))
          const tip=cos(21*lane-a.length+t*1.7)
          const silk=clamp(.52+.49*fold+.19*tip)
          const ribbon=(.06+.77*silk+.14*arc)*(1-f**6)
          froth=mix(mix(lip,foot,t),ribbon,min(1,arc*2.2))
          depth=mix(depth,.84-.72*silk,arc)
        }else{
          if(below)froth+=foot*(1-t)**3
          if(above)froth+=lip*t**3
        }
        return [u,h,v,across,run,froth,depth]
      }
      const rows=Array.from({length:segments+1},(_,k)=>
        Array.from({length:width+1},(_,j)=>bed(k/segments,2*j/width-1)))
      for(let k=1;k<=segments;k++){
        const prev=rows[k-1],row=rows[k]
        for(let j=1;j<=width;j++)wet(prev[j-1],prev[j],row[j],row[j-1])
      }
      // Lay the foam down last, including when distant depths round together.
      for(const curl of eddies)stroke(5,(t,f)=>curl(t,f,rows))
      eddies.length=0

      // Use the same cross sections for the strokes and the sheet.
      // Even when the lip bends strongly the paint stays on the folds.
      const count=rapid?width-4:4
      for(let j=0;j<count;j++){
        const col=rapid?j+2:1+Math.floor(rand()*(width-1))
        const offset=.39+rand()*.22
        const start=rapid?Math.floor(rand()*segments*.46):0
        const end=segments-(rapid?Math.floor(rand()*3):0)
        const breadth=rapid ? .075+.29*rand()**2 : .034+.12*rand()**2
        const ink=pick(foam)*(rapid?.99:.28)
        const path=[]
        for(let k=start;k<=end;k++){
          const t=(k-start)/(end-start)
          const taper=.025+.94*sin(PI*t)**(.76+.35*cos(j*7))
          const mid=offset+(.38-breadth)*sin(j*.87+t*3.7+b.length)
          const edge=[mid-breadth*taper,mid+breadth*taper]
          path.push({p:rows[k][col],q:rows[k][col+1],edge,normal:new Vector3(),
            lift:clearance,paint:taper*(.77+.22*sin(j*9+t*5))})
        }
        trace(path,ink)
      }

      if(!shelf){
        shelf=ledge(rows[0],a.c,a.s,0)
        seal(shelf.slice().reverse())
      }
      for(let k=1;k<=segments;k++){
        const t=k/segments
        const next=ledge(rows[k],mix(a.c,c,t),mix(a.s,s,t),rapid?sin(PI*t):0)
        for(let j=0;j<shelf.length;j++){
          const n=(j+1)%shelf.length
          paint(rock,shelf[j],shelf[n],next[n],next[j])
        }
        shelf=next
      }
      if(rapid){
        splash(b,drop,banks[i+1],eddies)
        if(banks[i+1]){
          const side=(i%2?1:-1)*w*.84
          rubble(x-s*side+c,z+c*side+s,1.6,Math.atan2(s,c),y)
        }
      }
    }
    seal(shelf)
    if(course===spring){
      stone(670,432,3.67,6.8,2,.36)
      stone(680,435,3.99,7.2,2.9,-.29)
      stone(689,440,3.52,4.9,2.8,.28)
      stone(687,423,3.51,6.3,2.3,.56)
      stone(752,506,2.23,2.3,2.3,.33)
      rubble(746.5,517.5,2.8,2.72)
      rubble(740.2,518.7,1.35,2.2)
      rubble(761.6,518.5,2.35,.38)
      rubble(769.8,519.3,3.1,.62)
    }else{
      // The last riffles turn east into the existing lowland brook.
      stone(263,195,1.19,5.6,1.5,.54)
      stone(265,199,.42,3.1,.8,.29)
      rubble(244.1,206.5,2.3,2.72)
      rubble(256.3,201.7,2.6,.48)
      rubble(235.8,207.7,2.8,.73)
      for(let i=0;i<13;i++){
        const x=251+rand()*15,z=205+rand()*6,extent=3+rand()*4
        const strength=pick(foam)
        stroke(5,(t,f)=>{
          const run=extent*t,taper=.025+.94*sin(t*PI)
          const v=z+run*(x<258 ? .36 : -.24)-run*run*.054+f*.105*taper
          return [x+run,foamHeight(i),v,(205-v)*scale,length+(x+run-250)*scale,strength*.6*taper]
        })
      }
      // Stagger the last broken ledges into the grass at the mouth.
      for(const [u,v,r,h] of [[264,185,6.3,.96],[269,187,4.6,.77],[268,192,3.7,.46],
        [272,187,2.1,.31],[251,221,3.7,.47],[255,222,2.6,.31],[258,224,1.3,.13]]){
        stone(u,v,soil(u,v)+h,r,1.4,.52)
      }
      ravinePlants(group,material,ledges)
    }
    // Follow these shelves as terrain. A second wall collider would stop
    // the bird just before the floor could lift it onto a ledge.
    const shelves=rock.finish(name+' · mossy shelves',false)
    shelves.userData.granite=true
    const patches=detail.finish(name+' · damp moss and rubble',false)
    const mesh=water.finish(name+' · falling water and foam',false)
    mesh.geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
    mesh.geometry.setAttribute('channel',new Float32BufferAttribute(channel,2))
    mesh.userData.stream=true
    uv.length=channel.length=0
    smooth(shelves,.32)
    smooth(patches,.28)
    smooth(mesh)
    return {mesh,shelves,patches}
  }

  return [fall('Queen’s Garden spring',spring),fall('Western ravine',ravine)]
}
