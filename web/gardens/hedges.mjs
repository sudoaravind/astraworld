import { bedSurfaces, gardenLight, wash } from './parterres.mjs'
import { west, north, scale } from './plan.mjs'

const { cos, sin, PI } = Math
const rose = [0x6b1746,0xd72b64,0xff6894,0xffcfb8]
const coral = [0x82203c,0xf13a29,0xff7336,0xffca71]
const honey = [0x993032,0xf57813,0xffcc22,0xfff59c]
const ivory = [0x755669,0xe3a76c,0xffecb4,0xfffdeb]
const leaves = [
  [0x09213b,0x0c4149,0x166957,0x419751,0xa2c940,0xf3e965],
  [0x10283c,0x144745,0x337136,0x79ab32,0xc1dd3e,0xffea80],
  [0x0a1d37,0x0b384b,0x125753,0x21836b,0x68be64,0xc7e16b],
]

export default function hedges(group, material, height) {
  const { gradient, brush, finish } = bedSurfaces(group, material)
  const stems=[]
  let seed=19288
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const range=(a,b)=>a+(b-a)*random()
  const offset=([u,h,v],a,r,y)=>[u+cos(a)*r,h+y,v+sin(a)*r]

  // Folded flowers at the lip of the larger sprays. Tilt the entire cup
  // towards the free end of the shoot, with a warm fleck at its centre.
  function flower(base,p,angle,r,ink,light) {
    const point=(a,d,lift)=>offset(p,a,r*d,scale*r*(lift-.52*d*cos(a-angle)))
    const eye=point(angle,0,.42)
    const throat=Array.from({length:6},(_,i)=>point(angle+(i-.5)*PI/3,.19,.03))
    // Keep the green calyx and warm pollen independent of the corolla.
    const calyx=[0,2,4].map(i=>throat[i].slice())
    const pollen=throat.map(p=>p.slice())
    // Keep a stem under the bloom when the brush draws back in close flight.
    const root=Array.from({length:3},(_,i)=>offset(base,angle+(2*i-.5)*PI/3,.1*r,-.055))
    for(let i=0;i<3;i++){
      const j=(i+1)%3
      const [foot,neck]=gradient([leaves[0][1],leaves[0][2],leaves[0][2],leaves[0][1]],
        root[i],calyx[i],calyx[j],root[j])
      // Use the radius perpendicular to the stem. A triangle weighted
      // by area alone pulls the light towards the flared top of each side.
      const a=angle+(2*i-.5)*PI/3, x=-cos(a), z=-sin(a)
      const y=scale*((p[0]-base[0])*x+(p[2]-base[2])*z)/(p[1]-base[1])
      const length=Math.hypot(x,y,z)
      stems.push([foot,neck,x/length,y/length,z/length])
    }
    for(let i=0;i<6;i++){
      const a=angle+i*PI/3
      const left=throat[i], right=throat[(i+1)%6]
      const curl=.13*sin(3*a)
      const l=point(a-.48,.73,.51+curl), m=point(a+.09,range(.9,1.1),.38), b=point(a+.43,.81,.46-curl)
      const fold=point(a,.59,.17+.08*sin(a))
      const tone=2.26+.47*light-.41*cos(a)-.5*sin(a)
      gradient([wash(ink,tone-.67),ink[1],ink[1],wash(ink,tone-.31),wash(ink,tone+.58),wash(ink,tone),ink[1]],
        fold,left,right,b,m,l,left)
      gradient([0xffef97,0xffba28,0xffba28],eye,pollen[(i+1)%6],pollen[i])
    }
  }

  // Each clump has a dark skirt rooted in the bank, then a higher,
  // narrower flush of new growth. Light falls across the northwest tips.
  function shrub(u,v,r,bloom) {
    const base=[u,height(west(u),north(v)),v]
    const light=gardenLight(u,v), tint=random()+.44*light
    const ink=leaves[tint<.32 ? 2 : tint>.7 ? 1 : 0]
    const h=r*scale*range(.64,.99), turn=random()*2*PI
    for(let i=0;i<13;i++){
      const a=turn+2.4*i+range(-.24,.24)
      const sun=light-.62*cos(a)-.78*sin(a)
      const skirt=i<5, crown=i>=10
      const flowers=crown && bloom
      const span=r*range(.75,1.04)*(crown ? .62 : 1)
      const width=span*range(.55,.88)*(flowers && r>=4 ? 1.26 : 1)
      const start=offset(base,a,-.13*r,skirt ? -.17 : crown ? h*.4 : -.04)
      const y=skirt ? range(.09,.37) : crown ? range(.89,1.12) : range(.44,.8)
      const end=offset(base,a,span,h*y)
      const side=[-sin(a)*width,h*range(-.2,.2),cos(a)*width]
      const arch=h*range(.13,.27)
      const key=flowers || ink
      const tone=flowers ? 2.09+.67*sun : skirt ? 1.39+.63*sun : (crown ? 3.59 : 2.64)+.9*sun
      const root=flowers ? wash(key,tone-1.12) : ink[skirt ? 0 : crown ? 2 : 1]
      const tile=Math.floor(random()*4)+(flowers ? 4 : 0)
      brush(tile,start,end,side,root,wash(key,tone),arch)

      // Break up the outer contour with smaller shoots. The central rib
      // of each curved brush runs through this point on its way to the tip.
      const mid=start.map((value,j)=>(value+end[j])*.5)
      mid[1]+=arch
      const d=a+range(-.79,.79), w=width*range(.39,.72)
      const fresh=offset(mid,d,span*range(.57,.86),h*range(.09,.34))
      const edge=[-sin(d)*w,h*range(-.2,.2),cos(d)*w]
      const sparse=(i%2 ? 12 : 8)+(i>>1 & 1)
      // Keep the underside as one mass. Only the loose ends facing the
      // opening break out into butter-yellow and peach.
      const tip=tone+.52+.37*Math.max(0,sun)
      brush(sparse+(flowers ? 2 : 0),mid,fresh,edge,wash(key,tone-.66),wash(key,tip))
      if(flowers && i!==11)flower(base,mid,d,Math.min(.62,r*.083),bloom,light)
    }
  }

  function plant(name,bed) {
    for(const clump of bed)shrub(...clump)
    const {normal}=finish(name).attributes
    for(const [foot,neck,x,y,z] of stems){
      normal.setXYZ(foot,x,y,z)
      normal.setXYZ(neck,x,y,z)
    }
    stems.length=0
  }

  // Positions and radii in the painting. Leave the bend in the palace
  // path open by switching sides east of the gateway.
  plant('Palace gardens · west embankment and gate',[
    [444,106,6],[441,117,9,ivory],[436,126,7],[442,137,8],
    [444,172,6,honey],[439,181,9],[439,194,10,rose],[445,204,5],
    [467,261,6],[476,263,7,rose],[485,266,5],
    [538,276,4],[549,278,6,ivory],[558,279,4],
    [601,259,5],[612,260,6,coral],[622,260,5,coral],[629,260,5],
    [658,258,5,ivory],[666,261,7],[676,260,6,honey],
    [706,259,5],[715,260,6,rose],[725,260,4],[749,258,4,honey],
  ])
  plant('Palace gardens · eastern lawns',[
    [802,282,5,honey],[811,282,6],[822,284,7,rose],[832,282,6],
    [868,282,7],[878,284,9,coral],[889,281,7],[896,280,5,honey],
    [936,278,6],[945,280,8,ivory],[954,277,5],
    [981,278,9],[996,283,11,rose],[1009,280,9,rose],[1018,285,6],
    [1044,270,7],[1053,272,8,honey],[1066,272,10],[1075,275,6],
    [1117,231,11,ivory],[1111,218,6],[1115,205,9],
    [1112,123,7],[1116,110,10,coral],[1113,97,8],[1117,87,5,honey],
  ])

  plant('Temple gardens · flowers at the outer walls',[
    [1169,339,6],[1166,347,7,rose],[1168,357,6],
    [1165,403,8],[1167,415,7,ivory],[1163,424,6],
    [1165,468,7,honey],[1168,477,6],[1169,485,5,rose],
    [1190,275,8],[1202,275,8,coral],[1214,274,6],
    [1295,277,6],[1305,274,9,ivory],[1316,276,7],
    [1511,272,8,rose],[1522,273,8],[1533,283,9,honey],
    [1530,352,6],[1534,361,10,ivory],[1532,375,8],
    [1531,468,7,coral],[1534,481,9],[1531,489,6],
    [1193,577,6],[1199,585,8,rose],[1196,594,5],
    [1507,578,7,rose],[1516,579,7],[1524,574,5],
  ])

  plant('River Market · flowering lanes',[
    [576,777,6],[584,781,5,coral],[606,784,5,honey],
    [684,752,5],[690,756,6,ivory],[700,755,5],
    [740,777,6,rose],[748,781,7],[752,790,4],
    [586,841,7],[596,844,9,honey],[606,848,6],[609,857,5,ivory],
    [665,851,5],[672,850,4,coral],[680,850,3],
    [604,905,5],[606,912,5,rose],[614,916,4],
    [698,935,8],[707,935,7,ivory],[717,939,6],
    [758,945,6,honey],[767,945,6],
    [816,762,4],[819,766,4,coral],
    [903,768,5,ivory],[911,770,5],
    [958,782,5],[963,784,5,honey],[967,787,3],
    [1014,796,5,rose],[1023,795,8],[1035,796,5],
    [1066,821,7],[1077,820,9,ivory],[1088,826,7],
    [1127,853,8,honey],[1138,855,8],[1149,864,9,coral],[1158,874,7],
    // Low planting at the village plinths, clear of the steps and flight lines.
    [625,847,4,ivory],[629,846,2.6],[653,842,3,coral],
    [621,902,3.5],[662,912,4.4,honey],[667,913,3],
    [746,830,3.6,rose],[768,824,2.7],[853,781,3.2,ivory],
    [579,765,3.1],[605,774,3.5,honey],[938,813,3.3],
    [563,865,3.5],[566,866,3,ivory],[569,863,3.6],
    [614,812,3,coral],[649,785,4],[654,787,3.5],
    [701,812,4],[706,814,3,rose],[717,812,5],[723,809,4],
    [713,884,4,honey],[710,882,3],[730,879,4],
    [801,866,4],[806,870,6,honey],[814,874,4.5],
    [844,817,6],[851,820,6,ivory],[860,822,5],[867,823,4],
    [684,936,6],[689,942,7,rose],[699,946,5],[710,949,7],[720,946,5],
  ])
}
