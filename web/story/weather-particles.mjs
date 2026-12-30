// Instanced brush marks. A seed describes each particle for its whole life,
// so camera cuts, paused frames and loading a checkpoint need no simulation.
export const attributes=`
  attribute vec4 seed;
  uniform float clock, storm, rain, gust;
  varying vec2 mark;
  varying float strength;
  const float tau=6.2831853;
  vec4 billboard(vec3 p,vec2 size){
    vec4 mv=viewMatrix*vec4(p,1.);
    mv.xy+=mark*size;
    return projectionMatrix*mv;
  }
`

export const streaks=[`
  void main(){
    mark=position.xy;
    float speed=6.+seed.y*3.;
    // Integrate the two gusts analytically. Inclination follows their
    // derivative, even on the return leg, without teleporting drops.
    vec3 drift=vec3(2.4*clock-1.7*cos(clock*.93)-.34*cos(2.5*clock),
                   -speed*clock,-1.3*clock+.66*sin(clock*1.2));
    vec3 velocity=vec3(gust,-speed,-1.3+.792*cos(clock*1.2));
    vec3 delta=mod(seed.xyz*15.+drift-cameraPosition+7.5,15.)-7.5;
    float d=length(delta);
    vec3 p=cameraPosition+delta;
    vec4 mv=viewMatrix*vec4(p,1.);
    vec3 v=mat3(viewMatrix)*velocity;
    vec2 slope=v.xy+v.z*mv.xy/max(.2,-mv.z);
    vec2 side=vec2(slope.y,-slope.x)/max(.05,length(slope));
    float glint=smoothstep(.78,1.,fract(dot(seed.xyz,vec3(3.7,6.3,8.1))));
    mv.xyz+=v*mark.y*(.005+.008*seed.x+.004*glint);
    mv.xy+=side*mark.x*(.0019+.00085*d)*(.92+.25*glint);
    strength=(.14+.14*seed.z+.19*glint)*smoothstep(.58,2.4,d)*(1.-smoothstep(4.8,7.48,d));
    strength*=smoothstep(0.,.27,p.y)*smoothstep(seed.w-.055,seed.w+.055,rain);
    gl_Position=projectionMatrix*mv;
  }`,`
  void main(){
    // The positive end follows the velocity. Catch light at the tip
    // and leave a cooler, thinning stroke behind it.
    float head=.5+.5*mark.y;
    float edge=1.-smoothstep(.04,.57+.43*head,abs(mark.x));
    float bead=1.-smoothstep(.0,.32,abs(mark.y-.63));
    float a=edge*(1.-mark.y*mark.y)*(.43+.79*head+.63*bead);
    gl_FragColor=vec4(mix(vec3(.61,.81,.88),vec3(.94,1.,.97),head),a*strength);
  }`]

// A ring drawn on the surface and a pale drop lifting from it.
// 'foot' is reused for fireflies, which stay close to the banks.
export const splashes=[`
  attribute vec4 foot;
  varying float phase, lip;
  void main(){
    mark=position.xy;
    phase=fract(clock*(1.7+seed.z)+seed.w);
    lip=dot(mark,vec2(.46+.52*seed.y,-.74));
    vec3 p=foot.xyz;
    bool droplet=position.z>.5;
    float d=distance(p,cameraPosition);
    float radius=(.06+seed.x*.084)*(.21+.79*phase);
    strength=rain*(1.-smoothstep(3.,7.,d))*smoothstep(.3,1.,d);
    if(droplet){
      float hop=min(1.,phase*2.55);
      p.xz+=(vec2(seed.y-.5,seed.x-.5)*.13+vec2(.015*gust,-.023))*hop;
      p.y+=.25*hop*(1.-hop);
      strength*=.76*(1.-hop);
      gl_Position=billboard(p,vec2(.009,.018));
      phase=-1.;
    }else{
      p.xz+=radius*mark;
      strength*=(1.-phase)*(.18+.5*foot.w);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }
  }`,`
  varying float phase, lip;
  void main(){
    float r=length(mark);
    // Two broken highlights along the lip, fading as it spreads.
    float arc=.24+.76*smoothstep(.14,.69,abs(lip+.12));
    float paint=phase<0. ? 1.-smoothstep(.12,1.,r) : arc*(1.-smoothstep(.012,.18,abs(r-.80)));
    gl_FragColor=vec4(.824,.943,1.,paint*strength);
  }`]

export const fireflies=[`
  attribute vec4 foot;
  uniform float light;
  void main(){
    mark=position.xy;
    float t=clock*(.7+seed.z)+seed.w*tau;
    float high=step(.64,seed.w);
    vec3 p=foot.xyz+vec3(.47*cos(.81*t),.38+seed.z*(1.54+5.9*high)+.203*sin(t),.3*sin(1.31*t));
    p.xz+=vec2(.32,-.15)*sin(.65*clock+.46*p.z);
    float d=distance(cameraPosition,p);
    float glow=.51+.46*sin(t*1.34+.51*sin(.72*t));
    strength=light*glow*glow*smoothstep(.4,1.78,d)*(1.-smoothstep(9.,17.,d));
    gl_Position=billboard(p,vec2((.044+.016*d)*(.68+.5*glow)));
  }`,`
  void main(){
    float r=length(mark);
    float core=1.-smoothstep(.045,.15,r);
    float glow=.56*pow(max(0.,1.-r),3.);
    vec3 honey=mix(vec3(1.,.52,.066),vec3(1.,.91,.37),core);
    gl_FragColor=vec4(honey,(core+glow)*strength);
  }`]

