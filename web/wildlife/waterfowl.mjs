import { T, joint, surface, sculpt, eye, bake, stroke, oval, sides, random,
  mix, ramp, pulse, sin, cos, PI, abs, min, max, atan2 } from './paint.mjs'
import { section, down, mantle } from './down.mjs'
import { paint } from './wash.mjs'

const ink=0x1e242d, coffee=0x402c29, umber=0x6c4935, buff=0xbb9164
const oat=0xe3c18a, cream=0xffe2a0, flax=0xffce62, teal=0x15625a
const adult=[
  [-268,68,-268,68,0],[-222,91,-216,22,42],[-165,108,-152,-21,74],
  [-104,116,-85,-43,96],[-55,119,-8,-50,104],[-19,117,77,-42,94],
  [18,115,140,-13,83],[41,119,164,31,68],[54,127,161,77,52],
  [61,144,148,112,42],[61,163,148,138,41],[60,185,161,154,48],
  [66,210,177,172,53],[80,230,183,195,51.5],[99,244,171,217,43.5],
  [125,247,157,235,24],[142,243,142,243,0],
]
const young=[
  [-204,76,-204,76,0],[-163,94,-167,28,46],[-119,111,-126,-13,74],
  [-79,116,-61,-38,95],[-36,117,21,-43,102],[-3,115,95,-32,93],
  [23,110,142,-5,76],[40,107,159,28,65],[49,107,153,58,52],
  [52,115,145,80,49],[49,130,155,97,55],[46,153,174,115,61],
  [52,179,190,143,65],[70,204,190,166,60],[93,218,177,194,48],
  [120,221,154,211,27],[136,218,136,218,0],
]

function plumage(chick,rows){
  return down({
    rows,tufts:chick?8830:6750,length:chick?13.86:12.84,width:chick?2.62:2.12,lift:chick?.184:.137,
    weight:(_,y,z)=>chick?ramp(y+.31*z,65,158):ramp(y+.26*z,104,192),
    flow:(p,n)=>{
      const cap=ramp(p.y,chick?105:118,chick?157:196)
      const neck=ramp(p.z,25,106)*(1-cap)
      const orbit=Math.hypot(p.z-(chick?140:143),p.y-(chick?165:202))
      if(orbit<(chick?11.7:9.2)&&abs(p.x)>36)return null
      const scale=1-cap*(.29+.36*ramp(orbit,34,13))
      return [n.x*.22,-.37-.72*neck-.02*cap,-1+.74*neck,scale]
    },
    dye(x,y,z,t,b){
      const variation=sin(x*.38+y*.12)+sin(y*.29-z*.26)+.46*cos(x*.43-z*.42)
      const shadow=.925+.059*variation+.105*b
      if(t>8.24){
        const n=y-(chick?162:201)-.181*(z-138)+1.94*variation
        const brow=n+(chick?.19:.098)*(z-136)
        const scaled=chick?1.21:1
        const iris=abs(n)<(chick?9.7:5.72)&&z<(chick?184:174)
        if(brow>scaled*21||iris)return [chick?0x513422:coffee,shadow]
        if(brow>scaled*17)return [umber,shadow]
        if(brow>scaled*7.2)return [chick?0xffdd7c:0xfce5b9,shadow]
        if(!chick&&abs(n+22)<3.32&&z<129&&z>81)return [0x8b603c,shadow]
        if(z<(chick?56:77)+1.2*variation)return [umber,shadow]
        return [chick?flax:z>121?0xf3d29c:0xc09c78,shadow]
      }
      if(chick){
        const fleck=((z+69)/34)**2+((y-64)/27)**2
        const flank=y-.23*z+4.1*variation
        if(flank>28&&fleck>.84&&z<58)return [flank>62?0x543624:0x86552f,shadow]
        if(flank>53&&z<84)return [0x966539,shadow]
        return [y<32?cream:flax,shadow]
      }
      if(b>.12&&t<6.88)return [b>.72?coffee:umber,shadow]
      const blot=sin(x*.186+z*.088)*cos(y*.139-z*.069)+.29*variation
      if(t>4.7&&blot>.51)return [blot>.94?0x553f2e:0x835f40,shadow]
      return [t>5.8?oat:buff,shadow]
    },
  })
}

