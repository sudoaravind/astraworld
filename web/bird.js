import * as T from './vendor/three.js'
import { modelLoader } from './models.mjs'

import { tintMaterial, zones } from './pigments.js'
import { rigBill } from './story/plumage.mjs'

function displayPaint(shader) {
  // A feather can cover just one MSAA sample. Interpolate its pigment
  // inside the triangle so a narrow stroke can't extrapolate to a bright speck.
  const pigment = `#ifdef USE_COLOR_ALPHA
    centroid varying vec4 vColor;
  #elif defined(USE_COLOR)
    centroid varying vec3 vColor;
  #endif`
  shader.vertexShader = shader.vertexShader.replace('#include <color_pars_vertex>', pigment)
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <color_pars_fragment>', pigment)
    // The reflected bird and the canvas both use display-space paint.
    .replace('#include <colorspace_fragment>', 'gl_FragColor = sRGBTransferOETF(gl_FragColor);')
}

// Work on the painted barbs before skinning and the dry-brush texture.
// Ease out the native hues as the player moves away from the palette key.
function featherPaint(shader, strokes) {
  displayPaint(shader)
  shader.vertexShader = 'uniform vec3 diffuse;\n' + shader.vertexShader
    .replace('#include <color_vertex>', `#include <color_vertex>
      #ifdef USE_SKINNING
        vec3 pigment = vColor.rgb;
        ${strokes}
        vec3 tint = diffuse - vec3(1.);
        vColor.rgb = mix(pigment, vColor.rgb, smoothstep(0., .36, dot(tint,tint)));
      #endif`)
}

function crownLight(shader) {
  // The same turquoise paint outlines the gold petals on each primary.
  // Reserve the brightest, warmest stroke for the swept crest.
  featherPaint(shader, `
    float cap = smoothstep(.010,.016,position.y);
    float barb = smoothstep(.038,.31,pigment.g);
    float ridge = smoothstep(.42,.96,dot(normal,vec3(.44,.84,-.32)));
    pigment *= vec3(.55,1.12,1.42);
    pigment += vec3(.006,.119,.123)*barb*(.42+.58*ridge);
    pigment += vec3(.008,.107,.144)*cap*ridge;
    pigment += vec3(.49,.27,.058)*cap*smoothstep(.023,.030,position.y)*(.26+.74*barb);
  `)
}

// The large areas of light are painted onto the bird. A second, much
// narrower highlight travels over raised feathers when the wings tilt.
function wingLight(material) {
  material.onBeforeCompile = shader => {
    // Sweep copper across the coverts, then pick up the raised edges
    // again near the tips. Leave the gaps between quills in blue shade.
    featherPaint(shader, `
      float span = abs(position.x) - .65*position.z;
      float fan = smoothstep(.011,.025,span);
      float edge = smoothstep(.034,.139,pigment.g);
      float vane = smoothstep(.23,.63,abs(normal.z));
      float copper = 1. - smoothstep(.003,.013,abs(span-.032));
      float gold = smoothstep(.041,.058,span);
      pigment += vec3(.002,.024,.063)*fan*(1.-edge);
      pigment += vec3(.46,.145,.019)*copper*edge*(.31+.69*vane);
      pigment += vec3(.62,.302,.081)*gold*edge*(.20+.80*vane);
    `)
    const glint = 'centroid varying vec3 vSun; centroid varying float vFan;\n'
    // Use the normals of the bent feathers. Three already computes them
    // for skinned wings, but skips them for the unlit tail feathers.
    shader.vertexShader = glint + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFan = abs(position.x);')
      .replace('#include <project_vertex>', `#include <project_vertex>
        #if !defined(USE_SKINNING) && !defined(USE_ENVMAP)
          #include <beginnormal_vertex>
          #include <morphnormal_vertex>
        #endif
        vSun = normalize(mat3(modelMatrix)*objectNormal);`)
    shader.fragmentShader = glint + shader.fragmentShader
      .replace('#include <opaque_fragment>', `
        float light = dot(normalize(vSun), normalize(vec3(.31,.50,.94)));
        float tip = smoothstep(.012,.049,vFan);
        float fleck = smoothstep(.033,.154,outgoingLight.g);
        outgoingLight += vec3(.017,.042,.038)*(.18+.82*smoothstep(.12,.86,light))*(.07+.93*fleck);
        outgoingLight += vec3(.026,.043,.036)*tip*fleck;
        outgoingLight += vec3(.45,.195,.041)*smoothstep(.81,.976,light)*tip*fleck;
        #include <opaque_fragment>`)
  }
}

