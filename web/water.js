import * as T from './vendor/three.js'
import { valleyView } from './horizon.mjs'
import { valleyMist } from './mist.mjs'
import { jadeSurface, makeWake, wakeSurface } from './jade.js'
import { tanks, scale, margin, west, north, lotusCourt, court } from './gardens/plan.mjs'

const [tankX,tankZ,tankWidth,tankDepth]=tanks[0]

// A painted cylinder wraps the horizon. Both the direct view and
// the water sample it by direction, including when turning through north.
const quadVertex = `
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=vec4(position.xy,1.,1.);
}`

const streamVaryings = `
varying vec3 surface, sheetNormal, screen;
varying vec2 flow, channelData;
`
const streamVertex = streamVaryings + `
attribute vec2 channel;
void main(){
  surface=position;
  sheetNormal=normal;
  channelData=channel;
  flow=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
  screen=gl_Position.xyw;
}`

const noise = `
uniform sampler2D field;
uniform float travel;
// Average the shortest ripples as the camera crosses them between flight ticks.
// Long swells and the bird's own wake keep their full amplitude.
float exposure(float frequency){
  float cells=travel*frequency;
  return inversesqrt(1.+cells*cells);
}
// Blend subpixel waves into their mean before they can bend a reflection.
float n(vec2 p) {
  vec2 dx=dFdx(p),dy=dFdy(p);
  float footprint=max(dot(dx,dx),dot(dy,dy));
  float value=textureGrad(field,(p+.5)/512.,dx/512.,dy/512.).r;
  return mix(value,.5,smoothstep(.16,2.25,footprint));
}
const float PI=3.14159265;
const vec3 sun=vec3(.3075,.1445,.94055);
`

