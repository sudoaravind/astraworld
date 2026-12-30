import {carry,hold,compose} from './direction.mjs'
import {aim,glidePath} from '../story/flight.mjs'
import {bearAway,leave,lookBack,freshet,riverSound,turnBack} from './high-water.mjs'
import { gold, ink, light, paint, jade, teak, workshop, mix } from '../story/landmark-paint.mjs'
import { crossing } from './river-launch.mjs'
import { escort } from './river-escort.mjs'
import {newBasket} from './home-art.mjs'

import {beat,between,blend,close,ease,frame,offset,point,track} from './river-camera.mjs'

const {atan2,cos,sin,PI,max,hypot}=Math
const bearing = (p,q) => atan2(q.x-p.x,q.z-p.z)

// The empty basket, a cut snare and a real perch on the flowering tree.
// Leave the space between the two perches entirely open.
function workcloth(c,basket) {
  const pen=workshop(c.root,paint(c.gardens),basket)
  const {rod,face,finish}=pen
  // Mullai kept the broken wire on a square of indigo cloth. The cut ends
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
    rod(shade(a),shade(b),.00109,0x0d1426,5)
    rod(a,b,.00094,tint,8)
  }
  const loop=t=>[.329+.051*cos(t),.001+.0019*sin(2*t),.159+.037*sin(t)]
  for(let i=0;i<34;i++){
    const a=.35+i*.16
    wire(loop(a),loop(a+.16),i%5?0xffbf52:0xfffbcc)
  }
  wire(loop(.35),[.431,.005,.218],0xffe098)
  wire(loop(.35+34*.16),[.467,.004,.119],0xffe098)
  // Open shears. The ends of the wire have curled away from the cut.
  for(const d of [-1,1]){
    const loop=a=>[.556+.029*cos(a),.009+d*.002,.168+.0215*sin(a)+.026*d]
    for(let i=0;i<26;i++)rod(loop(i*PI/13),loop((i+1)*PI/13),.00255,teak,6,false)
    rod(loop(PI),[.47,.009,.172],.0045,0x66544a)
    const blade=a=>[.475-.067*a,.009+.0015*d,.173-.026*a*d]
    const a=blade(0),b=blade(1)
    face([0x9ab4ad,0x8ba9b4,0xf1cf91,0xf5ebcd],a,b,[b[0],b[1],b[2]+.004*d],
      [a[0],a[1],a[2]+.01*d])
    rod(a,b,.00165,light)
  }
  pen.turned(.477,0,.17,[[0,.0031,ink],[.016,.0041,gold],[.018,.0035,light]])
  finish('Window · the severed wire',0,basket.y-.13)

}

