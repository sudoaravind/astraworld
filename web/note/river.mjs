import { gold, ink, light, paint, teak, workshop } from '../story/landmark-paint.mjs'
import { practice, escort } from './river-escort.mjs'
import {newBasket} from './home-art.mjs'

import {beat,between,blend,close,ease,frame,offset,point,track} from './river-camera.mjs'

const {atan2,cos,sin,PI}=Math
const bearing = (p,q) => atan2(q.x-p.x,q.z-p.z)

// The empty basket, a cut snare and a real perch on the flowering tree.
// Leave the space between the two perches entirely open.
function window(c,basket) {
  const pen=workshop(c.root,paint(c.gardens),basket)
  const {rod,face,finish}=pen
  // He kept the broken wire on a square of indigo cloth. The cut ends
  // and their shadows should read even in the last light of the day.
  const cloth=(x,z)=>[x,-.011+.002*sin(64*x+18*z),z]
  for(let i=0;i<24;i++){
    const x=.186+.013*i
    face([0x143349,0x164954,0x102337,0x1a3342],
      cloth(x,.033),cloth(x+.013,.033),cloth(x+.013,.295),cloth(x,.295))
    if(i%2)rod([x,-.007,.283],[x+.009,-.007,.283],.0014,gold,4)
  }
  const wire=(a,b,tint)=>{
    const shade=([x,y,z])=>[x+.004,-.005,z+.004]
    rod(shade(a),shade(b),.005,0x0d1426,5)
    rod(a,b,.0045,tint,8)
  }
  const loop=t=>[.327+.095*cos(t),.004+.003*sin(2*t),.155+.079*sin(t)]
  for(let i=0;i<34;i++){
    const a=.35+i*.16
    wire(loop(a),loop(a+.16),i%5?0xffbf52:0xfffbcc)
  }
  wire(loop(.35),[.46,.027,.242],0xffe098)
  wire(loop(.35+34*.16),[.47,.016,.087],0xffe098)
  rod([.222,0,.155],[.252,0,.155],.011,ink)
  for(let i=0;i<4;i++)rod([.227+i*.006,0,.155],[.23+i*.006,0,.155],.012,gold)
  finish('Window · the severed wire',0,basket.y-.13)

  rod([-.6,-.3,1.8],[-.19,.76,2.15],.092,teak)
  rod([-.19,.76,2.15],[.68,.794,2.18],.065,teak)
  rod([.68,.794,2.18],[1.66,.83,2.24],.033,teak)
  for(const [x,z,s] of [[.65,2.18,-1],[1.58,2.22,1]]){
    rod([x,.79,z],[x+.11*s,.97,z+.09],.014,teak)
    for(let i=0;i<6;i++){
      const a=i*2.4, tip=[x+s*(.14+.23*cos(a)),1+.1*sin(i*9),z+.09+.23*sin(a)]
      face([0x315340,0x478355,0xbddb62,0x528f54],[x+.11*s,.96,z+.09],
        [tip[0]+.03,.967,tip[2]-.05],tip,[tip[0]-.053,.98,tip[2]+.02])
    }
  }
  finish('Cottage · Pip’s branch',0,basket.y)
}

