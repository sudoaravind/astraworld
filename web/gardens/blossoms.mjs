import { bedSurfaces, wash } from './parterres.mjs'
import { west, north, scale } from './plan.mjs'
import { villageSites, doorway } from './village.mjs'

const {sin,cos,PI}=Math
const coral=[0x8f183f,0xeb3046,0xff6546,0xffce82]
const blush=[0x9d2058,0xe93e73,0xff78a1,0xffd6bc]
const jasmine=[0xaf6161,0xf4b468,0xffecbc,0xfffeed]
const gold=[0xb13c0c,0xf58a14,0xffce2d,0xfff585]
const greens=[0x071f2e,0x0d534c,0x398347,0x9bc645,0xffea84]

// Positions in plan pixels, but petals and stems measured in metres.
function step([u,y,v],a,r,h){
  return [u+r*cos(a)/scale,y+h,v+r*sin(a)/scale]
}
function spray({gradient},seed){
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function stem(p,q,a,r){
    const left=step(p,a,r,0),right=step(q,a,r*.7,0)
    gradient([0x183830,0x528443,0xb3a736,0x657425],p,left,right,q)
    gradient([0x254633,0x387544,0xb3a736,0x657425],p,step(p,a+1.57,r,0),step(q,a+1.57,r*.7,0),q)
  }
  function leaf(p,a,r,light){
    const mid=step(p,a,.51*r,.21*r)
    const head=step(p,a,r,r*(random()*.65-.28))
    const low=wash(greens,light-1.4),high=wash(greens,light+.84)
    for(const side of [-1,1]){
      const outside=step(mid,a+side*1.57,.22*r,-r*(.13+.05*side))
      const edge=wash(greens,light+side*.57)
      gradient([low,edge,high],p,outside,mid)
      gradient([high,edge,wash(greens,light+.4)],mid,outside,head)
    }
  }
  // Scalloped flower cups. The rim falls outwards on hanging sprays.
  function floret(p,a,r,palette,sign,light){
    const throat=step(p,a,0,sign*r*.44)
    const tint=wash(palette,light)
    const edge=wash(palette,light+.9)
    for(let j=0;j<5;j++){
      const b=a+j*PI*.4
      const lip=step(throat,b,r,r*sign*(.06+.33*sin(b)))
      const fold=step(lip,b+1.6,r*.42,-r*sign*.13)
      const wing=step(throat,b-.55,r*.9,-r*sign*.2)
      gradient([palette[0],tint,edge,0xffbf35],p,wing,lip,throat)
      gradient([0xffbf35,edge,tint],throat,lip,fold)
    }
  }
  function clump(u,v,r,palette,ground){
    const base=[u,ground-.045,v]
    const phase=random()*6.28
    for(let j=0;j<8;j++){
      const a=phase+j*2.4,s=r*(.55+.55*random())
      const q=step(base,a,s*.62,s*(j<4?.58:1.02))
      stem(base,q,a+.9,.019*r)
      for(let k=0;k<5;k++)leaf(step(base,a,s*.153*k,s*.124*k),a-1.57+.74*k,s*.54,1.44+.31*k)
      if(j<3)continue
      for(let k=0;k<7;k++){
        const b=a+k*2.4
        const p=step(q,b,s*.057*Math.sqrt(k),s*(.077-k*.016))
        stem(q,p,b,.012*s)
        floret(p,b,s*(.068+.04*random()),palette,1,1.18+random()*1.35)
      }
    }
  }
  function pendant(p,a,r){
    for(let j=0;j<8;j++){
      const b=a+j*2.4
      leaf(p,b,r*(.16+.19*random()),1.5+random()*1.6)
    }
    for(let j=0;j<4;j++){
      const b=a+2.4*j,l=r*(.42+.75*random())
      let last=p
      for(let k=1;k<=13;k++){
        const t=k/13
        const q=step(p,b,r*(.17+.15*sin(3*t)+.042*sin(9*t)),-l*t)
        stem(last,q,b+.9,.018*(1.1-t*.7))
        const angle=b+k*2.4
        const size=r*(.066-.043*t)*(.86+.38*random())
        const tip=step(q,angle,size*.69,-size*.24)
        stem(q,tip,angle+.84,.19*size)
        floret(tip,angle,size*1.41,gold,-1,1.38+random()*1.27)
        last=q
      }
    }
  }
  // Ferns grow out over the lip of a wet shelf. The longer fronds bend
  // down towards the pool, while the younger shoots stand upright.
  function fern(p,r){
    const phase=random()*2*PI
    for(let i=0;i<10;i++){
      const a=phase+i*2.4,l=r*(.55+random()*.69),lift=i<3?.84:.42
      const drop=i<3?.37:.53+random()*.42
      let last=p
      for(let j=1;j<=9;j++){
        const t=j/9, sweep=a+.18*t*t
        const q=step(p,sweep,l*t*(i<3?.52:1),l*t*(lift*1.8-drop*t*1.27))
        stem(last,q,sweep+1.57,.018*l*(1.09-t))
        if(j>=2){
          const w=l*(.074+.185*sin(t*PI))
          for(const side of [-1,1]){
            leaf(q,sweep+side*(1.34-.8*t),w,.82+t*1.66+.43*random()+.22*side)
          }
        }
        last=q
      }
    }
  }
  return {clump,pendant,fern}
}