export const jasmine=b=>offset(b,1.261,.433,2.211)
export function jasmineBranch(c){
  const basket=c.sites.basket
  const pen=workshop(c.root,paint(c.gardens),basket)
  const {rod,face,finish,turned}=pen
  // A low arm of the jasmine, tied across a fork above its clay pot.
  const h=c.height(basket.x-.604,basket.z+1.801)-basket.y
  turned(-.604,h,1.801,[[-.174,.19,ink],[.19,.29,0x772e29],[.473,.351,0xb54d2d],
    [.481,.367,0xf68539],[.544,.371,0x99512f],[.549,.296,0x472730]],22)
  // Follow the rising stem in its own normal plane. A single unbroken
  // cambium surrounds the bend and tapers to the two newest leaf buds.
  const tip=u=>{
    if(u<0)return [-.6+.064*sin(5*u),-.304+(-h-.72)*u,1.802+.036*sin(8*u)]
    const w=max(0,u-.901)
    return [-.6+2.158*u+.028*sin(18*u)*sin(7.28*u),
      -.304+.752*(1-(1-u)**4)-.041*u+.025*sin(2*PI*u)+2.38*w*w,
      1.802+.416*(1-(1-u)**5)-.017*sin(PI*u)+.041*sin(18.22*u)*sin(7.28*u)-2.08*w*w]
  }
  function bark(u,j){
    const p=tip(u),q=tip(u+.002)
    const length=hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])
    const dx=(q[0]-p[0])/length,dy=(q[1]-p[1])/length,dz=(q[2]-p[2])/length
    const r=hypot(dx,dy),a=2*PI*j/18
    const knot=sin(8.44*PI*u+.73)**12
    const rad=(.068-.054*u-.012*u*u)*(1+.116*knot+.049*sin(a*5+u*13))
    const d=cos(a)*rad,e=sin(a)*rad
    const grain=.041*cos(a*11+13*u)+.064*sin(a*6.71+u*4.56)+.037*cos(u*57+2*a)
    const tone=.389+.29*cos(a)-.082*sin(a)+grain-.143*knot
    return {v:[p[0]-d*dy/r-e*dz*dx/r,p[1]+d*dx/r-e*dz*dy/r,p[2]+e*r],
      tint:mix(0x392332,0xb07c43,tone)}
  }
  let prev
  for(let i=-24;i<=76;i++){
    const u=i<0?i/24:i/76
    const ring=Array.from({length:18},(_,j)=>bark(u,j))
    if(prev)for(let j=0;j<ring.length;j++){
      const k=(j+1)%ring.length
      const a=prev[j],b=prev[k],d=ring[k],e=ring[j]
      face([a.tint,b.tint,d.tint,e.tint],a.v,b.v,d.v,e.v)
    }
    prev=ring
  }
  for(const [u,a,size] of [[.32,2.7,1],[.471,1.17,1],[.556,-.25,.89],[.726,2.12,.55],[.964,-.62,.32],[1,-1.16,.31]]){
    const [x,y,z]=tip(u)
    const bud=[x+.054*cos(a)*size,y+(u>.9?-.369:.067)*size,z+.082*sin(a)*size]
    rod([x,y,z],bud,.0038,0x64742d,7)
    for(let j=0;j<4;j++){
      const b=a+2.4*j
      const leaf=(d,w)=>[bud[0]+size*(.156*d*cos(b)+w*sin(b)),bud[1]+size*(.078*sin(d*2.72)-.061*d*d+.51*w+.019*j*d),
        bud[2]+size*(.156*d*sin(b)-w*cos(b))]
      for(let i=0;i<6;i++){
        const t=i/6,k=(i+1)/6
        for(const s of [-1,1]){
          const side=t=>leaf(t,s*.044*sin(t*PI))
          face([0x619232,s<0?0x13553e:0x529441,0x89ad3b,0x9cc650],leaf(t,0),side(t),side(k),leaf(k,0))
        }
      }
    }
    for(let i=0;i<(u>.9?2:5);i++){
      const f=i*2.4
      const centre=[bud[0]+.021*cos(f),bud[1]+.031+.009*sin(i),bud[2]+.021*sin(f)]
      rod(bud,centre,.0028,jade)
      for(let j=0;j<7;j++){
        const b=j*2*PI/7+.32*i
        const q=(r,w)=>[centre[0]+r*cos(b)+w*sin(b),centre[1]+r*.51+1.8*w*w,centre[2]+r*sin(b)-w*cos(b)]
        face([0xffc744,0xffecd0,0xfffedd,0xfff9e6],centre,q(.012,.0057),q(.019,0),q(.012,-.0057))
      }
    }
  }
  for(let j=0;j<12;j++){
    const [x,y,z]=tip(.061+.029*j)
    const end=[x-.22-.264*pen.rand(),y+.197+.227*pen.rand(),z+.213*pen.rand()]
    rod([x,y,z],end,.0092,teak)
    for(let i=0;i<16;i++){
      const a=2.4*i,r=.077+.096*pen.rand()
      const point=(u,w)=>[end[0]+r*u*sin(a)+w*cos(a),end[1]+.063*sin(u*2.61)-.178*u*u+.091*cos(i*i)+.54*w,end[2]+r*u*cos(a)-w*sin(a)]
      const tip=point(1,0),vein=point(.51,0)
      face([0x103e44,0x307345,0x739341,0x829a53],point(0,0),point(.51,.038),tip,vein)
      face([0x315531,0x9cab57,0x398049,0x124441],point(0,0),vein,tip,point(.49,-.034))
      if(i%3)continue
      const centre=[end[0]+.061*cos(i),end[1]+.073+.026*sin(a),end[2]+.047*sin(i)]
      rod(end,centre,.0028,jade)
      for(let k=0;k<6;k++){
        const f=k*PI/3+a
        const q=(r,w)=>[centre[0]+r*cos(f)+w*sin(f),centre[1]+r*.32,centre[2]+r*sin(f)-w*cos(f)]
        face([0xffbf4a,0xffdbb8,0xfffcec,0xfff6ce],centre,q(.011,.005),q(.019,0),q(.011,-.005))
      }
    }
  }
  finish('Cottage · Pip’s branch',0,basket.y)
}


