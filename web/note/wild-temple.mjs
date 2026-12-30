import {frame,take,cut,ease,p} from './palace-shots.mjs'
import * as T from '../vendor/three.js'
import {court as paving,lotusCourt} from '../gardens/plan.mjs'
import {paint,workshop} from '../story/landmark-paint.mjs'

const {sin,cos,abs,max,PI}=Math
const {smoothstep}=T.MathUtils

// Coordinates on the carved bull, in its own north-facing frame. The
// plinth is 89 cm high. The double door is 34.33 m up the central aisle.
const base={x:lotusCourt.x,y:paving+.89,z:lotusCourt.z-28.42409}
const at=(x,y,z)=>({x:base.x+x,y:base.y+y,z:base.z+z})
const sideOf=c=>c.g.x<base.x?-1:1
const ear=s=>at(.84*s,2.52,1)
// Leave the flight collider (10.5 cm) clear of the outer lip on takeoff.
const perch=s=>at(.98*s,2.723,1.007)
const door=at(0,3.9,34.30)
const close=c=>c.distance(ear(sideOf(c)))<1.53
const profile=s=>take(at(s*4.83,2.94,4.71),at(0,1.65,.31),40,
  at(s*3.41,2.53,4.26),at(0,1.82,.58),38)
const portrait=s=>frame(at(s*1.534,2.846,1.883),at(s*.761,2.615,1.23),34)
const whisper=s=>take(at(s*1.237,2.772,1.18),at(s*.96,2.719,1.032),31,
  at(s*1.172,2.764,1.122),perch(s),32)
const threshold=take(at(.24,2.55,27.59),door,46,at(.032,3.39,30.28),door,49)
const aisle=take(at(-.18,2.3,14.38),door,38,at(.02,2.85,20.81),door,39)

function settle(c,s){
  c.spawn(perch(s),at(.69*s,2.49,1.77),true)
}

// The toes curl around a loop of gold cord three centimetres below
// Pip's centre. Anchor the loop to the folded rim, under the jasmine.
function jasmine(c){
  const material=paint(c.gardens)
  for(const s of [-1,1]){
    const p=perch(s)
    const {rod,turned,finish}=workshop(c.root,material,p)
    const braid=[[-.13,-.153,-.02],[-.08,-.087,-.022],[-.03,-.03,-.011],
      [.03,-.03,.011],[.052,-.111,-.04],[0,-.206,-.078]]
    for(let i=1;i<braid.length;i++){
      const point=([x,y,z])=>[s*x,y,z]
      rod(point(braid[i-1]),point(braid[i]),.008,0xe4a755)
    }
    for(let i=0;i<15;i++){
      const a=i*.43*PI
      const x=s*(-.119+.207*i/14+.015*cos(a)),y=-.088-.055*cos(a*.33)**2
      const z=-.024+.035*sin(a)
      const tint=i%5?0xf7edca:0xe87628
      turned(x,y,z,[[-.027,.004,0x42533a],[-.008,.02,0xc39d56],
        [.016,.023,tint],[.031,.011,tint],[.033,.002,0xffdb83]],8)
    }
    finish('Nandhi · jasmine and gold thread',0,p.y)
  }
}

// The five wicks on each of the two tall standing lamps read as one
// warm point through the rain. Resolve them as the camera comes closer.
export function lamps(c){
  const glow={value:0}
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{glow},
    vertexShader:`
      varying vec2 q;
      void main(){
        q=uv-.5;
        vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
        float radius=1.2+smoothstep(7.,48.,-v.z)*4.2;
        gl_Position=projectionMatrix*(v+vec4(position.xy*radius,.23,0.));
      }`,
    fragmentShader:`
      varying vec2 q;
      uniform float glow;
      void main(){
        float hot=pow(max(0.,1.-2.*length(q)),4.);
        gl_FragColor=vec4(1.,.58+.3*hot,.14+.5*hot,glow*hot);
      }`,
  })
  const plane=new T.PlaneGeometry(1,1)
  for(const s of [-1,1])mesh(c.root,plane,material,at(5.412*s,3.11,1.96),'Court · oil lamp glow')
  return t=>{glow.value=.82+.13*sin(t*8.4)+.044*cos(t*19)}
}

