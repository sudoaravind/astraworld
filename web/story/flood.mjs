import * as T from '../vendor/three.js'
import { west, north, scale, spacing } from '../gardens/plan.mjs'
import { masonry } from '../gardens/build.mjs'
import { pigmentVertex, pigmentFragment, floodVertex, floodFragment, siltVertex, siltFragment } from './flood-water.mjs'

const { min,max,floor,abs,sin,cos,hypot,PI }=Math
const mix=(a,b,t)=>a+(b-a)*t
const ease=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
const fade=(a,b,t)=>1-ease(a,b,t)
const radius=(x,z,a,b,w,h)=>hypot((x-a)/w,(z-b)/h)
const interval=4, u0=-64, v0=-88, columns=445, rows=308
const cells=columns*rows

// The crest divides just below the palace. Sweep the cross sections in
// painting coordinates, retaining the local flow direction for foam.
function catchment(sites){
  const river=new Float32Array(cells), current=new Float32Array(4*cells)
  function channel(points){
    for(let i=1;i<points.length;i++){
      const [a,b,r]=points[i-1], [x,z,s]=points[i]
      const dx=x-a,dz=z-b,len=hypot(dx,dz),w=max(r,s)+28
      const left=max(0,floor((min(a,x)-w-u0)/interval))
      const top=max(0,floor((min(b,z)-w-v0)/interval))
      for(let j=top;j<rows && j*interval+v0<=max(z,b)+w;j++){
        for(let k=left;k<columns && k*interval+u0<=max(x,a)+w;k++){
          const u=u0+k*interval-a,v=v0+j*interval-b,n=k+j*columns
          const t=max(0,min(1,(u*dx+v*dz)/(len*len)))
          const edge=hypot(u-dx*t,v-dz*t)-mix(r,s,t)
          const strength=fade(-2,28,edge)
          if(strength>river[n]){
            river[n]=strength
            current[4*n]=-dx/len
            current[4*n+1]=-dz/len
          }
        }
      }
    }
  }
  channel([[488,-60,44],[450,38,51],[361,125,62],[318,203,69],[355,274,72],
    [437,318,73],[553,321,49],[678,318,42],[843,327,42],[971,344,47],
    [1053,390,52],[1092,448,57],[1107,536,51],[1106,615,56],[1064,699,75]])
  channel([[355,274,70],[425,364,68],[417,438,64],[401,504,53],[438,578,67],
    [471,631,86],[585,670,66],[731,699,58],[852,717,56],[986,719,70],
    [1064,699,75],[1150,772,62],[1340,812,76],[1490,868,89],[1638,930,80]])

  // A signed distance to the raised island rim separates the headwater
  // behind the gate from the garden's own pool and sheltered paths.
  const rim=[[444,507],[449,473],[477,428],[512,393],[552,369],[600,354],
    [652,348],[708,350],[798,355],[890,361],[950,369],[995,389],[1025,412],
    [1046,458],[1068,548],[1075,585],[1060,622],[1027,654],[976,678],
    [930,688],[885,690],[856,687],[772,661],[715,653],[665,636],[582,614],
    [519,591],[472,556],[449,526]]
  function bank(u,v){
    if(u<420 || u>1100 || v<325 || v>715)return -30
    let inside=false,distance=1e6
    for(let i=0,j=rim.length-1;i<rim.length;j=i++){
      const [x,z]=rim[j],dx=rim[i][0]-x,dz=rim[i][1]-z
      if((z>v)!==(rim[i][1]>v) && u<x+dx*(v-z)/dz)inside=!inside
      const t=max(0,min(1,((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz)))
      distance=min(distance,(u-x-dx*t)**2+(v-z-dz*t)**2)
    }
    return Math.sqrt(distance)*(inside?1:-1)
  }
  const valley=new Float32Array(cells), bell=new Float32Array(cells)
  const crest=new Float32Array(cells), lake=new Float32Array(cells)
  const garden=new Float32Array(cells), arrival=new Float32Array(cells)
  const throat=new Float32Array(cells), recovery=new Float32Array(cells)
  const xyz=new Float32Array(cells*3), wet=[], indices=[]
  const gateU=768-sites.gate.x/scale, gateV=512-sites.gate.z/scale
  for(let i=0;i<cells;i++){
    const u=u0+(i%columns)*interval,v=v0+floor(i/columns)*interval
    xyz[i*3]=west(u)
    xyz[i*3+2]=north(v)
    const shore=bank(u,v)
    // The temple terrace is 1 1/16 m. Keep the tank and palace courts
    // isolated, even when the lower village is completely inundated.
    const east=fade(1142,1167,u)+ease(647,735,v)
    const reach=river[i]*fade(3,16,shore)*min(1,east)*ease(-84,53,v)*fade(1340,1640,u)
    const south=ease(480,691,v)
    const paddy=fade(.73,1.06,radius(u,v,324,872,358,202))*ease(-42,77,u)
    const breach=fade(.25,1,radius(u,v,470,767,78,58))
    const ridge=fade(.32,1,radius(u,v,518,808,39,32))
    const farm=max(paddy,breach)*(1-.39*ridge)
    const village=fade(.74,1.04,radius(u,v,813,787,355,145))*(1-.48*ridge)
    const floodplain=max(reach,village)
    const gardenLip=ease(2,21,shore)
    const cut=fade(4,9,abs(u-gateU))
    const inlet=cut*ease(gateV-34,gateV-6,v)*fade(gateV+22,gateV+52,v)
    const outlet=fade(3,8,abs(u-826-3*sin(v*.15)))*ease(591,620,v)*fade(671,697,v)
    const reedBed=fade(.88,1.16,radius(u,v,1401,139,226,113))
    lake[i]=.22*reedBed
    valley[i]=max(reach*mix(.84,.77,south),.74*farm,.35*village)
    bell[i]=max(reach*mix(1.01,.89,south),1.19*farm,1.32*breach,.87*village)
    crest[i]=max(floodplain*mix(1.035,1.39,south),1.32*farm)
    garden[i]=max(gardenLip,inlet,outlet*.72)
    const upstream=max(fade(-1,7,shore),cut*fade(gateV-5,gateV-1,v))
    throat[i]=fade(.23,1,radius(u,v,gateU,gateV-36,106,61))*upstream
    const dx=(u-gateU)*scale,dz=(v-gateV)*scale
    arrival[i]=.054*hypot(dx*1.31,dz)+.007*abs(dx)*sin(.17*dz+.12*dx)
    recovery[i]=max(.39*reach,.63*farm,.26*village,.54*gardenLip,1.49*outlet)
    if(!max(crest[i],garden[i],throat[i],lake[i],recovery[i]))continue
    wet.push(i)
    current[4*i+2]=garden[i]
    current[4*i+3]=max(.81*farm,.61*village,.24*reach,.4*garden[i])
    if(!river[i] || shore>8){
      current[i*4]=shore>8 ? -.38 : -.86
      current[i*4+1]=shore>8 ? -.92 : -.5
    }
  }
  const possible=new Uint8Array(cells)
  for(const i of wet)possible[i]=1
  for(let i=0;i<cells-columns;i++){
    if(i%columns===columns-1)continue
    const j=i+columns
    if(possible[i]||possible[i+1]||possible[j]||possible[j+1])indices.push(i,j,i+1,i+1,j,j+1)
  }
  const geometry=new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.BufferAttribute(xyz,3))
  geometry.setAttribute('current',new T.BufferAttribute(current,4))
  const y=new Float32Array(cells)
  const level=new T.BufferAttribute(y,1).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('level',level)

  // Change the shared elevation buffer only while a chapter is moving
  // the waterline. A loaded checkpoint samples the settled state directly.
  const transition={6:2,9:5,12:2.55,15:3,22:11,24:11}
  let previousStep,previousTime,previousBrace
  function rise(step,age,braced){
    const t=min(age,transition[step]||0)
    if(step===previousStep && t===previousTime && previousBrace===braced)return
    previousBrace=braced
    previousStep=step
    previousTime=t
    const stage=n=>step===n?ease(0,transition[n],t):Number(step>n)
    const reeds=stage(6), outer=stage(9), mark=stage(12), lanes=stage(15)
    const drain=step===24?ease(2,11,t):Number(step>24)
    const surge=step===22?ease(0,4,t):Number(step>22)
    const opening=step===22?t-4:step>22?10:-1
    const diverted=ease(1,6,opening)
    for(let n=0;n<wet.length;n++){
      const i=wet[n]
      const river=valley[i]*(outer-mark)+bell[i]*(mark-lanes)+crest[i]*lanes
      const head=throat[i]*(1.62-.25*diverted)*surge
      const wave=ease(0,braced?4.5:.87,opening-arrival[i])
      const fill=garden[i]*wave*(2.53+(braced?0:.41*fade(.75,1.75,opening-arrival[i])))
      const high=max(lake[i]*reeds,river*(1-.072*diverted)+head,fill)
      y[i]=mix(high,recovery[i],drain)
    }
    level.needsUpdate=true
  }
  // Match the diagonal used by the indexed sheet, including the front
  // of the surge where the next vertex can still be on dry ground.
  function surface(x,z){
    const a=(768-x/scale-u0)/interval,b=(512-z/scale-v0)/interval
    if(a<0 || b<0 || a>=columns-1 || b>=rows-1)return 0
    const u=floor(a),v=floor(b),i=u+columns*v,j=i+columns,s=a-u,t=b-v
    return s+t<=1 ? y[i]*(1-s-t)+y[i+1]*s+y[j]*t : y[j+1]*(s+t-1)+y[i+1]*(1-t)+y[j]*(1-s)
  }
  return {geometry,rise,surface}
}

