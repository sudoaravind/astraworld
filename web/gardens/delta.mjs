import { bough } from './wood.mjs'
import { masonry } from './build.mjs'
import { west, north, scale } from './plan.mjs'

const { sin, cos, PI } = Math
const turn = 2*PI
const bark = [0x192639,0x423240,0x794637,0xbc7142,0xf1b460]
const wetBark = [0x102a37,0x243c40,0x5d4741,0x9e6741,0xd29b56]
const greens = [
  [0x0a2135,0x0b3947,0x11534d,0x20764f,0x539c3d,0xa4c73b,0xe8df63],
  [0x0e243c,0x10384d,0x15595c,0x238366,0x5fae58,0xa2ce58,0xe1e57c],
  [0x0b2536,0x103e42,0x1c5744,0x397b39,0x7fa735,0xc5ce39,0xffdf69],
]

// The tidal fringe is broken into small stands. Leave the lee beach
// open for the line of palms, with gaps across the spine of the spit.
const tide = [
  [1216,830,6],[1242,833,9],[1270,844,7],
  [1328,862,10],[1346,870,5],[1372,880,8],
  [1438,908,6],[1451,916,10],[1483,940,7],
  [1530,968,9],[1572,1002,6],[1609,1044,8],[1647,1098,5],
  [1365,1062,8],[1391,1076,6],[1420,1101,10],
  [1498,1127,6],[1527,1130,8],[1550,1129,5],[1607,1125,9],[1629,1119,6],
]
const ridge = [
  [1229,863,11],[1266,887,9],[1306,906,12],[1347,919,13],
  [1325,954,8],[1360,993,9],[1382,939,10],[1401,963,12],
  [1421,1018,14],[1455,1044,9],[1474,982,11],[1519,1008,12],
  [1502,1066,10],[1541,1057,14],[1588,1089,11],
]