export const court={
  title:'The forgotten court',
  setup(c){
    c.spawn(at(1.36,2.52,-13),at(1.36,2.52,1))
    jasmine(c)
    c.local.lamps=lamps(c)
    c.sun='dusk'
    c.storm=.32
    c.say([
      ['Pip','The path was all moss. Nobody had come to ring the bell.',
        take(at(2.29,-.34,-12.6),at(.27,1.42,2.74),44,
          at(3.66,3.89,-8.74),at(.66,3.42,2.1),46)],
      ['Pip','Nandhi. You’re still here.',profile(1)],
      ['Pip','I remember people leaning close to you. I never could hear what they said.',
        take(at(2.43,2.426,3.11),at(.51,2.354,1.374),37,
          at(1.278,2.814,1.538),at(.872,2.61,1.126),35)],
    ])
    c.hint('Try your voice in the empty court.')
  },
  action(c,key){
    const s=sideOf(c)
    if(!close(c)){
      if(key==='call'){
        const hall=c.g.z>base.z+9 && abs(c.g.x-base.x)<9
        c.local.echo=c.t+(hall?.27:.66)
        c.local.double=hall
        c.toast(hall?'The pillars sang it twice.':'My voice came back from the tower. What if only Nandhi could hear it?')
      }
      return
    }
    if(key==='land' && !c.perched){
      settle(c,s)
      c.sound('rustle')
      return true
    }
    if(key==='call' || key==='main' || key==='alt'){
      c.flags.wildEar=s
      c.flags.wildRelease=key==='alt'
      c.sound('whisper',ear(s))
      c.next()
    }
  },
  update(c){
    if(c.t>=c.local.echo){
      c.sound('reply',door)
      c.local.echo=c.local.double?c.t+.37:Infinity
      c.local.double=false
    }
    const distance=c.distance(ear(sideOf(c)))
    const near=close(c)
    c.prompt(near?'Whisper':'',near?'Ask about home':'')
    if(near)c.hint('Here by his ear, even a call comes out as a whisper.')
    else if(distance<5.8)c.hint('I could tell him, if I got close to one of those ears.')
    else if(c.g.y>8)c.hint('The bull is down on the paving, between the tall lamps.')
    else if(c.local.echo || c.t>12)c.hint('Nandhi faces the doors. Perhaps he’ll hear a secret at either ear.')
    else c.hint('Try your voice in the empty court.')
  },
  draw(c){
    c.storm=.32*(1-smoothstep(c.time,0,15))
    c.local.lamps(c.time)
  },
}

function mesh(root,geometry,material,p,name){
  const node=new T.Mesh(geometry,material)
  node.name=name
  node.position.copy(p)
  root.add(node)
  return node
}

// The close export bundles the plinth, stone, silk and bells together.
// Cast a second, translucent skin from just its positions and indices.
// Leave both the painted source and the shared collision mesh untouched.
function breath(c,s){
  const source=c.root.parent?.getObjectByName('Nandi')
  if(!source?.isMesh)return
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',source.geometry.attributes.position.clone())
  geometry.setIndex(source.geometry.index.clone())
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    uniforms:{age:{value:0},side:{value:s}},
    vertexShader:`
      uniform float age,side;
      varying vec3 pos,world;
      void main(){
        pos=vec3(-position.x,position.y-.89,28.42409-position.z);
        vec3 p=pos;
        float flank=smoothstep(.44,1.08,p.y)*(1.-smoothstep(1.58,2.17,p.y));
        float chest=.016*(1.-cos(2.19*age))*flank;
        p.x+=chest*p.x;
        p.z+=chest*max(0.,p.z-.73);
        float ear=smoothstep(.56,.94,abs(p.x))*(1.-smoothstep(.17,.39,length(p.yz-vec2(2.51,.99))));
        vec2 beat=age-vec2(1.16,1.71);
        float twitch=exp(-7.*beat.x*beat.x)+.6*exp(-13.*beat.y*beat.y);
        p.y+=ear*.072*twitch;
        p.z+=ear*.08*twitch;
        world=(modelMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform float age,side;
      varying vec3 pos,world;
      void main(){
        vec3 normal=normalize(cross(dFdx(pos),dFdy(pos)));
        float rim=pow(max(0.,1.-abs(dot(normal,normalize(cameraPosition-world)))),2.);
        float d=length(pos-vec3(side*.86,2.55,1.02));
        float wave=age*.88-.41-d;
        float live=smoothstep(-.1,.17,wave)*smoothstep(.02,.42,pos.y);
        float edge=exp(-15.*wave*wave);
        float flame=.43+.14*sin(2.19*age);
        vec3 gold=mix(vec3(1.,.39,.064),vec3(1.,.92,.55),rim);
        gl_FragColor=vec4(gold,live*(.07+rim*flame+edge*.61));
      }`,
  })
  return mesh(c.root,geometry,material,base,'Nandhi · breath in the stone')
}