function coverts(){
  const g=joint(),rng=random(198)
  for(const s of sides){
    // The iridescent speculum sits beneath the buff-fringed coverts.
    // Vary the edge and the quill on the same curved vane.
    for(let row=0;row<6;row++)for(let j=0;j<11;j++){
      const k=j/10
      const angle=.041+k*1.65+.075*rng()-.064*(row%2)
      const origin=3.08+.68*row+.25*rng()-.44*k
      const tip=.126+.934*row+.92*k+.38*rng()-.28*sin(PI*k)
      const width=.114+.041*rng()
      const gloss=row===1&&j>4&&j<10
      const light=.78+.38*rng()
      surface(g,15,8,(u,w,i,h)=>{
        const a=w*2-1
        const f=u*(2-u)
        const at=mix(origin,tip,u)+.039*a*a+.024*rng()
        const [top,back,low,chest,r]=section(adult,at)
        const b=angle+width*a*sin(PI*u)**.47+.288*(1-u)*k-.052*u
        const dz=(1-cos(b))*.5
        const lift=-3+6.8*sin(u*PI)+5.5*f+row*.68+1.49*(1-a*a)
        const edge=u>.91||abs(a)>.963
        const color=gloss?u>.89?0xbce1c1:h===4?0x469788:teal:
          row===2&&j>4&&j<10&&u>.719?0xffefd4:
          edge?row<2?ink:buff:h===4?0x6b4d3a:row<2?0x322b2b:row>4?0x866246:0x573c2c
        return [s*(r+lift)*sin(b),mix(back,chest,dz)+lift*cos(b),
          mix(top,low,dz)-2.7*sin(u*PI)-4.8*f,
          color,light*(.77+.27*u+.074*cos(1.14*i+.71*h)-.12*a*a+.052*rng())]
      })
    }
  }
  // A soft saddle and scapulars turn over the top edge of the speculum.
  for(const s of sides)for(let i=0;i<87;i++){
    const f=rng(),a=rng()*.92+.021, span=.86+.78*rng(), width=.065+.068*rng()
    const shade=.67+.47*rng()
    surface(g,9,4,(t,w,j,k)=>{
      const at=6.42-3.63*f-span*t
      const [back,y,bill,chest,r]=section(adult,at)
      const angle=a+(w*2-1)*width*sin(PI*t)**.51+.16*t+.14*sin(t*PI)*f
      const lift=4.1+t*5.1+3.9*sin(PI*t)-.61*(2*w-1)**2
      const u=(1-cos(angle))*.5
      return [s*(r+lift)*sin(angle),mix(y,chest,u)+lift*cos(angle),
        mix(back,bill,u)-4*t,j===9?0xc1986c:k===2?0x8c684e:0x644936,
        shade*(.67+.48*t+.12*rng())]
    })
  }
  bake(g)
  return g.children[0].geometry.scale(.001,.001,.001)
}

