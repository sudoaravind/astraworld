import {workshop,roof,ink,teak,gold,light,jade,mix} from './landmark-paint.mjs'

const {sin,cos,PI,abs}=Math
const sides=[-1,1], rise=2.33, sill=.68, lintel=2.91, winch=5.59, throat=1.15

// Two ranks of folded petals pressed out of the same brass roundel.
// Paint both faces of the gate, including the side seen during the lift.
function lotus({face,turned},s){
  turned(0,1.8,0,[[.14*s,.571,ink],[.186*s,.55,gold],[.21*s,.504,light],
    [.218*s,.47,0x167374],[.22*s,.425,0x103346]],32,'z')
  for(let i=0;i<8;i++){
    const p=(a,r,h)=>[r*sin(a+i*PI/4),1.8+r*cos(a+i*PI/4),s*h]
    face([0x99552c,0xe9a651,light,0x994028],p(.393,.107,.221),p(.12,.266,.223),p(.393,.405,.224),p(.64,.264,.223))
    const base=p(0,.045,.225),tip=p(0,.468,.222),fold=p(0,.26,.255)
    face([0xc84527,0xffbc52,0xfff3b1,0xffde86],base,p(-.33,.25,.23),tip,fold)
    face([0x872837,0xf89139,0xffe997,0xc43c32],base,fold,tip,p(.33,.25,.23))
  }
  turned(0,1.8,0,[[.226*s,.127,0x9c3524],[.249*s,.113,light],[.26*s,.077,0xee8628]],12,'z')
}

// Ferns spring from the wet mortar under the coping. Use the joint
// positions for variation so the berm keeps its original random seed.
function fern(face,x,z,y,i){
  for(let k=0;k<7;k++){
    const a=k*2.4+i,b=.08*sin(a),h=.11+.16*cos(a*7)
    const at=(u,v,w)=>[x+u,y+v,z+w]
    face([0x143f40,0x4c8240,0xcee36a,0x95a63e],at(0,-.06,0),at(b-.05,h,.07*cos(a)-.04),
      at(b*1.96,h-.047,.22*cos(a)),at(b+.05,h-.025,.07*cos(a)+.04))
  }
}