// Aim a shallow lens along each carved lid. Shade the iris and the
// horizontal pupil on that same curve so the flame stays on the cornea.
function eyes(root){
  const globe=new T.SphereGeometry(1,32,20)
  const lenses=[]
  for(const s of [-1,1]){
    const lid=new T.Group()
    root.add(lid)
    lid.position.copy(at(s*.546,2.592,1.537))
    lid.rotation.set(-.28,.96*s,.085*s,'YXZ')
    const material=new T.ShaderMaterial({
      uniforms:{glance:{value:0},side:{value:s},clock:{value:0}},
      vertexShader:`
        varying vec3 q;
        void main(){
          q=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 q;
        uniform float side,glance,clock;
        void main(){
          vec2 p=vec2(q.x*side*1.85-glance,q.y);
          float r=length(p);
          float a=atan(p.y,p.x);
          float streaks=.075*sin(61.*a+5.*r)+.093*sin(34.*a+cos(13.*a));
          float amber=clamp(.88-.44*p.y-.34*r+streaks,0.,1.);
          vec3 iris=mix(vec3(.26,.085,.012),vec3(1.,.65,.12),amber);
          vec3 ink=vec3(.069,.043,.051);
          float pupil=smoothstep(.91,1.03,length(p*vec2(1.59,3.5)));
          vec3 c=mix(ink,iris,pupil*(1.-smoothstep(.77,.96,r)));
          c*=smoothstep(-.97,-.56,q.y)*(1.-.86*smoothstep(.25,.95,q.y));
          float wet=pow(1.-clamp(q.z,0.,1.),2.);
          c+=vec3(.46,.36,.23)*wet;
          vec2 spark=p-vec2(.21+.038*sin(clock*2.2),.16);
          spark.x+=.24*spark.y;
          float wick=length(spark*vec2(11.,6.+sin(12.*clock)));
          c+=vec3(1.,.94,.71)*(1.-smoothstep(.58,1.,wick)+.42*exp(-wick));
          c+=vec3(.86,.68,.42)*(1.-smoothstep(.025,.07,length(p-vec2(.41,.11))));
          gl_FragColor=vec4(c,1.);
        }`,
    })
    const eye=mesh(lid,globe,material,{x:0,y:0,z:0},'Nandhi · eye')
    eye.scale.set(.142,.075,.039)
    lenses.push({lid,uniforms:material.uniforms,s})
  }
  return (time,side)=>{
    for(const {lid,uniforms,s} of lenses){
      const t=time-(side===s?0:.41)
      const blink=max(0,1-abs(t%5.8-3.48)/.14)
      const open=smoothstep(t,.82,1.89)*(1-.98*blink)
      lid.visible=open>0
      lid.scale.y=open
      uniforms.glance.value=.31*smoothstep(t,1.36,2.6)-.42*smoothstep(t,3.41,4.32)
      uniforms.clock.value=time
    }
  }
}

