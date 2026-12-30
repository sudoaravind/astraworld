import * as T from '../vendor/three.js'
import {west,north} from '../gardens/plan.mjs'
import {loadWalk} from './walk-model.mjs'

const {cos,sin,atan2,PI}=Math
const {smoothstep,clamp}=T.MathUtils

// Follow the centre of the same winding garden lane painted in sculpt.mjs.
// Arc length keeps the footfall speed independent of curvature.
export function gardenPath(){
  const points=[]
  for(let i=0;i<=96;i++){
    const t=i/96, s=1-t
    const u=629*s**3+3*672*s*s*t+3*584*s*t*t+676*t**3
    const v=449*s**3+3*500*s*s*t+3*535*s*t*t+576*t**3
    points.push(new T.Vector3(west(u),0,north(v)))
  }
  return new T.CatmullRomCurve3(points)
}

export function canWalk(world,x,z,lastY){
  const y=world.height(x,z)
  if(y<=world.water(x,z)+.06 || Math.abs(y-lastY)>.12)return false
  for(const lift of [.29,.83,1.32]){
    if(world.blocked(x,y+lift,z,.29))return false
  }
  return true
}

export function walkPhase(frame,clip){
  const repeat=clip.frames-clip.cycle
  const phase=frame<clip.frames?frame:repeat+(frame-clip.frames)%clip.cycle
  const a=Math.floor(phase)
  return [a,a+1===clip.frames?repeat:a+1,phase-a]
}

// Frames with both soles down in this bake. Finish a step on key release
// to avoid freezing a raised foot. The repeating stride starts at 120.
export function stopFrame(frame,clip){
  const [a,,u]=walkPhase(frame,clip)
  const contact=[0,14,30,45,61,75,89,105,120,135,150].find(n=>n>=a+u)
  return frame+contact-(a+u)
}

function footShadows(scene,body){
  const geom=new T.PlaneGeometry(1.66,1.34,14,12)
  geom.rotateX(-PI/2)
  const feet=[new T.Vector3(),new T.Vector3()]
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1,
    uniforms:{feet:{value:feet}},
    vertexShader:`varying vec2 ground;
      void main(){
        ground=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 ground;
      uniform vec3 feet[2];
      void main(){
        vec2 d=(ground+vec2(-.085,.08))*vec2(2.45,3.2);
        float shade=.45*exp(-dot(d,d));
        for(int i=0;i<2;i++){
          vec2 delta=(ground-feet[i].xz)*vec2(13.,6.3);
          shade+=.68*exp(-dot(delta,delta)-max(feet[i].y,0.)*25.);
        }
        gl_FragColor=vec4(.076,.074,.071,min(.86,shade));
      }`,
  })
  const mesh=new T.Mesh(geom,mat)
  scene.add(mesh)
  const pos=body.geometry.attributes.position
  const v=new T.Vector3()
  const soles=[[],[]]
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(body.matrix)
    if(v.y<.18)soles[Number(v.x>0)].push(i)
  }
  return (group,height)=>{
    mesh.position.copy(group.position)
    mesh.rotation.copy(group.rotation)
    const patch=geom.attributes.position
    const c=cos(group.rotation.y),s=sin(group.rotation.y)
    for(let i=0;i<patch.count;i++){
      const x=patch.getX(i),z=patch.getZ(i)
      patch.setY(i,height(mesh.position.x+c*x+s*z,mesh.position.z-s*x+c*z)-mesh.position.y+.009)
    }
    patch.needsUpdate=true
    for(let j=0;j<2;j++){
      let n=0,low=1
      const foot=feet[j].set(0,0,0)
      for(const i of soles[j]){
        v.fromBufferAttribute(pos,i).applyMatrix4(body.matrix)
        const w=Math.exp(-v.y*55)
        low=Math.min(low,v.y)
        foot.addScaledVector(v,w)
        n+=w
      }
      foot.multiplyScalar(1/n)
      foot.y=low
    }
  }
}

export async function prepareWalk(){
  const model=await loadWalk()
  return context=>startWalk(context,model)
}

