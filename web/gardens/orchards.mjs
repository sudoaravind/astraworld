import { bough } from './wood.mjs'
import { masonry } from './build.mjs'
import { west, north, scale } from './plan.mjs'

// The deepest leaves on both flowering and shade trees reflect the river.
// Each crown has a separate sunlit colour, concentrated on the high spurs.
const jade = [0x0e1e36,0x10394c,0x11575a,0x267e5b,0x639e46,0xa9c839,0xd6df56,0xffe989]
const lime = [0x10283d,0x134747,0x296944,0x568f35,0x92ba32,0xccd838,0xffdf50,0xfff2a4]
const rose = [0x30213e,0x662656,0xa43164,0xe44676,0xff6993,0xff94b1,0xffbec2,0xffefd3]
const ivory = [0x20374a,0x426068,0x819791,0xb6c6ae,0xf3e4b7,0xfff2d0,0xfffbdf,0xfffef4]
const bark = [0x1c3047,0x393049,0x583441,0x804438,0xb46639,0xe69d52,0xffcf82]
const {sin,cos,PI}=Math
const tone=(key,t)=>key[Math.max(0,Math.min(key.length-1,Math.round(t)))]
const move=([x,h,z],a,d,y)=>[x+cos(a)*d,h+y,z+sin(a)*d]

