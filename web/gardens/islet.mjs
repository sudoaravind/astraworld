import { masonry } from './build.mjs'
import { west, north } from './plan.mjs'

// Waterline, radius of the largest stone, and optional ginger height.
// The breaks between bends keep the three bridge approaches clear.
const bends = [
  ['Northwest', [
    [536,379,4.2,1.6], [552,371,2.7], [590,358,0], [619,352,4.9],
    [638,350,3.5], [658,349,0,1.9], [697,350,3.7], [737,353,0],
    [753,354,0], [781,356,4.7,1.4],
  ]],
  ['Northeast', [
    [819,358,3], [837,359,0], [882,362,5.2], [904,362,3.3,1.7],
    [929,367,0], [966,375,0], [982,382,4.6,2.1], [1000,392,3],
    [1026,417,4.1], [1041,443,0,1.6], [1051,474,4.7],
  ]],
  ['Southeast', [
    [1065,546,0,2], [1070,563,2.8], [1072,585,0], [1064,613,0],
    [1046,638,5.3], [1027,653,3.6,1.5], [991,673,4.2], [970,681,2.8],
    [947,686,0,2], [929,689,0], [890,689,5.7,1.3], [873,687,4.1],
    [839,680,3.8], [826,676,0],
  ]],
  ['South', [
    [762,656,0], [745,653,3.2,1.6], [715,652,0], [684,646,5.4,2.2],
    [665,635,3.3], [630,627,0], [612,622,0], [591,617,3.4,1.5],
    [562,608,4.4], [531,596,0], [515,588,0,1.9],
  ]],
  ['West', [
    [487,570,4.6], [474,558,5.3,1.5], [460,540,3], [448,517,0],
    [445,491,0,2.1], [449,474,3.6], [462,447,5.6,1.8], [470,436,3],
  ]],
]

const granite = [
  [0x173748,0x674d50,0xcb805a,0xf3c484],
  [0x143945,0x4d5c60,0xaa8d72,0xd6bd8a],
  [0x202e42,0x664344,0xb66444,0xe9a963],
]

function mix(a,b,t) {
  const channel=k=>Math.round((a>>k&255)*(1-t)+(b>>k&255)*t)
  return channel(16)<<16 | channel(8)<<8 | channel(0)
}

// Let a single opening in the canopy light several tufts, the stone
// between them and the broken edge of the turf.
function opening(x,z) {
  return .5+.31*Math.sin(.06*x+.037*z)+.19*Math.cos(.083*z-.027*x)
}

