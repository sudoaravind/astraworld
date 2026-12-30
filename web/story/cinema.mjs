import * as T from '../vendor/three.js'
import { makeMemory } from './cinema-memory.mjs'

const { sin, cos, atan2, PI, max, min } = Math
const { smoothstep } = T.MathUtils
const vec = (x,y,z) => new T.Vector3(x,y,z)
const up = vec(0,1,0)
const point = (p,dy=0) => vec(p.x,p.y+dy,p.z)
const orbit = (angle,distance,lift) => vec(sin(angle)*distance,lift,cos(angle)*distance)
const bearing = (from,to) => atan2(to.x-from.x,to.z-from.z)

// Trace the sight line through the scenery. The gardens' triangle
// index includes bridges, trunks, temple roofs and village walls.
function clear(gardens, water, focus, offset, landscape) {
  const length = offset.length()
  const radius = min(.15,.068*length)
  const steps = min(120,Math.ceil(length/(1.65*radius)))
  // Wide shots often centre on the crown or the terrain itself. Only
  // obstructions in the foreground should move a landscape camera.
  const stop = landscape ? steps*.38 : 0
  for (let i=steps; i>stop; i--) {
    const k = i/steps
    const x=focus.x+k*offset.x, y=focus.y+k*offset.y, z=focus.z+k*offset.z
    if (y>23) continue
    if (y<max(gardens.height(x,z),water?.(x,z) ?? 0)+radius ||
        gardens.blocked(x,y,z,radius)) return false
  }
  return true
}

function unobstructed(gardens,water,focus,offset,landscape) {
  if (clear(gardens,water,focus,offset,landscape)) return offset
  // First look round either shoulder. If the aisle is very narrow, come
  // closer on the original axis or crane over the wall.
  for (const angle of [.53,-.53,1.12,-1.12,PI]) {
    const alternative = offset.clone().applyAxisAngle(up,angle)
    if (clear(gardens,water,focus,alternative,landscape)) return alternative
  }
  const alternative = offset.clone()
  for (const scale of [.72,.46,.24]) {
    alternative.copy(offset).multiplyScalar(scale)
    if (clear(gardens,water,focus,alternative,landscape)) return alternative
    alternative.y += offset.length()*.82
    if (clear(gardens,water,focus,alternative,landscape)) return alternative
  }
  return alternative
}

// The flight camera installs one shared pair of uniforms after the story
// loads and resets the width each frame. Borrow them only during a cut.
function foreground(scene) {
  let uniforms
  return (focus,width) => {
    if (!uniforms) scene?.getObjectByName('Planting and streams')?.traverse(node=>{
      const u=node.material?.uniforms
      if (u?.shotWidth && u.shotFocus) uniforms=u
    })
    if (uniforms) {
      uniforms.shotFocus.value.copy(focus)
      uniforms.shotWidth.value=width
    }
  }
}

// Use marks in metres above the actor's feet. A replacement actor can
// supply its own posed eye height without exposing its skeleton.
function eyes(root,name,cut) {
  const child=name==='Kayal' || name==='Ilango'
  const seated=child ? cut.id==='launch' || cut.id==='bank' || cut.id==='brace' ||
    cut.id==='gate' && cut.t<10 :
    (name==='Asha' || name==='Balu') && (cut.id==='channel' || cut.id==='rescue' && cut.t<2.32)
  const low=seated || name==='Dev' && cut.id==='bell' && cut.t<.55 ||
    name==='Ravi' && cut.id==='crossing' && (cut.t<2.5 || cut.t>=6.69)
  const height=child ? low ? .74 : 1.01 : low ? 1.04 : 1.43
  return point(root.position,root.userData?.eyeHeight ?? height)
}

// The scenery index doesn't include the cast. Reject a view through
// someone else's head or shoulders, including a listener in the foreground.
function inTheWay(eye,face,other) {
  const dx=eye.x-face.x, dz=eye.z-face.z
  const k=((other.x-face.x)*dx+(other.z-face.z)*dz)/(dx*dx+dz*dz)
  if (k<=0 || k>1 || face.y+(eye.y-face.y)*k>other.y+.32) return false
  return Math.hypot(face.x+k*dx-other.x,face.z+k*dz-other.z)<.36
}

