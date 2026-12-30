import {passages} from './palace-echo.mjs'
import * as T from '../vendor/three.js'
import {workshop,paint,ink,gold,light,teak,jade,mix} from '../story/landmark-paint.mjs'
import {p} from './palace-shots.mjs'

const {sin,cos,PI,abs,hypot}=Math
const crimson=0xa93137,orange=0xeb642f,indigo=0x163644,lagoon=0x0d5f67,pearl=0xffefc0
const sides=[-1,1]
const zero=p(0,0,0)
const floor=2.258

// World coordinates in the north bays of the palace's reading gallery.
// Keep the straight flight through the gate and the cross aisle unobstructed.
export const parakeet=p(-7.93,3.628,105.86)
export const grate=p(-6.82,floor+.159,103.7)
export const rail=p(-7.948,3.604,105.378)
export const gallery=p(-3,3.74,104.4)
export const screen=p(-13.267,floor,104.4)
const cages=[
  [-7.93,3.637,106.208,1.03],
  [-4.48,3.896,106.155,.664],
  [-1.12,3.662,106.215,.802],
  [-10.59,3.758,106.217,.654],
  [-11.604,3.929,102.647,.741],
  [-15.411,3.751,106.196,.71],
]

function cage(pen,x,h,z,size,parrot,open){
  const {rod,turned,face}=pen
  const point=(a,d,y)=>[x+size*d*sin(a),h+y*size,z+size*d*cos(a)]
  rod([x,h+size,z],[x,5.168,z],.01,teak)
  const profile=rows=>rows.map(([y,r,c])=>[size*y,size*r,c])
  turned(x,h,z,profile([[-.83,.025,light],[-.73,.134,gold],[-.68,.49,teak],[-.6,.69,crimson],
    [-.55,.69,gold],[-.54,.626,ink]]),28)
  turned(x,h,z,profile([[.903,.139,ink],[.961,.2,gold],[1.01,.054,light],[1.112,.092,teak],[1.18,.024,gold]]))
  const count=parrot?30:22
  for(let i=0;i<count;i++){
    const a=2*PI*(i+.5)/count, b=a+2*PI/count
    for(const y of [-.46,.43,.52]){
      rod(point(a,.636,y),point(b,.636,y),size*.014,gold,5)
    }
    const edge=k=>point(a,.63*cos(k*PI/8),.52+.443*sin(k*PI/8))
    if(parrot?cos(a)>-.8091:!open||cos(a)>-.72)rod(point(a,.63,-.55),edge(0),size*.008,i%2?gold:light,5)
    for(let j=0;j<4;j++)rod(edge(j),edge(j+1),size*.011,i%2?gold:teak,5)
    face([light,crimson,orange,gold],point(a,.641,.436),point((a+b)/2,.65,.286),point(b,.641,.436),point((a+b)/2,.642,.53))
  }
  const perch=h-(parrot?.083:.063)
  if(!parrot)rod([x-.49*size,perch,z-.383*size],[x+.49*size,perch,z-.383*size],.015,teak)
  turned(x+.31*size,h,z+.244*size,profile([[-.54,.093,jade],[-.424,.156,gold],[-.415,.127,indigo]]))
}

function garland({rod,face,rand},x,h,z,w){
  // Alternate loose strings of bud clusters and folded mango leaves.
  const point=t=>[x+w*(t-.5),h-.67*sin(t*PI),z+.11*sin(t*PI*2)]
  for(let i=0;i<36;i++){
    const a=point(i/36),b=point((i+1)/36)
    rod(a,b,.042+rand()*.022,i%7<2?orange:pearl,5)
    const k=.05+rand()*.15
    const [u,y,v]=a
    face([jade,0x82a63f,0xbad963,lagoon],a,[u+.07,y-.14,v+.02],[u+k,y-k-.24,v+.13],[u-.03,y-.15,v+.07])
    if(i%6===0){
      const tip=[u-.06,y-.37,v+.01]
      rod(a,tip,.013,teak)
      rod(tip,[u-.06,y-.44,v+.01],.065,gold,7)
    }
  }
}