// A sliver of light between the *closed* teak leaves falls over the floor.
// A wider, softer shaft and the rising dust share the same shutter.
function sanctum(root){
  const glow={value:0}
  const silk=(w,h,p,across)=>{
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,forceSinglePass:true,
      uniforms:{glow,across:{value:across}},
      vertexShader:`
        varying vec2 q;
        void main(){
          q=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 q;
        uniform float glow;
        uniform bool across;
        void main(){
          float d=abs(q.x-.5);
          float beam=exp(-10.*d)+1.5*exp(-160.*d);
          float edge=smoothstep(0.,.08,q.y)*(1.-smoothstep(.89,1.,q.y));
          if(across){
            edge=q.y*q.y;
            beam=exp(-d*(4.+28.*q.y*q.y))+.34*exp(-6.*d);
          }
          gl_FragColor=vec4(1.,.61+.25*beam,.24+.18*beam,glow*edge*beam);
        }`,
    })
    const m=mesh(root,new T.PlaneGeometry(w,h),mat,p,'Sanctum · lamplight')
    if(across)m.rotation.x=-PI/2
  }
  silk(1.65,4.69,at(0,3.99,34.297),false)
  silk(3.4,6.3,at(0,1.648,31.15),true)
  const dust=new T.InstancedMesh(new T.SphereGeometry(1,5,4),
    new T.MeshBasicMaterial({color:0xffdc8f,transparent:true,depthWrite:false}),64)
  dust.name='Sanctum · pollen'
  dust.position.copy(door)
  dust.frustumCulled=false
  root.add(dust)
  const mote=new T.Object3D()
  return (t,light)=>{
    glow.value=light*(.82+.1*sin(4*t)+.06*sin(7*t))
    dust.visible=light>0
    dust.material.opacity=glow.value
    if(!dust.visible)return
    for(let i=0;i<dust.count;i++){
      const u=(i*.731+t*.093)%1
      mote.position.set(.67*sin(13*i+t*.53),-2.2+u*4,-.2-2.4*(i*.427%1)+.1*cos(i+t))
      mote.scale.setScalar((.005+.008*(i*.817%1))*sin(PI*u))
      mote.updateMatrix()
      dust.setMatrixAt(i,mote.matrix)
    }
    dust.instanceMatrix.needsUpdate=true
  }
}

// Brief recalls stay at the riverbank. The voice in the court always
// comes from behind the closed doors.
function memories(c){
  const b=c.sites.basket
  const bank=(x,y,z)=>p(b.x+x,b.y+y,b.z+z)
  const stand=(x,z)=>p(b.x+x,c.height(b.x+x,b.z+z),b.z+z)
  const teacher=stand(.436,1.5), pupil=stand(1.3,1.49), sill=stand(.34,.75)
  const lesson=take(bank(.701,-.418,3.23),bank(.791,-.486,1.5),42,
    bank(1.126,-.447,3.146),bank(.902,-.5,1.49),41)
  const window=take(bank(-.285,.121,.238),bank(0,.037,.026),37,
    bank(-1.167,.29,.862),bank(.091,.134,.529),45)
  let man,hunter,released=false
  function restore(){
    if(!released)return
    settle(c,c.local.side)
    released=false
  }
  function draw(){
    c.sun='dusk'
    if(c.line?.index!==5)restore()
    if(man)man.visible=false
    if(hunter)hunter.visible=false
    if(!c.actor || !c.local.awake || !c.line)return
    const u=c.elapsed/c.line.seconds
    if(c.line.index===1 && u>=.22){
      c.sun='golden'
      const show=ease(u,.23,.38)*(1-ease(u,.51,.69))
      const copy=ease(u,.51,.68)*(1-ease(u,.87,.99))
      man=c.actor('Gardener',teacher,1.149,'whistle',show)
      hunter=c.actor('Catcher',pupil,-1.22,'whistle',copy)
    }else if(c.line.index===5 && u>=.29){
      c.sun='dawn'
      released=true
      const fly=ease(u,.48,1)
      c.perched=u<.48
      Object.assign(c.g,bank(-.491*fly,.027+.49*fly+.153*sin(PI*fly),1.592*fly),
        {heading:.3,bank:-.36*sin(PI*fly),pitch:.26*sin(PI*fly)})
      man=c.actor('Gardener',sill,-2.46+2.02*ease(u,.5,.86),'wave',ease(u,.67,.84))
    }
  }
  return {lesson,window,draw,restore}
}

