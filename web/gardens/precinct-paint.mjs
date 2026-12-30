import { CanvasTexture, RepeatWrapping } from '../vendor/three.js'
import { templeCarving } from './lotus-paint.mjs'

// One periodic pigment plate for the whole court. Its channels encode three
// tools (loaded flat, split liner and knife), so keep it in linear data space.
export async function loadBrush(){
  if(typeof Image==='undefined')return null
  const image=new Image()
  image.src=new URL('./precinct-brush.png',import.meta.url)
  await image.decode()
  const plate=new CanvasTexture(image)
  plate.wrapS=plate.wrapT=RepeatWrapping
  plate.anisotropy=4
  return plate
}

const frame=`
centroid varying vec4 cut;
centroid varying vec3 stoneLocal;
`

const surface=`
uniform sampler2D courtPlate;
${frame}
${templeCarving}

// Reconstruct the low-frequency wash under magnification. Each pair of
// spline weights reduces to one hardware-filtered tap inside the gutter.
vec3 courtWash(vec2 coord,vec2 size){
  vec2 p=coord*size-.5, f=fract(p), g=1.-f;
  vec2 first=g*g*g/6., last=f*f*f/6.;
  vec2 r=last+(1.+f*(3.+f*(3.-3.*f)))/6.;
  vec2 a=(floor(p)+.5-first/(1.-r))/size;
  vec2 b=(floor(p)+1.5+last/r)/size;
  vec3 top=mix(textureLod(pigment,a,0.).rgb,textureLod(pigment,vec2(b.x,a.y),0.).rgb,r.x);
  vec3 bottom=mix(textureLod(pigment,vec2(a.x,b.y),0.).rgb,textureLod(pigment,b,0.).rgb,r.x);
  return mix(top,bottom,r.y);
}

// Coordinates and orientation come from the original cut, before atlas packing.
// Values are physical metres. No phase depends on the screen or the clock.
vec3 courtSurface(vec3 original,float range){
  vec2 p=cut.xy;
  vec2 du=dFdx(p),dv=dFdy(p);
  vec3 dx=dFdx(stoneLocal),dy=dFdy(stoneLocal);
  vec2 size=vec2(textureSize(pigment,0));
  vec2 sx=dFdx(st)*size,sy=dFdy(st)*size;
  float density=max(dot(sx,sx),dot(sy,sy));
  if(range>=34.)return original*tint;
  int kind=int(floor(2.*cut.z+.5));
  bool wood=kind==2, clay=kind==4||kind==5;
  bool metal=kind==3||kind==8;
  // Follow the baked key around each rotated and stretched bay. Keep this
  // broad modelling visible from the far end of the walk without brush taps.
  vec3 glaze=vec3(1.);
  float relief=1.-smoothstep(14.,34.,range);
  if(kind==1 || kind==0 || metal){
    vec3 normal=cross(dx,dy);
    normal*=(gl_FrontFacing?1.:-1.)/max(length(normal),1.e-12);
    glaze=mix(glaze,chiselLight(original*tint,normal),relief*(metal?.52:1.));
  }
  float strength=1.-smoothstep(1.15,7.5,range);
  if(strength<=0.)return original*tint*glaze;
  mat2 sweep=wood?mat2(.87,-.043,.02,3.25):
             clay?mat2(1.52,.12,-.21,2.28):mat2(1.67,.18,-.26,1.91);
  if(metal)sweep=mat2(2.21,.08,-.19,2.76);
  mat2 nib=wood?mat2(2.45,.09,-.21,6.3):
           clay?mat2(3.86,-.42,.49,5.82):mat2(3.4,2.35,-1.93,4.88);
  vec3 lead=textureGrad(courtPlate,sweep*p,sweep*du,sweep*dv).rgb-.5;
  vec3 line=textureGrad(courtPlate,nib*p+.31,nib*du,nib*dv).rgb-.5;
  float close=1.-smoothstep(.009,.34,density);
  vec3 base=original;
  if(close>.001 && kind!=0){
    vec2 drag=vec2(lead.g+line.b,lead.r+.44*line.g);
    vec3 wash=courtWash(st+drag*.82/size,size);
    base=mix(base,wash,close*(kind==9?.31:.9));
  }
  base*=tint*glaze;
  float ink=lead.r+.61*lead.g+.54*lead.b+.36*line.r+.34*line.g+.33*line.b;
  float scrape=smoothstep(.105,.345,lead.b+.46*line.b+.1*lead.g);
  if(wood)ink+=.52*lead.g+.32*line.g;
  if(!clay)strength*=.78+.22*smoothstep(.02,.09,cut.w);
  if(kind==9)strength*=.43;
  if(kind==0||kind==6)strength*=.57;
  vec3 cool=vec3(.0028,.004,.0047);
  vec3 sun=vec3(1.,.83,.59);
  vec3 stroke=(base*vec3(.87,.99,1.04)+cool)*ink;
  stroke+=sun*(base*.26+.011)*scrape;
  stroke+=vec3(-.16,.037,.23)*(base+.005)*(lead.g-line.r);
  // Conserve the darkest passages of paint under the eaves.
  stroke*=.52+.48*smoothstep(.004,.081,dot(base,vec3(.27,.61,.12)));
  if(kind==1){
    // Only the four shrines and the tank shelter have these riser heights.
    // Use the cut width to exclude the separately modelled lime nosings.
    bool pool=abs(cut.w-.15475)<.00012;
    if((pool || abs(cut.w-.164)<.00012) && stoneLocal.z>(pool?1.87:2.83)
       && abs(stoneLocal.x)<(pool?.756:1.05)){
      float span=max(length(dx),length(dy));
      vec2 band=vec2(stoneLocal.x,mod(stoneLocal.y,cut.w)-.058);
      stroke+=base*(lotusBand(band,span,ink)-1.);
    }
  }else if(metal || kind==9){
    // Leave the outlines of the mural intact. Broken shell-gold catches
    // on the painted jewellery, raised brass and exposed copper.
    float gold=smoothstep(.024,.24,base.r-base.b)*smoothstep(.04,.37,base.g);
    float leaf=smoothstep(.075,.29,lead.g+.64*line.b+.3*lead.r);
    float catchLight=(gold+(kind==3?.26:0.))*leaf*(1.-.6*lamplight);
    stroke+=vec3(1.,.78,.41)*(.39*base+.031)*catchLight;
  }
  if(clay){
    // A short dark overlap and a broken sunlit lip. The coordinate runs
    // across every facet in the same course, including the curved ridge.
    float pitch=kind==4?.383:.45;
    float phase=p.x+.0021*lead.r+.0012*lead.b;
    float joint=(fract(phase/pitch+.5)-.5)*pitch;
    float footprint=max(abs(du.x)+abs(dv.x),.00032);
    float edge=(1.-smoothstep(.003,.017,footprint));
    float seam=1.-smoothstep(.0007,.0028+footprint,abs(joint+.0014));
    float rim=1.-smoothstep(.0007,.0038+footprint,abs(joint-.0036));
    float occlusion=1.-smoothstep(0.,.021,abs(joint+.004));
    stroke+=edge*((base+.023)*sun*rim*(.36+.62*lead.g+.53*line.b)
                    -base*(.41*seam+.16*occlusion));
    if(kind==4){
      // The roll beside the drainage channel runs the full length of
      // each pan. Keep the thin mineral streak on its raised shoulder.
      #ifdef COURT_HIP
        float width=(6.62-5.92*p.x/3.447)/28.;
      #else
        float width=14.4/66.;
      #endif
      float roll=fract((p.y+.0011*lead.g)/width+.5)-.5;
      float span=max(length(vec2(du.y,dv.y)),.0004);
      float glint=1.-smoothstep(.0007,.004+span,abs((roll-.18)*width));
      float groove=1.-smoothstep(.0009,.007+span,abs(roll*width));
      stroke+=(1.-smoothstep(.018,.08,span/width))*
        ((base+.014)*sun*glint*(.19+.44*lead.g)-base*.31*groove);
    }
  }
  return max(base*.31,base+strength*stroke);
}
`

// Only the ten close materials opt in. Keep the game's light, haze,
// reflection, display transform and distance sampler intact.
export function finishSurface(material,plate,hip){
  if(!plate)return
  if(hip)material.defines.COURT_HIP=1
  material.uniforms.courtPlate={value:plate}
  material.vertexShader='attribute vec4 _reed;\n'+frame+
    material.vertexShader.replace('void main(){','void main(){\n  cut=_reed*(32767./4000.);\n  stoneLocal=position;')
  material.fragmentShader=material.fragmentShader
    .replace('void main(){',surface+'\nvoid main(){')
    .replace('vec3 linearPaint=tint*paint.rgb;', 'vec3 linearPaint=courtSurface(paint.rgb,dist);')
}
