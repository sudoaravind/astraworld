import { T, joint, surface, stroke, oval, bake, sides, random, ramp, sin, cos, PI, abs, max } from './paint.mjs'
import { down, mantle } from './down.mjs'
import { remiges, wings } from './remiges.mjs'
import { paint } from './wash.mjs'

const night=0x14203b,ink=0x0b1426,cobalt=0x1b5079,lapis=0x166887
const glaze=0x4898a1,cream=0xffebc5,rust=0x923320,coral=0xc5502a

function breast(distant){
  return down({
    rows:[
      [-61,4,-61,4,0],[-49,10,-51,-2,8.2],[-35,14,-41,-8,13.7],
      [-20,17,-26,-15,18.6],[-4,19,-5,-19,21.3],[8,20,11,-20.6,21.8],
      [17,24,24,-16.98,20.5],[23,29.4,34,-11.1,19.3],[31,32,42,-4.6,18.56],
      [39,32.3,49,2.1,16.47],[47,28.6,54,8.7,12.72],
      [52.4,22.31,55.4,13.6,7.4],[55.57,16,55.57,16,0],
    ],
    tufts:distant?0:7180,length:5.03,width:.861,steps:distant?2:6,sides:distant?24:80,
    flow:(p,n)=>{
      const d=Math.hypot(p.y-17.2,p.z-45.09)
      if(d<4.84&&abs(p.x)>11)return null
      return [.19*n.x,-.411+.009*p.y,-1,.48+.52*ramp(d,3,17)]
    },
    weight:(x,y,z)=>ramp(z+y*.61,4,44.1),
    dye(x,y,z,t,b){
      const s=abs(x)
      const dry=.83+.046*sin(1.34*y+.85*x)+.057*cos(z*.91-x)+.119*b
      const edge=.62*sin(1.51*x+.57*z)+.31*sin(3*y+.52*x)
      const buff=y<(-1.61+.12*z+.59*edge)&&z<26.7-.33*s+.75*edge
      // A dark, continuous breast band separates the ivory underparts
      // from the warm throat. Keep the rufous blaze above the bill small.
      if(buff)return [z<3?cream:0xffdaa3,dry*1.3]
      if(z>35.97+.48*s+.52*edge&&y<11.18-.16*s)
        return [y<3?0xa4432b:rust,dry*1.1]
      if(z>49.4+.31*s+.57*edge&&y>16.66+.11*s)return [y>22?coral:rust,dry]
      if(z>29&&y<20+.16*(z-41)+edge)return [ink,dry]
      if(y<3+.16*z+edge)return [night,dry]
      if(y>13.4+.32*max(0,z)+edge)return [b>.73?0x1c516e:cobalt,dry]
      return [0x183658,dry]
    },
  })
}

function primaries(distant){
  const {feather,panel,finish}=remiges(distant),rng=random(812)
  // A continuous leading edge follows the elbow around into the wrist.
  // Only the unsupported tips of the primaries can separate in flight.
  function leading(x){
    const u=(x-8)/159
    return 18.8+9.4*sin(2.48*u)-97*u**3.87
  }
  panel((u,w)=>{
    const a=2*PI*w,t=.5-.5*cos(a)
    return [13.7+6*sin(PI*u)+3.36*sin(a)*(1-u)-8.81*u**3,
      13-15.86*t*(1-u)-7.4*u,17-115*u-27*t*(1-u),
      t>.49?night:0x194269,.74+.11*sin(a)]
  },(u,w)=>{
    const a=2*PI*w,t=.5-.5*cos(a)
    const x=8+157.4*u
    const y=5.78+4.31*sin(PI*u)-10.12*u**3
    const z=leading(x)
    const rear=-26-18*sin(2.68*u)-36*u**5
    const color=t>.38?night:t>.196?0x14334e:t>.09?cobalt:0x246681
    return [x,y-4.7*t+3.24*sin(a)*(1-u),z+(rear-z)*t,color,
      .76+.284*sin(a)+.084*sin(123*u+17*t)]
  })
  // Long, swept hand. The shorter inner webs return to the body in an arc.
  for(let i=0;i<10;i++){
    const f=i/9
    feather([19.1,13-10*f,-7-3*f,6+11*f,3.3-8*f,-109+45*f],
      [93-21*f,9.4,17-14*f,168-64*f**1.17,-4+4*f,-74+25*f**.5+1.92*sin(f*PI)],
      7.74-.81*f,(u,h)=>u>.89?0x263c54:h<-.53?0x172c49:i%3===1?0x172441:night,true)
  }
  for(let i=0;i<11;i++){
    const f=i/10
    feather([19.4,11-13*f,6,14+6*f,4-9.3*f,-74+42*f],
      [82-71*f,9.1-5*f,6+8*f,109-98*f,-1.4,-48-7.2*sin(f*PI)+12*f],
      7.33,(u,h)=>u>.904?0x7b949f:h>.422?cobalt:0x142846,true)
  }
  for(let row=0;row<(distant?2:4);row++){
    const count=distant?8:15
    for(let i=0;i<count;i++){
      const f=i/(count-1),a=1-f,j=rng()
      const x=18.3+2.13*sin(PI*f)+row*.64
      const z=13-8*f-6*a+1.86*row
      const y=14-19*a+1.76*j
      const base=11+89*f
      feather([x-2,y,z,14.5+4*sin(f*PI)+.91*row,y-1.7+1.37*j,z-62+10.6*row+6*j],
        [base,7.1+row*1.21+2.6*f,leading(base)-9.9+1.9*row,base+10.3+3*j+17*f**4,
          5.18+1.35*row+.93*j,-33+10.3*row-10*f**4-5*sin(f*PI)+4*j],
        5.22-.426*row,(u,h)=>u>.917&&row!==2?0x1d4964:
          row===0?0x1a3352:row===1?night:row===2?h>.74?night:0x184769:
            f>.42?j>.61?lapis:cobalt:j>.71?glaze:0x1d6082)
    }
  }
  return finish()
}