const reactionSeconds=1.34
function confession(c) {
  const s=c.local, b=c.sites.basket
  s.choice=false
  s.talking=true
  c.prompt('')
  c.hint('')
  c.spawn(s.twig,s.face,true)
  const {face,twig}=s
  const eyes=offset(face,0,-.042,0)
  const look=close(eyes,point(-.46,.23,1.36),point(-.19,.069,.77),38)
  const wire=c=>{
    // Follow the hand back and catch his shoulders falling on “I set it.”
    const t=c.elapsed, inwards=ease(t/1.22), out=ease((t-1.54)/1.34)
    const eye=between(offset(b,.21+.085*inwards,.29-.16*inwards,.68-.19*inwards),
      offset(eyes,-.87,-.24,.52),out)
    const mark=between(offset(b,.418-.027*inwards,-.094,.179),offset(eyes,-.21,-.212,0),out)
    return frame(eye,mark,39)
  }
  const admit=track(offset(face,-.83,-.434,.89),offset(face,-.54,-.473,.68),
    offset(face,-.155,-.259,.06),39,offset(face,-.096,-.274,.09))
  const reaction=c=>{
    const t=c.elapsed-c.line.seconds+reactionSeconds
    if(t<0)return admit(c)
    const k=ease(t/reactionSeconds)
    // Keep her outline over the lit water as she flinches off the branch.
    return frame(offset(c.g,.161-.055*k,.074-.017*k,-.184+.03*k),offset(c.g,0,-.006,0),35)
  }
  const wound=track(offset(twig,.106,.057,-.154),offset(twig,.068,.035,-.118),offset(twig,0,-.006,0),35)
  const hands=track(offset(face,.18,.032,1.03),offset(face,.03,-.141,.95),
    offset(face,0,-.419,.35),33,offset(face,0,-.383,.38))
  const regret=track(offset(face,.352,-.306,1.23),offset(face,.18,-.141,.637),
    offset(face,0,-.291,.06),39,offset(face,0,-.112,0))
  const pip=close(twig,point(.17,.054,-.139),point(.151,.02,-.06),33)
  const both=track(offset(twig,.34,.53,.65),offset(twig,.12,.226,.35),
    offset(twig,-.064,-.26,-.43),45,offset(twig,0,-.086,-.14))
  const space=track(offset(twig,.126,.182,.28),offset(twig,.29,.511,.67),
    offset(twig,0,-.081,-.119),43,offset(twig,-.098,-.29,-.44))
  c.say([
    ['Pip',s.called?'You heard me. Why didn’t you answer?':'You always whistle when I come over the water.',both],
    ['Gardener','I nearly did. The Captain sent me home for my snares. I’ve been cutting them up.',look],
    ['Gardener','The trap that cut your wing, Pip. I set it.',wire],
    ['Gardener','I’d caught one sunbird for the king. I went back to the same tree for another.',reaction],
    ['Pip','All that time I thought you’d just found me.',wound],
    ['Gardener','Every morning I changed your bandage. Every morning I let you think that. I’m sorry.',
      c=>c.elapsed<2.39?hands(c):regret(c)],
    ['Pip','And if I fly away again?',pip],
    ['Gardener','Then I’ll stand here till I can’t see you.',space],
  ],()=>{
    s.choice=true
    c.shot=frame(offset(twig,.29,.511,.67),offset(twig,-.098,-.29,-.44),43)
    c.lock=true
    c.hint('Where will Pip answer him?')
    c.prompt('Sit by the window','Stay on the branch')
  })
}

function answer(c,near) {
  const s=c.local
  s.choice=false
  c.lock=false
  c.shot=null
  c.prompt('')
  c.hint('')
  c.flags.riverReunion=near?'window':'branch'
  c.save()
  const p=near?offset(c.sites.basket,0,.025,0):s.twig
  c.spawn(p,s.face,true)
  c.sound(near?'wing':'rustle',p)
  s.answer=p
  s.near=near
  const pair=near?track(offset(p,-.14,.37,1.09),offset(p,-.37,.19,.99),
    offset(p,.56,.09,.31),52,offset(p,.46,.081,.175)):
    track(offset(p,.19,.32,.49),offset(p,.28,.49,.66),offset(p,0,-.11,-.19),44,offset(p,-.06,-.24,-.41))
  const crossing=c=>{
    const k=ease(c.elapsed/1.34)
    return frame(offset(c.g,-.82+.58*k,.21-.13*k,.59-.43*k),c.g,43)
  }
  const pip=near?close(p,point(-.21,.096,.161),point(-.108,.021,.149),34):
    close(p,point(.214,.061,-.122),point(.146,.022,-.074),34)
  const face=near?offset(s.face,.32,-.061,-.14):s.face
  const launch=c=>{
    const k=c.line?beat(c):1
    if(!near){
      // Clear the leaves before dipping under her wings into the sunset.
      const rise=c.line?ease((c.elapsed-1.02)/1.41):1
      return frame(offset(c.g,.18+.175*k,.052-.08*k-.142*rise,-.12-.18*k),c.g,37+6*k)
    }
    return frame(offset(c.g,.19+.44*k,.07+.21*k,.11+.31*k),c.g,37+6*k)
  }
  c.say([
    ['Pip',near?'Move over a little. I want to see the river.':'I’m staying up here today.',near?crossing:pip],
    ['Gardener',near?'There. You can see all the way to the palace.':'All right. I can hear you from there.',pair],
    ['Pip','The first bird. Does he ever get to see the river?',pip],
    ['Gardener','No. They keep him in a cavern under the palace.',
      close(face,near?point(-.98,-.13,.11):point(-.35,-.13,.85),near?point(-.78,-.094,.31):point(-.31,-.12,.73),38)],
    ['Pip','Get your boat. I’ll fly ahead.',launch],
  ],()=>{c.shot=launch;c.next()})
}

