import * as T from '../vendor/three.js'
import {valleyMist} from '../mist.mjs'

const {sin,cos,PI}=Math
export const gold=0xf8b24c, light=0xffdf93, teak=0x83442f, ink=0x382635, jade=0x287875
export function mix(a,b,t){
  const byte=n=>Math.round((a>>n&255)*(1-t)+(b>>n&255)*t)
  return byte(16)<<16 | byte(8)<<8 | byte(0)
}

// Keep the same dry brush, haze and display-space pigments as the banks.
// Anchor the paint to each part, including the rotating winding drum.
export function paint(gardens,flyThrough){
  return new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    defines:flyThrough?{CLEAR_STALKS:1}:{},
    uniforms:{subject:{value:flyThrough},strokes:{value:gardens.river?.strokes},storm:{value:0},lowMist:gardens.river?.lowMist},
    vertexShader:`
      varying vec3 tint, p, world;
      void main(){
        p=position;
        #ifdef USE_INSTANCING
          world=(modelMatrix*instanceMatrix*vec4(p,1.)).xyz;
        #else
          world=(modelMatrix*vec4(p,1.)).xyz;
        #endif
        tint=color;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 tint, p, world;
      uniform sampler2D strokes;
      uniform float storm;
      #ifdef CLEAR_STALKS
        uniform vec3 subject;
      #endif
      ${valleyMist}
      void main(){
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        vec3 w=n*n;
        vec2 uv=p.xz*w.y+p.xy*w.z+p.zy*w.x;
        float brush=texture2D(strokes,mat2(.63,.08,-.11,.38)*uv).r-.5;
        float grain=texture2D(strokes,mat2(3.1,-.41,.29,1.7)*uv).r-.5;
        vec3 c=tint+mix(vec3(.38,.66,.74),vec3(1.,.84,.57),tint.r)*(.26*brush+.12*grain);
        c*=mix(vec3(1.),vec3(.76,.82,.88),storm);
        float d=length(cameraPosition-world);
        #ifdef CLEAR_STALKS
          // Leave stems on the far side of her bill. Part only the
          // stalks she has flown through, up to the near wing.
          vec3 view=subject-cameraPosition;
          float range=max(.01,length(view));
          float depth=dot(world-cameraPosition,view/range);
          float side=length(world-cameraPosition-view*(depth/range));
          float edge=mix(.22,.095,clamp(depth/range,0.,1.));
          float rim=fract(dot(gl_FragCoord.xy,vec2(.754878,.56984)));
          if(depth<range-.013 && side<edge*(.81+rim*.37))discard;
        #endif
        c=mix(c,vec3(.39,.59,.65),.5*smoothstep(19.,143.,d));
        gl_FragColor=vec4(throughMist(c,d,world.y),1.);
      }`,
  })
}

// Draw in local metres. One indexed batch per independently moving part.
export function workshop(scene,material,site){
  const positions=[], colors=[], indices=[]
  let seed=7561
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  function face(pigment,...points){
    const start=positions.length/3
    for(let i=0;i<points.length;i++){
      const c=Array.isArray(pigment)?pigment[i]:pigment
      positions.push(...points[i])
      colors.push(c>>16&255,c>>8&255,c&255)
      if(i>=2)indices.push(start,start+i-1,start+i)
    }
  }
  function box(x,z,width,depth,lo,hi,color,shadow=mix(color,ink,.49)){
    const ring=y=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*width/2,y,z+b*depth/2])
    const foot=ring(lo), cap=ring(hi)
    for(let i=0;i<4;i++){
      const j=(i+1)%4, shade=[.22,.06,0,.29][i]
      const c=mix(color,0x21303b,shade), dark=mix(shadow,0x192f36,shade)
      face([dark,dark,c,c],foot[i],foot[j],cap[j],cap[i])
    }
    face(shadow,...foot)
    face(mix(color,0xffde90,.23),...cap)
  }

  // Turn a succession of coloured rings along the local Y, X or Z axis.
  function turned(x,y,z,profile,n=10,axis='y'){
    let prev
    for(const [h,r,c] of profile){
      const ring=[]
      for(let i=0;i<n;i++){
        const a=2*PI*i/n, u=r*cos(a), v=r*sin(a)
        ring.push(axis==='x'?[x+h,y+u,z+v]:axis==='z'?[x+u,y+v,z+h]:[x+u,y+h,z+v])
      }
      if(prev)for(let i=0;i<n;i++){
        const j=(i+1)%n
        const s=.22-.21*cos(2*PI*(i+.5)/n-.96)
        const bottom=mix(prev.c,ink,s),top=mix(c,ink,s)
        face([bottom,bottom,top,top],prev.ring[i],prev.ring[j],ring[j],ring[i])
      }
      prev={ring,c}
    }
    face(prev.c,...prev.ring)
  }
  function rod(a,b,r,c,n=6,capped=true){
    const dir=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
    const side=new T.Vector3()
    if(Math.abs(dir.y)>.92)side.set(1,0,0)
    else side.set(0,1,0)
    side.cross(dir).normalize()
    const up=new T.Vector3().crossVectors(dir,side)
    const ring=p=>Array.from({length:n},(_,i)=>{
      const angle=2*i*PI/n
      return new T.Vector3().fromArray(p).addScaledVector(up,r*cos(angle)).addScaledVector(side,r*sin(angle)).toArray()
    })
    const start=ring(a),end=ring(b)
    for(let i=0;i<n;i++){
      const j=(i+1)%n, value=cos(2*PI*(i+.5)/n)
      face(mix(c,value>0?0xffde97:ink,Math.abs(value)*(value>0?.22:.56)),start[i],end[i],end[j],start[j])
    }
    if(capped){
      face(c,...start)
      face(c,...end)
    }
  }
  function finish(name,dx=0,y=0,dz=0){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new T.BufferAttribute(new Uint8Array(colors),3,true))
    geometry.setIndex(indices)
    const mesh=new T.Mesh(geometry,material)
    mesh.name=name
    mesh.position.set(site.x+dx,y,site.z+dz)
    scene.add(mesh)
    positions.length=colors.length=indices.length=0
    return mesh
  }
  return {face,rod,box,turned,rand,finish}
}