export function ravinePlants(group,material,ledges){
  const batch=bedSurfaces(group,material)
  const {clump,fern}=spray(batch,9437)
  for(const [i,[p,r]] of ledges.entries()){
    const size=r*scale
    fern(p,size*(.63+.17*sin(i*1.66)))
    if(i%3===1)clump(p[0],p[2],size*.65,i%2?coral:gold,p[1])
  }
  batch.finish('Western ravine · ferns in the spray')
}

export function trailingOrchids(batch,arm){
  const {pendant}=spray(batch,42783)
  for(const [index,t,r] of [[1,.85,1.29],[2,.11,1.75],[2,.34,1.03],[2,.91,1.32],[3,.31,.78]]){
    const [x,z,y]=arm[index].map((value,k)=>value*(1-t)+arm[index+1][k]*t)
    pendant([160+x/scale,y-.12,490+z/scale],x,r)
  }
}

export function bankFlowers(group,material,height){
  const batch=bedSurfaces(group,material)
  const {clump}=spray(batch,84321)
  function bank(u,v,r,color){
    const ground=height(west(u),north(v))
    if(ground>.05)clump(u,v,r,color,ground)
  }
  for(const [u,v,r,palette] of [
    [250,503,1.19,coral],[255,504,.69,coral],[261,502,1.05,jasmine],
    [270,497,.75,gold],[275,489,.58,jasmine],[280,480,.88,jasmine],
    [294,514,1.38,blush],[297,517,1.01,blush],[301,516,.79,blush],
    [305,509,1.45,coral],[303,500,1.13,coral],[309,500,1.09,jasmine],
    [335,549,1.23,jasmine],[337,553,.81,jasmine],[340,561,1.07,gold],
    [341,588,1.21,coral],[341,592,1.49,coral],[340,596,.94,blush],
    [323,606,.95,blush],[322,609,1.51,blush],[318,610,1.19,blush],
    [297,619,.76,jasmine],[293,621,.61,jasmine],[288,623,.96,coral],
    [217,515,1.3,coral],[211,514,.9,coral],[183,512,1.35,jasmine],
  ])bank(u,v,r,palette)
  batch.finish('Banyan Grove · flowering banks')
  for(const [u,v,r,palette] of [
    [840,525,1.04,coral],[845,527,.86,coral],[859,523,.73,blush],
    [876,528,1.24,blush],[881,529,.73,blush],[887,528,.85,jasmine],
    [896,533,.82,jasmine],[900,537,.72,coral],[903,539,1.11,coral],
    [922,540,.88,gold],[929,544,.82,jasmine],[933,546,.64,jasmine],
    [943,555,1.08,blush],[942,552,.77,blush],[907,624,1.07,jasmine],
    [902,626,.93,jasmine],[869,634,.69,coral],[861,633,1.01,coral],
  ])bank(u,v,r,palette)
  batch.finish('Queen’s Garden · ixora and jasmine')
  for(const [i,site] of villageSites.entries()){
    const [u,v]=doorway(site,.33)
    const angle=site[3], side=i%2?1:-1
    const x=side*cos(angle)/scale,z=side*sin(angle)/scale
    bank(u+2.28*x,v+2.28*z,.88,[coral,jasmine,blush,gold][i%4])
    if(i%3===0)bank(u+3.06*x,v+3.06*z,.61,coral)
  }
  batch.finish('South village · threshold flowers')
}
