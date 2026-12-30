import {paint,workshop,roof,light,teak,gold,ink,mix,jade} from './landmark-paint.mjs'
import {inlet} from './landmark-inlet.mjs'
import {cottage} from './landmark-cottage.mjs'

const {abs,sin}=Math

function landing({scene,sites:{steps,dev},gardens},material){
  const pen=workshop(scene,material,steps)
  const {box,face,turned,finish,rand}=pen
  const top=steps.y-.03
  const stone=()=>mix(0x8d6d60,0xe0b880,.2+.78*rand())
  // A wide landing on Dev's side. Stagger the riser joints and bring
  // the darker, water-worn bottom step down to the river itself.
  for(let i=-5;i<=7;i++){
    const h=top-Math.max(i,0)*.163,x=.445*i
    const count=i%2?6:5
    for(let j=0;j<count;j++){
      const w=4.95/count,z=-2.475+w*(j+.5),c=mix(stone(),0x234346,Math.max(0,i)*.093)
      box(x,z,.443,w-.009,-.09,h-.057,c,0x253337)
      box(x+.019,z,.475,w-.009,h-.072,h,c,mix(0x686256,c,.28))
      for(let k=0;k<5;k++){
        const a=x+rand()*.284-.145,b=z+rand()*.62-.31
        face(mix(c,k%3?0x61544b:light,.39),[a,h+.001,b],[a+.076,h+.001,b+.21*rand()],[a+.025,h+.001,b+.099])
      }
    }
    for(const s of [-1,1]){
      box(x,2.48*s,.443,.362,h-.69,h+.172,stone())
      box(x,2.48*s,.444,.415,h+.15,h+.224,stone())
    }
  }
  // Build the north abutment around the boulder already in this bank.
  // A shallow tiered lamp sits above the last reach of the flood.
  box(.05,1.894,2.146,1.68,-.08,1.738,0x96694f,0x274448)
  box(.05,1.894,2.202,1.703,1.703,1.784,0x713e35)
  box(.05,1.894,2.242,1.745,1.785,1.868,0xce9e66)
  box(1.436,1.82,.709,1.824,-.05,1.215,0x856349,0x283d40)
  box(1.436,1.82,.753,1.868,1.172,1.29,0xb98e61)
  box(1.96,1.93,.43,1.648,-.04,.804,0x775345,0x293f42)
  box(1.96,1.93,.452,1.662,.8,.939,0xbe976d)
  box(.184,.625,1.016,.106,1.208,1.373,0x99684d)
  box(-.45,-1.246,1.8,1.664,1.012,1.385,0x744337,0x39413b)
  box(-.45,-1.246,1.84,1.716,1.385,1.455,0xb58250)
  box(-.45,-1.246,1.7,1.576,1.455,1.471,0x3f3832)
  for(let i=0;i<25;i++){
    const a=i*2.4, length=.24+.43*rand(), h=1.58+rand()*.38
    const at=(u,v,y)=>[-.32+Math.cos(a)*u+Math.sin(a)*v,y,-1.28+sin(a)*u-Math.cos(a)*v]
    face([0x233935,0x2f6644,0xbfc84a,0x417c43],at(0,0,1.46),at(.28,-.077,h-.09),at(length,0,h),at(.22,.06,h-.08))
  }
  for(let i=0;i<29;i++){
    const x=-.476+.658*Math.cos(2.4*i),z=-1.27+.613*sin(2.4*i)
    const h=1.62+.171*rand()
    pen.rod([x,1.467,z],[x,h,z],.014,0x45733a,4)
    turned(x,h,z,[[-.043,.041,0xae452b],[.021,.079,i%2?gold:0xff7933],[.061,.047,light]],6)
  }
  turned(.04,1.868,1.89,[[0,.37,0x604438],[.018,.285,0x9d7352],[.025,.24,teak],
    [.065,.259,gold],[.168,.098,0xb56429],[.26,.054,teak],[.365,.067,gold],
    [.388,.143,0xc76725],[.438,.078,light],[.595,.042,teak],[.654,.277,0x814029],
    [.701,.308,gold],[.719,.271,0xfcce6c],[.719,.223,0x903d28],[.749,.075,0xb86b34],
    [.879,.047,gold],[.957,.081,0xf5a731],[1.09,.008,light]],16)
  // The downstream face of this slab is visible while Dev is kneeling.
  // Wrap each cut around the edge facing the approaching bird.
  const z=.87
  box(.098,z,2.103,.511,-.05,2.008,0xaf8e70,0x2b4344)
  box(.1,z,2.215,.586,1.91,2.015,0x84503e)
  box(.1,z,2.256,.62,2.006,2.13,0xd8a866)
  for(const x of [-.87,1.07]){
    box(x,z,.228,.581,1.302,1.903,0x935d43)
    for(const h of [1.31,1.818])box(x,z,.283,.62,h,h+.055,0xde9846)
    turned(x,2.13,z,[[0,.145,ink],[.058,.16,0xc06b34],[.168,.125,gold],[.273,.046,light],[.34,.008,teak]])
  }
  for(let j=0;j<9;j++){
    const x=.1+(j-4)*.187
    const p=(u,h)=>[x+u,h,z-.257]
    face([0x673631,gold,light,0xbe602d],p(0,1.39),p(-.083,1.617),p(0,1.844),p(.083,1.617))
    face(j%2?jade:0xb74b2d,p(0,1.49),p(-.049,1.61),p(0,1.735),p(.049,1.61))
  }
  function carving(h,fresh){
    const deep=fresh?0x722e22:0x263b38,edge=fresh?0xffdf9f:0xd2a567
    box(1.152,z,.023,.518,h-.046,h+.026,deep,deep)
    box(1.155,z,.031,.521,h-.038,h-.018,edge)
    for(const s of [-1,1]){
      box(.804,z+s*.26,.695,.018,h-.045,h+.026,deep,deep)
      box(.804,z+s*.262,.706,.023,h-.039,h-.015,edge)
      const a=z+.277*s
      face(edge,[.318,h-.009,a],[.47,h+.079,a],[.53,h-.009,a],[.47,h-.097,a])
      face(deep,[.381,h-.009,a],[.47,h+.026,a],[.49,h-.009,a],[.47,h-.059,a])
    }
  }
  for(const h of [.802,.98])carving(h,false)
  // Moss hanging from the shaded joints. The warning cut clears as Dev works.
  for(let i=0;i<42;i++){
    const a=.31+rand()*.83,b=1.011+rand()*.23
    face([0x657f39,0x284b38,0x859841],[a,b,z-.279],[a+.039,b-.07-rand()*.11,z-.278],[a+.078,b+.038,z-.279])
  }
  finish('Lotus Court · river steps and carved tide marks')
  carving(1.105,true)
  const fresh=finish('Lotus Court · fresh cut')
  for(let i=0;i<29;i++){
    const a=rand()*.47-.23,h=.93+rand()*.16
    face([0x728c3a,0x284637,0x99a841],[1.181,h,z+a],[1.183,h-.17,z+a+.027],[1.181,h+.041,z+a+.065])
  }
  const moss=finish('Lotus Court · moss on the warning line')

  const tower={x:dev.x,z:dev.z+.8}
  const belfry=workshop(scene,material,tower)
  const base=gardens.height(tower.x,tower.z), beam=base+2.53
  for(const s of [-1,1]){
    belfry.box(s*.75,0,.62,.66,base-.34,base+.06,0x70614f)
    belfry.box(s*.75,0,.487,.52,base+.04,base+.128,0x945436)
    belfry.box(s*.75,0,.235,.255,base-.32,beam,teak)
    belfry.box(s*.75,0,.388,.42,base-.25,base+.42,0xba8051)
    for(const h of [base+.43,beam-.28])belfry.box(s*.75,0,.311,.327,h,h+.092,gold)
    belfry.rod([s*.75,beam-.54,0],[s*.33,beam,0],.067,teak)
  }
  belfry.box(0,0,1.92,.28,beam-.17,beam+.17,teak)
  roof(belfry,0,beam+.53,1.1,.58,.34)
  belfry.finish('Lotus Court · warning bell frame')
  belfry.turned(0,0,0,[[-1.04,.077,ink],[-.92,.09,gold],[-.85,.044,teak],[-.62,.025,ink]],12)
  belfry.turned(0,0,0,[[-.61,.073,ink],[-.87,.333,0x51362b],[-.91,.41,0x783725],
    [-.86,.435,light],[-.81,.414,0xffb540],[-.739,.335,0x97502c],[-.69,.313,gold],
    [-.44,.271,0xa55c25],[-.37,.27,light],[-.28,.153,gold],[-.243,.085,teak],[-.048,.05,gold]],20)
  belfry.rod([0,-.92,0],[0,-1.48,.73],.026,0xd36a26)
  const bell=belfry.finish('Lotus Court · bronze warning bell',0,beam)
  function update({step,age,relay}){
    fresh.visible=step>=24
    moss.visible=step<12 || (step===12 && age<.52)
    const repeat=step===15 && relay
    const t=repeat?age:age-2.63
    bell.rotation.x=(step===12 || repeat) && t>0?.44*sin(t*7.34)*Math.exp(-t*.49):0
  }
  update({step:-1})
  function blocked(x,y,z,r){
    const a=x-steps.x,b=z-steps.z
    if(abs(b)<2.8+r && a>=-2.45-r && a<=3.37+r){
      if(abs(a+.45)<.92+r && abs(b+1.246)<.86+r && y<1.49)return true
      if(a>1-r && a<2.19+r && abs(b-1.93)<.83+r && y<(a<1.8+r?1.31:.96))return true
      if(abs(a-.05)<1.13+r && abs(b-1.894)<.87+r && y<1.89)return true
      if(abs(a-.04)<.29+r && abs(b-1.89)<.29+r && y<2.976)return true
      if(abs(a-.1)<1.13+r && abs(b-.87)<.31+r && y<2.15)return true
      const h=top-Math.max(0,Math.floor((a+.185-r)/.445))*.163
      if(y<h+.02+(abs(b)>2.28-r?.224:0))return true
    }
    const u=abs(x-tower.x),v=abs(z-tower.z)
    if(u>1.19+r || v>.6+r)return false
    if(abs(u-.75)<.18+r && v<.179+r && y<beam)return true
    if(y>beam-.18-r && y<beam+.7+r)return true
    return u<.42+r && v<.42+r && y>beam-1-r && y<beam
  }
  return {update,blocked}
}

export function makeLandmarks(ctx){
  const material=paint(ctx.gardens)
  const gate=inlet(ctx,material)
  const home=cottage(ctx,material)
  const temple=landing(ctx,material)
  return {
    update(f){
      material.uniforms.storm.value=f.storm??0
      gate.update(f)
      temple.update(f)
    },
    blocked(x,y,z,r=.105){
      return gate.blocked(x,y,z,r) || home(x,y,z,r) || temple.blocked(x,y,z,r)
    },
  }
}
