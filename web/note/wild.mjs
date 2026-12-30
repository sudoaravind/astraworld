import {take,cut,p,ease} from './palace-shots.mjs'
import * as T from '../vendor/three.js'
import {lotusCourt} from '../gardens/plan.mjs'
import {lake} from './wild-lake.mjs'
import {gorge} from './wild-gorge.mjs'
import {court,answer,lamps} from './wild-temple.mjs'

const {sin,cos,abs,max,min}=Math
const {smoothstep,clamp}=T.MathUtils
const estuary={x:lotusCourt.x,y:5.25,z:-97}
const bank={x:lotusCourt.x,y:1.73,z:-66}
const tower={x:lotusCourt.x,y:21,z:lotusCourt.z+17.58}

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
    z-=dt*(4+gust*7)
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

function recover(c){
  const s=c.local
  c.spawn(s.across?bank:estuary,tower)
  s.wet=0
  s.takeoff=c.t
  s.flying=false
  s.lost=false
  s.gusting=false
  c.prompt('')
  c.hint(s.across?'Skim the tank. Lift over the far steps.':'Dive low. The wind is weaker just above the water.')
  c.progress(1)
  c.sound('wing')
  c.toast(s.across?'The bank caught me. One more crossing.':'Blown back! Dive before the next gust.')
}

function squall(t){
  return smoothstep(sin(t*1.92-.67)+.27*sin(t*3.1),-.46,.9)
}

const monsoon={
  title:'The first monsoon',
  setup(c){
    c.spawn(estuary,tower)
    c.storm=.83
    Object.assign(c.local,{lamps:lamps(c),wet:0,takeoff:0,leaves:leafFall(c.root),gorge:gorge(c,estuary),across:false,flying:false})
    c.say([
      ['Pip','By evening I had flown all the way round the lake. Then the sky fell in.',
        cut(.59,
          take(p(estuary.x+.496,5.349,-96.81),estuary,38,p(estuary.x+.218,5.272,-96.864),estuary,33),
          take(p(estuary.x-.121,5.199,-97.61),p(estuary.x+.055,5.084,-97.095),49,
            p(estuary.x-.3,5.6,-98.1),p(estuary.x,3.54,-87),53))],
      ['Pip','Two lamps still burning across the water. There must be shelter under that tower.',
        cut(.51,
          take(p(tower.x+.62,1.862,-34),p(tower.x,5.62,1.44),31,p(tower.x+.08,1.244,-27),p(tower.x,5.382,1.44),27),
          take(p(tower.x+1.34,3.32,-56),p(tower.x,12.9,12),45,p(tower.x+1.31,6.41,-53),p(tower.x,18.2,21),44))],
    ],()=>{
      c.spawn(estuary,tower)
      c.sound('wind')
    })
    c.hint('Dive under the branches. The wind is weaker just above the water.')
  },
  blocked(c,x,y,z,r){
    return c.local.gorge.blocked(x,y,z,r)
  },
  action(c,key){
    if(key==='main' && c.local.lost)recover(c)
  },
  update(c,dt,input){
    const s=c.local,g=c.g
    if(!s.flying && (input.lift || input.thrust)){
      s.takeoff=c.t
      s.flying=true
    }
    if(!s.flying)return
    const exposure=smoothstep(c.t-s.takeoff,0,1.3)
    const gust=squall(c.time)
    const gusting=gust>.72
    if(gusting && !s.gusting)c.sound('wind')
    s.gusting=gusting
    const banked=g.z>-76 && g.z<-62 && abs(g.x-bank.x)<28 && g.y<3
    const lee=banked || g.z>-24 && g.z<6 && abs(g.x-bank.x)<18 && g.y<3.5
    const low=s.across?1.24:1.8
    const high=smoothstep(g.y,low,low+1.33)
    const wind=(lee||c.perched)?0:exposure*(.14+.86*high)
    // The wind carries the bird even in a hover. Test the displacement
    // against the same stone steps and tree trunks as manual flight.
    if(wind){
      const x=g.x+dt*wind*sin(1.31*c.time)*(2.6+2.8*gust)
      const z=g.z-dt*wind*(1.7+3.7*gust)
      const y=max(g.y,c.height(x,z)+.095)
      if(!c.gardens.blocked(x,y,z) && !s.gorge.blocked(x,y,z)){g.x=x;g.y=y;g.z=z}
    }
    if(s.gorge.hit()){
      recover(c)
      c.toast('A branch caught my wing. Quick, under the next one!')
      return
    }
    const soak=wind*(.17+.22*gust+(input.boost?.12:0))
    s.wet=clamp(s.wet+dt*(soak-(1-wind)*.47),0,1)
    c.progress(1-s.wet)
    if(s.wet>=1)return recover(c)
    if(!s.across && banked){
      s.across=true
      c.toast('A dry strip of stone. I can rest here.')
    }
    s.lost=abs(g.x-bank.x)>22 || g.z<-105 || g.z>5
    c.prompt(s.lost?'Try the crossing again':'')
    if(s.lost)c.hint('I’ve lost sight of the lamps. I can turn back to the river.')
    else if(s.wet>.6)c.hint('My wings are soaked. Drop into the calmer air to recover.')
    else if((g.z>-84 && g.z<-62 || g.z>-29) && g.y<1.42)c.hint('Stone steps ahead. Rise just above the bank.')
    else if(banked)c.hint('Catch your breath. Stay close to the lotuses on the far side.')
    else if(high>.42)c.hint('Dive below the gusts. Skimming the water gives my wings a rest.')
    else c.hint('Keep low across the water. Lift over the steps beneath the tower.')
    if(g.z>-16 && g.z<8 && abs(g.x-tower.x)<17 && g.y<6){
      c.sound('bell',tower)
      c.next()
    }
  },
  draw(c,dt){
    const gust=squall(c.time)
    c.storm=.69+.3*gust
    if(c.line){
      const u=c.line.index?1:c.elapsed/c.line.seconds
      const shove=ease(u,.535,.724)*(1-ease(u,.69,.97))
      c.storm*=.34+.66*ease(u,.36,.61)
      Object.assign(c.g,{x:estuary.x+.091*shove,y:estuary.y-.14*shove,z:estuary.z-.132*shove,
        bank:-.83*shove,pitch:.43*shove})
    }
    c.local.lamps(c.time)
    c.local.leaves(c,dt,sin(1.31*c.time+.33)*(.57+.6*gust),gust)
  },
}

export const scenes={10:lake,11:monsoon,12:court,13:answer}
