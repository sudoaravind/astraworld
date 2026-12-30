import * as T from '../vendor/three.js'
// Pip's own bristle tile, projected in bind space. Render an orthographic
// relief map first so contact shading also follows animated joints.
const grain = new T.CanvasTexture()
grain.wrapS = grain.wrapT = T.RepeatWrapping
if (typeof Image !== 'undefined') {
  const img = new Image()
  img.onload = () => {
    grain.image = img
    grain.needsUpdate = true
  }
  img.src = new URL('pigment.png', import.meta.url)
}
const relief = new T.WebGLRenderTarget(1, 1)
const px = new T.Vector2()
const depth = new T.ShaderMaterial({
  side: T.DoubleSide,
  vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'void main(){float d=gl_FragCoord.z*255.;gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);}',
})
export function render(r, scene, camera) {
  r.getDrawingBufferSize(px)
  relief.setSize(px.x, px.y)
  const hidden = []
  scene.traverseVisible((o) => {
    if (o.material?.transparent) {
      hidden.push(o)
      o.visible = false
    }
  })
  scene.overrideMaterial = depth
  r.setRenderTarget(relief)
  r.render(scene, camera)
  scene.overrideMaterial = null
  r.setRenderTarget(null)
  for (const o of hidden) o.visible = true
  paint.uniforms.range.value = (camera.far - camera.near) / (camera.right - camera.left)
  r.render(scene, camera)
}
export const paint = new T.ShaderMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  uniforms: {
    grain: { value: grain },
    relief: { value: relief.texture },
    px: { value: px },
    range: { value: 0 },
  },
  vertexShader: `varying vec3 N,C;varying vec2 U;
 #ifdef WATERLINE
 varying float above;
 #endif
 void main(){
 vec4 p=vec4(position,1.);
 vec3 n=normal;
 #ifdef USE_INSTANCING
   p=instanceMatrix*p;
   n=mat3(instanceMatrix)*n;
 #endif
 #ifdef WATERLINE
 above=(modelMatrix*p).y;
 #endif
 N=normalize(normalMatrix*n);C=color;U=uv;
 gl_Position=projectionMatrix*modelViewMatrix*p;}`,
  fragmentShader: `varying vec3 N,C;varying vec2 U;
 #ifdef WATERLINE
 varying float above;
 #endif
 uniform sampler2D grain,relief;
 uniform vec2 px; uniform float range;
 float contact(vec3 n){
 // The perspective game camera has no studio relief pass.
 if(range<=0.)return 1.;
 vec2 uv=gl_FragCoord.xy/px;float a=0.;
 vec2 dir=vec2(.98,.2);
 for(int j=0;j<16;j++){
 dir=mat2(-.737,.675,-.675,-.737)*dir;
 float r=.002+.000135*float(j*j);
 vec4 d=texture2D(relief,uv+dir*r*px.x/px);
 float dz=range*(gl_FragCoord.z-d.x-d.y/255.);
 vec3 offset=vec3(dir*r,dz);
 a+=d.a*max(0.,dot(n,normalize(offset))-.12)*(1.-smoothstep(.01,.09,length(offset)));
 }
 return clamp(1.-.118*a,.24,1.);
 }
 void main(){
 #ifdef WATERLINE
 if(above<0.)discard;
 #endif
 vec3 n=normalize(N);if(n.z<0.)n=-n;
 vec3 paper=texture2D(grain,U*vec2(.97,1.42)).rgb;
 vec3 second=texture2D(grain,U*vec2(.41,.86)+.31).rgb;
 float dry=(paper.r-.89)*1.35+(second.r-.89)*1.4;
 float k=dot(n,normalize(vec3(.51,.77,.38)))+dry*.52;
 float l=.47*smoothstep(-.66,.67,k)+.53*smoothstep(.22,.85,k);
 vec3 dye=C*mix(vec3(.19,.23,.39),vec3(1.46,1.21,.92),l);
 dye+=sqrt(C)*vec3(.08,.132,.194)*max(0.,-k);
 dye*=clamp(1.+dry*.75,.57,1.25);
 float rim=pow(1.-max(0.,n.z),3.)*smoothstep(-.25,.7,n.y);
 dye+=rim*(sqrt(C)*.34+vec3(.058,.035,.016));
 #ifdef WATERLINE
 // Dark wet plumage, with a thin reflection along the meniscus.
 dye*=mix(vec3(.37,.58,.72),vec3(1.),smoothstep(0.,.014,above));
 dye=mix(dye,vec3(.41,.68,.63),.62*(1.-smoothstep(0.,.0027,above)));
 #endif
 gl_FragColor=vec4(dye*contact(n),1.);
 gl_FragColor=sRGBTransferOETF(gl_FragColor);
 }`,
})

// A separate set of pose uniforms per performer, with the same bristles,
// lighting and silhouette treatment as the rest of the garden wildlife.
export function livingPaint(uniforms, declarations, pose, glaze=''){
  return new T.ShaderMaterial({
    side:paint.side, vertexColors:true, toneMapped:false,
    uniforms:{...paint.uniforms,...uniforms},
    vertexShader:declarations+'\n'+paint.vertexShader.replace('vec3 n=normal;', 'vec3 n=normal;\n'+pose),
    fragmentShader:paint.fragmentShader.replace('gl_FragColor=vec4(dye',glaze+'\n gl_FragColor=vec4(dye'),
  })
}

// The valley draws the lake as a reflection without a depth buffer.
// Clip after skinning. Keep the studio, dry birds and shared pigments
// untouched, and let the eyes disappear with a diving head.
const wet=livingPaint({},'','')
wet.defines.WATERLINE=1
export function onWater(root){
  root.traverse(part=>{
    if(part.material===paint)part.material=wet
    else if(part.material?.uniforms?.grain===paint.uniforms.grain)
      part.material.defines.WATERLINE=1
  })
}