function confession(c) {
  const s=c.local,b=c.sites.basket
  s.phase='truth'
  c.lock=true
  c.prompt('')
  c.hint('')
  c.spawn(s.twig,s.face,true)
  const {twig,face}=s
  const pair=compose(carry(
    frame(offset(twig,.736,.106,.639),offset(twig,-.211,-.059,-.451),35),
    frame(offset(twig,.542,.061,.331),offset(twig,-.184,-.051,-.34),35),0,1,.023,.86),1.32,.009)
  const listen=carry(
    frame(offset(face,.669,.04,1.029),offset(face,.036,-.046,.08),36),
    frame(offset(face,.48,.076,.724),offset(face,.031,-.049,.084),35),2,3)
  const tiles=track(offset(face,-.84,-.558,1.07),offset(face,-.817,-.43,.915),
    offset(face,.013,.061,.102),43,offset(face,.034,.071,.054))
  const wire=track(offset(b,.428,.176,.54),offset(b,.426,.05,.427),
    offset(b,.388,-.114,.173),32,offset(b,.391,-.117,.18))
  const aside=close(offset(face,-.008,-.093,.049),point(.536,-.041,.511),point(.506,.021,.418),36)
  const recoil=c=>{
    const k=beat(c)
    return frame(offset(c.g,.246-.043*k,.06+.026*k,-.182+.049*k),offset(c.g,.012,.003,.019),38)
  }
  const regret=carry(frame(offset(face,.179,-.162,.808),offset(face,.033,-.141,.079),36),
    frame(offset(face,.119,-.092,.669),offset(face,.024,-.144,.086),36),9,10,.06,.94)
  const space=compose(frame(offset(twig,.492,.11,.324),offset(twig,-.161,-.046,-.26),39),1.314,.057)
  s.hold=space
  const wing=c.flags.wildAskedWing
  c.say([
    ['Pip',wing?'Was it your wire?':'He knows our whistle.',pair],
    ['Mullai',wing?'Yes.':'I used to whistle to him in the basket.',pair],
    ['Pip',wing?'Were you going to sell me, too?':'Why did you sell him?',listen],
    ['Mullai','We lost half the roof that year.',listen],
    ['Mullai','One bird paid for the tiles.',tiles],
    ['Mullai','The next morning I went back for another.',compose(wire,1.196)],
    ['Pip',wing?'And if I hadn’t hurt my wing?':'My wing?',close(twig,point(.158,.043,-.149),point(.111,.038,-.138),34)],
    ['Mullai',wing?'I’d have taken you straight to the palace.':'I set the wire.',aside],
    hold(2.17,recoil),
    ['Pip','You let me think you just found me.',regret],
    hold(1.32,regret),
    ['Mullai','I’m sorry, Pip.',compose(track(offset(twig,.376,.153,.254),space.eye,
      offset(twig,-.133,-.065,-.171),44,space.target),1.314,.057)],
  ],()=>{
    const perch=offset(s.twig,.062,0,.004)
    c.spawn(perch,s.face,true)
    s.rest=perch
    s.glide=null
    listenClose(c)
  })
}

function listenClose(c){
  c.local.phase='space'
  c.lock=false
  c.perched=true
  c.shot=c.local.hold
  freshet(c)
  c.marker=c.local.bearing=null
  c.local.signal=0
  if(c.local.run)c.prompt('Cross to her','Stay on the branch')
  else c.prompt('Fly to the river','Stay on the branch','Cross to her')
  c.hint('')
}

