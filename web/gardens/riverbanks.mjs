import { masonry } from './build.mjs'
import { west, north, scale } from './plan.mjs'
import { bough } from './wood.mjs'

const jade = [0x0f343a,0x1a6254,0x439d66,0xa4d954]
const fern = [0x123d38,0x21634c,0x5ea33e,0xcfe951]
const myrtle = [0x133438,0x2d7048,0x89ac39,0xffdf64]
const bark = [0x242935,0x3a3134,0x69402f,0x945638,0xc88d50]
const bleached = [0x353138,0x66463a,0x9b7352,0xc6a772,0xedd596]

export default function riverbanks(group, material, height) {
  const batch = masonry(group, material)
  const { gradient, brush, finish } = batch
  const fallen = group.userData.fallen ||= []
  const { sin, cos, floor } = Math
  let seed = 27037
  const rand = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296
  const range = (a,b) => a + rand()*(b-a)
  const pick = list => list[floor(rand()*list.length)]
  const soil = (u,v) => height(west(u),north(v))
  const press = ([u,,v],radius) => fallen.push([west(u),north(v),radius])

  // A low fan trails over the water. Shorter upright sprays break its crest.
  function shrub([u,y,v],r,colors,bloom,dx,dz) {
    const turn = rand()*6.28
    for(let i=0;i<8;i++) {
      const a = turn+i*2.4, x = cos(a), z = sin(a)
      const upper = i>=5, sunlit = x+z<-.36
      const outward = Math.max(0,x*dz-z*dx)
      const reach = r*(upper ? range(.31,.81) : range(.78,1.3)+.21*outward)
      const w = r*range(.53,.89)
      const tip = upper ? y+r*(range(.16,.27)-.09*outward)
        : Math.max(-.12,y*(1-outward)+r*range(-.03,.09))
      const base = [u-x*r*.13,y-.24,v-z*r*.13]
      brush(floor(rand()*4),base,[u+x*reach,tip,v+z*reach],[-z*w,r*range(-.07,.07),x*w],
        colors[upper ? 1 : 0],colors[(upper ? 2 : 1)+(sunlit ? 1 : 0)],r*(range(.07,.135)-.04*outward))
    }
    if(bloom) {
      const gold = rand()<.62
      for(let i=0;i<2;i++) {
        const a=turn+i*2.4, x=cos(a)*r, z=sin(a)*r
        brush(14+i,[u,y,v],[u+x,y+r*.35,v+z],[-z*.61,.13,x*.61],
          gold ? 0xff9c32 : 0xe73243,gold ? 0xffef9c : 0xffa892,r*.08)
      }
    }
  }

  // Start below the shrub, arch away from the slope and bury the tips
  // beneath the wet lip. The little side root shares the middle knuckle.
  function roots(plant,r) {
    for(let i=-1;i<=1;i++) {
      const bend=range(-.24,.24), span=range(.86,1.23)
      const w=r*scale*(i===0 ? .118 : .086)
      const root=(t,h,s=0)=>plant(r*(i*t*.76+sin(t*5)*bend+s),r*(.74-t*span),h*w)
      const knot=root(.54,1.07)
      bough(batch,[root(0,-1.8),root(.22,.88),root(.36,1.42),knot,root(.79,.52),root(1,-1.4)],
        [w,1.14*w,w,.79*w,.46*w,.24*w],5,1,i+bend,bark)
      if(i===0){
        const side=bend<0 ? -1 : 1
        bough(batch,[knot,root(.68,.54,.24*side),root(.86,-.77,.39*side)],
          [.51*w,.32*w,.1*w],4,1,bend,bark)
      }
    }
  }

  // A stripped limb caught in a reed bed. Its heavy end is embedded
  // uphill and the slender fork settles into the shallows.
  function driftwood(plant,r,side) {
    const twist=sin(r*2.5), w=r*scale*(.051+.009*twist)
    const point=(s,t,h)=>plant(s*side*r,t*r,h*w)
    const butt=point(-.72,.38,-1.6), crook=point(-.41,.21,1)
    const fork=point(.19,-.05,1.38+.58*twist), tip=point(.63,-.21,.75)
    for(const t of [.14,.35,.56,.77,.98]){
      const x=butt[0]+t*(crook[0]-butt[0]), z=butt[2]+t*(crook[2]-butt[2])
      press([x,0,z],w*.53)
    }
    bough(batch,[butt,crook,fork,tip,point(1.07,-.28,-.38)],
      [1.23*w,w,.83*w,.59*w,.37*w],6,1,side,bleached)
    bough(batch,[fork,point(.51,-.36,1.28),point(.69+.2*twist,-.43,.82-.56*twist)],
      [.62*w,.41*w,.24*w],5,1,r,bleached)
    bough(batch,[crook,point(-.25,.22,3.16+twist)],[.55*w,.29*w],4,1,r,bark)
    if(twist<0)bough(batch,[tip,point(.74,-.19,2.17)],[.37*w,.19*w],4,1,r,bleached)
  }

  function stone(at,x,z,r) {
    const centre=at(x,0,z), [u,,v]=centre, base=soil(u,v)
    const tilt=range(-.23,.23), h=r*range(.13,.25)
    const big=r>3
    // Only the dry shoulders need to hold down the meadow.
    if(base>.04){
      press(centre,r*scale*.59)
      if(big)for(const s of [-.44,.44])press(at(x+s*r,0,z+s*r*tilt),r*scale*.41)
    }
    const n=floor(range(5,8)), start=rand()*6.28
    const top=at(x-r*.14,base+h,z+r*.1), rim=[], foot=[]
    const flank=big ? [] : foot
    for(let i=0;i<n;i++){
      const a=start+6.283*i/n+rand()*.29, size=r*range(.79,1.13)
      const du=cos(a)*size, dv=sin(a)*size*.79+tilt*du
      const k=range(.65,.88)+tilt*du/r*.44
      foot.push(at(x+du*.94,-.45,z+dv*.94))
      if(big)flank.push(at(x+du,base+h*(k-.49),z+dv))
      rim.push(at(x+du*.67-r*.08,base+h*k,z+dv*.64+r*.07))
    }
    const cap=pick([0xb18d75,0xcf9162,0xd5ac79,0x939464])
    const moss=r>4 && tilt>0, wet=0x16383d
    // Carry one colour round each corner, including at the last seam.
    // Otherwise the change from moss to bare stone cuts through a facet.
    const shade=flank.map(([,y])=>pick(y<.14
      ? [0x21454b,0x28494a,0x223d43] : [0x80574c,0x87554a,0x65535a]))
    const edge=rim.map(([x,,z],i)=>{
      const lit=x+z<u+v-r*.44
      return moss && i<3 ? (lit ? 0xacc951 : 0x487448) : (lit ? 0xf6ca87 : cap)
    })
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      if(big)gradient([wet,shade[i],shade[j],wet],foot[i],flank[i],flank[j],foot[j])
      gradient([big ? shade[i] : wet,edge[i],edge[j],big ? shade[j] : wet],flank[i],rim[i],rim[j],flank[j])
      gradient([moss ? 0x899945 : cap,edge[j],edge[i]],top,rim[j],rim[i])
    }
  }

  // Short tails of shingle follow the receding water on one side of a
  // boulder. The smallest pebbles still have a dark belly and a bevel.
  function shingle(plant,r,side) {
    for(const [s,t,w] of [[1.17,.08,.138],[1.38,.18,.097],[1.29,.02,.062]]){
      const [u,y,v]=plant(side*r*s,r*t)
      if(y<.03)continue
      const size=r*w, rim=[], tip=[u-size*.18,y+size*.18,v]
      const bottom=[u,y-size*.53,v]
      press(bottom,size*scale*.52)
      for(let i=0;i<5;i++){
        const a=r+i*1.257
        const x=u+cos(a)*size, z=v+sin(a)*size*.7
        rim.push([x,.38*y+.62*soil(x,z)+size*(.03+.045*sin(a*2)),z])
      }
      for(let i=0;i<5;i++){
        const a=rim[i], b=rim[(i+1)%5]
        gradient([0x344146,0x907360,0x907360],bottom,a,b)
        gradient([0xd3ae7c,0x907360,0x907360],tip,b,a)
      }
    }
  }

  // The tallest leaves turn together along the water. Alternate their
  // curved ribbons with pairs of shorter strokes spread across the foot.
  function reeds([u,y,v],h,light,dx,dz,wind) {
    const start = rand()*6.28
    const depth=y===0 ? .32 : .09
    const point=(s,t,lift)=>[u+h*(dx*s-dz*t),y+lift,v+h*(dz*s+dx*t)]
    for(let i=0;i<6;i++){
      const a=start+i*2.4, x=cos(a), z=sin(a)
      const stalk=h*range(.76,1.28), reach=range(.68,2.35)
      const s=.66*x, t=.41*z
      const base=point(s,t,-depth)
      if(base[1]>0)base[1]=Math.min(base[1],soil(base[0],base[2])-.04)
      if(i%2===0){
        const blade=(f,w,k)=>point(s+f*(wind+x*reach)-z*w,
          t+f*(z*reach-.44)+x*w,stalk*k)
        const l=blade(.13,-.17,.46), r=blade(.13,.17,.49)
        const p=blade(.52,-.105,.87), q=blade(.52,.105,.89)
        const tip=blade(1,.06,1.38-.24*reach)
        const sun=i===0 || x+z<-.57
        const edge=sun ? 0xc7ce53 : 0x9ab644
        gradient([0x103d40,0x396d43,0x65913d],base,l,r)
        gradient([0x396d43,0x599042,edge,0x65913d],l,p,q,r)
        gradient([0x599042,edge,sun ? light : 0xa6bd52],p,q,tip)
      }else{
        for(const side of [-1,1]){
          const sweep=wind*.62+x*reach+side*.76
          const low=(f,w,k)=>point(s+f*sweep+w,t+f*(z-1.19)-w*x,stalk*k)
          const p=low(.31,-.22,.34), q=low(.31,.22,.39)
          gradient([0x10383c,0x205e4b,0x52883e],base,p,q)
          gradient([0x205e4b,0x52883e,side<0 ? 0x669e4c : 0xa6bd41],p,q,
            low(1,0,.68-.14*reach+.12*side))
        }
      }
    }
    if(rand()<.37) {
      const stalk=(t,w,a)=>point(w*cos(a)+wind*t*t*.34,w*sin(a)-.32*t,h*t)
      const tip=stalk(1.48,0,0)
      for(let i=0;i<3;i++){
        const a=start+i*2.094, b=start+(i+1)%3*2.094
        const neck=stalk(1.09,.049,a), other=stalk(1.09,.049,b)
        const p=stalk(1.23,.15,a), q=stalk(1.23,.15,b)
        gradient([0x355537,0x977c38,0x977c38,0x355537],stalk(-depth/h,.07,a),neck,other,stalk(-depth/h,.07,b))
        gradient([0x977c38,0xd79538,0xd79538,0x977c38],neck,p,q,other)
        gradient([0xffed9b,0xd79538,0xd79538],tip,q,p)
      }
    }
  }

  // Each guide runs with land to the right. Locate the actual wet edge on
  // the relief, then plant in a local frame along and across the bank.
  function drift(points,palette,size,rootChance) {
    let d=range(6,14)
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1], [c,e]=points[i]
      const length=Math.hypot(c-a,e-b), dx=(c-a)/length, dz=(e-b)/length
      for(;d<length;d+=range(19,44)){
        const x=a+d*dx, z=b+d*dz
        const ground=t=>soil(x-dz*t,z+dx*t)
        let wet=-12, dry=12
        if(ground(wet)>0 || ground(dry)<.18)continue
        for(let j=0;j<7;j++){
          const t=(wet+dry)/2
          if(ground(t)>.04)dry=t
          else wet=t
        }
        const at=(s,h,t)=>[x+dx*s-dz*(dry+t),h,z+dz*s+dx*(dry+t)]
        const plant=(s,t,lift=0)=>{
          const [u,,v]=at(s,0,t)
          return [u,soil(u,v)+lift,v]
        }
        const type=rand(), colors=pick(palette)
        const r=size*range(6.3,10.2)
        if(type<.52){
          // Keep sprays on the narrow village bank below the shutters.
          const radius=x>710 && x<1020 && z>730 && z<780 ? Math.min(r,5) : r
          shrub(plant(0,radius*.53),radius,colors,rand()<.22,dx,dz)
          shrub(plant(r,range(1,5)),radius*.62,colors,false,dx,dz)
          if(rand()<rootChance)roots(plant,r)
        }
        if(type>.44 && type<.84) {
          const side=type>.64 ? 1 : -1, skew=sin(2*r)
          stone(at,0,.64,r*.74)
          stone(at,side*r*(.78+.09*skew),-.7+skew,r*(.38-.048*skew))
          stone(at,-side*r*(.71+.05*skew),-.56-.79*skew,r*(.31+.042*skew))
          stone(at,side*r*(.38-.31*skew),-r*(.46+.08*skew),r*(.17+.04*skew))
          if(r>7.5)shingle(plant,r,side)
        }
        if(type>.89)driftwood(plant,r,type>.95 ? 1 : -1)
        // Let a patch crest just inland and trail off into the shallows.
        // In open stretches split it into two unequal clumps around a gap.
        const open=type>.84, n=open ? 8 : 3
        const light=pick([0xe0e969,0xffd471,0xbdde68])
        const h=size*range(.72,1.25), wind=1.23*sin(.058*x+.041*z)
        for(let j=0;j<n;j++){
          const main=open && j<5
          const f=main ? (j-2)*.5 : (j-n+2)
          const centre=main ? -5 : open ? 7 : -r-1
          const s=centre+f*(main ? 4.8 : 2.55)+range(-.62,.62)
          const t=1.45-2.6*f*f+wind*f+range(-.88,.88)
          const lift=h*(1.11-.42*f*f)*range(.78,1.19)
          reeds(plant(s,t),lift,light,dx,dz,wind)
        }
      }
      d-=length
    }
  }

  // Leave breaks at tributary mouths, all three bridges and the royal steps.
  const wild=[jade,jade,fern], sun=[fern,myrtle,fern,jade]
  drift([[438,-54],[434,-15],[416,26],[352,92],[289,155],[274,186]],wild,1.2,.84)
  drift([[270,228],[291,278],[326,314],[361,344],[380,372]],wild,1.21,.84)
  drift([[381,430],[361,507],[370,558],[390,600]],wild,1.19,.91)
  drift([[399,653],[399,674],[409,690],[427,694]],wild,1,.72)
  finish('Banyan reach · exposed roots and sedges',false)

  drift([[1076,365],[1046,346],[1009,330],[920,307],[817,295]],sun,1,.18)
  drift([[742,292],[598,292],[540,288],[486,279],[439,264],[404,244],[383,216],
    [380,180],[396,141],[423,102],[488,25],[537,-50]],sun,1.03,.34)
  finish('Palace reach · flowering riverbank',false)

  drift([[1140,478],[1119,417],[1111,406]],sun,1,.48)
  drift([[1606,867],[1563,858],[1461,809],[1412,786],[1363,771],[1273,755],
    [1231,750],[1194,741],[1160,728],[1128,692],[1142,609],[1150,536]],sun,1.06,.23)
  finish('Temple reach · sunlit stones and rushes',false)

  drift([[440,694],[470,694],[545,710]],sun,.8,.04)
  drift([[586,719],[652,735],[703,741],[747,740]],sun,.84,.08)
  drift([[810,746],[856,755],[948,754],[996,756],[1044,769],[1114,794],
    [1226,824],[1327,856],[1411,889]],sun,.94,.16)
  finish('Village reach · low reeds and flowering thickets',false)

  // The quay and its approaches occupy the entire concave shore.
  drift([[1411,889],[1496,936],[1574,996],[1637,1070]],wild,1,.45)
  drift([[1391,1088],[1318,1025],[1250,965],[1214,944],[1174,933],[1148,931]],sun,1.09,.48)
  drift([[788,975],[764,1014],[744,1048],[715,1079]],wild,1.12,.42)
  // Flank the market without crossing the landings or the ferry lane.
  drift([[1148,931],[1112,929],[1075,931]],sun,.79,.26)
  drift([[812,964],[789,975]],sun,.74,.24)
  drift([[712,1082],[662,1117],[606,1136],[566,1146]],wild,1.08,.46)
  drift([[566,1146],[470,1177],[350,1203],[314,1208]],wild,1.16,.38)
  drift([[266,1209],[150,1200],[51,1174]],wild,1.03,.42)
  finish('Estuary · tidal scrub',false)
}