function streamers(distant){
  const g=joint()
  for(const side of sides)for(let j=0;j<6;j++){
    const r=j/5,len=43+59*r**3.8
    surface(g,distant?8:22,distant?4:8,(t,w)=>{
      const h=w*2-1,spread=t**.91
      const x=r*(8+28*spread)+4*t*t
      const width=(6.92-.86*r)*sin(PI*t)**.52*(1-.43*r*t)
      const crescent=(t-.687+.31*r**5)**2+.023*h*h
      const tint=j&&crescent<.0092?cream:h>.59?0x245079:j%2?night:ink
      return [side*(x+width*h),.44*j-3.1*sin(PI*t)+2.6*r*t*t+.97*(1-h*h),-t*len+5.1*h*r,
        tint,.76+.34*t+(h===0?.37:0)]
    })
  }
  bake(g)
  return g.children[0].geometry.scale(.001,.001,.001)
}

function feet(){
  const g=joint()
  for(const s of sides){
    const ankle=[s*11,-26.5,6]
    stroke(g,0x745245,[s*10,-14,-3],ankle,1.72,1.6,.81)
    oval(g,0x866451,...ankle,1.65,1.6,1.7,7)
    for(const j of [-1,0,1,2]){
      const x=s*(11+(j===2?0:j*4.8)),z=j===2?-2:17-abs(j)*2.7
      stroke(g,0x8a6351,ankle,[x,-27,z],1.22,1.13,.64)
      stroke(g,ink,[x,-26.9,z-.22],[x,-29,z+(j===2?-1:1)],.79,.74,.36)
    }
  }
  bake(g)
  return g.children[0].geometry.scale(.001,.001,.001)
}

function face(distant){
  const g=joint()
  g.name='Swallow · head'
  g.position.set(0,.014,.036)
  // Shallow, triangular gape. The two mandibles meet at the exact tip
  // used by the drop on the leaf and by the surface of the drinking bowl.
  for(const s of sides)surface(g,distant?7:19,distant?10:27,(v,u)=>{
    const a=(u-.5)*PI,w=(1-v)**.74
    return [13.7*sin(a)*w,-2.52-1.74*v*v+s*cos(a)*(s>0?4.16:1.68)*w,10.83+22.27*v,
      abs(sin(a))>.922&&v<.379?0xb6783d:s<0?0x2d2126:v<.07?0x273443:ink,.75+.57*cos(a)]
  })
  bake(g)
  const bill=g.children[0]
  bill.name='Swallow · bill'
  bill.scale.setScalar(.001)
  for(const s of sides){
    const eye=joint(g,s*.01557,.00307,.00912)
    eye.rotation.set(-.038,1.123*s,0,'YXZ')
    const r=distant?5:12
    oval(eye,0x0c1724,0,0,0,4.43,4.29,1.53,r)
    oval(eye,0x99552e,0,0,.62,3.66,3.59,1.53,r)
    oval(eye,0x060f19,-.12*s,.13,1.13,3.17,3.19,1.49,r)
    oval(eye,0xfffbdf,-1.06*s,1.51,2.38,.74,.69,.342,6)
    oval(eye,0x84adbb,.86*s,-1.33,2.43,.519,.27,.185,6)
    bake(eye)
    eye.name='Swallow · eye'
    eye.scale.setScalar(.001)
  }
  return g
}