export default function orchards(group,material,height) {
  const wood=masonry(group,material), crown=masonry(group,material)

  // Distances within a tree are in fractions of its height. Heading points
  // along the heavy, low bough, away from neighbouring walls and roofs.
  function tree(u,v,size,key,heading,spread=1) {
    const ground=height(west(u),north(v))
    const width=size/scale
    const place=([x,y,z])=>[u+width*x,ground+size*y,v+width*z]
    let seed=u*1663+v
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const pick=(a,b)=>a+(b-a)*random()
    const bloom=key===rose || key===ivory

    // Tilt each section towards the tangent. Uneven ribs carry the bark
    // colours around an elbow and splay into buttresses at the ground.
    function limb(points,radii,a,sides) {
      const main=sides===8
      // Preserve this tree's planting seed across quality levels.
      for(let i=0;i<sides*points.length;i++)random()
      bough(wood,points.map(place),radii.map(r=>r*size),main?12:6,
        main?3:2,a,bark,main?.84:0)
    }

    function tuft(centre,a,r,light) {
      const petals=bloom && (light>4 || random()<.49)
      const ink=petals || !bloom ? key : jade
      const tile=petals ? 4 : 0
      const [x,y,z]=centre
      // One diagonal of light crosses the entire crown. Let the low
      // branches overlap in cool shade, even on the flowering trees.
      const exposure=light+1.45*(y-.7)-.79*x-.97*z
      const sweep=a+.43*sin(heading+7*y)
      const shoulder=move(centre,sweep,.24*r,.08*r)
      const skirt=move(centre,.89,.19*r,-.1*r)
      const mark=(id,p,q,angle,w,tilt,palette,low,high,bow=0)=>{
        const side=[-sin(angle)*w*width,tilt*w*size,cos(angle)*w*width]
        crown.brush(id,place(p),place(q),side,tone(palette,low),tone(palette,high),bow*size)
      }
      // Long scallops hang from the outside of a bough. The two shorter
      // strokes at each lip follow its curve, breaking up the silhouette.
      for(let i=0;i<4;i++){
        const b=a+i*PI/2+pick(-.4,.4)
        const facing=-.63*cos(b)-.78*sin(b)
        const sun=exposure+.91*facing+pick(-.36,.34)
        const foot=move(centre,b,-.4*r,.04*r)
        const hem=move(skirt,b,r*pick(1.03,1.54),r*pick(-.76,-.13))
        const deep=sun*.43
        mark(i,foot,hem,b,1.07*r,pick(-.42,.42),jade,deep-1.79,deep+.39,.26*r)
        const rise=(petals ? pick(.43,.9) : pick(.16,.68))+.17*facing
        const arc=b+.24+.34*sin(sweep-b)
        const top=move(shoulder,arc,r*pick(.93,1.37),rise*r)
        const root=move(centre,arc,-.46*r,-.19*r)
        mark(tile+i,root,top,arc,.94*r,pick(-.46,.46),ink,sun-2.48,sun+.61,.37*r)

        const lip=move(top,arc,-.53*r,.02*r)
        const spray=arc+pick(-.63,.81)
        const tip=move(lip,spray,.84*r,pick(-.24,.51)*r)
        const gleam=facing>.27 ? 2.01 : .91
        mark((petals?14:12)+i%2,lip,tip,spray,.32*r,pick(-.91,.82),ink,sun-.34,sun+gleam)
        const flare=move(lip,spray-.64,.68*r,r*(.29+.19*cos(3*b)))
        mark((petals?10:8)+i%2,shoulder,flare,arc,.46*r,.47*sin(b),ink,sun-1.36,sun+1.12)
        const twig=move(centre,b,.68*r,.03*r)
        const end=move(hem,b+.49,.26*r,-.19*r)
        mark(i%2?13:8,twig,end,b+.18,.36*r,pick(-1.1,.77),jade,deep-.64,deep+1.21)
      }
      // Lay the last wash towards the light, across the joins in the fan.
      for(let i=0;i<2;i++){
        const b=-2.25+.61*sin(sweep)+(i ? 1.03 : 0)
        const start=move(centre,b,-.94*r,.21*r)
        const tip=move(shoulder,b,1.04*r,pick(.49,.89)*r)
        const shade=i && !petals && exposure<3.8
        mark(shade ? 13 : tile+i+2,start,tip,b,(i ? .69 : 1.03)*r,pick(-.38,.28),ink,
          exposure-1.82,exposure+(i ? .51 : 1.32),i ? 0 : .4*r)
      }
    }

    const foot=[0,-.047,0]
    const knee=move([0,0,0],heading,.021,.084)
    const heel=move([0,0,0],heading-.3,.006,.026)
    const fork=move(knee,heading-.51,pick(.046,.084),.203)
    const neck=move(fork,heading+2.31,.064,.12)
    const waist=move(neck,heading+3.85,.08,.133)
    const bend=move(waist,heading+.67,.102,.158)
    const crest=move(bend,heading+2.13,.059,pick(.075,.15))
    limb([foot,heel,knee,fork,neck,waist,bend,crest],[.089,.061,.05,.037,.031,.023,.016,.006],heading,8)

    const light=key===jade?4.4:5.31
    const radius=pick(.2,.237)*Math.sqrt(spread)
    tuft(crest,heading,1.13*radius,light)
    for(let i=0;i<4;i++){
      const a=heading+i*PI/2+pick(-.19,.19)
      const start=[fork,neck,neck,waist][i]
      const reach=[.51,.354,.474,.315][i]*spread*pick(.89,1.13)
      const lift=[.52,.61,.662,.708][i]+pick(-.045,.04)-start[1]
      const elbow=move(start,a-.36,.31*reach,.51*lift)
      const crook=move(start,a+.04,.73*reach,.66*lift)
      const end=move(start,a,reach,lift)
      limb([start,elbow,crook,end],[.025,.019,.012,.005],a,5)
      const sun=light-.96-.56*cos(a)-.74*sin(a)+pick(-.38,.48)
      tuft(end,a,radius*pick(.92,1.1),sun)
      if(i===3)continue
      const spur=a+1.17
      const join=move(elbow,spur-.36,.124*spread,.064)
      const bud=move(join,spur+.1,.16*spread,pick(.028,.137))
      limb([elbow,join,bud],[.011,.008,.003],spur,4)
      tuft(bud,spur,.87*radius,sun+.31)
    }
  }

  for(const [,area,trees] of plots) {
    for(const site of trees)tree(...site)
    wood.finish(area+' · orchard limbs')
    crown.finish(area+' · orchard crowns',false)
  }
}