// Choose a side of the conversation. Stay on that side for the reply.
// Let the original inserts play under thoughts, memories and offscreen lines.
function setup(f,sites) {
  const {id,t}=f.cinematic, {speaker}=f.dialogue
  const root=f.actors?.[speaker]
  if (!root?.visible) return
  const single=(angle,lift=.13,shift=.09)=>({angle,lift,shift})
  const pair=(angle,listener,lift=.2)=>({angle,listener,lift,shift:0})
  const sibling=speaker==='Kayal'?'Ilango':'Kayal'
  const facing=root.rotation.y
  switch (id) {
    case 'opening':
      if (speaker==='Mullai') return single(facing-.44,.4)
      if (root.position.distanceToSquared(sites.mullai)<36) return pair(-.9,sibling,.44)
      break
    case 'reply': return single(bearing(root.position,sites.nest)-.49,.55)
    case 'duet':
      if (t<4.65) return pair(-.9,sibling,.52)
      return speaker==='Ravi' ? pair(2.01,'Kayal',.33) : pair(1.04,'Ravi',.28)
    case 'valley':
      if (t>8) return single(facing+.42,.21,-.08)
      break
    case 'bell': return t<1 ? single(2.42,.4) : single(1.72)
    case 'workers': return single(facing-.48,.18)
    case 'channel':
      if (speaker==='Balu') return pair(facing-.23,'Asha')
      return single(facing-.76,.34)
    case 'rescue':
      if (t<5.55) return speaker==='Asha' ? pair(.48,'Balu',.36) : pair(-.42,'Asha')
      return pair(-2.96,sibling,.26)
    case 'launch':
    case 'bank':
    case 'brace':
    case 'gate':
    case 'crossing':
      if (speaker==='Tara') return single(facing-.55,.24)
      if (id==='crossing') return speaker==='Ravi' ? pair(1.73,'Ilango',.56) :
        pair(speaker==='Kayal' ? -.98 : 1.02,'Ravi',.32)
      if (speaker==='Kayal') return pair(facing+.15,'Ilango',.32)
      if (id==='gate' && t<6) return single(speaker==='Dev' ? .04 : 2.74,.2)
      return single(facing-.4,.23)
    case 'fall':
      // Keep the tree, the broken oar and the basket in their inserts.
      if (speaker==='Ravi') return single(facing-.42)
      if (t>6 && t<7.35) return single(facing+.49,.16,-.08)
      break
    case 'ending': return pair(2.52,'Kayal',.26)
  }
}

// Select the track once per line. Check both ends before pushing in so a
// passing branch or a small change in a pose cannot flip the camera mid-word.
function conversation(f,sites,gardens) {
  const shot=setup(f,sites)
  if (!shot) return
  const {speaker}=f.dialogue
  const faces={}
  for (const [name,root] of Object.entries(f.actors)) {
    if (root.visible) faces[name]=eyes(root,name,f.cinematic)
  }
  const face=faces[speaker], listener=faces[shot.listener]
  const cast=Object.values(faces)
  function visible(eye,p) {
    return !cast.some(other=>other!==p && inTheWay(eye,p,other)) &&
      clear(gardens,f.water,p,eye.clone().sub(p),false)
  }
  function compose(other) {
    const span=other ? face.distanceTo(other) : 0
    const middle=other ? face.clone().lerp(other,.43) : face
    const distance=other ? max(1.96,1.08+span*1.34,1.46+Math.abs(face.y-other.y)*2.45) : 1.65
    for (const turn of [0,.4,-.4,.83,-.83,1.25,-1.25]) {
      const track=u=>orbit(shot.angle+turn+.085*u,distance*(1.08-.08*u),shot.lift+.04*(1-u))
      const clearAt=u=>{
        const eye=track(u).add(middle)
        return visible(eye,face) && (!other || visible(eye,other))
      }
      if (clearAt(0) && clearAt(1)) return {middle,track,span,shift:other?0:shot.shift}
    }
  }
  if (listener && face.distanceTo(listener)<2.25) {
    const both=compose(listener)
    if (both) return both
  }
  return compose()
}

