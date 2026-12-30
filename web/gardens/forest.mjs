import { Float32BufferAttribute } from '../vendor/three.js'
import { bough } from './wood.mjs'
import { masonry } from './build.mjs'
import { west, north, scale } from './plan.mjs'

// The darkest washes run together across species. Reserve the last
// colour for small sprays on the sunward lip of a crown.
const foliage = [
  [0x0d2031,0x10353f,0x104b4b,0x1c665b,0x398664,0x77aa68,0xc1dc7b],
  [0x0e2133,0x10373b,0x184d3c,0x326c3c,0x61953d,0x9cc347,0xeae56c],
  [0x112632,0x153936,0x274f34,0x507431,0x879e35,0xc5d546,0xffed86],
  [0x102337,0x12383e,0x175044,0x236b4b,0x4a8d50,0x87b754,0xd5e575],
]
const {sin,cos,PI} = Math
const turn = 2*PI
const offset = ([x,h,z],a,r,y=0)=>[x+r*cos(a),h+y,z+r*sin(a)]

// At wing distance even a small change in the normal across a diagonal
// makes a line of light on bark. Give the two faces one shared edge.
// Average unit face normals so long trunk panels don't drown out the
// narrow facets that roll over a ridge or around a broken end.
function smoothWood({geometry}){
  geometry.computeVertexNormals()
  const {position,color,normal}=geometry.attributes
  const p=position.array, c=color.array, n=normal.array
  const corners=new Map(), index=[], counts=[]
  for(let i=0;i<p.length;i+=3){
    // The same five-millimetre lookup as groves. Only weld exact matches.
    const key=(Math.round(p[i]*200)*131072+Math.round(p[i+1]*200))*131072+Math.round(p[i+2]*200)
    let id=corners.get(key)
    if(id===undefined || p[3*id]!==p[i] || p[3*id+1]!==p[i+1] || p[3*id+2]!==p[i+2]){
      id=counts.length
      corners.set(key,id)
      counts.push(0)
      position.copyAt(id,position,i/3)
    }
    const j=id*3, weight=1/++counts[id]
    for(let k=0;k<3;k++){
      c[j+k]+=(c[i+k]-c[j+k])*weight
      n[j+k]+=(n[i+k]-n[j+k])*weight
    }
    index.push(id)
  }
  for(const [name,attr] of Object.entries(geometry.attributes)){
    geometry.setAttribute(name,new Float32BufferAttribute(attr.array.subarray(0,counts.length*3),3))
  }
  geometry.setIndex(index)
  geometry.normalizeNormals()
}