// The crowns are painted cutouts. Batch the opaque windfalls with the
// district's palm fronds so they keep their folds right up to the bird.
export function windfalls(district,{patch,fold,fruit,press}) {
  function pile(u,v,size,key,heading) {
    let seed=u*4973+v*7129
    const pick=(a,b)=>a+(b-a)*(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
    const drift=heading+pick(-.74,.74)
    const bed=patch(u,v,drift)
    const reach=.104*size+.41
    const [x,y,z]=bed(reach,0).xyz
    if(y<.22)return
    const flower=key===rose || key===ivory
    const ochre=[0x482936,0x844331,0xc37638,0xefbd60]
    const green=[0x112e32,0x254d38,0x678331,0xb6c743]

    // Two unequal drifts caught against a buttress. A raised midrib
    // catches the light even when the rim has curled under the leaf.
    const count=Math.min(8,Math.round(size*.8))
    for(let i=0;i<count;i++) {
      const far=i>=count-3
      const [a,h,b]=bed(reach+pick(-.24,.26)+(far?.43:0),
        (far?.56:0)+pick(-.21,.21)).xyz
      if(h<.17)continue
      const d=drift+pick(-1.6,1.6)+(far?2.6:0)
      const p=patch(a,b,d), l=pick(.29,.61)*(far?.78:1)
      const w=l*pick(.17,.28), curl=pick(-.6,.6)*w
      const [dark,edge,lit,vein]=pick(0,1)<.35 ? ochre : green
      const root=p(0,0,-.006,dark), tip=p(l,curl*1.6,pick(.008,.082),lit)
      const mid=p(.39*l,0,.84*w,lit), end=p(.74*l,curl,.55*w,vein)
      press(mid.xyz,w)
      for(const s of [-1,1]) {
        const shoulder=p(.32*l,s*w,pick(.006,.044),s<0?dark:edge)
        const rim=p(.7*l,curl+s*.71*w,pick(.004,.063),s<0?edge:lit)
        fold(root,shoulder,mid)
        fold(mid,shoulder,rim,end)
        fold(end,rim,tip)
      }
    }

    if(flower) {
      const p=patch(x,z,drift), centre=p(0,0,.034,0xffbb34)
      press(centre.xyz,.114)
      const lip=p(0,0,.076,0xffe381)
      for(let j=0;j<5;j++) {
        const a=j*2*PI/5
        const petal=(d,r,h,ink)=>p(cos(a+d)*r,sin(a+d)*r,h,ink)
        const l=petal(-.6,.116,-.005,key[3]), r=petal(.6,.116,.012,key[4])
        const t=petal(.16,.153,pick(.038,.09),key[6])
        fold(centre,l,t)
        fold(centre,t,r)
        fold(lip,petal(-.65,.046,.036,key[3]),petal(.65,.046,.036,key[4]))
      }
    } else if(pick(0,1)<.62) {
      const pos=bed(reach+.36,-.23).xyz
      if(pos[1]>.22)fruit(pos,drift+1.21,pick(.09,.126),
        key===lime ? [0x4a3026,0x8e6724,0xe7b927,0xffec76] :
          [0x642a34,0xba4530,0xf9942e,0xffdf6d])
    }
  }

  for(const [region,,trees] of plots) {
    if(district===region)for(const site of trees)pile(...site)
  }
}

const plots=[
  ['Palace','Palace west courts',[
    // The wall road curves between these trees and the water.
    [505,270,10.8,jade,2.4],
    [545,280,6.4,rose,1.07],
    [610,261,8.6,rose,.85],
    [530,101,9.8,jade,.84],
    [646,83,13.2,lime,2.8],
    [663,177,6.7,ivory,4.62,.76],
    [740,115,11.8,jade,1.38,.89],
  ]],
  ['Palace','Palace east courts',[
    [917,147,9.1,lime,1.71,.87],
    [1037,164,10.4,jade,1.41,.83],
    [1084,230,6.9,rose,.72,.73],
    [994,277,11.7,jade,1.22],
    [891,283,7.1,rose,2.21],
    [1084,294,10.7,ivory,2.63],
  ]],
  ['Court','Temple approaches',[
    // Outer banks only. The court and stepped tank have their own garden.
    [1148,414,10.8,jade,3.41,.85],
    [1553,566,11.1,rose,2.61],
    [1547,488,11.6,jade,-.56,.74],
  ]],
  ['Market','River Market',[
    [570,825,8.2,lime,2.88,.84],
    [750,792,8.4,jade,-.7,.73],
    [823,813,9.2,lime,2.21,.76],
    [1044,914,7.7,jade,1.01,.74],
    [1117,845,9.5,rose,-.74],
    [1166,866,10.6,jade,.18],
    // Shade the forks between the houses while keeping the bridge axis open.
    [690,754,7.5,jade,3.55,.80],
    [715,810,7.4,lime,.93,.72],
    [805,868,8.6,jade,1.83,.86],
    [854,819,7.9,lime,.05,.84],
    [603,924,6.2,rose,.81,.76],
    [690,936,7.6,jade,2.82,.93],
    [708,941,8.9,rose,1.36,.88],
  ]],
]