function snare(c){
  const {feet}=c.local,t=c.elapsed
  const arrive=ease(t/.97), withdraw=ease((t-1.54)/.85)
  const reach=arrive*(1-withdraw)
  const admit=ease((t-2.56)/.97)
  const cut=offset(c.sites.basket,.477,-.088,.253)
  const hand={mark:offset(cut,0,.22*sin(PI*reach),0),tip:true,weight:reach,tilt:-.36}
  const yaw=bearing(feet,cut)*(.64+.36*arrive-.66*ease((t-2.11)/1.17))
  c.actor('Gardener',feet,yaw,'hesitate',.8*withdraw,{
    hands:[hand],lean:.43*reach+.105*withdraw+.088*admit,roll:.107*reach-.069*withdraw,
    look:cut,sink:.084*admit,nod:.045*withdraw+.101*admit,blink:sin(PI*ease((t-2.53)/.28)),
    voice:1.63,
  })
}

function admission(c){
  const {feet}=c.local,t=c.elapsed
  // He cannot meet her eye again until he hears her voice.
  const answer=c.line.index===4
  const lift=answer?ease((t-.37)/1.49):0
  const fall=answer?1:ease((t-1.57)/1.14)
  const cut=offset(c.sites.basket,.477,-.088,.253)
  const yaw=blend(.34*bearing(feet,cut),bearing(feet,c.g),.39*fall+.61*lift)
  c.actor('Gardener',feet,yaw,'hesitate',answer?0:.8*(1-ease(t/1.72)),{
    look:between(offset(cut,0,-.52*fall,0),c.g,lift),lean:(.193+.053*fall)*(1-lift),
    sink:(.084+.034*fall)*(1-lift),roll:-.069*(1-lift),
    nod:(.146-.065*fall)*(1-lift),blink:answer?0:sin(PI*ease((t-1.63)/.34)),
  })
}

function apology(c){
  const {feet}=c.local,t=c.elapsed
  const wind=ease(t/.59)*(1-ease((t-2.1)/.84))
  const chest=ease((t-2)/1.12)*(1-ease((t-4.01)/1.19))
  const sorry=ease((t-4.62)/.74), glance=ease((t-5.39)/.76)
  // Remember wrapping a wing. His right hand crosses the open palm,
  // comes to his heart and falls before he can say the last two words.
  const sweep=ease((t-1.09)/.87)
  const hand=offset(feet,-.158+.241*sweep,1.141+.048*sweep+.082*sin(PI*sweep),.364)
  const palm=offset(feet,.113,1.106,.375)
  c.actor('Gardener',feet,bearing(feet,c.g)-.24*wind,'heart',chest,{
    hands:[{mark:hand,weight:wind,tilt:-.38+.44*sweep,twist:-.22-2.57*sweep},
      {mark:palm,weight:wind,tilt:-.39+.44*sweep,twist:.17}],
    look:between(c.g,palm,wind),turn:-.16*chest,lean:.14*wind+.118*sorry,
    sink:.036*wind+.065*sorry,roll:.077*wind-.08*chest+.055*sorry,
    nod:.18*sorry-.28*glance-.23*chest,blink:sin(PI*ease((t-4.67)/.34)),
    sad:true,voice:1.98,
  })
}