const ocean = noise + `
#ifdef STREAM
${streamVaryings}
uniform vec3 bankArea;
uniform float aerial;
#else
varying vec2 vUv;
#endif
uniform sampler2D panorama, monsoon;
uniform sampler2D strokes;
uniform sampler2D reflection;
uniform sampler2D bed;
uniform sampler2D canopy;
uniform mat4 lightMatrix;
uniform vec2 span;
uniform mat3 orientation;
uniform vec2 lens;
uniform vec3 origin;
uniform vec3 player;
uniform float time;

${valleyMist}
${valleyView}
// Take the short way around the longitude seam when choosing a mip level.
vec3 skyPaint(sampler2D paint,vec2 uv){
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  dx.x-=round(dx.x);
  dy.x-=round(dy.x);
  return textureGrad(paint,uv,dx,dy).rgb;
}

#ifdef STREAM
// Trace the reflected ray over the local rock tops. Short steps keep
// contact at the waterline, longer ones reach the opposite bank.
vec4 reflectedBank(vec2 warp,vec3 ray){
  vec2 scale=vec2(bankArea.z,-bankArea.z);
  vec2 start=.5+(surface.xz-bankArea.xy)*scale;
  vec2 stepUV=ray.xz*scale;
  float previous=0.;
  for(int i=1;i<=12;i++){
    float d=float(i);
    float along=.045*d+.035*d*d;
    vec4 stone=textureLod(reflection,start+stepUV*along,0.);
    float height=stone.a*16.-surface.y-ray.y*along;
    if(height>.06){
      // Refine the contact so a slow pan doesn't reveal the steps.
      for(int j=0;j<3;j++){
        float mid=.5*(previous+along);
        vec4 sampleBank=textureLod(reflection,start+stepUV*mid,0.);
        if(sampleBank.a*16.>surface.y+ray.y*mid+.06){
          along=mid;
          stone=sampleBank;
        }else previous=mid;
      }
      return vec4(stone.rgb,1.);
    }
    previous=along;
  }
  return vec4(0.);
}
#elif defined(SKY_ONLY)
vec4 reflectedBank(vec2 warp,vec3 ray){return vec4(0.);}
#else
// A steep ripple can compress several reflected texels into one pixel.
// Filter along that fold only, keeping the quiet portions of the mirror sharp.
vec4 reflectedBank(vec2 warp,vec3 ray){
  vec2 uv=vec2(vUv.x,1.-vUv.y)+warp;
  vec2 size=vec2(textureSize(reflection,0));
  vec2 dx=dFdx(uv)*size,dy=dFdy(uv)*size;
  vec2 axis=dot(dx,dx)>dot(dy,dy)?dx:dy;
  float width=length(axis);
  vec4 centre=textureLod(reflection,uv,0.);
  if(width<=1.1)return centre;
  vec2 offset=axis*min(1./3.,3./width)/size;
  vec4 sides=textureLod(reflection,uv-offset,0.)+textureLod(reflection,uv+offset,0.);
  return mix(centre,(centre+sides)/3.,smoothstep(1.1,2.3,width));
}
#endif

// The estuary painting ends 66 degrees above the horizon. Continue its blue
// wash and brush marks on a plane across the zenith, where longitude collapses.
vec3 estuary(vec3 ray) {
  float v=asin(clamp(ray.y,-1.,1.))*.84882636+.015625;
  float overhead=smoothstep(.75,.99,v);
  vec3 blue=vec3(0.);
  if(overhead>0.){
    vec2 brush=mat2(.86,-.51,.51,.86)*ray.xz;
    float broad=texture2D(strokes,brush*vec2(1.35,1.1)).r-.5;
    float fine=texture2D(strokes,ray.xz*3.4).r-.5;
    blue=vec3(.083,.172,.275)+vec3(.18,.32,.38)*dot(ray.xz,ray.xz);
    blue+=vec3(1.,1.,.8)*(.116*broad+.052*fine);
    if(overhead>=1.) return blue;
  }
  vec2 uv=vec2(atan(ray.x,ray.z)*(.5/PI)+.5,v);
  return mix(skyPaint(panorama,uv),blue,overhead);
}

vec3 monsoonSky(vec3 ray,vec2 delta) {
  // The painting ends at 1.14 radians, about 416 m above the court.
  // Intersect a plane just below the rim so the clouds keep their parallax.
  const float radius=191.;
  float height=origin.y-${court};
  vec2 top=ray.xz*((400.-height)/max(.001,ray.y))-delta;
  float rim=smoothstep(radius,360.,length(top));
  vec3 clouds=vec3(0.);
  if(rim<1.){
    // A square cut from the high clouds of the 4:1 painting.
    clouds=texture2D(monsoon,vec2(.18,.71)+top*vec2(.0002,.0008)).rgb;
    if(rim<=0.) return clouds;
  }
  float horizontal=length(ray.xz);
  vec2 dir=-ray.xz/horizontal;
  float along=dot(delta,dir);
  float reach=sqrt(radius*radius-dot(delta,delta)+along*along)-along;
  vec2 edge=delta+reach*dir;
  float phi=atan(height+reach*ray.y/horizontal,radius);
  vec2 sheet=vec2(atan(edge.y,edge.x)/6.28318531,(phi+.22)/1.36);
  return mix(clouds,skyPaint(monsoon,sheet),rim);
}

vec3 skyAt(vec3 ray) {
  vec3 coast=estuary(ray);
  // Keep Lotus Court's parallax clouds above the painted peaks.
  vec2 centre=vec2(${lotusCourt.x.toFixed(2)},${(lotusCourt.z-7.42409).toFixed(5)});
  vec2 delta=centre-origin.xz;
  float air=(1.-smoothstep(66.,122.,length(delta)))*smoothstep(.46,.69,ray.y);
  if(air<=0.)return coast;
  return mix(coast,monsoonSky(ray,delta),air);
}

vec3 reflectedView(vec3 ray){
  // Mirror the eye across the river as well as the viewing direction.
  #ifdef STREAM
    vec3 view=valleyRay(ray,2.*surface.y-origin.y);
  #else
    vec3 view=valleyRay(ray,-origin.y);
  #endif
  view.y=max(0.,view.y);
  return view;
}

// The broad wash can span the bird's entire wingspan. Resolve it into
// short strokes and finer bristles as we approach, anchored in metres.
float closePaint(vec2 p,float t){
  vec2 q=mat2(.985,-.17,.17,.985)*p;
  q.y+=.0035*sin(q.x*52.+2.*sin(q.y*28.));
  vec2 dx=dFdx(q),dy=dFdy(q);
  if(t>=2.)return 0.;
  vec2 stroke=vec2(1.94,2.48);
  mat2 tooth=mat2(5.4,3.2,-3.2,5.4);
  float body=textureGrad(strokes,q*stroke,dx*stroke,dy*stroke).r-.5;
  float edge=textureGrad(strokes,tooth*q,tooth*dx,tooth*dy).r-.5;
  return (1.-smoothstep(.34,2.,t))*(.65*body*exposure(44.)+.48*edge*exposure(120.));
}

float bedLevel(vec2 p){
  #ifdef STREAM
    // The relief map encodes one metre below the waterline as zero.
    return 16.*(1.-channelData.y);
  #else
    vec2 grid=vec2(textureSize(bed,0));
    return texture2D(bed,.5-(p/span)*(1.-1./grid)).r*255.;
  #endif
}

// Use the same occluders as the land. Break the edge of a cast shadow
// with the passing ripple rather than duplicating the reflected silhouette.
float sunlightAt(vec2 p){
  vec3 uvz=(lightMatrix*vec4(p.x,.048,p.y,1.)).xyz*.5+.5;
  if(any(greaterThan(abs(uvz.xy-.5),vec2(.499))))return 1.;
  vec2 packedDepth=texture2D(canopy,uvz.xy).rg;
  return 1.-smoothstep(.0001,.00085,uvz.z-packedDepth.r-packedDepth.g/255.);
}

// Long strokes bend with the main channel and break into smaller curls
// at the banks. The wider marks survive the distance to the map camera.
vec3 riverLight(vec3 col,vec2 p,float t,float depth,float reflection,float sunlight){
  vec2 delta=(p-vec2(-2.,5.))*vec2(.68,1.);
  float across=length(delta);
  float curl=texture2D(strokes,p*vec2(.013,.021)+time*vec2(.0007,.001)).r;
  float wave=across+curl*1.14+sin(.21*p.x+curl)*.82;
  vec2 along=vec2(.017*(p.x+p.y)+.003*time,.092*wave+.006*time);
  float broken=texture2D(strokes,along).r;
  float lace=texture2D(strokes,vec2(p.x-p.y,wave)*vec2(.039,.131)-.13*along).r;
  float farView=smoothstep(9.,57.,t);
  float high=smoothstep(3.,28.,origin.y);
  float gloss=(.32+.68*sunlight)*(1.-.75*reflection)*farView;
  float roll=broken+.39*(lace-.5)+.37*(curl-.5);
  float gilt=smoothstep(.783,.901,roll);
  float crest=smoothstep(.68,.86,lace+.25*(curl-.5));
  float foam=smoothstep(11.,14.,depth+2.1*broken)*(1.-smoothstep(15.,18.,depth));
  col+=gloss*(.36+.64*high)*(vec3(.04,.165,.17)*(roll-.32)
       +vec3(1.,.91,.56)*gilt*(.44+.56*crest)+vec3(.26,.49,.41)*crest);
  col+=vec3(.42,.68,.55)*foam*(.2+.6*crest)*(.22+.78*sunlight);
  return col;
}

${wakeSurface}
#ifdef JADE_MIRROR
${jadeSurface}
#else
vec3 water(vec3 ray,vec2 p,float t,vec3 up){
  float closeView=1.-smoothstep(.22,1.46,t);
  float paint=closePaint(p,t);
  vec2 wave=wakeSlope(p);
  // The stepped tank is sheltered on all sides. Only its surface carries
  // the long, quiet ripples and jade bounce from the painted court.
  vec2 tank=abs(p-vec2(${west(tankX).toFixed(2)},${north(tankZ).toFixed(2)}));
  bool still=all(lessThan(tank,vec2(${(tankWidth*scale/2).toFixed(2)},${(tankDepth*scale/2).toFixed(2)})));
  vec2 base=vec2(p.x*.87+p.y*.5,p.y*.87-p.x*.5);
  float farFade=1.-smoothstep(12.,90.,t);
  vec2 drift=vec2(time*.26,-time*.41);
  // Bend long wave fronts around slowly moving patches of current.
  float current=n(p*.105+drift*.07)-.5;
  base+=vec2(.82,1.72)*current;
  float swell=n(base*vec2(.89,2.5)+drift);
  vec2 q=base*vec2(2.65,11.)+swell*1.82;
  float band=n(q+drift*1.5);
  float chop=mix(.5,n(base*vec2(9.,35.)+band*1.48-drift*2.),exposure(35.));
  float small=mix(.5,n(p*vec2(18.,79.)+drift*3.+chop*2.4),exposure(79.));
  float crossWave=n(vec2(p.x*8.+p.y*3.,p.y*14.-p.x*6.)-drift*.89);
  // Brush marks lie on the water plane. The longer ones move with
  // the swell, shorter strokes catch the changing angle of reflection.
  // Crossfade two perpendicular fields on turns so strokes do not
  // converge into a streak running toward the vanishing point.
  float side = smoothstep(.25,.85,abs(ray.x));
  vec2 dry = drift*.014+.012*swell+.21*current;
  float wash=mix(texture2D(strokes,p*vec2(.109,.362)+dry).r,
                 texture2D(strokes,p.yx*vec2(.109,.362)+dry).r,side);
  float lip=texture2D(strokes,base*vec2(.326,.48)-drift*.028+.012*band).r;
  float pigment=((wash-.5)*.438+(lip-.5)*.226)*(1.-.62*closeView)+paint*.16;
  float fine=pigment*exposure(62.);
  float a=(band-.5)*.105+(chop-.5)*.064+(small-.5)*.027+fine*.31;
  float b=(swell-.5)*.079+(crossWave-.5)*.092+(small-.5)*.039+fine*.147;
  vec2 slope=vec2(b,a)*(.54+.46*farFade)-wave*.088;
  vec3 normal=normalize(up+vec3(slope.x,0.,slope.y));
  vec3 refl=reflect(ray,normal);
  refl.y=abs(refl.y);
  vec3 skyRay=reflectedView(refl);
  vec3 world=skyAt(skyRay);
  vec2 warp=vec2(b*.09,a*.32)*(.35+.65*farFade);
  // In sheltered pools the sky is a broad reflection broken by brushes
  // of olive and jade. Keep open water clear along the two river bends.
  vec2 plan=(.5*span-p)/${scale}-${margin.toFixed(1)};
  float basin=min(length((plan-vec2(816.,568.))/vec2(154.,77.)),
                  length((plan-vec2(217.,565.))/vec2(142.,86.)));
  basin=min(basin,length((plan-vec2(1390.,136.))/vec2(243.,127.)));
  float shelter=(1.-smoothstep(.93,1.18,basin))*(1.-smoothstep(60.,170.,origin.y));
  // Give the current a different rhythm from the short glitter of sun.
  float roll=mix(texture2D(strokes,p*vec2(.039,.071)-.006*drift).r,
                 texture2D(strokes,p.yx*vec2(.039,.071)-.006*drift).r,side)-.5;
  warp=mix(warp,vec2(.01*roll+.0015*band,.061*roll+.012*(swell-.5)),shelter);
  if(still) {
    float ripple=n(p*vec2(1.25,37.)+drift+band);
    warp=vec2(.008*b,.044*a+.014*(ripple-.5)*exposure(37.));
  }
  vec2 kick=(vec3(wave.x,0.,wave.y)*orientation).xy;
  vec4 bank=reflectedBank(warp-.035*kick,refl);
  world=world*(1.-bank.a)+bank.rgb;
  float grazing=1.-clamp(dot(-ray,normal),0.,1.);
  float shade=clamp(.345+.105*swell+.051*band+pigment,0.,1.);
  vec3 deep=mix(vec3(.024,.109,.186),vec3(.036,.383,.409),smoothstep(.12,.71,shade));
  deep=mix(deep,vec3(.325,.685,.595),smoothstep(.50,.93,shade)*.59);
  float shallows=bedLevel(p);
  float rim=smoothstep(1.,15.,shallows);
  float streak=texture2D(strokes,base*vec2(.013,.041)+dry*.21).r;
  streak=mix(streak,.5+.38*current,.66*(1.-farFade));
  vec3 jade=mix(vec3(.008,.394,.486),vec3(.156,.732,.61),rim);
  jade+=vec3(.16,.17,.14)*(streak+pigment-.46);
  deep=mix(deep,jade,.56+.33*(1.-farFade));
  deep+=vec3(.18,.2,.11)*smoothstep(13.,17.,shallows+chop*2.);
  float mirror=.093+.891*pow(grazing,3.52)+.22*bank.a*(1.-grazing);
  vec3 col=mix(deep,world,mirror);
  float shineDetail=1.-.82*closeView;
  col+=vec3(.141,.236,.166)*smoothstep(.61,.93,wash*.77+lip*.23)*farFade*shineDetail;
  col+=vec3(.06,.10,.115)*pigment;
  float alignment=length(skyRay-sun);
  float stripe=abs(dot(ray.xz,vec2(.951,-.31)));
  float sunward=smoothstep(0.,.65,dot(ray.xz,sun.xz));
  float shimmer=(.07+.14*band)*exp(-stripe*5.5)*sunward;
  float shine=exp(-alignment*8.)*.54+shimmer;
  col=mix(col,vec3(1.,.712,.31),shine*(1.-bank.a));
  float edge=min(.04,.5*fwidth(alignment));
  float spec=1.-smoothstep(.016-edge,.071+edge,alignment);
  spec+=sunward*exp(-stripe*10.)*smoothstep(.77,.92,chop*.62+small*.38)*.96;
  col+=vec3(1.,.838,.568)*spec*(1.-bank.a);
  float glitter=smoothstep(.747,.886,lip*.82+wash*.18)*shineDetail;
  col+=vec3(.246,.321,.205)*glitter*farFade;
  if(shelter>0.){
    float soft=n(.39*p+.61*roll+.17*band)*.74+.26*n(.96*p+roll);
    soft=mix(soft,smoothstep(.4,.61,soft),.27);
    float slit=smoothstep(.51,.74,soft+.2*roll);
    vec3 floorPaint=mix(vec3(.026,.28,.31),vec3(.249,.47,.29),rim);
    floorPaint=mix(floorPaint,vec3(.061,.485,.514),.62*(1.-rim));
    floorPaint+=vec3(.097,.076,.046)*(soft-.5)+.073*roll;
    vec3 glaze=mix(world*.89,vec3(.37,.59,.68),.35*(1.-bank.a));
    float veil=.32+.53*pow(grazing,2.)+.065*roll;
    vec3 pool=mix(floorPaint,glaze,veil);
    pool+=vec3(.031,.038,.021)*slit+.045*pigment;
    // Only the reflected sky can glint. The shore stays in one value.
    float glint=smoothstep(.74,.87,wash*.6+.4*lip+.11*roll);
    pool+=vec3(.98,.85,.53)*(glint*.83+spec)*(.2+.8*slit)*(1.-.81*bank.a);
    col=mix(col,pool,shelter);
  }
  if(still){
    vec3 stillWater=vec3(.045,.204,.209)+.085*vec3(wash,lip,band);
    vec3 reflectionPaint=mix(world,world*vec3(.79,.86,.86),bank.a);
    col=mix(stillWater,reflectionPaint,.48+.51*pow(grazing,3.));
    float dash=n(p*vec2(.83,58.)+drift);
    col+=vec3(.04,.111,.10)+vec3(.51,.71,.63)*(pigment*.43);
    col+=.18*vec3(.94,1.,.88)*smoothstep(.77,.97,dash+pigment*.34);
    col+=glitter*vec3(.21,.25,.22);
  }
  #ifndef STREAM
    float lit=sunlightAt(p+vec2(roll,pigment)*.25);
    col*=mix(vec3(.56,.74,.84),vec3(1.045,1.05,1.),lit)
             *(1.-.07*smoothstep(13.,16.,shallows));
    if(!still)col=riverLight(col,p,t,shallows,bank.a,lit);
  #endif
  return col+vec3(.074,.116,.111)*paint+wakeLight(p,wave,paint);
}
#endif
float vignette(vec2 clip){
  return 1.-.19*smoothstep(.19,1.97,dot(clip,clip));
}

#ifdef STREAM
void main(){
  vec3 delta=surface-cameraPosition;
  float t=length(delta);
  // Carry fine ribbons down the current. Break up the trailing foam
  // without repainting the water or its reflection underneath.
  vec2 current=vec2(flow.x,flow.y-1.62*time);
  float silk=texture2D(strokes,current*vec2(.47,.044)).r-.5;
  float spray=texture2D(strokes,current*vec2(.95,.14)).r-.5;
  vec3 white=vec3(.81,.95,.9)+.12*spray;
  float foam=channelData.x;
  if(channelData.y==0.){
    gl_FragColor=vec4(white,foam*smoothstep(-.18,.31,silk+.55*spray));
    return;
  }
  vec3 up=normalize(sheetNormal);
  up=faceforward(up,delta,up);
  vec3 color=water(delta/t,surface.xz,t,up);
  foam=clamp(foam*(.71+1.12*silk+.43*spray),0.,1.);
  color=mix(color,white,foam);
  float mist=1.-exp(-.00145*max(0.,t-16.));
  color=mix(color,vec3(.67,.80,.81),mix(mist,.055,aerial));
  color=throughMist(color,t,surface.y);
  gl_FragColor=vec4(color*vignette(screen.xy/screen.z),1.);
}
#else
void main(){
  vec2 clip=vUv*2.-1.;
  vec3 ray=normalize(orientation*vec3(clip*lens,-1.));
  vec3 view=valleyRay(ray,origin.y);
  float t=origin.y/max(.00001,-ray.y);
  vec2 p=origin.xz+ray.xz*min(t,10000.);
  // Sample the same painting on both sides of the waterline so texture
  // derivatives stay continuous across the last row of ripples.
  vec3 color=vec3(0.);
  if(view.y<0.)color=water(ray,p,t,vec3(0.,1.,0.));
  if(view.y>-.012){
    vec3 bank=skyAt(vec3(view.x,max(view.y,0.),view.z));
    float veil=smoothstep(-.012,0.,view.y)*smoothstep(40.,155.,t);
    color=view.y>=0.?bank:mix(color,bank,veil);
  }
  // Continue the broken foam below the last ledge into the river.
  vec2 pool=p-vec2(${west(250).toFixed(2)},${north(203).toFixed(2)});
  if(ray.y<0. && dot(pool,pool)<100.){
    vec2 flow=mat2(-.66,.75,-.75,-.66)*pool;
    float run=length(flow*vec2(.52,1.));
    float eddy=texture2D(strokes,flow*vec2(.28,.67)-vec2(time*.21,0.)).r;
    float curl=texture2D(strokes,flow.yx*.89+vec2(eddy,-time*.31)).r;
    float plume=(1.-smoothstep(.8,4.4,run+1.7*(eddy-.5)))*smoothstep(-1.2,.2,flow.x);
    float foam=smoothstep(.48,.71,.54*eddy+.46*curl);
    color=mix(color,vec3(.74,.94,.87),plume*(.13+.64*foam));
  }
  float range=ray.y<0.?min(t,600.):600.;
  color=throughMist(color,range,origin.y+ray.y*range);
  gl_FragColor=vec4(color*vignette(clip),1.);
}
#endif`

