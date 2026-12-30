import * as T from '../vendor/three.js'
import { valleyView } from '../horizon.mjs'
import { adjacent, periods } from './daylight.mjs'

const fixedMist={off:0,light:.4,thick:1.25}
const palettes={}
for(const [key,period] of Object.entries(periods)){
  const palette=palettes[key]={...period}
  for(const field of ['top','rim','haze','tint','bounce']){
    const hex=parseInt(period[field].slice(1),16)
    palette[field]=new T.Vector3(hex>>16,hex>>8&255,hex&255).multiplyScalar(1/255)
  }
}

// The river, foliage, buildings and bird all end in display-space pigment.
// Glaze the finished scene there, so streamed models inherit the same light.
// The horizon layer only reaches pixels at clear depth (sky and river).
const screen = `
  varying vec3 look;
  void main(){
    vec2 corner=position.xy;
    look=vec3(corner.x/projectionMatrix[0][0],corner.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
    gl_Position=vec4(corner,1.,1.);
  }`

const horizon = `
  varying vec3 look;
  uniform sampler2D clouds, brush;
  uniform vec3 zenith, horizon;
  uniform float clock, storm, dawn, skyMix, night;
  ${valleyView}

  float stars(vec2 p){
    vec2 cell=floor(p);
    vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
    h+=dot(h,h.yzx+33.33);
    vec3 k=fract((h.xxy+h.yzz)*h.zyx);
    float r=length(fract(p)-.15-.7*k.xy);
    return smoothstep(.88,1.,k.z)*(1.-smoothstep(.007,.079,r));
  }

  void main(){
    vec3 dir=valleyRay(look,cameraPosition.y);
    float h=abs(dir.y);
    float fade=smoothstep(.16,.56,h);
    // Keep the silhouettes along the lower rim of the estuary painting.
    // The water carries a quieter, broken echo of the moving clouds.
    float reflection=mix(.26*(1.-smoothstep(.0,.6,h)),1.,smoothstep(-.012,0.,dir.y));
    if(reflection<=0.) discard;
    float angle=h>.99999 ? 0. : atan(dir.x,dir.z)*.15915494;
    vec2 uv=vec2(angle+.38-clock*.0021,.26+asin(min(h,.999))*.48);
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    dx.x-=round(dx.x); dy.x-=round(dy.x);
    vec2 layer=dir.xz/(.17+h);
    float smudge=texture2D(brush,layer*.11+vec2(-clock*.009,.05)).r-.5;
    float paint=textureGrad(clouds,uv+smudge*.012,dx,dy).r;
    // Close the cylinder with a flat piece of the high-cloud painting
    // before its longitude lines would pinch together at the zenith.
    vec2 ceiling=vec2(.18-clock*.0021,.72)+layer*vec2(.067,.265);
    float wisps=texture2D(clouds,ceiling).r;
    float tufts=smoothstep(.25,.94,mix(paint,wisps,smoothstep(.64,.90,h)));
    float rim=1.-smoothstep(.055,.52,h);
    float light=length(vec3(dir.x,h,dir.z)-vec3(.3075,.1445,.94055));
    float halo=exp(-light*4.);
    vec3 colour=mix(vec3(.23,.32,.458),vec3(.58,.72,.76),rim);
    colour+=vec3(.245,.22,.194)*(tufts-.5+smudge*.41)+halo*.14;
    float strength=storm*(.35+.53*fade)+dawn*(.27+.37*fade);
    if(dawn>0.){
      vec3 sunrise=mix(vec3(.40,.58,.78),vec3(1.,.74,.594),rim);
      sunrise+=vec3(.23,.17,.132)*(tufts-.42+smudge*.25);
      sunrise+=vec3(.37,.49,.27)*halo;
      colour=mix(colour,sunrise,dawn);
    }
    if(skyMix>0.){
      colour=mix(zenith,horizon,rim);
      colour+=vec3(.23,.17,.132)*(tufts-.42+smudge*.25)*(1.-night);
      colour+=vec3(.37,.49,.27)*halo*(1.-night);
      strength=skyMix*(.36+.61*fade);
    }
    if(night>0.){
      vec3 sky=vec3(0.);
      sky+=vec3(.11,.079,.16)*(tufts+smudge*.38);
      vec2 vault=dir.xz/(1.+h);
      sky+=vec3(.86,.914,1.)*stars(vault*52.)*smoothstep(.21,.43,h)*(1.-.83*tufts);
      sky+=vec3(.96,.965,.83)*(1.-smoothstep(.021,.024,light));
      sky+=vec3(.32,.48,.66)*exp(-light*9.);
      colour+=sky*night;
    }
    strength*=.53+.47*fade;
    strength=mix(strength,1.,night*(1.-smoothstep(.023,.09,light)));
    gl_FragColor=vec4(colour,strength*reflection);
  }`

