import * as T from '../vendor/three.js'
import { modelLoader } from '../models.mjs'
import { perspective, viewDepth } from '../renderer.mjs'
import { valleyMist } from '../mist.mjs'
import { width, depth, margin, spacing, scale, west, north, lotusCourt } from './plan.mjs'
import { addTerrain, obstacles, relief } from './ground.mjs'
import { fineGrass, grassMask, meadow } from './meadow.mjs'
import { cascadeSurfaces } from './cascades.mjs'
import { groves } from './groves.mjs'
import { closePlanting, reach, rootShade } from './brush.mjs'
import { lotusLevels } from './temple.mjs'
import { lotusPaint } from './lotus-paint.mjs'
import { loadPrecinct } from './precinct.mjs'
import { buildDistricts } from './build.mjs'
import { loadMarket } from './market.mjs'
import { loadCrossings } from './crossings.mjs'
import { loadVillage } from './village.mjs'
import { loadPalace } from './palace.mjs'
import { loadPavilion } from './pavilion.mjs'
import { pathMarks, thresholds } from './paths.mjs'
import { lampStands } from './lamps.mjs'
import { lotusRipples } from './ripples.mjs'

// The scenery uses the same display-space paint as the sky and river.
// The glTFs already have their own light painted into the pigment.
// A fine blade may cover a single MSAA sample. Interpolating at the pixel
// centre outside that triangle can turn a dark edge into a bright speck.
const surface = `
#if !defined(GRASS) && !defined(SPRAYS)
varying vec3 world, tint, slope;
varying vec2 st;
#else
centroid varying vec3 world, tint, slope;
centroid varying vec2 st;
#endif
`
const vertexShader = surface + `
#if defined(BRUSH) && !defined(SIMPLE_PLANTS)
varying float brushRange;
attribute vec4 growth;
uniform float aerial;
uniform bool casting;
uniform float seconds;
#elif defined(GRASS)
attribute vec3 foot;
attribute vec4 arc, stain, offset;
attribute vec2 grade;
uniform float seconds;
#endif
uniform vec3 bird;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  tint=color.rgb;
  st=uv;
  #ifdef GRASS
    float t=position.y;
    vec3 ink=.01*stain.xyz;
    bool fine=offset.z>0.;
    float reach=fine?${fineGrass.toFixed(1)}:stain.w;
    vec2 stepXZ=offset.xy+vec2(-offset.y,offset.x)*ink.z*.54;
    vec3 base=foot+vec3(stepXZ.x,dot(grade*.02,stepXZ),stepXZ.y);
    float d=length(base-bird);
    float spread=1.-smoothstep(.52*reach,reach,d);
    // Fold aside under a skimming wing. The foot never slides.
    float lift=mix(.17,1.,smoothstep(.07,.39,d));
    vec2 lean=arc.xz;
    float height=arc.y;
    if(fine){
      height=min(.19,arc.y)*offset.z;
      lean=.83*arc.xz+stepXZ*min(.92,6.*height)+vec2(arc.z,-arc.x)*offset.w*.32;
      ink.x*=.79+.19*offset.z+.046*offset.w;
    }
    vec2 dir=lean/max(.0001,length(lean));
    vec2 side=vec2(-dir.y,dir.x)+dir*(ink.z*(1.4*t-.55));
    float wide=abs(arc.w);
    bool seed=!fine && arc.w<0.;
    float profile=seed ? (t>.7?2.6:.27) : .71+.55*t;
    vec2 bow=lean*t*(.22+.78*t);
    float wind=sin(.94*seconds+foot.x*.98+foot.z*1.23);
    bow+=vec2(1.,.55)*(.062*arc.y*t*t*wind);
    bow+=wide*(side*position.x*profile-dir*position.z);
    float curve=seed?.12:.81+.27*ink.z;
    float rise=height*t*(1.+curve*(1.-t))*lift;
    if(!seed)rise-=length(lean)*.145*t*t*t*t*lift;
    p.xyz=base+spread*vec3(bow.x,rise,bow.y);
    // Share a value across the clump, then pick out the midrib and lip.
    float catchLight=.18*position.z-.082*position.x*(1.+ink.z);
    tint=vec3(ink.x+catchLight,ink.y,seed?smoothstep(.57,.78,t):0.);
    st=vec2(t,position.x);
  #elif defined(BRUSH) && !defined(SIMPLE_PLANTS)
    brushRange=growth.w;
    // Use the bird in both passes, including the mirrored river view.
    #ifdef SPRAYS
      // A shoot opens about its stem, so its petals stay in proportion.
      float nearView=1.-smoothstep(.5*growth.w,growth.w,length(p.xyz-growth.xyz-bird));
      p.xyz-=growth.xyz*(1.-nearView);
    #else
      float nearView=casting ? 0. : (1.-aerial)*(1.-smoothstep(.5*growth.w,growth.w,length(p.xyz-bird)));
      p.xyz+=growth.xyz*nearView;
      tint*=1.-.17*nearView;
      if(uv.y>.5 && uv.y<.75 && dot(growth.xyz,growth.xyz)>.0){
        tint=mix(tint,vec3(.074,.24,.19)+tint*.16,.91*nearView);
      }
    #endif
    // A passing gust moves whole crowns first, then the light tips.
    // The same world phase is used in the mirror. Root edges stay put.
    if(!casting && aerial==0.){
      float lip=fract(uv.y*4.);
      float wind=sin(dot(p.xz,vec2(.35,.24))+.68*seconds);
      float flick=sin(p.x*1.17-p.z*.66+seconds*1.45+.64*wind);
      float give=smoothstep(.04,.96,lip)*smoothstep(.06,.68,p.y);
      #ifdef SPRAYS
        give*=.6*nearView*smoothstep(0.,.26,length(growth.xyz));
      #endif
      p.xyz+=give*(.059*wind+.018*flick)*vec3(1.,.44*wind,-.46);
    }
  #endif
  world=p.xyz;
  #ifdef LOTUS_STONE
    // This unlit export has no normals. Differentiate the stone near
    // its local origin to keep precision at the bird's shortest range.
    slope=mat3(modelMatrix)*position;
  #else
    slope=normal;
  #endif
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const fragmentShader = surface + `
#if defined(BRUSH) && !defined(SIMPLE_PLANTS)
varying float brushRange;
#endif
uniform sampler2D pigment, strokes, shadows;
uniform vec3 bird;
uniform sampler2D shoots;
#if defined(BANK) || defined(GRASS)
uniform sampler2D roots;
#endif
#ifdef BANK
uniform sampler2D turf, lawn, sward, litter;
uniform vec3 turfBounds;
#endif
uniform mat4 lightMatrix;
uniform bool casting;
uniform float cutoff;
uniform vec2 span;
uniform float aerial;
uniform float seconds;
uniform float lamplight;

