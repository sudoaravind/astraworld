import * as T from './vendor/three.js'
import {viewDepth} from './renderer.mjs'
import {valleyView} from './horizon.mjs'
import {brushSheet} from './brushwork.mjs'
import {wingTrails} from './wing-trails.mjs'

// The landscape and sky already output display colours. Three normally
// converts the characters' linear pigments only when drawing to the canvas.
// Keep that conversion when the finished view goes through the paint pass.
function displayPigments(scene,marks,prepared,interior=false){
  scene.traverse(node=>{
    const material=node.material
    if(!material || prepared.has(material))return
    if(!material.isMeshBasicMaterial && !(interior && material.fragmentShader?.includes('#include <colorspace_fragment>')))return
    prepared.add(material)
    const compile=material.onBeforeCompile, key=material.customProgramCacheKey()
    const plumage=!!material.userData.pigment
    material.customProgramCacheKey=()=>key+(plumage?'-feathers':'-display')
    material.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer)
      shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',
        'gl_FragColor = sRGBTransferOETF(gl_FragColor);')
      if(plumage)featherStrokes(shader,marks)
    }
  })
}

// Use the rest pose to keep the brush aligned with each vane through the
// wingbeat. The feather rig uses metres, the separate tail pieces centimetres.
function featherStrokes(shader,marks){
  const uv='centroid varying vec2 featherUV;\n'
  shader.uniforms.quillPaint={value:marks}
  shader.vertexShader=uv+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    #ifdef USE_SKINNING
      float q=abs(position.x);
      vec2 alongWing=vec2(q-.66*position.z,.76*q+position.z+.56*position.y);
      vec2 body=vec2(position.y-position.z,position.x+.23*position.z);
      featherUV=mix(body,alongWing,smoothstep(.009,.024,q))*vec2(14.,22.);
    #else
      featherUV=vec2(position.z+.25*position.y,position.x)*vec2(.31,.46);
    #endif`)
  shader.fragmentShader=uv+'uniform sampler2D quillPaint;\n'+shader.fragmentShader.replace(
    '#include <opaque_fragment>',`
      vec2 quill=texture2D(quillPaint,featherUV).ba-.5;
      float stroke=quill.x+.46*quill.y;
      outgoingLight*=1.+stroke*1.26;
      outgoingLight+=smoothstep(.18,.37,stroke)*vec3(.073,.049,.019);
      #include <opaque_fragment>`)
}

const vertexShader=`
varying vec2 st;
varying vec3 look;
void main(){
  st=uv;
  vec2 lens=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
  look=vec3(position.xy/lens,-1.)*mat3(viewMatrix);
  gl_Position=vec4(position.xy,1.,1.);
}`