function face(chick){
  const g=joint()
  // The closed mandibles flare toward the tip. Only the adult has the
  // yellow nail and the small red basal spot of a spot-billed duck.
  const spoon=chick?[
    [46,-11,0,0],[58,-11,16,31],[79,-16,12.6,26],[96,-19,9.2,26],
    [110,-22,7.8,25],[119,-24,5.1,17],[124,-26,.6,.6],
  ]:[
    [28,-8,0,0],[45,-7,19,31],[61,-14,15,27],[87,-22,11.2,23],
    [111,-26,10.7,26],[126,-28,9.1,27],[136,-31,7.2,20],[142,-33,.5,.5],
  ]
  sculpt(g,spoon,(u,b,s)=>{
    const nose=chick?.353:.36
    if(abs(u-nose)<.059&&abs(abs(s)-.48)<.1&&b>0)return 0x110f19
    if(abs(b+.395)<.089)return 0x170f19
    if(u>.74-.055*b)return chick?0xa76b48:0xffbe28
    if(chick)return b<-.35?0xb97546:b>.65?0x825238:0x684131
    return b<-.41?0x3c3840:b>.66?0x3c4753:0x202737
  },52,6)
  for(const s of sides){
    if(!chick){
      oval(g,0xc54723,54,-8,24*s,9.1,5.2,4.8)
      stroke(g,0xf9cd5d,[119,-23,21*s],[136,-27,17*s],1.11,1.4)
    }
  }
  bake(g)
  const bill=g.children[0]
  eye(g,chick?25:19,chick?8.1:9.1,chick?60.24:49.4,chick?10.76:7.82,0x925526,.316)
  bake(g)
  // Eye groups keep their own eyelid hinges. Convert the bill axis to Z.
  g.rotation.y=-PI/2
  g.scale.setScalar(.001)
  bill.name='Duck · bill'
  return g
}

const studies=[]
export function spotBill(chick=false){
  const row=chick?1:0
  const study=studies[row]??={
    down:plumage(chick,chick?young:adult),cap:face(chick),
    wing:chick?null:coverts(),
  }
  const height=chick?.157:.193, forward=chick?.115:.124
  const root=joint(), head=joint(root,0,height,forward)
  root.name=chick?'Spot-billed duckling':'Spot-billed duck'
  head.name='Duck · brow and bill'
  const features=study.cap.clone()
  head.add(features)
  mantle(root,head,study.down,'Duck · neck and breast')
  if(study.wing)root.add(new T.Mesh(study.wing,paint))
  const eyes=features.children.filter(c=>c.isGroup)
  if(chick)root.scale.setScalar(.471)
  function look(time,tilt,yaw,roll,dip=0,rise=0){
    head.rotation.set(tilt,yaw,roll,'YXZ')
    head.position.set(0,height+rise-(chick?.065:.092)*dip,forward+.046*dip)
    const phase=(time+(chick?.78:1.61))%(chick?5.41:6.73)
    const lid=1-.95*pulse(phase,2.28,2.34,2.358,2.427)
    for(const e of eyes)e.scale.y=lid
  }
  let bearing,prior,beat=0
  // A paddling foot pushes the breast forward and rolls the shoulder.
  // Watch the approaching bird with the head before the body comes round.
  function paddle(time,yaw,calling=Infinity){
    const dt=prior==null?0:min(.1,max(0,time-prior))
    prior=time
    bearing??=yaw
    const delta=atan2(sin(yaw-bearing),cos(yaw-bearing))
    const speed=chick?5.84:2.39
    bearing+=T.MathUtils.clamp(delta*(1-Math.exp(-8*dt)),-speed*dt,speed*dt)
    const stroke=chick?time*11.89:time*6.64+.75
    beat+=dt*(chick?12.83:7.23)*(1+.184*sin(time*2.38))
    const reach=ramp(calling,.533,.039)
    const watch=chick?time%5.41:(time+1.61)%6.73
    const glance=pulse(watch,1.31,1.53,2.38,2.76)
    const roll=.029*sin(beat)+.031*T.MathUtils.clamp(delta,-1,1)
    root.rotation.set(.023*cos(beat*2),bearing,roll,'YXZ')
    root.position.y=(chick?.002:.004)*sin(stroke)+.002
    look(time,.047*sin(stroke*.78)-.27*reach,
      .44*T.MathUtils.clamp(delta,-1,1)+.36*glance,-roll*.68,0,.004*sin(2*beat-.59)+.01*reach)
  }
  return {root,paddle,look}
}
