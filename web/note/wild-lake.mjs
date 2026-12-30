import {take,cut,p,ease} from './palace-shots.mjs'
import * as T from '../vendor/three.js'
import {duckModel, fishModel, shoalModel} from '../story/wildlife-paint.mjs'
import {paint,workshop} from '../story/landmark-paint.mjs'
import {cascadePools} from '../story/sites.mjs'

const {sin,cos,PI,hypot,atan2,min,max}=Math
const {smoothstep}=T.MathUtils
const start={x:-148,y:1.35,z:109}
const pool={x:-154,y:.16,z:109}
const chick={x:-157,y:.02,z:114}
const mother={x:-167,y:.02,z:114}
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)

function remember(c,key,text){
  if(c.flags[key])return
  c.flags[key]=true
  c.save()
  c.toast(text)
}

function ripple(parent){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{fade:{value:0}},
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float fade;
      varying vec2 p;
      void main(){
        float r=length(p),w=sin(12.*p.x+3.*p.y);
        float ring=1.-smoothstep(.008,.043,abs(r-.87+.009*w));
        ring+=.55*(1.-smoothstep(.006,.034,abs(r-.6-.018*w)));
        gl_FragColor=vec4(.92,.98,.8,ring*fade*(.63+.3*w));
      }`,
  })
  const wake=new T.Mesh(new T.PlaneGeometry(2,2),material)
  wake.rotation.x=-PI/2
  parent.add(wake)
  return (x,z,r,fade)=>{
    wake.visible=fade>0
    wake.position.set(x,.014,z)
    wake.scale.setScalar(r)
    material.uniforms.fade.value=fade
  }
}

// The chin is a separate vocal sac. It swells before each reply, so
// the little one missing its entrance still reads with the sound off.
function frog(root,material){
  const body=new T.Group()
  root.add(body)
  const {turned,rod,finish}=workshop(body,material,{x:0,z:0})
  const green=0x7aba47,leaf=0x347b51,lemon=0xf7cd49
  turned(0,0,0,[[-.056,.001,leaf],[-.036,.04,leaf],[.025,.046,green],[.048,.037,green],[.06,.009,lemon]],12,'z')
  for(const s of [-1,1]){
    turned(.03*s,.028,.024,[[-.018,.01,leaf],[0,.021,green],[.013,.018,lemon],[.017,.016,0x1b2830],[.019,.013,0x112635]],10,'z')
    turned(.033*s,.033,.042,[[0,.004,0xfffcd4],[.004,.002,0xffffff]],6,'z')
    rod([.023*s,0,-.044],[.056*s,-.01,.001],.016,green)
    rod([.056*s,-.01,.001],[.052*s,-.03,-.05],.009,leaf)
    rod([.033*s,0,.018],[.052*s,-.03,.046],.007,green)
    for(let i=0;i<3;i++)rod([.052*s,-.03,.046],[(.041+i*.013)*s,-.031,.071-i*.003],.003,lemon)
  }
  finish('Little tree frog')
  turned(0,0,0,[[-.03,.004,0xe48d36],[-.01,.027,lemon],[.012,.027,0xffef91],[.024,.002,0xfff9c1]],12)
  const chin=finish('Throat',0,-.007,.04)
  body.rotation.y=PI/2
  return {body,chin}
}

function chorus(c,material){
  const rock=shoalModel(material)
  rock.position.set(pool.x,0,pool.z)
  rock.scale.set(1.29,1.23,1.25)
  c.root.add(rock)
  const skin=paint(c.gardens)
  const singers=Array.from({length:3},(_,i)=>{
    const f=frog(c.root,skin)
    f.body.scale.setScalar(i===2?.84:1.24)
    return f
  })
  let start=-10,verse=0,last=-1
  return {
    call(){
      if(c.time-start<1.7)return
      start=c.time
      verse++
      last=-1
    },
    draw(){
      for(const [i,{body,chin}] of singers.entries()){
        const age=c.time-start-[.42,.74,1.32][i]
        // The smallest frog takes a breath on the close-up. Keep this
        // separate from the player's call and the three actual replies.
        const beat=c.line?.index===2?c.elapsed/c.line.seconds:0
        const clear=i===2?ease(beat,.51,.73)*(1-ease(beat,.76,.95)):0
        const sing=clear+smoothstep(age,-.16,.04)*(1-smoothstep(age,.05,.22))
        const hop=sin(PI*smoothstep(age,0,.38))*(i===2?.36:.092)+.051*clear
        body.position.set(pool.x+.08*cos(i*2.4),.142+hop,pool.z+.223*(i-1))
        body.rotation.y=atan2(c.g.x-body.position.x,c.g.z-body.position.z)
        if(i!==2)body.rotation.y-=.54*ease(beat,.67,.77)
        body.rotation.x=-.13-.26*sing+.21*hop
        chin.scale.setScalar(.64+sing*1.12+.1*sin(c.time*5+i))
        if(age<0 || last>=i)continue
        last=i
        if(!verse)continue
        c.sound(i===2?'water':'reply',body.position)
        if(i===2)remember(c,'wildChorus','Two whistles and a splash. The little one invented an ending.')
      }
    },
  }
}

function family(c,material){
  const duck=duckModel(material,false),little=duckModel(material,true)
  c.root.add(duck,little)
  little.position.copy(chick)
  duck.position.copy(mother)
  const ripples=[ripple(c.root),ripple(c.root)]
  let following=false,home=false
  return {
    little,duck,
    get following(){return following},
    call(){
      if(home)return
      following=true
      c.sound('reply',little.position)
      c.toast('One duckling in my wake. Can you see your mum from there?')
    },
    draw(dt){
      const {g,time}=c,p=little.position,q=duck.position
      if(following && distance(p,g)>17)following=false
      if(distance(p,q)<2.5 && !home){
        home=true
        following=false
        c.sound('water',q)
        remember(c,'wildDuck','Back with his mother. Now he’s swimming rings around her.')
      }
      q.set(mother.x+1.4*sin(time*.56),.025,mother.z+1.1*cos(time*.56))
      duck.rotation.y=home?atan2(p.x-q.x,p.z-q.z):atan2(1.4*cos(time*.56),-1.1*sin(time*.56))
      const target=home?{x:q.x+.31*cos(time*2),z:q.z+.42*sin(time*2)}:g
      const dx=target.x-p.x,dz=target.z-p.z,range=hypot(dx,dz)
      const pace=max(0,min(4.4,(range-(home?0:.46))*3))
      const k=dt*pace/max(.01,range)
      const x=p.x+k*dx,z=p.z+k*dz
      if(home || (following && c.height(x,z)<=0 && distance({x,z},chick)<26)){
        p.x=x
        p.z=z
      }
      little.rotation.y=atan2(dx,dz)
      for(const [i,d] of [duck,little].entries()){
        d.position.y=.019+.005*sin(time*5.1+i)
        d.rotation.z=.065*sin(time*4.3+i)
        d.children[0].rotation.x=.16*sin(time*3.6+i)-.4*(1-smoothstep(c.callAge,0,.62))
        const phase=(time*1.28+i*.48)%1
        ripples[i](d.position.x,d.position.z,(i?.15:.32)+phase*.38,1-phase)
      }
    },
  }
}

// Commit to a ballistic arc at takeoff. A sharp bank by Pip leaves
// the first fish behind and the next comes up on the new heading.
function carp(c,material){
  const fish=fishModel(material)
  const school=[fish,fish.clone(),fish.clone()]
  c.root.add(...school)
  const jumps=school.map(m=>({m,wake:ripple(c.root),start:-10}))
  let next=0,index=0,run=0
  return ()=>{
    const {g,time}=c
    const low=distance(g,c.sites.lake)<41 && g.y<.69 && g.speed>1.6 && c.height(g.x,g.z)<=0
    if(!low)run=0
    if(low && time>next){
      const dx=-sin(g.heading),dz=cos(g.heading),side=index%2?.42:-.42
      const x=g.x+dx*1.17+dz*side,z=g.z+dz*1.17-dx*side
      if(c.height(x,z)<=0 && c.height(x+dx*3,z+dz*3)<=0){
        Object.assign(jumps[index++%3],{start:time,x,z,dx,dz,yaw:-g.heading,speed:min(5.3,g.speed)})
        next=time+.41
        c.sound('water',{x,y:0,z})
        if(++run===3)remember(c,'wildCarp','I skimmed once. Three carp took that as a dare.')
      }
    }
    for(const {m,wake,start,x,z,dx,dz,yaw,speed} of jumps){
      const age=time-start
      m.visible=age<.61
      if(age>=1.16){wake(0,0,0,0);continue}
      const t=min(age,.61)
      m.position.set(x+dx*speed*t,.012+4.9*t*(.61-t),z+dz*speed*t)
      m.rotation.set(atan2(9.8*(t-.305),speed),yaw+.14*sin(t*28),.24*sin(t*12),'YXZ')
      const phase=age<.61?age/.61:(age-.61)/.55
      wake(age<.61?x:m.position.x,age<.61?z:m.position.z,.07+phase*.46,1-phase)
    }
  }
}

// Two small memories for flights beyond the lake. The falls are the
// same five spray pools Pip crossed on the way home.
function farBank(c){
  const l=c.local
  if(c.distance(c.sites.banyan)<15){
    if(c.callAge<.2 && !l.singing){
      l.singing=true
      l.reply=c.time+.66
    }
    if(l.singing && c.time>=l.reply){
      l.singing=false
      c.sound('reply',c.sites.banyan)
      remember(c,'wildBanyan','A tiny voice answered from the roots. I’ll listen for you again.')
    }
    c.hint('Little voices in the banyan. Can they copy a call?')
    return true
  }
  const spray=cascadePools.findIndex(p=>c.distance(p)<5)
  if(spray<0)return false
  if(l.pool!==spray){
    c.sound('water',cascadePools[spray])
    if(l.pool===undefined)c.toast('Cold! I shook one last thread of net from my wing.')
    else remember(c,'wildSpray','That time I went through the spray for the fun of it.')
    l.pool=spray
  }
  c.hint('The falls break into little curtains of mist.')
  return true
}

export const lake={
  title:'A lake to myself',
  setup(c){
    c.spawn(start,pool)
    const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
    Object.assign(c.local,{chorus:chorus(c,material),family:family(c,material),carp:carp(c,material)})
    c.say([
      ['Pip','I flew until the palace was smaller than a seed.',
        take(p(-140.5,2.55,107.86),p(-141.017,2.26,109),36,
          p(-148.123,1.423,108.637),start,37)],
      ['Pip','All that way, and I could still hear him whistle.',
        take(p(-148.187,1.38,108.83),p(-148.01,1.353,109),34,
          p(-148.073,1.371,108.828),p(-148.013,1.349,109),32)],
      ['Pip','Then somebody on a very small rock cleared his throat.',
        cut(.49,
          take(p(-152.75,.312,108.642),pool,40,p(-153.228,.24,109.045)),
          take(p(-153.632,.198,109.44),p(-154,.184,109.174),34,
            p(-153.716,.209,109.321),p(-153.991,.165,109.208)))],
    ],()=>{
      c.spawn(start,pool)
      c.sound('reply',pool)
    })
    c.prompt('Fly on')
    c.hint('The lake is yours. Stay and play, or fly on when you like.')
  },
  update(c){
    if(farBank(c))return
    const {family}=c.local
    const duck=c.distance(family.little.position)
    if(family.following)c.hint('His mother is paddling nearby. He can keep up at a glide.')
    else if(duck<6 && duck<c.distance(pool) && !c.flags.wildDuck)c.hint('One little duck is calling for his mother. Call back?')
    else if(c.distance(pool)<7 && !c.flags.wildChorus)c.hint('Three green throats on a stone. Try a call.')
    else if(duck<10 && !c.flags.wildDuck)c.hint('A duckling is paddling all alone.')
    else if(c.g.y<2.6 && !c.flags.wildCarp && distance(c.g,c.sites.lake)<41)c.hint('Something orange below. Skim the surface to tease it out.')
    else c.hint('Stay as long as you like. The first clouds are gathering.')
  },
  action(c,key){
    if(key==='main')return c.next()
    if(key!=='call')return
    const {family,chorus}=c.local
    if(c.distance(family.little.position)<6 && c.distance(family.little.position)<c.distance(pool))family.call()
    else if(c.distance(pool)<7)chorus.call()
  },
  draw(c,dt){
    if(c.line){
      const u=c.line.index?1:ease(c.elapsed/c.line.seconds)
      const bank=sin(PI*u)
      Object.assign(c.g,{x:start.x+7.13*(1-u),y:start.y+.91*(1-u)-.081*bank,
        bank:-.41*bank,pitch:-.175*bank,speed:4.42*bank})
    }
    c.local.chorus.draw()
    c.local.family.draw(dt)
    if(!c.line)c.local.carp()
  },
}