// The air between them stays empty until the player chooses to cross it.
// Both answers end with Pip taking the lead, from her chosen perch.
function atWindow(c){
  const s=c.local, i=c.line?.index, u=c.line?beat(c):1
  const t=c.elapsed
  const feet={...s.feet}
  let action='idle',amount=1
  if(s.answer){
    const k=i===0?ease(t/1.34):1
    const shift=s.near?(i===0?ease((t-.51)/.82):1):0
    feet.x+=.32*shift
    feet.z-=.14*shift
    feet.y=c.height(feet.x,feet.z)
    const hop=between(s.twig,s.answer,k)
    if(s.near){
      hop.x-=.23*sin(PI*k)
      hop.y+=.14*sin(PI*k)
    }
    Object.assign(c.g,hop)
    c.perched=!s.near||k===1
    const facing=-bearing(s.answer,feet)
    c.g.heading=s.near?2.68+(2*PI+facing-2.68)*ease((k-.46)/.54):facing
    if(s.near&&i===1)c.g.heading=facing+.79*u
    if(s.near&&i===2)c.g.heading=facing+.79*(1-u)
    if(i===1){
      action='point'
      amount=sin(PI*u)
    }else if(shift>0&&shift<1)action='walk'
    if(i===4||!c.line){
      const fly=c.line?ease((t-.67)/1.87):1
      c.perched=!!c.line&&t<.63
      c.g.heading=facing*(1-ease(t/.98))-.47*fly
      Object.assign(c.g,offset(s.answer,.85*fly,.47*fly+.28*sin(PI*fly),1.56*fly))
      c.g.bank=.43*sin(PI*fly)
    }
  }else{
    const start=-bearing(s.twig,s.face)
    const wing=i===4?ease((t-.08)/.61)*(1-ease((t-1.43)/.63)):0
    c.g.heading=start+(i===4?-.48*wing:i===6?-1.13*u:i===7?-1.13*(1-u):0)
    c.g.yawSpeed=13*wing
    const pause=i===3?t-c.line.seconds+reactionSeconds:-1
    const recoil=ease(pause/.226)*(1-ease((pause-.52)/.49))
    c.g.heading-=.77*recoil+.28*(i===3?ease(pause/1.15):i===4?1-ease(t/.59):0)
    c.g.y=s.twig.y+.058*recoil
    c.g.bank=-.35*recoil-.64*wing
    c.perched=recoil<.12
    if(i===1){action='reach';amount=.46*(1-ease(t/1.16))}
    if(i===2)return snare(c)
    if(i===3||i===4)return admission(c)
    if(i===5)return apology(c)
  }
  let yaw=bearing(feet,c.g)
  if(!s.answer&&i===1)yaw-=1.43*ease((u-.91)/.09)
  if(s.near&&i===1)yaw+=2.33*sin(PI*u)
  c.actor('Gardener',feet,yaw,action,amount)
}

const home={
  title:'The broken snare',
  setup(c) {
    const b=c.sites.basket, s=c.local
    window(c,b)
    newBasket(c)
    s.feet=offset(b,1.08,0,.65)
    s.feet.y=c.height(s.feet.x,s.feet.z)
    s.face=offset(s.feet,0,1.51,0)
    s.twig=offset(b,1.24,.878,2.215)
    c.spawn(offset(b,1.14,1.09,11.6),s.face)
    c.actor('Gardener',s.feet,0)
    c.hint('Fly to the open window. He’s waiting by the flowering tree.')
  },
  draw(c) {
    const s=c.local
    if(s.talking)return atWindow(c)
    c.actor('Gardener',s.feet,bearing(s.feet,c.g),s.called?'wave':'idle')
  },
  update(c) {
    const s=c.local
    if(s.talking)return
    if(c.distance(s.face)<3.6)confession(c)
    else if(c.distance(s.face)>24)c.hint('The cottage stands on the bank beneath the pink blossoms.')
  },
  action(c,key) {
    const s=c.local
    if(s.choice){
      if(key==='main' || key==='alt')answer(c,key==='main')
      else c.toast('Choose the window or the branch.')
      return true
    }
    if(key==='call' && !s.talking){
      s.called=true
      c.toast('He raises an empty hand.')
    }
  },
}

export const scenes={14:home,15:practice,16:escort}