const fragmentShader=`
varying vec2 st;
varying vec3 look;
uniform sampler2D picture, depth, marks;
uniform vec2 clip;
uniform float scale, strength, focalPlane;
uniform bool contact;
uniform vec4 walker[2];
uniform int lit;
uniform vec4 lamp[8];
${valleyView}

float value(vec3 c){ return dot(c,vec3(.28,.59,.13)); }

// Reconstruct the same eye-space metres for brush placement, focus and
// contact shadows. Only the untouched far value belongs to the sky or river.
#ifdef USE_REVERSED_DEPTH_BUFFER
  const float clearDepth=0.;
  float eyeDepth(float d){return clip.x*clip.y/(clip.x+d*(clip.y-clip.x));}
#else
  const float clearDepth=1.;
  float eyeDepth(float d){return exp2(d*log2(1.+clip.y))-1.;}
#endif

// Alternate two fixed brush sizes. The eye moves across the paint
// instead of dragging the strokes with the camera.
vec4 impressions(vec2 uv,float span,float t,float lod){
  vec4 a=textureLod(marks,uv/span,lod);
  vec4 b=textureLod(marks,uv/(span*2.),max(.0,lod-1.));
  return (mix(a,b,t)-.5)*(1.+1.45*t*(1.-t));
}

// Three projections keep the marks short on both a vertical cliff and a
// flat lawn. Use the surface normal on continuous ground, falling back to
// the sightline across silhouettes and gaps between the leaves.
vec4 paintAt(float z, bool water){
  vec3 dir=normalize(look);
  vec3 p=cameraPosition+look*z;
  vec3 dx=dFdx(p),dy=dFdy(p);
  float band=log2(max(.22,z)*.40);
  float unit=exp2(floor(band));
  float t=smoothstep(.0,1.,fract(band));
  float lod=max(.0,log2(z*512./(unit*float(textureSize(picture,0).y))))+.15;
  vec3 w=dir*dir;
  if(water){
    // Skimming almost parallel to the surface can project metres onto a
    // single pixel. Use the mip footprint across that foreshortened axis.
    float glaze=smoothstep(.002,.12,-dir.y)*(1.-smoothstep(240.,460.,z));
    vec2 sweep=vec2(.63,1.08);
    float blur=lod-.79*log2(max(.015,-dir.y));
    vec4 x=impressions(p.zx*sweep,unit,t,blur);
    vec4 zed=impressions(p.xz*sweep,unit,t,blur);
    return mix(zed,x,(w.x+.02)/(w.x+w.z+.04))*.76*glaze;
  }
  vec3 n=cross(dx,dy);
  float stretch=max(length(dx),length(dy))*float(textureSize(picture,0).y)/z;
  float stable=(1.-smoothstep(4.,10.,stretch))*(1.-smoothstep(27.,85.,z));
  w=mix(w,n*n/max(1e-20,dot(n,n)),stable*.91);
  lod+=stable*.47*log2(max(1.,stretch));
  vec4 x=impressions(p.zy,unit,t,lod);
  vec4 y=impressions(p.xz,unit,t,lod);
  vec4 zed=impressions(p.xy,unit,t,lod);
  return (x*w.x+y*w.y+zed*w.z)*inversesqrt(max(1e-5,dot(w,w)));
}

// Pull neighbouring pigment along the silhouette. The contrast weight
// leaves a hard boundary where a dark branch crosses a sunlit clearing.
vec3 gatherPaint(vec3 base,vec3 c,float limit){
  vec3 diff=c-base;
  return diff*(1.-smoothstep(.016,limit,dot(diff,diff)));
}

// Short-range ambient occlusion for the story camera. Measure the actual
// angle above the surface so an inclined branch won't shade itself. Ignore
// depth breaks at silhouettes and keep distant foliage out of the sample.
float contactShade(float z){
  vec3 at=look*z;
  vec3 dx=dFdx(at),dy=dFdy(at);
  vec3 right=dFdx(look),up=dFdy(look);
  vec3 n=normalize(cross(dx,dy));
  float pixel=length(up)*z;
  float stable=1.-smoothstep(4.,10.,max(length(dx),length(dy))/pixel);
  float span=min(.09,28.*pixel);
  float shade=0.;
  vec2 axis=vec2(.96,.28);
  for(int i=0;i<12;i++){
    vec2 offset=round(axis*(2.+float(i)*1.15)*scale);
    vec2 uv=st+offset/vec2(textureSize(depth,0));
    float d=textureLod(depth,uv,0.).r;
    float depthZ=eyeDepth(d);
    vec3 delta=(look+offset.x*right+offset.y*up)*depthZ-at;
    float r=max(.00001,length(delta));
    shade+=max(0.,dot(n,delta)/r-.09)*(1.-smoothstep(span*.4,span,r));
    axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
  }
  return stable*min(.4,.09*shade)*(1.-smoothstep(3.,8.,z));
}

void main(){
  float d=texture2D(depth,st).r;
  float z=eyeDepth(d);
  float shade=contact?contactShade(z):0.;
  bool clear=d==clearDepth;
  // The panorama already has painted strokes at the scale of the peaks.
  if(clear && valleyRay(look,cameraPosition.y).y>=0.){
    gl_FragColor=textureLod(picture,st,0.);
    return;
  }
  if(clear)z=min(500.,cameraPosition.y/-look.y);
  vec4 ink=paintAt(z,clear);
  vec2 px=scale/vec2(textureSize(picture,0));
  // Close feathers stay finely divided against the broad distant wash.
  float far=smoothstep(1.,43.,z);
  float nearBrush=clear?1.:smoothstep(.42,2.4,z);
  // Keep the grain of the painted landscape off the actors’ eyes and mouths.
  // The depth sample distinguishes her from scenery behind the silhouette.
  float actorMask=0.;
  if(!clear)for(int i=0;i<2;i++){
    if(walker[i].w==0.)break;
    vec3 local=(cameraPosition+look*z-walker[i].xyz)/walker[i].w;
    float figure=(1.-smoothstep(.55,.82,length(local.xz)))*smoothstep(-.05,.11,local.y);
    nearBrush*=mix(1.,mix(.29,.065,smoothstep(1.16,1.38,local.y)),figure);
    actorMask=max(actorMask,figure*smoothstep(.93,1.28,local.y)*(1.-smoothstep(1.71,1.886,local.y)));
  }
  float weight=strength*nearBrush;
  float width=mix(.46,1.23,nearBrush)*(.85+.49*far);
  vec2 h=px*width;
  vec3 center=textureLod(picture,st,0.).rgb;
  float lod=max(0.,log2(scale*width)+.18);
  vec3 l=textureLod(picture,st-vec2(h.x,0.),lod).rgb;
  vec3 r=textureLod(picture,st+vec2(h.x,0.),lod).rgb;
  vec3 b=textureLod(picture,st-vec2(0.,h.y),lod).rgb;
  vec3 t=textureLod(picture,st+vec2(0.,h.y),lod).rgb;
  vec2 slope=vec2(value(r-l),value(t-b));
  float edge=length(slope);
  vec2 normal=slope/max(.0001,edge);
  vec2 across=vec2(normal.y,-normal.x);
  vec2 pull=ink.rg*vec2(9.,7.);
  float boundary=smoothstep(.043,.31,edge);
  pull-=normal*dot(pull,normal)*boundary*.87;
  vec2 drag=h*pull*weight;
  vec2 axis=mix(vec2(1.,ink.g*3.8),across,boundary);
  vec2 delta=h*axis*(1.67+2.4*ink.b);
  vec3 dab=textureLod(picture,st+drag,lod).rgb;
  vec3 a=textureLod(picture,st+drag+delta,lod+.44).rgb;
  vec3 c=textureLod(picture,st+drag-delta,lod+.44).rgb;
  vec3 paint=center;
  paint+=weight*(.46*gatherPaint(center,dab,.31)+.21*gatherPaint(center,a,.23)
                                            +.21*gatherPaint(center,c,.23));
  // A cool underdrawing in the recesses and a broken sunward lip.
  vec3 local=(l+r+t+b)*.25;
  float relief=value(center-local);
  float v=value(paint);
  vec3 honey=mix(vec3(.26,.68,.80),vec3(1.,.84,.47),smoothstep(.04,.44,v));
  float tooth=ink.b+.32*ink.a;
  float dry=smoothstep(.106,.344,tooth);
  float light=smoothstep(.02,.65,v);
  vec3 loaded=mix(vec3(.26,.35,.42),vec3(.47,.39,.25),light);
  paint+=weight*(tooth*loaded+dry*honey*.076)*(.43+.62*light);
  paint+=strength*(honey*max(0.,relief)*.46-vec3(.40,.33,.19)*max(0.,-relief));
  // Thin, luminous colour on the bright side of a silhouette. Deeper
  // blue pools between the brush marks separate the foreground planes.
  vec3 wash=textureLod(picture,st,lod+3.7).rgb;
  vec3 skyLight=vec3(1.,.82,.53)*smoothstep(.47,.86,value(wash));
  float lip=smoothstep(.041,.188,relief+ink.b*.19);
  paint+=strength*(.061*skyLight*(1.-paint)+.106*honey*lip*boundary);
  paint+=weight*vec3(-.018,.002,.031)*(1.-light);
  paint+=strength*(paint-vec3(value(paint)))*.073;
  paint*=1.-shade*vec3(1.,.88,.69);
  // Open the lens on close portraits. Keep a generous sharp band for a
  // second subject, with a soft change to broader strokes beyond it.
  if(focalPlane>0. && !clear){
    float coc=smoothstep(.27,.92,1.-focalPlane/max(.001,z));
    float softness=coc*(1.-smoothstep(1.38,3.7,focalPlane));
    float radius=1.+5.6*softness;
    vec2 aperture=px*radius;
    float mip=log2(radius*scale);
    vec3 mid=textureLod(picture,st,mip).rgb;
    vec3 bg=.28*mid;
    for(int k=0;k<6;k++){
      float angle=float(k)*1.04719755;
      vec2 uv=st+aperture*vec2(cos(angle),sin(angle))*.81;
      vec3 sampleColor=textureLod(picture,uv,mip-.12).rgb;
      bg+=.12*sampleColor*(1.+.24*smoothstep(.59,.98,value(sampleColor)));
    }
    paint=mix(paint,bg+tooth*.032*loaded,softness*.91);
  }
  if(lit>0 && !clear){
    // Warm the pigments in the light pool of each wick. The depth buffer
    // keeps the wash on the figures, stone and fruit as the lens moves.
    vec3 pos=cameraPosition+look*z;
    float heat=0.;
    for(int k=0;k<8;k++){
      if(k>=lit)break;
      vec3 v=(lamp[k].xyz-pos)/lamp[k].w;
      heat+=1.-smoothstep(.03,1.,dot(v,v));
    }
    // The faces already have a warm rim from the wicks. Let their
    // reflected skylight survive inside a pool of lamplight.
    heat=(1.-exp(-1.064*heat))*(1.-actorMask*.56);
    paint+=heat*(vec3(.97,.62,.013)*paint+vec3(.067,.018,-.044))*(1.-paint);
    // Leave an edge of the moon along the near wing in the unlit bays.
    float wing=(1.-smoothstep(.27,.84,z))*(1.-.78*actorMask);
    paint+=wing*(vec3(.359,.213,-.015)*paint+vec3(.022,.015,-.014))*(1.-paint);
  }
  gl_FragColor=vec4(paint,1.);
}`