function answer(c,near) {
  const s=c.local
  s.phase='decision'
  c.lock=true
  c.shot=null
  c.prompt('')
  c.hint('')
  c.marker=null
  s.chosen=c.time
  s.weather=c.storm
  c.flags.riverReunion=near?'window':'branch'
  c.save()
  const mark=near?offset(c.sites.basket,0,.027,0):offset(s.twig,.062,0,.004)
  c.sound(near?'wing':'rustle',mark)
  s.answer=mark
  s.near=near
  const pair=near?track(offset(mark,-.167,.414,1.06),offset(mark,-.441,.177,.994),
    offset(mark,.344,.084,.326),49,offset(mark,.386,.094,.164)):
    track(offset(mark,.216,.341,.529),offset(mark,.314,.479,.74),
      offset(mark,-.073,-.126,-.209),42,offset(mark,-.132,-.211,-.42))
  const crossing=c=>{
    const k=ease(c.elapsed/1.87)
    return frame(offset(c.g,-.691+.48*k,.212-.134*k,.52-.354*k),c.g,42)
  }
  const face=near?offset(s.face,.264,-.044,-.088):s.face
  const look=close(offset(face,-.036,-.041,.042),near?point(-.792,-.174,.418):point(.39,.073,.792),
    near?point(-.668,-.097,.301):point(.312,-.014,.669),36)
  const launch=c=>{
    const k=c.line?beat(c):1
    const h=near?-.164:.182
    return frame(offset(c.g,h-.041*k,.063-.108*k,near?.148-.67*k:-.178-.23*k),
      offset(c.g,0,.01,.117*k),34+14*k)
  }
  const water=c.flags.sawSnag?'A tree just washed down past the ferry.':'The river’s rising. He’s still down there.'
  const clue=c.flags.sawBolt?'I can’t lift the bolt by myself.':'Can you get us in?'
  c.say([
    near?hold(2.19,crossing):['Pip','Stay there.',close(mark,point(.158,.054,-.151),point(.126,.021,-.123),35)],
    ['Pip',water,compose(pair,1.32,near?.086:0,near?.417:Infinity)],
    ['Mullai',c.flags.sawSnag?'He’s still down there, isn’t he?':'There’s a landing under the palace.',look],
    ['Pip',clue,near?close(mark,point(-.186,.071,.159),point(-.134,.028,.14)):compose(pair,1.32,near?.086:0,near?.417:Infinity)],
    ['Mullai','I’ll get the boat.',look],
    hold(2.27,launch),
  ],()=>{c.lock=false;c.relay={storm:c.storm};c.next()})
}

function atWindow(c){
  const s=c.local,{twig,feet,face}=s
  const i=c.line?.index??(s.answer?5:-1),t=c.line?c.elapsed:s.answer?2.27:0
  const u=c.line?beat(c):1
  if(s.answer){
    const k=i===0?ease(t/1.82):1
    const shift=s.near?(i===0?ease((t-.45)/1.041):1):0
    const foot=offset(feet,.264*shift,0,-.088*shift)
    foot.y=c.height(foot.x,foot.z)
    const hop=between(offset(twig,.062,0,.004),s.answer,k)
    if(s.near){
      hop.x-=.302*sin(PI*k)
      hop.z+=.312*sin(PI*k)
      hop.y+=.281*sin(PI*k)
    }
    const fly=i===5?ease(t/2.27):c.line?0:1
    const facing=aim(s.answer,foot)
    const turn=aim(twig,face)-.219
    const flight=aim(point(51.67,5.83,44.35),point(49.1,1.3,50.94))
    const yaw=turn+atan2(sin(facing-turn),cos(facing-turn))*ease((k-.461)/.539)
    const heading=yaw+atan2(sin(flight-yaw),cos(flight-yaw))*(i===4?.55*u:i===5?.55+.45*ease(t/.58):0)
    const out=between(hop,point(51.67,5.83,44.35),fly)
    out.y+=.331*sin(PI*fly)
    Object.assign(c.g,out,{heading,chase:heading,bank:.451*sin(fly*PI),pitch:.207*sin(PI*fly),speed:3.51*sin(PI*fly)})
    c.perched=(!s.near||k===1)&&fly<.002
    const walk=shift>0&&shift<1
    const head=bearing(foot,c.g)
    c.actor('Gardener',foot,head,walk?'walk':'idle',1,{look:c.g,sad:true,smile:-.33,
      nod:i===0?.11*sin(PI*u):i===4?.091*sin(PI*u):0})
    return
  }
  const snip=offset(c.sites.basket,.424,-.124,.205)
  const focus=i===4?.38*ease((t-.95)/1.28):i===5?.38+.62*ease(t/.59):i===6?1-ease(t/1.28):0
  const glance=i===3?ease((t-.2)/1.68):i===4?1-ease((t-.24)/1.22):0
  const regret=i===7?ease(t/2.09):i>=8&&i<=10?1:i===11?1-ease((t-.62)/1.32):0
  const reach=i===5?ease((t-.17)/1.02)*(1-ease((t-2.15)/.91)):0
  const fidget=i===8?ease((t-.13)/.19)*(1-ease((t-.93)/.73)):0
  const pull=i===8?ease((t-.082)/.517):i>=9||s.phase==='space'?1:0
  c.perched=fidget<.1
  Object.assign(c.g,offset(twig,.062*pull,.083*fidget,.004*pull),
    {heading:aim(twig,face)-.679*fidget-.219*pull,bank:-.34*fidget,pitch:.15*fidget})
  const look=between(between(c.g,offset(feet,-1.06,3.13,-1.27),glance),
    offset(snip,0,-.176*regret,0),max(focus,regret))
  const toward=bearing(feet,c.g),away=bearing(feet,snip)
  const yaw=toward+atan2(sin(away-toward),cos(away-toward))*focus
  const hand={mark:snip,tip:true,weight:reach,tilt:-.355,twist:-.24}
  c.actor('Gardener',feet,yaw,i===5?'idle':'hesitate',.33+.27*regret,{
    hands:[hand],lean:.234*reach+.089*regret+.033,roll:.05*reach-.018*regret,look,
    sink:.043*regret,smile:-.363,sad:true,nod:.066*regret+.085*Number(i===10)*sin(PI*u),
    blink:i===7?sin(PI*ease((t-.599)/.294)):undefined,
  })
}

