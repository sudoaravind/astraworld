import {take,p,ease} from './palace-shots.mjs'
import * as T from '../vendor/three.js'
import {lotusCourt} from '../gardens/plan.mjs'
import {lake} from './wild-lake.mjs'
import {ripple} from './lake-chorus.mjs'
import {hold,compose} from './direction.mjs'
import {orient,listenFor} from './crosswind.mjs'
import {stormRun} from './storm-run.mjs'
import {court,answer,lamps} from './wild-temple.mjs'

const {sin,cos,abs,max,min}=Math
const {smoothstep,clamp}=T.MathUtils
const shower=p(-152.65,0,107.59)
const estuary=p(-119.83,.411,80.59)
const garden=p(-153.36,8.11,42)
const tower=p(lotusCourt.x,21,lotusCourt.z+17.58)
const courtStep=p(lotusCourt.x+2.73,4.519,1.411)
const gate=p(lotusCourt.x+40.33,7.12,59.345)

// Leaves cross the bird's path before the gust lands. Keep the drift in
// world coordinates, so turning into the wind doesn't turn the wind too.
function leafFall(root){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    0,0,-.139, -.042,.016,-.028, 0,0,-.028, .04,.024,-.028, .01,.04,.093, 0,.025,.146,
  ],3))
  geometry.setAttribute('color',new T.Float32BufferAttribute([
    .34,.11,.02, .84,.36,.02, 1,.82,.13, .59,.21,.04, .96,.54,.09, .52,.26,.08,
  ],3))
  geometry.setIndex([0,1,2,2,1,4,0,2,3,2,4,3,3,4,5])
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  const leaves=new T.InstancedMesh(geometry,material,84)
  leaves.name='Monsoon · windfall'
  leaves.frustumCulled=false
  root.add(leaves)
  const leaf=new T.Object3D()
  let x=0,z=0
  const wrap=d=>d-20*Math.floor(d/20+.5)
  return ({g,time},dt,wind,gust)=>{
    x+=dt*wind*9
    z-=dt*(3.8+gust*8.1)
    for(let i=0;i<leaves.count;i++){
      const a=time*(2+i%4)+i*3.14
      const u=wrap(5.737*i+x-g.x),v=wrap(13.176*i+z-g.z)
      const y=wrap(11.327*i-time*1.86-g.y+.52*cos(a))
      const size=(.72+.23*sin(i))*(1-smoothstep(max(abs(u),abs(v),abs(y)),7,10))
      leaf.scale.setScalar(size)
      leaf.position.set(g.x+u,g.y+y,g.z+v)
      leaf.rotation.set(a,a*.6,a*.8)
      leaf.updateMatrix()
      leaves.setMatrixAt(i,leaf.matrix)
    }
    leaves.instanceMatrix.needsUpdate=true
  }
}

function squall(t){
  return smoothstep(sin(t*1.597-.662)+.244*sin(t*3.4),-.43,.861)
}

// The first bank is open. Low over the water the reeds break the gust.
// The rear of the temple catches the same wind on the two roof slopes.
export function shelter(g){
  const towerLee=g.z<53 && g.z>7 && abs(g.x-tower.x)<31
  const gardenLee=g.z<73&&g.z>13&&abs(g.x-tower.x)>32&&abs(g.x-tower.x)<55
  return (towerLee||gardenLee) && g.y<5.25 || g.y<1.41
}

function bearing(c){
  const g=c.g
  if(g.z>65)return g.x> -141?gate:garden
  if(g.z>21&&g.x> -147)return garden
  if(g.z>38&&abs(g.x-tower.x)<15)return garden
  return courtStep
}

