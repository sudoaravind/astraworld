import * as T from '../vendor/three.js'
import { west, north } from '../gardens/plan.mjs'
import { cascadePools } from './sites.mjs'
import { makeLight } from './weather-light.mjs'
import { wisps } from '../mist.mjs'
import { attributes, streaks, splashes, petals, fireflies, spray } from './weather-particles.mjs'

const ease=T.MathUtils.smoothstep
const {sin,max,hypot,floor}=Math
const priorStorm={4:0,6:.18,9:.37,12:.52,15:.76}

export function makeWeather({scene,sites,gardens}) {
  const pond=new T.Vector3(west(813),0,north(567))
  const uniforms={
    clock:{value:0}, storm:{value:0}, gust:{value:0}, rain:{value:0},
    level:{value:0}, light:{value:0}, bloom:{value:0}, dark:{value:0},
    pond:{value:pond}, nest:{value:new T.Vector3().copy(sites.nest)},
    brush:{value:gardens.river?.strokes},
    lowMist:gardens.river?.lowMist ?? {value:new Float32Array(4)},
  }
  const lighting=makeLight(scene,uniforms)
  let state=3820
  const rand=()=>(state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296
  const quad=new T.PlaneGeometry(2,2)

  function batch(name,count,order,[vertex,fragment],geometry=quad,blending=T.NormalBlending){
    const instances=new T.InstancedBufferGeometry().copy(geometry)
    instances.instanceCount=count
    const seeds=Float32Array.from({length:count*4},rand)
    instances.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
    const material=new T.ShaderMaterial({
      uniforms,vertexShader:attributes+vertex,fragmentShader:`
        varying vec2 mark;
        varying float strength;
        uniform float storm;
      `+fragment,
      blending,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
    })
    const mesh=new T.Mesh(instances,material)
    mesh.name=name
    mesh.visible=false
    mesh.frustumCulled=false
    mesh.renderOrder=order
    scene.add(mesh)
    return mesh
  }

  const rain=batch('Crossing rain',5400,408,streaks)
  const wind=batch('Petals and windblown leaves',526,405,petals)
  const impact=new T.BufferGeometry()
  impact.setAttribute('position',new T.Float32BufferAttribute([
    -1,-1,0,1,-1,0,1,1,0,-1,1,0, -1,-1,1,1,-1,1,1,1,1,-1,1,1
  ],3))
  impact.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
  const drops=batch('Rain rings and spray',430,406,splashes,impact)
  const insects=batch('Fireflies',380,407,fireflies,quad,T.AdditiveBlending)

  const sources=[]
  for(const {x,y,z} of cascadePools){
    for(let i=0;i<74;i++)sources.push(x,y,z)
  }
  const ravine=batch('Ravine spray',sources.length/3,404,spray)
  ravine.geometry.setAttribute('source',new T.InstancedBufferAttribute(new Float32Array(sources),3))

  // Bias the drifting patches towards open water and the lowest banks.
  // Draw them before the time-of-day glaze so they catch the same light.
  const lowlands=[]
  for(let u=-160;u<1696;u+=33)for(let v=-160;v<1184;v+=33){
    const x=west(u+33*rand()), z=north(v+33*rand()), y=gardens.height(x,z)
    if(y<.2 || (y<4 && rand()<.45))lowlands.push(x,y,z)
  }
  const mist=batch('River mist',lowlands.length/3,399,wisps)
  mist.geometry.setAttribute('source',new T.InstancedBufferAttribute(new Float32Array(lowlands),3))
  gardens.river?.reflected?.add(mist)

  // Recycle ground contacts outside the fade radius. The flood may be
  // moving even when the camera is stationary, so resample its elevation.
  for(const mesh of [drops,insects]){
    const foot=new T.InstancedBufferAttribute(new Float32Array(mesh.geometry.instanceCount*4),4)
    mesh.geometry.setAttribute('foot',foot.setUsage(T.DynamicDrawUsage))
  }
  function contacts(mesh,view,water,span){
    const {seed,foot}=mesh.geometry.attributes
    for(let i=0;i<foot.count;i++){
      const u=seed.getX(i),v=seed.getY(i)
      const x=(u+floor(view.x/span-u+.5))*span,z=(v+floor(view.z/span-v+.5))*span
      const ground=gardens.height(x,z), surface=water(x,z)
      foot.setXYZW(i,x,max(ground,surface)+.009,z,Number(surface>=ground))
    }
    foot.needsUpdate=true
  }

  function update(f){
    const {step,age,time,view,water}=f
    // A chapter replay can temporarily take the place of free flight.
    const free=f.mode==='free' && step<0 && !f.cinematic
    const hidden=f.aerial || f.editing
    const squall=free && !f.walking ? .46*ease(f.game?.y ?? view.position.y,17,29) : 0
    const eye=view.position
    // Entering a new chapter brings its weather in over a few seconds.
    // The last shower carries through the fall of the old tree.
    const clearing=step===24 ? ease(age,2,7) : Number(step>24)
    // The Third Note carries its weather across the chapter boundary.
    // Only the flood campaign needs the previous numbered step's preset.
    const storm=hidden ? 0 : free ? squall : f.mode==='note' ? f.storm : step===24 ? 1-clearing :
      T.MathUtils.lerp(priorStorm[step] ?? f.storm,f.storm,ease(age,0,2.6))
    const lamps=lighting(free || f.mode==='note' && f.timedLight ? f : null,storm,clearing,hidden)
    gardens.setLamplight(lamps)
    uniforms.clock.value=time
    uniforms.storm.value=storm
    uniforms.gust.value=2.4+1.581*sin(time*.93)+.85*sin(time*2.5)
    uniforms.rain.value=storm*(.89+.11*sin(time*.93))
    uniforms.dark.value=lamps
    uniforms.light.value=lamps

    const near=(site,r)=>hypot(eye.x-site.x,eye.z-site.z)<r
    const opening=step===22 ? ease(age,4,6.7) : Number(step>22)
    uniforms.bloom.value=free ? .66*(1-lamps) : opening*(1-.87*clearing)
    uniforms.level.value=water(pond.x,pond.z)
    rain.visible=storm>.002
    wind.visible=rain.visible || (!hidden && uniforms.bloom.value>0 && (near(pond,128) || (free && near(sites.nest,90))))
    ravine.visible=!hidden && near(sites.falls,90)
    mist.visible=uniforms.lowMist.value[3]>0
    drops.visible=rain.visible && eye.y<max(water(eye.x,eye.z),gardens.height(eye.x,eye.z))+8
    insects.visible=uniforms.light.value>0 && eye.y<gardens.height(eye.x,eye.z)+12
    if(drops.visible)contacts(drops,eye,water,15)
    if(insects.visible)contacts(insects,eye,water,36)
    return uniforms.rain.value
  }
  return {update}
}