// The dressed granite returns step down into the river. Inland, the dark
// lip of the spillway follows the rising bed between two courses of stone.
export function inlet({scene,gardens,sites:{gate,berm}},material){
  const pen=workshop(scene,material,gate)
  const {face,turned,rod,box,rand,finish}=pen
  const course=[], rock=()=>mix(0x807467,0xd8ac75,rand()*.8)
  for(let i=0;i<10;i++){
    const z=3.23-i*.84
    const h=gardens.height(gate.x,gate.z+z)
    const top=Math.min(2.85,Math.max(.45,h+.62))
    course.push({z,top})
    for(const s of sides){
      const x=s*1.87
      box(x,z,.62,.83,-.04,top-.13,mix(rock(),0x34615a,.38),0x142e39)
      box(x,z,.7,.826,top-.15,top,rock(),0x504945)
      box(x,z,.68,.822,top-.202,top-.157,0x375042)
      const lip=(u,h,r=.352)=>[x-r*s,top+h,z+u]
      face([0xa26740,0xf8c97d,0xfcecac,0x745441],lip(-.39,-.026),lip(-.32,0),lip(.31,0),lip(.384,-.048))
      for(let j=0;j<6;j++){
        const a=x+rand()*.44-.22,b=z+rand()*.6-.3
        face(j%2?0x7c8743:0x928462,[a-.089,top+.002,b],[a+.14,top+.002,b+.044],[a+.02,top+.002,b+.072])
        const u=b-z
        face([0x4f7642,0x20423d,0x8d984b],lip(u-.058,-.015),lip(u+.06,-.18-(x-a+.23)*.6,.324),lip(u+.092,-.008))
      }
      if((i+s)%3===0)fern(face,x+.17*s,z+.388,top,i)
    }
    if(i<2)continue
    for(let k=0;k<5;k++){
      const x=k*.62-1.24
      const at=(u,v)=>[u,.044+gardens.height(gate.x+u,gate.z+v),v]
      const c=mix(0x274643,0x768364,rand())
      face([c,c,0x3d5d53,c],at(x-.31,z-.418),at(x+.31,z-.418),at(x+.31,z+.418),at(x-.31,z+.418))
    }
  }
  for(const s of sides){
    const x=s*1.85
    box(x,throat,.78,1.1,.1,2.54,0xac7e58,0x233e3f)
    box(x,throat,.83,1.146,2.27,2.41,0x427063,0x19333b)
    box(x,throat,.89,1.19,2.41,2.6,0xefaf62)
    box(x,throat,.46,.55,2.55,5.95,0xb6582d,0x3d292f)
    // Let the wet courses go blue under the projecting capstone.
    for(let j=0;j<4;j++){
      const h=.48+j*.445
      const stone=mix(0x284445,0xc58a57,(j+.25*sin(5*j+s))*.27)
      box(x,throat,.786,1.11,h,h+.424,stone,mix(stone,0x213035,.48))
      for(const d of sides){
        const at=(u,v)=>[x+u,h+v,throat+d*.559]
        face([0x44413b,stone,light,stone],at(-.39,.372),at(-.39,.423),at(.17,.423),at(-.29,.398))
        for(let k=0;k<5;k++){
          const u=.29*sin(7*k+j*4),v=.185+.087*cos(k*3+j)
          face(mix(stone,k%2?0xe0be76:0x234442,.31),at(u-.091,v),at(u+.092,v+.032),at(u-.052,v+.046))
        }
      }
    }
    for(const dy of [2.65,4.79,5.28,5.83]){
      box(x,throat,.53,.64,dy,dy+.12,jade)
      box(x,throat,.56,.67,dy+.09,dy+.134,gold)
    }
    for(const d of sides){
      const z=throat+d*.294
      box(x-s*.25,z,.1,.12,.59,5.32,0x743927)
      rod([x,4.91,z],[x-s*.92,5.87,z],.095,teak)
      const post=(u,h,r=.286)=>[x+s*u,h,throat+d*r]
      // A painted, stepped bracket nestles between the beam and brace.
      face([0x163339,0x1a5759,0x326b5a],post(-.1,5.14,.35),post(-.8,5.87,.35),post(-.1,5.87,.35))
      face([0xa4572b,0xffce63,light,0xd66c2e],post(0,4.94,.385),post(-.89,5.87,.385),
        post(-.83,5.87,.385),post(0,5.015,.385))
      for(let j=0;j<5;j++){
        const u=-.04-j*.14,h=5.08+j*.146
        face([0xaa442a,light,gold,0xb86424],post(u,h,.376),post(u-.074,h+.136,.376),
          post(u-.009,h+.234,.376),post(u+.032,h+.104,.376))
      }
      face([0xd98940,0x903d26,light,gold],post(.16,2.81),post(.168,4.82),post(.19,4.82),post(.201,2.81))
      face([0x173440,0x244744,0x206567,0x1e464b],post(0,3.11),post(-.143,3.88),post(0,4.62),post(.143,3.88))
      for(const side of sides){
        const petal=(u,v)=>post(u,3.88+side*v,.291)
        face([0xbc5328,light,0xf6b63b,0xca6128],petal(0,.025),petal(-.071,.17),petal(0,.58),petal(.071,.17))
      }
      for(let i=0;i<13;i++){
        const a=x+(rand()-.5)*.42,y=2.84+rand()*1.82
        face(i%2?0x592d28:0xbd6d3f,[a,y,z-d*.017],[a+.027,y+.13,z-d*.017],[a,y+.13+rand()*.44,z-d*.017])
      }
    }
    // Two coir belts transfer the pull at hand height to the high drum.
    for(const d of sides)rod([s*2.21,3.24,throat+d*.33],[s*2.21,winch,throat+d*.19],.032,0xbf843d)
    rod([x,3.24,throat],[s*2.39,3.24,throat],.113,ink,9)
  }
  box(0,throat,4.67,.72,5.84,6.12,teak)
  box(0,throat,4.71,.76,5.91,5.975,0xe68f39)
  roof(pen,throat,6.64,2.55,.83,.48)
  finish('Inlet · granite cut and tiled gatehouse')

  for(let i=0;i<11;i++){
    const x=(i-5)*.288
    const c=mix(0x79302b,0xd57839,rand())
    box(x,0,.278,.19,sill,lintel,c,0x143440)
    for(const s of sides)for(let j=0;j<10;j++){
      const a=x+(rand()-.5)*.25,y=sill+.25+rand()*1.5,z=s*.096
      const grain=mix(c,j%2?ink:gold,.28)
      face([0x3d3030,grain,c,grain],[a,y,z],[a+.018,y+.21,z],[a+.01,y+.24+rand()*.35,z],[a-.009,y+.12,z])
    }
  }
  for(const y of [sill+.16,lintel-.18]){
    box(0,0,3.2,.28,y-.117,y+.117,0x5f352b)
    box(0,0,3.21,.29,y+.068,y+.092,gold)
    for(let i=-5;i<=5;i++)for(const d of sides){
      turned(i*.289,y,0,[[d*.143,.051,0x803423],[d*.17,.034,gold]],6,'z')
    }
  }
  for(const s of sides){
    for(const d of sides){
      for(const end of sides){
        const at=(u,v)=>[u*s,1.8+v*end,d*.224]
        rod([0,1.8,d*.144],[1.45*s,end<0?.95:2.66,d*.144],.083,teak)
        face([0xf69b43,light,0xca642b,0x9f4127],at(.43,.259),at(1.397,.824),at(1.397,.786),at(.43,.218))
      }
    }
    lotus(pen,s)
  }
  const leaf=finish('Inlet · lotus sluice',0,0,throat)

  rod([-2.34,0,0],[2.34,0,0],.138,teak,12)
  for(const s of sides){
    for(const x of [.87,1.15,2.21])turned(0,0,0,[
      [(x-.07)*s,.17,ink],[(x-.053)*s,.235,gold],[(x+.054)*s,.235,teak],[(x+.072)*s,.174,light],
    ],12,'x')
    for(let j=0;j<5;j++)rod([s*(.916+.044*j),0,0],[s*(.96+.044*j),0,0],.191,j%2?0xd49446:0xb4783f,12,false)
  }
  const axle=finish('Inlet · windlass',0,winch,throat)
  for(const s of sides){
    rod([s,0,.185],[s,-1,.185],.034,0xd49954)
    rod([s+.022,0,.199],[s+.022,-1,.199],.01,light)
  }
  const ropes=finish('Inlet · lifting ropes',0,winch,throat)
  for(const s of sides){
    const x=s*2.33
    turned(x,0,0,[[-.16*s,.11,ink],[.015*s,.18,teak],[.046*s,.13,gold],[.12*s,.073,jade]],12,'x')
    for(let i=0;i<8;i++){
      const point=(j,r,h=0)=>[x+s*h,r*cos(PI*j/4),r*sin(PI*j/4)]
      rod(point(i,.12),point(i,.74),.052,teak)
      rod(point(i,.54),point(i+1,.54),.069,0x9a4628,6,false)
      rod(point(i,.54,.063),point(i+1,.54,.063),.018,gold,5,false)
      rod(point(i,.7),point(i,.745),.065,gold)
      rod(point(i,.33,-.12),point(i+1,.33,-.12),.051,teak,6,false)
    }
    rod([x,.54,0],[x+s*.23,.54,0],.051,0xeb9d36)
  }
  const wheels=finish('Inlet · capstan wheels',0,3.24,throat)

  const bank=workshop(scene,material,berm)
  const stones=[]
  for(let i=-6;i<=6;i++){
    const x=i*.715,z=1.05-.052*x*x+.18*sin(i)
    const top=gardens.height(berm.x+x,berm.z+z)+.32+.13*rand()
    stones.push({x,z,top})
    bank.box(x,z,.71,.62,top-1.05,top,rock(),0x375446)
    bank.box(x,z,.72,.68,top-.15,top+.05,rock())
    if(i%3===1 || i%4===-1)fern(bank.face,x+.335,z-.17,top+.04,i)
  }
  bank.finish('Inlet · berm parapet')

  let lift=0
  function update({step,age}){
    const t=step===22?Math.min(1,Math.max(0,(age-4)/2)):Number(step>22)
    lift=rise*t*t*(3-2*t)
    leaf.position.y=lift
    ropes.scale.y=winch-lintel-lift+.09
    axle.rotation.x=lift/.19
    wheels.rotation.x=lift/.33
  }
  function blocked(x,y,z,r){
    const u=abs(x-gate.x),v=z-gate.z,d=abs(v-throat)
    if(u<=2.8+r && v>=-4.9-r && v<=3.68+r){
      if(d<.27+r && u<1.6+r && y>sill+lift-r && y<lintel+lift+r)return true
      if(d<.84+r && u<2.6+r && y>5.32-r && y<6.8+r)return true
      if(abs(u-1.85)<.45+r && d<.6+r && y<5.92+r)return true
      if(abs(u-2.33)<.19+r && Math.hypot(y-3.24,d)<.75+r)return true
      if(abs(u-1.87)<.35+r)for(const a of course)if(abs(v-a.z)<.42+r && y<a.top+.02)return true
      if(abs(u-1)<.04+r && abs(v-throat-.185)<.04+r && y>lintel+lift-r && y<winch)return true
    }
    if(abs(z-berm.z)<2+r && abs(x-berm.x)<5+r)for(const a of stones){
      if(abs(x-berm.x-a.x)<.36+r && abs(z-berm.z-a.z)<.34+r && y<a.top+.07)return true
    }
    return false
  }
  update({step:-1})
  return {update,blocked}
}