export const spray=[`
  attribute vec3 source;
  uniform float dark;
  void main(){
    mark=position.xy;
    float age=fract(seed.w+clock*(.22+seed.y*.21));
    float side=(seed.x-.5)*3.5;
    vec3 p=source+vec3(side-age,age*(1.6+seed.z),-side-age*.85);
    bool drop=seed.z<.67;
    if(drop){
      age=fract(clock*(.81+.68*seed.z)+seed.w);
      float range=age*(.67+seed.y);
      p=source+vec3(side-range,age*(1.-age)*(1.3+3.*seed.y),-side-range*.79);
    }
    float d=distance(p,cameraPosition);
    strength=(drop?.98:.24)*sin(age*3.14159)*smoothstep(.63,3.65,d)*(1.-dark*.64);
    vec2 size=drop ? vec2(.024,.037)*(1.+seed.x) : vec2(1.,.77)*(.55+age+seed.z*.46);
    gl_Position=billboard(p,size);
  }`,`
  uniform sampler2D brush;
  void main(){
    float dry=texture2D(brush,mark*vec2(.17,.28)).r;
    float dab=1.-smoothstep(.09,1.,length(mark)+.22*(dry-.53));
    vec3 foam=mix(vec3(.856,.97,.94),vec3(.918,.797,.623),storm*.69);
    gl_FragColor=vec4(foam,strength*dab*(.47+dry));
  }`]

// Rose petals and down circle the lotus pond and flowering tree.
// Ochre leaves tumble past the flight camera in the stronger crosswind.
export const petals=[`
  uniform vec3 nest, pond;
  uniform float bloom, level;
  varying vec3 pigment;
  varying float down;
  void main(){
    mark=position.xy;
    float t=seed.x*tau;
    float beat=clock*(1.2+seed.z)+t*3.;
    vec3 p;
    float size;
    down=0.;
    if(seed.w<.21){
      p=mod(seed.xyz*24.+vec3(2.4*clock-1.7*cos(clock*.93),
        .87*sin(beat),-1.35*clock)-cameraPosition+12.,24.)+cameraPosition-12.;
      float d=distance(cameraPosition,p);
      strength=rain*smoothstep(1.,3.,d)*(1.-smoothstep(7.,11.8,d))*smoothstep(.15,1.,p.y);
      size=.023+seed.z*.034;
      pigment=mix(vec3(.39,.55,.32),vec3(.95,.70,.32),seed.y);
    }else{
      bool tree=seed.w<.52;
      down=step(.69,fract(seed.w*17.));
      float angle=t+clock*(tree ? .118 : .038)*(.75+.4*seed.z-.32*down);
      float ripple=sin(angle*3.+clock*.36);
      vec2 orbit=tree ? vec2(5.,4.) : vec2(24.,11.);
      float radius=.37+.73*seed.y+.038*ripple;
      p=tree ? nest : pond;
      p.xz+=radius*orbit*vec2(cos(angle),sin(angle));
      // Neighbouring flecks lift together into patches of sunlight.
      float breeze=sin(clock*.72+.46*p.z+.23*p.x);
      p.xz+=vec2(.47,-.21)*breeze;
      p.y=level+.35+seed.z*(tree?5.1:1.62)+.18*sin(beat)+.12*ripple;
      p.y+=down*(.41+.32*breeze);
      float d=distance(cameraPosition,p);
      size=(.034+.032*seed.y)*(1.+smoothstep(7.,42.,d));
      float sun=smoothstep(-.42,.86,breeze+.26*ripple);
      strength=bloom*smoothstep(.58,2.,d)*(1.-smoothstep(36.,79.,d));
      strength*=mix(.63+.32*sun,.14+.69*sun,down);
      pigment=mix(vec3(.82,.32,.44),vec3(1.,.81,.68),fract(seed.w*6.2));
      pigment=mix(pigment,vec3(1.,.91,.72),.31*sun);
    }
    float a=t+beat*(.36-.26*down)+.88*cos(t+beat*.4)+seed.w*12.;
    vec2 shape=mix(vec2(.52+.32*sin(beat),1.),vec2(1.14,1.38),down);
    vec2 corner=mat2(cos(a),sin(a),-sin(a),cos(a))*(mark*shape);
    vec4 mv=viewMatrix*vec4(p,1.);
    mv.xy+=size*corner;
    gl_Position=projectionMatrix*mv;
  }`,`
  varying vec3 pigment;
  varying float down;
  void main(){
    if(down>.5){
      float r=length(mark);
      float tuft=1.-smoothstep(.08,.33,r);
      float haze=.24*pow(max(0.,1.-r),2.);
      gl_FragColor=vec4(mix(vec3(.99,.66,.28),vec3(1.,.97,.77),tuft),strength*(tuft+haze));
    }else{
      float u=mark.x+.24*mark.y*mark.y-.08;
      float r=length(vec2(u*(1.-.29*mark.y),mark.y));
      float a=1.-smoothstep(.68,.94,r);
      float fold=smoothstep(-.08,.08,u);
      vec3 c=pigment*(.78+.21*fold+.14*mark.y);
      c=mix(c,vec3(1.,.91,.69),.52*smoothstep(.42,.83,r)*fold);
      gl_FragColor=vec4(c,strength*a);
    }
  }`]
