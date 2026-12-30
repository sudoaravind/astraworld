import * as T from '../vendor/three.js'
import {wardrobe as tailor} from './wardrobe.mjs'
import {archive} from '../wildlife/archive.mjs'
import {playFigure} from './performance.mjs'

// Bind colour, embroidered borders and the print are the artist's original
// pigments. Skin is lit in world space so turning through a shaft of sunlight
// does not carry the key light along with the face.
const vertexShader=`
attribute vec4 paint;
attribute vec3 joints;
#ifdef PORTRAIT
  attribute vec3 smile,blink,speak,roundLips,grasp;
  uniform vec2 curl;
  uniform vec4 expression;
#endif
#ifdef DRAPE
  attribute vec3 stride;
#endif
uniform mat4 bones[18];
uniform vec4 build, profile;
uniform vec3 dye, silk;
uniform float ageing;
varying vec3 N,V,P,pigment;
varying vec2 thread;
varying float kind;
void main(){
  kind=paint.a;
  thread=uv;
  pigment=paint.rgb*paint.rgb;
  if(kind==1.)pigment=silk;
  if(kind==3.)pigment*=mix(vec3(1.),vec3(.76,.69,.67),ageing);
  if(kind==4.)pigment=mix(pigment,vec3(.29,.23,.19),max(0.,ageing-.73)*2.1);
  if(kind==5.)pigment=dye;
  vec3 p=position;
  #ifdef PORTRAIT
    p+=expression.x*smile+expression.y*blink+expression.z*speak+expression.w*roundLips;
    p+=grasp*(position.x<0.?curl.x:1.-curl.y);
  #endif
  #ifdef DRAPE
    p+=stride;
  #endif
  mat4 pose=bones[int(joints.x)];
  float weight=joints.z/255.;
  if(weight>.001)pose=pose*(1.-weight)+bones[int(joints.y)]*weight;
  vec3 n=normalize(mat3(pose)*normal);
  if(kind==4.){
    // The fine seams on the sculpt describe locks, not a separate
    // reflective surface for every strand. Carry light across a tuft.
    vec3 crown=normalize((p-vec3(-.002,1.503,-.011))*vec3(1.16,.97,.88));
    float blend=smoothstep(1.42,1.51,p.y)*smoothstep(-.105,-.055,p.z);
    n=normalize(mix(n,mat3(pose)*crown,.78*blend));
  }
  vec3 q=(pose*vec4(p,1.)).xyz;
  // Broader jaws, brows, shoulders and a straighter fall to the doublet.
  // These adjustments also affect the garment and the jewellery.
  float face=smoothstep(1.325,1.413,p.y)*(1.-smoothstep(.112,.165,abs(p.x)));
  float jaw=face*(1.-smoothstep(1.418,1.493,p.y));
  float chest=smoothstep(.86,1.13,p.y)*(1.-smoothstep(1.28,1.38,p.y));
  vec3 lateral=normalize(bones[1][0].xyz);
  float width=build.x*face+build.y*jaw;
  q+=lateral*(width*p.x);
  q.x*=1.+build.z*chest;
  q.z-=chest*build.z*.142*(1.-smoothstep(.13,.19,abs(p.x)))*smoothstep(.0,.11,p.z);
  vec3 up=normalize(bones[1][1].xyz);
  vec3 front=normalize(bones[1][2].xyz);
  float brow=face*smoothstep(1.485,1.51,p.y)*(1.-smoothstep(1.51,1.534,p.y))*smoothstep(.025,.08,p.z);
  q+=front*(.035*build.z*brow)+up*(build.y*.076*face*(p.y-1.48));
  q+=(lateral*p.x+front*p.z+up*(p.y-1.46))*build.w*face;

  // Shape the face in its bind coordinates, then project the offsets
  // onto the turned head. Lids, lashes and eyes stay in one socket.
  if(face>0.){
    float x=p.x+.004;
    float cheek=face*smoothstep(.027,.061,abs(x))*smoothstep(.025,.07,p.z)
      *smoothstep(1.402,1.452,p.y)*(1.-smoothstep(1.46,1.484,p.y));
    float tip=face*(1.-smoothstep(.007,.024,abs(x)))*smoothstep(.084,.103,p.z)
      *smoothstep(1.436,1.45,p.y)*(1.-smoothstep(1.473,1.502,p.y));
    float lower=face*(1.-smoothstep(1.387,1.473,p.y));
    float bridge=face*(1.-smoothstep(.005,.017,abs(x)))*smoothstep(.068,.091,p.z)
      *smoothstep(1.44,1.475,p.y)*(1.-smoothstep(1.479,1.51,p.y));
    q+=(tip+.62*bridge)*(front*profile.x+lateral*.0024*profile.z);
    q+=lower*(front*.004-up*.017)*profile.y;
    q+=cheek*(lateral*x*.112+front*.007)*profile.z;
    q+=brow*(up*(-.0016+.002*smoothstep(.002,.04,abs(x)))*profile.y);
  }
  P=p;
  vec4 world=modelMatrix*vec4(q,1.);
  N=normalize(mat3(modelMatrix)*n);
  V=cameraPosition-world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
}`
const fragmentShader=`
varying vec3 N,V,P,pigment;
varying vec2 thread;
varying float kind;
uniform float warmth, shelter, ageing, lamplight, dawn;
uniform vec4 build, profile;
uniform vec3 key,passenger;
void main(){
  vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
  vec3 v=normalize(V);
  vec3 albedo=pigment;
  bool zari=kind>1.5 && kind<2.5;
  bool skin=kind>2.5 && kind<3.5;
  bool hair=kind>3.5 && kind<4.5;
  if(skin)albedo*=mix(vec3(1.),vec3(.51,.43,.41),profile.w);
  if(hair){
    float sweep=1.21*P.y-.46*P.z+.027*sin(24.*P.x+1.1*sin(P.y*14.));
    float strand=.55+.29*sin(246.*sweep+sin(99.*P.z))+.16*sin(603.*sweep+P.x*27.);
    albedo*=.91+.228*strand;
    float temples=smoothstep(.032,.076,abs(P.x+.005))*smoothstep(-.04,.037,P.z);
    albedo+=vec3(.082,.075,.072)*smoothstep(.64,.98,ageing)*temples*smoothstep(.367,.824,strand);
  }
  if(skin&&build.z>.08){
    float chin=1.411+.053*pow(clamp(abs(P.x+.004)/.074,0.,1.),2.);
    float tuft=.001*sin(P.x*113.+P.y*108.)+.0014*sin(P.z*220.);
    float grain=fract(sin(dot(floor(P.xy*1300.),vec2(71.2,91.63)))*41632.58);
    albedo=mix(albedo,vec3(dot(albedo,vec3(.33,.55,.12))),.105);
    float stubble=(1.-smoothstep(chin-.012,chin+.012,P.y+tuft))*smoothstep(1.365,1.387,P.y)*smoothstep(-.012,.058,P.z);
    albedo=mix(albedo,mix(vec3(.023,.013,.023),vec3(.136,.104,.09),ageing)*(.92+grain*.125),stubble*mix(.21,.76,smoothstep(.37,.84,ageing)));
    float temple=smoothstep(.019,.03,abs(P.x+.004))*smoothstep(.054,.085,P.z);
    float pocket=1.-smoothstep(.001,.009,abs(P.y-1.475-.002*sin(P.x*101.)));
    albedo*=1.-.19*temple*pocket*ageing;
  }
  if(kind>.5 && kind<1.5){
    vec2 uv=thread;
    uv.x+=floor(uv.y)*.5;
    float d=dot(abs(fract(uv)-.5),vec2(1.27,1.));
    float aa=clamp(fwidth(d),.01,.12);
    float motif=1.-smoothstep(.056-aa*.5,.085+aa*.5,d);
    albedo=mix(albedo,vec3(.65,.29,.065),motif*.72);
  }
  vec3 L=normalize(key);
  float wrap=clamp(.36+.64*dot(n,L),0.,1.);
  float facing=clamp(dot(n,v),0.,1.);
  vec3 halfV=normalize(L+v);
  float glint=pow(max(0.,dot(n,halfV)),zari?38.:hair?42.:29.);
  float edge=pow(1.-facing,3.)*(.19+.81*max(n.y,0.));
  // Hold a cool reflected light in the folds. Broad facets pick up a
  // warmer second value, like the paint on the surrounding stonework.
  vec3 shade=mix(vec3(.53,.55,.65),vec3(.30,.35,.49),shelter);
  vec3 sun=mix(vec3(1.19,1.11,.96),vec3(1.38,.96,.64),warmth);
  float dab=.037*sin(dot(P,vec3(52.,103.,61.))+1.66*sin(193.*P.z+26.*P.y));
  float wash=wrap*.78+.22*smoothstep(.11,.52,wrap+dab);
  float bounce=max(0.,dot(n,normalize(vec3(-.77,.16,-.51))));
  vec3 rgb=albedo*(shade+n.y*.113+sun*wash*1.065+vec3(.25,.22,.21)*bounce);
  if(kind>.5&&kind<1.5 || kind>4.5){
    float weave=sin(P.y*381.+P.x*81.)*sin(P.z*272.-P.x*281.);
    rgb*=1.+.035*weave+.029*sin(dot(P,vec3(127.,77.,49.)));
  }
  if(hair){
    float streak=.59+.235*sin(97.*P.x+86.*P.y)+.17*sin(174.*P.z+111.*P.x);
    glint*=streak;
    edge*=streak;
  }
  rgb+=vec3(1.,.84,.57)*(glint*(zari?.61:hair?.044:skin?.038:.021)+edge*(hair?.047:.13));
  if(skin){
    float portrait=smoothstep(1.34,1.42,P.y)*(1.-smoothstep(1.54,1.62,P.y));
    rgb+=vec3(.053,.018,.008)*smoothstep(-.35,.28,dot(n,L))*pow(1.-facing,1.6);
    vec3 fill=vec3(.92,.97,.998)*albedo*(.87+.56*max(facing,0.));
    rgb=mix(rgb,fill,portrait*(.118+.13*shelter));
    rgb+=portrait*vec3(.012,.007,.007)*smoothstep(.07,.97,facing);
    // Soft occlusion beneath the lower lip, brows and on the neck.
    float centre=1.-smoothstep(.011,.029,abs(P.x+.004));
    float lip=centre*(1.-smoothstep(.002,.009,abs(P.y-1.411)));
    float brow=1.-smoothstep(.001,.009,abs(P.y-1.498));
    float chin=1.-smoothstep(.015,.058,abs(P.y-1.368));
    rgb*=1.-.16*lip*smoothstep(.07,.091,P.z)-.116*brow*smoothstep(.047,.078,P.z)
           -.28*chin*smoothstep(-.05,.05,P.z);
    rgb*=mix(vec3(1.),vec3(.77,1.14,1.176),dawn);
    // The breast and wing cut the skylight on fingers directly below.
    vec3 under=cameraPosition-V-passenger;
    float shadow=1.-smoothstep(.019,.053,length(under*vec3(1.,.74,.78)));
    rgb*=1.-.57*shadow;
  }
  // The oil lamp is just behind both speakers. Keep the far cheek blue.
  float rim=max(0.,dot(n,normalize(vec3(-.2,.61,-.93))));
  rgb+=lamplight*(albedo+vec3(.109,.031,.009))*vec3(1.12,.58,.22)*(.27+1.41*rim);
  if(skin)rgb/=1.+max(vec3(0.),rgb-.31)*vec3(.42,.26,.17);
  rgb*=mix(.61,1.,smoothstep(-.025,.425,P.y));
  gl_FragColor=vec4(sRGBTransferOETF(vec4(rgb,1.)).rgb,1.);
}`

