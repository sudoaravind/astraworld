import {p,frame,take,cut,ease,mixPoint} from './palace-shots.mjs'
import * as T from '../vendor/three.js'
import {workshop, paint, mix, light, gold, ink, jade, teak} from '../story/landmark-paint.mjs'

const {sin, cos, PI, abs, max, min, hypot}=Math
const red=0xd34331, ivory=0xffecc2, peacock=0x105262
const quay=1.55, gate=p(-3,3.74,76)
const stalls=[
  {x:23,z:68.1,color:0xd64d2e, name:'Fruit seller', flag:'pipMango', prompt:'Taste a mango',
    again:'Is that a bit of mango on your beak? Come here, I’ve got a clean corner on my sleeve.',
    line:'Take the soft bit by the stone. Leave the skin for Valli. She eats the basket too, given half a chance.'},
  {x:16,z:62,color:0x176a85, name:'Coppersmith', flag:'pipBell', prompt:'Ring the bells',
    again:'That one’s for Valli. She knows the sound of it three streets away.',
    line:'Hear how they answer each other? Try a note in the long hall. The birds at the far end will sing it back.'},
  {x:9,z:68.1,color:0xb02956, name:'Flower seller', flag:'pipGarland', prompt:'Visit the flowers',
    again:'If you see the green parakeet, tell him I saved him a bud.',
    line:'I hang jasmine at the bird room every morning. If I had wings, I’d go over the lamps. Those guards never look up.'},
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

// Local ellipsoids with a warm rim, a blue bounce from the river and a dark underside.
function oval({face},x,y,z,w,h,d,color,n=12){
  function vertex(a,b){
    const u=sin(a)*cos(b), v=sin(b), t=cos(a)*cos(b)
    const k=.48*v+.18*u-.3*t
    return [[x+w*u,y+h*v,z+d*t],mix(color,k>0?light:0x1b243b,abs(k)*.65)]
  }
  for(let i=0;i<n;i++)for(let j=0;j<n/2;j++){
    const a=i*2*PI/n, b=-PI/2+j*2*PI/n, r=2*PI/n
    const quad=[vertex(a,b),vertex(a+r,b),vertex(a+r,b+r),vertex(a,b+r)]
    face(quad.map(v=>v[1]),...quad.map(v=>v[0]))
  }
}

function elephant(c,mat){
  const root=new T.Group()
  root.name='Valli · the market elephant'
  c.root.add(root)
  shade(root,.11,-.05,2.95,4.75)
  const pen=workshop(root,mat,p(0,0,0)), {turned,finish,face,rod}=pen
  const hide=0x797486
  oval(pen,0,1.61,0,.81,.96,1.39,hide,20)
  oval(pen,0,1.98,1.13,.66,.76,.68,hide,20)
  for(const s of [-1,1]){
    oval(pen,s*.21,2.42,1.13,.31,.37,.43,hide)
    oval(pen,s*.424,2.06,1.62,.069,.059,.056,0x261c2c)
    oval(pen,s*.441,2.074,1.665,.016,.016,.016,ivory,6)
    rod([s*.33,2.18,1.68],[s*.51,2.14,1.52],.039,0x494058)
    // A field of little pink depigmented spots on the cheeks.
    for(let i=0;i<24;i++){
      const x=.25+.29*pen.rand(), y=1.82+.15*pen.rand()
      const z=1.13+.68*Math.sqrt(1-(x/.66)**2-((y-1.98)/.76)**2)
      oval(pen,s*x,y,z,.013,.012,.013,0xc78479,4)
    }
    for(let i=0;i<18;i++){
      const a=(i-9)*.093, l=1.01*cos(a)
      const b=(i-8)*.093, m=1.01*cos(b)
      face([red,red,0x972040,0x972040],[s*.34*l,2.44+sin(a)*.28,1.58],[s*.34*m,2.44+sin(b)*.28,1.58],
        [s*.23*m,2.21+sin(b)*.17,1.81],[s*.23*l,2.21+sin(a)*.17,1.81])
    }
    for(let i=0;i<12;i++){
      const k=i/11
      oval(pen,s*(.29-.27*k),2.5-.34*k,1.57+.23*k,.035,.04,.036,i%2?gold:light,6)
    }
  }
  rod([0,1.87,-1.22],[.12,.54,-1.56],.038,hide)
  oval(pen,.12,.53,-1.56,.07,.17,.069,ink,8)
  // The saddle cloth follows the curve of the flanks, with a double woven border.
  const shawl=(a,b)=>[.84*sin(a),1.61+.993*cos(a)-.265*b*b,.85*b-.09]
  for(let i=-16;i<16;i++)for(let j=-10;j<10;j++){
    const u=max(abs(i+.5)/16,abs(j+.5)/10), a=i*.109, b=j*.1
    const tone=u>.93?gold:u>.86?red:u>.76?light:(i+j)%2?0x167674:peacock
    face(tone,shawl(a,b),shawl(a+.109,b),shawl(a+.109,b+.1),shawl(a,b+.1))
    if(i===-16 || i===15){
      const [x,y,z]=shawl(Math.sign(i)*1.744,b)
      turned(x,y,z,[[-.14,.032,j%2?red:gold],[-.02,.02,ivory],[0,.028,gold]],6)
    }
  }
  const body=finish('Gold braid and woven caparison')
  const legs=[], ears=[]
  for(const s of [-1,1]){
    for(const f of [-1,1]){
      turned(0,0,0,[[-1.44,.232,ink],[-1.39,.265,hide],[-1.19,.232,hide],[-.88,.216,0x655b72],
        [-.58,.246,hide],[-.2,.31,hide],[.08,.28,0x685e73]],12)
      for(let j=-1;j<=1;j++)oval(pen,j*.112,-1.349,.235-j*j*.026,.054,.063,.029,0xcbaf9b,6)
      legs.push({s,f,mesh:finish('Padded foot',s*.43,1.44,f*.81)})
    }
    for(let i=0;i<20;i++){
      const edge=a=>[s*(.28+.38*cos(a)),.09+.538*sin(a)-.18*cos(a),-.14-.07*cos(2*a)]
      const a=i*PI/10
      face([0x554257,0xba857f,hide],[0,.1,.1],edge(a),edge(a+PI/10))
    }
    ears.push({s,mesh:finish('Fanning ear',s*.493,1.96,1.03)})
  }
  const curl=t=>[0,-1.63*t+.41*t**8,.27*t+.57*t**5]
  for(let i=0;i<24;i++){
    const t=i/24
    rod(curl(t),curl(t+1/24),.226-.137*t,i%3?hide:0x695e73,10)
  }
  oval(pen,0,-1.21,.84,.09,.059,.092,0xc48c83)
  const trunk=finish('Curling trunk',0,1.8,1.57)
  return (x,direction,t,moving,reach)=>{
    root.position.set(x,quay,65)
    root.rotation.y=direction*PI/2
    const phase=t*4.85, sway=moving?.05*cos(2*phase):.012*sin(phase*.43)
    body.position.y=sway
    trunk.position.y=1.8+sway
    trunk.rotation.x=.18*sin(phase*.52)-.09-.94*reach
    trunk.rotation.z=.16*cos(phase*.48)+.38*reach
    for(const {s,mesh} of ears){
      mesh.position.y=1.96+sway
      mesh.rotation.y=s*(.24+.24*sin(phase*.38))
    }
    for(const {s,f,mesh} of legs){
      const a=phase+(s>0?PI:0)+(f>0?1.14:0)
      mesh.rotation.x=moving?.213*sin(a):0
      mesh.position.y=1.44+(moving?.145*max(0,-cos(a)):0)
    }
    return p(x+direction*1.13,quay+2.825+sway,65)
  }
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
      turned(u,quay+.77,v,[[0,.245,ink],[.13,.36,teak],[.16,.37,gold],[.17,.313,teak]],16)
      if(i===1){
        const bell=(a,b,d)=>turned(a,b,d,[[0,.136,gold],[.031,.141,light],[.1,.09,teak],[.197,.069,gold],[.21,.015,light]])
        bell(u,quay+.94,v)
        rod([u,quay+2.54,z],[u,quay+1.86,z],.009,ink)
        bell(u,quay+1.67,z)
      }else for(let k=0;k<35;k++){
        const r=.295*Math.sqrt(k/35), b=k*2.4
        const tone=i===2?[0xffc553,0xfc7086,ivory][j+1]:[0xbacc47,0xffb439,0xe55e26][j+1]
        oval(pen,u+r*sin(b),quay+1.14-.62*r,v+r*cos(b),.066,.079,.074,tone,6)
      }
    }
    if(i===2)for(let k=0;k<=56;k++){
      const a=x-1.45+2.9*k/56
      oval(pen,a,quay+2.15-.4*abs(sin(k*PI/28)),z,.046,.074,.043,k%4?ivory:gold,6)
    }
    const speaker=p(x,quay,z-.17*s)
    c.actor('Merchant'+i,speaker,s>0?0:PI,'wave')
    c.actor('Villager'+i,p(x-1.79,quay,z+1.41*s),Math.atan2(1.79,-1.41*s),'reach')
  }
  for(const x of [5,12.5,19.5,27]){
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
  return finish('The captain’s twin pennants')
}

