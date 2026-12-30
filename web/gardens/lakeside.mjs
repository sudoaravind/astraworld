import { masonry } from './build.mjs'
import { brushwork } from './brush.mjs'
import { bedSurfaces } from './parterres.mjs'
import { west, north, scale } from './plan.mjs'

const { cos, sin, PI } = Math
const turn = PI*2
const greens = [
  [0x0a293e,0x115858,0x339c73,0xa3d974],
  [0x10393f,0x37753d,0xacc735,0xffe36c],
  [0x0e2039,0x103f53,0x1c7066,0x60b78a],
  [0x10343b,0x226446,0x7bb23f,0xdbeb69],
]
const sunlight=(c,s)=>-.63*c-.78*s
// Normal to the long oval basin, pointing from the bank into the water.
const inward=(x,z)=>Math.atan2((134-z)*4.3,1408-x)

export default function lakeside(group,material,height) {
  const stems=masonry(group,material)
  const {gradient,finish}=bedSurfaces(group,material)
  const {brush,flush}=brushwork(group,material)
  function sequence(seed) {
    return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  }
  const random=sequence(85417), gravel=sequence(4331)
  const between=(a,b)=>a+(b-a)*random()
  const soil=(x,z)=>height(west(x),north(z))

  // Lay down a continuous cool hem. The new leaves lean out of the
  // shade towards the lake, with only a few broken tips catching sun.
  function shrub(x,z,size,palette) {
    const y=soil(x,z)
    if(y<.4 || z>277 || x<1116)return
    size=Math.min(size,(286-z)*.58)
    const phase=random()*turn, bank=inward(x,z)
    const gap=.54*sin(x*.061+z*.047)+.46*cos(z*.116-x*.037)
    const [dark,mid,light,glint]=greens[palette]
    for(let i=0;i<9;i++){
      const high=i>=5, accent=i===8
      const axis=phase+i*2.4
      const a=axis+(high ? .69 : .23)*sin(bank-axis), c=cos(a),s=sin(a)
      const sun=sunlight(c,s)+gap*.74
      const h=size*between(.16,.26), w=size*between(.62,.94)*(accent ? .31 : high ? .68 : 1)
      const r=size*between(.92,1.38)*(high ? .72 : 1)
      const edge=high ? (sun>.63 ? glint : sun>-.59 ? light : mid) : sun>.88 ? light : mid
      const rise=high ? 1.14+.21*sun : .41+.16*cos(bank-a)
      brush(accent ? 12 : i%4, [x-c*r*.17,y+h*(accent ? .62 : -.35),z-s*r*.17],
        [x+c*r,y+h*rise,z+s*r],[-s*w,h*between(-.31,.31),c*w],
        high ? mid : dark,edge,i<4 ? h*.57 : 0)
    }
  }

  function fern(x,z,size) {
    const y=soil(x,z), phase=random()*turn
    if(y<.12 || z>276)return
    const bank=inward(x,z)
    for(let i=0;i<6;i++){
      const axis=phase+i*2.4, a=axis+.72*sin(bank-axis), c=cos(a),s=sin(a)
      const r=size*between(.69,1.29), sun=sunlight(c,s)
      const tip=[x+c*r,y+size*between(.025,.22),z+s*r]
      const w=r*(i%2 ? .23 : .39)
      brush(8+i%2,[x,y-size*.055,z],tip,[-s*w,.14*sin(axis),c*w],
        0x0e4148,sun>.68 ? 0xffdf65 : sun>-.46 ? 0x99c64c : 0x42966a,size*(i%2 ? .24 : .14))
    }
  }

  // Mirror the winding along the rib without changing the diagonal of
  // a folded panel. Both halves then sample the same side of the shadow.
  function panel(side,colors,...points) {
    const order=row=>side<0 ? [row[0],...row.slice(1).reverse()] : row
    gradient(order(colors),...order(points))
  }

  // Broad folded blades. Separate the margins of some leaves into
  // hanging strips, keeping the two halves joined along their midrib.
  function banana(x,z,size) {
    const y=soil(x,z)
    if(y<.65)return
    const u=x+between(-1,1)*size,v=z+between(-1,1)*size,h=y+size*2.65
    const rim=(a,top)=>{
      const r=(top ? .41 : .83)*size
      return [(top?u:x)+r*cos(a),top?h:y-.35,(top?v:z)+r*sin(a)]
    }
    for(let i=0;i<6;i++){
      const a=i*turn/6,b=(i+1)*turn/6
      const lit=sunlight(cos(a+PI/6),sin(a+PI/6))
      stems.face(lit>.5 ? 0xc79446 : lit>-.5 ? 0x807235 : 0x254a43,
        rim(a,false),rim(b,false),rim(b,true),rim(a,true))
    }
    stems.face(0x75903a,...Array.from({length:6},(_,i)=>rim(i*turn/6,true)))
    const phase=random()*turn
    for(let i=0;i<8;i++){
      const a=phase+i*2.4,c=cos(a),s=sin(a)
      const r=size*between(9,13)*(1-.065*i),rise=size*(i*.52-1.55)
      const width=between(1.38,2.15),bend=between(-2,2)
      const at=(t,side=0)=>{
        const offset=size*(bend*t*t+side*width)
        const roll=.32*Math.abs(side)+.24*side*sin(a+5*t)
        const bow=4.8*t*(1-t)-.37*t**4
        return [u+r*c*t-s*offset,h+rise*t+size*(bow-roll),v+r*s*t+c*offset]
      }
      const [dark,shade,leaf,light]=greens[i<3?0:i<6?3:1]
      const lit=sunlight(c,s)>-.38 || i>5
      const stalk=lit ? 0xd6bb4a : 0x60914d
      const rib=lit ? 0xffe57a : 0x9ec157
      const base=at(.22), left=at(.22,-.14), right=at(.22,.14)
      const ridge=at(.44), fold=at(.44,.11), elbow=at(.68), end=at(.87), tip=at(1)
      gradient([dark,shade,shade,stalk,leaf],at(0,-.11),at(0,.11),right,base,left)
      // Paint the narrow rib first so the joined panels share its colour.
      panel(-1,[lit ? leaf : shade,stalk,rib,leaf],fold,base,ridge,elbow)
      for(const side of [-1,1]){
        const facing=side*sunlight(-s,c)>0
        const hue=facing ? leaf : lit ? shade : dark, sun=facing && lit ? light : leaf
        const vein=side<0?ridge:fold, heel=side<0?left:right
        const a=at(.39,side), b=at(.63,side*1.08), lip=at(.87,side*.73)
        const split=random()<.56 ? at(.73,side*1.16) : b
        panel(side,[stalk,hue,hue,sun],base,heel,a,vein)
        panel(side,[sun,hue,hue,leaf],vein,a,b,elbow)
        panel(side,[leaf,split===b?hue:sun,sun,leaf],elbow,split,lip,end)
        panel(side,[leaf,sun,lit ? light : shade],end,lip,tip)
      }
    }
  }

  function stone(x,z,r,draw=random) {
    const y=soil(x,z)
    if(y<.04)return
    const range=(a,b)=>a+(b-a)*draw()
    const phase=turn*draw(),h=r*range(.14,.31),rim=[]
    for(let i=0;i<6;i++){
      const a=phase+i*turn/6,b=r*range(.8,1.2)
      const p=(w,dy)=>[x+cos(a)*b*w,y+dy,z+sin(a)*b*w*.74]
      const foot=p(.96,-r*.36)
      foot[1]=Math.min(foot[1],soil(foot[0],foot[2])-.06)
      const sun=sunlight(cos(a),sin(a))
      const shoulder=sun>.12 ? 0x9d7052 : 0x395564
      const moss=sin(a+phase)>.43
      const crown=moss ? (sun>0 ? 0xb7b854 : 0x4a7353) :
        sun>.61 ? 0xffcf84 : sun>-.3 ? 0xc59870 : 0x627478
      rim.push([foot,p(1,h*range(.2,.65)),p(.69,h*range(.75,1.1)),shoulder,crown])
    }
    const summit=[x-.17*r,y+h,z-.13*r]
    for(let i=0;i<6;i++){
      const [foot,edge,top,side,cap]=rim[i],[f,e,t,s,c]=rim[(i+1)%6]
      gradient([0x102d40,side,s,0x102d40],foot,edge,e,f)
      gradient([side,cap,c,s],edge,top,t,e)
      gradient([cap,0xdca876,c],top,summit,t)
    }
    if(r>2.6){
      const root=[x+r*.7,soil(x+r*.7,z)-.2,z]
      brush(9,root,[x+r*1.3,y+.72,z+1],[-1,.22,r*.73],0x264e4b,0xbbcb58,.45)
    }
  }

  // A short run of worn stones on the downhill side of the larger fans.
  // Draw them separately so a change in the gravel never moves the grove.
  function shingle(x,z,size) {
    const a=Math.atan2(soil(x,z-1)-soil(x,z+1),soil(x-1,z)-soil(x+1,z))
    const c=cos(a),s=sin(a),side=gravel()<.5 ? -1 : 1
    function place(out,along,r) {
      stone(x+out*c-side*along*s,z+out*s+side*along*c,r*size,gravel)
    }
    place(.9,1.1,.81+gravel()*.35)
    place(1.24,2.68,.51)
    if(size>1.3)place(1.49,.08,.38)
  }

  function rushes(x,z) {
    const y=soil(x,z),size=between(.55,1.4)
    if(y<.03 || y>1.1)return
    if(size>1.16)shingle(x,z,size)
    // A fan bends together over the shallows. Short stiff leaves stay
    // behind the head, while long blades peel away towards the surface.
    const lean=inward(x,z)+.48*sin(.12*x+.09*z)
    for(let i=0;i<9;i++){
      const axis=random()*turn, a=axis+.83*sin(lean-axis)
      const c=cos(a),s=sin(a),w=between(.12,.33)
      const r=size*between(.55,3.68), droop=r/(3.68*size)
      const h=Math.max(size*between(.69,1.38)*(1.14-.54*droop),soil(x+c*r,z+s*r)-y+.09)
      const p=(t,d,lift,offset=0)=>[x+c*(r*t+offset)-s*d,y+lift,z+s*(r*t+offset)+c*d]
      const root=p(.06,0,-.21), tip=p(1,0,h)
      const rise=h*.8+size*.29*droop
      const low=p(.18,0,h*.39,-w*.58), high=p(.55,0,rise,-w*.43)
      const lit=sunlight(c,s)>-.2
      const ridge=lit ? 0xc5d851 : 0x629949
      for(const side of [-1,1]){
        const lower=p(.18,side*w,h*.39+side*s*w*.09)
        const upper=p(.55,side*w*.67,rise+side*c*w*.17)
        const facing=side*sunlight(-s,c)>0
        const middle=facing ? 0x377645 : 0x12454b
        const sun=facing ? 0x9dbd39 : 0x368050
        panel(side,[0x103044,middle,0x568535],root,lower,low)
        panel(side,[0x568535,middle,sun,ridge],low,lower,upper,high)
        panel(side,[ridge,sun,lit ? 0xffde62 : 0x84ba59],high,upper,tip)
      }
      if(i===0)seedHead(p,r,h)
    }
  }

  function seedHead(p,r,h) {
    const foot=[],neck=[],base=[],cap=[]
    const heel=p(.31,0,h*1.28), tip=p(.54,0,h*1.85)
    const reach=.23*r*scale, rise=.57*h, length=Math.hypot(reach,rise)
    // Cut both rings perpendicular to the leaning seed head.
    const head=(t,w,c,s)=>p(.31+.23*t,w*s,(1.28+.57*t)*h-w*c*scale*reach/length,
      w*c*rise/length)
    for(let i=0;i<5;i++){
      const a=i*turn/5,c=cos(a),s=sin(a)
      foot.push(p(0,.064*s,-.12,.064*c))
      neck.push(head(.24,.046,c,s))
      base.push(head(.27,.16,c,s))
      cap.push(head(.76,.117,c,s))
    }
    for(let i=0;i<5;i++){
      const j=(i+1)%5
      const tint=i<3?0xffbf54:0xb7582e, next=j<3?0xffbf54:0xb7582e
      gradient([0x174e42,0x174e42,0xc5b14a,0xc5b14a],foot[i],foot[j],neck[j],neck[i])
      gradient([0x76393a,0xb96430,0xb96430],heel,base[i],base[j])
      gradient([0xb96430,tint,next,0xb96430],base[i],cap[i],cap[j],base[j])
      gradient([tint,0xffe594,next],cap[i],tip,cap[j])
    }
  }

  // Trace the actual relief out from the basin. Keep the outlet to the
  // southwest open and break the fringe into uneven pockets of wet soil.
  for(const [name,start,plants] of [
    ['eastern bluff',-8,[[1587,32],[1657,101],[1649,153],[1601,219]]],
    ['southern shallows',8,[[1534,254],[1458,269],[1341,255],[1251,241],[1164,172]]],
    ['northern grove',24,[[1154,119],[1178,62],[1245,46],[1330,22],[1416,14],[1511,12]]],
  ]){
    for(let i=0;i<32;i++){
      const station=start+(i+random())*.5,a=station*turn/48
      if(station>18.48 && station<20.75)continue
      const dx=226*cos(a),dz=109*sin(a)
      let low=.55,high=1.48
      for(let j=0;j<10;j++){
        const r=(low+high)*.5
        if(soil(1408+dx*r,134+dz*r)<.36)low=r
        else high=r
      }
      const x=1408+dx*high,z=134+dz*high
      const thicket=sin(4*a+.3)+cos(9*a)
      const outer=between(.042,.23)
      shrub(x+dx*outer,z+dz*outer,between(8,15)+thicket*2,Math.floor(random()*4))
      if(thicket>-.26){
        fern(x+dx*.034,z+dz*.034,between(4,8))
        rushes(x,z)
      }
      if(thicket<-.8){
        stone(x,z,between(2.7,5.3))
        stone(x+3,z+2,between(1.1,2.9))
      }
    }
    for(const [x,z] of plants){
      banana(x,z,between(1.1,1.58))
      if(random()<.6)banana(x+3,z+2,between(.65,.94))
      fern(x-2,z+1,6)
    }
    finish('Lotus Lake · '+name)
    flush('Lotus Lake · '+name)
  }
  // The higher ground carries a second, deeper layer under the palms.
  for(const [x,z] of [[1132,197],[1138,155],[1134,87],[1164,27],[1213,19],[1270,2],
    [1323,3],[1371,-8],[1435,-14],[1560,-3],[1658,48],[1687,121],[1662,183],[1614,239]]){
    shrub(x,z,between(15,27),2)
    shrub(x+12,z+9,between(11,19),0)
  }
  flush('Lotus Lake · deep shade')
  stems.finish('Lotus Lake · plantain stems')
}