export function makeGouache(renderer,scene,samples,player){
  const marks=brushSheet()
  const trails=wingTrails(scene,player,marks)
  const prepared=new WeakSet()
  displayPigments(scene,marks,prepared)
  const paper=new T.WebGLRenderTarget(1,1,{
    depthTexture:viewDepth(renderer)??new T.DepthTexture(1,1),samples,
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,
  })
  const uniforms={
    picture:{value:paper.texture},depth:{value:paper.depthTexture},marks:{value:marks},
    lit:{value:0},lamp:{value:new Float32Array(32)},
    walker:{value:new Float32Array(8)},contact:{value:false},focalPlane:{value:0},
    clip:{value:new T.Vector2()},scale:{value:1},strength:{value:1},
  }
  const layer=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false
  }))
  layer.frustumCulled=false
  function draw(view,flight,world=scene){
    // Story interiors are mounted after the valley. The same bird, brush
    // atlas and multisampled canvas cross the threshold with the camera.
    if(world===scene)trails(flight)
    else displayPigments(world,marks,prepared,true)
    const {width,height}=renderer.domElement
    paper.setSize(width,height)
    uniforms.clip.value.set(view.near,view.far)
    uniforms.contact.value=!!flight.contact
    uniforms.lit.value=flight.lamps?.length/4||0
    if(flight.lamps)uniforms.lamp.value.set(flight.lamps)
    uniforms.focalPlane.value=flight.focalPlane??0
    uniforms.scale.value=Math.max(1,Math.min(width/1250,height/740))
    uniforms.walker.value.fill(0)
    if(flight.portraits)uniforms.walker.value.set(flight.portraits)
    else if(flight.walking||flight.portrait){
      const {x,y,z}=flight.portrait??flight.game
      uniforms.walker.value.set([x,y,z,1])
    }
    uniforms.strength.value=flight.aerial ? .38 : flight.editing ? .65 : flight.interior ? .79 : 1
    renderer.setRenderTarget(paper)
    renderer.render(world,view)
    renderer.setRenderTarget(null)
    renderer.render(layer,view)
  }
  // The last colour and depth attachments survive presentation. A story
  // edit can recover that exact image without redrawing or freezing the valley.
  draw.prepare=space=>displayPigments(space,marks,prepared,true)
  draw.recall=view=>renderer.render(layer,view)
  draw.compile=async view=>{
    // Compile against the same colour space as the first painted frame.
    renderer.setRenderTarget(paper)
    await renderer.compileAsync(scene,view)
    renderer.setRenderTarget(null)
    await renderer.compileAsync(layer,view)
  }
  return draw
}