export default function delta(group,material,height) {
  const trunks=masonry(group,material), detail=masonry(group,material)
  const fallen=group.userData.fallen ||= []
  let seed=2361
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const vary=(a,b)=>a+(b-a)*rand()
  const soil=(u,v)=>height(west(u),north(v))
  const at=([x,y,z],a,r,h=0)=>[x+cos(a)*r/scale,y+h,z+sin(a)*r/scale]
  const foot=([x,,z])=>[x,soil(x,z)-.36,z]
  const side=(a,r,h)=>[-sin(a)*r/scale,h,cos(a)*r/scale]

  // Tilt each section in the plane of its bend. A pale upper ridge and
  // dark underside carry around the knee as a prop root turns down.
  function limb(batch,a,n,points,radii) {
    const wood=batch===detail && points.at(-1)[1]<points[0][1] ? wetBark : bark
    bough(batch,points,radii,n+3,2,a+rand()*turn,wood,batch===trunks?.66:0)
  }

  // Only the toes on the tidal shelf collect silt. Run the little ridges
  // parallel to the waterline, with a root looping out of the eroded side.
  function rootBed([x,,z],a,radius) {
    const y=soil(x,z)
    if(y<.04 || y>.7)return
    const angle=Math.atan2(soil(x,z+3)-soil(x,z-3),soil(x+3,z)-soil(x-3,z))
    const c=cos(angle), s=sin(angle), size=.48+radius*2
    const along=sin(angle-a)<0 ? -size : size
    const bed=(u,v,h)=>{
      const p=x+(s*u*along+c*v*size)/scale, q=z+(s*v*size-c*u*along)/scale
      return [p,soil(p,q)+h*size,q]
    }
    function silt(u,v,r) {
      const high=bed(u,v,.23*r), edge=[], foot=[]
      // Follow the oval, allowing for the meadow's soft border so the
      // tips meet the rim without flickering through the clay.
      for(const offset of [-.39,0,.39]){
        const [x,,z]=bed(u+offset*r,v,0)
        fallen.push([west(x),north(z),size*r*.39-.07])
      }
      for(let i=0;i<7;i++){
        const t=i*turn/7+a, w=r*(1+.13*sin(3*t+a))
        const dx=w*cos(t), dz=w*.59*sin(t)
        foot.push(bed(u+dx,v+dz,-.16))
        edge.push(bed(u+dx*.79,v+dz*.81,r*(.11+.05*cos(t*2))))
      }
      const clay=edge.map(([u,y,v])=>y<.18 ? 0x285050 : u+v<high[0]+high[2] ? 0xc88347 : 0x75493d)
      for(let i=0;i<7;i++){
        const j=(i+1)%7
        detail.gradient([0x213839,clay[i],clay[j],0x213839],foot[i],edge[i],edge[j],foot[j])
        detail.gradient([0xdb9e56,clay[j],clay[i]],high,edge[j],edge[i])
      }
    }
    silt(.15,.03,.77)
    silt(.94,-.18,.42)
    const arch=bed(.57,-.24,.31+.08*cos(a))
    bough(detail,[bed(-.12,0,-.27),bed(.18,0,.14),arch,
      bed(.85,-.26,.21),bed(1.13,-.17,-.29)],
      [.13,.14,.093,.068,.044].map(w=>w*size),5,1,a,wetBark)
    if(radius>.17){
      bough(detail,[arch,bed(.71,-.47,.12),bed(.81,-.63,-.32)],
        [.065,.042,.021],4,1,a,wetBark)
    }

    // Curled leaves lodged against the root. Fold a warm spine over a
    // darker underside, with one end pressed into the bank.
    function litter(u,v,length,tint) {
      const tail=bed(u,v,-.045), tip=bed(u+length,v+.13,.11)
      const middle=u+.53*length
      const ring=[bed(middle,v-.04,.067),bed(middle,v+.07,.123),
        bed(middle,v+.16,.085),bed(middle,v+.06,.035)]
      const ink=[0x987034,tint,0x997337,0x68412c]
      for(let i=0;i<4;i++){
        const j=(i+1)%4
        detail.gradient([0x4f3b28,ink[i],ink[j]],tail,ring[i],ring[j])
        detail.gradient([tint,ink[j],ink[i]],tip,ring[j],ring[i])
      }
    }
    litter(.45,.17,.43,0xd99a39)
    if(cos(a)>0)litter(-.46,.24,-.31,0xa3973e)
  }

  function stilt(base,a,span,radius,split){
    const elbow=at(base,a+vary(-.22,.22),span*.53,-span*.07)
    const end=foot(at(base,a,span))
    const knee=at(base,a,span*.88,(end[1]-base[1])*.38)
    limb(detail,a,3,[base,elbow,knee,end],[radius,radius*.82,radius*.53,radius*.31])
    rootBed(end,a,radius)
    if(split){
      const fork=a+vary(.65,1.34)
      const toe=foot(at(elbow,fork,.82*span))
      const joint=at(elbow,fork+.26,.57*span,(toe[1]-elbow[1])*.3)
      limb(detail,fork,3,[elbow,joint,toe],[radius*.53,radius*.39,radius*.22])
    }
  }

  function crown(p,a,r,ink,count,high){
    // Light breaks across whole stands. Keep the lee boughs in the
    // same cool wash, with shorter yellow-green strokes on the crest.
    const gap=.58*sin(.049*p[0]-.024*p[2])+.33*cos(.081*p[2]+.022*p[0])
    const light=(high ? 4 : 2.65-.51*cos(a)-.54*sin(a))+gap
    for(let i=0;i<count;i++){
      const t=a+i*2.4+vary(-.25,.25), low=i<count*.32
      const sun=-.61*cos(t)-.79*sin(t)
      const level=low ? 0 : Math.max(1,Math.min(5,Math.round(light+sun+vary(-.3,.3))))
      const start=at(p,t,-r*.28,low ? -.08*r : .08*r)
      const reach=r*vary(.84,1.23)
      const drop=low ? vary(-.71,-.43) : vary(-.34,.09)+.14*sun
      const end=at(p,t,reach,r*drop)
      const arch=r*(low ? .17 : .36+.09*sun)
      const width=side(t,r*vary(.6,.89),r*(vary(-.21,.21)+.17*sin(t-a)))
      detail.brush(i%4,start,end,width,ink[Math.max(0,level-2)],ink[level+1],arch)
      if(i%3===1){
        // Split a little spray off the arched brush at its midpoint.
        const tip=at(p,t,(reach-r*.28)*.5,arch+(start[1]+end[1])*.5-p[1])
        const angle=t+vary(-.57,.57)
        detail.brush(8+i%2,tip,at(tip,angle,r*.69,r*vary(-.35,.13)),
          side(angle,r*.32,r*.13),ink[level],ink[Math.min(6,level+2)])
      }
    }
  }

  function tree(x,z,h,tidal) {
    const old=tidal && h>=8
    const ink=greens[Math.floor(rand()*greens.length)]
    const base=[x,soil(x,z),z]
    // Keep the solid bole uphill. The outer limbs can reach right over the water.
    const a=tidal ? Math.atan2(soil(x,z+9)-soil(x,z-9),soil(x+9,z)-soil(x-9,z))
      +vary(-.87,.87) : rand()*turn
    const r=h*(tidal ? .047 : .037)
    const knee=at(base,a+1,.08*h,.24*h)
    const fork=at(knee,a,.14*h,.19*h)
    const leader=at(fork,a-.7,.21*h,.39*h)
    limb(trunks,a,5,[foot(base),knee,fork,leader],[r*1.22,r,r*.79,r*.15])
    const props=old ? 6 : tidal ? 4 : 2
    for(let i=0;i<props;i++){
      const angle=a+i*turn/props+vary(-.32,.32)
      const spread=h*(tidal ? vary(.31,.48) : vary(.17,.26))
      stilt(i%3===1 && tidal ? fork : knee,angle,spread,r*vary(.4,.68),old && i%2===0)
    }
    const arms=old ? 3 : 2
    for(let i=0;i<arms;i++){
      const angle=a+1.3+turn*i/arms+vary(-.4,.4)
      const elbow=at(fork,angle+.3,h*.26,h*.045)
      const tip=at(elbow,angle-.23,h*.18,h*vary(.11,.25))
      limb(detail,angle,4,[fork,elbow,tip],[r*.63,r*.4,r*.11])
      crown(tip,angle,h*vary(.36,.48),ink,old ? 9 : 7,false)
      if(old){
        if(i===1)stilt(elbow,angle+.4,h*.25,r*.39,true)
        // Young shoots under the heavier boughs catch reflected green.
        for(const sign of [-1,1]){
          const t=angle+sign*1.13
          const end=at(elbow,t,h*.21,-.16*h)
          detail.brush(8+i%2,elbow,end,side(t,h*.11,sign*r),ink[0],ink[3],r*.9)
          detail.brush(12+i%2,at(elbow,t,h*.16,-.08*h),
            at(end,t,h*.07,-.04*h),side(t,h*.08,-sign*r*.6),ink[2],ink[4])
        }
      }
    }
    crown(leader,a,h*.5,ink,old ? 12 : 8,true)
  }

  for(const [name,positions] of [['Tidal mangroves',tide],['Estuary ridge',ridge]]){
    for(const [x,z,h] of positions)tree(x,z,h,positions===tide)
    trunks.finish(name+' · trunks')
    detail.finish(name+' · prop roots and boughs',false)
  }
}