// A short slip of turf with an exposed clay face. Follow the waterline at
// every section so the sod can roll back into the slope on either side.
export function erodedBank({gradient},ground,x,z,span,rise) {
  const {sin,cos,PI}=Math
  const angle=Math.atan2(ground(x,z-4)-ground(x,z+4),ground(x-4,z)-ground(x+4,z))
  const c=cos(angle), s=sin(angle), phase=x*.71+z*.39
  function shore(along) {
    const u=x-s*along, v=z+c*along
    let lo=-7, hi=7
    for(let i=0;i<9;i++){
      const m=(lo+hi)*.5
      if(ground(u+c*m,v+s*m)>.02)lo=m
      else hi=m
    }
    return (out,h,side=0)=>[u+c*(lo+out)-s*side,h,v+s*(lo+out)+c*side]
  }

  const steps=Math.ceil(span)
  let last
  for(let i=0;i<=steps;i++){
    const t=2*i/steps-1, at=shore(span*t)
    const fold=sin(phase+5*t)+.52*cos(11*t-phase)
    const swell=(1-t*t)*(.93+.24*fold)
    const h=rise*swell-.06, reach=swell*(1.12+.31*sin(phase+8*t))
    // The turf hangs lower where a tongue of clay has washed away.
    // Let the wet sand collect in a different arc below it.
    const cut=.5+.5*sin(phase*2+9*t)
    const sand=.22+.1*cos(phase-7*t)
    const back=at(-.56-.22*fold,0), heel=at(-1.9-swell,0)
    back[1]=ground(back[0],back[2])+.58*h
    heel[1]=ground(heel[0],heel[2])-.12
    const row=[
      at(1.3+reach,-.36),at(.55+reach,sand*h),at(.14+reach*.49,(sand+.1)*h),
      at(.31+reach*.63,(.87-.35*cut)*h),at(.12+reach*(.49+.36*cut),h),back,heel,
    ]
    const sun=opening(back[0],back[2])
    const paint=[0x0e3540,sand>.24?0xb98051:0x665049,0x2b333c,
      cut>.64?0x274539:mix(0x6a4042,0xdb7745,sun),0x214437,
      mix(0x18544b,fold>.3?0xc5cb44:0x83ab39,sun),0x193c3a]
    if(last)for(let j=1;j<row.length;j++){
      gradient([last.paint[j-1],last.paint[j],paint[j],paint[j-1]],
        last.row[j-1],last.row[j],row[j],row[j-1])
    }
    last={row,paint}
  }

  // A few rounded stones caught in the same eddy, running down in size
  // from the shoulder into the shallows. Keep their feet below water.
  const side=sin(phase)>0?1:-1
  const toe=shore(side*span*(.58+.16*cos(phase)))
  const stones=[[0,1.4,1.18],[1.7,1.22,.65],[-1.2,2.48,.44],[.81,2.61,.29]]
  for(const [along,out,size] of stones){
    const r=size*(.91+.2*sin(phase+out))
    const a=phase+along, h=r*(.2+.06*cos(a))
    const at=(u,y,v)=>toe(out+.33*cos(a)+u*r,y,side*along+v*r)
    const cap=at(.08,h,.18)
    const rim=[]
    const n=size>1?8:5
    for(let i=0;i<n;i++){
      const b=2*PI*i/n+a, u=.74*cos(b), v=sin(b)*(1+.13*sin(3*b+a))
      rim.push([at(u,-.45,v),at(u,.41*h,v),at(.68*u,h*(.82-.14*v),.71*v)])
    }
    const tones=rim.map(([,,w])=>w[0]+w[2]<cap[0]+cap[2]?0xcda578:0x95725d)
    for(let i=0;i<n;i++){
      const [p,q,w]=rim[i], [d,e,f]=rim[(i+1)%n]
      const left=tones[i], right=tones[(i+1)%n]
      gradient([0x203639,0x685453,0x685453,0x203639],p,q,e,d)
      gradient([0x685453,left,right,0x685453],q,w,f,e)
      gradient([left,0xd2ad79,right],w,cap,f)
    }
  }
}