const easeIn=T.MathUtils.smoothstep
function songWell(c,pen){
  const {turned,face,box,rod,finish}=pen
  const z=grate.z,x=grate.x
  turned(x,floor,z,[[.001,.89,ink],[.019,.856,teak],[.044,.761,gold],[.045,.68,0x091728]],40)
  for(let i=-5;i<=5;i++){
    const d=Math.sqrt(.67**2-(.122*i)**2)
    box(x+.122*i,z,.036,2*d,floor+.046,floor+.061,0x407077)
  }
  for(let j=0;j<18;j++){
    const a=j*PI/9
    turned(x+.768*sin(a),floor+.036,z+.768*cos(a),[[0,.028,teak],[.023,.018,light]])
  }
  finish('The rain well · slotted bronze')
  const vane=(u,v=0)=>[-.043+.094*u,.065+.005*u+.006*sin(u*PI)+v*.13,-.048+u*.044+v]
  for(let i=0;i<19;i++){
    const t=i/19, k=t+1/19
    rod(vane(t),vane(k),.00074,pearl,5)
    for(const d of sides){
      if(i===9&&d===1)continue
      const w=d*.012*sin(t*PI)
      face([pearl,light,gold,orange],vane(t),vane(k),vane(k+.07,w),vane(t+.07,w))
    }
  }
  const feather=finish('A lost feather',grate.x,floor,grate.z)
  const water=new T.Mesh(new T.PlaneGeometry(1.35,1.35),new T.ShaderMaterial({
    uniforms:{clock:{value:0},voice:{value:0}},
    vertexShader:`
      varying vec2 point;
      void main(){point=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 point;
      uniform float clock,voice;
      void main(){
        if(length(point)>.668)discard;
        vec2 bend=.0038*sin(39.*point.yx+clock*4.5)+.005*cos(41.*point.xy-clock*3.5);
        float d=length(point+bend-vec2(-.04,.024));
        float ripple=smoothstep(.87,1.,cos(32.*d-clock*9.))*(1.-smoothstep(.24,.82,d));
        float shine=ripple*(.09+.51*voice)+.076*voice;
        float gold=smoothstep(.8,1.,sin(47.*(point.x+point.y)+clock*3.+66.*bend.y));
        vec3 col=vec3(.041,.133,.168)+vec3(.29,.59,.57)*shine+gold*vec3(.133,.078,.017)*voice;
        gl_FragColor=vec4(col,1.);
      }`,
  }))
  water.position.set(grate.x,floor+.047,grate.z)
  water.rotation.x=-PI/2
  c.root.add(water)
  return (t,answer,surge=0,spent=false)=>{
    const beat=answer?Math.max(0,sin(t*4.6))**4:0
    // The well exhales, then the backwash takes the feather through
    // the first slot. Both the glint and the grate sit in the floor.
    const swell=easeIn(surge,.03,.37)*(1-easeIn(surge,.71,.924))
    const drop=easeIn(surge,.46,.88)
    feather.rotation.x=.125*beat+.871*swell+1.16*drop
    feather.rotation.y=-.892*easeIn(surge,0,.61)
    feather.position.set(grate.x-.023*drop,floor+.003*beat+.025*swell-.131*drop,grate.z+.092*swell)
    feather.visible=!spent&&drop<.929
    water.position.y=floor+.047+.01766*swell
    water.material.uniforms.clock.value=t
    water.material.uniforms.voice.value=1.39*swell+(answer?.68:0)
  }
}