const monsoon={
  title:'The monsoon breaks',
  setup(c){
    if(c.fresh)c.spawn(estuary,gate)
    c.sun='dawn'
    c.storm=0
    const s=c.local
    Object.assign(s,{lamps:lamps(c),wet:0,leaves:leafFall(c.root),gusting:false})
    if(c.activity){
      s.clock=stormRun(c,estuary,gate)
      c.storm=.77
      return
    }
    s.rings=Array.from({length:12},()=>ripple(c.root))
    const drop=(x,y,z)=>p(shower.x+x,y,shower.z+z)
    const rain=take(drop(-.379,.226,.318),drop(.021,.017,-.004),37,
      drop(-.204,.114,.348),drop(.057,.018,-.017),36)
    const clouds=take(p(-156.63,2.19,95.69),p(-171.93,7.286,57.065),34,
      p(-155.218,5.956,91.608),p(-172.403,15.849,47.356),34)
    c.sound('water')
    c.say([hold(1.86,rain),['Pip','How high does the river get down there?',compose(clouds,1.461)]],()=>{
      c.g.speed=min(4.57,c.g.speed)
      c.sound('bell',tower)
      c.marker=bearing(c)
      c.prompt('Face the bell')
    })
    c.hint('Shelter in the temple gardens. The wind eases close to the water.')
  },
  action(c,key){
    if(c.local.clock?.action(key))return true
    if(key==='main')listenFor(c,bearing(c),'bell')
    else if(key==='call'){
      c.marker=bearing(c)
      c.sound('bell',tower)
    }
  },
  before(c,dt,input){
    const s=c.local,g=c.g
    if(s.clock&&!s.clock.before(input))return
    orient(c,input)
    const t=s.clock?.time()??c.t
    const gust=squall(t)
    const edge=gust>.71
    const resting=shelter(g)||c.perched
    const wet=resting?0:smoothstep(g.y,1.25,3.54)
    const crossing=wet*(1-.8*g.fold)
    // A well-timed power stroke catches the front of the gust. Holding
    // it through the whole squall just spends the usual flight reserve.
    const power=input.boost&&!s.stroke&&g.reserve>.18
    if(!s.gusting&&edge&&wet>.15)c.sound('wind')
    if(power&&gust>.51&&g.speed>2&&!resting&&c.t>(s.next??0)){
      s.carry=c.t+1.247
      s.next=c.t+2.521
      c.sound('wing')
      c.flags.wildTailwind=true
    }
    s.stroke=!!input.boost
    s.gusting=edge
    const run=c.t<s.carry
    if(run&&input.thrust>=0){
      g.speed=min(15,g.speed+dt*13.61)
      g.reserve=min(1,g.reserve+dt*.33)
    }
    if(resting&&!input.boost)g.reserve=min(1,g.reserve+dt*.44)
    const force=crossing*(.33+.67*gust)*(run?.247:1)
    const breeze=sin(1.281*t+.14)
    // Integrate the crosswind in the same swept movement as a bank or
    // dive. A gust cannot jump a wall, tree trunk or a temple column.
    c.wind={x:force*breeze*4.68,z:-force*2.581}
    s.wet=clamp(s.wet+dt*(crossing*(.36+.41*gust)-.52),0,1)
    if(!run)g.climb-=dt*5.72*s.wet
  },
  update(c){
    const s=c.local,g=c.g
    const approach=Math.hypot(g.x-courtStep.x,g.z-courtStep.z)
    const there=approach<11.27&&g.y<8.76
    if(s.clock?.update(there))return
    if(there){
      c.sound('bell',courtStep)
      c.relay={rain:c.storm}
      c.next()
      return
    }
    c.prompt('Face the bell',s.clock?'Return to the garden':'',s.clock?'Retry':'')
    if(c.marker&&!s.bearing)c.marker=bearing(c)
    if(s.wet>.56)c.hint('Wet wings are heavy. Tuck to cut the wind, then open low.')
    else if(g.z>72)c.hint(c.touch?'Drag beyond the circle as the leaves blow past. Bank toward the bell.':'Bank toward the bell. Tap B as the leaves blow past to catch a gust.')
    else if(g.z>36)c.hint('Bank around the tower into the sheltered courtyard.')
    else c.hint('Follow the bell to the two lamps in front of the tower.')
    if(c.t>19&&!s.bearing)c.marker=bearing(c)
  },
  draw(c,dt){
    const f=c.line?ease(c.time,.133,3.54):1
    const s=c.local
    if(s.rings)for(const [i,contact] of s.rings.entries()){
      const elapsed=c.time-(.256+i*.129+.24*sin(i*.47))
      const phase=clamp(elapsed/1.246,0,1)
      if(elapsed>.051 && i%4===0&&c.time<2.68&&!contact.hit){
        c.sound('water')
        contact.hit=true
      }
      contact(shower.x+.161*sin(i*1.65),shower.z+.131*cos(i*2.1),
        .005+.198*phase**.73,phase>0?(1-phase)**1.47:0)
    }
    if(c.time>3.7)s.rings=null
    const t=s.clock?.time()??c.t
    const gust=squall(t)
    c.storm=(.802+.134*gust)*f
    c.local.lamps(c.time)
    c.local.leaves(c,dt,sin(1.281*t+.33)*(.34+.66*gust),gust)
    if(c.line&&c.time>1.38&&!c.local.break){
      c.local.break=true
      c.sound('wind')
    }
  },
}

export const scenes={10:lake,11:monsoon,12:court,13:answer}
