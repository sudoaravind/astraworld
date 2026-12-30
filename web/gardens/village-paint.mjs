import { CanvasTexture, RepeatWrapping, LinearMipmapLinearFilter } from '../vendor/three.js'

// One linear data texture shared between all five flight models. The
// fired clay, fibres and lime washes occupy independent seamless channels.
export async function loadBrush(){
  if(typeof Image==='undefined')return null
  const sheet=new Image()
  sheet.src=new URL('./village-grain.png',import.meta.url).href
  await sheet.decode()
  const brush=new CanvasTexture(sheet)
  brush.flipY=false
  brush.wrapS=brush.wrapT=RepeatWrapping
  brush.minFilter=LinearMipmapLinearFilter
  return brush
}

const pigmentGLSL=`
varying vec3 villageGrain;
uniform sampler2D villagePaint;

// Reconstruct the low-frequency light within the chart's four-texel
// bleed. Under minification the original trilinear sample takes over.
vec3 villageLight(vec2 uv,vec2 size){
  vec2 pixel=uv*size-.5;
  vec2 a=fract(pixel),b=1.-a;
  vec2 first=b*b*b/6.,last=a*a*a/6.;
  vec2 left=first+(4.+a*a*(3.*a-6.))/6., right=1.-left;
  vec2 lo=(floor(pixel)+.5-first/left)/size;
  vec2 hi=(floor(pixel)+1.5+last/right)/size;
  vec3 p=mix(textureLod(pigment,lo,0.).rgb,textureLod(pigment,vec2(hi.x,lo.y),0.).rgb,right.x);
  vec3 q=mix(textureLod(pigment,vec2(lo.x,hi.y),0.).rgb,textureLod(pigment,hi,0.).rgb,right.x);
  return mix(p,q,right.y);
}

vec3 villageWash(vec3 base){
  vec2 p=villageGrain.xy;
  vec2 dx=dFdx(p),dy=dFdy(p);
  vec2 size=vec2(textureSize(pigment,0));
  vec2 cell=fwidth(st)*size;
  // Carry a single sweep of sunlight across the ridge, posts and lime.
  // Project along the garden sun so repeated houses catch different marks.
  vec2 plane=world.xz-world.y*vec2(.602,.742);
  vec2 uv=mat2(.081,-.052,.043,.097)*plane;
  vec2 du=dFdx(uv),dv=dFdy(uv);
  float range=length(world-cameraPosition);
  float wash=1.-smoothstep(22.,54.,range);
  if(wash<=0. || casting)return base;
  int kind=int(villageGrain.z+.5);
  float broad=textureGrad(villagePaint,uv,du,dv).b-.502;
  float detail=1.-smoothstep(5.,22.,range);
  float stroke=0.;
  if(detail>0.){
    vec3 mark=textureGrad(villagePaint,p,dx,dy).rgb-.502;
    stroke=.96*mark.b+.23*mark.g; // lime and red earth
    if(kind==1)stroke=1.29*mark.g+.21*mark.b; // timber and indigo
    if(kind==2)stroke=1.54*mark.g+.27*mark.b; // split palm along the pitch
    if(kind==3)stroke=1.55*mark.r+.23*mark.b; // follow the baked curved lips
    if(kind==4)stroke=.74*mark.b+.43*mark.g; // beaten metal
    if(kind==5)stroke=.97*mark.b+.32*mark.g; // fired caps
    if(kind==6)stroke=.83*mark.g; // weave
    stroke*=detail;
    float magnified=(1.-smoothstep(.075,.45,max(cell.x,cell.y)))
                   *(1.-smoothstep(.9,4.5,range));
    if(magnified>0. && kind!=7 && (cell.x+cell.y)>.00001)
      base=mix(base,tint*villageLight(st,size),magnified);
  }

  // Let the baked light decide where the ochre can catch. Leave cool
  // reflected colour in the joints and on the shaded veranda plaster.
  float sun=smoothstep(.065,.42,dot(base,vec3(.68,.32,0.)));
  float pool=smoothstep(-.16,.13,broad+.18*stroke);
  vec3 shade=base*vec3(.73,.94,1.08)+vec3(.001,.006,.011);
  vec3 light=base*mix(vec3(.76,.78,.91),vec3(1.28,1.21,1.04),pool);
  vec3 colour=mix(shade,light,sun);
  colour+=stroke*(colour+.009)*vec3(.84,.98,1.04);

  // Break the gold along high tile rolls and the tips of straw bundles.
  // The deep red troughs stay visible even on a fully sunlit roof.
  vec3 gold=vec3(.09,.065,.032);
  if(kind==3)gold=vec3(.19,.136,.05);
  if(kind==2)gold=vec3(.18,.171,.075);
  float glint=smoothstep(.075,.30,stroke+.72*broad);
  colour+=gold*sun*(.22*pool+glint);
  if(kind==7)wash*=.34; // preserve the kolam and doorway painting
  return max(vec3(0.),mix(base,colour,wash));
}
`

// Keep the scene's paint pipeline, lighting, fog, reflections and output.
// Only a village mesh carrying the second coordinates gets the near pass.
export function addSurfacePaint(material,brush){
  if(!brush)return
  const main=/void\s+main\s*\(\s*\)\s*\{/
  const colour=/vec3\s+linearPaint\s*=\s*tint\s*\*\s*paint\.rgb\s*;/
  if(!main.test(material.vertexShader) || !main.test(material.fragmentShader) ||
     !colour.test(material.fragmentShader)){
    console.warn('Village brush needs the painted scene shader')
    return
  }
  brush.anisotropy=material.uniforms.pigment.value.anisotropy
  material.uniforms.villagePaint={value:brush}
  material.vertexShader='attribute vec3 _fibre; varying vec3 villageGrain;\n'+
    material.vertexShader.replace(main,'$& villageGrain=_fibre;')
  material.fragmentShader=material.fragmentShader
    .replace(main,pigmentGLSL+'\n$&')
    .replace(colour,'vec3 linearPaint=villageWash(tint*paint.rgb);')
}
