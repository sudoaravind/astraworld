import {warning,consent,decision,refuge} from './keeper.mjs'
import {wake} from './flight-trail.mjs'
import {cageZ,deck,pathX} from './cave-art.mjs'
import {beat,between,close,ease,frame,offset,point as p,track} from './river-camera.mjs'
import {sip} from './nectar.mjs'
import {hold,compose} from './direction.mjs'

const {PI,sin,cos,atan2}=Math
const branch=p(0,1.55,cageZ),threshold=p(0,1.55,34.564)
const sill=p(0,1.552,33.99),firstWing=p(-.177,1.553,33.541)
const width=1.36*sin(3*PI/16)
const hinge=p(-width/2,1.588,35-.68*cos(3*PI/16))
const turn=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*k
const where=p(pathX,deck+.015,32.71)

export function remember(c){
  const portrait=close(offset(refuge,0,.012,-.007),p(.181,.057,-.124),p(.134,.028,-.086),36)
  const approach=c=>frame(offset(c.g,.192,.074,-.343),offset(c.g,-.091,.017,.542),43)
  const lines=[['Keeper','He nearly broke a wing when I lifted the cage.',warning]]
  if(!c.local.carrying){
    lines.push(['First bird',c.flags.sawBolt?'You came back. Is that her?':'Did she bring the basket?',portrait],
      ['Pip',c.flags.sawBolt?'She can lift it. I tried.':'She left it in the boat.',compose(approach,1.12)])
  }
  c.say(lines,()=>{
    c.hint('A little branch outside the door.')
  })
}

// Stay on one side of the perch. Both faces and the distance between them
// are visible as the bird decides whether to move the last few inches.
export const doorway=compose(c=>{
  const t=ease(c.local.quiet/2.13)
  // On a phone look slightly down along a gap in the brass ribs. This
  // leaves the last hop clear of Mullai's face and room for Pip's tail.
  const tall=ease((1.34-(c.camera?.aspect??1.78))/.74)
  const side=p(-.935+.212*t,1.639-.048*t,34.068+.062*t)
  const over=p(-.958+.219*t,1.953-.113*t,33.959+.138*t)
  return frame(between(side,over,tall),p(0,1.564-.021*tall,34.41-(.14+.028*tall)*t),44-2*t)
},1.29,0,0)

function unhook(c){
  const u=ease(c.elapsed/2.128)
  return frame(p(.039+.313*u,1.522+.171*u,33.902-.217*u),p(.391-.072*u,1.578+.036*u,34.314-.193*u),33)
}
function followDoor(c){
  const u=beat(c)
  return frame(p(.316-.093*u,1.647-.039*u,32.362+1.055*u),p(.613-.531*u,1.673-.109*u,34.378),43-9*u)
}

export function listen(c){
  const s=c.local
  const glance=close(offset(threshold,-.008,.006,-.012),p(-.176,.035,-.107),p(-.143,.017,-.092),35)
  const pip=close(sill,p(-.194,.047,.162),p(-.142,.024,.124),36)
  const petition=close(threshold,p(-.125,.047,-.143),p(-.17,.01,-.129),34)
  c.callLabel=''
  c.say([
    ['First bird',s.song?'You sound like the green one.':'Is the green one still up there?',glance],
    ['Pip','He still leaves you half the swing.',pip],
    ['First bird','I used to have to push him over.',glance],
    hold(3.127,compose(decision,1.411)),
    ['Keeper','I’ll hold the shutter.',consent],
    hold(2.36,unhook),
    hold(2.086,compose(followDoor,1.146)),
    ['First bird','A little further back. Both of you.',petition],
  ],()=>{
    Object.assign(c.g,sill,{pitch:0})
    s.phase='space'
    s.away=0
    s.mullai=32.71
    c.hint('Give him room to fly.')
    c.shot=null
  })
}

// The first downstroke belongs to him. No change of player position,
// heading, input or clock when he takes it. If Pip waits facing the door
// he is framed beside her, and can be watched for as long as she likes.
export function release(c){
  const s=c.local
  s.openAt=c.t
  s.phase='open'
  c.hint('Lead him back to the river.')
  c.prompt('Face the way out')
  c.callLabel='Two notes'
}

export function firstFlight(c,input){
  const s=c.local
  const age=c.t-s.openAt
  const move=input.turn||input.thrust||input.lift||input.boost
  if(move||s.bearing)s.freeLook=true
  if(!s.freeLook&&age<2.22){
    const u=ease((age-.26)/1.335)
    const focus=s.royal??threshold
    c.shot=frame(offset(focus,-.131-.271*u,.061+.043*u,-.218-.163*u),offset(focus,.017,.015,-.08*u),39+8*u)
  }else c.shot=null
  if(age>1.719&&s.wake){
    c.shot=null
    c.relay={water:s.water,friend:s.royal,wake:s.wake,mullai:s.headingHome,keeper:s.keeperZ}
    c.next()
  }
}