// Follow the pollen's prevailing direction, with broad gusts moving through
// world space. The whole plumage shares one response, with a delay at the tail.
function featherWind(mesh) {
  const shapes = []
  mesh.traverse(part => {
    const keys = part.morphTargetDictionary
    if (keys?.Updraft === undefined) return
    const rectrix = part.name.match(/^Tail_feather_(\d+)/)
    const lag = rectrix ? Math.abs(Number(rectrix[1]) - 5) * .15 : 0
    shapes.push({keys, values:part.morphTargetInfluences, plumage:part.isSkinnedMesh, lag})
  })
  const {sin,cos} = Math
  const clamp = x => Math.max(-1, Math.min(1,x))
  const {damp} = T.MathUtils
  let side=0, lift=0, tailSide=0, tailLift=0, ripple=0
  return (game,dt,time,cycle,glide,editing,contact) => {
    const {heading,x,z,y,speed,climb,bank,yawSpeed} = game
    const swell = time*3.7 - x*.42 + z*.21 + .1*y
    const eddy = time*6.1 + x*.25 + z*.35
    const gust = .61 + .34*sin(swell) + .16*sin(eddy)
    const wx = gust + .36*sin(eddy*.47), wz = -.51*gust + .32*cos(swell*.68)
    const across = wx*cos(heading) + wz*sin(heading) + .52*bank - .17*yawSpeed
    const draft = .52*sin(swell) + .29*cos(eddy) - .2*climb
    const wingbeat = sin(cycle*10*Math.PI)*(1-glide)*(1-contact)
    if (dt>0) {
      ripple += dt*(13 + Math.abs(speed)*1.8 + 2*gust)
      side = damp(side,clamp(across),9,dt)
      lift = damp(lift,clamp(draft),13,dt)
      tailSide = damp(tailSide,side,7,dt)
      tailLift = damp(tailLift,lift,6,dt)
    }
    for (const {keys,values,plumage,lag} of shapes) {
      let up, cross
      if (plumage) {
        up = .74*lift + .42*wingbeat + .13*sin(ripple)
        cross = .74*side + .18*cos(eddy)
      } else {
        up = tailLift + .28*sin(ripple*.71-lag) - .16*wingbeat
        cross = tailSide + .22*sin(eddy-lag)
      }
      const exposure = editing ? 0 : 1 - contact*(plumage ? .93 : .75)
      values[keys.Updraft] = exposure * clamp(up)
      values[keys.Crosswind] = exposure * clamp(cross)
    }
    // The wrists descend on frames 1–5 of each 12-frame stroke.
    return Math.max(0,wingbeat)
  }
}

export async function makeBird(scene,low=false) {
  const gltf = await modelLoader(low).loadAsync('./models/sunbird.glb')
  return rigBird(scene, gltf)
}

