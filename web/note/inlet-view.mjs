import * as T from '../vendor/three.js'
import {perspective,viewDepth} from '../renderer.mjs'
import {cutDelta,throat,inlet,clearance} from './inlet.mjs'

// A window sees the other reach of the *live* river, from the same lens,
// height and orientation. Restrict the second render to approaches where
// the arch is in view. From across the valley it reads as deep shade.
function windowAt(place,inside){
  const v=[]
  function triangle(a,b,d){v.push(...a,...b,...d)}
  const low=x=>[x,.006,0],high=x=>[x,clearance(x),0]
  for(let i=0;i<32;i++){
    const a=1.929*(i/16-1),b=1.929*((i+1)/16-1)
    triangle(low(a),low(b),high(b))
    triangle(low(a),high(b),high(a))
  }
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(v,3))
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,depthWrite:!inside,uniforms:{windowLight:{value:null},live:{value:0}},
    vertexShader:`
      varying vec4 clip;
      void main(){
        clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=clip;
      }`,
    fragmentShader:`
      uniform sampler2D windowLight;
      uniform float live;
      varying vec4 clip;
      void main(){
        vec2 uv=.5+.5*clip.xy/clip.w;
        vec3 shade=${inside?'vec3(.48,.78,.72)':'vec3(.029,.108,.119)'};
        gl_FragColor=vec4(mix(shade,texture2D(windowLight,uv).rgb,live),1.);
      }`,
  })
  const aperture=new T.Mesh(mesh,material)
  aperture.position.set(place.x,0,place.z)
  // Inward, the hull can straddle the arch while its prow is already
  // through. Let the stern draw over the distant exterior reach.
  aperture.renderOrder=inside?-100:0
  aperture.name='Through the water gate'
  return aperture
}

// Replace only row three of the perspective transform. The near plane is
// the far lip of the arch, even for a bird looking obliquely along the bank.
// No outdoor leaves, flying companions or lamps on this side can leak in.
function clipAt(view,z,side){
  const m=view.matrixWorld.elements, q=view.projectionMatrix.elements
  const a=m[2]*side,b=m[6]*side,d=m[10]*side,e=(m[14]-z)*side
  const denom=a*((Math.sign(a)+q[8])/q[0])+b*((Math.sign(b)+q[9])/q[5])-d+e/view.far
  if(denom<.001)return false
  // Map the arch to the near clip boundary and the far corner to the
  // opposite boundary. Those pairs are (-1,1) or (1,0) in reverse Z.
  const ratio=(view.reversedDepth?-1:2)/denom
  q[2]=a*ratio
  q[6]=b*ratio
  q[10]=d*ratio+(view.reversedDepth?-1:1)
  q[14]=e*ratio
  view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
  return true
}

export function waterGate(ctx,insideSpace){
  const {scene,renderer}=ctx
  const outward=windowAt(throat,true),inward=windowAt(inlet,false)
  const destination=perspective(renderer)
  const line=new T.Vector3(),forward=new T.Vector3()
  const hole=new T.WebGLRenderTarget(1,1,{depthTexture:viewDepth(renderer)})
  scene.add(inward)
  let mounted
  function render(view,room,exterior){
    const door=room?outward:inward,other=room?inward:outward
    const uniforms=door.material.uniforms
    if(room&&mounted!==room){
      room.add(outward)
      mounted=room
    }
    const sign=room?-1:1
    const point=room?throat:inlet
    line.subVectors(point,view.position)
    door.visible=line.z*sign>0
    uniforms.live.value=0
    const d=line.length()
    if(!door.visible||d>43||d>2.5&&line.dot(view.getWorldDirection(forward))< -2.5)return
    const space=room?scene:insideSpace()
    if(!space)return
    if(!room)ctx.draw?.prepare?.(space)
    destination.copy(view,false)
    destination.position.addScaledVector(cutDelta,-sign)
    destination.updateMatrixWorld()
    if(room)exterior?.(destination)
    if(!clipAt(destination,(room?inlet:throat).z,sign))return
    const strength=1-T.MathUtils.smoothstep(d,22,43)
    const scale=d<6?1:d<16?.5:.25
    const {width,height}=renderer.domElement
    hole.setSize(Math.ceil(width*scale),Math.ceil(height*scale))
    const target=renderer.getRenderTarget()
    const visible=other.visible
    other.visible=false
    renderer.setRenderTarget(hole)
    try{renderer.render(space,destination)}finally{
      renderer.setRenderTarget(target)
      other.visible=visible
    }
    uniforms.windowLight.value=hole.texture
    uniforms.live.value=strength
  }
  return render
}