const style={
  Gardener:[0xb33b29,0x197b73,1,       0,0,0,0,0],
  Captain: [0x963530,0x263951,1.087,  .066,.26,.16,0,.69],
  Guard:   [0x204869,0x823334,1.066,  .039,.21,.126,0,.51],
  Scout:   [0x335368,0x914528,1.024,  .023,.133,.089,0,.32],
  Catcher: [0x863529,0x44304e,1.063,  .039,.21,.129,0,.68],
  Keeper:  [0x225063,0x8b3a28,1.063,  .019,.167,.113,0,.92],
  Child:   [0xe59734,0x94302b,.676,  .035,.04,0,.164,.17],
  Merchant:[0x843746,0xe79c3c,1.013, .024,.084,.032,0,.38],
  Villager:[0x29654e,0x7e3125,1.012, .04,.086,.035,0,.29],
}
function wardrobe(role){
  const {model,index}=role
  if(model==='Merchant'&&index===0)return [0x7a3131,0xd79b3a,1.007,.067,.218,.055,0,.979]
  if(model==='Merchant'&&index===1)return [0xac622d,0x352c53,1.061,.052,.16,.15,0,.94]
  if(model==='Merchant'&&index===2)return [0x95273d,0x455f9b,.961,0,.083,0,0,.46]
  if(model==='Villager'&&index===1)return [0x51365f,0x2e6263,.984,.02,.07,.01,0,.91]
  if(model==='Villager'&&index===2)return [0x835034,0x40395a,1.031,.032,.217,.125,0,.59]
  if(model==='Villager'&&index===3)return [0x864535,0x327283,1.034,.04,.062,.139,0,.32]
  if(model==='Villager'&&index===4)return [0xbc763f,0x378075,.967,.045,.15,.102,0,.29]
  return style[model]??style.Villager
}

