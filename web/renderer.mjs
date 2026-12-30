import { WebGLRenderer, PerspectiveCamera, DepthTexture, FloatType, ACESFilmicToneMapping } from './vendor/three.js'

// Pip can be centimetres from the lens while a roof across the river is
// hundreds of metres away. Conventional 24-bit depth loses centimetres of
// separation at 100 m. Use floating-point reverse Z on the painted targets.
// The default framebuffer and devices without clip control use log depth.
export function makeRenderer(canvas, painted, preserveDrawingBuffer=false) {
  const options={antialias:!painted, preserveDrawingBuffer, powerPreference:'high-performance'}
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
  return {renderer,gl,samples,camera,survey}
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
