// The banks and water.js both paint directly in display space. Use their
// brush atlas and the same live bank reflection, including the aerial view.
export const floodVertex = `
attribute float level;
attribute vec4 current;
varying vec3 world;
varying vec4 wash;
varying vec3 mirror;
void main(){
  world=vec3(position.x,level,position.z);
  wash=current;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  mirror=gl_Position.xyw;
}`

export const floodFragment = `
uniform sampler2D strokes, reflection, bed;
uniform vec2 span, gate;
uniform float seconds, storm, front, aerial;
varying vec3 world;
varying vec4 wash;
varying vec3 mirror;
void main(){
  if(world.y<.003)discard;
  vec2 p=world.xz;
  vec3 look=world-cameraPosition;
  float d=max(.01,length(look));
  look/=d;
  float closeup=1.-smoothstep(14.,105.,d);
  vec2 flow=wash.xy/max(.01,length(wash.xy));
  vec2 uv=vec2(dot(p,vec2(flow.y,-flow.x)),dot(p,flow));
  float reach=length(p-gate);
  float jet=smoothstep(.27,.82,front)*(1.-smoothstep(2.8,7.,front));
  vec2 sluice=(p-gate)*vec2(.59,.092);
  float plume=(1.-smoothstep(.56,1.32,length(sluice)))*jet*step(sluice.y,.1);
  float rush=wash.z*smoothstep(0.,.68,front)*(1.-smoothstep(.0,1.8,abs(front-reach/19.)));
  // Travel down the two arms of the river. World-anchored scumbles break
  // up the long ribbons and keep the eddies stationary round a bend.
  vec2 drift=vec2(-.75,-.66)*seconds;
  vec2 eddy=p+vec2(.59*sin(.49*p.y+.29*p.x),.43*sin(.74*p.x-.13*p.y));
  float swell=texture2D(strokes,mat2(.86,-.51,.51,.86)*(eddy-drift*.29)*vec2(.018,.033)).r;
  float roll=texture2D(strokes,eddy.yx*vec2(.051,.085)+.023*swell).r;
  // Two fixed sets of broadside marks. Trade their weight as the bird
  // turns so highlights stay short across the view without sliding.
  vec2 small=p-drift*.14+vec2(.11,.16)*roll;
  float side=smoothstep(.27,.86,abs(look.x));
  float tooth=mix(texture2D(strokes,small*vec2(.064,.16)).r,
                  texture2D(strokes,small.yx*vec2(.064,.16)).r,side);
  float fine=texture2D(strokes,small*vec2(.32,.61)+.014*tooth).r;
  vec2 race=uv-vec2(0.,seconds*2.1)+vec2(.65*roll+.47*swell,.28*tooth);
  if(plume>.01)race=vec2(p.x,-p.y-5.8*seconds)+.28*roll;
  float silk=texture2D(strokes,race*vec2(.25,.085)).r;
  float fleck=texture2D(strokes,race*vec2(.92,.19)+.19*silk).r;
  float pigment=.65*(swell-.5)+.4*(roll-.5)+.28*(tooth-.5)+.19*(fine-.5);
  vec2 dims=vec2(textureSize(bed,0));
  float bottom=texture2D(bed,.5-(p/span)*(1.-1./dims)).r*(255./16.)-1.;
  float depth=world.y-bottom;
  float edge=1.-smoothstep(.025,.44,depth);
  float clay=clamp(wash.w*(.28+.35*storm)+.24*edge+.32*pigment,0.,1.);
  float pool=smoothstep(-.23,.16,pigment+.08*(silk-.5));
  vec3 deep=mix(vec3(.025,.147,.195),vec3(.065,.488,.48),pool);
  deep=mix(deep,vec3(.49,.438,.23)+.21*pigment,clay);
  deep+=vec3(.134,.152,.103)*smoothstep(.08,.33,pigment)+.057*(silk-.5);
  vec2 slope=vec2(.13*(roll-.5)+.08*(fine-.5),.15*(tooth-.5)+.09*pigment);
  vec3 reflected=reflect(look,normalize(vec3(slope.x,1.,slope.y)));
  float grazing=1.-clamp(-look.y,0.,1.);
  vec2 screen=mirror.xy/mirror.z;
  vec2 st=screen*vec2(.5,-.5)+.5+slope*vec2(.09,.39)*(.7+.3*closeup);
  vec4 bank=texture2D(reflection,clamp(st,vec2(.001),vec2(.999)));
  vec3 sky=mix(vec3(.47,.71,.79),vec3(.77,.842,.83),grazing)+.14*pigment;
  vec3 light=sky*(1.-bank.a)+bank.rgb;
  // Hold a single deep teal shadow beneath the arch and trees. Keep
  // the bright masonry in the mirror and let it catch on the crests.
  float shade=clamp(bank.a-dot(bank.rgb,vec3(.38,1.05,.17)),0.,1.);
  float cover=clamp(shade*(.87+.25*storm)+.25*edge,0.,1.);
  deep=mix(deep,vec3(.012,.099,.138)+vec3(.036,.095,.086)*pool,cover);
  float veil=.11+.23*bank.a+.51*pow(grazing,3.);
  vec3 colour=mix(deep,light,veil);
  float crest=tooth+.19*(fine-.5)+.13*(roll-.5);
  float dash=smoothstep(.655,.83,crest)*(.25+.75*closeup);
  colour+=vec3(.185,.305,.262)*dash*(1.-.8*cover);
  float sunward=max(0.,dot(normalize(vec3(.3075,.1445,.94)),reflected));
  float stripe=abs(dot(look.xz,vec2(.951,-.31)));
  float path=(1.-smoothstep(.018,.28,stripe))*smoothstep(.32,.85,sunward);
  float ochre=smoothstep(.035,.245,bank.r-bank.b)*smoothstep(.29,.68,bank.r);
  float gold=max(ochre,path*(1.-bank.a));
  float broken=smoothstep(.55,.78,crest+.13*(silk-.5));
  colour=mix(colour,vec3(1.,.654,.238),gold*(.12+.73*broken));
  colour+=vec3(1.,.854,.546)*(.38*gold*dash+.43*pow(sunward,95.)*(1.-bank.a));
  // Broken lacing at the advancing lip. After the storm only a thin
  // cream fringe persists against the waterlogged earth.
  float lace=smoothstep(.42,.79,silk*.45+fleck*.35+.2*tooth+.16*(roll-.5));
  float lip=1.-smoothstep(.02,.135,abs(depth-.046+.086*pigment));
  float foam=lace*(.16*storm+.81*edge+2.05*rush)+lip*(.29+.26*tooth);
  foam+=.34*rush*smoothstep(.28,.67,fleck);
  foam+=plume*smoothstep(.16,.69,.55*silk+.45*fleck)*.91;
  colour=mix(colour,vec3(.88,.926,.817)+.13*pigment,clamp(foam,0.,.94));
  float haze=mix(1.-exp(-.00145*max(0.,d-16.)),.055,aerial);
  colour=mix(colour,vec3(.67,.8,.81),haze);
  gl_FragColor=vec4(colour*(1.-.19*smoothstep(.19,1.97,dot(screen,screen))),1.);
}`