function startWalk({scene,camera,game,world,orbit,hud,canvas,resetInput,centerCamera,resetGraphics},model){
  const {group,body,pose,clip,uniforms}=model
  scene.add(group)
  const shadows=footShadows(scene,body)
  const path=gardenPath(),length=path.getLength()
  const perFrame=clip.stride/clip.cycle, speed=perFrame*clip.fps
  const end=Math.floor(length/(clip.stride/2))*clip.stride/2
  const target=new T.Vector3(), point=new T.Vector3(), tangent=new T.Vector3()
  let guided,paused,distance,yaw,angle,elapsed,transition,turnTime,stopping,lastPose
  const get=id=>document.getElementById(id)
  for(const id of ['map','sky','colors','verbs','help','begin'])get(id).hidden=true
  get('hints').innerHTML='<span><kbd>W</kbd> Walk</span><span><kbd>A</kbd><kbd>D</kbd> Turn</span><span><kbd>Space</kbd> Pause</span><span><kbd>Drag</kbd> Look around</span>'
  get('touchHint').textContent='Touch to walk · Slide to turn'
  canvas.setAttribute('aria-label','Walk as Mullai. W to walk, A and D to turn. Drag to orbit. R restarts the walk. Escape returns to free flight.')
  hud.classList.add('on-foot')
  const nav=hud.querySelector('nav')
  function button(text,title,action){
    const b=document.createElement('button')
    b.textContent=text
    b.setAttribute('aria-label',title)
    b.title=title
    b.onclick=()=>{ action(); canvas.focus() }
    nav.prepend(b)
    return b
  }
  function leave(){
    const url=new URL(location.href)
    url.searchParams.delete('start')
    url.searchParams.set('mode','free')
    location.assign(url)
  }
  button('↻','Restart walk (R)',reset)
  const exit=button('Free flight','Return to free flight (Esc)',leave)
  exit.style.cssText='width:auto;padding:0 16px;border-radius:24px;font:16px Georgia,serif'
  const pause=get('pause')
  const bars=pause.innerHTML
  // The walk pauses in place and keeps the navigation buttons available.
  const graphics=get('pause-graphics')
  hud.append(graphics)
  function setPaused(value){
    paused=value
    graphics.hidden=!paused
    if(!paused)resetGraphics()
    pause.title=value?'Continue walk (Space)':'Pause walk (Space)'
    pause.setAttribute('aria-label',pause.title)
    pause.innerHTML=value?'<svg viewBox="0 0 24 24"><path d="M6 4l13 8-13 8z" fill="currentColor"/></svg>':bars
  }
  pause.onclick=()=>{setPaused(!paused);canvas.focus()}
  function reset(){
    centerCamera()
    resetInput()
    guided=true
    setPaused(false)
    elapsed=distance=transition=turnTime=0
    stopping=null
    lastPose=-1
    path.getPointAt(0,point)
    path.getTangentAt(0,tangent)
    yaw=atan2(tangent.x,tangent.z)
    angle=.31
    game.x=point.x
    game.z=point.z
    game.y=world.height(game.x,game.z)
    game.speed=game.ticks=0
    game.pitch=game.bank=game.yawSpeed=game.climb=0
  }
  reset()
  function key(code){
    if(code==='KeyR')reset()
    if(code==='Escape')leave()
    if(code==='Space'||code==='KeyP')setPaused(!paused)
  }
  function update(dt,input){
    if(paused)dt=0
    const step=dt*speed
    if(dt && guided && (input.thrust || input.turn)){
      guided=false
      transition=angle
    }
    let move=0
    if(guided){
      const next=Math.min(end,distance+step)
      path.getPointAt(next/length,point)
      path.getTangentAt(next/length,tangent)
      yaw=atan2(tangent.x,tangent.z)
      move=next-distance
    }else{
      yaw-=clamp(input.turn,-1,1)*dt*1.54
      if(input.thrust>0){
        stopping=null
        move=step*input.thrust
      }else{
        stopping??=stopFrame(distance/perFrame,clip)*perFrame
        move=clamp(stopping-distance,0,step)
      }
      point.set(game.x+sin(yaw)*move,0,game.z+cos(yaw)*move)
    }
    if(move>0 && canWalk(world,point.x,point.z,game.y)){
      game.x=point.x
      game.z=point.z
      game.y=world.height(game.x,game.z)
      distance+=move
    }else move=0
    game.speed=dt?move/dt:0
    game.heading=-yaw
    game.ticks+=dt*60
    group.position.set(game.x,game.y,game.z)
    group.rotation.y=yaw
    group.updateMatrix()
    group.matrixWorld.copy(group.matrix)
    uniforms.inverseWalker.value.copy(group.matrixWorld).invert()
    if(distance!==lastPose){
      pose(...walkPhase(distance/perFrame,clip))
      lastPose=distance
    }
    const {x,z}=game
    const dx=(world.height(x+.18,z)-world.height(x-.18,z))/.36
    const dz=(world.height(x,z+.18)-world.height(x,z-.18))/.36
    uniforms.slope.value.set(dx*cos(yaw)-dz*sin(yaw),dx*sin(yaw)+dz*cos(yaw))
    shadows(group,world.height)
    elapsed+=dt
    const pan=smoothstep(elapsed,1.9,12.4)
    if(guided)angle=.31+pan*2.88
    else{
      turnTime+=dt
      angle=transition+(PI-transition)*smoothstep(turnTime,0,2.3)
    }
    const view=yaw+angle-orbit.yaw
    orbit.pitch=clamp(orbit.pitch,-.29,.9)
    const lift=.15+.1*pan+orbit.pitch
    const range=(4.4+.98*pan)*Math.max(1,.8/camera.aspect)
    target.set(x,game.y+.85+.14*pan,z)
    camera.fov=30+pan*5
    camera.updateProjectionMatrix()
    let radius=range
    for(let d=.3;d<=range;d+=.12){
      const px=x+sin(view)*cos(lift)*d,pz=z+cos(view)*cos(lift)*d
      const y=target.y+sin(lift)*d
      if(world.blocked(px,y,pz,.105)||world.height(px,pz)+.09>y){
        radius=Math.max(.56,d-.15)
        break
      }
    }
    camera.position.set(sin(view)*cos(lift),sin(lift),cos(view)*cos(lift)).multiplyScalar(radius).add(target)
    camera.lookAt(target)
    uniforms.eye.value.copy(camera.position).applyMatrix4(uniforms.inverseWalker.value)
  }
  return {key,update}
}
