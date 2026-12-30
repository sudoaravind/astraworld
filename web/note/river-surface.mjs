import * as T from '../vendor/three.js'

import {passage} from './inlet.mjs'

export const channel=passage
const {x,z}=passage
export function surface(c,root,end) {
  const uniforms={
    t:{value:0}, level:{value:0}, hull:{value:new T.Vector3()}, call:{value:new T.Vector3(0,0,99)},
    flyer:{value:new T.Vector3()},wind:{value:new T.Vector2()},
    light:{value:new T.Vector3()},base:{value:new T.Vector2(x,z)},
    strokes:{value:c.gardens.river?.strokes},
  }
  const surfacePaint=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      varying vec2 p;
      uniform vec2 base;
      uniform float level;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        world.y+=level*clamp((world.z-1.)/13.,0.,1.);
        p=world.xz-base;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float t;
      uniform vec3 hull, call;
      uniform vec2 wind,base;
      uniform vec3 flyer;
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
        vec2 chamber=q+base;
        float cut=smoothstep(-5.7,-3.6,chamber.y);
        vec2 eye=chamber-cameraPosition.xz;
        vec2 image=chamber+eye*(1.93/max(.067,cameraPosition.y+.26*ripple));
        float k=min(min(abs(image.y-4.),abs(image.y-16.)),min(abs(image.y-29.),abs(image.y-35.)));
        float lit=1./(1.+square(abs(image.x)-3.25)*10.+square(k)*.521);
        float reflectionAngle=1.-smoothstep(.04,.47,cameraPosition.y/max(.12,length(eye)));
        vec3 shaded=mix(vec3(.019,.146,.182),vec3(.067,.297,.341),.69*reflectionAngle+.47*ripple);
        shaded+=vec3(.94,.49,.126)*lit*(.93+wave*.44+paint*.81);
        shaded+=vec3(.26,.32,.26)*smoothstep(.21,.33,ripple)*(.61+.3*sin(q.y));
        shaded+=vec3(.018,.069,.055)*sin(chamber.y*.85+.14*wave);
        shaded*=.72+.27*(1.-smoothstep(.69,1.4,abs(chamber.x)));
        river=mix(river,shaded,cut);
        vec2 wake=q-hull.xy;
        float w=abs(wake.x)+.32*wake.y;
        river+=vec3(.36,.61,.52)*exp(-11.*abs(w-.49))*
          smoothstep(-4.7,-1.,wake.y)*(1.-smoothstep(-.12,1.,wake.y))*hull.z;
        river*=1.-.61*exp(-1.95*square(wake.x)-.53*square(wake.y));
        float ring=length(p-call.xy)-call.z*2.35;
        river+=vec3(.33,.57,.39)*exp(-14.*abs(ring))*(1.-smoothstep(0.,1.35,call.z));
        vec2 delta=flyer.xz-q;
        vec2 dir=normalize(wind+vec2(.000001));
        float behind=dot(dir,delta);
        float offset=abs(dot(vec2(dir.y,-dir.x),delta));
        float crest=1.-smoothstep(.005,.066,abs(offset-.08-.25*behind+.37*ripple));
        crest*=smoothstep(.0,.18,behind)*(1.-smoothstep(.1,2.1,behind));
        river+=crest*vec3(.34,.66,.49)*smoothstep(1.,5.,length(wind))*(1.-smoothstep(.23,.79,flyer.y));
        float sun=1.-smoothstep(-4.,6.,q.y);
        river+=vec3(.22,.37,.31)*sun*exp(-.18*q.x*q.x)*(.87+.3*wave);
        float haze=smoothstep(8.,43.,distance(p+base,cameraPosition.xz));
        gl_FragColor=vec4(mix(river,vec3(.08,.25,.29),haze*.82),1.);
      }`,
  })
  const pool=new T.Mesh(new T.PlaneGeometry(24,end+4.11,1,72),surfacePaint)
  pool.rotation.x=-Math.PI/2
  pool.position.set(0,.004,(end-4.11)/2)
  pool.name='The river under the palace'
  root.add(pool)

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
      uniform vec2 base;
      uniform float t;
      void main(){
        vec3 n=normalize(cross(dFdx(local),dFdy(local)));
        vec3 a=n*n;
        vec2 uv=local.xy*a.z+local.xz*a.y+local.zy*a.x;
        float grain=texture2D(strokes,uv*vec2(1.5,2.9)).r-.5;
        float drag=texture2D(strokes,uv*vec2(.27,.12)).r-.5;
        float z=p.z-base.y;
        float x=p.x-base.x;
        float arch=mod(z+1.,8.)-4.;
        vec3 delta=vec3(abs(x)-6.6,p.y-2.04,arch);
        float lamp=1./(1.+1.15*dot(delta,delta));
        float sky=exp(-2.*abs(abs(arch)-3.6));
        float wet=1.-smoothstep(.1,1.5,p.y);
        vec3 tint=dye*(.86+.28*drag+.19*grain);
        tint+=vec3(.49,.218,.049)*lamp*(.97+.03*sin(t*8.3+p.x));
        float splash=.5+.5*sin(13.*z+2.4*p.y+sin(t+5.*x)+drag*14.);
        float sun=(1.-smoothstep(-2.,6.,z))*(1.-smoothstep(.6,4.,abs(x)));
        tint+=vec3(.07,.19,.16)*sky*(.87+.36*grain);
        tint+=vec3(.29,.32,.21)*sun*(.7+.56*drag);
        tint+=vec3(.13,.21,.17)*pow(splash,4.)*(1.-smoothstep(0.,1.6,p.y));
        tint+=vec3(.024,.082,.096)*wet*(1.+.24*sin(p.z*7.+t*2.6));
        float mist=smoothstep(6.,42.,distance(cameraPosition,p));
        gl_FragColor=vec4(mix(tint,vec3(.08,.25,.29),mist*.88),1.);
      }`,
  })
  return { paint,update(t,boat,rowing){
    const g=c.g
    uniforms.t.value=t
    uniforms.level.value=c.local.water??0
    if(boat)uniforms.hull.value.set(boat.x-x,boat.z-z,rowing?1:.04)
    else uniforms.hull.value.set(0,100,0)
    uniforms.flyer.value.set(g.x-x,g.y,g.z-z)
    uniforms.wind.value.set(-Math.sin(g.heading)*g.speed,Math.cos(g.heading)*g.speed)
    if(c.callAge<=c.dt)uniforms.call.value.set(g.x-x,g.z-z,0)
    uniforms.call.value.z=c.callAge??99
  }}
}