// The same silhouette passes the workbench, races the sunbird and leads
// the way home from the palace. Only the distant flocks omit the down.
let study,flock
const hinge={shoulder:14,wrist:87,height:7,socket:8}
export function forkTail(){
  const source=study??={down:breast(false),tail:streamers(false),wing:primaries(false),
    claws:feet(),head:face(false)}
  const root=joint()
  root.name='Barn swallow'
  wings(root,source.wing,hinge)
  const head=source.head.clone()
  root.add(head)
  mantle(root,head,source.down,'Swallow · mantle')
  const tail=new T.Mesh(source.tail,paint)
  tail.name='Swallow · streamers'
  tail.position.set(0,.004,-.037)
  const toes=new T.Mesh(source.claws,paint)
  toes.name='Swallow · claws'
  toes.visible=false
  root.add(tail,toes)
  return root
}

function flightStudy(){
  const head=face(true),body=breast(true),tail=streamers(true)
  body.deleteAttribute('neck')
  const parts=[body,tail.scale(.74,1,1).translate(0,.004,-.037)]
  head.updateMatrixWorld(true)
  head.traverse(m=>{
    if(m.isMesh)parts.push(m.geometry.applyMatrix4(m.matrixWorld))
  })
  return {body:T.mergeGeometries(parts),wing:primaries(true).translate(-.014,-.007,0)}
}

// The open-world flocks use two instanced batches. The pace ghost uses
// the same meshes with the translucent race material.
export function swallowModel(material=paint){
  const source=flock??=flightStudy()
  const bird=new T.Mesh(source.body,material)
  bird.name='Swallow'
  for(const s of sides){
    const wing=new T.Mesh(source.wing,material)
    wing.name='Swallow · primaries'
    wing.position.set(.014*s,.007,0)
    wing.scale.x=s
    bird.add(wing)
  }
  return bird
}

function strokeWings(model,spread,phase,power){
  const glide=1-power
  model.children[0].material.uniforms.beat.value.set([spread,
    .107+.85*power*sin(phase),
    power*(.43*sin(phase-.96)-.19*(1+cos(phase))),
    .057*glide+.23*power*(.5+.5*cos(phase-.47))])
}

// Hold a gaze before reorienting. A resting swallow turns first with
// her eyes and neck. The shoulders and tail follow as she takes off.
export function foldSwallow(model,t,wing,stretch,resting){
  const head=model.getObjectByName('Swallow · head')
  const spread=Math.max(stretch,wing), beat=36*t
  const look=t%5.81
  const turn=ramp(look,.826,.957)-ramp(look,2.127,2.271)
  const cock=ramp(look,3.67,3.813)-ramp(look,4.29,4.537)
  head.rotation.set(.024+.026*sin(t*3.33)+resting*.083-.137*stretch-.07*turn,
    .022*sin(t*1.681)+.253*turn-.31*cock,.13*cock-.045*turn,'YXZ')
  const edge=abs(t%3.79-.71)
  const lid=resting?.12+.038*sin(3.93*t):0
  for(const eye of head.children.slice(1))eye.scale.y=.001*(1-lid)*(.05+.95*ramp(edge,.025,.091))
  const feet=model.getObjectByName('Swallow · claws')
  feet.visible=wing<.88
  feet.position.set(0,.008*wing,-.01*wing)
  feet.rotation.x=.97*wing
  const tail=model.getObjectByName('Swallow · streamers')
  tail.scale.x=.412+.588*spread
  tail.rotation.x=-.128+.131*spread+.021*sin(3*t)+.059*wing*sin(beat-1.3)
  strokeWings(model,spread,beat,wing)
}

export function flySwallow(bird,phase,power){
  const glide=1-power,bank=bird.rotation.z
  bird.getObjectByName('Swallow · claws').visible=false
  strokeWings(bird,1,phase,power)
  const tail=bird.getObjectByName('Swallow · streamers')
  tail.scale.x=.574+.211*glide+.483*abs(bank)
  tail.rotation.set(.053*power*sin(phase-1.7),-.36*bank,-.28*bank)
  const head=bird.getObjectByName('Swallow · head')
  head.rotation.set(-bird.rotation.x*.58,.14*bank,-.628*bank,'YXZ')
}
