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

export function makeCinema({camera,scene,bird,gardens,sites}) {
  const saved = {position:vec(), rotation:new T.Quaternion()}
  const last = {position:vec(), rotation:new T.Quaternion()}
  let active = false, memory, birdVisible

  function update(f) {
    const cut = f.cinematic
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
    function frame(focus,offset,fov,room=1,shift=0) {
      const landscape = offset.length()>15 && (id==='fall' || id==='valley')
      const eye = unobstructed(gardens,f.water,focus,offset,landscape)
      const span = Math.tan(fov*PI/360)
      camera.fov = 360/PI*Math.atan(span*max(1,room/camera.aspect))
      camera.position.copy(focus).add(eye)
      if (shift) focus.addScaledVector(vec(eye.z,0,-eye.x).normalize(),
        2*span*eye.length()*shift)
      camera.lookAt(focus)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      last.position.copy(camera.position)
      last.rotation.copy(camera.quaternion)
    }

    function portrait(name,site,angle,u,lift=.19,side=.1) {
      const face = actor(name,site,1.43)
      frame(face,orbit(angle+.21*u,1.76-.46*u,lift),35,.85,side)
    }

    switch (id) {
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
        if (!memory) memory = makeMemory(scene,f.actors?.Mullai)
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
        if (t<1.55) {
          const u = ease(0,1.7)
          frame(point(pip,-.024),orbit(end ? 3.1+.14*u : -1.98+.16*u,.33-.055*u,.13-.02*u),39,1,-.055)
        } else if (!end || t<4.5) {
          const u = ease(1.5,end?4.55:5)
          frame(mullai,orbit(bearing(mullai,perch)+.46+.055*u,.864-.074*u,.145),41,.9,-.065)
        } else {
          const u = ease(4.4)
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
          const u = ease(1.65)
          // The river forks around the dry garden. Keep the distant village
          // above the pond as the camera rises over the palace roof.
          frame(vec(11+11*u,2,11-23*u),vec(-21-17*u,52+24*u,73-14*u),58,1.25)
        }
        break
      }
      case 'bell': {
        const dev = actor('Dev',sites.steps,0)
        if (t<2.1) {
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
        if (t<2.43) {
          const u = ease(0,2.55)
          frame(ravi.lerp(sites.field,.14-.115*u),vec(4.25+1.6*u,4.2-1.75*u,-8.2+2*u),42,1.18)
        } else {
          portrait('Ravi',sites.ridge,bearing(ravi,pip)-.53,ease(2.3),.26)
        }
        break
      }
      case 'rescue': {
        const pair = actor('Balu',sites.landing,1).lerp(actor('Asha',sites.landing,1),.5)
        const u = ease()
        const distance = pair.distanceTo(boat())
        frame(pair,vec(-2.6+.9*u,1.6-1.18*u,4.6-2.32*u)
          .multiplyScalar(max(1,distance*.35)),39,1.3,.05)
        break
      }
      case 'launch': {
        if (t<2.4) {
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
          const u = ease(6.2)
          frame(boat(),vec(-6.75+.21*u,3.25-1.79*u,-1.85-.66*u),44,1.51)
        }
        break
      }
      case 'fall': {
        if (t<4.45) {
          const u = ease(1,3.63)
          frame(point(sites.nest,1.2-3.5*u).add(vec(-2.1-2*u,0,-4.5*u)),vec(17+3*u,7+5*u,16-3*u),49,1.2)
        } else {
          const u = ease(4.25)
          frame(point(pip,-.014),orbit(bearing(sites.nest,pip)-.88+.44*u,.29-.073*u,.13-.028*u),38,1,.1)
        }
        break
      }
    }
  }
  return {update}
}