// A loose retaining pin has no load while the keeper lifts the batten.
// The same brass fitting and red pull hang on the lower passage shutter.
export function drawPin(parent,mat){
  const pen=workshop(parent,mat,zero)
  pen.turned(0,0,0,[[-.214,.003,teak],[-.208,.007,light],[-.129,.007,gold],[-.027,.007,teak],[-.021,.009,gold],[0,.012,light],[.011,.009,gold]],12,'x')
  const loop=a=>[.011+.026*sin(a),.026*cos(a),0]
  for(let i=0;i<24;i++)pen.rod(loop(i*PI/12),loop((i+1)*PI/12),.004,gold)
  pen.rod([.012,-.022,0],[.022,-.036,0],.007,crimson)
  for(const side of sides)pen.rod([.014,-.021,0],[.024,-.036,.006*side],.0033,0xff7743)
  const pin=pen.finish('Bamboo slip pin · brass ferrule and red silk')
  pin.scale.setScalar(.5)

  // Tie the pull below the ferrule. Draw the two sides toward the
  // same bite, so tension narrows the loop and lifts it off the post.
  const thread=a=>[.02+.023*sin(a)-.006*(1-cos(a))*.5,-.102+.068*cos(a),.008*sin(2*a)]
  for(let i=0;i<32;i++)pen.rod(thread(i*PI/16),thread((i+1)*PI/16),.00305,
    i%4?0xda3926:0xff9045,8)
  const silk=pen.finish('Twisted silk')
  pin.add(silk)
  const vertices=silk.geometry.attributes.position,rest=vertices.array.slice()
  let blend=0
  pin.tension=t=>{
    if(t===blend)return
    blend=t
    for(let i=0;i<vertices.count;i++){
      const x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2]
      const fraction=T.MathUtils.clamp((-.034-y)/.136,0,1)
      const left=x-(.02-.006*fraction)
      vertices.setXYZ(i,x+t*(.06768*fraction-.45*left),y+.02*fraction*t,z*(1-.51*t))
    }
    vertices.needsUpdate=true
  }
  return pin
}

function stormBlind(c,mat){
  const {box,rod,turned,face,finish}=workshop(c.root,mat,zero)
  for(const s of sides){
    const z=screen.z+s*1.807
    box(screen.x,z,.137,.107,floor,5.157,teak)
    for(const y of [2.38,3.58,4.826]){
      box(screen.x,z,.154,.141,y,y+.034,gold)
      box(screen.x,z,.159,.15,y+.04,y+.063,light)
    }
    rod([screen.x+.095,2.27,z],[screen.x+.095,5.152,z],.014,teak)
  }
  turned(screen.x,4.986,screen.z,[[-2.07,.041,gold],[-1.831,.112,teak],[-1.78,.132,gold],
    [1.78,.132,gold],[1.831,.112,teak],[2.07,.041,light]],14,'z')
  // Guide plate for the pin, seen in close-up.
  for(const sign of sides){
    const x=screen.x+.125+.027*sign
    box(x,screen.z-1.732,.027,.111,3.496,3.663,teak)
    turned(x,3.582,screen.z-1.732,[[-.023,.031,ink],[.015,.038,gold],[.027,.023,light]],14,'x')
  }
  const z=screen.z-1.732
  const pegX=screen.x+.19
  // The cup catches the loose pin when the keeper lets go.
  box(pegX+.078,z,.251,.263,3.404,3.439,teak)
  box(pegX+.207,z,.02,.271,3.415,3.453,gold)
  for(const s of [-1,1])box(pegX+.08,z+.127*s,.263,.013,3.412,3.45,gold)
  finish('Reed blind · side guides and lintel')
  for(let j=0;j<48;j++){
    const y=j/48
    const color=j%5===0?0x956440:j%2?0xb77a4f:0xc18553
    const x=.013*sin(j*.75)
    for(let i=-6;i<6;i++){
      const a=i*.292,b=a+.292
      const k=i===-6||i===5||j<6
      const dye=k?j===3||i===-6||i===5?gold:crimson:color
      face([mix(dye,ink,.26),dye,dye,mix(dye,teak,.23)],
        [x,y,a],[x,y,b],[x,y+.0186,b],[x,y+.0186,a])
    }
  }
  for(let i=-4;i<=4;i++)rod([.027,0,i*.39],[.027,1,i*.39],.008,indigo)
  const blind=finish('Bamboo storm blind',screen.x,0,screen.z)
  box(0,0,.117,3.49,-.044,.06,teak)
  box(.031,0,.082,3.464,-.029,.005,gold)
  const weight=finish('Weighted hem',screen.x,0,screen.z)
  const pin=drawPin(c.root,mat)
  const mark=p(screen.x+.19,3.582,screen.z-1.732)
  function update(open,pull,tension){
    pin.tension(tension)
    const tug=Math.min(1,pull),fall=Math.min(1,Math.max(0,pull-1))
    pin.position.set(mark.x+.113*tug+.019*fall,mark.y-.009*tug-.123*fall,mark.z+.017*tug)
    pin.rotation.x=-PI*.5*fall
    const lo=3.637+1.205*open
    blind.position.y=weight.position.y=lo
    blind.scale.y=4.91-lo
    return pin.position
  }
  return {update,mark}
}

