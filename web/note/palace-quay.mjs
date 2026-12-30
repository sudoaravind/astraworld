import {wicks} from './oil.mjs'
import {jasmine,produce,ripeMango,stringFlowers} from './market-goods.mjs'
import {canDrink,drink,taste} from './mango.mjs'
import {chime,hangBells,tassels} from './quay-bells.mjs'
import {p,frame,take,ease,mixPoint} from './palace-shots.mjs'
import {listenFor,orient} from './crosswind.mjs'
import {hold} from './direction.mjs'
import * as T from '../vendor/three.js'
import {workshop, paint, mix, light, gold, ink, jade, teak} from '../story/landmark-paint.mjs'

const {sin, cos, PI, abs, min,atan2}=Math
const red=0xd34331, ivory=0xffecc2
const quay=1.55
const posts=[5,12.5,19.5,27]
export const riverGate=p(-3,4.016,77.59)
const stalls=[
  {x:23,z:68.1,color:0xd64d2e,name:'Fruit seller',flag:'pipMango',prompt:'Stop by the mangoes',
    again:'Take the other half, then.',
    line:'Here. You can have the bruised bit.'},
  {x:16,z:62,color:0x176a85,name:'Coppersmith',flag:'pipBell',prompt:'Listen at the brass stall',
    again:'Brass for the shutters. Wood swells in the rain.',
    line:'All three. If the river rises, they’ll need them tonight.'},
  {x:9,z:68.1,color:0xb02956,name:'Flower seller',flag:'pipGarland',prompt:'Rest by the garlands',
    again:'Save the loose buds for the green one.',
    line:'Hang it higher this time. That green one eats the buds.'},
]