function randomField() {
  let seed = 314159
  const data = new Uint8Array(512 * 512)
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  const field = new T.DataTexture(data, 512, 512, T.RedFormat)
  field.wrapS = field.wrapT = T.RepeatWrapping
  field.magFilter = T.LinearFilter
  field.minFilter = T.LinearMipmapLinearFilter
  field.generateMipmaps = true
  field.needsUpdate = true
  return field
}

async function painting(path) {
  const image = new Image()
  image.src = new URL(path, import.meta.url).href
  await image.decode()
  const texture = new T.CanvasTexture(image)
  texture.wrapS = T.RepeatWrapping
  texture.anisotropy = 2
  return texture
}

export async function makeWater(scene, jade=false, low=false) {
  const path=low?'./low/paint/':'./paint/'
  const [panorama,monsoon]=await Promise.all([painting(path+'estuary.webp'),painting(path+'monsoon.webp')])
  const quad = new T.PlaneGeometry(2, 2)
  const uniforms = {
    bed: { value: null }, span: { value: null }, strokes: { value: null },
    canopy: { value: null }, lightMatrix: { value: null },
    travel: { value: 0 },
    field: { value: randomField() }, monsoon: {value:monsoon}, panorama: { value: panorama }, time: { value: 0 },
    player: { value: new T.Vector3() }, origin: { value: new T.Vector3() }, reflection: { value: null },
    orientation: { value: new Float32Array(9) }, lens: { value: new T.Vector2() },
  }
  const updateWake = makeWake(uniforms)
  const defines = jade ? {JADE_MIRROR:1} : {}
  if(low)defines.SKY_ONLY=1
  const oceanPlane = new T.Mesh(quad, new T.ShaderMaterial({
    defines,
    uniforms, depthWrite: false, depthTest: false, vertexShader: quadVertex, fragmentShader: ocean,
  }))
  oceanPlane.frustumCulled = false
  oceanPlane.renderOrder = -100
  scene.add(oceanPlane)
  function connect(river) {
    uniforms.lowMist = river.lowMist
    uniforms.canopy.value = river.shadows
    uniforms.lightMatrix.value = river.lightMatrix
    uniforms.bed.value = river.bed
    uniforms.span.value = river.span
    uniforms.strokes.value = river.strokes
    uniforms.reflection.value = river.reflection
    for (const {mesh,banks,area} of river.channels) {
      mesh.material = new T.ShaderMaterial({
        defines: {...defines, STREAM:1}, vertexShader: streamVertex, fragmentShader: ocean,
        uniforms: {...uniforms, reflection: {value:banks}, bankArea: {value:area}, aerial: river.aerial},
        side: T.DoubleSide, transparent: true, forceSinglePass: true,
      })
    }
  }
  function update(camera, game, downstroke) {
    updateWake(game,downstroke)
    const m = camera.matrixWorld.elements
    uniforms.orientation.value.set([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]])
    const f = Math.tan(camera.fov * Math.PI / 360)
    uniforms.lens.value.set(f * camera.aspect, f)
    uniforms.origin.value.copy(camera.position)
    uniforms.player.value.copy(game)
    uniforms.travel.value = Math.abs(game.speed)/60
    uniforms.time.value = game.ticks/60
  }
  return {connect, update}
}