// Bridge projection, chin length, cheek fullness and skin tone.
const features={
  Keeper:    [.012,.86,-.58,.13],
  Child:     [-.0036,-1,.58,.44],
  Merchant0: [.009,.657,.84,.381], Merchant1:[.01,.28,.23,.35], Merchant2:[-.003,.31,-.56,.69],
  Villager0: [0,-.27,.3,.48], Villager1:[.006,.36,-.41,.42], Villager2:[.011,.42,.27,.52],
  Villager3: [.009,.117,.52,.83], Villager4:[.006,.24,-.07,.54],
}
// Vertex buffers are shared by every actor. Only an actor's current stride,
// uniform palette and pose are instance data.
export function unpackCast(buffer){
  const length=new DataView(buffer).getUint32(0,true)
  const book=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,length)))
  if(book.version!==1)throw Error('Unknown portrait archive')
  const start=4+length, {cycle}=book
  const bytes=(at,n)=>new Uint8Array(buffer,start+at,n)
  const units=(at,n)=>Float32Array.from(new Int16Array(buffer,start+at,n),x=>x*.0001)
  const index=(at,n)=>new Uint32Array(buffer,start+at,n)
  const parts=[],costumes=new Map()
  for(const [name,p] of Object.entries(book.parts)){
    const g=new T.BufferGeometry()
    const attribute=(key,array,size=3,normal=false)=>g.setAttribute(key,new T.BufferAttribute(array,size,normal))
    g.setIndex(new T.BufferAttribute(index(p.index,p.elements),1))
    attribute('position',units(p.xyz,p.count*3))
    attribute('normal',new Int8Array(buffer,start+p.normal,p.count*3),3,true)
    attribute('paint',Float32Array.from(bytes(p.paint,p.count*4),(x,i)=>i%4===3?x:x/255),4)
    attribute('joints',bytes(p.joints,p.count*3))
    if(p.uv!==undefined)attribute('uv',new Float32Array(buffer,start+p.uv,p.count*2),2)
    if(p.shapes){
      g.deleteAttribute('normal')
      g.computeVertexNormals()
      for(const [key,at] of Object.entries(p.shapes))attribute(key==='round'?'roundLips':key,units(at,p.count*3))
    }
    const runs=p.walk?.map(r=>({ids:index(r.at,r.count),data:units(r.values,r.count*cycle*3)}))
    parts.push({name,g,runs})
  }
  return function figure(role,c){
    const {model,index:variant}=role
    const root=new T.Group()
    const [shirt,cloth,size,width,jaw,shoulder,young,age]=wardrobe(role)
    const male=shoulder>.08
    const child=model==='Child'
    const seller=model==='Merchant'&&!male
    const neighbour=model==='Villager'&&!male
    root.name=model==='Gardener'?'Mullai · B':model+' · river court'
    root.scale.setScalar(size)
    const skin=new Float32Array(4),curl=new Float32Array(2)
    const bones=Array.from({length:18},()=>new T.Matrix4())
    const inside=c.id>=7&&c.id<=9 || c.id>=16&&c.id<=20
    const evening=c.id===5||c.id===14||c.id===21
    const uniforms={
      passenger:{value:new T.Vector3(0,-80,0)},dawn:{value:0},
      bones:{value:bones},expression:{value:skin},curl:{value:curl},
      dye:{value:new T.Color(shirt)},silk:{value:new T.Color(cloth)},
      profile:{value:features[model+variant]??features[model]??[0,0,0,0]},
      build:{value:[width,jaw,shoulder,young]},ageing:{value:age},
      key:{value:new T.Vector3(inside?-.72:.49,.82,.54)},shelter:{value:inside?.58:evening?.38:.04},
      warmth:{value:inside||evening?.82:.35},lamplight:{value:c.id===5?1:c.id>=6&&c.id<=9?.88:inside?.19:0},
    }
    const disposables=[],motions=[],materials=new Map()
    let basket
    for(const {name,g,runs} of parts){
      if(name==='basket'&&model!=='Gardener')continue
      if((seller||neighbour)&&['jasmine','necklace','studs'].includes(name))continue
      if((neighbour||seller&&!variant)&&['bells','bracelets'].includes(name))continue
      if((male||child)&&['sari','studs','jasmine','bells','bracelets','necklace'].includes(name))continue
      let geo=g
      if(runs){
        geo=new T.BufferGeometry()
        for(const [key,value] of Object.entries(g.attributes))geo.setAttribute(key,value)
        geo.setIndex(g.index)
        const stride=new T.BufferAttribute(new Float32Array(3*g.attributes.position.count),3)
        geo.setAttribute('stride',stride.setUsage(T.DynamicDrawUsage))
        motions.push({runs,stride})
        disposables.push(geo)
      }
      const type=name==='skin'?'skin':runs?'cloth':'plain'
      if(!materials.has(type)){
        const defines={}
        if(runs)defines.DRAPE=1
        if(name==='skin')defines.PORTRAIT=1
        const mat=new T.ShaderMaterial({uniforms,defines,vertexShader,fragmentShader,side:T.DoubleSide})
        materials.set(type,mat)
        disposables.push(mat)
      }
      const mesh=new T.Mesh(geo,materials.get(type))
      mesh.frustumCulled=false
      mesh.name=name
      if(name==='basket')basket=mesh
      root.add(mesh)
    }
    if(male||child||seller||neighbour){
      // Like the face, headwear is bind geometry. The actor's own
      // uniforms drive it, including when two performers share a part.
      const key=model+variant
      if(!costumes.has(key))costumes.set(key,tailor(model,variant,age))
      const detail=new T.Mesh(costumes.get(key),materials.get('plain'))
      detail.name=model+' headwear'
      detail.frustumCulled=false
      root.add(detail)
    }
    let prev=-1
    function step(phase,amount){
      if(!amount&&prev===0)return
      prev=amount
      const at=((phase%1)+1)%1*cycle
      const a=Math.floor(at),b=(a+1)%cycle,blend=at-a
      for(const {runs,stride} of motions){
        for(const {ids,data} of runs){
          const off=a*ids.length*3, next=b*ids.length*3
          for(let i=0;i<ids.length;i++){
            const n=ids[i]*3,j=3*i
            for(let k=0;k<3;k++)stride.array[n+k]=amount*((1-blend)*data[off+j+k]+blend*data[next+j+k])
          }
        }
        stride.needsUpdate=true
      }
    }
    const animate=playFigure({root,bones,skin,curl,basket,step,model,variant,arms:book.arms,male,child,size,age})
    function pose(frame){
      uniforms.dawn.value=c.sun==='dawn'?1-(c.dayPhase??0):c.sun==='golden'?.45:0
      const q=c.local?.chickAt
      if(q)uniforms.passenger.value.copy(q).y+=.016
      else if(c.perched&&c.g)uniforms.passenger.value.copy(c.g)
      else uniforms.passenger.value.y=-80
      animate(frame)
    }
    return {root,pose,dispose:()=>disposables.forEach(g=>g.dispose())}
  }
}

export async function loadPortraits(){
  return unpackCast(await archive(new URL('../models/note-cast.bin.gz',import.meta.url)))
}
