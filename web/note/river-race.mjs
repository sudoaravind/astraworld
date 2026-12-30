import * as T from '../vendor/three.js'

// Short streaks of foam around the ferry, stretching downstream. A
// broken crest piles up around the timber. Leave most of the original
// water and the reflections on both banks untouched.
export function whiteWater(c){
  const time={value:0},log={value:new T.Vector3()},strength={value:0}
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{time,log,strength},
    vertexShader:`
      varying vec2 point;
      varying float peak;
      uniform float time,strength;
      uniform vec3 log;
      void main(){
        vec3 at=(modelMatrix*vec4(position,1.)).xyz;
        point=at.xz;
        vec2 r=point-log.xz;
        float a=time*5.6+point.x*2.3;
        float front=smoothstep(-1.,1.,r.x)*exp(-.21*abs(r.x)-.2*r.y*r.y);
        float pile=exp(-abs(r.x-.52)*1.71-.39*r.y*r.y);
        float h=.54+.24*sin(a+point.y*4.31)+.22*cos(a*2.101+.18*r.y);
        peak=(.53*pile+.27*front)*h;
        at.y=.013+.011*h+.219*strength*peak;
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragmentShader:`
      varying vec2 point;
      varying float peak;
      uniform float time,strength;
      uniform vec3 log;
      float burr(vec2 q){
        return fract(52.982*fract(dot(q,vec2(.06711056,.00583715))));
      }
      float brush(vec2 q){
        vec2 i=floor(q),v=fract(q); v=v*v*(3.-2.*v);
        return mix(mix(burr(i),burr(i+vec2(1.,0.)),v.x),mix(burr(i+vec2(0.,1.)),burr(i+1.),v.x),v.y);
      }
      void main(){
        vec2 q=point-log.xz;
        float channel=point.y-(55.19-3.58*smoothstep(21.,61.,point.x));
        float edge=(1.-smoothstep(3.69,5.81,abs(channel)))*smoothstep(4.,12.,point.x)*(1.-smoothstep(50.,61.,point.x));
        float trail=exp(-.36*abs(q.y)-.058*abs(q.x));
        float age=mod(time,600.);
        float x=point.x+age*3.84;
        float offset=.14*sin(.613*x+.42*age+channel*1.93)+.028*cos(3.54*x-1.24*age);
        float y=channel+offset;
        y-=1.15*tanh(q.y*1.45)*exp(-.084*q.x*q.x);
        float groove=brush(vec2(.84*x,4.63*y));
        float dry=brush(vec2(5.8*x-.59*age,39.*y));
        float wash=brush(vec2(.87*x,1.71*y));
        float edgeLight=smoothstep(.721,.94,.39*dry+.47*groove+.14*wash+peak*.58);
        float basin=exp(-.18*q.x*q.x-.119*q.y*q.y);
        float curl=cos(14.*y+1.137*x+dry+4.81*groove);
        float foam=(.76*edgeLight+.29*basin*smoothstep(.61,.99,curl))*(.43+.813*trail);
        vec3 pigment=mix(vec3(.117,.4,.416),vec3(.863,.984,.903),smoothstep(.0,.24,foam));
        gl_FragColor=vec4(pigment,edge*strength*clamp(foam+.041*wash+.077*basin,0.,.816));
      }`,
  })
  const surface=new T.Mesh(new T.PlaneGeometry(58,17,182,61),mat)
  surface.name='Ferry · spring tide'
  surface.position.set(32,.024,53.2)
  surface.rotation.x=-Math.PI/2
  surface.renderOrder=1
  c.root.add(surface)
  return (at,t,k)=>{
    log.value.copy(at)
    time.value=t
    strength.value=k
  }
}