const marketHint='Visit the striped stalls or ride Valli. The soldiers took the arch between the red flags.'
const sailHint='Follow the twin pennants across the river. Fly close to perch on the bow.'

function boatPosition(c){
  const u=c.local.crossing
  return p(48-23*u,.034*sin(c.time*2.8),50+8*u)
}

function dismount(c,to){
  c.lock=false
  c.local.ride=null
  c.shot=null
  c.prompt('')
  c.spawn(p(c.g.x,c.g.y+.38,c.g.z),to)
  c.hint(c.local.arrived?marketHint:sailHint)
  c.sound('wing')
}

// The two teak leaves stop short of the lintel. The open transom is just
// high enough for a bird, and visible from the river side of the arch.
function riverGate(c,mat){
  const {box,turned,finish}=workshop(c.root,mat,gate)
  const doors=[-1,1].map(s=>{
    for(let i=0;i<9;i++){
      const x=-s*(i+.5)*.208
      box(x,0,.206,.113,0,2.48,i%2?teak:0x894432)
    }
    for(let i=0;i<8;i++){
      const x=-s*(i+.5)*.232
      for(const y of [.23,1.23,2.217])
        turned(x,y,-.143,[[0,.037,light],[.021,.045,gold],[.064,.038,teak]],8,'z')
    }
    for(const y of [0,2.41])box(-.929*s,0,1.87,.16,y,y+.076,gold)
    for(const y of [.148,1.148,2.168])box(-.929*s,-.059,1.87,.036,y,y+.12,peacock)
    return finish('River gate · teak and brass',s*1.871,2.056,1.59)
  })
  for(const s of [-1,1]){
    box(s*1.376,1.59,.95,.086,4.54,5.464,teak)
    for(let j=0;j<6;j++)box(s*1.376,1.534,.91,.055,4.586+.141*j,4.65+.141*j,peacock)
    for(const x of [.882,1.828])box(s*x,1.54,.078,.11,4.534,5.43,gold)
  }
  finish('River gate · high shutters')
  return ()=>{
    const u=c.elapsed/c.line.seconds
    const close=c.line.index?1:ease(u,.36,.9)
    for(const [i,leaf] of doors.entries())leaf.rotation.y=(2*i-1)*1.53*(1-close)
    c.actor('Guard',p(-1.89,2.054,76.64),3.46+1.75*close,'point',1-close)
    if(c.line.index){
      const t=ease(u,.06,1)
      Object.assign(c.g,mixPoint(p(-3.251,4.52,74.86),p(-3.008,5.018,78.27),t),
        {heading:-.07,bank:-.28*sin(PI*t),pitch:.25*(1-t)})
    }
  }
}

