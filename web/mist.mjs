// Blend the painted banks and the river through the same layer of cool air.
// Density falls exponentially with height. Integrate it along the sightline
// so rising above the trees reveals the valley without losing the mist below.
export const valleyMist = `
uniform vec4 lowMist;
vec3 throughMist(vec3 colour,float range,float height){
  if(lowMist.a<=0. || range<3.)return colour;
  float eye=max(0.,cameraPosition.y);
  float end=max(0.,height);
  // On a mirrored pass only count the stretch from the bank to the water.
  // The water shader handles the rest of the path back up to the eye.
  if(cameraPosition.y<0.)range*=end/(end-cameraPosition.y);
  float rise=abs(eye-end)*.21;
  float air=exp(-.21*min(eye,end))*(rise<.001?1.:(1.-exp(-rise))/rise);
  float depth=max(0.,range-3.)*air;
  return mix(colour,lowMist.rgb,lowMist.a*.68*(1.-exp(-.017*depth)));
}
`

// Broad banks of vapour settle into the gaps between trees. Each patch
// drifts within its own stretch of river, thinning before the camera enters.
export const wisps = [`
  attribute vec3 source;
  uniform vec4 lowMist;
  varying vec2 drift;
  varying float elevation;
  void main(){
    mark=position.xy;
    float t=clock*.076+seed.w*tau;
    vec3 p=source;
    p.xz+=vec2(3.1*sin(t),1.7*cos(t*.83));
    p.y+=.36+seed.y*1.24+.23*sin(1.5*t);
    vec3 delta=cameraPosition-p;
    float d=length(delta);
    float span=6.+seed.x*10.;
    float fade=smoothstep(span*.42,span*1.2,d)*(1.-smoothstep(84.,167.,d));
    if(fade<=0.){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    float wet=1.-smoothstep(.1,3.,source.y);
    strength=lowMist.a*fade*(.12+.17*wet)*(.65+.35*cos(1.7*t));
    vec2 right=vec2(delta.z,-delta.x)/max(.01,length(delta.xz));
    p.xz+=right*mark.x*span;
    p.y+=mark.y*(.58+1.38*seed.z);
    elevation=p.y;
    drift=seed.xy+vec2(clock*.005,clock*.0015);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,`
  uniform vec4 lowMist;
  uniform sampler2D brush;
  varying vec2 drift;
  varying float elevation;
  void main(){
    vec2 uv=mark*vec2(.28,.085);
    float wash=texture2D(brush,uv+drift).r-.5;
    float lace=texture2D(brush,uv*2.6-drift.yx).r-.5;
    vec2 q=mark;
    q.y+=.46*wash+.18*lace;
    float veil=1.-smoothstep(.03,1.,dot(q,q));
    float edge=1.-smoothstep(.72,1.,abs(mark.y));
    float alpha=strength*veil*edge*smoothstep(0.,.33,elevation);
    gl_FragColor=vec4(lowMist.rgb,alpha*clamp(.85+1.2*wash+.47*lace,0.,1.45));
  }`]