function sequence(seed){
  return ()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
}

// Lay silt along the exact relief triangles, so the scoured face of a
// bund remains visible after the flood. Leave high ground untouched.
function scars(scene,height,uniforms,paint){
  const pos=[],indices=[],random=sequence(1677)
  const {gradient,finish}=masonry(scene,paint)
  function patch(a,b,w,h,ceiling){
    const stride=w/spacing+1,start=pos.length/3
    for(let v=0;v<=h;v+=spacing)for(let u=0;u<=w;u+=spacing){
      const x=west(u+a-w/2),z=north(v+b-h/2)
      const y=height(x,z)
      const k=pos.length/3
      pos.push(x,y+.016,z)
      if(!u || !v || y>ceiling || y<=0)continue
      const radius=hypot(2*u/w-1,2*v/h-1)
      if(radius>.89+.09*sin(.22*u+.37*v)+.1*random())continue
      indices.push(k-stride-1,k-1,k-stride,k-stride,k-1,k)
    }
  }
  patch(449,770,204,138,1.35)
  patch(330,888,216,162,1.26)
  patch(612,795,126,84,1.31)
  patch(849,796,226,82,1.31)
  patch(676,398,128,96,2.54)
  patch(798,624,250,102,2.1)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setIndex(indices)
  const stains=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms,vertexShader:siltVertex,fragmentShader:siltFragment,
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  }))
  stains.name='Watermark · washed paths and river silt'
  scene.add(stains)
  for(let i=0;i<460;i++){
    const a=i%2?460:355,b=i%2?782:878
    const u=a+(random()-.5)*154,v=b+(random()-.5)*108
    const y=height(west(u),north(v))
    if(y<.42 || y>1.17)continue
    const angle=random()*.86+sin(u*.17)*.37
    for(let j=0;j<7;j++){
      const dx=sin(angle+random()*.56),dz=cos(angle+random()*.56)
      const x=u+random()*1.84,z=v+random()
      const stalk=[0x896226,0xcd973a,0xd8aa4f,0x976c31][j%4]
      const point=(t,s)=>[x+dx*t+dz*s,y+.05+.17*sin(t*.72),z+dz*t-dx*s]
      gradient([0x4a3c24,stalk,0xffdf82,stalk],point(0,0),point(2,.14),point(3.8+random(),0),point(2,-.08))
    }
  }
  const straw=finish('Harvest · flattened sheaves',false)
  return amount=>{
    stains.visible=amount>0
    if(straw)straw.visible=amount>.68
  }
}