export function makeCinema({camera,scene,bird,gardens,sites}) {
  const saved = {position:vec(), rotation:new T.Quaternion()}
  const last = {position:vec(), rotation:new T.Quaternion()}
  const openView = foreground(scene)
  let active = false, memory, birdVisible, line, shot

  function update(f) {
    const cut = f.cinematic || (f.deciding ? {id:'decision',t:0,duration:1} : null)
    if (!cut || !f.dialogue) line=shot=null
    const overhead=cut?.id==='channel' || cut?.escort
    if(overhead && !saved.scale){
      saved.scale=bird.player.scale.clone()
      bird.player.scale.multiplyScalar(5)
    }else if(!overhead && saved.scale){
      bird.player.scale.copy(saved.scale)
      saved.scale=null
    }
    if (cut?.id!=='memory' && memory?.group.visible) {
      memory.group.visible = false
      bird.player.visible = birdVisible
    }
    if (!cut) {
      if (!active) return
      // The chase camera is normally already in place on this frame.
      if (camera.position.equals(last.position) && camera.quaternion.equals(last.rotation)) {
        camera.position.copy(saved.position)
        camera.quaternion.copy(saved.rotation)
        camera.updateMatrixWorld()
      }
      camera.fov = saved.fov
      camera.updateProjectionMatrix()
      active = false
      return
    }
    if (!active) {
      saved.position.copy(camera.position)
      saved.rotation.copy(camera.quaternion)
      saved.fov = camera.fov
      active = true
    }
    const {id,t,duration} = cut
    const ease = (start=0,end=duration) => smoothstep(t,start,end)
    const pip = bird.player.position
    const actor = (name,site,dy) => point(f.actors?.[name]?.position ?? site,dy)
    const boat = () => point(f.boat?.root.position ?? sites.launch,.65)

    // Protect room for horizontal action on narrow displays. The offset is
    // in frame heights, so a close-up can leave space in front of a face.
    function expose(focus,eye,fov,room,shift,tilt=0) {
      const span = Math.tan(fov*PI/360)
      camera.fov = 360/PI*Math.atan(span*max(1,room/camera.aspect))
      camera.position.copy(focus).add(eye)
      if (shift) focus.addScaledVector(vec(eye.z,0,-eye.x).normalize(),
        2*span*eye.length()*shift)
      camera.lookAt(focus)
      if (tilt) camera.rotateX(-Math.atan(Math.tan(camera.fov*PI/360)*tilt))
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      last.position.copy(camera.position)
      last.rotation.copy(camera.quaternion)
    }

    const cue=f.dialogue
    // Ease to a resting composition at reading speed. In manual mode the
    // camera keeps breathing a little, however long the player lingers.
    const drift=cue ? smoothstep(cue.elapsed,0,cue.seconds)+.055*sin(.84*cue.elapsed) : 0
    if (cue && f.cinematic && !cut.waiting && !cut.escort && (id!=='channel'||cut.cleared)) {
      if (line!==cue || !shot && f.actors?.[cue.speaker]?.visible) {
        line=cue
        shot=conversation(f,sites,gardens)
      }
      if (shot && f.actors[cue.speaker].visible) {
        const {middle,track,span,shift}=shot
        openView(middle,.52+.55*span)
        expose(middle.clone(),track(drift),36,span ? 1.18 : .84,shift,.32)
        return
      }
    }

    function frame(focus,offset,fov,room=1,shift=0) {
      const landscape = offset.length()>15 && (id==='fall' || id==='valley')
      if (cue) offset.multiplyScalar(1-.042*drift)
      const eye = unobstructed(gardens,f.water,focus,offset,landscape)
      if (id==='duet' || id==='ending' && t>=1.55 && t<12.5) openView(focus,.9)
      expose(focus,eye,fov,room,shift,cue ? .18 : 0)
    }

    function portrait(name,site,angle,u,lift=.19,side=.1) {
      const face = actor(name,site,1.43)
      frame(face,orbit(angle+.21*u,1.76-.46*u,lift),35,.85,side)
    }

    switch (id) {
      case 'torrent': {
        const u=ease()
        frame(point(sites.falls,-1.7-u),vec(8-u*3,6-u*3,-10),44,1.3)
        break
      }
      case 'duet': {
        const kids=actor('Kayal',sites.mullai,1).lerp(actor('Ilango',sites.mullai,1),.5)
        if(t>=4.65){
          const father=actor('Ravi',sites.mullai,1.46)
          frame(father.lerp(kids,.49),vec(1.27,.54,-2.36),43,1.24)
          break
        }
        const u=ease()
        frame(kids,vec(-1.55+.45*u,1.1-.63*u,-3.7+.7*u),37,1.24)
        break
      }
      case 'brace': {
        frame(boat(),vec(-4.5,1.5,-3+ease()),40,1.36)
        break
      }
      case 'decision': {
        const face=actor('Mullai',sites.berm,1.38)
        frame(face,orbit(bearing(face,pip)+.38,1.85,.27),38,1.01,.08)
        break
      }
      case 'bank': {
        if(t<3)frame(actor('Tara',sites.ferry,1),vec(-3.4+.4*ease(0,3),1,-2.7),41,1.3)
        else if(t<4.5)frame(point(sites.nest),vec(.4,.21,-.46),41,1)
        else if(t<6.5){
          const father=actor('Ravi',sites.ridge,1.41)
          portrait('Ravi',sites.ridge,bearing(father,sites.ferry)-.4,ease(4.5,6.5),.19)
        }else portrait('Mullai',sites.berm,bearing(actor('Mullai',sites.berm,1.43),sites.nest),ease(6.5),.32)
        break
      }
      case 'opening': {
        if (t<2.65) {
          const u = ease(0,2.95)
          frame(point(sites.nest,1.4),vec(13-7*u,14-5*u,30-6*u),43,1.12)
        } else {
          const u = ease(2.45)
          frame(point(pip,.009),orbit(bearing(sites.nest,pip)+.87*(1-u),.23+.046*u,.05+.046*u),42,.93,-.12*(1-u))
        }
        break
      }
      case 'memory': {
        if (!memory) memory = makeMemory(scene)
        if (!memory.group.visible) birdVisible = bird.player.visible
        bird.player.visible = false
        const basket = point(sites.basket)
        memory.update(t,basket)
        if (t<2.45) {
          const u = ease(0,2.6)
          frame(point(basket,.038),vec(-.18+.025*u,.112-.055*u,.13),35,1,.09)
        } else if (t<4.05) {
          const u = ease(2.35,4.2)
          frame(point(basket,.158).add(vec(.1,0,.29)),vec(-.81+.05*u,.115,-.27),41,1.04)
        } else {
          const u = ease(3.95)
          frame(point(basket,.047),vec(-.124-.054*u,.025+.06*u,.09+.02*u),36,1,.09)
        }
        break
      }
      case 'reply':
      case 'ending': {
        // Repeat the two close-ups from the first call at the young tree.
        const end = id==='ending'
        const perch = end ? sites.sapling : sites.nest
        const mullai = actor('Mullai',sites.mullai,1.47)
        if(end && t>=1.55 && t<4.45){
          const kids=actor('Kayal',sites.sapling,1).lerp(actor('Ilango',sites.sapling,1),.5)
          frame(kids,vec(.95,.52,-1.85),43,1.18)
        }else if(end && t>=4.45 && t<9.45){
          const ravi=actor('Ravi',sites.ridge,1.42)
          if(f.salvaged && t<5.95){
            const empty=actor('Ilango',sites.sapling,1.46).add(vec(-.26,0,.73))
            frame(empty.lerp(actor('Ilango',sites.sapling,1),.32),vec(1,.45,-2.35),43,1.22)
          }
          else if(t<7.55 && f.salvaged)frame(ravi,vec(-1.72,.28,-.95),38,1.12)
          else if(t>=6.75){
            const kids=actor('Kayal',sites.sapling,1).lerp(actor('Ilango',sites.sapling,1),.5)
            frame(kids,vec(.95,.52,-1.85),43,1.2)
          }
          else frame(ravi.lerp(actor('Ilango',sites.sapling,.95),.54),vec(1,.45,-2.35),43,1.22)
        }else if (t<1.55) {
          const u = ease(0,1.7)
          frame(point(pip,-.024),orbit(end ? 3.1+.14*u : -1.98+.16*u,.33-.055*u,.13-.02*u),39,1,-.055)
        } else if (!end || t<12.5) {
          portrait('Mullai',sites.mullai,bearing(mullai,perch)-(end?1.14:.6),ease(end?9.45:1.5,end?12.5:5),end ? .18 : .54)
        } else if(t<14.5){
          frame(point(perch,-.04).add(vec(.05,0,.03)),vec(.19,.11,-.31),34,1)
        } else {
          const u = ease(14.5)
          const middle = point(perch,-.36).lerp(mullai,.36)
          frame(middle,vec(-.86-1.2*u,.55+1.33*u,-2.74-3.12*u),39,1.23)
        }
        break
      }
      case 'valley': {
        if(t<1.85) {
          const u = ease(0,2.1)
          frame(point(pip,-.031),vec(-.086+.064*u,.146+.065*u,.31+.065*u),49,1,.12)
        } else {
          if(t>=7){
            frame(point(sites.nest,1).lerp(point(sites.gate),.5),vec(-13,19,21),46,1.2)
            break
          }
          const u = ease(1.65,7)
          // The river forks around the dry garden. Keep the distant village
          // above the pond as the camera rises over the palace roof.
          frame(vec(11+11*u,2,11-23*u),vec(-21-17*u,52+24*u,73-14*u),58,1.25)
        }
        break
      }
      case 'bell': {
        const dev = actor('Dev',sites.steps,0)
        if(t>=6.6){
          frame(point(dev,1.21),orbit(bearing(dev,sites.ferry)-.46,1.86,.2),38,1)
        }else if (t<2.1) {
          const u = ease(0,2.2)
          frame(point(dev,.53+.35*u).add(vec(-.33,0,.24)),vec(2.15+.35*u,.36+.49*u,-.99-.46*u),39,1.32)
        } else {
          const u = ease(2)
          frame(point(sites.dev,-.02).add(vec(0,0,1.41)),vec(2.75+1.15*u,.06+.17*u,-1.14-.41*u),37,1.15)
        }
        break
      }
      case 'workers': {
        const ravi = actor('Ravi',sites.ridge,1.2)
        if(f.relay && t<1.88){
          frame(point(sites.dev,-.02).add(vec(0,0,1.41)),vec(1.45,.14,2.93),37,1.15)
        }else if(t<2.43) {
          const u = ease(0,2.55)
          frame(ravi.lerp(sites.field,.14-.115*u),vec(4.25+1.6*u,4.2-1.75*u,-8.2+2*u),42,1.18)
        } else {
          if(t<3.6)portrait('Ravi',sites.ridge,bearing(ravi,pip)-.53,ease(2.3,3.6),.26)
          else frame(point(ravi,-.24),vec(2.15,1.22,-5.1),44,1.48)
        }
        break
      }
      case 'channel': {
        if(t>=3.25){
          const pair=actor('Balu',sites.jetty,.72).lerp(actor('Asha',sites.jetty,.72),.5)
          frame(pair,vec(-2.65,1.43,-2.33),39,1.28)
          break
        }
        const middle=point(sites.landing,-1).add(vec(-1,0,-4))
        frame(middle,vec(0,18,5),52,1.52)
        break
      }
      case 'rescue': {
        if(t>=5.55){
          const kids=actor('Kayal',sites.cloth,.92).lerp(actor('Ilango',sites.cloth,.92),.5)
          frame(kids,vec(-.8,1.1,-3.2),42,1.24)
          break
        }
        const pair = actor('Balu',sites.landing,1).lerp(actor('Asha',sites.landing,1),.5)
        const u = ease()
        const distance = pair.distanceTo(boat())
        frame(pair,vec(-2.6+.9*u,1.6-1.18*u,4.6-2.32*u)
          .multiplyScalar(max(1,distance*.35)),39,1.3,.05)
        break
      }
      case 'launch': {
        if(t<1.48){
          const tara=actor('Tara',sites.ferry,1.18)
          frame(tara,orbit(f.boat.root.rotation.y+.48,1.86,.25),38,1)
        }else if (t<2.4) {
          const u = ease(0,2.6)
          frame(boat(),vec(4.7-.78*u,1.83-.45*u,3.6+.32*u),41,1.35)
        } else {
          const u = ease(2.25)
          frame(boat().add(vec(-3*u,0,3.2*u)),vec(4.8+5*u,10+9*u,8+4*u),48,1.12)
        }
        break
      }
      case 'gate': {
        if (t<1.65) {
          frame(point(sites.nest,-.04),vec(.16-.09*ease(0,1.65),.16,-.31),33,1)
        } else if (t<3.82) {
          const mullai = actor('Mullai',sites.gate,1.45)
          portrait('Mullai',sites.gate,bearing(mullai,sites.nest)-.42,ease(1.6,3.85),.27)
        } else if (t<6.3) {
          const u = ease(3.76,6.6)
          frame(point(sites.gate,.88),vec(-.06+.24*u,1.6+2.35*u,-3.77-.45*u),57,1.28)
        } else {
          if(t>=14){
            const dev=actor('Dev',sites.gate,1.21)
            frame(dev,orbit(bearing(dev,boat())-.41,1.86,.18),38,1)
            break
          }
          if(t>=12){
            const tara=actor('Tara',sites.ferry,1.18)
            frame(tara,orbit(f.boat.root.rotation.y+.48,1.86,.25),38,1)
            break
          }
          if(t>=10){
            const pair=actor('Kayal',sites.ferry,.8).lerp(actor('Ilango',sites.ferry,.8),.5)
            frame(pair,vec(-3.5,2.1,-3.3),43,1.46)
            break
          }
          if(f.salvaged && t>=7.35){
            const tara=actor('Tara',sites.ferry,.77)
            if(t<8.6)frame(tara,vec(-3.3,1.65,-2.8),41,1.25)
            else frame(tara.add(vec(0,.46,0)),orbit(f.boat.root.rotation.y+.48,1.72,.23),38,1)
            break
          }
          const u = ease(6.2,10)
          frame(boat(),vec(-6.75+.21*u,3.25-1.79*u,-1.85-.66*u),44,1.51)
        }
        break
      }
      case 'crossing': {
        const father=actor('Ravi',sites.ferry,1.06)
        if(cut.escort){
          frame(point(sites.ferry,-1).add(vec(3,0,-7)),vec(0,21,4),54,1.15)
        }else if(t<3.25){
          frame(father.lerp(boat(),.56),vec(-5.4,2.3,-3.3),44,1.45)
        }else{
          const children=actor('Kayal',sites.ferry,.9).lerp(actor('Ilango',sites.ferry,.9),.5)
          const span=father.distanceTo(children)
          frame(father.lerp(children,.5),vec(Math.max(3.4,span*1.16),1.4,1.32),43,1.5)
        }
        break
      }
      case 'fall': {
        if(f.salvaged && t<4.45){
          frame(point(sites.nest,1.4),vec(13,14,30),43,1.12)
        } else if(f.salvaged && t<7.35){
          const crew=actor('Ravi',sites.ridge,.86)
          frame(crew,vec(2.15,1.22,-5.1),44,1.48)
        } else if (t<4.45) {
          const u = ease(1,3.63)
          frame(point(sites.nest,1.2-3.5*u).add(vec(-2.1-2*u,0,-4.5*u)),vec(17+3*u,7+5*u,16-3*u),49,1.2)
        } else if(t<7.35){
          frame(point(sites.nest,1.4),vec(13,14,30),43,1.12)
        } else {
          if(f.salvaged && t>=9.75 && t<12.15){
            const pair=actor('Kayal',sites.sapling,.94).lerp(actor('Ilango',sites.sapling,.94),.5)
            frame(pair.lerp(point(sites.sapling,-1.12),.44),vec(-2.43,1.04,.9),44,1.4)
            break
          }
          if(t>=9.75){
            if(!f.salvaged && t<14.55){
              const hand=actor('Mullai',sites.sapling,.81).add(vec(.2,0,.04))
              frame(hand,vec(1.65,.24,1.18),42,1.22)
              break
            }
            const hand=actor('Mullai',sites.sapling,1.05).lerp(point(sites.sapling),.36)
            frame(hand,vec(.65,.44,-2.25),43,1.2)
            break
          }
          const u = ease(7.35,9.75)
          frame(point(pip,-.014),orbit(bearing(sites.nest,pip)-.88+.44*u,.29-.073*u,.13-.028*u),38,1,.1)
        }
        break
      }
    }
  }
  return {update}
}