const home={
  title:'The broken snare',
  blocked:(c,...args)=>c.local.log?.blocked(...args),
  setup(c) {
    const b=c.sites.basket,s=c.local
    c.sun='morning'
    c.dayPhase=.365
    c.storm=.164
    workcloth(c,b)
    if(!c.branch)jasmineBranch(c)
    newBasket(c)
    s.phase='arrive'
    s.feet=offset(b,.681,0,.661)
    s.feet.y=c.height(s.feet.x,s.feet.z)
    s.face=offset(s.feet,0,1.483,0)
    s.twig=jasmine(b)
    if(c.fresh||c.distance(b)>19)c.spawn(offset(b,1.14,1.09,11.6),s.twig)
    c.actor('Gardener',s.feet,bearing(s.feet,b),'work',.8,{look:b})
    c.hint('Mullai is at the window.')
  },
  draw(c) {
    const s=c.local
    riverSound(c)
    if(s.phase==='away'){
      c.actor('Gardener',s.feet,bearing(s.feet,s.twig),'hesitate',.41,{look:c.g,smile:-.33,sad:true})
      return
    }
    if(s.phase!=='arrive')return atWindow(c)
    const glance=s.turned||s.called?ease((c.t-(s.called||s.turned))/.63):0
    const yaw=bearing(s.feet,c.sites.basket)
    const delta=bearing(s.feet,c.g)-yaw
    c.actor('Gardener',s.feet,yaw+atan2(sin(delta),cos(delta))*glance,
      glance?'idle':'work',.73,{look:glance?c.g:c.sites.basket,smile:-.241})
  },
  before(c,dt,input){
    const s=c.local
    if(s.phase==='space'&&(input.turn||input.thrust||input.lift||input.boost||!c.perched))leave(c,false)
    if(s.phase==='away'&&!c.lock)bearAway(c,dt,input)
  },
  update(c,dt) {
    const s=c.local
    if(s.phase==='away'){
      if(s.glide){
        if(s.glide(c.g,dt)){s.glide=null;listenClose(c)}
        return
      }
      turnBack(c)
      return
    }
    if(s.phase!=='arrive')return
    if(s.glide){
      if(s.glide(c.g,dt))confession(c)
    }else if(c.distance(s.twig)<2.19||c.distance(s.face)<2.28){
      c.lock=true
      s.turned=c.t
      s.glide=glidePath(c.g,s.twig,{height:c.height,blocked:c.gardens.blocked},true,aim(s.twig,s.face))
      c.sound('wing')
    }else if(c.distance(s.face)>24)c.hint('The cottage is under the pink blossoms.')
  },
  action(c,key) {
    const s=c.local
    if(s.phase==='space'){
      if(key==='main'&&!s.run)leave(c,true)
      else if(key==='main'||key==='alt'||key==='extra')answer(c,key!=='alt')
      else if(key==='land'||key==='call')return false
      return true
    }
    if(s.phase==='away'&&!s.glide){
      if(s.turn)return true
      if((key==='main'||key==='land')&&c.distance(s.rest)<2.46){
        c.lock=true
        c.perched=false
        c.prompt('')
        c.hint('')
        s.glide=glidePath(c.g,s.rest,{height:c.height,blocked:c.gardens.blocked},true,aim(s.rest,s.face))
        return true
      }
      lookBack(c,key)
    }
    if(key==='call'&&s.phase==='arrive')s.called=c.t||.001
  },
}

export const scenes={14:home,15:crossing,16:escort}