// Buds drop from real garlands. A draft carries them through the aisle
// and around the corner. Only the airborne flowers are instanced.
function petals(pen){
  for(let i=0;i<6;i++){
    const a=i*PI/3
    const edge=(t,w)=>[t*cos(a)-w*sin(a),.26*t,t*sin(a)+w*cos(a)]
    pen.face([gold,pearl,light,pearl],[0,0,0],edge(.023,-.013),edge(.042,0),edge(.023,.013))
  }
  const flower=pen.finish('Jasmine in the crosswind')
  const all=new T.InstancedMesh(flower.geometry,flower.material,66)
  const mark=new T.Object3D()
  flower.parent.add(all)
  flower.removeFromParent()
  all.frustumCulled=false
  const point=new T.Vector3()
  return (t,breath,exit)=>{
    for(let i=0;i<all.count;i++){
      const u=(i*.38635+.136*t)%1,a=i*2.4
      const high=i<44
      const along=high?i%2?85.3:94.6:102.36
      const x=high?-3+(i%2?1:-1)*(.73+.9*cos(a))+u*.43:-2.814-5.04*u
      const y=high?5.009-2.101*u:4.79-2.36*u
      const z=high?along+u*6.38:along+2.31*u
      mark.position.set(x+.36*cos(a+u*7),y+.21*sin(a+u*6)+breath*.39*sin(PI*u),z+.38*sin(a))
      if(exit&&i>=16){
        const d=(.219*t+.6381*i)%1
        exit.getPointAt(Math.max(0,(d-.312)/.688),point)
        mark.position.set(point.x+Math.max(0,.312-d)*38.4+.27*cos(a+d*5),
          point.y+.31*sin(a+d*12),point.z+.47*sin(a+7*d))
      }
      mark.rotation.set(1.08+a+u*8,u*9,a)
      mark.scale.setScalar((.49+.3*cos(a)+.48*breath)*sin(PI*u))
      if(exit&&i>=16)mark.scale.setScalar((1+.43*cos(a))*sin(PI*((.219*t+.6381*i)%1)))
      mark.updateMatrix()
      all.setMatrixAt(i,mark.matrix)
    }
    all.instanceMatrix.needsUpdate=true
  }
}

// Six ribs run in the grooves of the two brass hoops. The keeper and
// the opening over the swing share a single world-space handle.
const grateAngle=k=>.316-1.313*k
export function handleAt(k){
  const a=grateAngle(k)
  return p(cages[0][0]-.699*sin(a),3.696,cages[0][2]-.699*cos(a))
}

function slidingDoor(pen){
  const {rod,turned,finish}=pen
  const point=(a,y,r=.668)=>[-r*sin(a),y,-r*cos(a)]
  for(let i=-3;i<3;i++){
    const a=(i+.5)*PI/15
    rod(point(a,-.467),point(a,.447),.008,i%2?light:gold,7)
    for(const y of [-.458,.431])rod(point(a-PI/30,y),point(a+PI/30,y),.009,teak)
  }
  const a=grateAngle(0)
  rod(point(a,.021),point(a,.021,.699),.009,teak)
  rod(point(a,.091),point(a,.091,.699),.009,teak)
  const [x,,z]=point(a,0,.699)
  turned(x,0,z,[[.008,.006,crimson],[.021,.015,gold],[.031,.011,teak],
    [.081,.011,teak],[.092,.016,light],[.104,.005,crimson]],11)
  return finish('Parakeet’s cage · sliding ribs',...cages[0].slice(0,3))
}

