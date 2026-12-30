import { CanvasTexture, RepeatWrapping } from '../vendor/three.js'

export async function loadGrain(){
  if(typeof Image==='undefined')return null
  try{
    const image=new Image()
    image.src=new URL('../paint/palace-grain.png',import.meta.url).href
    await image.decode()
    const grain=new CanvasTexture(image)
    grain.flipY=false
    grain.wrapS=grain.wrapT=RepeatWrapping
    return grain
  }catch(error){
    console.warn('Using the baked palace paint',error)
    return null
  }
}

// _CRAFT is the two-component unsigned short frame in Palace.glb.
// Decode the medium before interpolation. Only the two metric coordinates
// vary over a face. All three pitches share the same frame at their joins.
const frame=`
attribute vec2 _craft;
centroid varying vec3 grainFrame;
void palaceFrame(){
  float medium=floor(_craft.y/8192.);
  float across=_craft.y-8192.*medium;
  float v=medium>=3. && medium<=5. ? (across-1900.)/80. :
    (across-64.)/(medium==7.?128.:512.);
  grainFrame=vec3((_craft.x-32768.)/256.,v,medium);
}`

const surface=`
uniform sampler2D palaceGrain;
centroid varying vec3 grainFrame;
// Retrace the two rice-flour drawings laid out in the original paint bake.
// Filter the rubbed edges in metres. The grain erodes the stroke locally.
vec3 kolam(vec3 base,vec2 p,float dry,float detail){
  vec2 centre=p+vec2(0.,p.y < -10.?14.:5.79);
  float radius=length(centre)+dry*.008;
  if(radius>1.34)return base;
  float theta=atan(centre.y,centre.x+.00001);
  float petal=.73+.27*cos(8.*theta);
  float line=min(abs(radius-petal),abs(radius-petal+.11));
  line=min(line,min(abs(radius-.26),min(abs(radius-1.26),abs(radius-1.145))));
  float dotRadius=length(centre-.27*round(centre/.27));
  float aa=max(.001,length(fwidth(centre))*.5);
  float chalk=1.-smoothstep(.016-aa,.022+aa,line);
  float dots=(1.-smoothstep(.026-aa,.036+aa,dotRadius))*(1.-smoothstep(.93,1.16,radius));
  float rub=texture2D(palaceGrain,p*4.36).b;
  float weight=detail*clamp(.24+dry*.78+.45*rub,.0,.76);
  float lit=smoothstep(.056,.42,base.g);
  vec3 flour=mix(vec3(.226,.3,.265),vec3(.99,.85,.54),lit);
  vec3 earth=mix(vec3(.13,.025,.014),vec3(.55,.102,.02),lit);
  base=mix(base,earth,weight*.55*(1.-smoothstep(.043-aa,.051+aa,abs(radius-1.201))));
  return mix(base,flour,weight*max(chalk,dots));
}
vec3 palaceSurface(vec3 colour,float range){
  float k=floor(grainFrame.z+.5);
  if(k==0. || range>=72.)return colour;
  // Read the sun already painted into the atlas. Keep the broad washes
  // visible across a court, fading back to the skyline before the swap.
  float wash=1.-smoothstep(32.,72.,range);
  float light=colour.r-.64*colour.b;
  if(k==1.){
    float sun=smoothstep(.032,.36,light);
    vec3 fired=colour*mix(vec3(1.28,.82,.96),vec3(1.09,.79,.74),sun);
    colour=mix(colour,fired+vec3(.012,.001,.003),wash);
  }else if(k==2.){
    float resin=smoothstep(.008,.135,colour.r);
    vec3 teak=colour*mix(vec3(1.09,.78,.82),vec3(1.19,1.04,.81),resin);
    teak+=vec3(.062,.019,.003)*resin;
    colour=mix(colour,teak,wash);
  }else if(k==4.){
    // The narrow stripes cast by the louvres only partly cover a baked
    // texel. Lift those half-lit marks and hold the jade between them.
    float beam=smoothstep(.009,.166,light);
    vec3 floorPaint=colour*mix(vec3(.73,.94,1.08),vec3(1.03,.99,.89),beam);
    floorPaint+=vec3(.242,.139,.042)*beam*(1.-smoothstep(.18,.64,colour.r));
    colour=mix(colour,floorPaint,wash);
  }
  if(range>=42.)return colour;
  vec2 p=grainFrame.xy;
  // Brush passes become finer as the eye approaches. Filter the same
  // anchored impressions in the mirror and the main camera.
  float touch=1.-smoothstep(1.,7.,range);
  float fine=1.-smoothstep(.31,1.53,range);
  float detail=1.-smoothstep(18.,42.,range);
  float ink=0.,warm=0.;
  if(k==1.){
    // Twelve clay pans across, eight courses up. Run the small strokes
    // from the nose to the crown. Vary the glaze independently of the cut.
    vec2 uv=p/vec2(2.676,2.736);
    float tooth=texture2D(palaceGrain,p.yx*vec2(.19,.79)).b-.5;
    float clay=texture2D(palaceGrain,uv).r-.5;
    // Pick out the chipped lip of the overlap in peach slip. Let the
    // longer strokes skip a few lips and run over the next course.
    float lip=smoothstep(.106,.31,clay+.25*tooth);
    colour+=vec3(.143,.103,.046)*lip*detail*smoothstep(.018,.31,light);
    ink=1.68*clay+.51*tooth;
    warm=.68*tooth+.32*clay;
    p=p.yx;
  }else if(k==2. || k==7.){
    // The woven fascia in the first strip of the atlas holds twenty
    // diamonds. Repeat those 8.2 metres along a walk instead of stretching
    // one strip the width of the wing. Take derivatives before wrapping.
    if(k==7. && st.y<.015 && st.x>.104 && st.x<.246){
      float course=p.x/8.2;
      vec2 d=vec2(.14*course,st.y);
      float stretch=fwidth(d.x)/max(.000001,fwidth(st.x));
      vec2 border=vec2(.105+.14*fract(course),st.y);
      vec3 thread=textureGrad(pigment,border,dFdx(d),dFdy(d)).rgb;
      colour=mix(colour,tint*thread,smoothstep(1.35,1.6,stretch)*(1.-smoothstep(22.,42.,range)));
    }
    vec3 wood=texture2D(palaceGrain,p*vec2(.21,.93)).rgb;
    float fibre=wood.g-.5;
    float burnish=smoothstep(.082,.27,fibre+.37*(wood.b-.5));
    float amber=smoothstep(.008,.19,colour.r);
    colour+=vec3(.112,.061,.014)*burnish*detail*(.063+.937*amber);
    ink=(1.17*fibre+.38*(wood.b-.5))*(k==7.?.49:1.);
    warm=.47*fibre;
    if(touch>0. && k==2.){
      // Ribbons in the grain, with the short split ends picking up gold.
      vec2 along=p*vec2(.76,3.75);
      along.y+=.027*sin(7.*p.x+4.*p.y)+.014*(wood.b-.5);
      vec3 cut=texture2D(palaceGrain,along).rgb;
      float tip=smoothstep(.64,.86,cut.g+.15*(wood.b-.5));
      colour+=vec3(.082,.049,.019)*tip*touch*(.13+.87*amber);
      ink+=touch*(cut.g-.5)*.54;
    }
  }else{
    // Pull the floor strokes along the baked sun vector (-.72,-.94).
    vec2 drag=k==4.?mat2(.608,-.794,.794,.608)*p*vec2(.137,.54):p*vec2(.53,.77);
    vec3 stone=texture2D(palaceGrain,drag).rgb;
    ink=(stone.b-.5)*.69;
    warm=(stone.b-.5)*.15;
    if(k==4.){
      float glint=smoothstep(.57,.79,stone.g+.35*(stone.b-.5));
      float spill=smoothstep(.003,.101,light)*(1.-smoothstep(.26,.78,light));
      colour+=vec3(.211,.149,.06)*glint*spill*detail;
      if(touch>0. && abs(p.x)<1.4)colour=kolam(colour,p,stone.b-.5,touch);
    }
    if(k>=3. && k<=5.){
      // Match the setting-out lines used for the long stones in the bake.
      vec2 bay=k==5.?vec2(.48,.176):k==4.?vec2(1.785,.994):vec2(2.08,1.22);
      vec2 q=p/bay;
      q.x+=.5*mod(floor(q.y),2.);
      vec2 edge=(.5-abs(fract(q)-.5))*bay;
      float seam=min(edge.x,edge.y)+.006*(stone.b-.5);
      float aa=max(.001,fwidth(seam));
      float joint=1.-smoothstep(.001-aa,.005+aa,seam);
      float lip=1.-smoothstep(.004-aa,.011+aa,seam);
      ink+=(.12*lip-.37*joint)*(1.-smoothstep(.002,.021,aa));
    }
  }
  if(touch>0.){
    vec3 stroke=texture2D(palaceGrain,p*vec2(1.69,2.31)).rgb;
    ink+=touch*((stroke.b-.5)*.51+(stroke.g-.5)*.21);
    warm+=touch*(stroke.b-.5)*.11;
    if(fine>0.)ink+=fine*.23*(texture2D(palaceGrain,p*vec2(5.09,7.81)).b-.5);
  }
  vec3 change=vec3(ink)+warm*vec3(.67,.04,-.93);
  return colour*max(vec3(.19),1.+change*detail);
}`

export function palacePaint(material,grain){
  material.uniforms.palaceGrain={value:grain}
  grain.anisotropy=Math.min(8,material.uniforms.pigment.value.anisotropy)
  // Keep the game's shadow, atmospheric colour and reflection pipeline.
  material.vertexShader=frame+material.vertexShader
    .replace('void main(){','void main(){ palaceFrame();')
    .replace('varying vec2 st;', 'centroid varying vec2 st;')
  material.fragmentShader=material.fragmentShader
    .replace('void main(){',surface+'\nvoid main(){')
    .replace('tint*paint.rgb','palaceSurface(tint*paint.rgb,dist)')
    .replace('varying vec2 st;', 'centroid varying vec2 st;')
}
