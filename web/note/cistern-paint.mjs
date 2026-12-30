import * as T from '../vendor/three.js'

// The inner chambers receive their daylight through rain wells. A common
// set of light pools keeps the carved masonry, the causeway and the brass
// in the same space when flying from one end of the room to the other.
export function cistern(c){
  const clock={value:0},flood={value:0}
  const wells=[4,16,29,35]
  const wicks=new Float32Array(wells.flatMap(z=>[-3.25,1.93,z,2.17,3.25,1.93,z,2.17]))
  c.fire=wicks
  function pigment(linear,metal=false){
    return new T.ShaderMaterial({
      side:T.DoubleSide,vertexColors:true,toneMapped:false,
      uniforms:{clock,flood,strokes:{value:c.gardens.river?.strokes}},
      vertexShader:`
        varying vec3 p, dye;
        void main(){
          vec4 q=modelMatrix*vec4(position,1.);
          p=q.xyz;
          dye=${linear?'max(vec3(0.),1.055*pow(max(color,vec3(0.)),vec3(.4166667))-.055)':'color'};
          gl_Position=projectionMatrix*viewMatrix*q;
        }`,
      fragmentShader:`
        varying vec3 p,dye;
        uniform sampler2D strokes;
        uniform float clock,flood;
        float sq(float x){return x*x;}
        void main(){
          vec3 n=normalize(cross(dFdx(p),dFdy(p)));
          vec3 direction=normalize(cameraPosition-p);
          vec3 w=n*n;
          vec2 uv=p.zy*w.x+p.xz*w.y+p.xy*w.z;
          float brush=texture2D(strokes,mat2(.93,.194,-.061,.6)*uv).r-.5;
          float gouge=texture2D(strokes,mat2(5.5,.44,-.69,2.94)*uv).g-.5;
          float fleck=texture2D(strokes,uv*vec2(.16,.237)).b-.5;
          float run=texture2D(strokes,vec2(uv.x*.698,uv.y*.054)+.15*fleck).r;
          float h=p.y-flood*clamp((p.z-1.)/13.,0.,1.);
          float wn=h+.17*brush+.27*fleck+.23*run;
          float wet=1.-smoothstep(.21,.93,wn);
          float shore=1.-smoothstep(.03,2.4,h);
          float dz=min(min(abs(p.z-4.),abs(p.z-16.)),min(abs(p.z-29.),abs(p.z-35.)));
          float fire=1./(1.+.67*sq(abs(p.x)-3.25)+.57*sq(p.y-1.87)+.61*dz*dz);
          float shade=smoothstep(.09,.85,run+.34*fleck-.36*gouge);
          float grit=.29*brush+.17*fleck+.097*gouge;
          float glint=sin(5.*p.x+3.67*p.z+7.4*h+3.*brush+clock*1.32)
                     +sin(4.*h-8.*p.z+5.1*fleck+3.*run-clock*1.73);
          float bounce=(.31+.41*smoothstep(-.19,1.73,glint))*shore;
          float port=p.x+.462*(p.y-4.);
          float sky=exp(-.37*sq(p.z-19.37-.181*(p.y-3.))-.22*sq(port+2.49));
          float another=exp(-.146*sq(p.z-33.611+.337*p.y)-.33*sq(port-.77));
          float spill=.33*sky+.35*another;
          vec3 c=dye;
          #ifdef FITTING
            float fres=pow(1.-abs(dot(n,direction)),3.);
            vec3 ray=reflect(-direction,n);
            float shine=sq(max(0.,dot(ray,normalize(vec3(.53,.46,-.57)))));
            float lustre=.47*pow(shine,5.)+.12*shine;
            float band=pow(max(0.,sin(dot(n,vec3(1.46,1.7,3.21))+.218*gouge)),9.);
            float gold=smoothstep(.04,.53,dye.g-dye.b)*smoothstep(.45,.91,dye.r);
            c*=vec3(.96,.973,.893)*(.88+.1*n.y+.13*n.x);
            c+=max(0.,n.y)*vec3(.073,.092,.096);
            c+=gold*vec3(.98,.91,.48)*(lustre+.112*band+fres*.23);
            c+=vec3(.63,.33,.087)*grit;
            c+=fres*vec3(.02,.043,.089)+.14*fire*vec3(.83,.48,.231);
            c+=vec3(.037,.174,.153)*(bounce+.26*sky);
          #else
            c*=vec3(.844,.919,.982)*(.91+.23*shade+.19*fleck);
            c+=grit*vec3(.61,.74,.79);
            c*=1.-.39*wet;
            float floorLight=max(0.,n.y);
            float patina=(1.-smoothstep(.11,1.197,wn+run))*(1.-floorLight);
            c=mix(c,vec3(.041,.252,.203)+vec3(.086,.159,.065)*shade,.69*patina);
            c+=vec3(.021,.159,.174)*bounce*(1.-.52*floorLight);
            c+=vec3(.34,.123,.026)*fire*(.86+.145*shade);
            c+=vec3(.37,.66,.69)*spill*(.83+.57*brush);
            float ray=smoothstep(.34,.74,sin(7.17*port+1.14*brush-.611*p.z));
            c+=spill*vec3(.63,.784,.641)*ray*(.16+.61*floorLight);
            float d=length(p.xz-vec2(.0,35.));
            float base=1.-smoothstep(.44,.86,d+.041*brush);
            float tile=floorLight*(1.-smoothstep(.04,.164,abs(p.y-.432)));
            float stain=texture2D(strokes,mat2(.25,.424,-.31,.19)*uv).g;
            float puddle=tile*smoothstep(.38,.54,stain+.117*brush+.18*wet);
            c=mix(c,c*vec3(.53,.7,.81)+vec3(.021,.053,.061),.74*puddle);
            vec3 sheen=reflect(-direction,n);
            float streak=pow(max(0.,dot(sheen,normalize(vec3(.16,.82,-.33)))),4.);
            c+=puddle*(.07+.6*streak)*vec3(.32,.47,.52)*(.64+gouge);
            c*=1.-tile*(.55*base+.181*exp(-.62*d*d));
            float endWall=smoothstep(37.2,38.03,p.z);
            c+=vec3(.04,.124,.137)*endWall*(.9+.33*fleck);
            c*=.857+.143*smoothstep(-.12,.176,h+.09*brush);
          #endif
          float gap=length(p-cameraPosition);
          c=mix(c,vec3(.106,.283,.317)+.146*spill,.38*smoothstep(5.5,34.,gap));
          gl_FragColor=vec4(c,1.);
        }`,
      defines:metal?{FITTING:1}:{},
    })
  }
  const rock=pigment(true),paver=pigment(false),brass=pigment(true,true)
  function replace(mesh,material){
    mesh.material.dispose()
    mesh.material=material
  }
  return {rock,paver,brass,replace,update(t,water){
    clock.value=t
    flood.value=water
  }}
}