${valleyMist}
${lotusPaint}
float tap(vec3 proj,vec2 offset) {
  vec2 depth=texture2D(shadows,proj.xy+offset).rg;
  return smoothstep(.00017,.00046,proj.z-depth.r-depth.g/255.);
}
#if defined(BANK) || defined(BRUSH) || defined(PLANT) || defined(GRASS) || defined(GRANITE)
#define SOFT_SHADOW
// Interpolate the four light tests, not the depths of unrelated surfaces.
// That keeps a thin shadow moving smoothly across paving at grazing angles.
float occlusion(ivec2 xy,float z) {
  vec2 depth=texelFetch(shadows,xy,0).rg;
  return smoothstep(.00017,.00046,z-depth.r-depth.g/255.);
}
#endif
float shadow(vec3 p) {
  vec3 proj=(lightMatrix*vec4(p,1.)).xyz*.5+.5;
  if(any(greaterThan(abs(proj.xy-.5),vec2(.499))))return 0.;
  #ifdef SOFT_SHADOW
    vec2 grid=proj.xy*vec2(textureSize(shadows,0))-.5;
    ivec2 i=ivec2(floor(grid));
    vec2 f=fract(grid);
    float a=mix(occlusion(i,proj.z),occlusion(i+ivec2(1,0),proj.z),f.x);
    float b=mix(occlusion(i+ivec2(0,1),proj.z),occlusion(i+ivec2(1,1),proj.z),f.x);
    return mix(a,b,f.y);
  #else
    return tap(proj,vec2(0.));
  #endif
}

// Blend orthogonal stroke fields by surface orientation. All faces use
// the same world-space paint, including the sides of leaves and stones.
float scumble(vec3 n,vec2 frequency){
  vec3 w=n*n;
  vec3 paint=vec3(texture2D(strokes,world.zy*frequency).r,
                  texture2D(strokes,world.xz*frequency).r,
                  texture2D(strokes,world.xy*frequency).r);
  return dot(paint,w)-.5;
}

// Treat a whole hedge as one painted shape. A pool of sun continues
// across its many leaves in the same direction as the shadow map.
#if defined(BRUSH) || defined(PLANT) || defined(BANK) || defined(THICKET) || defined(FIG) || defined(CROWN) || defined(GRASS)
float groveShade(vec3 p){
  return 1.-smoothstep(40.,83.,length((p.xz-vec2(182.4,6.6))*vec2(.96,1.2)));
}
vec3 leafColour(vec3 paint, float shade){
  vec2 plane=world.xz-world.y*vec2(.602,.742);
  vec2 brushUV=mat2(.78,-.62,.62,.78)*plane;
  float broad=texture2D(strokes,brushUV*vec2(.011,.005)).r-.5;
  float dry=texture2D(strokes,brushUV*vec2(.082,.047)).r-.5;
  float flecks=texture2D(strokes,brushUV*vec2(.35,.21)).r-.5;
  float under=groveShade(world)*(1.-smoothstep(13.,30.,world.y));
  float gap=.415+1.46*broad+.44*dry+.18*flecks-.45*shade-.095*under;
  float beam=smoothstep(.49,.73,gap);
  float value=dot(paint,vec3(.29,.59,.12));
  #ifdef THICKET
    // The packed garden uses linear vertex colours.
    float leaf=1.;
  #else
    float leaf=smoothstep(.002,.077,tint.g-tint.r);
  #endif
  float tip=smoothstep(.215,.54,value+.09*dry);
  // Read the green as a single mass first. Shift both its dark and
  // light planes together. Isolated tips above the wash catch pale straw.
  float light=smoothstep(.025,.67,gap+.28*value);
  vec3 cool=mix(vec3(.026,.080,.149),vec3(.125,.414,.329),tip);
  vec3 warm=mix(vec3(.107,.236,.144),vec3(.635,.749,.246),tip);
  vec3 base=mix(cool,warm,light);
  vec3 pigment=mix(paint*vec3(.56,.85,1.01),paint*vec3(1.14,1.07,.75),light);
  vec3 glaze=mix(pigment,base,.34);
  glaze+=vec3(.215,.158,.046)*beam*tip;
  glaze+=vec3(.076,.088,.059)*(dry+.35*flecks)*(.27+tip);
  float scuff=smoothstep(.62,.80,gap+.58*flecks)*smoothstep(.31,.59,value);
  glaze=mix(glaze,vec3(1.,.927,.53),scuff*.42);
  vec3 bloom=paint*mix(vec3(1.13,1.02,.90),vec3(.77,.79,.99),shade);
  bloom+=step(.08,paint.r-paint.g)*vec3(.11,.047,.013)*beam;
  return mix(bloom,glaze,leaf);
}
#endif

// A cutout edge should cover a fraction of the display samples when it
// crosses a pixel. The shadow map and mirror still need a binary mask.
float leafEdge(float a){
  #ifdef LEAF_AA
    if(!casting && cameraPosition.y>0. && cutoff>0.){
      float feather=clamp(.52*fwidth(a),.01,min(cutoff,.29));
      return smoothstep(cutoff-feather,cutoff+feather,a);
    }
  #endif
  return step(cutoff,a);
}