function performance(c){
  const s=c.local
  const i=c.line?.index,t=c.elapsed
  const talking=s.phase==='talk',open=s.phase==='space'||s.phase==='open'
  const advance=talking&&i===4?ease(t/1.818):talking&&i>4?1:0
  const lift=talking&&i===5?ease((t-.354)/.534):talking&&i>5?1:0
  const pull=talking&&i===5?ease((t-1.066)/1.126):talking&&i>5?1:0
  const step=talking&&i===6?ease((t-.352)/1.587):talking&&i>6||open?1:0
  const settle=talking&&i===6?ease(t/1.861):talking&&i>6||open?1:0
  const torso=talking&&i===5?1:talking&&i===4?ease((t-1.036)/.796):
    talking&&i===6?1-ease(t/.582):0
  const angle=.306*pull+1.834*settle
  const latch=.739*lift*(1-ease((pull-.35)/.65))
  const gate=s.art.door
  gate.rotation.y=open?2.14:angle
  s.art.latch.rotation.z=latch
  if(latch>.197&&!s.unlatched){
    s.unlatched=true
    c.sound('pin',hinge)
  }
  // The first seventeen degrees are hand-driven. Then gravity takes
  // the door the rest of the way and Mullai steps off the centre line.
  const grip=width-.113+.145*cos(latch)
  const mark=offset(hinge,grip*cos(angle)-.128*sin(angle),.145*sin(latch)-.018,
    -.129*cos(angle)-grip*sin(angle))
  const point=between(p(pathX,where.y,s.mullai),p(.86,where.y,34.227),advance)
  const position=between(point,p(1.75,where.y,33.476),step)
  let yaw=turn(-.758,-1.371,advance*(1-step))
  // She gives him the whole length of the walkway, starting on his
  // request. Her trip back has its own pace even if Pip stops to hover.
  if(open||talking&&i>=7){
    s.leaveAt??=c.time+.476
    const gone=Math.max(0,c.time-s.leaveAt)
    const k=ease(gone/.96)
    s.headingHome=position.z=Math.max(8.078,33.476-2.046*gone*ease(gone/1.137))
    position.x=1.75+.298*k*ease((position.z-8.078)/4.12)-.081*(1-ease((position.z-8.078)/4.12))
    yaw=turn(yaw,-PI,k)
  }
  const watch=between(branch,mark,torso)
  const walking=(s.mullai<32.71||advance>0&&advance<1||step>0&&step<1||
    c.time>s.leaveAt&&s.headingHome>8.08)&&torso<.83
  const far=1-ease((32.71-s.mullai)/1.83)
  const hand={mark,weight:torso,tilt:.134+.075*lift,twist:1.275,curl:.447}
  c.actor('Gardener',position,yaw*far,walking?'walk':'idle',1,{
    hands:[hand],look:watch,lean:.064+.128*torso,roll:.064*torso,sad:true,
    smile:s.phase==='open'?-.041:-.226,sink:.047*torso,
  })
}

export function atDoor(c){
  const s=c.local,i=c.line?.index,t=c.elapsed
  performance(c)
  // Each small landing has a different duration. Calling too soon sends
  // him back, with a visible push and recoil rather than a reset of pose.
  const easeOut=ease((c.t-s.startled+.956)/.243)
  const retreat=c.t<s.startled
  const quiet=retreat?s.retreat*(1-easeOut):s.quiet
  const a=ease((quiet-.31)/.391), b=ease((quiet-1.391)/.43)
  const mark=a<1?between(refuge,branch,a):between(branch,threshold,b)
  mark.y+=.062*sin(PI*a)+.054*sin(PI*b)
  if(retreat){
    mark.x-=.088*easeOut*(1-ease((c.t-s.startled+.461)/.461))
    mark.y+=.081*sin(PI*easeOut)
  }
  if(s.phase==='talk'){
    const meet=i===3?ease((t-.287)/.798)-ease((t-1.993)/.876):0
    const answer=i===3?ease((t-.968)/.331)-ease((t-1.858)/.371):0
    // On both routes, he now comes to the door of his own accord.
    // Two steps on the shared branch. Neither bird crosses the bars.
    Object.assign(c.g,offset(sill,0,.033*Math.abs(sin(2*PI*meet)),.369*meet))
    c.g.pitch=.091*meet
    mark.z-=.073*answer
    mark.y+=.029*sin(PI*answer)
  }
  const flying=s.phase==='open'
  const age=flying?c.t-s.openAt:-1
  const spring=ease((age-.434)/1.038)
  const leap=age>.339
  if(flying){
    mark.y-=.014*sin(PI*ease((age-.121)/.293))
    if(leap&&!s.leapt){c.sound('wing',threshold);s.leapt=true}
    if(spring>=1){
      s.wake??=wake(firstWing,PI)
      c.companion=s.royal=s.wake.follow(c,.661)
      return
    }
  }
  let yaw=2.249+(PI-2.249)*a+.154*sin(sin(c.time*2)*.8)
  if(s.phase==='talk'&&i>=4)yaw-=.93*(i===4?ease(t/.91):i===7?1-ease(t/1.091):1)
  const u=spring
  s.royal=between(mark,firstWing,u)
  s.royal.y+=.097*sin(PI*u)+.052*sin(PI*ease(u/.33))
  s.royal.x+=.071*sin(PI*u)
  const drink=s.feeding?sip(c,s.royal,yaw):null
  const actor=c.bird('Royal',s.royal,drink?.yaw??yaw+.41*sin(PI*u),!leap,1.08,
    {callAge:s.song&&i===0?t:i===3&&t>1.257?t-1.257:99,grip:drink?.grip})
  actor.rotation.z=-.27*sin(PI*u)
}
