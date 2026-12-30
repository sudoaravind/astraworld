import * as T from './vendor/three.js'

// Trace the outer primaries after morphing and skinning. Keep a little over
// a tenth of a second of the stroke in the air carried along by the bird.
export function wingTrails(scene,player,marks){
  let wing
  player.traverse(part=>{
    if(part.isSkinnedMesh && part.material.name==='Flight')wing=part
  })
  if(!wing)return ()=>{}
  const positions=wing.geometry.attributes.position
  const tips=[0,0]
  for(let i=1;i<positions.count;i++){
    if(positions.getX(i)<positions.getX(tips[0]))tips[0]=i
    if(positions.getX(i)>positions.getX(tips[1]))tips[1]=i
  }
  const segments=16, uv=[], indices=[]
  for(let side=0;side<2;side++)for(let i=0;i<=segments;i++){
    const n=uv.length/2
    uv.push(i/segments,-1,i/segments,1)
    if(i)indices.push(n-2,n-1,n,n,n-1,n+1)
  }
  const geometry=new T.BufferGeometry()
  const attribute=()=>new T.Float32BufferAttribute(uv.length*1.5,3).setUsage(T.DynamicDrawUsage)
  const position=attribute(),tangent=attribute()
  geometry.setAttribute('position',position)
  geometry.setAttribute('tangentAlong',tangent)
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  const intensity={value:0}
  const brush=new T.ShaderMaterial({
    uniforms:{marks:{value:marks},intensity},transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute vec3 tangentAlong;
      uniform float intensity;
      varying vec2 tip;
      void main(){
        tip=uv;
        vec4 eye=modelViewMatrix*vec4(position,1.);
        vec3 v=mat3(viewMatrix)*tangentAlong;
        vec2 along=v.xy+v.z*eye.xy/max(.03,-eye.z);
        vec2 side=vec2(-along.y,along.x)/max(.0001,length(along));
        float taper=(1.-uv.x)*(.32+.85*smoothstep(.0,.26,uv.x));
        eye.xy+=side*uv.y*taper*(.0018+.0027*intensity);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec2 tip;
      uniform float intensity;
      uniform sampler2D marks;
      void main(){
        vec2 hair=texture2D(marks,vec2(tip.x*.14,.61+tip.y*.026)).ba-.5;
        float rim=1.-smoothstep(.08,.96,abs(tip.y+.19*hair.x));
        float line=1.-smoothstep(.0,.17,abs(tip.y+.28+.07*sin(14.*tip.x)));
        float split=1.-smoothstep(.0,.13,abs(tip.y-.44+.11*sin(9.*tip.x)));
        float fade=1.-smoothstep(.04,1.,tip.x);
        vec3 color=mix(vec3(.31,.91,.89),vec3(1.,.89,.54),fade*fade);
        float alpha=(.43*rim+.53*line+.32*split)*clamp(.90+hair.x+1.3*hair.y,.09,1.);
        gl_FragColor=vec4(color,intensity*fade*alpha);
      }`
  })
  const mesh=new T.Mesh(geometry,brush)
  mesh.name='Brush trails · outer primaries'
  mesh.frustumCulled=mesh.visible=false
  mesh.renderOrder=397
  scene.add(mesh)
  // The rig moves between physics ticks on high-refresh displays. Follow
  // its animation clock, which also stops while the game is paused.
  const history=Array.from({length:32},()=>({
    time:0,center:new T.Vector3(),tips:[new T.Vector3(),new T.Vector3()]
  }))
  const points=Array.from({length:segments+1},()=>new T.Vector3())
  const p=new T.Vector3(),v=new T.Vector3()
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  let count=0
  return ({game,time,editing,aerial,cinematic,perched,walking,gliding,step})=>{
    const {speed,bank,stroke=0,fold=0}=game
    const {smoothstep}=T.MathUtils
    const drive=smoothstep(speed,2.8,5)*Math.min(1,.36+Math.abs(bank)+.64*smoothstep(speed,5,9))
    // A power stroke paints both tips even on the first beat from hover.
    // Fade before the wrists cross the tail and discard the folded samples.
    const manual=step<0 && !gliding
    const flap=manual ? smoothstep(stroke,0,.12) : 0
    const spread=manual ? 1-smoothstep(fold,.05,.62) : 1
    intensity.value=spread*Math.max(flap,drive)
    mesh.visible=false
    if(editing || aerial)return
    if(reduced?.matches || walking || cinematic || perched || intensity.value<.001){
      count=0
      return
    }
    const last=history[0]
    if(time<last.time || time-last.time>.11 || last.center.distanceTo(player.position)>1)count=0
    if(count && time===last.time){
      mesh.visible=count>1
      return
    }
    player.updateMatrixWorld()
    const sample=history.pop()
    sample.time=time
    sample.center.copy(player.position)
    for(let i=0;i<2;i++){
      const point=wing.getVertexPosition(tips[i],sample.tips[i])
      wing.localToWorld(point).sub(player.position)
    }
    history.unshift(sample)
    count=Math.min(count+1,history.length)
    if(count<2)return
    const span=Math.min(7/60,time-history[count-1].time)
    for(let side=0;side<2;side++){
      let k=1
      for(let i=0;i<=segments;i++){
        const when=time-span*i/segments
        while(k<count-1 && history[k].time>when)k++
        const a=history[k-1],b=history[k],t=(a.time-when)/(a.time-b.time)
        v.lerpVectors(a.center,b.center,t).lerp(player.position,.87)
        points[i].lerpVectors(a.tips[side],b.tips[side],t).add(v)
      }
      // Round a reversal without pulling the leading end off the feather.
      for(let i=0;i<=segments;i++){
        const prev=points[Math.max(0,i-1)],next=points[Math.min(segments,i+1)]
        p.copy(points[i])
        if(i && i<segments)p.multiplyScalar(.5).addScaledVector(prev,.25).addScaledVector(next,.25)
        v.subVectors(next,prev)
        const j=2*(side*(segments+1)+i)
        position.setXYZ(j,p.x,p.y,p.z).setXYZ(j+1,p.x,p.y,p.z)
        tangent.setXYZ(j,v.x,v.y,v.z).setXYZ(j+1,v.x,v.y,v.z)
      }
    }
    position.needsUpdate=tangent.needsUpdate=true
    mesh.visible=true
  }
}