export const answer={
  title:'What Nandhi heard',
  setup(c){
    const s=c.flags.wildEar===-1?-1:1
    c.variant=s===1?'right':'left'
    settle(c,s)
    jasmine(c)
    c.local.lamps=lamps(c)
    c.sun='dusk'
    c.lock=true
    Object.assign(c.local,{side:s,eyes:eyes(c.root),sanctum:sanctum(c.root),memory:memories(c)})
    const face=portrait(s)
    const pip=whisper(s)
    const gaze=take(at(s*1.172,2.746,1.88),at(s*.581,2.591,1.511),31,
      at(s*1.47,2.788,1.94),at(s*.721,2.624,1.282),32)
    const wake=take(face.eye,face.target,face.fov,at(s*1.221,2.76,1.984),at(.556*s,2.609,1.515),28)
    c.local.pip=pip
    if(c.fresh)c.sound('whisper',ear(s))
    c.say([
      ['Pip',c.flags.wildRelease?'Nandhi, if I go home, will he shut the window?':'How did the man with the net know our whistle?',wake],
      ['Nandhi','Little one, that tickles.',gaze],
      ['Pip','You heard me?',pip],
      ['Nandhi','Both of us did.',
        cut(.58,profile(s),take(at(1.094*s,2.777,.726),at(.971*s,2.746,1.143),39,
          at(1.204*s,2.856,.708),at(1.01*s,2.776,1.305),42))],
      ['Shiva','Pip. Will you sing me what you heard?',aisle,'Sing two notes'],
    ],()=>{
      c.local.awake=true
      c.shot=face
      c.prompt('Sing two notes','Just a peep')
      c.hint('A voice from the sanctum waits for my reply.')
    })
  },
  action(c,key){
    if(c.lock){
      if(key==='land')return true
      const {pip,side,memory}=c.local,quiet=key==='alt'
      c.callAge=0
      c.sound(quiet?'whisper':'pair')
      c.say([
        ['Shiva',quiet?'I remember that little peep. He used to wrap you in his scarf.':'Two notes. The first bird heard them too.',threshold],
        ['Shiva','Your Gardener taught the Catcher that whistle. Once he called birds into nets for the king.',cut(.22,aisle,memory.lesson)],
        ['Pip','Did he sing to me so I’d stay?',pip],
        ['Shiva','When your wing healed, what did he do?',
          take(at(-1.22,2.146,28.51),door,42,at(-.24,2.702,29.22),at(0,3.48,34.3),43)],
        ['Pip','He opened the window.',
          take(at(side*1.313,2.804,1.596),at(side*.878,2.68,1.141),33,at(side*1.183,2.794,1.202),perch(side),30)],
        ['Shiva','He set you free, Pip. That morning, you could have flown away for good.',cut(.29,threshold,memory.window)],
        ['Pip','I still have a question. I want to hear him answer it himself.',
          take(at(side*1.163,2.766,1.102),perch(side),31,at(side*1.693,2.914,1.819),
            at(side*.791,2.613,1.242),32)],
      ],()=>{
        memory.restore()
        c.lock=false
        c.shot=null
        c.prompt('Fly home','Stay a while')
        c.hint('I get to choose when I go back.')
      })
      return
    }
    if(key==='main')return c.next()
    if(key==='alt'){
      c.prompt('Fly home')
      c.hint('The court is quiet again. Leave whenever you’re ready.')
    }
    if(key==='call' && close(c)){
      c.sound('whisper',ear(sideOf(c)))
      c.toast('A warm breath stirs the jasmine.')
      c.local.again=c.time
    }
  },
  draw(c){
    const l=c.local
    l.lamps(c.time)
    l.memory.draw()
    // The court can finish streaming after a direct restart here.
    l.skin??=breath(c,l.side)
    const t=max(c.time,c.line?.speaker==='Nandhi'?1.35:0,l.awake?4.4:0)
    if(l.skin)l.skin.material.uniforms.age.value=t
    if(c.line?.speaker==='Shiva' && l.light===undefined){
      l.light=c.time
      c.sound('bell',door)
    }
    if(!l.rang && t>1.1){
      l.rang=true
      c.sound('rustle',ear(l.side))
    }
    l.eyes(l.again===undefined?t:c.time-l.again+2.7,l.side)
    l.sanctum(t,l.light===undefined?0:smoothstep(c.time-l.light,0,1.51))
  },
}
