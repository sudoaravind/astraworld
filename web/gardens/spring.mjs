import { Float32BufferAttribute } from '../vendor/three.js'
import { masonry } from './build.mjs'
import { north, west, spacing } from './plan.mjs'
import { bough } from './wood.mjs'

const { PI, cos, sin } = Math
const turn = 2*PI
const submerged = -.42 // Below the deepest sandbar in this pool.
// Undercut, broken face, worn shoulder, sunlit edge.
const stone = [
  [0x393146,0x925746,0xd19b71,0xf9d399],
  [0x293646,0x805956,0xba9076,0xefd09f],
  [0x253845,0x635364,0xa58a7d,0xdbc8aa],
  [0x3e3242,0x975548,0xc7825b,0xf1bb7a],
]
const moss = [0x759c3c,0x97ae41,0x57883a,0xb2be51]
const foliage = [
  [0x092d39,0x11604c,0x519d56,0x87bd49],
  [0x0e3b38,0x307141,0x84b432,0xd8dc3e],
  [0x102d37,0x185751,0x269470,0x6ec874],
  [0x0a1827,0x0a3138,0x105648,0x459153],
]
const blossom = [[0xc82850,0xff9b83],[0xc55b13,0xffdf44],[0xffb96c,0xfff4c5]]

export default function spring(group, material, height) {
  const {gradient,brush,finish}=masonry(group,material)
  let seed=2746
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const between=(a,b)=>a+(b-a)*random()
  const pick=colors=>colors[Math.floor(random()*colors.length)]
  const ground=(x,z)=>height(west(x),north(z))
  const offset=([x,y,z],a,r,h)=>[x+r*cos(a),y+h,z+r*sin(a)]
  const side=(a,w,lift=0)=>[-sin(a)*w,lift,cos(a)*w]

  // Share corners within each surface. The opposing slopes of an undercut
  // need a single outward normal where they meet, even around a sharp bend.
  const corners=new Map(), indices=[]
  function surface(inks,...points) {
    gradient(inks,...points)
    for(const p of points)if(!corners.has(p))corners.set(p,corners.size)
    for(let i=2;i<points.length;i++){
      indices.push(corners.get(points[0]),corners.get(points[i-1]),corners.get(points[i]))
    }
  }
  function paint(...points) {
    surface(points.map(p=>p[3]),...points)
  }
  function flush(name,granite=false) {
    const mesh=finish(name,false)
    mesh.userData.granite=granite
    const {geometry}=mesh
    for(const [key,attribute] of Object.entries(geometry.attributes)){
      const compact=new Float32BufferAttribute(corners.size*3,3)
      for(let i=0;i<indices.length;i++)compact.copyAt(indices[i],attribute,i)
      geometry.setAttribute(key,compact)
    }
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    indices.length=0
    corners.clear()
  }

  // A low cushion rooted on the slope from the crown to the lip. Adjacent
  // lobes overlap along one side of the rock, leaving the other end bare.
  function cushion(peak,lip,r,t) {
    const dx=lip[0]-peak[0], dy=lip[1]-peak[1], dz=lip[2]-peak[2]
    const x=peak[0]+t*dx, y=peak[1]+t*dy, z=peak[2]+t*dz
    const a=Math.atan2(dz,dx), tilt=dy/Math.hypot(dx,dz)
    const h=r*between(.09,.17), tint=pick(moss)
    const tip=[x,y+h,z,tint], root=[x,y-2*h,z,0x193e33]
    const rim=[], shoulder=[]
    for(let i=0;i<7;i++){
      const b=i*turn/7, w=r*between(.81,1.17)
      const u=.78*w*cos(b), v=w*sin(b)
      const dx=u*cos(a)-v*sin(a), dz=u*sin(a)+v*cos(a)
      rim.push([x+dx,y+u*tilt-h*.52,z+dz,0x204d35])
      const f=between(.55,.84)
      shoulder.push([x+dx*f,y+f*u*tilt+h*between(.42,.88),z+dz*f,
        dx+dz<0 ? tint : 0x527936])
    }
    for(let i=0;i<7;i++){
      const j=(i+1)%7
      paint(root,rim[i],rim[j])
      paint(rim[i],shoulder[i],shoulder[j],rim[j])
      paint(shoulder[i],tip,shoulder[j])
    }
  }

  // Follow the bank only partway. The uphill shoulder disappears into
  // the sand while the downhill one exposes the wet, undercut belly.
  function slab(x,z,r,angle) {
    const block=r>2.5, chip=r<.62
    const n=r>=5 ? 15 : block ? 12 : chip ? 6 : 8
    const y=ground(x,z), h=r*between(.145,.26)*(z<500?.57:1)
    const depth=between(.52,.86), phase=random()*turn
    const [shade,rose,sand,light]=pick(stone)
    const peak=[x,y+h,z,sand], ribs=[]
    let low=y
    for(let i=0;i<n;i++){
      const a=(i+between(-.15,.15))*turn/n
      const wave=sin(3*a+phase), radius=r*(.96+.095*wave+between(-.07,.07))
      // Broad planar ends interrupt the rounded profile of the gravel.
      const bevel=block ? 1+.15*sin(2*a)**2 : 1
      const u=radius*cos(a)*bevel, v=radius*sin(a)*depth*bevel
      const dx=cos(angle)*u-sin(angle)*v, dz=sin(angle)*u+cos(angle)*v
      const bank=ground(x+dx,z+dz)
      low=Math.min(low,bank)
      const tilt=Math.max(-.31*h,Math.min(.31*h,.36*(bank-y)))
      const at=(f,k,ink)=>[x+dx*f,y+h*k+tilt*f,z+dz*f,ink]
      const sun=dx+dz<-.25*r, wet=Math.min(y,bank)<.14
      const rib=[at(1,.2,wet?0x203943:shade)]
      // A split seam pitches across the larger blocks, wearing away to
      // a narrow warm bevel on the side facing the clearing.
      if(block){
        const split=.41+.08*wave+.11*cos(a)
        rib.unshift(at(.79,0,0x1c373b))
        rib.push(at(.9,split,shade),at(1,split+.055,sun?sand:rose))
      }
      if(!chip)rib.push(at(between(.79,.91),between(.69,.8),sun?sand:rose))
      rib.push(at(between(.46,.68),between(.86,.97),sun?light:sand))
      ribs.push(rib)
    }
    // Height is clamped at the water surface. Extend through the bed.
    // Small stones taper directly to a single point buried in the bank.
    const bottom=low===0 ? submerged : low-(block ? .09 : .35*r)
    if(block)for(const rib of ribs)rib[0][1]=bottom
    const sole=[x,bottom,z,0x1c373b]
    for(let i=0;i<n;i++){
      const a=ribs[i], b=ribs[(i+1)%n]
      paint(sole,a[0],b[0])
      for(let j=1;j<a.length;j++){
        // A hard knife stroke on the broken ledge. Split these corners
        // from the smooth stone to keep the plane and pigment crisp.
        if(block && j===3 && sin(phase+i*1.7)>.08){
          const edge=a[j][3]===sand ? light : sand
          surface([shade,edge,sand,rose],a[j-1].slice(),a[j].slice(),b[j].slice(),b[j-1].slice())
        }else paint(a[j-1],a[j],b[j],b[j-1])
      }
      paint(a.at(-1),peak,b.at(-1))
    }
    if(r<1.35 || (!block && random()<.64))return
    const first=Math.floor(random()*n), count=r>4 ? 5 : block ? 3 : 2
    for(let j=0;j<count;j++){
      const lip=ribs[(first+j)%n].at(-1)
      const size=r*(j===0 || j===count-1 ? between(.13,.21) : between(.22,.3))
      cushion(peak,lip,size,between(.62,1))
      if(r>5 && j===2)cushion(peak,lip,.15*r,.23)
    }
  }

  function outcrop(x,z,r,a) {
    slab(x,z,r,a)
    for(const sign of [-1,1]) {
      const [u,,v]=offset([x,0,z],a+between(-.38,.38),sign*r,0)
      const w=sign<0 ? r*.54 : r*.31
      slab(u,v,w,a+between(-.37,.37))
      const [p,,q]=offset([u,0,v],a,sign*w*.97,0)
      slab(p,q,w*.49,a+.35)
    }
  }

  // Little tails of gravel taper from a lodged stone along the wash.
  function shingle(x,z,r,a) {
    slab(x,z,r,a)
    for(const sign of [-1,1]){
      let p=[x,0,z], w=r
      for(let i=0;i<(sign<0?2:3);i++){
        const size=w*between(.47,.76)
        if(size<.39)break
        p=offset(p,a+between(-.59,.59),sign*(w+size)*between(.81,1.13),0)
        slab(p[0],p[2],size,a+between(-.73,.73))
        w=size
      }
    }
  }

  // Trace short crescents on the relief's actual triangles. Carry the
  // dark wet sand up into the dry strip without a hard edge at each cell.
  function beach(x,z,rx,rz) {
    function point(u,v) {
      const h=ground(u,v)
      const d=((u-x)/rx)**2+((v-z)/rz)**2
      const limit=.83*(1-d)+.086*sin(.48*u-.29*v)-h
      const s=Math.min(1,h*1.76)
      const tint=Math.round(148+80*s)<<16|Math.round(115+65*s)<<8|Math.round(91+29*s)
      // Cross the turf between vertices. A shallow intersection running
      // along a whole triangle shimmers as the camera moves.
      const sand=limit>0
      const rise=sand ? Math.min(.034,.014+.14*limit) : .14*limit-.014
      const y=h===0 ? (sand ? -.095 : submerged) : h+rise
      return [u,y,v,tint,sand]
    }
    function wash(a,b,c) {
      if((a[4] || b[4] || c[4]) && Math.max(a[1],b[1],c[1])>0)paint(a,b,c)
    }
    let last
    for(let u=x-rx;u<=x+rx;u+=spacing){
      const row=[]
      for(let v=z-rz;v<=z+rz;v+=spacing){
        const j=row.length
        row.push(point(u,v))
        if(!last || !j)continue
        wash(last[j-1],last[j],row[j-1])
        wash(row[j-1],last[j],row[j])
      }
      last=row
    }
  }

  // Shadows sweep low and sideways, new growth points up. Staggering the
  // blossom layer leaves green pockets inside the flowering shrubs.
  function thicket(x,z,r,leaf,flowers) {
    const y=ground(x,z)
    // Compress the scrub on the ridge so the western crossing stays visible
    // from the starting pool. Keep the spread for a carpet of undergrowth.
    const ridge=z<500 && x>287
    const lift=r*(ridge ? .21 : z<520 ? .49 : .83)
    if(ridge)r*=.81
    const [dark,jade,green,sun]=foliage[leaf]
    const phase=random()*turn
    const root=[x,y-.07,z]
    for(let i=0;i<11;i++) {
      const a=phase+2.4*i
      const upper=i>=6
      const reach=r*between(.73,1.31)*(upper ? .66 : 1)
      const rise=lift*(upper?between(.19,.34):between(.012,.14))
      const width=side(a,r*between(.42,.71),between(-.065,.065)*lift)
      const tip=offset(root,a,reach,rise)
      tip[1]+=(ground(tip[0],tip[2])-y)*(upper ? .49 : .94)
      const tint=upper && cos(a)+sin(a)<.45 ? sun : green
      brush(i%4,root,tip,width,upper?jade:dark,upper?tint:i%2?green:jade,lift*.087)
      if(upper && flowers!=null && i%2===0) {
        const [berry,light]=blossom[flowers]
        brush(i===10?15:14,offset(root,a,0,.04*lift),offset(tip,a,.056*r,.01*lift),
          side(a,.42*r,.04*lift),berry,light,.095*lift)
      }
    }
  }

  // The pinnate silhouette stays readable at water level. Each pair of
  // leaflets shares a narrow midrib and turns down as the frond unfurls.
  function fern(x,z,r) {
    const p=[x,ground(x,z)-.04,z]
    const phase=random()*turn
    for(let i=0;i<6;i++) {
      const a=phase+i*2.4, length=r*between(.61,1.13)
      const uplift=r*between(.04,.27)
      const at=(t,w,ink)=>[...offset(offset(p,a,t*length,t*uplift+r*.64*t*(1-t)),
        a+PI/2,w*length,-Math.abs(w)*r*.094),ink]
      const rib=t=>[at(t,-.014,0x9bb537),at(t,.014,0x9bb537)]
      let prev=rib(0)
      for(let j=0;j<6;j++) {
        const t=j/6,f=t+1/6
        const next=rib(f)
        paint(prev[0],prev[1],next[1],next[0])
        prev=next
        if(!j)continue
        const span=.19*sin(t*PI)**.5
        const base=at(t,0,i%2?0x478c43:0x629b3b)
        const lip=at(t+.115,0,j<4?0x86b939:0xc2d845)
        for(const sign of [-1,1]){
          const edge=at(t+.07,.64*span*sign,i%2?0x227750:0x498d3c)
          const tip=at(f,span*sign,j<4?0x6ca540:0x98c043)
          if(sign>0)paint(base,edge,tip,lip)
          else paint(base,lip,tip,edge)
        }
      }
    }
  }

  function sedge(x,z,r) {
    const p=[x,ground(x,z)-.05,z]
    for(let i=0;i<10;i++) {
      const a=i*2.4+x
      const root=[...p,0x164a3e]
      const mid=[...offset(p,a,.28*r,between(.13,.24)*r),0x679c32]
      const end=[...offset(p,a,between(.48,1.19)*r,between(.18,.38)*r),
        pick([0x589427,0x85ba38,0xb6c93a])]
      const l=[...offset(mid,a+PI/2,r*.069,-.03),0x2c7444]
      const m=[...offset(mid,a-PI/2,r*.069,-.03),0x458534]
      paint(root,l,mid,m)
      paint(mid,l,end,m)
    }
  }

  // A stripped limb rests across each of the two outer bends. Keep the
  // broken forks above the water and let the long tips slip under it.
  function driftwood(path,r,sign) {
    const wood={
      gradient:surface,
      face:(ink,...points)=>surface(points.map(()=>ink),...points.map(p=>p.slice())),
    }
    const bark=[0x162e34,0x4e3937,0x996044,0xcb935c,0xffce84]
    const bleached=[0x26303a,0x654337,0xb58a62,0xefd09a,0xffedbc]
    const [,heel,knot,fork]=path
    const a=Math.atan2(fork[2]-heel[2],fork[0]-heel[0])
    bough(wood,path,[1.26*r,r,.81*r,.62*r,.32*r],8,1,a+1.4,bleached)
    bough(wood,[heel,offset(heel,a+sign*.7,1.2,r*1.9),offset(heel,a+sign*.92,2,r*2.7)],
      [.54*r,.31*r,.15*r],5,1,a,bark)
    bough(wood,[knot,offset(knot,a-sign*.43,3.7,r*.66),offset(knot,a-sign*.36,9,-r*.42)],
      [.58*r,.39*r,.13*r],6,1,a,bleached)
    bough(wood,[fork,offset(fork,a+sign*.47,1.6,r*1.7)],[.4*r,.14*r],5,1,a,bark)
  }

  // Uneven ribbons of tiny gold and cream cups over a single low wash
  // of leaves. The outer sprays lean away from the heart of the clump.
  function wildflowers(x,z,a,r) {
    const count=Math.ceil(2*r)
    for(let i=0;i<count;i++){
      const t=2*(i+random())/count-1
      const [u,,v]=offset(offset([x,0,z],a,t*r,0),a+PI/2,sin(t*4)+between(-1,1),0)
      const foot=[u,ground(u,v)-.055,v]
      const h=(1-.47*t*t)*between(.59,1.06)
      const lean=a+(t<0?PI:0)+between(-1.1,1.1)
      brush(i%4,foot,offset(foot,lean,1.7*h,.52*h),side(lean,1.04*h),0x103935,0x87a842,.15*h)
      const light=i%3===1 ? 0xfff2be : 0xffd654
      for(let j=0;j<4;j++){
        const b=lean+j*2.4
        const p=offset(offset(foot,lean,.66*h,0),b,between(.37,1.6)*h,h*between(.71,1.16))
        const tip=[...p,0xe97d23]
        const spread=between(.19,.37)*h
        paint([...foot,0x184337],[...offset(foot,b,.097,0),0x3d753f],
          [...offset(p,b,.05,0),0xa2ae38],tip)
        for(let k=0;k<4;k++){
          const angle=b+k*PI/2
          const lip=[...offset(p,angle,spread,.071*h),light]
          const edge=[...offset(p,angle+1.32,spread*.81,.034*h),k%2?0xf9af32:light]
          paint(tip,edge,lip)
        }
      }
    }
  }

  beach(270,518,24,10)
  beach(334,562,8,24)
  beach(268,624,30,8)
  beach(200,624,18,8)
  flush('Banyan spring · wet sand')
  for(const site of [
    [252,520,1.3,.14],[258,520,.8,-.28],[265,522,1.9,.35],[275,523,1,.24],[281,524,1.6,.25],
    [332,552,1.25,1.05],[336,560,1.7,1.4],[338,568,.95,1.48],[336.5,577,1.4,1.82],
    [282,621,1.1,-.15],[274,624,2.1,-.46],[261,626,1.4,-.27],[250,628,.84,.1],[243,627,1.6,0],
    [185,623,1.2,.71],[193,624,1.8,.24],[202,626,.91,.34],[210,628,1.5,.05],
  ])shingle(...site)
  for(const site of [
    [113,562,6,1.6],[148,611,5,.61],[172,620,6,.4],[227,627,7,.1],
    [292,616,6,-.43],[314,607,9,-.51],[331,585,4,-1.08],
    [325,546,6,1.04],[303,529,9,.34],[289,524,3,.45],[218,516,4,.17],
  ])outcrop(...site)
  flush('Banyan spring · waterline granite',true)

  // Keep the original planting independent of changes to the stones.
  seed=1316304848
  for(const site of [
    [112,544,9,0],[109,577,11,2],[143,617,8,1],[156,621,11,2,0],[174,628,8,0],
    [188,630,10,1],[219,636,12,0,1],[233,633,10,2],[248,636,8,1],[286,628,10,0],
    [296,624,11,2,0],[306,618,9,1],[320,614,13,0],[331,601,10,2],[339,588,12,0,2],
    [120,535,8,2],[137,521,6,0],[151,517,8,1,1],[181,515,7,2],[212,511,9,0,2],
    [221,509,6,1],
  ])thicket(...site)
  for(const site of [[114,578,5],[166,620,6],[217,630,6],[299,618,6],[331,595,7],[211,516,5]])fern(...site)
  for(const site of [
    [112,551,4],[114,573,3],[138,608,3],[159,615,3],[165,618,4],[182,623,4],
    [211,627,4],[215,628,2],[237,628,4],[241,629,3],[285,620,3],[299,615,4],
    [304,614,2],[323,599,4],[328,594,3],[334,580,4],[339,569,2],[336,558,3],
    [332,553,4],[311,534,4],[294,528,3],[284,524,3],[218,518,3],[223,519,3],
    [250,519,3],[251,520,2],[256,521,2],[261,521,2],[268,521,3],[271,523,2],
    [279,524,4],[282,525,2],[330,549,4],[335,556,3],[338,565,3],[337,575,3],
  ])sedge(...site)
  for(const site of [
    [250,520,3.7,0],[259,521,2,1],[268,521,3,1],[270,522,2,0],[280,524,4,2],
    [333,554,5,0],[337,565,3,1],[338,578,6,2],
  ])thicket(...site)

  // Keep the sightline across the spring to the path and its reflection.
  const walkSeed=seed
  seed=6919
  driftwood([[288,.39,525],[284,.38,527],[279,.26,530],[271,.13,533],[265,-.11,536]],.22,1)
  driftwood([[340,.31,573],[335,.37,576],[331,.19,578],[326,.08,579],[319,-.13,582]],.17,-1)
  for(const site of [
    [284,530,2.8,-.34],[281,532,1.45,-.28],[278,533,.77,.1],
    [330,581,2.1,1.19],[329,584,1.1,1.62],
  ])slab(...site)
  for(const site of [
    [255,516,-.2,5],[263,517,.18,2],[281,519,.29,6],[290,523,.48,3],
    [319,538,.74,4],[335,555,1.19,3],[339,574,1.67,5],[330,592,2.1,3],
    [276,625,-.31,5],[235,630,.17,3],[205,516,.04,4],
  ])wildflowers(...site)
  seed=walkSeed
  flush('Banyan spring · shallows and mossy shelves')

  // Banks rising on either side of the winding footpath. Leave the head
  // of the trail bare where the sand meets the stream.
  for(const site of [
    [319,514,9,.97],[308,491,6,-.57],[321,450,8,-.42],[272,460,7,-.92],
    [261,495,5,.56],[312,409,5,-.58],
  ])outcrop(...site)
  flush('Banyan spring · granite along the fern walk',true)
  seed=3875258947
  for(const site of [
    [337,549,10,2],[328,536,13,0],[316,533,8,1,1],[311,523,12,0],
    [299,519,9,2,0],[291,520,6,1],[286,515,5,0],[305,511,12,0,0],
    [296,502,7,1],[318,502,11,2],[329,518,12,1],[342,522,10,2,2],
    [337,493,16,0],[324,487,13,1],[310,483,8,2,1],[302,484,5,0],
    [318,470,15,2],[306,464,9,0],[333,461,13,1],[318,458,7,1,2],
    [313,450,6,0],[326,440,12,2],[336,434,9,1,1],[347,425,10,0],
    [258,503,6,2],[267,500,6,0,1],[268,492,7,1],[278,485,7,0,2],
    [271,478,10,2],[264,468,13,0],[282,467,6,1],[277,449,14,0,0],
    [288,445,8,1],[287,432,13,2],[300,425,8,0,1],[298,412,10,1],[317,411,6,2],
    [332,538,6,0,1],[344,550,8,0],[337,541,5,1],[345,532,9,2],
    [299,487,5,1],[305,492,4,0],[308,500,6,2],[313,515,6,1],[319,520,7,2],
  ])thicket(...site)
  for(const site of [
    [334,546,6],[314,533,6],[294,523,6],[289,513,6],[263,506,6],
    [275,492,5],[282,476,5],[298,494,5],[304,471,5],[310,449,6],
    [288,451,6],[305,422,5],[339,424,6],
  ])fern(...site)
  // The tide line below the fig has a low fringe of flowering plants.
  // Stagger wider, cooler banks behind them, following the two bends in
  // the stream. Keep the stream and the landing beneath the long arm open.
  for(const site of [
    [72,532,19,3],[65,511,16,3],[81,501,15,3],[84,522,14,2],
    [90,546,13,3],[83,563,18,3],[93,579,11,2],[101,553,8,0],
    [103,535,11,0],[106,523,8,2,0],[106,510,10,3],[113,517,7,0],
    [94,482,18,3],[111,470,17,3],[126,474,12,0],[131,482,8,3],
    [118,490,10,2],[91,463,16,2],[119,455,14,3],[142,438,18,3],
    [146,457,9,2],[163,459,7,0],[172,451,8,3],[190,464,5,2],
    [222,416,17,3],[243,402,18,3],[256,413,15,0],[226,427,10,3],
    [245,434,13,3],[250,451,12,0],[243,466,10,2],[253,476,9,3],
    [238,477,7,3],[243,490,6,2],[255,497,9,0],[252,510,6,0,1],
    [129,510,6,2],[134,518,5,0,0],[141,515,4,1],[144,512,4,2],
    [191,505,5,0],[195,510,4,2,0],[202,509,4,2],[212,506,5,0],
    [222,510,4,1],[231,517,4,0,0],[246,517,4,2],
  ])thicket(...site)
  for(const site of [
    [107,551,6],[102,537,5],[115,528,6],[123,510,9],[131,517,4],
    [142,516,3],[144,510,4],[189,507,4],[201,511,5],[212,509,4],
    [228,514,6],[241,514,4],[253,514,5],[244,447,8],[134,458,7],
  ])fern(...site)
  flush('Banyan spring · fern walk')
}
