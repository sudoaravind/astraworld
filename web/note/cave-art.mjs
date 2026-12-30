import {cistern} from './cistern-paint.mjs'
import {flowers} from './trumpet.mjs'
import {feed} from './cage-cup.mjs'
import {retainingRope} from './sluice-rope.mjs'
import {paint} from '../story/landmark-paint.mjs'
import {skiff} from './river-skiff.mjs'
import * as T from '../vendor/three.js'
import {makeRiver,riverHeight,riverBlocked} from './river-art.mjs'
import {makeRun,crossings} from './cave-river.mjs'
import {buildBlind,blindBlocked} from './storm-blind.mjs'

const {sin,cos,PI,max,min,abs} = Math
const tau=2*PI
const brass=0xf2a64b, edge=0xffdf86, copper=0x994530, rope=0xe4a569
const granite=0x35505c, shale=0x263848
export const pathX=2.15, deck=.42, cageZ=35, posts=[4,16,29]
export const loft={x:-2.9,y:1.59,z:19.5}

// Build one batch per moving part. Static stone has a baked wash from the
// lamps, broken into facets, and cool reflected light along the waterline.
function batch(stone=false) {
  const pos=[],rgb=[],indices=[],paint=new Map()
  function vertex([x,y,z],hex,shade){
    if(!paint.has(hex)) paint.set(hex,new T.Color(hex))
    let {r,g,b}=paint.get(hex)
    if(stone){
      const dx=abs(x)-3.54, dy=y-1.97
      const dz=min(...posts.map(p=>abs(z-p)),abs(z-35))
      const glow=1/(1+.8*(dx*dx+dy*dy+dz*dz))
      const rim=max(0,1-y*.36)*(.67+.33*sin(z*2+x))
      const sky=.094*max(0,1-(z+4)/11)
      r=r*(.45+glow*3)+glow*.48+sky*.09
      g=g*(.58+glow*.48)+glow*.1+rim*.04+sky*.28
      b=b*.78+glow*.02+rim*.036+sky*.29
    }
    pos.push(x,y,z)
    rgb.push(r*shade,g*shade,b*shade)
  }
  function quad(a,b,c,d,color,k=1){
    const i=pos.length/3
    vertex(a,color,k);vertex(b,color,k);vertex(c,color,k);vertex(d,color,k)
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  function tube(a,b,r,color,end=r,n=6){
    const dir=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
    const u=new T.Vector3(abs(dir.x)<.85?1:0,abs(dir.x)<.85?0:1,0).cross(dir).normalize()
    const v=new T.Vector3().crossVectors(u,dir)
    const start=pos.length/3
    for(let i=0;i<n;i++){
      const t=i*tau/n
      const d=u.clone().multiplyScalar(cos(t)).addScaledVector(v,sin(t))
      const k=.74+.24*d.x+.35*d.y+.17*d.z
      vertex([a[0]+d.x*r,a[1]+d.y*r,a[2]+d.z*r],color,k)
      vertex([b[0]+d.x*end,b[1]+d.y*end,b[2]+d.z*end],color,k)
      const j=start+2*i,l=start+2*((i+1)%n)
      indices.push(j,l,j+1,j+1,l,l+1)
    }
  }
  function turn(x,z,profile,color,n=12){
    for(let i=1;i<profile.length;i++){
      const [y,r]=profile[i-1],[h,s]=profile[i]
      // A flat lip still needs a well-defined axis.
      tube([x,y,z],[x,h===y?h+.0001:h,z],r,color,s,n)
    }
  }
  function box(x,y,z,w,h,d,color){
    const a=x-w/2,b=x+w/2,f=z-d/2,t=z+d/2,s=y+h
    quad([a,s,f],[a,s,t],[b,s,t],[b,s,f],color,1.28)
    quad([a,y,f],[a,y,t],[a,s,t],[a,s,f],color,.7)
    quad([b,y,f],[b,y,t],[b,s,t],[b,s,f],color,.91)
    for(const q of [t,f]) quad([a,y,q],[b,y,q],[b,s,q],[a,s,q],color,.79)
    quad([a,y,f],[a,y,t],[b,y,t],[b,y,f],color,.5)
  }
  function finish(parent,name,options={}){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(indices)
    const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false,...options})
    const mesh=new T.Mesh(g,material)
    mesh.name=name
    parent.add(mesh)
    return mesh
  }
  return {quad,tube,box,turn,finish}
}