function draw(c){
  const s=c.local, boat=boatPosition(c)
  const a=Math.atan2(-23,8)
  const onBoat=(x,z,y=.615)=>p(boat.x+x*cos(a)+z*sin(a),boat.y+y,boat.z-x*sin(a)+z*cos(a))
  s.boat.position.copy(boat)
  s.boat.rotation.y=a
  const u=c.line?c.elapsed/c.line.seconds:0
  const arrival=c.line && c.t===s.arrived
  const nibble=arrival&&c.line.index===0?sin(PI*min(1,u)):0
  const head=s.elephant(s.x,s.direction,c.time,s.ride==='elephant',nibble)
  if(s.closeGate&&c.line)s.closeGate()
  const riding=s.ride==='elephant'
  if(s.ride){
    const perch=riding?head:onBoat(0,3.09,1.52)
    Object.assign(c.g,perch)
    if(riding){
      const travel=ease((s.x-6)/17)
      c.shot=frame(p(perch.x+s.direction*(.63+1.42*travel),4.93+.28*travel,63.65-travel),
        p(perch.x,4.17-.27*travel,65),46)
    }else{
      const travel=ease(s.crossing,.13,.92)
      c.shot=frame(onBoat(-3.26-1.38*travel,-1.44-2.06*travel,2.24+2.37*travel),
        onBoat(0,1.38+1.65*travel,1.29+.65*travel),46+6*travel)
    }
  }
  if(!s.arrived){
    const order=c.line?.index===0
    const turn=order?ease(u,.66,.97):1
    c.actor('Captain',onBoat(-.33,1.44),a+.98*(1-ease(u,0,.41))*Number(order),'point',order?ease(u,.22,.55):.7)
    c.actor('Gardener',onBoat(.23,.43),a+.47+1.74*turn,turn?'look':'idle',turn)
    c.actor('Guard1',onBoat(-.34,-.26),a)
    c.actor('Guard2',onBoat(.32,-1.12),a,'row')
  }else{
    // The party files down the quay, passing on the river side of the elephant.
    for(const [i,name] of ['Captain','Gardener','Guard1','Guard2'].entries()){
      const d=(c.t-s.arrived)*1.75+(1-i)*.94
      const foot=p(25-min(21,d),quay,63.81+min(6.4,max(0,d-21)))
      const look=arrival && i===1 && c.line.index===2?ease(u,.02,.52):0
      const command=arrival && !i && c.line.index===3
      const yaw=d<21?-PI/2-look*1.82:0
      const group=c.actor(name,foot,yaw,c.t>s.arrived?'walk':command?'point':look?'look':'idle',
        command?ease(u,.03,.47):look||1)
      if(d>27.4)group.visible=false
    }
  }
}