export function aviary(c,{empty=false}={}){
  const mat=paint(c.gardens)
  const pen=workshop(c.root,mat,zero)
  const {rod,finish}=pen
  for(const [i,[x,y,z,size]] of cages.entries()){
    cage(pen,x,y,z,size,!i,empty)
    if(i&&!empty)c.bird('Flock'+i,p(x,y+.006,z-.383*size),PI+.34*sin(4*i),true,1.321)
  }
  for(const z of [85.3,94.6])garland(pen,-3,6.146,z,4.21)
  for(const x of [-.151,-4.088,-8.017,-11.907])garland(pen,x,5.086,106.33,3.855)
  for(const d of sides)rod([rail.x+.406*d,rail.y-.045,rail.z],[rail.x+.406*d,rail.y-.346,rail.z+.384],.009,gold)
  rod([rail.x-.415,rail.y-.044,rail.z],[rail.x+.415,rail.y-.044,rail.z],.012,teak)
  rod([parakeet.x-.097,parakeet.y-.077,parakeet.z],[parakeet.x+.445,parakeet.y-.077,parakeet.z],.012,teak)
  for(const x of [parakeet.x-.097,parakeet.x+.445])
    rod([x,parakeet.y-.077,parakeet.z],[x,parakeet.y-.077,parakeet.z+.346],.009,gold)
  finish('The king’s aviary · hanging cages, rails and garlands')
  for(const x of [-.145,.145]){
    rod([x,0,0],[x,-.718,0],.0047,teak)
    pen.turned(x,-.718,0,[[-.036,.008,crimson],[-.016,.014,gold],[.014,.015,pearl],[.027,.012,gold]],8)
  }
  rod([-.155,-.718,0],[.158,-.718,0],.012,teak)
  const swing=finish('The empty swing',parakeet.x-.295,4.275,parakeet.z+.036)
  const door=slidingDoor(pen)
  const wind=petals(pen),well=songWell(c,pen),echo=passages(c,pen)
  const blind=stormBlind(c,mat)
  function update(t,{call=0,pulse=0,answer=false,surge=0,spent=false,exit=null,open=1,pull=empty?2:0,tension=0,look=0,turn=0,release=empty?1:0}={}){
    door.rotation.y=grateAngle(release)-grateAngle(0)
    if(!empty){
      const step=turn*turn*(3-2*turn)
      const pos=p(parakeet.x+.149*step,parakeet.y+.053*sin(PI*step),parakeet.z)
      const bird=c.bird('Parrot',pos,2.77+1.37*turn+.047*sin(2.63*t),true,2.242)
      bird.rotation.x=.33*look-.223*call*Math.max(0,sin(19*t))
    }
    swing.rotation.x=.048*sin(3*t)+.07*call*sin(t*4.61)
    well(t,answer,surge,spent)
    echo(t,pulse,surge)
    wind(t,call,exit)
    return blind.update(open,pull,tension)
  }
  update(0)
  return {update,mark:blind.mark}
}

export function roomBlocked(x,y,z,r=.068,open=1){
  if(x>1+r||x< -17-r||z<101-r||z>107+r||y<floor)return false
  const d=abs(z-screen.z)
  if(abs(x-screen.x)<.09+r && d<1.875+r && y<5.18+r &&
    (y>3.586+1.205*open-r || d>1.729-r))return true
  for(const [u,h,v,size] of cages)
    if(y>h-.76*size-r && y<h+1.14*size+r && hypot(x-u,z-v)<.66*size+r)return true
  return false
}
