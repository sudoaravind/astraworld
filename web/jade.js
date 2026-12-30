import * as T from './vendor/three.js'
import { Wake, size, extent } from './wake.mjs'

export function makeWake(uniforms) {
  const wake = new Wake()
  const texture = new T.DataTexture(wake.pixels, size, size, T.RedFormat)
  texture.minFilter = texture.magFilter = T.LinearFilter
  uniforms.wake = {value:texture}
  const centre = new T.Vector2()
  uniforms.wakeCentre = {value:centre}
  return (game,stroke) => {
    if (wake.update(game,stroke)) {
      centre.set(wake.x,wake.z)
      texture.needsUpdate = true
    }
  }
}

export const wakeSurface = `
uniform sampler2D wake;
uniform vec2 wakeCentre;

vec2 wakeSlope(vec2 p){
  vec2 local=(p-wakeCentre)/${extent.toFixed(4)};
  vec2 wave=vec2(0.);
  if(dot(local,local)<.25){
    vec2 st=.5+local;
    // Four bilinear samples half a cell from the centre give a Sobel
    // gradient, smoothing across each crest as we measure its slope.
    vec2 halfCell=vec2(.5/${size.toFixed(1)});
    vec2 across=vec2(halfCell.x,-halfCell.y);
    float a=textureLod(wake,st+halfCell,0.).r-textureLod(wake,st-halfCell,0.).r;
    float b=textureLod(wake,st+across,0.).r-textureLod(wake,st-across,0.).r;
    wave=vec2(a+b,a-b);
    wave*=1.-smoothstep(.32,.49,length(local));
  }
  return wave;
}

// Small glints follow the sunward face of the moving crests. The pigment
// beneath them stays on the river plane when the bird turns or accelerates.
vec3 wakeLight(vec2 p,vec2 wave,float paint){
  float crest=length(wave);
  float light=dot(wave,vec2(.31,.95))/max(.0001,crest);
  float face=smoothstep(.012,.062,crest);
  float lip=smoothstep(.027,.076,crest)*smoothstep(.1,.92,light);
  vec3 tint=vec3(.041,.048,.044)+vec3(.084,.098,.086)*light;
  vec3 gold=vec3(.18,.161,.105)*lip*clamp(.55+paint*2.8,0.,1.);
  // The small bright crests settle first. The broader wave can still bend
  // the reflection long after the wing has passed.
  float distance2=dot(p-player.xz,p-player.xz);
  float fresh=exp(-distance2*mix(7.,5.,smoothstep(.005,.06,travel)));
  float shadow=exp(-distance2*410.)*(1.-smoothstep(.06,.28,player.y));
  return (tint*face+gold)*fresh-vec3(.018,.044,.041)*shadow;
}
`

export const jadeSurface = `
vec3 water(vec3 ray,vec2 p,float t,vec3 up){
  vec2 wave=wakeSlope(p);
  float paint=closePaint(p,t);
  // Wind makes sparse, shallow folds. Fade them near the bird so that
  // the moving reflection breaks up primarily where the wings disturb it.
  float side=smoothstep(.28,.86,abs(ray.x));
  vec2 wind=time*vec2(.13,-.32);
  float broad=n(p*1.7+wind)-.5;
  float fold=mix(n(p*vec2(1.6,21.)+wind+broad),n(p.yx*vec2(1.6,21.)+wind+broad),side)-.5;
  float lace=mix(n(p*vec2(3.,59.)-wind+fold),n(p.yx*vec2(3.,59.)-wind+fold),side)-.5;
  float bend=(fold*exposure(21.)+.42*lace*exposure(59.)+.2*broad)*smoothstep(.12,1.8,t);
  vec2 slope=vec2(.17*broad+side*bend,(1.-side)*bend)*.022-wave*.088+paint*vec2(.002,.004);
  vec3 normal=normalize(up+vec3(slope.x,0.,slope.y));
  vec3 refl=reflect(ray,normal);
  refl.y=abs(refl.y);

  // Use the same slopes on the painted sky and the mirrored scenery.
  vec3 offset=(refl-vec3(ray.x,-ray.y,ray.z))*orientation;
  vec4 bank=reflectedBank(offset.xy*vec2(.28,.65)/lens,refl);
  vec3 skyRay=reflectedView(refl);
  vec3 sky=skyAt(skyRay);
  vec3 image=bank.rgb+sky*(1.-bank.a);
  float shallow=smoothstep(1.,16.,bedLevel(p));
  vec3 jade=mix(vec3(.012,.174,.154),vec3(.118,.37,.262),shallow);
  jade+=vec3(.025,.052,.041)*broad;
  float grazing=1.-clamp(dot(-ray,normal),0.,1.);
  float mirror=.08+.87*pow(grazing,1.12);
  vec3 col=mix(jade,image*vec3(.91,.994,.913),mirror);
  float glint=length(skyRay-sun);
  col+=vec3(1.,.8,.44)*(.36*exp(-glint*10.)+1.-smoothstep(.012,.049,glint))*(1.-bank.a);
  col+=vec3(.54,.75,.62)*smoothstep(.42,.61,bend)*.21;
  return col+vec3(.062,.098,.085)*paint+wakeLight(p,wave,paint);
}
`
