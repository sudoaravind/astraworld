import { trailingOrchids } from './blossoms.mjs'
import { masonry } from './build.mjs'
import { bough } from './wood.mjs'
import { west, north, scale } from './plan.mjs'

// The fused silhouette and trunk collider are in aal.glb. These finer
// shoots use the same metre grid as assets/gardens/banyan/heart.py.
// East, south and height above water, relative to plan (160, 490).
const {cos,sin,PI}=Math
const tau=2*PI
const plan=([x,z,h])=>[160+x/scale,h,490+z/scale]
const side=(a,w,lift)=>[-sin(a)*w/scale,lift,cos(a)*w/scale]
const step=([x,z,h],a,d,lift)=>[x+cos(a)*d,z+sin(a)*d,h+lift]
const mix=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t)
const bark=[0x10192e,0x1b2940,0x372940,0x603737,0x9e5534,0xe49850]
const silk=[0x1e2239,0x43283b,0x89402f,0xd67a37,0xffbe64,0xffe599]
const crowns=[
  [0x09162a,0x0d2838,0x104043,0x1c5948,0x397744,0x719746,0xb5be48,0xe4d763,0xffe999],
  [0x10182d,0x152a3a,0x1e443f,0x355d3d,0x587736,0x8d9d38,0xcdb946,0xf2ce62,0xffeca0],
  [0x09142a,0x10263d,0x113b4c,0x165553,0x287058,0x588d46,0x8fa946,0xc2ce59,0xf9e68a],
]
const paint=(ink,t)=>ink[Math.min(ink.length-1,Math.max(0,Math.round(t)))]

// Continue the two broad breaks in the light baked into the trunk.
function sunPatch([x,z,h]){
  const u=x-.49*h-.26*z+.46*sin(1.3*z-.7*h)
  return Math.max(0,1-Math.abs(u+1.53)/3.4,1-Math.abs(u-9.34)/2.6)
}

