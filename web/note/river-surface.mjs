import * as T from '../vendor/three.js'

// The shader and the patrol use the same cone in metres on the water.
// The two banks are deliberately further apart than a lamp can reach.
export const channel={gate:48,stream:3.4,radius:9.3,spread:.49}

export function surface(c,end) {
  const {boat,patrols}=c.local
  const uniforms={
    t:{value:0}, hull:{value:new T.Vector3()}, call:{value:new T.Vector3(0,0,99)},
    origin:{value:[new T.Vector2(),new T.Vector2()]},
    aim:{value:[new T.Vector2(),new T.Vector2()]},
    strokes:{value:c.gardens.river?.strokes},
  }
  const surfacePaint=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      varying vec2 p;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        p=world.xz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float t;
      uniform vec3 hull, call;
      uniform vec2 origin[2], aim[2];
      uniform sampler2D strokes;
      float square(float v){return v*v;}
      void main(){
        float paint=texture2D(strokes,p*vec2(.11,.38)+vec2(-t*.009,t*.037)).r-.5;
        float eddy=texture2D(strokes,p.yx*vec2(.51,.18)+vec2(.054*t,.013*t)).r-.5;
        float wave=sin(19.*p.y+2.3*sin(5.*p.x+t)+2.*t+14.*paint)
                  +.52*sin(36.*p.y-3.*t+8.*p.x+18.*eddy);
        float ripple=.092*wave+.49*paint+.38*eddy;
        vec2 q=p+vec2(ripple,ripple*.24);
        float bank=abs(q.x);
        float arch=mod(q.y+1.,8.)-4.;
        float reflection=exp(-.74*square(arch));
        float sky=exp(-.98*square(abs(arch)-3.4));
        vec3 river=mix(vec3(.022,.108,.172),vec3(.043,.38,.39),.57+.22*sin(q.y*1.8+q.x)+ripple);
        river+=vec3(.14,.37,.32)*sky*(.63+.2*wave)*(.35+.65*smoothstep(0.,5.,bank));
        river+=vec3(.72,.36,.092)*reflection*exp(-.15*square(bank-6.))*(.7+.4*wave);
        river+=vec3(.26,.36,.29)*smoothstep(.15,.29,ripple);
        river*=1.-.64*smoothstep(5.,6.35,bank);
        vec2 wake=q-hull.xy;
        float w=abs(wake.x)+.32*wake.y;
        river+=vec3(.36,.61,.52)*exp(-11.*abs(w-.49))*
          smoothstep(-4.7,-1.,wake.y)*(1.-smoothstep(-.12,1.,wake.y))*hull.z;
        river*=1.-.61*exp(-1.95*square(wake.x)-.53*square(wake.y));
        float ring=length(p-call.xy)-call.z*2.35;
        river+=vec3(.33,.57,.39)*exp(-14.*abs(ring))*(1.-smoothstep(0.,1.35,call.z));
        for(int i=0;i<2;i++){
          vec2 delta=p-origin[i];
          float d=max(.001,length(delta));
          float ray=dot(delta,aim[i])/d;
          float glow=smoothstep(${Math.cos(channel.spread)-.024},${Math.cos(channel.spread)+.024},ray);
          glow*=1.-smoothstep(${channel.radius-.35},${channel.radius+.35},d);
          river=mix(river,vec3(1.,.68,.19)+ripple*.34,glow*(.85-.038*d));
          river+=vec3(.7,.24,.08)*exp(-1.35*d);
        }
        float haze=smoothstep(8.,43.,distance(p,cameraPosition.xz));
        gl_FragColor=vec4(mix(river,vec3(.08,.25,.29),haze*.82),1.);
      }`,
  })
  const pool=new T.Mesh(new T.PlaneGeometry(16,end+6),surfacePaint)
  pool.rotation.x=-Math.PI/2
  pool.position.set(0,.002,(end-6)/2)
  pool.name='The river under the palace'
  c.root.add(pool)

  // Display-space swatches, like the pigments on the outdoor landmarks.
  const paint=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,vertexColors:true,
    vertexShader:`
      varying vec3 dye, local, p;
      void main(){
        dye=color;
        local=position;
        vec4 world=modelMatrix*vec4(position,1.);
        p=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 dye, local, p;
      uniform sampler2D strokes;
      uniform float t;
      void main(){
        vec3 n=normalize(cross(dFdx(local),dFdy(local)));
        vec3 a=n*n;
        vec2 uv=local.xy*a.z+local.xz*a.y+local.zy*a.x;
        float grain=texture2D(strokes,uv*vec2(1.5,2.9)).r-.5;
        float drag=texture2D(strokes,uv*vec2(.27,.12)).r-.5;
        float arch=mod(p.z+1.,8.)-4.;
        vec3 delta=vec3(abs(p.x)-6.6,p.y-2.04,arch);
        float lamp=1./(1.+1.15*dot(delta,delta));
        float sky=exp(-2.*abs(abs(arch)-3.6));
        float wet=1.-smoothstep(.1,1.5,p.y);
        vec3 tint=dye*(.86+.28*drag+.19*grain);
        tint+=vec3(.49,.218,.049)*lamp*(.97+.03*sin(t*8.3+p.x));
        tint+=vec3(.07,.17,.19)*sky;
        tint+=vec3(.024,.082,.096)*wet*(1.+.24*sin(p.z*7.+t*2.6));
        float mist=smoothstep(6.,42.,distance(cameraPosition,p));
        gl_FragColor=vec4(mix(tint,vec3(.08,.25,.29),mist*.88),1.);
      }`,
  })
  return { paint,update(){
    uniforms.t.value=c.time
    uniforms.hull.value.set(boat.x,boat.z,c.local.rowing?1:.04)
    if(c.callAge<=c.dt)uniforms.call.value.set(c.g.x,c.g.z,0)
    uniforms.call.value.z=c.callAge
    for(const [i,p] of patrols.entries()){
      uniforms.origin.value[i].set(p.x,p.z)
      uniforms.aim.value[i].set(p.dx,p.dz)
    }
  }}
}