function visit(c,stall){
  const {x,z,name,flag,line}=stall
  const side=Math.sign(65-z)
  const repeat=c.flags[flag]
  c.flags[flag]=true
  c.save()
  c.sound(flag==='pipBell'?'bell':'rustle')
  c.prompt('')
  c.say([[name,repeat?stall.again:line,
    take(p(x+.68,2.63,z+side*1.93),p(x,2.65,z),43,p(x+.35,3.008,z+side*1.31),p(x,2.896,z),39)]])
}

function nearby(c){
  const s=c.local
  if(!s.arrived)return c.distance(boatPosition(c))<7?'boat':null
  let best=hypot(c.g.x-s.x,c.g.y-3.75,c.g.z-65), result=best<3.75?'elephant':null
  for(const stall of stalls){
    const d=c.distance(p(stall.x,2.95,stall.z))
    if(d<3.1 && (!result || d<best)){result=stall;best=d}
  }
  return result
}

function arrive(c){
  const s=c.local
  s.arrived=c.t
  if(s.ride)dismount(c,p(s.x,4.2,65))
  c.prompt('')
  c.hint(marketHint)
  c.sound('bell')
  c.say([
    ['Child','Valli! Don’t eat the string!', take(p(17.876,2.29,63.47),p(20.201,2.904,65.21),49,p(18.2,2.76,62.37),p(20.74,3.06,65.31))],
    ['Fruit seller','She can carry a bird all the way down the quay without spilling a drop from her trunk.',
      cut(.57,
        take(p(22.24,2.73,66.23),p(22.83,2.853,68.1),39,p(22.62,3.03,66.87),p(23,2.916,68.1)),
        take(p(19.24,3.63,63.11),p(21,3.48,65),38,p(19.18,4.12,63.445),p(20.91,3.774,65)))],
    ['Gardener','Pip? Was that you?',take(p(24.26,3.065,62.47),p(24.85,2.92,63.81),36,p(24.91,3.012,62.84),p(25,2.934,63.81))],
    ['Captain','Eyes ahead, gardener. Through the river gate.',cut(.44,
      take(p(22.88,3.1,62.94),p(24.15,2.94,63.8),40,p(22.81,3.16,63.416)),
      take(p(3.94,6.72,66.89),p(-3,3.979,77),48,p(1.86,5.67,68.06),p(-3,3.87,77),43))],
  ])
}

