import {frame,take,ease} from './palace-shots.mjs'
import {hold,carry,compose} from './direction.mjs'
import {aim,glidePath} from '../story/flight.mjs'
import {orient,listenFor} from './crosswind.mjs'
import {guide,cross,journey,rain} from './wild-return.mjs'
import * as T from '../vendor/three.js'
import {court as paving,lotusCourt} from '../gardens/plan.mjs'
import {paint,workshop} from '../story/landmark-paint.mjs'

const {sin,cos,abs,max,min,PI}=Math
const {smoothstep}=T.MathUtils

// Coordinates on the carved bull, in its own north-facing frame. The
// plinth is 89 cm high. The double door is 34.33 m up the central aisle.
const base={x:lotusCourt.x,y:paving+.89,z:lotusCourt.z-28.42409}
const at=(x,y,z)=>({x:base.x+x,y:base.y+y,z:base.z+z})
const sideOf=c=>c.g.x<base.x?-1:1
const ear=s=>at(.84*s,2.52,1)
// Leave the flight collider (10.5 cm) clear of the outer lip on takeoff.
export const perch=s=>at(.98*s,2.723,1.007)
const door=at(0,3.9,34.30)
const close=c=>c.distance(ear(sideOf(c)))<1.53
const profile=s=>take(at(s*4.83,2.94,4.71),at(0,1.65,.31),40,
  at(s*3.41,2.53,4.26),at(0,1.82,.58),38)
const portrait=s=>compose(frame(at(s*1.534,2.846,1.883),at(s*.761,2.615,1.23),34),1.45)
const whisper=s=>take(at(s*1.237,2.772,1.18),at(s*.96,2.719,1.032),31,
  at(s*1.172,2.764,1.122),perch(s),32)
const threshold=take(at(.24,2.55,27.59),door,46,at(.032,3.39,30.28),door,49)
const aisle=take(at(-.18,2.3,14.38),door,38,at(.02,2.85,20.81),door,39)

function settle(c,s){
  c.spawn(perch(s),at(.69*s,2.49,1.77),true)
}