function galleries(root,roll,finish){
  const rock=batch(true), trim=batch()
  let previous
  for(let i=0;i<=46;i++){
    const z=i-6, ring=[]
    for(let j=0;j<=20;j++){
      const t=PI*j/20
      const x=(5.55+roll()*1.3)*cos(t)
      const y=j===0||j===20?-1:j===1||j===19?1.7:4+sin(t)*4+roll()*1.4
      ring.push([x,y,z+roll()*.68])
      if(!previous||!j)continue
      const a=previous[j-1],b=previous[j],c=ring[j],d=ring[j-1]
      const pigment=roll()<.45?granite:shale
      rock.quad(a,b,c,c,pigment,.55+roll()*.67)
      rock.quad(c,d,a,a,pigment,.41+roll()*.73)
    }
    previous=ring
  }
  rock.box(0,-1,39.4,15,11,1,shale)
  for(let i=0;i<96;i++){
    const x=roll()*10.4-5.2,z=roll()*44-5
    const tip=6.15+roll()*1.4
    rock.tube([x,9.3,z],[x+.2,tip,z+.28],.14+roll()*.68,shale,.018)
    if(i%4===0){
      const a=.33+roll(),b=.24+roll()
      if(abs(x)>3.498)rock.tube([x,9.2,38.5],[x,.05,38.4],a,granite,b)
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<70;i++){
      const z=roll()*43-5,x=s*(5.2+.65*roll())
      rock.tube([x,-.5,z],[x+.18*s,.12+roll()*2,z+.3],.63+roll()*.42,granite,.08)
    }
    // Hanging roots at the opening, silhouetted against the river.
    for(let i=0;i<26;i++){
      const x=s*(.2+roll()*5.5), z=-4.6+.65*roll(),y=6.7-roll()*(1+abs(x)*.85)
      rock.tube([x,8.5,z],[x+.16,y,z-.2],.024+roll()*.055,0x182d32,.006)
      for(let j=0;j<9;j++){
        const a=y+roll()*1.86
        rock.tube([x+.13,a,z-.16],[x+.12+roll()*.43-.21,a-.31,z-.28],.064,0x387169,0)
      }
    }
  }
  for(let i=-4;i<37;i++){
    rock.box(pathX,-.2,i+.5,2,.615,.991,i%3?0x495364:granite)
    for(const side of [-1,1]){
      rock.box(pathX+side,.35,i+.5,.098,.07,.98,0x896345)
      const x=pathX+side*.825, z=i+.5
      rock.quad([x,.419,z-.27],[x+.071,.419,z],[x,.419,z+.27],[x-.071,.419,z],0xcd9763)
      rock.quad([x,.42,z-.2],[x+.045,.42,z],[x,.42,z+.2],[x-.045,.42,z],granite)
    }
  }
  for(let i=-4;i<39;i++){
    rock.box(-4.85,-.2,i+.5,2.15,.62,.99,i%3?granite:shale)
    rock.box(-3.79,.33,i+.5,.08,.093,.97,0x80665f)
  }
  for(let i=32;i<=37;i++)rock.box(0,-.2,i+.5,6.6,.62,.986,0x584857)
  for(const z of [...posts,35]){
    for(const s of [-1,1]){
      const x=s*3.74
      rock.turn(x,z,[[-.2,.65],[.6,.64],[.75,.52],[.91,.44],[1,.5],[1.12,.37],[5.33,.34],[5.62,.53],[5.8,.68],[6.2,.7]],granite,8)
      for(const h of [.72,1,4.92,5.15,5.49])trim.tube([x,h,z],[x,h+.048,z],h<1.1?.51:h>5.3?.5:.36,copper,.01+(h<1.1?.51:h>5.3?.5:.36),8)
      for(const h of [5.6,5.98])rock.box(x,h,z,1.65,.21,1.38,granite)
      const torch=x-s*.49
      trim.tube([x,1.2,z],[torch,1.7,z],.046,copper,.065)
      trim.turn(torch,z,[[1.61,.095],[1.73,.2],[1.78,.21],[1.79,0]],brass)
      for(let i=0;i<7;i++){
        const t=i*tau/7
        trim.tube([torch,1.64,z],[torch+sin(t)*.25,1.89,z+cos(t)*.25],.055,copper,.009)
      }
    }
    rock.box(0,6.09,z,9.55,.74,1.2,granite)
    for(let i=-8;i<=8;i++)rock.box(i*.49,5.93,z,.41,.19,1.32,granite)
    for(const s of [-1,1]){
      for(let i=-7;i<7;i++){
        const at=x=>[x*.46,5.92-.16*abs(sin(x*PI/3.5)),z+s*.66]
        trim.tube(at(i),at(i+1),.018,brass,.018,4)
      }
    }
  }
  finish.replace(rock.finish(root,'River-cut basalt and carved causeway'),finish.rock)
  finish.replace(trim.finish(root,'Petal fire bowls and bronze collars'),finish.brass)
}