void main(){
  if(world.y<0.)discard;
  #ifdef KOLAM
    if(casting || aerial==1. || any(greaterThan(abs(st-.5),vec2(.49))))discard;
    vec4 flour=texture2D(pigment,(st+tint.xy)*.5);
    float worn=texture2D(strokes,world.xz*.92).r;
    if(flour.a<.22+.26*worn+smoothstep(19.,46.,distance(cameraPosition,world)))discard;
    float sun=1.-shadow(world+vec3(.0,.12,.0));
    vec3 rice=flour.rgb*mix(vec3(.56,.63,.72),vec3(1.,.96,.86),sun);
    gl_FragColor=vec4(rice*(.9+.21*worn),1.);
    return;
  #else
  float coverage=1.;
  #ifdef BRUSH
    // Kadali's embedded glTF atlas starts at the top of the image.
    vec4 mark=texture2D(pigment,vec2(st.x,1.-st.y));
    #if !defined(SPRAYS) && !defined(SIMPLE_PLANTS)
      if(!casting && aerial==0.){
        float range=length(world-bird);
        float reveal=1.-smoothstep(.5*brushRange,brushRange,range);
        if(st.y>.5 && reveal>0.){
          // Cut windows through the broad underpainting with individual
          // leaf silhouettes. Leave the colour and shadow of the wash.
          vec4 leaves=texture2D(shoots,vec2(st.x,mod(1.-st.y,.25)));
          // Break the alpha threshold along painted strokes, so a whole
          // card never opens on a single frame in the middle of a glide.
          float tooth=texture2D(strokes,st*3.1).r-.5;
          float cut=reveal+2.8*tooth*reveal*(1.-reveal);
          mark.a*=mix(1.,leaves.a,clamp(cut,0.,1.));
          mark.rgb*=mix(vec3(1.),vec3(.6)+leaves.rgb,reveal);
        }else if(st.y>.25 && st.y<.5 && reveal>0.){
          // Upright touches of paint become stemmed sprays as the bird
          // reaches the crown. The two atlases share a four-column grid.
          vec4 sprig=texture2D(shoots,vec2(st.x,1.-st.y-(st.x<.5?.5:0.)));
          vec3 paint=st.x<.5 ? .28+sprig.rgb : vec3(.19+.97*sprig.r);
          mark=mix(mark,vec4(paint,sprig.a),reveal);
        }
      }
    #endif
    coverage=leafEdge(mark.a);
    if(coverage<=0.)discard;
  #elif defined(PAINTED)
    vec4 paint=texture2D(pigment,st);
    #ifdef LOTUS_STONE
      paint.rgb=carvedStone(paint.rgb);
    #endif
    #if defined(CROWN) || defined(THICKET)
      coverage=leafEdge(paint.a);
      if(coverage<=0.)discard;
    #else
      if(paint.a<cutoff)discard;
    #endif
    #if defined(THICKET) && !defined(SIMPLE_PLANTS)
      // The tank garden uses a four-column atlas of large painted
      // silhouettes. Open it into sprays, retaining its original wash.
      float range=length(world-bird);
      if(!casting && aerial==0. && range<${reach.toFixed(1)}){
        // The brush sheets alternate upright and horizontal dabs.
        // Shear the leaf rows so their edges cannot form a grid.
        vec2 cell=mat2(7.8,.84,-1.59,8.2)*st;
        cell.x+=.31*sin(cell.y*2.7);
        vec2 tile=vec2(mod(floor(cell.x)+3.*floor(cell.y),4.),0.);
        vec4 sprig=texture2D(shoots,(tile+.02+.96*fract(cell))*.25);
        float reveal=1.-smoothstep(${(reach/2).toFixed(1)},${reach.toFixed(1)},range);
        float tooth=texture2D(strokes,st*1.91).r;
        float edge=leafEdge(sprig.a);
        if(reveal>.19+.49*paint.r+.29*tooth)coverage=min(coverage,edge);
        if(coverage<=0.)discard;
        paint.rgb*=mix(vec3(1.),.72+.68*sprig.rgb,reveal);
      }
    #endif
  #endif
  if(casting){
    // lightMatrix and the river both use increasing distance from the sun.
    #ifdef USE_REVERSED_DEPTH_BUFFER
      float d=(1.-gl_FragCoord.z)*255.;
    #else
      float d=gl_FragCoord.z*255.;
    #endif
    gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);
    return;
  }
  #if defined(BRUSH) || defined(CROWN) || defined(THICKET)
    // Keep the chase camera clear when crossing a branch. Break up only
    // the innermost edge, in the plant's own texture coordinates.
    #ifdef SPRAYS
      float clearance=.35;
    #elif defined(THICKET)
      float clearance=3.9;
    #else
      float clearance=1.38;
    #endif
    if(aerial==0. && length(world-bird)<clearance){
      float rag=texture2D(strokes,st*2.).r;
      float edge=length(world-bird)/clearance+.12*(.5-rag);
      #ifdef LEAF_AA
        if(cameraPosition.y>0.)coverage*=smoothstep(.45,.93,edge);
        else if(edge<.69)discard;
        if(coverage<=0.)discard;
      #else
        if(edge<.69)discard;
      #endif
    }
  #endif
  float dist=length(world-cameraPosition);
  vec3 col;
  #ifdef GRASS
    // st.y spans -1 to 1 across the blade. As it narrows below a pixel,
    // average the midrib and tip into the colour of the surrounding tuft.
    float narrow=smoothstep(.6,2.8,fwidth(st.y));
    float t=mix(st.x,.57,.78*narrow);
    vec3 bank=texture2D(pigment,.5+vec2(-world.x,world.z)/span).rgb;
    float root=texture2D(roots,.5-world.xz/span).r;
    float dry=texture2D(strokes,world.xz*vec2(.094,.18)).r-.5;
    float shade=shadow(world+vec3(.04,.12,.05));
    float sun=(1.-shade)*(1.-.68*groveShade(world))*(1.-.72*root);
    float tip=smoothstep(.36,.99,t);
    float straw=clamp(tint.g+.73*dry,0.,1.);
    vec3 base=mix(vec3(.056,.185,.154),bank*vec3(.61,.72,.54),.81);
    vec3 green=mix(vec3(.25,.49,.24),vec3(.68,.73,.244),straw);
    vec3 warm=mix(base,mix(bank,green,.65),smoothstep(.0,.73,t));
    warm+=tip*vec3(.119,.097,.061)*(.42+straw);
    vec3 cool=mix(vec3(.046,.099,.112),vec3(.17,.36,.237),t);
    cool=mix(cool,warm*vec3(.39,.64,.81),.43);
    col=mix(cool,warm,.92*sun);
    col=mix(col,mix(vec3(.43,.53,.29),vec3(.97,.85,.49),sun),tint.b);
    float tooth=texture2D(strokes,vec2(st.y*.19+world.x,.44*t+world.z)).r-.5;
    // The bottom of the blade continues the value of the grass below.
    vec3 footInk=mix(vec3(.082,.19,.142),bank*vec3(.65,.76,.71),sun);
    col=mix(footInk,col,smoothstep(.0,.47,t));
    col*=mix(tint.r,.86,.78*narrow)*(1.-.39*root)+.14*dry+.14*tooth;
  #elif defined(BRUSH)
    vec3 ink=sRGBTransferOETF(vec4(mark.rgb,1.)).rgb;
    float shade=shadow(world+vec3(.04,.16,.06));
    #ifdef SPRAYS
      // Keep each petal's ridges and pollen, with its hue supplied by the tree.
      if(st.y<.25 && st.x<.5){
        float value=dot(ink,vec3(.54,.32,.14));
        float centre=smoothstep(.21,.46,ink.g-ink.b);
        ink=mix(.31+vec3(.86,.83,.84)*value+ink*.079,
                vec3(1.2,1.26,.42),centre);
      }else if(st.y<.25 && st.x>.75){
        ink=vec3(.93);
      }else{
        ink=.41+ink*.91;
      }
    #endif
    col=leafColour(tint*ink,shade);
  #elif defined(PAINTED)
    vec3 linearPaint=tint*paint.rgb;
    #if defined(TEMPLE) || defined(GROVE) || defined(PALACE)
      // The Blender preview mixes atmospheric colour in linear light.
      #ifdef PALACE
        float veil=.105*clamp((dist-11.)/118.,0.,1.);
        vec3 sky=vec3(.239,.488,.548);
      #elif defined(TEMPLE)
        float veil=.078*clamp((dist-16.)/139.,0.,1.);
        vec3 sky=vec3(.239,.488,.548);
      #else
        float veil=.49*clamp((dist-54.)/98.,0.,1.);
        vec3 sky=vec3(.374,.701,.728);
      #endif
      linearPaint=mix(linearPaint,sky,veil*(1.-aerial));
    #endif
    col=sRGBTransferOETF(vec4(linearPaint,1.)).rgb;
    #ifdef FIG
      // Reserve the warmest pigment for the shoulder facing open water.
      float value=dot(col,vec3(.275,.61,.115));
      col=mix(col,vec3(value)*vec3(.90,1.03,1.),.30-.17*smoothstep(.38,.73,value));
    #endif
    #ifdef THICKET
      vec3 wash=leafColour(col,shadow(world+vec3(.04,.16,.06)));
      col=mix(col,wash,.74);
    #endif
  #else
    #ifdef BANK
      vec2 uv=.5+vec2(-world.x,world.z)/span;
      col=texture2D(pigment,uv).rgb;
      vec3 n=normalize(slope);
      // Cut flagstones in the two precincts.
      vec2 plan=(.5*span-world.xz)/${scale}-${margin.toFixed(1)};
      bool temple=all(lessThan(abs(plan-vec2(1349.,426.)),vec2(171.,141.)));
      bool palace=all(lessThan(abs(plan-vec2(778.,133.)),vec2(324.,118.)));
      if(temple || palace){
        vec2 tile=world.xz*vec2(.65,1.17);
        vec2 joint=abs(fract(tile)-.5);
        float bevel=smoothstep(.48,.50,max(joint.x,joint.y))*(1.-smoothstep(12.,65.,dist));
        float variation=fract(sin(dot(floor(tile),vec2(17.1,82.7)))*1361.);
        col=vec3(.87,.70,.51)+variation*.06-bevel*.19;
        if(temple){
          // Deep shade on the sides, a narrow warm stone walk to the tank.
          float grain=texture2D(strokes,world.xz*vec2(.08,.14)).r-.5;
          float edge=abs(plan.x-1349.+(plan.y-496.)*.26+grain*15.);
          float light=1.-smoothstep(10.,62.,edge);
          col=mix(vec3(.15,.245,.26),vec3(.77,.46,.25),light);
          col=col*(.82+.19*variation)+grain*.16-bevel*.11;
        }
      }
      col*=.79+.21*smoothstep(0.,.36,world.y);
    #else
      col=tint;
      #ifdef SMOOTH
        vec3 n=normalize(slope);
      #else
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
      #endif
    #endif
    float sun=dot(n,normalize(vec3(.56,.93,.69)));
    vec2 grainUV=world.xz*.26+world.y*vec2(.053,.42);
    float brush=texture2D(strokes,grainUV).r-.5;
    float grain=texture2D(strokes,grainUV*4.7).r-.5;
    #if defined(GRANITE) || defined(PLANT)
      // Bias along the light instead of the normal, which can flip
      // between the ends of a folded two-sided planting surface.
      float shade=shadow(world+vec3(.036,.06,.045));
      brush=scumble(n,vec2(.25,.38));
      grain=scumble(n,vec2(1.14,1.66));
    #else
      float shade=shadow(world+n*.05);
    #endif
    float light=(.29+.71*max(0.,sun))*(1.-shade);
    col=col*(vec3(.53,.61,.78)+vec3(.66,.54,.35)*light)
       +vec3(.018,.022,.041)*(1.-light)+.13*brush+.072*grain;
    #ifdef PLANT
      // Pigment carries the broad shadows. Use a softer slope response on
      // folded, two-sided leaves and introduce lengthwise scumbles on wood.
      float facing=.23+.77*abs(sun);
      float fill=mix(.29,.94,facing)*(1.-.67*shade);
      vec2 barkUV=vec2(.47*world.x+.26*world.z,.102*world.y-.08*world.z);
      vec2 dab=.5+.43*sin(3.14*barkUV+vec2(brush,.27*grain));
      float tooth=texture2D(pigment,(vec2(1.,0.)+dab)*.25).r-.60;
      float levelFace=smoothstep(.35,.94,abs(n.y));
      tooth=mix(tooth,brush,.32+.68*levelFace);
      float warmth=smoothstep(.008,.14,tint.r-tint.g);
      float streak=mix(brush,tooth,warmth)*.14+.045*grain;
      col=tint*(vec3(.67,.72,.82)+vec3(.53,.45,.29)*fill)
          +vec3(.008,.012,.035)*(1.-fill)+streak*vec3(.97,.76,.56);
      col=leafColour(col,shade);
      // Loosely scumble the rolled edges of broad blades with the
      // grain, keeping bark and stone at their own local values.
      float blade=smoothstep(.065,.18,tint.g-tint.r);
      float fleck=smoothstep(.13,.24,brush+.31*grain);
      col+=blade*fleck*vec3(.079,.087,.042)*(.24+.76*fill);
    #endif
    #if defined(BANK) && !defined(SIMPLE_PLANTS)
      // Cool moss and leaf litter at the spring. Leave paths, crops
      // and stone paving elsewhere in the map at their painted hues.
      // Let the lawn deepen to reed green where it shelves into the
      // Queen's pool. Tie the band to the shore instead of the camera.
      vec2 basin=(plan-vec2(814.,567.))/vec2(151.,79.);
      float shore=(1.-smoothstep(.97,1.18,length(basin)))
                 *(1.-smoothstep(.14,1.4,world.y+.47*brush+.11*grain));
      vec3 moss=mix(vec3(.108,.17,.131),vec3(.428,.503,.194),light)*(.68+.33*world.y);
      col=mix(col,moss+.13*brush,.89*shore);
      float grass=smoothstep(.008,.065,col.g-col.r);
      float wet=groveShade(world)*grass;
      vec2 under=.5-world.xz/span;
      float meadow=texture2D(lawn,under).r*smoothstep(.02,.15,world.y);
      float nearLawn=meadow*(1.-smoothstep(36.,82.,dist))*(1.-aerial);
      if(nearLawn>0.){
        // Two scales of overlapping, tapering grass strokes. Bend both
        // with the same low-frequency waves as the living blades above.
        vec2 p=world.xz;
        float wave=sin(.95*p.x+.45*p.y+.87*sin(1.62*p.y));
        p+=vec2(.14*wave,.17*sin(1.4*p.y-.42*p.x));
        float locks=texture2D(sward,mat2(.86,-.51,.51,.86)*p*.32).r;
        float fine=texture2D(sward,mat2(.55,-.83,.83,.55)*p*.63).r;
        float value=.7*locks+.3*fine-.53;
        vec3 bank=texture2D(pigment,uv).rgb;
        float sunlight=(1.-shade)*(1.-.68*groveShade(world));
        vec3 root=mix(vec3(.078,.188,.144),bank*vec3(.69,.78,.73),sunlight);
        vec3 tip=mix(vec3(.212,.39,.206),vec3(.63,.73,.279),sunlight);
        vec3 bed=mix(root,tip,clamp(.22+1.05*value+.088*wave,0.,1.));
        bed*=.96+.56*value+.17*brush;
        col=mix(col,bed,nearLawn);
      }
      if(aerial==0. && dist<29.){
        vec2 local=(world.xz-turfBounds.xy)/turfBounds.z;
        float tuft=texture2D(turf,local).r;
        float close=1.-smoothstep(16.,26.,length(world-bird));
        col*=1.-vec3(.54,.42,.31)*min(1.,tuft*1.34)*close;
      }
      float contact=texture2D(roots,under+vec2(brush,grain)*.48/span).r;
      float edge=contact+.69*brush+.29*grain;
      float shadeInk=.83*contact+.17*smoothstep(.25,.32,edge);
      col=mix(col,col*vec3(.24,.36,.49)+vec3(.009,.023,.042),grass*shadeInk);
      col=mix(col,col*vec3(.43,.68,.84)+vec3(.008,.012,.033),wet);
      if(dist<56. && !temple && !palace){
        // Interrupted ranks of pale gravel, with leaf litter concentrated
        // along the darker edge, leave the middle of the walk well worn.
        vec2 p=world.xz;
        vec3 bits=texture2D(litter,p*.134).rgb;
        vec3 small=texture2D(litter,mat2(.84,.54,-.54,.84)*p*.31).rgb;
        float swale=texture2D(strokes,p*vec2(.037,.068)).r;
        float lane=smoothstep(.028,.145,col.r-col.b)*(1.-meadow);
        float patchiness=smoothstep(.18,.63,swale+.37*brush);
        vec3 dabs=(bits.r-.50+.53*(small.r-.50))*vec3(.51,.454,.395);
        vec3 stone=col*(.79+.32*swale)+dabs*(.39+.61*patchiness);
        float loose=max(bits.g,small.g);
        vec3 petal=mix(vec3(.91,.418,.15),vec3(1.,.802,.301),swale);
        vec3 leaf=mix(petal,vec3(.33,.53,.184),step(loose,bits.b));
        stone=mix(stone,leaf*(.47+.62*light),max(loose,bits.b)*(.32+.62*patchiness));
        col=mix(col,stone,lane*(1.-smoothstep(28.,56.,dist)));
      }
    #endif
    #ifdef GRANITE
      // Broken warm faces above water, cool violet undercuts. A small
      // scale repeat supplies chisel marks while the planes stay broad.
      float drag=scumble(n,vec2(.16,.37));
      float grit=scumble(n,vec2(.8,1.18));
      float face=dot(n,normalize(vec3(.56,.93,.69)));
      float side=smoothstep(.25,.54,abs(face)+drag*.39);
      float key=(1.-.84*shade)*(.14+.86*side);
      vec3 rose=mix(tint,vec3(.49,.36,.32),.28);
      vec3 rock=mix(vec3(.18,.17,.225)+.24*rose,rose*vec3(1.25,1.26,1.19),key);
      float crown=smoothstep(.56,.83,abs(n.y)+drag*.6+.3*grit);
      rock=mix(rock,vec3(.74,.69,.48),crown*(.31+.38*key));
      vec2 lichen=vec2(world.x+.32*world.z,world.z-.32*world.x);
      float dab=texture2D(strokes,mat2(.47,.88,-.88,.47)*lichen*.56).r-.5;
      float moss=smoothstep(.046,.22,.71*brush+.71*dab+.47*drag+.24*grit)*crown;
      // Keep the tufts modelled on the spring boulders green as well.
      moss=max(moss,smoothstep(.04,.17,tint.g-tint.r)*smoothstep(.05,.24,tint.g-tint.b));
      if(dist<52.){
        // Thin interrupted mineral seams cross the broken faces. The
        // screen derivative softens the quartz as the camera pulls away.
        float layer=dot(world,vec3(.28,1.39,-.57))+.72*drag+.25*dab+.12*grit;
        float width=max(.012,fwidth(layer));
        float vein=1.-smoothstep(.016,.028+width,abs(fract(layer)-.5));
        float broken=smoothstep(-.13,.14,brush+dab+.4*grit);
        float close=1.-smoothstep(28.,52.,dist);
        rock+=vec3(.27,.21,.14)*vein*broken*close*(.62+.4*key);
        rock-=vec3(.09,.068,.051)*smoothstep(.1,.25,grit-.6*dab)*close;
      }
      rock=mix(rock,mix(vec3(.16,.26,.19),vec3(.58,.64,.24),key),moss);
      col=rock+.27*drag+.11*grit;
      col=mix(vec3(.105,.185,.165),col,smoothstep(.015,.22,world.y+.13*brush));
    #endif
  #endif
  #if defined(PLANT) || defined(GRANITE) || defined(BRUSH) || defined(CROWN) || defined(THICKET) || defined(FIG)
    // A fine layer of pigment breaks up magnified atlas texels. Keep
    // the modulation local and in proportion to the underlying value.
    float closePaint=1.-smoothstep(1.7,9.,dist);
    if(closePaint>0.){
      #if defined(PLANT) || defined(GRANITE)
        vec3 axis=n;
      #else
        vec3 axis=normalize(cross(dFdx(world),dFdy(world)));
      #endif
      float fibre=scumble(axis,vec2(2.7,4.1));
      float drag=scumble(axis,vec2(.84,1.42));
      col*=1.+closePaint*(.13*fibre+.095*drag);
    }
  #endif
  #ifdef STREAM_BANK
    gl_FragColor=vec4(col,world.y/16.);
    return;
  #endif
  // Leave a little colour in the deepest shade. Pick up the high planes
  // in honey light, before the air between the camera and the far bank.
  float luminance=dot(col,vec3(.28,.6,.12));
  float sunlight=smoothstep(.34,.83,luminance);
  col=mix(vec3(luminance),col,1.105);
  col+=vec3(.008,.018,.039)*(1.-smoothstep(.06,.40,luminance));
  col+=vec3(.083,.059,.008)*sunlight*(1.-.63*lamplight);
  float mist=1.-exp(-.00145*max(0.,dist-16.));
  #if defined(PALACE)
    mist=1.-exp(-.00145*max(0.,dist-129.));
  #elif defined(TEMPLE) || defined(GROVE)
    mist=1.-exp(-.00145*max(0.,dist-155.));
  #endif
  col=mix(col,vec3(.59,.806,.86),mix(mist,.018,aerial));
  #if defined(BRUSH) || defined(PLANT) || defined(BANK) || defined(THICKET) || defined(FIG) || defined(CROWN) || defined(GRASS)
    // Separate the backlit grove from the close silhouette. The short
    // distance falloff is local to the pool, including its reflection.
    float valley=smoothstep(28.,177.,dist)*(1.-aerial);
    col=mix(col,vec3(.25,.536,.666),(.385-.21*sunlight)*valley);
    float groveMist=groveShade(cameraPosition)*groveShade(world);
    float depth=smoothstep(32.,103.,dist)*(1.-aerial);
    col=mix(col,vec3(.27,.588,.69),.245*groveMist*depth);
    // Blue pools of moonlight behind the banyan props and over the
    // flowering island. The nearest trunks remain a dark silhouette.
    float moon=smoothstep(.56,1.,lamplight);
    if(moon>0.){
      float glade=smoothstep(5.,41.,dist)*(1.-smoothstep(67.,155.,dist));
      float low=1.-smoothstep(5.,26.,world.y);
      float canopy=texture2D(strokes,world.xz*.023-world.y*.012).r;
      float gap=smoothstep(.35,.86,canopy)*smoothstep(.12,.64,luminance);
      vec3 air=mix(vec3(.12,.037,.18),vec3(.07,.43,.67),gap);
      col+=moon*(air*glade*(.07+.48*low)+vec3(.018,.11,.26)*sunlight);
      #if !defined(BANK) && !defined(FIG)
        col+=moon*vec3(.23,.00,.24)*smoothstep(.15,.48,col.r-col.g);
      #endif
    }
  #endif
  #if defined(PAINTED) && !defined(GROVE) && !defined(FIG) && !defined(CROWN)
    // Pools of amber under the eaves. Apply before the night glaze so
    // the same colours follow the buildings into the water reflection.
    if(lamplight>0. && world.y<10.){
      vec2 bay=world.xz+vec2(.28,.17)*sin(world.zx*.54);
      vec2 offset=mod(bay+3.,6.)-3.;
      float level=world.y-2.9;
      float pool=exp(-.37*dot(offset,offset)-.45*level*level);
      float gold=smoothstep(.03,.4,col.r-col.b);
      float glow=.12*gold+.99*pool;
      col+=lamplight*glow*vec3(1.65,.53,.084)*(.38+col);
    }
  #endif
  gl_FragColor=vec4(throughMist(col,dist,world.y),coverage);
  #endif
}`

async function texture(name) {
  const image=new Image()
  image.src=new URL(name,import.meta.url)
  await image.decode()
  const t=new T.CanvasTexture(image)
  t.anisotropy=4
  t.wrapS=t.wrapT=T.RepeatWrapping
  return t
}

export function loadGardenAssets(asset,low=false) {
  const loader=modelLoader(low)
  return Promise.all([
    asset('the terrain',fetch(new URL('relief.bin',import.meta.url)).then(async response=>{
      if(!response.ok)throw new Error(response.statusText)
      return relief(new Uint8Array(await response.arrayBuffer()))
    })),
    asset('the riverbanks',texture('banks.webp')),
    low?null:asset('the grass',texture('turf.webp')),
    asset('the ripples',texture('../paint/ripples.webp')),
    asset('Lotus Court',loader.loadAsync('./models/lotus-court.glb')),
    asset('the flowering tree',loader.loadAsync('./models/kadali.glb')),
    asset('the temple garden',loader.loadAsync('./models/court-garden.glb')),
    asset('the banyan tree',loader.loadAsync('./models/aal.glb')),
    asset('the temple precinct',loadPrecinct(loader)),
    asset('the river market',loadMarket(loader)),
    asset('the bridges',loadCrossings(loader)),
    asset('the village',loadVillage(loader)),
    asset('the palace',loadPalace(loader)),
    asset('the pavilion',loadPavilion(loader)),
  ])
}

export async function makeGardens(scene,renderer,{full:fullQuality,low},antialias,assets,stage,directAtlases=false) {
  const [terrain,banks,sward,strokes,temple,tree,garden,fig,installPrecinct,installMarket,installCrossings,installVillage,installPalace,installPavilion]=assets
  await stage('terrain')
  const bed=new T.DataTexture(terrain.bytes,width/spacing+1,depth/spacing+1,T.RedFormat)
  bed.minFilter=bed.magFilter=T.LinearFilter
  bed.needsUpdate=true
  const group=new T.Group()
  group.name='Chola Water Gardens'
  const sun=new T.OrthographicCamera(-316,316,260,-260,1,1000)
  sun.position.set(280,465,345)
  sun.lookAt(0,0,0)
  sun.updateMatrixWorld()
  const lightMatrix=sun.projectionMatrix.clone().multiply(sun.matrixWorldInverse)
  const uniforms={
    lowMist:{value:new Float32Array(4)},
    casting:{value:true},shadows:{value:null},lightMatrix:{value:lightMatrix},
    strokes:{value:strokes},span:{value:new T.Vector2(width*scale,depth*scale)},
    aerial:{value:0},seconds:{value:0},bird:{value:new T.Vector3()},lamplight:{value:0},
  }
  const anisotropy=Math.max(1,renderer.capabilities.getMaxAnisotropy())
  function paint(defines={},map=null,cutoff=0){
    if(low){
      defines.SIMPLE_PLANTS=1
      if(map)map.anisotropy=1
    }
    // A static painting needs one upload with its original sRGB format.
    // Keep the standard allocation path for targets and changing images.
    if(directAtlases && defines.PAINTED && map?.image?.width>=2048 && !map.isDataTexture){
      map.userData.staticAtlas=true
    }
    // Oblique walls, decks and floors need detail along the short axis of
    // the pixel footprint. Retain mipmaps to filter the receding direction.
    if(fullQuality && map && (defines.PAINTED || defines.BANK) && !map.isDataTexture){
      map.anisotropy=anisotropy
    }
    return new T.ShaderMaterial({
      defines,vertexShader,fragmentShader,vertexColors:true,side:T.DoubleSide,
      uniforms:{...uniforms,pigment:{value:map},cutoff:{value:cutoff}},
    })
  }
  const earth=paint({BANK:1},banks)
  if(!low){
    earth.uniforms.sward={value:sward}
    earth.uniforms.litter={value:pathMarks()}
  }
  const tiles=addTerrain(group,terrain,earth)
  thresholds(group,paint,terrain.height)
  const material=paint()
  buildDistricts(group,material)
  const lamps=lampStands(group,material,terrain.height,uniforms)
  // Share the same gouache impressions as the original flowering tree.
  // Collect foliage separately so that buildings keep their own materials.
  let atlas, sprigs
  tree.scene.traverse(node=>{
    if(node.material?.map?.name==='Gouache')atlas=node.material.map
    if(node.material?.map?.name==='Sprays')sprigs=node.material.map
  })
  if(!atlas || !sprigs)throw new Error('Missing Kadali brush textures')
  atlas.anisotropy=sprigs.anisotropy=fullQuality?anisotropy:low?1:4
  function soften(material){
    if(!antialias)return
    material.alphaToCoverage=true
    material.defines.LEAF_AA=1
  }
  const leaves=paint({BRUSH:1},atlas,.36)
  leaves.uniforms.shoots={value:sprigs}
  soften(leaves)
  const plants=paint({PLANT:1},atlas)
  const smooth=paint({PLANT:1,SMOOTH:1},atlas)
  const granite=paint({GRANITE:1,SMOOTH:1})
  const nature=new T.Group()
  nature.name='Planting and streams'
  await stage('trees')
  const streams=groves(nature,plants,terrain.height,low)
  await stage('meadow')
  // Surface paint belongs to the main view, outside the reflected group.
  scene.add(lotusRipples(nature.userData.lotusCrowns,uniforms))
  nature.traverse(node=>{
    if(!node.isMesh)return
    const normals=!!node.geometry.attributes.normal
    if(normals)node.material=smooth
    if(node.userData.granite)node.material=granite
    if(node.userData.brush)node.material=leaves
  })
  let details,grass
  if(!low){
    earth.uniforms.roots={value:rootShade(nature,terrain.height)}
    const tips=paint({BRUSH:1,SPRAYS:1},sprigs,.39)
    soften(tips)
    details=closePlanting(nature,tips)
    const blades=paint({GRASS:1},banks)
    blades.uniforms.roots=earth.uniforms.roots
    grass=meadow(nature,blades,grassMask(banks.image),terrain.height,earth)
  }
  group.add(nature)

  const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
  white.needsUpdate=true
  function place(model,{x,z},offset,defines,solid){
    model.position.set(x,terrain.height(x,z)+offset,z)
    model.rotation.y=Math.PI
    model.traverse(node=>{
      if(!node.isMesh)return
      const m=node.material
      if(m.map && (defines.TEMPLE || defines.FIG))m.map.anisotropy=4
      const brush=m.map===atlas ? {CROWN:1} : defines.GROVE && m.map ? {THICKET:1} : {}
      node.material=paint({PAINTED:1,...defines,...brush},m.map||white,defines.GROVE ? .41 : m.alphaTest)
      if(brush.THICKET || brush.CROWN)soften(node.material)
      if(brush.THICKET)node.material.uniforms.shoots={value:sprigs}
      node.userData.solid=solid(node)
    })
    group.add(model)
    return model
  }
  place(fig.scene,{x:west(160),z:north(490)},0,{FIG:1},()=>true)
  place(tree.scene,{x:west(566),z:north(454)},-.15,{},node=>node.name.includes('Heartwood'))
  place(garden.scene,lotusCourt,0,{GROVE:1},node=>/stems|limbs/.test(node.name))
  const district=obstacles(group)
  // Every district installs a flyable skyline first. On Low, keep its
  // collision index and skip both proximity streaming and explicit preloads.
  const preload=site=>low ? async()=>{} : site.preload
  const precinct=installPrecinct(group,paint)
  const palace=installPalace(group,paint)
  const pavilion=installPavilion(group,paint,terrain.height,fullQuality)
  const market=installMarket(group,paint)
  const crossings=installCrossings(group,paint)
  const village=installVillage(group,paint)
  const placeCourt=(model,near=false)=>place(model,lotusCourt,0,near?{TEMPLE:1,LOTUS_STONE:1}:{TEMPLE:1},()=>true)
  const court=lotusLevels(placeCourt(temple.scene), async()=>{
    const detail=await new T.GLTFLoader().loadAsync('./models/lotus-court-close.glb')
    return placeCourt(detail.scene,true)
  })
  const blocked=(x,y,z,r)=>district(x,y,z,r)||market.blocked(x,y,z,r)||crossings.blocked(x,y,z,r)||village.blocked(x,y,z,r)||precinct.blocked(x,y,z,r)||court.blocked(x,y,z,r)||palace.blocked(x,y,z,r)||pavilion.blocked(x,y,z,r)
  scene.add(group)

  // The tree moves just once per story. Reuse the light map between
  // changes of silhouette, including a return to sunny free flight.
  const shadowSide=low?1024:!fullQuality && renderer.domElement.clientWidth<750?2048:4096
  const size=Math.min(shadowSide,renderer.capabilities.maxTextureSize)
  const shadows=new T.WebGLRenderTarget(size,size)
  function bakeLight(){
    const hidden=[]
    group.traverseVisible(part=>{
      if(part.isMesh && !part.material.uniforms?.casting){
        hidden.push(part)
        part.visible=false
      }
    })
    uniforms.casting.value=true
    uniforms.shadows.value=null
    renderer.setRenderTarget(shadows)
    renderer.setClearColor(0xffffff,1)
    renderer.render(group,sun)
    renderer.setRenderTarget(null)
    renderer.setClearColor(0,0)
    uniforms.casting.value=false
    uniforms.shadows.value=shadows.texture
    for(const part of hidden)part.visible=true
  }
  await stage('lighting')
  renderer.setRenderTarget(shadows)
  await renderer.compileAsync(group,sun)
  await stage('shadows')
  bakeLight()

  // The river mirror is at sea level. Capture each raised channel's
  // stones, moss and drops once from above, with height stored in alpha.
  const bankPaint=paint({SMOOTH:1,STREAM_BANK:1})
  function streamBanks({mesh,shelves,patches},banks){
    shelves.geometry.computeBoundingBox()
    const bounds=shelves.geometry.boundingBox
    const centre=bounds.getCenter(new T.Vector3())
    const size=bounds.getSize(new T.Vector3())
    const half=Math.max(size.x,size.z)/2+2
    const top=new T.OrthographicCamera(-half,half,half,-half,1,32)
    top.up.set(0,0,-1)
    top.position.set(centre.x,24,centre.z)
    top.lookAt(centre)
    const channel=new T.Group()
    for(const part of [shelves,patches,mesh])channel.add(new T.Mesh(part.geometry,bankPaint))
    renderer.setRenderTarget(banks)
    renderer.render(channel,top)
    renderer.setRenderTarget(null)
    return {mesh,banks:banks.texture,area:new T.Vector3(centre.x,centre.z,1/(2*half))}
  }
  // The water uniforms keep these texture objects for the whole game.
  // Repaint their contents in place after a graphics reset.
  const bankTargets=streams.map(()=>new T.WebGLRenderTarget(512,512))
  const channels=streams.map((stream,i)=>streamBanks(stream,bankTargets[i]))
  bankPaint.dispose()
  function restoreLight(){
    bakeLight()
    streams.forEach((stream,i)=>streamBanks(stream,bankTargets[i]))
    bankPaint.dispose()
  }

  // Mirror the view in the water, then reverse camera-up to preserve
  // handedness. The water shader undoes the vertical flip when sampling.
  const reflection=low?null:new T.WebGLRenderTarget(1,1,{depthTexture:viewDepth(renderer)})
  const river={reflection:reflection?.texture,reflected:group,strokes,bed,span:uniforms.span.value,channels,
    aerial:uniforms.aerial,lowMist:uniforms.lowMist,lightMatrix,shadows:shadows.texture}
  function setLamplight(value){
    uniforms.lamplight.value=value
    lamps.visible=value>.001
  }
  const mirror=perspective(renderer)
  mirror.matrixAutoUpdate=false
  function update(camera,position,aerial,seconds=0,reflectedBird=null){
    uniforms.bird.value.copy(position)
    details?.(position,aerial)
    grass?.(position,aerial)
    uniforms.seconds.value=seconds
    uniforms.aerial.value=Number(aerial)
    tiles(position)
    if(low)return
    court.update(position,aerial,fullQuality)
    precinct.update(position,aerial)
    palace.update(position,aerial)
    pavilion.update(position,aerial)
    market.update(position,aerial)
    crossings.update(position,aerial)
    village.update(position,aerial)
    mirror.near=camera.near
    mirror.far=camera.far
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    mirror.matrix.copy(camera.matrixWorld)
    const m=mirror.matrix.elements
    for(const i of [1,9,13,4,6])m[i]=-m[i]
    mirror.updateMatrixWorld(true)
    const {width,height}=renderer.domElement
    const ratio=fullQuality ? 1 : Math.min(1,(reflectedBird ? 1280 : 768)/Math.max(width,height))
    reflection.setSize(Math.ceil(width*ratio),Math.ceil(height*ratio))
    renderer.setRenderTarget(reflection)
    renderer.render(group,mirror)
    if(reflectedBird && !aerial && position.y<1){
      // Keep the bank's depth so it can occlude the mirrored wings.
      const autoClear=renderer.autoClear
      renderer.autoClear=false
      renderer.render(reflectedBird,mirror)
      renderer.autoClear=autoClear
    }
    renderer.setRenderTarget(null)
  }
  // The story sometimes cuts across the valley and back while the bird
  // stays put. Keep just one extra patch, built a cell at a time between
  // frames. Only the normal visibility pass can bring it on screen.
  let reserved,flowers,lawn
  function reserveView(eye){
    if(low)return
    if(eye!==reserved){
      reserved=eye
      flowers=details.reserve(eye)
      lawn=grass.reserve(eye)
    }
    if(!flowers&&!lawn)return
    const end=performance.now()+1.4
    do{
      if(flowers&&!flowers())flowers=null
      if(lawn&&!lawn())lawn=null
    }while((flowers||lawn)&&performance.now()<end)
  }
  // Give the opening camera the same streaming choices as ordinary flight.
  // A slow optional district can still arrive over its working skyline.
  async function prepareView(p){
    if(low)return
    const levels=()=>[palace.update(p,false),court.update(p,false,fullQuality)]
    const loading=Promise.all([...levels(),crossings.preload(p),precinct.preload(p),village.preload(p)])
    let timer
    await Promise.race([loading,new Promise(done=>{timer=setTimeout(done,850)})])
    clearTimeout(timer)
    levels()
    // The first live reverse can see a district behind the opening camera.
    // Keep its atlas out of the frame that hands the controls to the player.
    const atlases=new Set()
    group.traverseVisible(part=>{
      const map=part.material?.uniforms?.pigment?.value
      if(map?.userData?.staticAtlas && map.image.width>=4096)atlases.add(map)
    })
    for(const map of atlases)renderer.initTexture(map)
  }
  return {
    group,granite,river,lotusPads:nature.userData.lotusPads,prepareView,reserveView,restoreLight,setLamplight,
    height:terrain.height,cascades:cascadeSurfaces(streams),blocked,update,bakeLight,
    loadCourt:preload(court),loadPrecinct:preload(precinct),loadMarket:preload(market),loadCrossings:preload(crossings),
    loadVillage:preload(village),loadPalace:preload(palace),loadPavilion:preload(pavilion),
  }
}