export const capital={
  title:'The king’s quay',
  setup(c){
    const mat=paint(c.gardens)
    market(c,mat)
    const s=c.local
    Object.assign(s,{mat,boat:ferry(c,mat),elephant:elephant(c,mat),crossing:0,direction:-1,x:22})
    c.actor('Child',p(20.09,quay,66.1),2.36,'wave')
    const b=c.sites.basket
    c.spawn(p(b.x+1.47,b.y+.41,b.z+2.22),boatPosition(c))
    c.hint(sailHint)
    draw(c)
    c.say([
      ['Captain','Push off. We’ll be across before the flower sellers have strung their first garland.',
        cut(.55,
          take(p(52.8,5.3,46),p(47,1.14,50),44,p(50.47,3.82,46.49),p(46.99,1.45,50)),
          take(p(45.23,1.85,49.38),p(46.54,1.966,50.033),40,p(45.48,2.07,49.12)))],
      ['Gardener','Let me see the window. Just till we round the bend.',
        take(p(49.22,2.52,51.32),p(47.68,2.06,50.38),37,p(48.32,2.04,51.239),p(47.67,1.989,50.369),35)],
      ['Pip','He always looks back to see if I’m coming.',take(p(c.g.x-.321,c.g.y+.064,c.g.z+.097),p(c.g.x,c.g.y,c.g.z),36,
        p(c.g.x-.205,c.g.y+.015,c.g.z+.134),p(c.g.x-.011,c.g.y,c.g.z+.016),33)],
    ])
  },
  height(c,x,z){
    if(abs(z-65)<5.3 && abs(x-16)<13.55)return quay
    if(abs(z-68)<1.75 && x>.5 && x<=2.45)return quay-.22*Math.floor((2.45-x)/.32)
    return 0
  },
  blocked(c,x,y,z,r=.07){
    if(abs(z-65)<.76+r && abs(x-c.local.x)<1.5+r && y<quay+2.52+r)return true
    for(const stall of stalls){
      const u=abs(x-stall.x), v=abs(z-stall.z)
      if(u>1.8+r || v>1.55+r)continue
      if(y>quay+2.13-r && y<quay+2.94+r)return true
      if(u<1.46+r && v<1.04+r && y<quay+1.06+r)return true
      if(abs(u-1.47)<.08+r && v<.09+r)return true
    }
    return false
  },
  update(c,dt){
    const s=c.local
    if(!s.arrived){
      const distance=c.distance(boatPosition(c))
      if(s.ride || s.crossing>0 || distance<7)
        s.crossing=min(1,s.crossing+dt/8.6)
      const atQuay=abs(c.g.z-65)<7.6 && abs(c.g.x-16)<13.6 && c.g.y<10
      if(s.crossing===1 && (s.ride || atQuay || distance<6))return arrive(c)
      if(!s.ride){
        if(!s.crossing && distance>12)c.hint('The ferry is waiting by the cottage bank. Look for two red pennants.')
        else if(s.crossing===1)c.hint('The twin pennants have stopped by the striped stalls. Fly down to the quay.')
        else c.hint(sailHint)
      }
    }
    if(s.ride==='elephant'){
      s.x+=s.direction*dt*1.74
      s.beside=stalls.find(stall=>abs(s.x+s.direction*1.13-stall.x)<2.55)
      c.prompt('Take flight',s.beside?.prompt)
      if(s.x<=6 || s.x>=23){
        s.x=max(6,min(23,s.x))
        s.turnAround=true
        dismount(c,s.direction<0?gate:p(23,3,68))
      }
      return
    }
    if(s.ride)return
    if(s.arrived && c.distance(gate)<5.85){
      c.prompt('')
      c.sound('rustle')
      s.closeGate=riverGate(c,s.mat)
      c.say([
        ['Guard','No one follows him. Shut the doors.',take(p(-2.643,3.52,74.55),p(-1.979,3.391,76.75),38,p(-3.17,3.707,72.824),p(-3,3.72,77.29),51)],
        ['Pip','They’ve left the shutters open above them.',take(p(-3.111,4.399,74.438),p(-3.26,4.58,74.933),42,
            p(-3.11,5.042,77.06),p(-2.97,5.02,78.12),48)],
      ],()=>c.next())
      return
    }
    const target=nearby(c)
    c.prompt(target==='boat'?'Ride the ferry':target==='elephant'?'Ride Valli':target?.prompt)
    if(s.arrived){
      if(c.distance(gate)<14)c.hint('Fly between the tall red flags to the river gate.')
      else c.hint(marketHint)
    }
  },
  draw,
  action(c,key){
    const s=c.local
    if(s.ride){
      if(key==='main' || key==='land')dismount(c,s.ride==='boat'?p(23,3,64):gate)
      if(key==='alt' && s.ride==='elephant' && s.beside)visit(c,s.beside)
      if(key==='call' && s.ride==='elephant')c.sound('bell')
      return true
    }
    const target=nearby(c)
    if(!target || key!=='main' && key!=='land')return
    if(typeof target==='object'){
      if(key==='main')visit(c,target)
      else return
    }else{
      c.lock=true
      c.perched=true
      s.ride=target
      c.prompt('Take flight')
      if(target==='elephant'){
        if(s.turnAround){s.direction*=-1;s.turnAround=false}
        c.flags.pipValli=true
        c.save()
        c.sound('bell')
        c.hint('Call to jingle Valli’s bells, or take flight at any stall.')
      }else{
        c.sound('water')
        c.hint('Stay on the prow or take flight over the river.')
      }
    }
    return true
  },
}