// Sparse, world-anchored flecks give the eye a distance cue above the water.
// Wrap outside the visible radius so long flights never exhaust the field.
export function makePollen(scene) {
  const positions = new Float32Array(210 * 3)
  for (let i=0; i<positions.length; i++) positions[i] = Math.random()*7
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const uniforms = { time: {value: 0}, pixelScale: {value: 1}, stillness: {value: 1} }
  const points = new T.Points(geometry, new T.ShaderMaterial({
    uniforms, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
    vertexShader: `
      uniform float time, pixelScale, stillness;
      varying float alpha;
      void main(){
        vec3 p=position+vec3(.06*time,.071*sin(time+position.z*6.),-.031*time);
        vec3 relative=mod(p-cameraPosition+3.5,7.)-3.5;
        float d=length(relative);
        float g=sin(position.z*27.+time*.82)*.5+.5;
        alpha=stillness*(.10+.22*g)*smoothstep(.84,1.62,d)*(1.-smoothstep(1.8,3.38,d))
              *smoothstep(.005,.12,relative.y+cameraPosition.y);
        vec4 mv=viewMatrix*vec4(cameraPosition+relative,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=pixelScale*clamp((2.4+g*1.4)/max(.2,d),1.7,3.);
      }`,
    fragmentShader: `
      varying float alpha;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.86,.52,alpha*(1.-smoothstep(.04,.49,r)));
      }`,
  }))
  points.frustumCulled = false
  scene.add(points)
  return (time, pixelScale, motion=0) => {
    // Keep the hovering motes out of the flight path during a turn or dash.
    uniforms.stillness.value = 1-T.MathUtils.smoothstep(motion,.12,1.65)
    points.visible = uniforms.stillness.value>0
    uniforms.time.value = time
    uniforms.pixelScale.value = pixelScale
  }
}
