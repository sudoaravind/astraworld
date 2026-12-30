import { WebGLRenderer, PerspectiveCamera, DepthTexture, FloatType, ACESFilmicToneMapping } from './vendor/three.js'
import { renderScale } from './resolution.mjs'

// Pip can be centimetres from the lens while a roof across the river is
// hundreds of metres away. Conventional 24-bit depth loses centimetres of
// separation at 100 m. Use floating-point reverse Z on the painted targets.
// The default framebuffer and devices without clip control use log depth.
export function makeRenderer(canvas, {painted,low,level}, preserveDrawingBuffer=false) {
  const options={antialias:!painted && !low, preserveDrawingBuffer, powerPreference:low?'default':'high-performance'}
  const gl=canvas.getContext('webgl2',options)
  if(!gl)throw Error('WebGL 2 is unavailable')
  // Multisample once, on the painted target or directly on the canvas.
  const samples=painted ? Math.min(4,gl.getParameter(gl.MAX_SAMPLES)) : gl.getParameter(gl.SAMPLES)
  const reverse=painted && !!gl.getExtension('EXT_clip_control') &&
    (!samples || gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT32F,gl.SAMPLES).includes(samples))
  const renderer=new WebGLRenderer({
    canvas,context:gl,...options,reversedDepthBuffer:reverse,logarithmicDepthBuffer:!reverse,
  })
  if(reverse){
    // Keep transparent layers back to front and opaque batches front to back.
    const order=(a,b)=>a.groupOrder-b.groupOrder || a.renderOrder-b.renderOrder
    renderer.setTransparentSort((a,b)=>order(a,b) || a.z-b.z || a.id-b.id)
    renderer.setOpaqueSort((a,b)=>order(a,b) || a.material.id-b.material.id || b.z-a.z || a.id-b.id)
  }
  renderer.toneMapping=ACESFilmicToneMapping
  renderer.toneMappingExposure=1.09
  const camera=perspective(renderer,52,1,.018,950)
  const survey=perspective(renderer,12,1,100,10000)
  const maxSide=Math.min(renderer.capabilities.maxTextureSize,
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), ...gl.getParameter(gl.MAX_VIEWPORT_DIMS))
  let density
  function resize(){
    const w=Math.max(1,canvas.clientWidth), h=Math.max(1,canvas.clientHeight)
    density=window.devicePixelRatio || 1
    renderer.setDrawingBufferSize(w,h,renderScale(w,h,density,maxSide,level))
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    survey.aspect=w/h
    const range=Math.max(1340,2340/survey.aspect)
    survey.position.set(0,range*.84,-range*.54)
    survey.lookAt(0,0,0)
    survey.updateProjectionMatrix()
  }
  // Moving the window to a different display need not resize the CSS box.
  function checkDisplay(){
    if((window.devicePixelRatio || 1)!==density)resize()
  }
  window.addEventListener('resize',resize)
  return {renderer,gl,samples,camera,survey,checkDisplay}
}

// Three ordinarily switches the camera on its first draw. The mirror and
// water gate need the final projection before that draw, including on resize.
class ReversedCamera extends PerspectiveCamera {
  get reversedDepth(){return true}
}

export function perspective(renderer,...args) {
  const Camera=renderer?.capabilities?.reversedDepthBuffer ? ReversedCamera : PerspectiveCamera
  return new Camera(...args)
}

export function viewDepth(renderer) {
  return renderer?.capabilities?.reversedDepthBuffer ? new DepthTexture(1,1,FloatType) : null
}