// Low sun through the canopy. Soft shafts widen towards the ground and
// disappear into the haze at each end. Place the cards in the world so
// trunks, roofs and branches can occult them as the view changes.
const rays = `
  attribute vec4 ray;
  varying vec2 st;
  varying float glow, phase;
  uniform float clock;
  void main(){
    st=position.xy;
    float y=(position.y+1.)*.5;
    vec3 foot=vec3(ray.x,0.,ray.y);
    vec3 axis=vec3(.602,1.,.742);
    vec3 across=cross(normalize(axis),cameraPosition-foot);
    float offset=length(across);
    phase=ray.w;
    vec3 p=foot+axis*(23.+3.*cos(phase))*y;
    p+=across/max(.01,offset)*st.x*ray.z*(1.18-.7*y);
    glow=(.86+.14*sin(clock*.59+phase))*smoothstep(1.,4.+ray.z,offset)
         *(1.-smoothstep(47.,112.,distance(cameraPosition,foot)));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`

export function makeLight(scene, uniforms) {
  const background=scene.children.find(o=>o.material?.uniforms?.monsoon)?.material.uniforms
  const quad=new T.PlaneGeometry(2,2)
  const tint=new T.Vector3(), bounce=new T.Vector3()
  const haze=new T.Vector3()
  const light={...uniforms, dawn:{value:0}, skyMix:{value:0}, night:{value:0}, sunlight:{value:0},
    zenith:{value:new T.Vector3()}, horizon:{value:new T.Vector3()},
    tint:{value:tint}, bounce:{value:bounce}, clouds:background?.monsoon, brush:uniforms.brush}

  function layer(name,order,fragmentShader,blending,depthTest=false,geometry=quad,vertexShader=screen){
    const material=new T.ShaderMaterial({uniforms:light,vertexShader,fragmentShader,premultipliedAlpha:blending===T.MultiplyBlending,
      transparent:true,depthTest,depthWrite:false,blending,side:T.DoubleSide,forceSinglePass:true})
    const mesh=new T.Mesh(geometry,material)
    mesh.name=name
    mesh.frustumCulled=false
    mesh.renderOrder=order
    mesh.visible=false
    scene.add(mesh)
    return mesh
  }
  const shade=layer('Cloud shadow',400,`
    uniform vec3 tint;
    void main(){gl_FragColor=vec4(tint,1.);}`,T.MultiplyBlending)
  const veil=layer('Light from the river',401,`
    varying vec3 look;
    uniform vec3 bounce;
    void main(){
      float rim=1.-smoothstep(.02,.66,abs(normalize(look).y));
      gl_FragColor=vec4(bounce*(.50+.50*rim),1.);
    }`,T.AdditiveBlending)
  const sky=layer('Cloudbanks',402,horizon,T.NormalBlending,true)
  const sheaf=new T.InstancedBufferGeometry().copy(quad)
  const bands=[]
  for(const [x,z,w] of [
    [42,38,3],[28,40,2],[10,21,4],[-8,-14,5],[56,30,3],[35,-10,6],[-21,34,4],
    [144,1,5.8],[137,-6,2.8],[141,-21,4.1],[155,-13,1.8],[173,12,5.2],
    [115,23,3.8],[78,24,4],[160,80,6],[-51,-10,4.7],[-61,9,2.3],
    [153,97,2.3],[158,94,1.14],[164,93,2.9],
    [-146,-36,4],[-151,-19,6],[-193,14,3.1],[36,-99,3.4],[-38,-113,4],
  ]){
    for(const [offset,width] of [[0,1],[-.47,.24],[.78,.14]]){
      bands.push(x+.77*w*offset,z-.63*w*offset,w*width,x+offset)
    }
  }
  sheaf.setAttribute('ray',new T.InstancedBufferAttribute(new Float32Array(bands),4))
  sheaf.instanceCount=bands.length/4
  const sunbeams=layer('Light through the flowering trees',403,`
    uniform float sunlight, clock, night;
    varying vec2 st;
    varying float glow, phase;
    void main(){
      float edge=1.-smoothstep(.04,1.,abs(st.x));
      float line=sin(17.*st.x+phase+.37*sin(clock*.55+phase));
      float strands=.72+.17*line+.11*sin(39.*st.x+phase);
      float beam=edge*strands*smoothstep(-1.,-.32,st.y)*(1.-smoothstep(.08,1.,st.y));
      vec3 colour=mix(vec3(1.,.822,.502),vec3(.27,.71,1.),night);
      gl_FragColor=vec4(colour,sunlight*glow*beam);
    }`,T.AdditiveBlending,true,sheaf,rays)

  return function updateLight(free,storm,dawn,hidden){
    let lamps=0
    const mist=uniforms.lowMist.value
    if(free && !hidden){
      const {sun='day',phase=0}=free
      const a=palettes[sun], b=palettes[adjacent(sun,Math.sign(phase))]
      const t=T.MathUtils.smoothstep(Math.abs(phase),0,1)
      const mix=field=>T.MathUtils.lerp(a[field],b[field],t)
      tint.lerpVectors(a.tint,b.tint,t)
      bounce.lerpVectors(a.bounce,b.bounce,t)
      light.zenith.value.lerpVectors(a.top,b.top,t)
      light.horizon.value.lerpVectors(a.rim,b.rim,t)
      light.skyMix.value=mix('sky')
      light.night.value=mix('stars')
      light.sunlight.value=mix('rays')
      lamps=mix('lamps')
      haze.lerpVectors(a.haze,b.haze,t).toArray(mist)
      mist[3]=fixedMist[free.mist] ?? mix('mist')
      if(free.mode==='note'&&storm>0){
        // Light drains out of the morning as the monsoon front passes.
        // Keep the warm colour already on the lamps and in the reflections.
        tint.multiplyScalar(1-.29*storm)
        tint.x*=1-.27*storm
        tint.z+=.146*storm
        bounce.x*=1-.59*storm
        bounce.z+=.057*storm
        light.sunlight.value*=1-.94*storm
        light.skyMix.value*=1-.97*storm
        lamps=Math.max(lamps,.47*storm)
      }
    }else{
      mist[3]=light.skyMix.value=light.night.value=0
      light.sunlight.value=Math.max(0,.128-.19*storm+.074*dawn)
      tint.set(1-.40*storm-.05*dawn,1-.26*storm-.146*dawn,1-.126*storm-.18*dawn)
      bounce.set(.033*storm+.113*dawn,.064*storm+.065*dawn,.092*storm+.071*dawn)
    }
    light.dawn.value=dawn
    const active=!hidden && storm+dawn+light.skyMix.value>0
    shade.visible=veil.visible=active
    sky.visible=active && !!background
    sunbeams.visible=!hidden && light.sunlight.value>0
    return lamps
  }
}