function atmosphere({root},roll){
  const clock={value:0}
  const fire=batch(), lamps=[]
  for(const side of [-1,1])for(const z of [...posts,35]){
    const x=side*3.25
    fire.turn(x,z,[[0,.105],[.17,.16],[.43,.02]],0xff972f,7)
    for(let j=0;j<6;j++){
      const a=j*tau/6
      fire.tube([x+sin(a)*.12,.02,z+cos(a)*.12],[x+sin(a+.46)*.062,.29+.13*roll(),z+cos(a+.46)*.062],.058,j%2?0xffdc55:0xfff3af,0,5)
    }
    lamps.push([x,1.96,z,1])
  }
  const flames=fire.finish(root,'Wicks')
  flames.position.y=1.77

  // World-sized soft particles. Keep the halos and the flying sparks in
  // a single draw, even when looking back through the entire tunnel.
  for(let i=0;i<135;i++){
    const [x,y,z]=lamps[i%8]
    lamps.push([x+roll()*.34-.17,y+roll()*1.2,z+roll()*.34-.17,.013+roll()*.035])
  }
  const motes=new T.BufferGeometry()
  motes.setAttribute('position',new T.Float32BufferAttribute(lamps.flatMap(([x,y,z])=>[x,y,z]),3))
  motes.setAttribute('size',new T.Float32BufferAttribute(lamps.map(a=>a[3]),1))
  const sparks=new T.Points(motes,new T.ShaderMaterial({
    uniforms:{t:clock}, transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      uniform float t;
      attribute float size;
      varying float glow;
      void main(){
        vec3 a=position;
        float phase=t*4.+a.z+a.x;
        glow=size>.5?.20+.02*sin(phase):.8;
        if(size<.5){
          float k=fract(a.y+t*.48);
          a.y=1.96+1.36*k;
          a.x+=.23*k*sin(phase*.55+a.y);
          glow*=1.-k;
        }
        vec4 v=modelViewMatrix*vec4(a,1.);
        gl_PointSize=clamp(size*1400./max(.1,-v.z),1.,490.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying float glow;
      void main(){
        float k=max(0.,1.-length(gl_PointCoord-.5)*2.);
        gl_FragColor=vec4(1.,.4,.07,glow*k*k);
      }`
  }))
  root.add(sparks)
  return t=>{
    clock.value=t
    flames.scale.y=1+.16*sin(t*11)+.07*sin(t*17)
  }
}

// The screen opens towards the river. The perch runs from the inside
// branch out through the bars so that Pip and the prisoner can share it.
function birdhouse(root,x,z,wide,finish){
  const body=batch(), door=batch(), r=wide?1.05:.68
  body.turn(0,0,[[0,.49],[.42,.54],[.51,.46],[.79,.31],[.85,r],[.91,r],[.92,0]],copper,32)
  for(const y of [.86,.94,2.1,2.21]){
    body.turn(0,0,[[y-.025,r-.09],[y,r+.035],[y+.04,r+.035],[y+.058,r-.09]],brass,36)
  }
  for(let i=-15;i<=16;i++){
    const a=i*tau/32, dx=sin(a)*r,dz=-cos(a)*r
    if(abs(i)>=3)body.tube([dx,.97,dz],[dx,2.14,dz],i%4?.009:.021,i%4?brass:edge)
    body.tube([dx,2.21,dz],[dx*.79,2.56,dz*.79],.016,brass)
    body.tube([dx*.79,2.56,dz*.79],[dx*.16,2.79,dz*.16],.017,brass)
    if(i%2)body.tube([dx,2.17,dz],[dx*1.09,2.34,dz*1.09],.046,0xc93249,.001)
  }
  body.turn(0,0,[[2.69,.29],[2.81,.12],[2.9,.17],[3.18,0]],edge)
  body.tube([0,3,0],[0,7,0],.021,brass)
  body.tube([-r,1.504,0],[r,1.504,0],.012,0x8c4831)
  body.tube([-r,1.509,.006],[r,1.509,.006],.004,0xc68244)
  if(wide)body.tube([-.68,1.24,.42],[.68,1.24,.42],.025,rope)
  else{
    // The bird's grasp marker is 29 mm below its breast. Keep the twig
    // small enough for the two backward toes to close under it.
    body.tube([0,1.507,0],[0,1.511,-1.082],.012,0x98592d,.0104,13)
    body.tube([0,1.511,-1.081],[0,1.511,-1.087],.0104,0xb87038,.002,12)
    for(let i=0;i<47;i++){
      const a=i*.821,b=(i+1)*.821,z=-1.076+.031*i/47
      body.tube([.0105*sin(a),1.511+.011*cos(a),z],[.0105*sin(b),1.511+.011*cos(b),z+.031/47],
        .0011,i%16>9?0xfec671:0xb83725,.001,5)
    }
    for(let i=0;i<4;i++){
      const a=PI*.5*i
      const x=.0103*cos(a)
      body.tube([x,1.509+.0102*sin(a),0],[x,1.511+.0101*sin(a),-1.046],.0014,0x613523)
    }
  }
  const width=2*r*sin(3*tau/32)
  for(let i=0;i<=6;i++)door.tube([i*width/6,.97,0],[i*width/6,2.09,0],i%6?.009:.02,i%6?brass:edge)
  for(const y of [.99,1.88,2.06])door.tube([0,y,0],[width,y,0],.02,edge)
  const silk=batch()
  door.tube([width-.113,1.588,0],[width-.113,1.588,-.093],.018,0x7f4232)
  silk.tube([0,0,0],[.223,0,0],.0099,brass,.0086,12)
  silk.tube([.143,0,.006],[.143,0,-.043],.012,0x7c3931,.015,12)
  silk.turn(.143,-.041,[[-.011,.008],[-.021,.006],[-.031,.01],[-.037,.006],[-.059,.01]],0xae2733,16)
  for(const y of [-.021,-.031,-.045,-.051])silk.turn(.143,-.041,
    [[y-.0015,.009],[y,.0104],[y+.0015,.009]],y<-.031?edge:brass,16)
  // The end is a bunch of dyed threads. Leave the little brass wraps
  // at the top visible when the bird catches the bottom in her bill.
  for(let j=0;j<57;j++){
    const a=j*2.39996,r=.0046+.0117*(.5+.5*cos(j*3.18))**.61
    const tip=.112+.0053*sin(j*27.41)
    const color=[0xb82731,0xeb3924,0x9e2337,0xff5537,0xcd2631,0xed5f2a][j%6]
    const hair=t=>[.143+(.003+t*r)*cos(a+.42*t),-.046-t*(tip-.046),-.041+(.003+r*t*t)*sin(a+.42*t)]
    for(let k=0;k<5;k++)silk.tube(hair(k*.2),hair((k+1)*.2),.0026,color,k===4?.00072:.0026,5)
  }
  body.box(width/2+.082,1.546,-r*cos(3*tau/32)-.052,.031,.034,.127,copper)
  body.box(width/2+.083,1.563,-r*cos(3*tau/32)-.111,.03,.043,.012,brass)
  const cage=body.finish(root,wide?'Parakeet roost':'The king’s bell cage')
  cage.position.set(x,0,z)
  const gate=door.finish(cage,'Vermilion silk latch')
  const latch=silk.finish(gate,'Red silk')
  latch.position.set(width-.113,1.588,-.085)
  for(const part of [cage,gate,latch])finish.replace(part,finish.brass)
  gate.userData.latch=latch
  gate.position.set(-width/2,0,-r*cos(3*tau/32))
  return gate
}

export function cavern(c) {
  let seed=802
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const river=makeRiver(c)
  const finish=cistern(c)
  const run=makeRun(c,finish),blind=buildBlind(c),line=retainingRope(c)
  galleries(c.root,roll,finish)
  const door=birdhouse(c.root,0,cageZ,false,finish)
  feed(c)
  const hatch=birdhouse(c.root,loft.x,loft.z,true,finish)
  // An empty second cage is waiting, already open.
  hatch.rotation.y=2.14
  const flicker=atmosphere(c,roll)
  function animate(t){
    river(t,c.local.boat,c.local.rowing)
    const s=c.local
    flicker(t)
    finish.update(t,s.water??0)
    run(t,(s.water??0)*2.51)
    blind.update(s.level,s.pull??0,s.taut)
    line(t,s.stress??(c.id>=20?1.32:0),s.water??0)
  }
  if(c.id>=19)door.rotation.y=2.14
  return {door,hatch,animate,blind,latch:door.userData.latch,bloom:flowers(c)}
}

export function lowerRiver(c){
  const s=c.local
  s.art=cavern(c)
  s.ashore=1
  s.boat={x:.522,y:0,z:-.76,axis:0}
  s.moored=skiff(c,paint(c.gardens))
}

export function height(c,x,z){
  if(z< -3.51)return riverHeight(x,z)
  if(abs(x-pathX)<=1.05&&z<37 || x< -3.78 || z>=32&&z<38&&abs(x)<3.5)return deck+.014
  return (c.local.water??0)*max(0,min(1,(z-1)*.07692))
}

export function blocked(c,x,y,z,r=.059,camera=false){
  if(z< -3.51)return riverBlocked(x,y,z,r)
  if(crossings(x,y,z,r)||blindBlocked(x,y,z,r,c.local.level))return true
  if(abs(x)+r>5.07||y+r>5.65||z+r>37.7)return true
  if(abs(abs(x)-3.74)<.75+r){
    for(const p of [...posts,35]){
      if(Math.hypot(abs(x)-3.74,z-p)<r+(y<1.1?.65:y>5.3?.56:.42))return true
      if(y>1.25-r&&y<2.25+r&&Math.hypot(abs(x)-3.25,z-p)<.24+r)return true
    }
  }
  // With the wings furled on the twig the breast is only 18 mm
  // deep. Leave room to launch backwards from the offering pose.
  const folded=c.id===18&&!camera&&abs(x)<.165&&abs(y-1.55)<.136&&z>34.174&&z<34.634
  if(cageSolid(x,y,z-cageZ,folded?min(r,.021):r,.68,c.local.art?.door.rotation.y??0))return true
  if(cageSolid(x-loft.x,y,z-loft.z,r,1.05,2.14))return true
  return false
}

// Keep a real opening in the cage for the bird to discover. The latch and
// the hinged door swing clear of it. The bars stay solid on the way out.
function cageSolid(x,y,z,r,radius,angle){
  if(y>3.15+r)return false
  const d=Math.hypot(x,z),shell=radius+.027+r
  if(d>shell+radius*1.21)return false
  if(y<.97+r||y>2.1-r)return d<shell
  const edge=radius*sin(3*PI/16)
  if(abs(d-radius)<.02+r && (z>=0||abs(x)>edge-.014-r))return true
  const a=x+edge,b=z+radius*cos(3*PI/16)
  const u=max(0,min(2*edge,a*cos(angle)-b*sin(angle)))
  return Math.hypot(a-u*cos(angle),b+u*sin(angle))<r+.017
}