// The toes curl around a loop of gold cord three centimetres below
// Pip's centre. Anchor the loop to the folded rim, under the jasmine.
export function jasmine(c){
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
  title:'Between the lamps',
  setup(c){
    if(c.fresh)c.spawn(at(1.36,2.52,-13),at(1.36,2.52,1))
    jasmine(c)
    c.local.lamps=lamps(c)
    c.sun='dawn'
    c.storm=.535
    c.say([
      hold(2.86,take(at(2.318,.77,-11.96),at(.27,1.42,2.74),44,at(3.659,3.904,-8.745),at(.66,3.407,2.1),46)),
      ['Pip','Mullai used to whisper in his ear.',compose(profile(1),1.008)],
    ],()=>{
      const g=c.g
      c.marker=ear(sideOf(c))
      g.speed=min(3.2,g.speed)
      g.bank*=.16
      g.climb*=.13
    })
    c.hint('The bell is still humming.')
  },
  before(c,dt,input){orient(c,input)},
  action(c,key){
    if(c.lock)return true
    const s=sideOf(c),l=c.local
    if(!close(c)){
      if(key==='call'){
        const hall=c.g.z>base.z+9 && abs(c.g.x-base.x)<9
        l.echo=c.t+(hall?.27:.66)
        l.double=hall
        l.listened=true
      }else if(key==='main')listenFor(c,ear(s),'bell')
      return
    }
    if(!['main','alt','call','land'].includes(key))return
    c.flags.wildEar=s
    c.flags.wildRelease=key==='alt'
    c.lock=true
    c.prompt('')
    c.hint('')
    l.side=s
    l.wait=key==='land'
    if(c.perched&&c.distance(perch(s))<.11){
      if(l.wait){c.lock=false;c.perched=false;return true}
      l.arrival=()=>true
    }else{
      l.arrival=glidePath(c.g,perch(s),{height:c.height,blocked:c.gardens.blocked},true,aim(perch(s),ear(s)))
      c.perched=false
      c.sound('rustle')
    }
    return true
  },
  update(c,dt){
    const l=c.local
    if(l.arrival){
      if(l.arrival(c.g,dt)){
        settle(c,l.side)
        l.arrival=null
        c.lock=false
        if(!l.wait){c.relay={rain:c.storm};c.sound('whisper',ear(l.side));c.next()}
      }
      return
    }
    if(c.t>=l.echo){
      c.sound('reply',door)
      l.echo=l.double?c.t+.37:Infinity
      l.double=false
    }
    const distance=c.distance(ear(sideOf(c)))
    const near=close(c)
    c.prompt(near?'Ask about the whistle':c.t>4?'Face Nandhi':'',near?'Ask about home':'')
    if(near)c.marker=null
    if(near)c.hint('Close enough to whisper.')
    else if(distance<5.8)c.hint('Settle by either ear, just above the jasmine.')
    else if(c.g.y>7)c.hint('Nandhi is down between the lamps.')
    else if(l.listened||c.t>9)c.hint('Here, a whisper can stay between the two of you.')
    else c.hint('Listen to the echo under the roof.')
  },
  draw(c){
    c.storm=.55-.42*smoothstep(c.time,0,15)+((c.arrival?.rain??.79)-.55)*(1-smoothstep(c.time,0,4.7))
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

export const answer={
  title:'What Nandhi heard',
  setup(c){
    const s=c.flags.wildEar===-1?-1:1
    c.variant=s===1?'right':'left'
    settle(c,s)
    jasmine(c)
    c.local.lamps=lamps(c)
    c.sun='dawn'
    c.lock=true
    Object.assign(c.local,{side:s,eyes:eyes(c.root),sanctum:sanctum(c.root)})
    const face=portrait(s),pip=whisper(s)
    const wake=take(face.eye,face.target,face.fov,at(s*1.271,2.76,1.984),at(.556*s,2.609,1.515),31)
    const gaze=carry(face,frame(at(s*1.566,2.791,2.079),at(s*.679,2.638,1.391),32),1,2)
    c.local.pip=pip
    if(c.fresh)c.sound('whisper',ear(s))
    c.say([
      ['Pip',c.flags.wildRelease?'Do you think she’s waiting up for me?':c.flags.heardLid?'He’s afraid of her. I need her help.':c.flags.sawBolt?'I can’t get him out without her.':'I heard our whistle in a cage.',compose(wake,1.396)],
      hold(1.61,compose(gaze,1.423)),
      ['Nandhi','A little softer, please.',compose(gaze,1.423)],
      ['Pip','Sorry.',pip],
      hold(1.31,aisle),
      ['Shiva','Mullai came here in the rain, too.',threshold],
    ],()=>{
      c.local.awake=true
      c.shot=face
      c.prompt('Ask about the first bird','Ask about my wing')
      c.hint('')
    })
  },
  action(c,key){
    const l=c.local
    if(c.lock){
      if(!['main','alt','call'].includes(key))return true
      const wing=key==='alt'
      c.flags.wildAskedWing=wing
      c.callAge=0
      c.sound('whisper')
      const wide=take(at(l.side*2.94,2.36,3.82),at(l.side*.34,1.944,1.156),37,
        at(l.side*5.934,2.055,6.77),at(l.side*.07,1.709,1.13),38)
      c.say([
        ['Pip',wing?'Did she say how I hurt my wing?':'Did she bring him?',l.pip],
        ['Nandhi',wing?'No. You slept through the whole thing.':'Just you. In a basket.',portrait(l.side)],
        ['Shiva','She asked me to let you fly again.',threshold],
        hold(1.73,wide),
        ['Pip',wing?'Mullai… was it your wire?':'Why did you sell him, Mullai?',l.pip],
      ],()=>{
        c.lock=false
        c.shot=null
        c.prompt('Fly home','Stay','Skip the flight')
        c.hint('')
        l.rest=c.time
      })
      return true
    }
    if(key==='main'){guide(c);return true}
    if(key==='extra'){c.sound('wing');c.next();return true}
    if(key==='alt'&&!l.flock){
      c.prompt('Fly home','','Skip the flight')
      l.staying=true
      c.hint('Call beside Nandhi or fly around the court.')
      return true
    }
    if(key==='call' && close(c)){
      c.sound('whisper',ear(sideOf(c)))
      l.again=c.time
    }
  },
  before(c,dt,input){if(!c.lock)cross(c,dt,input)},
  update(c,dt){if(!c.lock)journey(c,dt)},
  draw(c){
    const l=c.local
    c.storm=(c.arrival?.rain??.24)*(1-ease(c.time,1.9,10.8))
    c.dayPhase=ease(c.time,11.34,20.1)
    rain(c)
    l.lamps(c.time)
    l.skin??=breath(c,l.side)
    const t=max(0,c.time-.79,l.awake?4.4:0)
    if(l.skin)l.skin.material.uniforms.age.value=t
    if(c.line?.shot===aisle && l.light===undefined){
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