function shade(parent,x,z,w,d){
  const shadow=new T.Mesh(new T.PlaneGeometry(w,d),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 v;
      void main(){v=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;
      void main(){gl_FragColor=vec4(.1,.085,.16,.54*(1.-smoothstep(.18,1.,dot(v,v))));}`,
  }))
  shadow.rotation.x=-PI/2
  shadow.position.set(x,.011,z)
  parent.add(shadow)
  return shadow
}

function market(c,mat){
  const pen=workshop(c.root,mat,p(0,0,0))
  const {box,rod,turned,face,rand}=pen
  box(16,65,27,10.5,.63,quay-.07,0xa74729,ink)
  for(let i=0;i<90;i++)box(2.65+i*.3,65,.295,10.55,quay-.11,quay, mix(teak,light,.08+.16*rand()))
  for(const s of [-1,1]){
    const z=65+5.22*s
    box(16,z,27.2,.18,quay-.23,quay+.01,gold)
    for(let x=3;x<=29;x+=2)turned(x,0,z,[[-.19,.17,ink],[1.48,.135,teak],[1.65,.135,jade],[1.69,.14,gold]])
  }
  // A ramp between the two mooring posts goes down to the ferry deck.
  for(let j=0;j<5;j++)box(25,59.7-j*.19,1.47,.219,.33,quay-.19*j,teak)
  // Stepped landing on the palace side.
  for(let j=0;j<6;j++)box(2.3-.32*j,68,.36,3.5,.25,quay-.22*j,teak)
  for(const [i,stall] of stalls.entries()){
    const {x,z,color}=stall, s=Math.sign(65-z)
    shade(c.root,x+.31,z,5.32,4.45).position.y+=quay
    for(const d of [-1,1]){
      turned(x+1.47*d,quay,z,[[0,.105,ink],[2.48,.062,teak],[2.6,.075,gold]])
      for(const y of [.28,1.91,2.17])turned(x+1.47*d,quay+y,z,[[0,.073,light],[.054,.074,red]])
    }
    const roof=(u,v)=>[x+u,quay+2.7-.46*v*v+.078*cos(16*u)+.07*u*u,z+1.52*v]
    for(let j=0;j<36;j++)for(let k=-4;k<4;k++){
      const a=(j-18)*.1, b=a+.1, v=k/4
      const pigment=j%6<2?ivory:color
      face([pigment,mix(pigment,ink,.28),pigment,mix(pigment,ink,.13)],
        roof(a,v),roof(a,v+.25),roof(b,v+.25),roof(b,v))
      if(k===3 || k===-4){
        const e=Math.sign(k), l=roof(a,e), r=roof(b,e)
        face([gold,light,pigment],l,r,[x+a+.05,l[1]-.12-(j%2)*.11,z+1.52*e])
      }
    }
    box(x,z+.69*s,2.86,.71,quay,quay+.73,color)
    box(x,z+.69*s,2.96,.78,quay+.7,quay+.77,teak)
    for(let j=-1;j<=1;j++){
      const u=x+j*.85,v=z+.69*s
      produce(pen,i,j,u,quay+.77,v)
    }
    if(i===2)jasmine(c.root,x,quay+.77,z+.69*s)
  }
  for(const x of posts){
    for(const s of [-1,1]){
      const z=65+s*4.3
      turned(x,quay,z,[[0,.13,ink],[4.9,.053,teak],[5.07,.086,gold],[5.23,.008,light]])
      for(let j=0;j<4;j++)turned(x+.74-sin(j*2)*.28,quay,z+.69*cos(j*2),[[0,.13,ink],[.33,.26,red],[.47,.115,teak],[.51,.145,light],[.524,.1,ink]])
    }
    for(let j=0;j<23;j++){
      const at=k=>[x,quay+4.91-.68*sin(PI*k/23),60.7+8.6*k/23]
      const a=at(j),b=at(j+1)
      rod(a,b,.012,teak)
      face([gold,light,[jade,red,gold][j%3]],a,b,[x+.12,b[1]-.32,b[2]-.12])
    }
  }
  pen.finish('The fruit, brass and jasmine quay')
  ripeMango(c.root)
}

function ferry(c,mat){
  const {face,rod,turned,box,finish}=workshop(c.root,mat,p(0,0,0))
  for(let i=0;i<30;i++){
    const point=(j,s,k)=>{
      const a=j/15-1
      return [s*[.48,1,1,.86][k]*(1-.91*a**4),[-.27,.29,.57,.59][k]+.44*a**6,3.15*a]
    }
    for(const s of [-1,1])for(let k=0;k<3;k++)
      face([teak,red,gold][k],point(i,s,k),point(i+1,s,k),point(i+1,s,k+1),point(i,s,k+1))
    face(i%2?0xb66234:teak,point(i,-1,3),point(i+1,-1,3),point(i+1,1,3),point(i,1,3))
  }
  turned(0,1,3.09,[[0,.063,teak],[.34,.05,light],[.46,.095,gold],[.49,.04,light]])
  for(const s of [-1,1]){
    rod([s*.69,.58,-1.51],[s*.69,2.86,-1.51],.037,teak)
    face([gold,red,red,light],[s*.69,2.81,-1.51],[s*.69,2.27,-1.51],[s*.75,2.35,-2.71],[s*.81,2.62,-2.34])
    box(s*.69,-1.51,.13,.13,.61,.84,jade)
  }
  const hull=finish('The keeper’s ferry')
  wicks({root:hull,gardens:c.gardens},[[.697,2.188,-1.518,3.064,.812]])
  const pen=workshop(hull,mat,p(0,0,0))
  pen.rod([-.298,.302,-.041],[-.146,.406,-.052],.022,gold,12)
  pen.rod([-.22,.36,-.05],[.045,-.02,0],.019,light,12)
  pen.rod([.045,-.02,0],[1.11,-1,.12],.022,teak)
  for(const w of [-1,1]){
    pen.face([teak,light,gold,teak],[1.07,-.96,.12],[1.23,-1.13,.12+w*.121],
      [1.74,-1.96,.12+w*.105],[1.77,-2.02,.12])
  }
  const oar=pen.finish('Long sweep')
  return {hull,oar}
}

function shopkeepers(c){
  for(const [i,{x,z,name}] of stalls.entries()){
    const s=Math.sign(65-z)
    const speaker=p(x,quay,z-.061*s)
    const buyer=p(x-1.91,quay,z+1.12*s)
    const u=c.line?.speaker===name?min(1,c.elapsed/c.line.seconds):0
    const offer=ease(u,.061,.399)*(1-ease(u,.637,.931))
    const point=p(x-.194-.104*offer,quay+1.08+.114*offer,z+.428*s)
    const rest=p(x-.32,quay+.86,z+.61*s)
    const to=i===0&&c.g.z<67.38?c.g:p(buyer.x,quay+1.476,buyer.z)
    const attention=ease(u,.22,.526)*(1-ease(u,.89,1.17))
    const look=mixPoint(rest,to,attention)
    if(i===2){
      const pull=.44+.19*sin(c.time*2.91)+.37*offer
      const hands=[1,-1].map(d=>{
        const high=d===1
        const mark=p(x+d*(.103+.086*pull),2.788+(high?.262*offer:.024*pull),z-.251-.078*pull)
        return {mark,shaft:p(mark.x,mark.y-.11,mark.z),weight:1,pinch:true,curl:.613,pole:-.52}
      })
      const gaze=mixPoint(hands[1].mark,p(x-.801,3.633,z-.554),attention)
      const woman=c.actor('Merchant2',speaker,PI+.087,'work',.82,{hands,look:gaze,smile:.28})
      c.local.garland(woman)
    }else c.actor('Merchant'+i,speaker,(s>0?0:PI)-(.29+.186*attention)*s,'work',.94,{
      look,smile:i===1?-.12:.183,hands:[
        {mark:i===1?point:p(x+.258-offer*.075,2.834-.107*offer,z-.48),weight:offer,tip:true,tilt:-.138,twist:.61},
      ]})
    c.actor('Villager'+i,buyer,atan2(1.91,-1.12*s),'idle',1,{
      look:mixPoint(p(x,quay+1.43,z),rest,ease(u,.371,.881)),lean:.031+.056*offer,
    })
  }
}

export function buildQuay(c,mat=paint(c.gardens)){
  market(c,mat)
  return hangBells(c,mat)
}

export function quayHeight(x,z){
  if(abs(z-65)<5.3 && abs(x-16)<13.55)return quay
  if(abs(z-68)<1.75 && x>.5 && x<=2.45)return quay-.22*Math.floor((2.45-x)/.32)
  if(abs(x-25)<.75 && z>58.83 && z<59.8)return quay-.19*Math.floor((59.81-z)/.19)
  return 0
}

export function quayBlocked(x,y,z,r=.07){
  if(abs(x-16)>14+r || abs(z-65)>5.4+r)return false
  // Pennants flutter out of the way. Their teak poles are solid for
  // both the bird and the camera, right down to the edge of the dock.
  const edge=abs(abs(z-65)-4.3)
  if(edge<.131+r&&y>quay-r&&y<quay+5.23+r){
    const radius=Math.max(.086,.13-.077*(y-quay)/4.9)+r
    for(const post of posts)if((x-post)**2+edge**2<radius**2)return true
  }
  for(const stall of stalls){
    const u=abs(x-stall.x),v=abs(z-stall.z)
    if(u>1.8+r || v>1.55+r)continue
    if(y>quay+2.02-r && y<quay+2.99+r)return true
    const front=(z-stall.z)*Math.sign(65-stall.z)
    if(u<1.48+r&&front>.307-r&&front<1.081+r&&y<quay+.77+r)return true
    if(u<1.46+r&&v<1.055+r&&y<quay+1.213+r){
      // The lip of the plate sits in the gap between two mango baskets.
      if(stall.x!==23||front<.39)return true
      for(const centre of [0,.85]){
        const up=y-quay-.77
        const radius=up<.167?.356:.362-(up-.167)*.77
        if(up<.443+r&&(u-centre)**2+(front-.69)**2<(radius+r)**2)return true
      }
    }
    if(abs(u-1.47)<.08+r&&v<.09+r&&y<quay+2.6+r)return true
  }
  return false
}

const axis=Math.atan2(-23,7.86)
const onBoat=(b,x,y,z)=>p(b.x+x*cos(axis)+z*sin(axis),b.y+y,b.z-x*sin(axis)+z*cos(axis))
const prow=b=>onBoat(b,0,1.535,3.09)
const sailing='Follow the keeper across the river or fly straight to the palace.'
const gateHint='Follow the birdsong between the two red banners.'

// The ferry comes alongside the five steps. The keeper steps over the
// gunwale and joins the queue for the smith. His stride follows metres
// travelled so the crossing and the walk can run during a conversation.
function passenger(c,b,u){
  const s=c.local
  const yaw=axis-.24+.14*sin(c.time*.7)
  const on=onBoat(b,-.256,.591,.91)
  if(u<1){
    const turn=ease(u,.926,1)
    c.actor('Keeper',on,yaw+(.613-yaw)*turn,'idle',.94,
      {look:mixPoint(onBoat(b,.05,1.13,3.49),p(25,1.582,59.79),turn),lean:.062,smile:-.4,sad:true})
    return
  }
  s.docked??=c.time
  const t=c.time-s.docked
  const step=ease(t,0,1.282)
  const q=new T.Vector3().lerpVectors(on,p(24.956,.779,58.942),step)
  q.y+=.051*sin(PI*step)
  const climb=ease(t,1.282,2.817)
  q.z+=.884*climb
  for(let i=0;i<4;i++)q.y+=.193*ease(climb,i*.25,i*.25+.207)
  const path=s.walk??=new T.CatmullRomCurve3([[24.956,1.551,59.826],[24.82,1.551,62.09],
    [23.1,1.551,64.25],[20.3,1.551,64.651],[17.86,1.551,64.52],[16.58,1.551,63.994]]
    .map(a=>new T.Vector3(...a)))
  const k=min(1,Math.max(0,(t-2.817)/8.51))
  const w=k<.08?k*k/.16:k>.92?.92-(1-k)**2/.16:k-.04
  const v=w/.92
  if(t>2.817)path.getPointAt(v,q)
  const tangent=path.getTangentAt(v)
  const facing=atan2(tangent.x,tangent.z)
  const angle=.613+ease(t,.702,1.61)*(facing-.613)+ease(k,.874,1)*(-2.814-facing)
  const walk=ease(t,0,.237)*(1-ease(k,.93,1))
  c.actor('Keeper',q,angle,walk?'walk':'idle',walk||1,{
    look:mixPoint(p(25,1.62,60.11),p(16,2.83,62),ease(t,1.928,3.56)),lean:.037,smile:-.24,
  })
}

function draw(c){
  const s=c.local,t=c.time
  const u=s.crossing
  const b=s.boat=p(48-23*u,.028*sin(t*2.8),50+7.86*u)
  c.lamps[0]=b.x
  c.lamps[2]=b.z
  s.hull.position.copy(b)
  s.hull.rotation.y=axis
  const cycle=sin(3.1*t),sweep=1-ease(u,.93,1)
  passenger(c,b,u)
  shopkeepers(c)
  c.bells?.(c.t,s.strikes)
  const feet=onBoat(b,.426,.603,-.764)
  const work=cycle*sweep,lift=(.5-.5*cos(3.1*t))*sweep
  s.oar.position.set(.459-.038*work,1.612+.123*lift,-.364-.125*work)
  s.oar.rotation.set(.189*work,-.216*work,-.026+.165*lift,'YXZ')
  // Both grasps move with this sweep, including its feathered recovery.
  const point=(...a)=>s.oar.localToWorld(new T.Vector3(...a))
  const hands=[
    {mark:point(-.218,.357,-.051),shaft:point(-.298,.302,-.041),weight:1,curl:.925},
    {mark:point(.116,-.085,.008),shaft:point(.045,-.02,0),weight:1,curl:.94},
  ]
  c.actor('Villager3',feet,axis,'row',1,{hands,lean:.091-.107*work,roll:.017*work,look:riverGate})
  if(cycle<-.97 && sweep && t>(s.beat??0)){
    s.beat=t+1.28
    c.sound('paddle',b)
  }
  if(s.aboard){
    const f=ease(c.t-s.aboard,0,s.approach)
    const at=mixPoint(s.from,prow(b),f)
    at.y+=.72*sin(PI*f)
    Object.assign(c.g,at,{speed:0,climb:0,bank:-.39*sin(2*PI*f),pitch:-.29*sin(PI*f),heading:-axis})
    c.perched=f>.982
    const m=ease(u,.27,1)
    c.shot=frame(onBoat(b,-3.24-1.49*m,2.61+1.26*m,-2.23-1.29*m),
      onBoat(b,0,1.33+.57*m,.64+2.59*m),48+6*m)
  }
}

function dismount(c){
  const s=c.local
  s.aboard=null
  c.shot=null
  c.lock=false
  c.prompt('')
  c.spawn(p(c.g.x,c.g.y+.031,c.g.z),riverGate)
  c.g.speed=2.74
  c.g.climb=.98
  c.hint(gateHint)
  c.sound('wing')
}

function target(c){
  const s=c.local
  if(s.crossing<.92 && min(c.distance(prow(s.boat)),c.distance(s.boat))<5.68)return 'boat'
  return stalls.find(({x,z})=>c.distance(p(x,2.87,z))<3.5)
}

function visit(c,stall){
  const {x,z,name,flag,line}=stall
  const side=Math.sign(65-z)
  const repeat=c.flags[flag]
  c.flags[flag]=true
  c.save()
  c.sound(flag==='pipBell'?'tap':'rustle')
  c.prompt('')
  const eye=p(x-.319,3.017,z+side*1.225)
  const display=flag==='pipBell'
    ?take(p(15.862,2.734,63.324),p(16,2.452,62.77),39,p(15.652,3.071,63.234),p(15.949,3.02,62.114),33)
    :take(p(x-.947,2.827,z+side*1.99),p(x-.239,2.748,z+side*.36),44,eye,p(x-.073,flag==='pipGarland'?2.899:2.973,z),34)
  c.say([[name,repeat?stall.again:line,display]])
}

const centre=p(-3,3.872,84.7)
const beyond=c=>c.g.z>78.94&&c.g.z<110&&abs(c.g.x+4)<14&&c.g.y<6.38
const entrance=c=>c.g.z>67&&abs(c.g.x+3)<7&&c.g.y<8

export const capital={
  title:'The river gate',
  setup(c){
    const mat=paint(c.gardens),s=c.local
    if(!c.quay)c.bells=buildQuay(c,mat)
    Object.assign(s,ferry(c,mat),{crossing:0,garland:stringFlowers(c)})
    c.sun='night'
    c.lamps=wicks(c,[[48,2.17,50,4.54],[24.294,3.338,67.472,3.19,4.02],
      [14.761,3.38,62.637,3.19,4.16],[10.265,3.294,67.44,3.19,4.06],[-3,4.2,77.28,4.7],
      [16.829,2.91,62.841,1.582],[8.719,2.936,67.379,1.58],[23.13,2.98,67.31,1.58]])
    const b=c.sites.basket
    const perch=c.arrival?.sill?p(c.g.x,c.g.y,c.g.z):p(b.x+1.47,b.y+.41,b.z+2.22)
    c.spawn(perch,p(c.arrival?.sill?48.35:43,1.63,51.72),!!c.arrival?.sill)
    draw(c)
    c.hint(sailing)
    const river=take(p(46.49,2.041,47.47),p(47.56,1.913,50.14),38,
      p(45.83,2.23,48.204),p(47.27,1.964,50.194),36)
    const over=take(p(49.72,3.45,48.49),p(45.38,1.71,51.37),46,
      p(47.51,3.946,48.676),p(16.42,3.157,64.156),51)
    c.say([hold(2.56,river),hold(2.41,over)])
  },
  height:(c,x,z)=>quayHeight(x,z),
  blocked:(c,...args)=>quayBlocked(...args),
  draw,
  before(c,dt,input){if(!c.lock)orient(c,input)},
  update(c,dt,input){
    const s=c.local,d=c.distance(riverGate)
    s.crossing=ease(c.t,0,12.13)
    if(s.sip)return taste(c,input)
    if(s.aboard){
      if(s.crossing>=1||c.perched&&(input.lift||input.thrust))dismount(c)
      return
    }
    chime(c,riverGate)
    if(beyond(c)){
      c.sound('reply',centre)
      return c.next()
    }
    if(d<16 && !s.heard){
      s.heard=true
      c.sound('reply',riverGate)
    }
    const near=target(c)
    const fruit=near===stalls[0]&&canDrink(c)
    const bells=c.distance(tassels[1])<7.89
    c.prompt(near==='boat'?'Alight on the prow':near?.prompt||(d<19?'Face the river gate':''),
      fruit?'Taste the mango':bells?'Face the bells':'')
    if(c.t-s.answer<2.61)c.hint('Follow the echo through the river gate.')
    else if(fruit)c.hint('A little juice at the edge of the plate.')
    else if(bells&&near!==stalls[2])c.hint('Brush the red silk under the brass bells.')
    else if(near===stalls[0])c.hint('Fly down to the cut mango on the edge of the counter.')
    else if(near&&near!=='boat')c.hint('Voices under the striped awning.')
    else if(d<9)c.hint(c.g.y>5.43?'Drop below the garlands at the gate.':'Through the open gate.')
    else c.hint(s.crossing>.71||d<38?gateHint:sailing)
    if(c.t>21&&!s.bearing)c.marker=riverGate
  },
  action(c,key){
    const s=c.local
    if(s.sip)return true
    if(s.aboard){
      if(key==='main'||key==='land')dismount(c)
      return true
    }
    const near=target(c)
    if(key==='alt'){
      if(near===stalls[0]&&canDrink(c))drink(c)
      else if(c.distance(tassels[1])<7.89)listenFor(c,tassels[c.g.x>16?0:2],'rustle')
      return true
    }
    if(key==='call'||(key==='main'&&!near&&c.distance(riverGate)<19)){
      listenFor(c,entrance(c)&&abs(c.g.x+3)<1.82?centre:riverGate,'reply')
      return true
    }
    if(!near || key!=='main'&&key!=='land')return
    if(near==='boat'){
      c.lock=true
      s.from=p(c.g.x,c.g.y,c.g.z)
      s.approach=.46+c.distance(prow(s.boat))*.094
      s.aboard=c.t||.001
      c.prompt('Take flight')
      c.hint('The keeper is heading for the striped stalls.')
      c.sound('wing')
      return true
    }
    if(key==='main')visit(c,near)
  },
}