export default function forest(group, material, height) {
  const trunk = masonry(group,material)
  const limbs=masonry(group,material)
  const {brush,gradient,finish} = limbs
  const bark=[0x162a39,0x262c39,0x403137,0x603c36,0x8b5035,0xbe7441,0xeca951]
  const soil = (x,z)=>height(west(x),north(z))
  let seed = 19863
  const rand = ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const between = (a,b)=>a+(b-a)*rand()
  const leaf = ()=>Math.floor(4*rand())

  // All the low wood shares the flyable branch batch. Sample the relief
  // at each foot separately, especially on the steep side of the ravine.
  const bed=([x,,z],lift=0)=>[x,soil(x,z)+lift,z]
  const moss=[0x163c39,0x296047,0x58893d,0x98b947]
  function join(row,next,closed=false) {
    for(let i=0;i<row.length-(closed?0:1);i++){
      const j=(i+1)%row.length
      const [a,b,c,d]=[row[i],row[j],next[j],next[i]]
      gradient([a[1],b[1],c[1],d[1]],a[0],b[0],c[0],d[0])
    }
  }
  function fan(row,tip,ink,closed=false) {
    for(let i=0;i<row.length-(closed?0:1);i++){
      const [p,lo]=row[i], [q,hi]=row[(i+1)%row.length]
      gradient([lo,hi,ink],p,q,tip)
    }
  }

  // A folded midrib, a high lip on one side and a tip that curls back.
  // Fallen leaves touch the bank along the rib. Living blades arch out
  // of the low painted thickets and droop at their ends.
  function blade(p,a,length,live) {
    const twist=sin(p[0]+a*3), size=length*scale
    const ink=live ? [0x11373a,0x175945,0x438846,0x9cc34e] :
      twist>0 ? [0x563236,0x9b4b2e,0xce7936,0xffbc57] : [0x443537,0x77523a,0x998044,0xd7b656]
    function at(t,w,h) {
      const q=offset(offset(p,a,t*length),a+PI/2,(w+.1*twist*t*t)*length)
      if(!live)return bed(q,h*size)
      q[1]+=size*(h+(.64+.18*twist)*t+(1.28+.39*cos(a))*t*(1-t)-.34*t*t*t)
      return q
    }
    let row
    const shape=live ? [[.16,.074],[.36,.15],[.56,.17],[.74,.13],[.89,.07]] :
      [[.23,.15],[.58,.21],[.86,.11]]
    for(const [t,w] of shape){
      const h=live ? 0 : .023+Math.max(0,t-.57)*.42
      const lip=live ? -.35 : .62
      const next=[
        [at(t,-w,h+w*(lip-twist*.54)),ink[live && t<.5?0:1]],
        [at(t,0,h),ink[live ? (t<.4?2:3) : 1]],
        [at(t,w,h+w*(lip+twist*.54)),ink[2]],
      ]
      if(row)join(row,next)
      else fan(next.slice().reverse(),bed(p,-.024),ink[0])
      row=next
    }
    fan(row,at(live?1:.89+.12*twist,0,live?0:.28),ink[3])
  }
  function litter(p,a){
    for(let i=0;i<5;i++){
      const b=a+i*2.4
      const q=offset(p,b,.67*i)
      if(soil(q[0],q[2])>.34)blade(q,b+.8*cos(q[0]),1.48+.63*sin(q[2]+b),false)
    }
  }

  // Windfalls run along the banks. A chipped outer edge folds inward
  // through exposed heartwood to a recessed, dark end.
  function fallen(x,z,u,v,w) {
    const a=Math.atan2(v-z,u-x), r=w*scale, n=16
    const start=[x,0,z], length=Math.hypot(u-x,v-z)
    let last
    for(let j=0;j<=6;j++){
      const t=j/6, bend=sin(t*PI)
      const p=offset(offset(start,a,t*length),a+PI/2,.45*bend*w)
      const center=bed(p,r*(.68+.15*bend-.11*t))
      const row=[], lip=[], hollow=[]
      for(let i=0;i<n;i++){
        // Bunch two edges against a raised strip of dry bark, leaving
        // the underside broad and quiet where it meets the ground.
        const k=Math.min(i,n-i), side=i<n/2?1:-1
        const b=turn*i/n+.16*sin(t*5+x)+side*(k===2?.11:k===4?-.14:0)
        const ridge=k===3 ? .13*bend : k===4 ? -.12*bend : 0
        // Carry a knobbly seam of moss over one shoulder. Vary both
        // its profile and its length between neighbouring bark ridges.
        const cap=cos(b+.4*sin(x))>.63 && j>0 && j<4+sin(i+x)
        const swell=cap ? .17+.13*sin(i*2+j*3+x) : 0
        const size=w*(1-.19*t+.09*sin(3*b+x)+.052*cos(5*b+z)+swell+ridge)
        const chip=.23*sin(i*2.7+x)+(i===2?.38:0)
        const at=(f,d)=>{
          const q=offset(center,a,d*w)
          return offset(q,a+PI/2,f*size*sin(b),f*size*scale*cos(b))
        }
        const bright=cos(b)-.4*sin(b)*cos(a)+6*ridge
        const value=Math.round(2+2.1*bright+.7*sin(i*4+x))
        const color=cap ? moss[swell>.24?3:i===0?2:1] :
          bark[Math.max(0,Math.min(bark.length-1,value))]
        row.push([at(1,j===6?chip:j===0?-.6*chip:0),color])
        if(j===6){
          lip.push([at(.72,chip-.11),i%4===2?0xa36137:0xe5aa62])
          hollow.push([at(.59,-1.04),0x482935])
        }
      }
      if(last)join(last,row,true)
      else fan(row.slice().reverse(),offset(center,a,-.25*w),0xb27b51,true)
      last=row
      if(j===6){
        join(row,lip,true)
        join(lip,hollow,true)
        fan(hollow,offset(center,a,-1.45*w),0x171c2b,true)
      }
      if(j===1 || (j===5 && w>1)){
        const b=a+(j===1?1.14:-.96)*(sin(x+z)>0?1:-1)
        const elbow=offset(center,b,1.04*w,.77*r)
        const end=offset(elbow,b+.39,(j===1?1.18:.55)*w,r*(.69+.37*sin(x)))
        bough(limbs,[center,elbow,end],[.45*r,.29*r,.17*r],6,1,b,bark)
      }
    }
    litter(offset(start,a,-2.2*w),a)
  }

  // Widen a fluting of the trunk into a blade of wood. Its high edge
  // leans across the hollow, then rolls down into a narrow winding toe.
  function buttress(base,hip,w,a,detail) {
    const curl=sin(3*a+base[0]), sun=cos(a)+sin(a)<0
    const damp=cos(base[2]+a)>.02
    const high=offset(hip,a,.79*w), r=w*scale
    const span=3.9+.59*cos(5*a)+(detail?.64:0)
    // Wide toes cross several relief triangles. Bury their lower edges
    // in proportion to the run so no daylight shows above a dip.
    const depth=.14+.34*r
    let row
    function rib(d,bend,width,lift,green) {
      const p=offset(offset(base,a,d*w),a+PI/2,bend*w)
      const top=bed(p,lift*r)
      const side=(s,h=0)=>offset(top,a+PI/2,s*width*w,h*r)
      const light=green ? moss : bark
      const next=[
        [bed(side(-1),-depth),bark[0]],
        [side(-.61,-.34*lift),green?moss[1]:bark[2]],
        [side(.16*curl),light[green ? (sun?3:2) : (sun?5:3)]],
        [side(.49,-.21*lift),green?moss[0]:bark[1]],
        [bed(side(1),-depth),bark[0]],
      ]
      if(row)join(row,next)
      else {
        fan(next.slice().reverse(),high,bark[2])
        const foot=bed(base,-.27)
        gradient([bark[0],bark[2],bark[0]],foot,high,next[0][0])
        gradient([bark[0],bark[0],bark[2]],foot,next[4][0],high)
      }
      row=next
    }
    rib(1.16,.08*curl,.55,1.98,false)
    rib(1.87,.23*curl,.61,1.06,damp)
    if(detail && damp)rib(2.31,.26*curl,.55,.83,true)
    rib(2.69,.17*curl,.41,.51,damp)
    if(detail)rib(3.36,-.28*curl,.27,.32,false)
    const tip=bed(offset(base,a-.17*curl,span*w),-.36*r)
    fan(row,tip,bark[0])
  }

  function roots(base,hip,w,foot,detail){
    const n=foot.length
    const radii=foot.map(([[x,,z]])=>Math.hypot(x-base[0],z-base[2]))
    // A downhill lip of the original trunk can stand clear of the bank.
    // Continue that exact edge below the surface without moving its collider.
    const low=foot.map(([[x,h,z]])=>[[x,Math.min(h-.1,soil(x,z)-.32),z],bark[0]])
    for(let i=0;i<n;i++){
      const j=(i+1)%n, k=(i+n-1)%n
      if(foot[i][0][1]-low[i][0][1]>.12 || foot[j][0][1]-low[j][0][1]>.12)
        join([low[i],low[j]],[foot[i],foot[j]])
      if(radii[i]<=radii[j] || radii[i]<=radii[k])continue
      const [x,,z]=foot[i][0]
      buttress(base,hip,w,Math.atan2(z-base[2],x-base[0]),detail)
    }
  }

  // Scallop the exposed side above a broad, drooping shadow. Each
  // spray starts on the folded ridge of the wash that carries it.
  function shoulder(p,a,r,ink,leader,detail,exposure) {
    const n = leader ? 8 : 6
    const along=r*scale
    const light = exposure+(leader ? .74 : -.36*(sin(a)+cos(a)))
    for(let i=0;i<n;i++) {
      const angle=a+2.4*i+between(-.37,.37)
      const dark=i<2
      const c=cos(angle), s=sin(angle)
      const lit=-.6*c-.8*s, across=.6*s-.8*c
      const level=dark ? 0 : Math.max(1,Math.min(4,Math.round(
        1.8+light+.68*lit+between(-.29,.31)+.45*i/n)))
      const span=r*between(.55,.91)*(dark ? 1.1 : 1)
      const start = offset(p,angle,-r*between(.18,.46),along*(dark ? -.08 : .05*i-.14))
      const end = offset(p,angle,r*between(.64,1.04),along*(dark ? -.36 : between(-.26,.17)))
      const side = [-s*span,along*(between(-.15,.15)+.17*across),c*span]
      const arch=along*between(.14,.35)*(dark ? .56 : 1.08)
      brush(leaf(),start,end,side,ink[level],ink[level+1],arch)
      if(!detail && i<n-3)continue
      const ridge=start.map((x,j)=>(x+end[j])*.5+(j===1 ? arch : 0))
      const rim=level+(lit>-.12 ? 2 : 1)
      if(i>=n-3) {
        const sweep=angle+between(-.62,.62)
        const tip=ridge.map((x,j)=>x+.38*across*side[j])
        const width=r*(i%2 ? .21 : .32)
        brush(8+i%2,tip,offset(tip,sweep,r*between(.34,.65),along*between(.08,.29)),
          [-sin(sweep)*width,along*.12*across,cos(sweep)*width],ink[level],ink[rim])
      }
      // At the pool, taper the fringe off the two shoulders of the
      // arch and turn a darker leaflet down over its face.
      if(detail) {
        for(let k=-1;k<=1;k++) {
          const tip=ridge.map((x,j)=>x+k*.43*side[j]-(j===1 ? .18*Math.abs(k)*arch : 0))
          const sweep=angle+(k || .16)*between(.62,1.24)
          const span=r*between(.14,.28)
          const rise=k===0 ? -.28 : between(-.05,.22)
          const edge=k===0 ? level : k*across>0 ? rim : level+1
          brush(8+i%2,tip,offset(tip,sweep,r*.5,along*rise),
            [-sin(sweep)*span,along*between(-.15,.15),cos(sweep)*span],
            ink[level],ink[edge])
        }
      }
    }
  }

  // A tapering elbow connects each lateral mass to the bole.
  function branch(base,tip,a,w,detail) {
    const elbow = offset(base,a+between(-.41,.41),
      Math.hypot(tip[0]-base[0],tip[2]-base[2])*.62,(tip[1]-base[1])*.35)
    bough(limbs,[base,elbow,tip],[w*scale,w*.64*scale,.03],6,2,a,bark)
    if(detail) {
      // Ferns in the crook and a smaller fork reaching into the canopy.
      const fork=offset(elbow,a+1.3,w*3.2,w*.28)
      const spur=offset(fork,a+.65,w*2.2,w*.53)
      bough(limbs,[elbow,fork,spur],[w*.5*scale,w*.24*scale,.02],5,2,a+1,bark)
      for(let i=0;i<4;i++) {
        const angle=a+i*1.9
        brush(8+i%2,elbow,offset(elbow,angle,w*3.6,w*(i%2 ? .8 : -.34)),
          [-sin(angle)*w*2,w*.13,cos(angle)*w*2],0x173a38,0x87aa48)
      }
    }
  }

  function thicket(x,z,angle,size) {
    const p=[x,soil(x,z)-.17,z]
    const ink=foliage[sin(x*.06+z*.04)>.4 ? 1 : 3]
    for(let i=0;i<4;i++) {
      const a=angle+i*2.4, w=size*between(.62,.96)
      const light=i===3
      const tile=light ? (rand()<.1 ? 14 : 8) : leaf()
      const h=size*scale*(light ? .95 : between(.24,.65))
      const edge=(light ? 4 : 2)+(sin(a)+cos(a)<0 ? 1 : 0)
      brush(tile,p,offset(p,a,size,h),[-sin(a)*w,h*.15,cos(a)*w],
        tile===14 ? 0xe65e33 : ink[light ? 1 : 0],
        tile===14 ? 0xffb959 : ink[edge],i===0 ? h*.44 : 0)
    }
  }

  function tree(x,z,h,r,palette,back,detail) {
    const y=soil(x,z), a=rand()*turn, ink=foliage[palette]
    const base=[x,y,z], w=h*between(.13,.19)
    const hip=offset(base,a,w*.71,.18*h)
    const fork=offset(hip,a+2.6,w*between(1,2),.24*h)
    const top=offset(fork,a+.48,w*between(1,3),.46*h)
    // Read back the first ring as bough emits it. This keeps the roots
    // registered to the actual flutes even where the trunk leans away.
    const root=[x,y-.58,z], sides=detail?14:9, foot=[]
    const bole=!back && x>=0 && z>=0 ? {
      face:trunk.face,
      gradient(ink,p,q,r,s){
        trunk.gradient(ink,p,q,r,s)
        if(foot.length<sides)foot.push([p,ink[0]])
      },
    } : trunk
    bough(bole,[root,hip,fork,top],[1.24*w,w,.76*w,.24*w].map(r=>scale*r),
      sides,detail?3:2,a,bark,1.12)
    if(foot.length)roots(base,hip,w,foot,detail)
    // Pool the light across neighbouring trees. The break in the
    // canopy over the water gets the warmest wash.
    const exposure=detail ? .68 : .51*sin(.021*x-.032*z)+.42*cos(.037*x+.012*z)-(back ? .38 : 0)
    const count=back ? 2 : 3
    for(let i=0;i<count;i++) {
      const angle=a+turn*i/count+between(-.46,.46)
      const tip=offset(fork,angle,r*between(.41,.65),h*between(.19,.4))
      branch(fork,tip,angle,.64*w,detail)
      shoulder(tip,angle,r*between(.62,.84),ink,false,detail,exposure)
    }
    shoulder(top,a,r*.89,ink,true,detail,exposure)
    const [u,,v]=offset(base,a,between(6,12))
    thicket(u,v,a,between(8,16))
    if(!back) {
      const [s,,t]=offset(base,a+2.8,between(8,16))
      thicket(s,t,a+1.5,between(5,10))
      if(detail){
        for(const b of [a+.93,a+2.18]){
          const p=bed(offset(base,b,3.25*w))
          for(let i=0;i<5;i++)blade(p,b+2.4*i,3.45+1.28*sin(x+i*4),true)
        }
      }
      if(detail || (foot.length && w>3.1))litter(offset(base,a-1.46,3.8*w),a)
    }
  }

  // Frame the stream and pool by hand. Leave the huge banyan, the bridge
  // paths and the eastward view from the middle of the pool in the clear.
  const westBank = [
    [250,360,16,39,1],[316,350,13,32,2],[276,388,10,26,0],
    [347,590,10,22,1],[319,653,12,35,0],[68,569,14,31,3],
    [255,139,16,36,2],[220,259,13,31,3],[48,318,17,36,0],
  ]
  const palaceBank=[]
  function plant(trees,count,x0,x1,z0,z1,back) {
    for(let i=0;i<5000 && trees.length<count;i++) {
      const x=between(x0,x1), z=between(z0,z1)
      if(!back && (x>53 && z>372 && z<555 || x>76 && z>=555 && z<646))continue
      if(!back && (x>340 && z>130 || x>290 && z>314 && z<406 || x>316 && z>655))continue
      if(z>101 && z<223 && Math.abs(x-z-43)<55)continue // waterfall
      const gap=between(30,42)
      if(trees.some(([u,v])=>(x-u)**2+(z-v)**2<gap*gap))continue
      const y=soil(x,z)
      if(y<1.22)continue
      const h=between(12,21)+Math.min(3,y*.24)
      const radius=h*between(2,2.63)
      // Keep the tributaries visible from above as well as navigable below.
      let clear=true
      for(let j=0;j<8;j++) {
        const a=j*turn/8
        if(!soil(x+cos(a)*radius*.76,z+sin(a)*radius*.76))clear=false
      }
      if(!clear)continue
      const patch=sin(x*.035-z*.024)+cos(z*.038+x*.011)+between(-1,1)
      const palette=patch>1.47 ? 2 : patch>.1 ? 1 : patch>-.93 ? 3 : 0
      trees.push([x,z,h,radius,palette])
    }
  }
  const near=westBank.length
  plant(westBank,136,-137,423,-125,727,false)
  plant(palaceBank,66,524,1612,-128,-30,true)
  const windfalls=[
    [205,244,190,246,1.14],[250,154,259,153,.93],
    [325,344,323,359,1.24],[73,331,81,311,1.17],[136,357,122,361,.82],
    [342,594,326,594,1.23],[278,630,266,626,.84],[166,674,159,687,1.02],
  ]
  function district(name,trees,back,select) {
    trees.forEach((t,i)=>{
      if(select(...t))tree(...t,back,!back && i<near)
    })
    if(!back)for(const site of windfalls)if(select(...site))fallen(...site)
    const boles=trunk.finish(name+' · trunks')
    const branches=finish(name+' · branches and undergrowth',false)
    if(!back){
      smoothWood(boles)
      smoothWood(branches)
    }
  }
  district('Upper stream',westBank,false,(x,z)=>z<300)
  district('Banyan woods',westBank,false,(x,z)=>z>=300)
  district('Royal forest',palaceBank,true,x=>x<1080)
  district('Lotus forest',palaceBank,true,x=>x>=1080)
  const eastBank=[]
  plant(eastBank,38,1545,1720,292,783,true)
  district('Eastern headland',eastBank,true,()=>true)
  district('Ravine canopy',[
    [155,140,14,28,0],[184,187,10,19,3],[205,205,8,15,0],
    [215,139,15,25,2],[248,161,11,18,1],
  ],true,()=>true)
  const lowland=[]
  plant(lowland,32,45,665,1081,1190,true)
  district('Rice fields · estuary groves',lowland,true,()=>true)
  for(const [x,z] of [
    [562,734],[618,750],[681,756],[726,772],[829,792],[912,783],
    [956,785],[1006,801],[1078,837],[812,850],[793,898],[705,901],
    [468,1068],[536,1080],[590,1101],[646,1086],[695,1068],[742,1008],
  ]){
    if(soil(x,z)>.12)thicket(x,z,between(0,turn),between(4,9))
  }
  finish('South bank · village and paddy margins',false)
}