export const siltVertex = `
varying vec3 world;
void main(){
  world=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`

export const siltFragment = `
uniform sampler2D strokes;
uniform float drain;
varying vec3 world;
void main(){
  vec2 p=world.xz;
  vec2 q=mat2(.87,.5,-.5,.87)*p;
  float rut=texture2D(strokes,q*vec2(.06,.17)).r;
  float clod=texture2D(strokes,p*.41).r;
  float streak=texture2D(strokes,q*vec2(.15,.94)).r;
  float wash=.65*rut+.21*clod+.14*streak;
  float dark=smoothstep(.25,.72,wash);
  vec3 colour=mix(vec3(.205,.201,.145),vec3(.656,.427,.233),dark);
  colour+=.09*(streak-.5)+vec3(.143,.17,.16)*smoothstep(.68,.85,clod);
  float alpha=drain*smoothstep(.29,.54,wash)*smoothstep(.0,.12,world.y);
  gl_FragColor=vec4(colour,.88*alpha);
}`

export const pigmentVertex = `
varying vec3 tint, world;
void main(){
  vec4 p=vec4(position,1.);
  tint=color;
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
  #endif
  #ifdef USE_INSTANCING_COLOR
    tint*=instanceColor;
  #endif
  world=(modelMatrix*p).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

export const pigmentFragment = `
uniform sampler2D strokes;
uniform float storm;
varying vec3 tint, world;
void main(){
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  vec2 p=world.xz+.61*world.y;
  float dry=texture2D(strokes,p*vec2(.63,1.11)).r-.5;
  float edge=max(0.,dot(n,vec3(.52,.77,.38)));
  vec3 pigment=tint*(.77+.29*edge-.09*storm)+vec3(.16,.13,.075)*dry;
  float haze=1.-exp(-.002*max(0.,length(world-cameraPosition)-16.));
  gl_FragColor=vec4(mix(pigment,vec3(.67,.8,.81),haze),1.);
}`