export function rigBird(scene, gltf) {
  const mesh = gltf.scene
  const wind = featherWind(mesh)
  const player = new T.Group()
  scene.add(player)
  player.add(mesh)
  const colors = new Map(zones.map(key => [key, new Set()]))
  const mixer = new T.AnimationMixer(mesh)
  const nodes = new Map()
  const clip = gltf.animations[0]
  const flight = mixer.clipAction(clip).play()
  // Sample the spread-wing glide before adding the landing and leap tracks.
  mixer.setTime(1.97)
  const wings = [], tail = []
  mesh.traverse(o => {
    nodes.set(o.name, o)
    if (o.isBone && /^(Humerus|Wrist)_/.test(o.name)) wings.push([o, o.quaternion.clone()])
    if (o.name.startsWith('Rectrix')) tail.push(o)
    if (!o.isMesh) return
    o.frustumCulled = false
    if (o.isSkinnedMesh) o.bindMode = 'detached'
    const m = o.material
    if (m.userData.pigment) {
      m.toneMapped = false
      m.map.anisotropy = 4
    }
    if (m.name === 'Flight') wingLight(m)
    else if (m.name === 'Crown') m.onBeforeCompile = crownLight
    else m.onBeforeCompile = displayPaint
    colors.get(m.name)?.add(m)
  })
  // The 8 cm bird can be hundreds of metres from the map origin. Keep
  // bone matrices in rig space so the GPU never has to subtract two large
  // positions to resolve a feather. The mesh still follows the player.
  const chest = nodes.get('Chest')
  const rigSpace = new T.Group()
  rigSpace.matrixWorldAutoUpdate = false
  chest.parent.add(rigSpace)
  rigSpace.add(chest)
  const eyes = [nodes.get('Eye_L'),nodes.get('Eye_R')]
  const head = eyes[0].parent
  const bill = rigBill(head, displayPaint)
  const neck = nodes.get('Skull')
  const fan = tail[0].parent
  mixer.setTime(207/60)
  const toes = mesh.worldToLocal(nodes.get('Grasp').getWorldPosition(new T.Vector3()))
  toes.x = 0
  const land = mixer.clipAction(clip.clone()).play()
  const leap = mixer.clipAction(clip.clone()).play()
  // Borrow the stacked feathers from the perch, keeping legs retracted.
  // The flying tuck has its own shoulder and wrist motion below.
  const tuckClip=clip.clone()
  tuckClip.tracks=tuckClip.tracks.filter(track=>track.name.startsWith('Plumage'))
  const tucked=mixer.clipAction(tuckClip).play()
  tucked.time=207/60
  const tuckAngles = new T.Euler(0,0,0,'ZYX')
  const wingLift = new T.Quaternion(), wingAxis = new T.Vector3(0,1,0)
  // Restore the sampled pose first. Three skips writes on unchanged tracks,
  // including when the game is paused or the color editor is open.
  const pose = [...wings.map(([bone]) => bone), ...tail, head, neck, fan]
    .map(part => [part, part.quaternion.clone()])
  const { smoothstep, damp } = T.MathUtils
  let cycle = 0, glide = 0, glance = 0, tilt = 0, nod = 0, wag = 0
  let idle = 0, speed = 0, brake = 0, tuckedBody = 0
  let settled, launching = false, laden = 0

  function update(game, dt, editing, f) {
    const time = game.ticks / 60
    const forward = Math.min(1, Math.max(0, game.speed / 4.8))
    const manual = f?.step<0 && !f.gliding && !f.perched && !editing
    const tuck = manual ? game.fold ?? 0 : 0
    const closed = smoothstep(tuck,.32,1)
    // Keep the tail in view as the wings reopen and the dive steepens.
    tuckedBody = manual ? damp(tuckedBody, tuck, tuck > tuckedBody ? 18 : 7, dt) : 0
    const stroke = manual && game.stroke>0
    const effort = Math.max(0, game.climb) / 2.55
    const beating = manual ? Math.min(1,effort) : effort
    const cruise = smoothstep(forward, .54, .93) * (1 - effort)
    const soar = smoothstep(Math.sin(time * 3.3), -.2, .28)
    const target = stroke ? 0 : manual && (game.soaring || game.flare) ? 1 :
      Math.max(smoothstep(-game.climb, .85, 2.4), cruise * (.08 + .9 * soar))
    glide = damp(glide, Math.max(tuck,target), 9, dt)
    cycle = (cycle + dt * (.79 + (stroke ? .48 : 0) + .2 * forward + .26 * beating - .16 * glide)) % 1
    // Blend into touchdown at frame 190, fold through 207, then crouch and
    // spring on 287–310. Reverse an interrupted move along the same path.
    const perch = !!f?.perched
    settled ??= perch ? 1 : 0
    if (settled === 0) launching = false
    if (settled === 1) launching = true
    settled = T.MathUtils.clamp(settled + dt * (perch ? 1 : -1) * 60 / (launching ? 23 : 28), 0, 1)
    const contact = editing ? 0 : smoothstep(settled, 0, launching ? .5 : .39)
    const push = launching ? 1 - smoothstep(settled,.84,1) : 0
    flight.time = editing ? 0 : cycle
    flight.weight = (1-contact)*(1-closed)
    tucked.weight=closed*(1-contact)
    land.time = (launching ? 207 : Math.max(190,179 + settled*28)) / 60
    land.weight = contact * (1-push)
    leap.time = (310 - settled*23) / 60
    leap.weight = contact * push
    for (const [part, base] of pose) part.quaternion.copy(base)
    mixer.update(0)
    for (const [part, base] of pose) base.copy(part.quaternion)
    player.position.set(game.x, game.y, game.z)
    const downstroke = wind(game,dt,time,cycle,glide,editing,Math.max(contact,tuck))
    const song = bill(editing ? null : f?.carry, editing ? 999 : f?.callAge ?? 999, time, f?.speech)
    if (editing) {
      for (const eye of eyes) eye.scale.y = 1
      mesh.position.set(0,0,0)
      mesh.rotation.x = 0
      player.rotation.set(0, -game.heading, 0)
      return 0
    }

    // The studio branch has open air below it. On stone the primaries
    // need a little extra lift as the elbow opens in the half-fold.
    const lift = launching
      ? .45 * smoothstep(settled,.51,.65) * (1-smoothstep(settled,.67,.87))
      : .32 * smoothstep(settled,.49,.61) * (1-smoothstep(settled,.66,.76))
    // Lead with the wrists, sweep the arms back and only then stack
    // the primaries. Use the same arc in reverse on a short tap.
    const bend = smoothstep(tuck,0,.45)
    const sweep = smoothstep(tuck,.08,1)
    for (const [bone, spread] of wings) {
      bone.quaternion.slerp(spread, glide*flight.weight)
      if (tuck) {
        const side = Math.sign(bone.position.x)
        if (bone.parent === chest) {
          tuckAngles.set(-.14-.46*sweep, -side*(.12-.20*sweep), side*(.39+.95*sweep))
        } else {
          tuckAngles.set(-.08*(1-sweep), side*.12*(1-sweep), side*(.6-.32*sweep))
        }
        bone.quaternion.slerp(wingLift.setFromEuler(tuckAngles),bend)
      }
      if (lift && bone.parent === chest)
        bone.quaternion.premultiply(wingLift.setFromAxisAngle(wingAxis,-Math.sign(bone.position.x)*lift))
    }
    // Look around while hovering or perched. The eyes lead
    // the head tilt, and the tail settles a moment later.
    const rest = 1 - smoothstep(Math.hypot(game.speed, game.climb, game.yawSpeed), .12, 1.55)
    if (dt > 0) idle = rest > .1 ? (idle + dt) % 9.4 : 0
    const look = (a,b,c,d) => smoothstep(idle,a,b) * (1-smoothstep(idle,c,d))
    const left = look(.65,.79,1.58,1.81)
    const right = look(3.78,3.92,4.67,4.86)
    const listen = look(.88,1.06,1.51,1.77) - .81 * look(4.04,4.18,4.55,4.83)
    const dip = look(1.28,1.38,1.42,1.59) + look(6.73,6.87,7.16,7.33)
    const flick = look(.93,1.06,1.09,1.38) + look(4.43,4.56,4.6,4.83) + look(7.08,7.17,7.19,7.51)
    // The two birds keep their eyes on a shared flower or a taut
    // thread. A large idle glance would twist the bill out of its grip.
    const attention = f?.carry==='silk'?.09:1
    const looking = rest * smoothstep(f?.callAge ?? 999,.91,1.39)*attention
    glance = damp(glance, looking * (.96*left - .86*right + .1*Math.sin(time*2)) - game.yawSpeed*.15, 19, dt)
    tilt = damp(tilt, rest * .32 * listen*attention, 18, dt)
    nod = damp(nod, rest * (.27*dip - .09*(left+right))*attention, 21, dt)
    wag = damp(wag, rest * flick, 22, dt)
    laden = damp(laden, f?.carry ? 1 : 0, 18, dt)

    // Blink independently of the wingbeat to avoid a mechanical loop.
    const close = phase => smoothstep(phase,0,.042)*(1-smoothstep(phase,.07,.14))
    const blink = Math.max(close(time%4.93-3.12), rest*close(idle-1.29),
      rest*close(idle-1.46), rest*close(idle-4.47))
    for (const eye of eyes) eye.scale.y = 1 - .95*blink

    // A brief flare on deceleration, even before the player backs up.
    speed = damp(speed, forward, 4, dt)
    brake = damp(brake, Math.max(0, speed-forward)*2.9, 12, dt)
    const flare = Math.min(1, Math.abs(game.bank) + Math.max(0,-game.speed)*.42 + brake + wag*.68)
    for (let i=0; i<tail.length; i++) tail[i].rotateY((4-i)*(.017+.065*flare-.04*tuckedBody))
    fan.rotateX(-.1*tuckedBody + .31*wag - .2*brake*(1-contact) + .21*contact + .09*song)
    fan.rotateY(-.11*glance + .22*game.bank)

    // Rock around the grip with each breath. The perch is 3 cm below
    // the site centre, with the curved tips wrapping over its edge.
    const streamline = forward * (.33 - .14*tuckedBody) * (1-contact)
    const balance = contact * (.25 + .017*Math.sin(5.4*time) - .034*song)
    mesh.rotation.x = streamline + balance
    mesh.position.copy(toes).applyQuaternion(mesh.quaternion)
    mesh.position.y += .02885
    mesh.position.multiplyScalar(-contact)
    head.rotateY(glance*(1-.65*laden) + .23*song)
    head.rotateX(-streamline*.88 - balance + nod - .34*song)
    head.rotateZ(-game.bank*.62 + tilt*(1-.72*laden))
    // glTF converts object rotations to Y up. Inside the armature the
    // skull is still relative to the Blender chest bone, whose up is Z.
    const q = head.quaternion
    neck.quaternion.set(q.x,-q.z,q.y,q.w)
    player.rotation.set(-game.pitch*(.85-.4*tuckedBody)*(1-contact), -game.heading, game.bank*(1-contact), 'YXZ')
    return downstroke
  }

  return {
    player, update, clip,
    paint(values) {
      zones.forEach((key, i) => colors.get(key).forEach(m => tintMaterial(m, values[i])))
    },
  }
}