export default function banyan(group,material,height){
  const branches=masonry(group,material), hanging=masonry(group,material)
  const {brush,gradient}=hanging
  const soil=([x,z])=>height(west(160+x/scale),north(490+z/scale))
  let seed=184237
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=(a,b)=>a+(b-a)*rand()
  const limb=(batch,path,rad,sides=5,steps=2,ink=bark)=>
    bough(batch,path.map(plan),rad,sides,steps,pick(0,tau),ink)
  const mark=(id,p,q,a,w,roll,ink,lo,hi,bend)=>
    brush(id,plan(p),plan(q),side(a,w,roll),paint(ink,lo),paint(ink,hi),bend)

  // Painted shelves sag at the lip. The return stroke runs across the
  // first one, leaving the branch line visible from beneath.
  function tuft(p,a,r,light,ink){
    const turn=pick(-.5,.5), length=r*pick(.94,1.46)
    const sun=sunPatch(p), low=Math.max(0,Math.min(1,(29-p[2])*.105))
    light+=1.8*sun-.93*low
    const start=step(p,a,-.78*r,-.1*r)
    const lower=step(p,a,length,-r*(pick(.38,.77)+.22*low))
    mark(0|rand()*4,start,lower,a,r*1.07,r*turn,ink,0,light*.45,.32*r)
    mark(0|rand()*4,step(p,a,-.52*r,.03*r),step(p,a-.32,length,.12*r),
      a-.32,r*1.08,-r*.24,ink,light-2.1,light-.2,.4*r)
    mark(0|rand()*4,step(p,a,-.22*r,.16*r),step(p,a+.57,length*.89,r*.22),
      a+.57,r*.87,r*turn,ink,light-1.43,light+.24,.33*r)
    // Small warm hatches break up the tops of sun-facing leaf masses.
    if(light>4.8)for(let k=0;k<5;k++){
      const angle=a+.51*sin(k*4+p[2]), b=step(p,a+1.57,(k-2)*r*.33,.44*r)
      const q=step(b,angle,r*(.64+.23*cos(k*7+p[0])),r*(.23+.12*sin(k*3)))
      mark(12+k%2,b,q,angle,r*.42,r*.117,ink,light-.6,light+1.73,r*.13)
    }
    // The shadow side folds back on itself. A few hanging tips pick up
    // the light through a slit even when the shelf above is in shade.
    if(low>.35 && r>1.8){
      const b=step(p,a,.46*r,-.23*r)
      const tip=step(lower,a+turn,.38*r,-.27*r)
      mark(8,b,tip,a,.53*r,-turn*r,crowns[2],0,2+sun*3,.13*r)
      if(sun>.34)mark(13,mix(b,tip,.48),step(tip,a-.3,.28*r,.06*r),
        a-.3,.31*r,.11*r,ink,2,4+sun*4,.13*r)
    }
    // A rim of separate sprays breaks the plane of each terrace.
    for(let k=0;k<4;k++){
      const theta=a+(k-1.5)*.72+pick(-.31,.31)
      const under=k===0, s=pick(.37,.67)*r, lit=light+pick(-.5,1.5)
      const b=step(p,theta,pick(.24,.74)*r,under?-.28*r:.34*r)
      const q=step(b,theta,s*1.25,s*(under?-.86:pick(-.41,.37)))
      mark((under?8:12)+k%2,b,q,theta,s*.93,s*pick(-.44,.43),
        ink,under?1:lit-1.5,under?light*.59:lit,s*.22)
    }
  }

  // Asymmetric, overlapping fans. Long spokes lean toward the open
  // water. Shorter ones return into the dark body of the crown.
  function shelf(base,end,r,light,key){
    const a=Math.atan2(end[1]-base[1],end[0]-base[0])
    const mid=step(mix(base,end,.53),a+PI*.5,pick(-.78,.78),-.143*r)
    limb(branches,[base,mid,end],[r*.078,r*.055,.065],7,3)
    const ink=crowns[key]
    const count=r>6?9:7
    const forks=[]
    for(let i=0;i<count;i++){
      const theta=a+2.4*i+pick(-.19,.19)
      const dist=r*pick(.48,.94), back=i>count-3
      const q=step(end,theta,dist,(back?-.32:pick(-.2,.05))*r)
      const junction=step(mix(mid,q,.68),theta+.86,.1*r,-.12*r)
      const lit=light-.75*cos(theta)-.28*sin(theta)+pick(-.72,.43)-(back?1.75:0)
      // Layered forks leave at different stations along the leader.
      // The two return branches share a shoulder with the first fan.
      const socket=i<5 ? mix(mid,end,.08+.185*i) : forks[i-5]
      const elbow=step(mix(socket,q,.43),theta+.8,.075*r,-.083*r)
      const wrist=step(mix(socket,q,.78),theta-.7,.053*r,-.057*r)
      limb(hanging,[socket,elbow,wrist,q],[r*.032,r*.02,r*.013,.027],5,3)
      forks.push(elbow)
      tuft(q,theta,r*pick(.35,.56),lit,ink)
      if(i%2===0)tuft(step(junction,theta,.04*r,.18*r),theta+.67,.34*r,lit-.91,ink)
      const low=step(elbow,theta+.52,r*.43,-r*.11)
      mark(i%4,elbow,low,theta+.52,r*.27,r*.16,ink,0,lit*.47,r*.073)
    }
    tuft(step(end,a,0,r*.09),a-.28,.58*r,light+1,ink)
  }

  // The hand-set branch ends overlap the exported scaffold by several
  // diameters, so even a view straight up through a fork has no loose tips.
  for(const args of [
    [[-16,-11,32.4],[-20,-15,35.3],7.8,6.1,0],
    [[-11,-8,30.5],[-5,-9,35.2],7.2,6.2,1],
    [[-15,.6,24.2],[-15,2,29],7.5,5.7,0],
    [[-21,-.8,25.4],[-23,-9,30],6,5.5,2],
    [[-26,-3,28.2],[-31,-3,29.2],7.1,6.1,1],
    [[-25,8,19],[-30,9,22.8],6.2,4.6,2],
    [[-20,6.8,17.6],[-20,15,23.4],6.2,4.9,0],
    [[-10,4,15.45],[-10,12,19.8],5,4.5,1],
    [[-5.4,2.5,13.8],[-10,7.3,16.6],4.1,4.3,2],
    [[5.3,-19.1,30.4],[8.6,-24,33.5],8,5.6,2],
    [[6,-15.3,27.8],[-.3,-19.4,32.3],7.3,5.9,0],
    [[4.2,-12,23.5],[12,-13,28.9],7.2,4.6,2],
    [[-1,-.6,27.6],[1.3,1.4,31],7.8,6.3,1],
    [[-6,-5.2,23.3],[-6,4,26.6],5.5,4.9,2],
    [[18.8,-9.7,24.3],[21,-17.8,30.6],7.5,5.8,0],
    [[29,-15.3,27.3],[33,-17.3,29.1],7.1,5.6,2],
    [[23.8,-3.8,25],[26.4,-8.8,29.1],7.9,5.8,1],
    [[30,1.1,21.5],[38,.35,25.5],7.4,5.1,0],
    [[24.2,8.3,20.7],[31,11,23.6],6,4.8,2],
    [[19.9,7.7,19.4],[20.2,10.5,23.7],5.5,5.7,0],
    [[17.6,3.9,18.5],[16.6,-.1,24.9],6.1,6.1,1],
    [[2.9,12.1,18.5],[8.3,16.3,22.5],5.2,5.8,0],
    [[2.4,8.4,17.6],[-.3,14.6,20.6],4.7,4.6,2],
  ])shelf(...args)

  // Epiphytes grow in cracks, at forks and on the wet side of props.
  // Each frond starts at a common heel, then opens and falls over.
  function fern(origin,size,light){
    const a=pick(0,tau), ink=crowns[2]
    for(let j=0;j<9;j++){
      const q=a+2.4*j, reach=size*pick(.41,1.08)
      const lift=size*(j<5?pick(-.48,.16):pick(.4,.84))
      const tip=step(origin,q,reach,lift)
      mark(8+j%2,origin,tip,q,.32*reach,reach*pick(-.12,.12),
        ink,.35,pick(3.5,light),reach*.39)
      if(j>4)continue
      let last
      for(let k=0;k<=6;k++){
        const t=k/6, bow=t*(1-t)
        const spine=step(origin,q,t*reach,lift*t+1.7*reach*bow)
        const row=[-1,0,1].map(i=>plan(step(spine,q+PI/2,i*reach*(.007+.38*bow),-Math.abs(i)*bow*reach*.19)))
        if(last)for(let h=0;h<2;h++){
          const l=light*(.21+.74*t)-h*.68
          gradient([paint(ink,l-1),paint(ink,l-.7),paint(ink,l+.25),paint(ink,l)],
            last[h],last[h+1],row[h+1],row[h])
        }
        last=row
      }
    }
  }

  // A family of aerial roots suspended along a beam. Young strands taper
  // to free ends, and the older hanging bundles part just above the stream.
  seed=15991
  function curtain(a,b,longest,n,lit){
    const swing=pick(-.7,.7)
    for(let i=0;i<n;i++){
      const f=(i+pick(.09,.89))/n
      const p=mix(a,b,f)
      const length=Math.min(p[2]-soil(p)-.36,longest*(i===1?1:pick(.27,.93)))
      const width=pick(.063,.132)*(i===1?1.4:1)
      const sway=pick(0,tau), phase=pick(0,tau), drape=pick(.19,.54)
      const path=[], radii=[]
      for(let j=0;j<=11;j++){
        const t=j/11, open=1-Math.exp(-5*t)
        const q=step(p,sway+.41*sin(5*t+phase),drape*open,-t*length)
        q[0]+=swing*t+.085*sin(t*13+phase)
        q[1]+=.075*sin(t*9+sway)
        path.push(q)
        radii.push(width*(1-.88*t)*(1+.46*Math.exp(-12*t)+.12*sin(t*19+phase)))
      }
      limb(hanging,path,radii,5,1,lit?silk:bark)
      if(i%2===0){
        const tail=path.slice(3,10).map((u,k)=>step(u,sway+.41*k,.072*k,-k*.055))
        limb(hanging,tail,tail.map((u,k)=>width*(.39-.048*k)),4,1,silk)
      }
      if(i===1 || (i===4 && lit))fern(path[2],pick(.41,.86),lit?7:5)
    }
  }
  for(const args of [
    [[-25,8,19],[-20,6.8,17.6],13,7,false],
    [[-17.5,9,19.6],[-20,12.9,21.1],10.8,4,true],
    [[-14.7,4.25,15.75],[-10,4,15.45],10.3,7,true],
    [[-6.8,3,14.8],[-4.5,2,13.2],5.7,4,false],
    [[2.4,8.4,17.6],[2.9,12.1,18.5],7.8,5,true],
    [[6,15,20],[8.3,16.3,22.7],12.9,6,false],
    [[9.1,3,16.9],[11.8,3.45,17.75],5,3,false],
    [[14.4,3.65,18.3],[17.9,3.9,18.6],13.9,6,true],
    [[19.9,7.7,19.4],[24.2,8.3,20.7],12,7,false],
    [[25.5,2.85,20.3],[29.6,1.18,21.4],17.6,8,true],
    [[30,1.1,21.5],[34,.1,24],11.8,4,false],
    [[16,-4.7,22],[18.8,-9.7,24.3],19.5,4,true],
    [[-6,-5.2,23.3],[-9,-6.4,27],17,4,false],
    [[4.2,-12,23.5],[6,-15.3,27.8],18.2,5,false],
  ])curtain(...args)

  // A few fine emerging props hug the main columns. The bridge sightline
  // and the water between the eastern columns stay completely open.
  function braid(path,r,lit){
    limb(hanging,path,path.map((_,i)=>r*(1+.22*sin(i*2.1))),7,3,lit?silk:bark)
  }
  braid([[13.3,4,17.7],[13.7,4.6,15.4],[13.5,4.1,11.8],[13.8,3.8,7.6],
    [14.7,3.3,5.6],[14.3,3.3,3.2],[14.2,4.3,1.3],[16,6,-.38]],.19,false)
  braid([[26.1,3.3,20.2],[25.8,3.6,17],[26.1,3.4,14],[25.7,3.35,8.1],
    [26.1,4.3,5.5],[27.1,4.1,3.6],[26.8,4.1,2.1],[26.1,4.8,1.42]],.25,false)
  braid([[-16.7,5.3,13.2],[-15.8,5.4,10.5],[-15.4,4.3,7],
    [-15.4,4.2,5.1],[-15.9,5.1,3.3],[-16.6,7,2]],.21,true)

  for(const [p,size,lit] of [
    [[-1.148,5.256,11.374],1.23,7],[[1.163,6.102,6.797],1.5,6],
    [[2.372,10.769,4.223],1.1,7],[[5.011,12.615,2.652],.95,5],
    [[1.049,8.292,4.108],1.35,6],[[-4.587,7.824,4.713],1.23,7],
    [[-7.335,7.489,3.696],1.37,5],[[6.405,5.652,4.355],1.38,6],
    [[8.092,4.813,3.283],.87,6],[[12.235,5.178,3.098],1.54,6],
    [[12.075,4.52,6.065],.91,5],[[15.567,3.313,4.787],1.34,6],
    [[15.171,3.544,2.903],1.27,7],[[17.503,4.884,1.536],1.23,6],
    [[27.456,4.321,2.506],1.26,6],[[26.718,3.036,5.2],1.14,6],
    [[6.064,5.442,16.45],1.6,7],[[10.906,5.951,16.858],1.5,6],
    [[13.355,5.614,18.83],1.35,7],[[18.216,5.422,19.712],1.2,6],
    [[-5.998,4.269,15.27],1.27,6],[[-13.999,4.901,16.208],1.12,6],
  ])fern(p,size*1.26,lit)

  // Low returning twigs. Paired ripe figs sit against the dark undersides
  // of the blades where they can be seen from the two low passages.
  function fig(p,r){
    let last
    for(let j=0;j<=5;j++){
      const t=j/5, f=.054+sin(PI*t)**.71*(1.29-.5*t)
      const row=Array.from({length:7},(_,i)=>step(p,tau*i/7,r*f,(t-1)*r*2.1))
      if(last)for(let i=0;i<7;i++){
        const k=(i+1)%7, lit=i===2 || i===3
        const shades=[0x451d32,0x7d2938,0xbf3823,0xf16425,0xffb444,0xb45126]
        const hue=shades[lit?j:Math.max(0,j-2)]
        gradient([shades[Math.max(0,j-2)],hue,hue,shades[j]],plan(last[i]),plan(last[k]),plan(row[k]),plan(row[i]))
      }
      last=row
    }
  }
  function fruitingSpray(start,end){
    const heading=Math.atan2(end[1]-start[1],end[0]-start[0])
    const neck=step(mix(start,end,.59),heading+1.57,.23,.37)
    limb(hanging,[start,neck,end],[.104,.054,.019],6,4)
    for(let i=0;i<7;i++){
      const a=heading+(i%2?-1:1)*pick(.68,1.43)
      const p=i<3?mix(start,neck,(i+.6)/3):mix(neck,end,(i-3)/3)
      const q=step(p,a,pick(.41,.98),pick(-.36,.11))
      limb(hanging,[p,q],[.027,.011],4,1)
      if(i===3 || i===5){
        fig(step(p,a,.065,-.006),pick(.064,.091))
        fig(step(p,a+2,.044,-.035),.059)
      }
      for(let j=0;j<4;j++){
        const b=a+1.22*j-1.55, size=pick(.34,.82)
        const high=i>3?6:4
        let last
        for(let k=0;k<=6;k++){
          const t=k/6, w=(.009+.28*sin(t*PI)**.79)*size
          const spine=step(q,b,size*t,size*t*(.83-1.24*t))
          const row=[-1,0,1].map(s=>plan(step(spine,b+1.57,s*w,w*(.18*s-.25*Math.abs(s)))))
          if(last)for(let h=0;h<2;h++){
            const tone=high-1.6+1.5*t-h*.87
            const l=paint(crowns[0],tone-1.2), d=paint(crowns[0],tone+.67)
            gradient([l,d,d,l], last[h],last[h+1],row[h+1],row[h])
          }
          last=row
        }
      }
    }
  }
  for(const [a,b] of [
    [[12.7,3.5,15.5],[15,6.4,14.9]], [[8.2,3.6,16.7],[9.3,7.9,16.5]],
    [[5.7,14.8,19.9],[6.9,17.6,18.7]], [[2.4,8.4,17.6],[-.4,11.7,16.5]],
    [[19.9,7.7,19.4],[22.1,11.1,18.3]], [[26.3,3,20.5],[28.1,7.5,19.3]],
    [[-10,4,15.45],[-9.3,7.6,15]], [[-15.5,4.2,15.7],[-16,8.1,15.8]],
  ])fruitingSpray(a,b)

  // Tuck the prop feet into irregular clumps of streamside ground cover.
  for(const [x,z,size] of [
    [-14,8,2],[-7,8.5,1.25],[-10,7.3,1.8],[-19,6,2.1],
    [12.4,6.3,1.2],[15.3,4.7,1.33],[26.3,5.8,1.43],[29.9,4.4,1.24],
    [23.4,-8,1.9],[22.1,-6.5,1.68],[24,-12,1.7],[29,1,1.72],
  ]){
    const y=soil([x,z])
    if(y<.07)continue
    const p=[x,z,y-.16]
    for(let i=0;i<7;i++){
      const a=i*2.4, q=step(p,a,size*pick(.72,1.15),size*pick(.26,.72))
      mark(i%4,p,q,a,size*.66,.21,crowns[i%3],0,i%2?4:5,.43*size)
    }
    fern(p,1.43*size,6.4)
  }

  // Young props bend into the older ones, making uneven pointed arches
  // over the two channels. Keep their toes tucked against the columns.
  // These, like the hanging strands, stay in the non-solid batch.
  for(const path of [
    [[-16.6,5.4,6],[-15.3,5.8,9.6],[-14.2,5.7,12.8],[-11.8,4.9,14.4],[-9,4,15.4]],
    [[-7.5,3.1,6.6],[-8.2,3.8,10.3],[-9.5,4.4,12.4],[-12.1,4.6,14.1],[-14.2,4,15.6]],
    [[4.1,2,7.6],[5.2,3.3,10.4],[6.6,3.7,12.6],[9.6,4.8,14.5],[12,4.2,16.9]],
    [[12,3.8,6.2],[11.4,4.3,9.4],[10.8,4,11.4],[9.1,3.5,13.4],[7,3,15.5]],
    [[14.9,2.6,4],[15.9,3.4,9.1],[16.3,4.5,13.5],[18.4,6.4,16.8],[21.6,7.9,20]],
    [[27.2,2.5,5.2],[26,3.1,10.5],[25.4,4.5,14.4],[23.6,6,17.9],[20,7.7,19.5]],
    [[27,2.4,8.8],[28.3,2.7,13],[28,2,16.7],[29.3,1.8,19.8],[31,.7,22.1]],
  ]){
    const w=pick(.34,.55)
    limb(hanging,path,[w,w*.63,w*.54,w*.85,w*1.37],7,3)
    const [toe,knee,bend,shoulder,join]=path
    const twist=pick(0,tau)
    // A thinner strand crosses the face and parts from the main root.
    const split=step(knee,twist,w*1.8,-.6)
    const heel=step(bend,twist+1.4,w*1.17,.39)
    limb(hanging,[toe,split,heel,shoulder,join],[.24,.097,.13,.19,.27],5,3,
      sunPatch(heel)>.25?silk:bark)
    fern(heel,pick(.74,1.32),4.3+3*sunPatch(heel))
  }

  // The low arm sweeps out above the approach. A long, bare elbow
  // separates two dark fans, with ochre catching just the upper ridge.
  const arm=[[19.9,7.7,19.4],[24.3,10.5,17.9],[27.5,11.6,16.9],
    [31.7,12.4,17.5],[34.6,14.6,18.6],[39.3,15.3,19.3],[42.5,15.1,22.6]]
  limb(hanging,arm,[.81,.62,.47,.38,.23,.12,.033],8,4)
  limb(hanging,[arm[0],[22.8,10.3,18.5],[25,11.2,18.03],[28.8,12,17.28],arm[3]],
    [.26,.24,.14,.085,.023],6,3,silk)
  for(const [base,fork,tip,r,lit] of [
    [arm[1],[25,13.4,19.7],[28.2,15.7,21.3],2.3,4.4],
    [arm[2],[29.4,10.5,16.9],[31.5,10,18],1.8,5.6],
    [arm[3],[33.8,12.4,17.1],[36.3,12.3,17.7],2.1,4.2],
    [arm[4],[36.6,16.1,18.7],[38.3,17.7,18.2],1.7,5.2],
  ]){
    const a=Math.atan2(tip[1]-fork[1],tip[0]-fork[0])
    limb(hanging,[base,fork,tip],[.18,.11,.033],5,3)
    tuft(tip,a,r,lit,crowns[0])
    tuft(fork,a-.83,r*.77,lit-1,crowns[2])
  }
  tuft(arm[5],-.62,2.1,4.6,crowns[2])
  tuft(arm[6],-.12,2.7,6.2,crowns[0])
  curtain(arm[1],arm[2],3.4,5,false)
  curtain(arm[4],arm[5],3.2,3,true)
  trailingOrchids(hanging,arm)
  branches.finish('Aal · secondary boughs',true)
  hanging.finish('Aal · outer crown and aerial roots',false)
}