export default function islet(group, material, height) {
  const bankMesh=masonry(group, material)
  const { face, gradient, brush, finish } = bankMesh
  const { sin, cos, PI } = Math
  let seed = 87312
  const random = () => (seed = (Math.imul(1664525,seed)+1013904223) >>> 0)/4294967296
  const vary = (lo,hi) => lo + (hi-lo)*random()
  const pick = items => items[Math.floor(items.length*random())]
  const ground = (x,z) => height(west(x),north(z))

  // Water has hollowed the lower seam. A tilted lip projects past the
  // dark recess, breaking into a softer bevel on the smaller stones.
  function stone(x,z,r,angle) {
    const c=cos(angle), s=sin(angle), depth=vary(.59,.93)
    const shelf=r>2.3
    const bed=shelf?0:.65*ground(x,z)
    const high=r*vary(.17,.3)*(shelf?1:.68), tilt=vary(-.23,.23)
    const point=(u,h,v)=>[x+r*(c*u-s*v*depth),bed+high*h,z+r*(s*u+c*v*depth)]
    const cap=point(.13,1,-.08), n=r>3?7:5
    const [wet,shade,faceColor,top]=pick(granite)
    const rim=[]
    for(let i=0;i<n;i++) {
      const a=(i+vary(-.19,.19))*2*PI/n
      const w=vary(.83,1.15), u=w*cos(a), v=w*sin(a), k=vary(.48,.82)
      const split=vary(.12,.45), crown=.81+tilt*u+vary(-.14,.12)
      const seam=.24+.36*split+.42*tilt*u
      const notch=.81+.09*cos(2*a+angle)
      const foot=point(.91*u,-.45,.91*v)
      foot[1]=Math.min(-.58,foot[1])
      const row=[foot,point(u,shelf?seam-.09:split,v)]
      if(shelf)row.push(point(notch*u,seam,notch*v),
        point(1.04*u,seam+.085,1.04*v))
      row.push(point(u*k+.11,Math.max(crown,seam+.19),v*k))
      rim.push(row)
    }
    // Round the exposed corners without losing the long split faces.
    const moss=r>3 && random()<.73
    const caps=rim.map((_,i)=>moss && i<3 ? pick([0x64813f,0x849539]) : top)
    const edge=r>3 ? rim.flatMap((row,i)=>[-1,1].map(direction=>{
      const next=rim[(i+direction+n)%n]
      return row.map((p,j)=>p.map((v,k)=>.79*v+.21*next[j][k]))
    })) : rim
    // Carry moss across the actual bevel. An arched cutout here used
    // to pierce the stone and shed dark flecks as the bird approached.
    const light=opening(x,z)
    const summit=mix(0x706762,moss?mix(top,caps[1],.45):top,.47+.53*light)
    const pigments=edge.map((row,i)=>{
      const [u,,v]=row.at(-1)
      const sun=(u-x)*.56+(v-z)*.69<0
      const warm=mix(shade,faceColor,sun?.52+.42*light:.12)
      const crown=caps[Math.floor(i*n/edge.length)]
      const lip=mix(wet,warm,sun?.78:.41)
      const color=mix(warm,crown,crown===top ? (sun?.71:.26) : .84)
      return {lip,color}
    })
    for(let i=0;i<edge.length;i++) {
      const j=(i+1)%edge.length, p=edge[i], q=edge[j]
      gradient([wet,shade,shade,wet],p[0],p[1],q[1],q[0])
      if(shelf) {
        gradient([shade,wet,wet,shade],p[1],p[2],q[2],q[1])
        gradient([wet,shade,shade,wet],p[2],p[3],q[3],q[2])
      }
      const d=p.at(-1), g=q.at(-1), left=pigments[i], right=pigments[j]
      gradient([left.lip,left.color,right.color,right.lip],p.at(-2),d,g,q.at(-2))
      gradient([left.color,summit,right.color],d,cap,g)
    }
  }

  // Blade tips fan out from the same root. A few stalks rise above
  // them with a warm, narrow head that catches the sun over the water.
  function rushes(x,z,h) {
    const root=[x,ground(x,z)-.11,z]
    const start=random()*2*PI, light=opening(x,z)
    for(let i=0;i<10;i++) {
      const a=start+i*2.4, c=cos(a), s=sin(a), w=h*vary(.14,.27)
      const lean=h*vary(.39,2.65), y=h*vary(.62,1.19)
      const blade=(t,r,k)=>[x+c*t*lean-s*r,root[1]+k*y,z+s*t*lean+c*r]
      const l=blade(.34,w,.71), r=blade(.29,-w,.6)
      const sun=.65*light+.175-.11*c-.13*s
      const shade=pick([0x10463f,0x275932,0x307443])
      const tip=mix(0x29815b,pick([0xc0ca39,0xeaca48,0x90c94c,0xffde6c]),sun)
      const rim=mix(shade,tip,.66)
      gradient([0x102f38,shade,rim],root,l,r)
      gradient([shade,rim,tip],l,r,blade(1,w*1.48*cos(start-a),1))
      if(i<2 && lean<h*1.75) {
        const head=blade(.62,0,1.26)
        face(0x879433,blade(0,.08,0),blade(0,-.08,0),blade(.64,-.05,1.3),blade(.64,.05,1.3))
        gradient([0x943a28,0xd66e28,0xffda6c,0xffaa34],
          head,blade(.69,.14,1.39),blade(.78,0,1.57),blade(.69,-.14,1.39))
      }
      if(i<4) {
        const u=x+1.8*c, v=z+1.8*s, y=ground(u,v)-.09
        const point=(t,w,k)=>[u+s*t+c*w,y+h*k,v-c*t+s*w]
        const p=point(.38,-.21,.41), q=point(.38,.21,.41)
        gradient([0x11393e,0x196049,shade],[u,y,v],p,q)
        gradient([0x196049,shade,tip],p,q,point(lean,0,.63))
      }
    }
  }

  function ginger(x,z,h) {
    const root=[x,ground(x,z)-.1,z]
    const a=random()*2*PI, light=opening(x,z)
    for(let i=0;i<8;i++) {
      const t=a+i*2.4, c=cos(t), s=sin(t)
      const reach=h*vary(1.6,3), lift=h*vary(.47,.88)
      const leaf=(u,w,k)=>[x+u*c*reach-w*s*h,root[1]+k*lift,z+u*s*reach+w*c*h]
      const rib=leaf(.53,0,1), tip=leaf(1,.08,vary(.38,1.14))
      const vein=mix(0x479860,0xdadd48,.73*light+.135-.08*c-.1*s)
      for(const side of [-1,1]) {
        const edge=leaf(.5+.09*side,side*vary(.24,.43),.8+.08*side)
        const cool=side*(s*.56-c*.69)<0
        const fold=cool?0x185047:0x479436
        gradient([0x10323a,fold,vein],root,edge,rib)
        gradient([vein,fold,cool?0x37875b:vein],rib,edge,tip)
      }
    }
    // Overlapping, alternating bracts on a leaning spike.
    const c=cos(a), s=sin(a)
    const at=(t,u,v)=>[x+(c*(t*.43+u)-s*v)*h,root[1]+t*h,z+(s*(t*.43+u)+c*v)*h]
    face(0x476326,at(0,.09,0),at(0,-.09,0),at(.91,0,0))
    for(let i=0;i<6;i++) {
      const t=.65+i*.062, side=i%2?1:-1
      const tip=at(t+.2,side*(.22-i*.02),0), base=at(t,0,0)
      const front=at(t+.11,side*.07,.102), back=at(t+.11,side*.07,-.102)
      const petal=i<3?0xde3633:0xff6b2d, rim=i<3?0xff8c38:0xffd458
      gradient([0x88233c,petal,rim,0xc62936],base,front,tip,back)
      gradient([petal,0xff9c39,rim,petal],front,at(t+.21,0,0),tip,back)
    }
  }

  for(const [bank,patches] of bends) {
    for(const [x,z,r,flower] of patches) {
      // The relief gradient points inland. Follow the local tangent to
      // keep even long patches close to the lip of the bend.
      const a=Math.atan2(ground(x+4,z)-ground(x-4,z),ground(x,z-4)-ground(x,z+4))
      const c=cos(a), s=sin(a)
      const along=(u,v)=>[x+c*u+s*v,z+s*u-c*v]
      if(r) {
        stone(...along(0,-.18*r),r,a+vary(-.42,.42))
        for(const side of [-1,1]) {
          stone(...along(r*side*1.24,vary(-1.9,1.3)),r*vary(.4,.8),a+random())
          if(r>4)stone(...along(side*r*.66,-r*.73),r*vary(.24,.43),a+random())
        }
      } else erodedBank(bankMesh,ground,x,z,8+3*cos(x),.46+.12*sin(z))
      const span=vary(7,12)
      for(let i=0;i<3;i++) {
        const [u,v]=along((i-1)*span,vary(.7,3.1))
        const y=ground(u,v), light=opening(u,v)
        const size=vary(.82,1.4)*(i===1 && r ? .76 : 1)
        // A spreading blue-green skirt under two narrower, lifted strokes.
        for(let j=0;j<5;j++) {
          const t=a+vary(-.42,.42)+j*2.4+i*1.84
          const upright=j>2
          const w=size*vary(2.8,4.7)*(upright?.78:1.1), length=size*vary(4.6,8.4)
          const du=cos(t)*length, dv=sin(t)*length
          const end=ground(u+du,v+dv)
          const glow=.68*light+.16-.1*cos(t)-.12*sin(t)
          const tile=upright?pick([0,1,8,9]):pick([0,1,2,3])
          const lift=upright?vary(.75,1.46):vary(.03,.44)
          const tilt=vary(-.28,.27)
          const gold=pick([0x9ec83e,0xdad440,0xf6d960,0x6cbb46])
          brush(tile,
            [u-du*.26,y-.13,v-dv*.26],
            [u+du,end+size*lift,v+dv],
            [-sin(t)*w,tilt,cos(t)*w],
            upright?0x195840:0x0c3542,mix(upright?0x299453:0x176554,gold,upright?glow:.72*glow),
            upright?0:(.43+.36*glow)*size)
        }
        if(!r || i!==1)rushes(...along((i-1)*span+vary(-2,2),vary(-2,.8)),vary(.79,1.8))
      }
      if(flower) {
        ginger(...along(3,3.8),flower)
        ginger(...along(-3,2.9),flower*.69)
      }
    }
    finish('Queen’s Garden · '+bank+' riverbank',false)
  }
}