// A fork of torn wood, pale at the break. The smaller side shoots and
// peeling strips of bark turn with the branch as it pitches over a lip.
function flotsamGeometry(petal=false){
  const pos=[],col=[]
  function face(points,inks){
    for(let i=2;i<points.length;i++)for(const j of [0,i-1,i]){
      const c=inks[j]
      pos.push(...points[j])
      col.push(c>>16&255,c>>8&255,c&255)
    }
  }
  function limb(line){
    let last
    for(const [x,y,z,r] of line){
      const ring=Array.from({length:7},(_,i)=>{
        const a=2*PI*i/7
        return [x+r*cos(a),y+r*sin(a),z+r*.26*cos(3*a)]
      })
      if(last){
        for(let i=0;i<7;i++){
          const j=(i+1)%7
          const shade=[0xb46b39,0xdd9a52,0x97442a,0x4e3026,0x372529,0x482e24,0x7b4024][i]
          face([last[i],ring[i],ring[j],last[j]],[0x552e28,shade,shade,shade])
        }
      }else face(ring,ring.map(()=>0xffd687))
      last=ring
    }
    face(last,last.map(()=>0xeabb65))
  }
  if(petal){
    const tip=[.026,.015,.098],heel=[0,0,-.087],spine=[0,.007,.024]
    for(const s of [-1,1])face([heel,[s*.043,.008,.004],[s*.041,.021,.068],tip,spine],
      [0x9c7362,0xece4db,0xfffefb,0xffefe4,0xd2b89c])
  }else{
    limb([[.09,0,-1.45,.162],[-.063,.06,-.53,.13],[.057,0,.14,.109],[-.12,.13,.86,.07],[-.14,.18,1.36,.045]])
    limb([[.04,.018,.08,.078],[.45,.24,.51,.058],[.7,.28,1.08,.026]])
    limb([[.45,.24,.51,.037],[.85,.43,.63,.017]])
    limb([[-.06,.075,-.62,.079],[-.46,.25,-.25,.04],[-.76,.36,-.04,.023]])
    limb([[-.49,.27,-.23,.034],[-.45,.47,.13,.014]])
    for(let i=0;i<9;i++){
      const x=i<4?-.47:.8,y=.41,z=i<4?.1:.64
      const dx=.29*cos(i*2.7),dz=.32*sin(i*2.7)
      face([[x,y,z],[x+dx*.42,y+.08,z+dz*.44],[x+dx,y+.065,z+dz],[x+dx*.43,y-.018,z+dz*.65]],
        [0x733122,0xe06b26,0xffcb49,0x8f3f21])
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.BufferAttribute(new Uint8Array(col),3,true))
  return geometry
}

function drift(scene,paint,surface,sites){
  const random=sequence(422)
  const dummy=new T.Object3D(),color=new T.Color()
  function batch(name,count,petal){
    const mesh=new T.InstancedMesh(flotsamGeometry(petal),paint,count)
    mesh.name=name
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    scene.add(mesh)
    return mesh
  }
  const wood=batch('Ravine · broken boughs in the current',28,false)
  const petals=batch('Queen’s pool · turning flowers',864,true)
  const spray=batch('Spillway · broken spray',252,true)
  const randoms=Array.from({length:petals.count},()=>[random(),random(),random(),random()])
  const dyes=[0xf26679,0xffcf52,0xff899b,0xfff3bd,0xff6942,0xff9daf,0xffedc9]
  for(let i=0;i<petals.count;i++){
    const c=dyes[i%dyes.length]
    petals.setColorAt(i,color.setRGB((c>>16)/255,(c>>8&255)/255,(c&255)/255))
  }
  for(let i=0;i<spray.count;i++)spray.setColorAt(i,color.setRGB(.82+.16*random(),.91+.09*random(),.78+.14*random()))

  // Follow the same successive shelves as gardens/cascades.mjs and
  // continue across the north arm, all the way to the inlet rocks.
  const path=new T.CatmullRomCurve3([
    [174,135,13.2],[181,141,12.9],[187,146,10.6],[193,150,10.4],[197,154,10.2],
    [202,159,7.43],[210,164,7.18],[216,170,6.85],[221,177,4.54],[229,181,4.27],
    [234,185,4.1],[238,191,2.15],[245,195,1.83],[250,203,0],[290,215,0],
    [346,250,0],[410,293,0],[503,315,0],[598,324,0],[643,338,0],[651,347,0],
  ].map(([u,v,y])=>new T.Vector3(west(u),y,north(v))))
  path.arcLengthDivisions=480
  const p=new T.Vector3(),tangent=new T.Vector3(),distance=path.getLength()
  const pondX=west(805),pondZ=north(565)
  function place(mesh,i){
    dummy.updateMatrix()
    mesh.setMatrixAt(i,dummy.matrix)
  }
  function branches(t){
    for(let i=0;i<wood.count;i++){
      const [a,b,c]=randoms[i]
      const s=(i/wood.count+6.1*t/distance)%1
      path.getPointAt(s,p)
      path.getTangentAt(s,tangent)
      const slope=-tangent.y,eddy=sin(t*2+i)
      const offset=(b-.5)*mix(1.6,9,ease(.21,.41,s))*fade(.86,1,s)
      const x=p.x+offset*tangent.z,z=p.z-offset*tangent.x
      const y=max(p.y,surface(x,z))
      dummy.position.set(x,y+.066+.24*slope+.056*eddy,z)
      const tilt=Math.asin(slope)+.16*eddy+.64*slope*sin(7*t+i)
      dummy.rotation.set(tilt,Math.atan2(tangent.x,tangent.z)+.8*eddy+1.9*c,slope*1.28*sin(6*t+i)+.21*eddy,'YXZ')
      dummy.scale.setScalar((.68+a*.62)*ease(0,.014,s)*fade(.985,1,s))
      place(wood,i)
    }
    wood.instanceMatrix.needsUpdate=true
  }
  function blossom(t){
    for(let i=0;i<petals.count;i++){
      const [a,b,c,d]=randoms[i]
      let x,z
      if(i<596){
        const r=7+17*b*b
        const angle=2*PI*a+t*(.057+.051*c)+.64*sin(3*b)
        x=pondX+r*1.27*cos(angle)
        z=pondZ+r*.64*sin(angle)
      }else{
        const s=(b+t*(.047+d*.034))%1
        x=sites.gate.x+(c-.5)*(3+26*s)+sin(6*s)*4*s
        z=sites.gate.z-s*44
      }
      const y=surface(x,z)
      dummy.position.set(x,y+.024+.018*sin(t*3+a*19),z)
      dummy.rotation.set(.24*sin(t+i),t*.23+d*6.28,.31*cos(t+i),'YXZ')
      dummy.scale.setScalar(ease(.24,1.6,y)*(.88+1.5*d))
      place(petals,i)
    }
    petals.instanceMatrix.needsUpdate=true
  }
  function droplets(time,inlet){
    for(let i=0;i<spray.count;i++){
      const [a,b,c,d]=randoms[i+31]
      const life=(a+time*(1.3+.56*d))%1
      const j=i%3
      let x,y,z
      if(inlet){
        z=sites.gate.z+.78-10.4*life
        x=sites.gate.x+(b-.5)*(2.5+life*3.8)
        y=surface(x,z)
      }else{
        x=west([221,238,251][j])+(b-.5)*3.5-life*2
        z=north([177,191,203][j])+(b-.5)*2.45-life*2.2
        y=max([4.54,2.15,0][j],surface(x,z))
      }
      const arc=4*life*(1-life)
      dummy.position.set(x,y+.033+arc*(.04+1.23*c*c),z)
      dummy.rotation.set(life*3.1,b*PI,a*6.1,'YXZ')
      const size=(.32+d*.72)*arc*(inlet?1.68*ease(.45,1.8,y):1)
      dummy.scale.set(size*.57,size,size)
      place(spray,i)
    }
    spray.instanceMatrix.needsUpdate=true
  }
  return ({step,time,age})=>{
    wood.visible=step>=3 && step<24
    if(wood.visible)branches(time)
    petals.visible=(step===22 && age>=4) || step===23 || (step===24 && age<11)
    if(petals.visible)blossom(time)
    const opening=step===22 && age>4.1 && age<11
    spray.visible=wood.visible
    if(spray.visible)droplets(time,opening)
  }
}

export function makeFlood({scene,gardens,sites}){
  const {geometry,rise,surface}=catchment(sites)
  const {river,height}=gardens
  const uniforms={
    strokes:{value:river?.strokes},bed:{value:river?.bed},span:{value:river?.span??new T.Vector2(614.4,460.8)},
    reflection:{value:river?.reflection},gate:{value:new T.Vector2(sites.gate.x,sites.gate.z)},
    seconds:{value:0},storm:{value:0},front:{value:0},drain:{value:0},aerial:river?.aerial??{value:0}
  }
  const sheet=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,vertexShader:floodVertex,fragmentShader:floodFragment}))
  sheet.name='River · the monsoon crest'
  const paint=new T.ShaderMaterial({
    vertexShader:pigmentVertex,fragmentShader:pigmentFragment,
    uniforms,vertexColors:true,side:T.DoubleSide,
  })
  scene.add(sheet)
  const damage=scars(scene,height,uniforms,paint)
  const debris=drift(scene,paint,surface,sites)
  function water(x,z){
    const y=surface(x,z)
    return y>=.003 && y>height(x,z)?y:0
  }
  function update(f){
    const {step,age,time,storm}=f
    rise(step,age,!!f.salvaged)
    sheet.visible=step>=6
    uniforms.seconds.value=time
    uniforms.storm.value=storm??0
    uniforms.front.value=step===22 ? age-4 : -10
    uniforms.drain.value=step===24 ? ease(3,10,age) : Number(step>24)
    damage(uniforms.drain.value)
    debris(f)
  }
  update({step:-1,age:0,time:0})
  return {update,water}
}