// Ridged clay tiles, staggered exposed lips, gold-painted gable edges.
// Dimensions are half-spans from the ridge centre.
export function roof({box,face,rod,turned,rand},z,y,w,d,rise){
  const rows=Math.ceil(d/.32), cols=Math.ceil(w/.115), eave=y-rise
  const reds=[0xbc522e,0xd56739,0xc64c2e,0xd05c31,0xe67d46,0xdc6635]
  box(0,z,w*2,d*2,eave-.13,eave-.04,0x66342a,0x242637)
  for(const s of [-1,1]){
    box(0,z+s*d,w*2+.04,.057,eave-.113,eave-.091,0xf3a945)
    face(ink,[-w,eave-.05,z+s*d],[w,eave-.05,z+s*d],[w,y,z],[-w,y,z])
    // The little cut ends of the rafters catch the light under the clay.
    const ends=Math.round(w/.19)
    for(let i=0;i<ends;i++){
      const a=w*((2*i+1)/ends-1)
      const end=(u,h,inset=0)=>[a+u,eave-h,z+s*(d-inset)]
      face([ink,ink,0x81452c,0x76412f],end(-.09,.12,.01),end(.09,.12,.01),end(.047,.22,.16),end(-.047,.22,.16))
      face([0xef9c45,0xffda85,0xb2562c],end(-.073,.112,-.004),end(.073,.112,-.004),end(0,.19,.09))
    }
    for(let row=0;row<rows;row++){
      const t=row/rows, q=(row+1)/rows
      const at=(x,b,h)=>[x,y-rise*b+h,z+s*d*b]
      for(let i=0;i<cols;i++){
        const a=w*(2*i/cols-1), b=w*(2*(i+1)/cols-1)
        // Pool shade over several tiles at once, leaving a hot broken edge.
        const wash=.5+.26*sin(2.4*a+3*t)+.24*cos(4.1*a-7*t)
        const shade=(s<0?.23:.01)+.21*wash
        const c=mix(reds[Math.floor(rand()*reds.length)],0x402d43,shade),h=.023+rand()*.021
        const edge=mix(c,0xffce75,(s<0?.22:.43)-.15*wash),low=mix(c,0x472338,.49)
        const p=at(a,t,0),r=at(b,t,0),j=at(a,q,h),k=at(b,q,h)
        const m=at((a+b)/2,t,.033),tip=at((a+b)/2,q,h+.036)
        face([low,low,c,low],p,m,tip,j)
        face([c,low,c,edge],m,r,k,tip)
        face([ink,ink,low,edge,low],at(a,q,-.035),at(b,q,-.035),k,tip,j)
      }
    }
    const gable=(u,h,lift=0)=>[s*(w+lift),eave+h*rise,z+u*d]
    face([0x362130,0x914329,0x55242a],gable(-1,-.04),gable(0,1),gable(1,-.04))
    face([0x142938,0x371f28,0x193539],gable(-.79,0,.004),gable(0,.79,.004),gable(.79,0,.004))
    // Slatted triangular vent behind the two ochre bargeboards.
    for(let i=-5;i<=5;i++){
      const u=i*.12,h=.77-Math.abs(u)
      face([0x572b23,0xba6533,0xedac58,0x843c25],gable(u-.024,0,.012),gable(u+.024,0,.012),
        gable(u+.024,h,.012),gable(u-.024,h,.012))
    }
    for(const end of [-1,1]){
      face([0x8f3b28,0xe89545,0xffcd72,0xaa4728],gable(0,.77,.018),gable(end*.77,0,.018),
        gable(end*.85,0,.018),gable(0,.85,.018))
      rod([s*w,y+.055,z],[s*w,eave+.028,z+end*d],.056,gold)
    }
    turned(s*w,y,z,[[0,.076,ink],[.12,.10,gold],[.21,.045,light],[.24,.084,teak],[.33,.04,gold],[.42,.004,light]])
  }
  rod([-w,y+.048,z],[w,y+.048,z],.099,0xc64c23,10)
  for(let i=-w+.19;i<w;i+=.43)rod([i-.03,y+.048,z],[i,y+.048,z],.105,0xef9635,10,false)
}
