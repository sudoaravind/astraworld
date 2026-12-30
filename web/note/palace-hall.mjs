import * as T from '../vendor/three.js'
import {workshop, ink, gold, light, teak, jade, mix} from '../story/landmark-paint.mjs'

const {sin,cos,PI,abs,hypot}=Math
const crimson=0xa93137, orange=0xeb642f, indigo=0x163644, lagoon=0x0d5f67, pearl=0xffefc0
const zero={x:0,y:0,z:0}
const sides=[-1,1]
const columns=3.2, wall=7.6

// Paint in the same display-space pigments as the garden. A moving wash of light
// on the stone matches each sentry's view. The east shutters break up the sunlight.
function pigments(c){
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,
    uniforms:{strokes:{value:c.gardens.river?.strokes},clock:{value:0},sill:{value:c.local.end},
      watch:{value:[new T.Vector3(0,-20,0),new T.Vector3(0,-20,0)]},alert:{value:0}},
    vertexShader:`
      varying vec3 tint,world;
      void main(){
        tint=color;
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 tint,world;
      uniform sampler2D strokes;
      uniform vec3 watch[2];
      uniform float clock,alert,sill;
      float strip(float v, float width){
        return 1.-smoothstep(width-.04,width+.04,abs(fract(v)-.5));
      }
      void main(){
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        vec3 w=n*n;
        vec2 uv=world.xz*w.y+world.xy*w.z+world.zy*w.x;
        float brush=texture2D(strokes,uv*vec2(.78,.38)).r-.5;
        float grain=texture2D(strokes,uv*vec2(5.1,2.7)).r-.5;
        vec3 p=world;
        float bay=abs(mod(p.z+.5,5.)-2.5);
        float edge=length(vec2(abs(p.x)-3.2,bay));
        float ao=smoothstep(.28,1.64,edge)*(1.-smoothstep(6.7,7.77,abs(p.x)));
        float windowZ=p.z+.34*p.x+.21*p.y;
        float beam=strip((windowZ+3.)*.2,.36)*smoothstep(-4.,4.,p.x);
        float panes=strip(windowZ*2.,.405)*strip((p.x*.51+p.y)*2.,.424);
        float sun=beam*(.46+.54*panes);
        vec3 color=tint*vec3(.76,.82,.90)+vec3(.018,.032,.07);
        color*=.68+.32*ao;
        color+=vec3(.99,.69,.28)*sun*(.16+.55*tint);
        color+=vec3(.18,.15,.13)*(brush+grain*.58);
        color+=vec3(.23,.096,.012)*exp(-2.*edge)*(.91+.09*sin(clock*6.+p.z));
        for(int i=0;i<2;i++){
          vec3 guard=watch[i];
          vec2 delta=p.xz-guard.xy;
          float d=length(delta);
          float aim=dot(delta/max(d,.01),vec2(sin(guard.z),cos(guard.z)));
          float glow=(1.-smoothstep(5.5,7.,d))*smoothstep(.715,.79,aim);
          if(abs(p.x)>3.2){
            float crossing=guard.y+delta.y*(sign(p.x)*3.2-guard.x)/delta.x;
            if(abs(crossing-4.5)<2.18 || abs(crossing-17.)<4.68)glow=0.;
          }
          glow*=1.-smoothstep(3.,3.55,p.y);
          color+=mix(vec3(.99,.58,.086),vec3(1.,.1,.04),alert)*(.54*glow+.14*exp(-d));
        }
        float d=length(cameraPosition-world);
        color=mix(color,vec3(.27,.48,.55),.36*smoothstep(6.,30.,d));
        if(p.z>sill+.1)color=tint+vec3(.13*brush+.05*grain);
        gl_FragColor=vec4(color,1.);
      }`
  })
  c.local.material=material
  return material
}

// A few jasmine flowers come loose in the draft from an unseen passage.
// Their fall stays on the arch, even if Pip stops or banks away.
export function jasmineFall(pen){
  for(let i=0;i<7;i++){
    const a=i*2*PI/7
    const edge=(t,w)=>[t*cos(a)-w*sin(a),.26*t,t*sin(a)+w*cos(a)]
    pen.face([gold,pearl,light,pearl],[0,0,0],edge(.029,-.014),edge(.052,0),edge(.029,.014))
  }
  const bloom=pen.finish('Jasmine · unseen passage')
  const flowers=new T.InstancedMesh(bloom.geometry,
    new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}),28)
  flowers.name=bloom.name
  bloom.parent.add(flowers)
  bloom.removeFromParent()
  flowers.frustumCulled=false
  flowers.visible=false
  const mark=new T.Object3D()
  return (age,y,z)=>{
    flowers.visible=age>=0 && age<2.4
    if(!flowers.visible)return
    for(let i=0;i<flowers.count;i++){
      const t=Math.min(1,Math.max(0,(age-i%7*.038)/1.65)), a=i*2.4
      mark.position.set((i%2?1:-1)*(.17+.71*t)+.14*cos(a+t*4),
        y+.31+sin(a)*.41-1.72*t*t,z+.35+.72*cos(a)+.53*t)
      mark.rotation.set(1.08+a+t*4,t*5,a)
      mark.scale.setScalar(.93*sin(PI*t))
      mark.updateMatrix()
      flowers.setMatrixAt(i,mark.matrix)
    }
    flowers.instanceMatrix.needsUpdate=true
  }
}

export function lantern(pen){
  const {turned,rod,finish}=pen
  turned(0,0,0,[[-.39,.065,teak],[-.35,.124,gold],[-.32,.109,crimson],[-.31,.095,orange],
    [-.19,.088,pearl],[-.17,.116,gold],[-.121,.031,teak]])
  for(const s of sides){
    rod([s*.097,-.17,0],[s*.069,-.045,0],.009,ink)
    rod([s*.069,-.045,0],[0,-.032,0],.009,teak)
  }
  const mesh=finish('A swinging brass lantern')
  const glow=new T.Mesh(new T.PlaneGeometry(1.45,1.45),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 v;
      void main(){v=uv-.5;gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy,.11,0.));}`,
    fragmentShader:`varying vec2 v;
      void main(){gl_FragColor=vec4(1.,.51,.07,.92*pow(max(0.,1.-2.*length(v)),4.));}`,
  }))
  glow.position.y=-.26
  mesh.add(glow)
  return mesh
}

function wheel({face},x,y,z,r){
  const at=(a,b,h)=>[x+b*r*cos(a),y+h,z+b*r*sin(a)]
  for(let i=0;i<32;i++){
    const a=i*PI/16, b=a+PI/16
    face([indigo,lagoon,indigo],[x,y,z],at(a,1,0),at(b,1,0))
    for(const k of [.19,.85,1])face(gold,at(a,k,.003),at(b,k,.003),at(b,k-.026,.003),at(a,k-.026,.003))
    const tone=i%2?jade:crimson
    face([gold,tone,i%2?light:orange,tone],at(a,.18,.006),at(a+.109,.47,.006),at(a,.81,.006),at(a-.109,.47,.006))
    face([pearl,gold,gold],at(a,.23,.008),at(a+.03,.54,.008),at(a,.69,.008))
    face(i%2?pearl:gold,at(a,.915,.006),at(a+.096,.95,.006),at(b,.915,.006),at(a+.096,.873,.006))
  }
}

function pillar({turned,box,rod,face},x,z){
  box(x,z,.89,.89,0,.27,0x655057)
  box(x,z,.76,.76,.27,.36,gold)
  turned(x,0,z,[[.36,.351,ink],[.52,.367,teak],[.56,.371,light],[.71,.239,crimson],
    [.84,.28,gold],[.92,.285,jade],[.97,.24,light],[1.12,.211,ink],[4.86,.186,0xbf5437],
    [4.96,.243,gold],[5.26,.28,jade],[5.33,.32,light],[5.52,.46,teak],[5.67,.48,ink]],12)
  for(let i=0;i<12;i++){
    const a=i*PI/6, pos=(u,r,h)=>[x+r*cos(u),h,z+r*sin(u)]
    face([gold,jade,light,jade],pos(a,.252,4.94),pos(a-.19,.23,4.77),pos(a,.218,4.26),pos(a+.19,.23,4.77))
    face([gold,crimson,light,redShade],pos(a,.257,1.01),pos(a-.17,.24,1.31),pos(a,.215,1.73),pos(a+.17,.24,1.31))
  }
  for(const s of sides){
    for(const [dx,dz] of [[s,0],[0,s]]){
      rod([x,4.95,z],[x+dx,5.92,z+dz],.117,teak,8)
      rod([x+.24*dx,5.12,z+.24*dz],[x+.86*dx,5.77,z+.86*dz],.039,gold)
    }
  }
  for(let i=0;i<3;i++)box(x,z,1+i*.31,.89+i*.23,5.58+i*.13,5.71+i*.13,[teak,gold,crimson][i])
}
const redShade=0x823938

function shutters(pen,s,z){
  const {box,face,rod}=pen, x=wall*s
  box(x,z,.23,5,0,1.12,lagoon)
  box(x,z,.35,5,1.08,1.22,gold)
  box(x,z,.21,5,4.98,6.55,crimson)
  box(x,z,.38,5,4.92,5.07,gold)
  for(const k of sides)box(x,z+2.23*k,.29,.55,1.16,5.14,teak)
  const sky=x+s*.16
  face([0x57bbb0,0x57bbb0,0xffefa8,0xffefa8],[sky,1,z-2],[sky,1,z+2],[sky,5,z+2],[sky,5,z-2])
  // Offset diagonal slats form diamonds behind the vertical window stiles.
  for(let i=-7;i<=7;i++){
    const a=i*.5
    for(const k of sides){
      const lo=Math.max(-1.9,a-1.9), hi=Math.min(1.9,a+1.9)
      rod([x,3.1+lo,z+(lo-a)*k],[x,3.1+hi,z+(hi-a)*k],.026,0x693528,4)
    }
  }
  for(let j=-2;j<=2;j++)box(x,z+j*.95,.25,.075,1.2,5,ink)
  for(let j=0;j<20;j++){
    const a=z-2.5+j*.25
    face([light,orange,gold],[x-.15*s,5.81,a],[x-.15*s,5.81,a+.25],[x-.15*s,5.35,a+.125])
  }
}

function lamp({turned,rod},x,z){
  rod([x,6.15,z],[x,3.34,z],.015,gold)
  turned(x,3.34,z,[[-.19,.005,gold],[-.12,.082,light],[0,.046,teak],[.08,.32,gold],[.13,.342,light],[.145,.309,ink]])
  for(let i=0;i<7;i++){
    const a=i*2*PI/7
    turned(x+.28*sin(a),3.47,z+.28*cos(a),[[0,.018,orange],[.05,.044,pearl],[.16,.006,light]],6)
  }
}

// A folding blind below the gallery. Its collision extent also masks guard sight lines.
function blind({face,rod},x,z,w,d,lo,hi,tint){
  const at=(u,y)=>{
    const fold=.06*sin(36*PI*u)
    return [x+(u-.5)*w+(d?fold:0),y,z+(u-.5)*d+(w?fold:0)]
  }
  for(let i=0;i<72;i++){
    const a=i/72,b=(i+1)/72
    const dye=mix(tint,ink,.11+.08*sin(i*.6))
    for(const [h,k,color] of [[lo,lo+.11,gold],[lo+.11,lo+.29,jade],[lo+.29,hi-.14,dye],[hi-.14,hi,gold]]){
      const shade=mix(color,ink,i%4<2?.12:.45)
      face([shade,color,color,shade],at(a,h),at(b,h),at(b,k),at(a,k))
    }
    if(i%3===0){
      const point=(u,y)=>{
        const v=at(u,y)
        v[d?0:2]+=.071*Math.sign(-x)
        return v
      }
      face([gold,pearl,gold],point(a,lo+.4),point(a+.034,lo+.4),point(a+.016,lo+.77))
    }
  }
  rod(at(0,lo),at(1,lo),.052,gold)
  rod(at(0,hi),at(1,hi),.057,teak)
}

function outside({face,rod,rand},end){
  const at=(x,y,d)=>[x,y,end+d]
  face([0xffdc95,0xffdc95,0x77d4da,0x77d4da],at(-60,-2,26),at(60,-2,26),at(60,24,26),at(-60,24,26))
  for(let j=0;j<3;j++){
    const ridge=x=>at(x,2.53-j+.85*sin(.5*x+j*1.4)+.54*sin(.9*x+3*j)+.37*cos(1.43*x),23-j*3)
    const tone=[0x8dbab4,0x509995,0x237874][j]
    for(let x=-42;x<=42;x+=.5)
      face([lagoon,lagoon,tone,tone],at(x,-.7,23-j*3),at(x+.5,-.7,23-j*3),ridge(x+.5),ridge(x))
  }
  face([indigo,lagoon,0x8adcce,0x45a4a6],at(-24,-.44,0),at(24,-.44,0),at(27,-.44,18),at(-27,-.44,18))
  for(let j=0;j<240;j++){
    const x=rand()*24-12,d=1+15*rand()
    face([jade,0x9bd3bd,pearl],at(x,-.422,d),at(x+rand()*.9,-.422,d),at(x+.47,-.422,d+.11))
  }
  // A low palm grove frames the first glimpse of open water.
  for(const s of sides)for(let j=0;j<9;j++){
    const x=s*(2.3+rand()*4.7),d=2+12*rand(),h=2.8+3.9*rand()
    const stem=t=>at(x+s*1.14*(1-t)**2,h*t-.52,d)
    for(let i=0;i<14;i++){
      const tuft=a=>at(x+s*1.14+1.42*cos(a),-.47,d+.92*sin(a))
      face([lagoon,indigo,0x93ac46],tuft(i*PI/7),tuft((i+1)*PI/7),at(x+s*1.14,.15,d))
    }
    for(let i=0;i<8;i++)rod(stem(i/8),stem((i+1)/8),.136-i*.006,i%2?teak:0x613740)
    for(let i=0;i<10;i++){
      const a=i*2.4+x,r=1.29+rand()*1.33
      const point=(t,k=0)=>at(x+r*t*cos(a)-k*sin(a),h-.52+2.7*t-3.66*t*t-abs(k),d+r*t*sin(a)+k*cos(a))
      for(let n=0;n<10;n++){
        const t=n/10,b=t+.1
        const w=.28*sin(b*PI)
        for(const k of sides)
          face([indigo,jade,k>0?0x95bb4e:0x457746],point(t),point(b),point(b+.065,k*w))
      }
    }
  }
}

function doorway(pen,end,id){
  const {face,box,turned,rod}=pen
  for(const s of sides){
    box(5.06*s,end,5.2,.34,0,6.6,lagoon)
    for(let j=0;j<11;j++)box(s*(2.69+j*.46),end-.182,.067,.12,.15,5.92,j%2?teak:gold)
    turned(s*2.53,0,end-.34,[[0,.32,teak],[.45,.33,gold],[.61,.214,crimson],[4.44,.205,redShade],[4.53,.297,gold],[5.04,.39,teak]])
    box(s*2.15,end-.25,.29,.39,.01,5.18,teak)
    box(s*2.15,end-.46,.044,.065,.02,5.11,light)
  }
  box(0,end,5.21,.4,5.1,6.61,ink)
  box(0,end-.25,6,.44,5.07,5.3,gold)
  for(let i=0;i<42;i++){
    const x=(i-20.5)*.133, y=5.05-.34*abs(sin(i*PI/14))
    rod([x-.064,y,end-.51],[x+.064,y,end-.51],.061,i%4?pearl:orange,5)
    face([gold,jade,0x6eb062],[x-.048,y,end-.51],[x+.061,y,end-.51],[x+.06,y-.29,end-.49])
  }
  if(id===8){
    box(0,end+.17,5,.25,0,5.16,indigo)
    for(let i=-5;i<=5;i++)box(i*.355,end-.14,.29,.31,0,5,teak)
    for(const h of [.27,1.29,3.98,4.58])box(0,end-.3,4.16,.07,h,h+.118,gold)
  }else if(id===7){
    box(0,end+5,18,10,-.19,0,lagoon)
    box(0,end+10,24,.25,-1,13,0x48a794)
    for(const s of sides)cage(pen,1.95*s,2.27+s*.57,end+2.2,1)
    cage(pen,0,2.31,end+6,1.46,true)
  }else outside(pen,end)
}

export function hall(c,end){
  c.local.end=end
  const s=c.local, mat=pigments(c)
  const pen=workshop(c.root,mat,zero)
  const {box,face,finish,rand}=pen
  s.blinds=[]
  s.cages=[]
  box(0,(end-3)/2,15.5,end+3,-.2,-.02,indigo)
  box(0,(end-3)/2,15.5,end+3,6.42,6.7,ink)
  for(let z=-3;z<end;z++){
    for(let i=-8;i<8;i++){
      const t=mix(0x305064,0x826454,rand()*.42)
      face([t,t,mix(t,jade,.34),t],[i,0,z],[i+.994,0,z],[i+.994,0,z+.994],[i,0,z+.994])
    }
  }
  const span=end+3
  box(0,span/2-3,4.13,span,0,.009,redShade)
  for(const k of sides){
    for(const [x,w,dye] of [[2.03,.06,gold],[1.84,.28,lagoon],[1.67,.03,light]])
      box(k*x,span/2-3,w,span,.009,.015,dye)
    for(let z=-2.8;z<end;z+=.38){
      const x=1.84*k
      face([gold,pearl,gold,teak],[x,.02,z-.17],[x-.114,.02,z],[x,.02,z+.17],[x+.114,.02,z])
    }
    box(k*columns,span/2-3,.46,span,5.91,6.42,teak)
    box(k*columns,span/2-3,.48,span,5.98,6.04,gold)
  }
  for(let z=-3;z<end;z+=5){
    const mid=z+2.5
    wheel(pen,0,.023,mid,1.04)
    wheel(pen,0,6.39,mid,2.24)
    box(0,z,15.4,.28,5.89,6.42,teak)
    box(0,z,15.4,.3,6.02,6.087,gold)
    for(const k of sides){
      shutters(pen,k,mid)
      if(z>-3)pillar(pen,k*columns,z)
      lamp(pen,k*2.44,mid)
      for(let j=0;j<8;j++)box(k*5.28,z+.6*j,4.12,.14,6.24,6.41,teak)
    }
  }
  if(c.id===7){
    s.blinds=[
      ...sides.flatMap(k=>[[4.5,4.36],[17,9.36]].map(([z,d])=>[columns*k,z,0,d,0,4.18,lagoon])),
      [5.39,9.5,4.42,0,2.26,6.14,crimson],[-5.39,14.5,4.42,0,0,2.6,lagoon],
    ]
    for(const b of s.blinds)blind(pen,...b)
  }
  doorway(pen,end,c.id)
  box(0,-3,15.52,.25,0,6.6,indigo)
  for(let i=-15;i<=15;i++)box(i*.5,-2.85,.11,.11,0,6.4,teak)
  finish('Parakeet Hall · lotus coffers, turned teak and river shutters')
  return pen
}

export function roomBlocked(c,x,y,z,r=.065){
  const s=c.local
  const escape=c.id===9
  if(abs(x)+r>wall-.16 || y+r>5.84 || z-r< -2.76 || z+r>s.end+(escape?2:-.65))return true
  if(z+r>s.end-1.1 && (abs(x)>1.94-r || escape && y+r>4.62))return true
  if(abs(abs(x)-columns)<.5+r && z>1){
    const dz=abs(z-2-5*Math.round((z-2)/5))
    if(dz<.49+r && (y<.42 || y>5.3 || hypot(abs(x)-columns,dz)<.305+r))return true
  }
  for(const [u,v,w,d,lo,hi] of s.blinds)
    if(abs(x-u)<w/2+.09+r && abs(z-v)<d/2+.09+r && y>lo-r && y<hi+r)return true
  for(const [u,h,v,size] of s.cages){
    const d=hypot(x-u,z-v)
    if(y>h-.76*size-r && y<h+1.14*size+r && d<.67*size+r)return true
  }
  return false
}

function cage(pen,x,h,z,size,parrot){
  const {rod,turned,face}=pen
  const point=(a,d,y)=>[x+size*d*sin(a),h+y*size,z+size*d*cos(a)]
  rod([x,h+size,z],[x,6.2,z],.014,teak)
  const profile=rows=>rows.map(([y,r,c])=>[size*y,size*r,c])
  turned(x,h,z,profile([[-.83,.025,light],[-.73,.134,gold],[-.68,.49,teak],[-.6,.69,crimson],
    [-.55,.69,gold],[-.54,.626,ink]]),28)
  turned(x,h,z,profile([[.903,.139,ink],[.961,.2,gold],[1.01,.054,light],[1.112,.092,teak],[1.18,.024,gold]]))
  const count=parrot?30:22
  for(let i=0;i<count;i++){
    const a=2*PI*(i+.5)/count, b=a+2*PI/count
    for(const y of [-.46,.43,.52]){
      rod(point(a,.636,y),point(b,.636,y),size*.014,gold,5)
    }
    const edge=k=>point(a,.63*cos(k*PI/8),.52+.443*sin(k*PI/8))
    rod(point(a,.63,-.55),edge(0),size*.008,i%2?gold:light,5)
    for(let j=0;j<4;j++)rod(edge(j),edge(j+1),size*.011,i%2?gold:teak,5)
    face([light,crimson,orange,gold],point(a,.641,.436),point((a+b)/2,.65,.286),point(b,.641,.436),point((a+b)/2,.642,.53))
  }
  const perch=h-(parrot?.083:.063)
  if(!parrot)rod([x-.49*size,perch,z-.383*size],[x+.49*size,perch,z-.383*size],.015,teak)
  turned(x+.31*size,h,z+.244*size,profile([[-.54,.093,jade],[-.424,.156,gold],[-.415,.127,indigo]]))
}

export const parakeet={x:0,y:2.31,z:8.24}
export const grate={x:0,y:.23,z:4.25}

function garland({rod,face,rand},x,h,z,w){
  // Alternate loose strings of bud clusters and folded mango leaves.
  const point=t=>[x+w*(t-.5),h-.67*sin(t*PI),z+.11*sin(t*PI*2)]
  for(let i=0;i<36;i++){
    const a=point(i/36),b=point((i+1)/36)
    rod(a,b,.042+rand()*.022,i%7<2?orange:pearl,5)
    const k=.05+rand()*.15
    const [u,y,v]=a
    face([jade,0x82a63f,0xbad963,lagoon],a,[u+.07,y-.14,v+.02],[u+k,y-k-.24,v+.13],[u-.03,y-.15,v+.07])
    if(i%6===0){
      const tip=[u-.06,y-.37,v+.01]
      rod(a,tip,.013,teak)
      rod(tip,[u-.06,y-.44,v+.01],.065,gold,7)
    }
  }
}

export function aviary(c){
  const pen=hall(c,17)
  const {box,face,turned,rod,finish}=pen
  for(const z of [2,7,12]){
    garland(pen,0,5.88,z,6.4)
    for(const side of sides)garland(pen,side*5.36,5.67,z,4.32)
  }
  const cages=c.local.cages
  cages.push([0,2.3,8.8,1.46])
  for(const side of sides){
    for(let j=0;j<4;j++)cages.push([side*(j%2?5.29:1.96),1.71+.62*(j%3),2.9+3.21*j,.88+.085*j])
  }
  for(const [i,[x,y,z,size]] of cages.entries()){
    cage(pen,x,y,z,size,!i)
    if(i)c.bird('Flock'+i,{x,y:y+.007,z:z-.383*size},PI+.67*Math.sign(x),true,1.77)
  }
  c.bird('Parrot',parakeet,2.67,true,2.68)
  for(const s of sides)rod([.75*s,2.237,7.72],[.75*s,1.81,8.22],.016,gold)
  rod([-.75,2.237,7.72],[.75,2.237,7.72],.028,0xe3b45b)
  // A gold remex caught between the cold bars, directly above the lower passage.
  const z=grate.z
  turned(0,0,z,[[.021,.98,teak],[.045,.96,gold],[.046,.86,0x091728]],40)
  for(let i=-5;i<=5;i++){
    const d=Math.sqrt(.87**2-(.15*i)**2)
    box(.15*i,z,.046,2*d,.045,.067,0x438184)
  }
  finish('The captive birds · brass ribs and drinking bowls')
  // The companion's empty swing hangs beside the fixed perch.
  rod([-.117,2.217,8.24],[.603,2.217,8.24],.015,teak)
  for(const x of [-.117,.603])rod([x,2.217,8.24],[x,2.217,8.8],.009,gold)
  finish('Parakeet · teak perch')
  for(const x of [-.48,-.166]){
    rod([x,0,0],[x,-.81,0],.005,gold)
    turned(x,-.81,0,[[-.052,.01,crimson],[-.015,.017,gold],[.016,.017,pearl],[.027,.013,gold]],8)
  }
  rod([-.496,-.81,0],[-.15,-.81,0],.013,teak)
  c.local.swing=finish('The empty swing',0,3.047,8.28)
  const vane=(u,v=0)=>[-.22+.51*u,.086+.031*u+.023*sin(u*PI)+v*.146,-.19+u*.24+v]
  for(let i=0;i<19;i++){
    const t=i/19, k=t+1/19
    rod(vane(t),vane(k),.004,pearl,4)
    for(const d of sides){
      if(i===9&&d===1)continue
      const w=d*.081*sin(t*PI)
      face([pearl,light,gold,orange],vane(t),vane(k),vane(k+.07,w),vane(t+.07,w))
    }
  }
  c.local.feather=finish('A lost feather',0,0,z)
  const water=new T.Mesh(new T.PlaneGeometry(1.7,1.7),new T.ShaderMaterial({
    uniforms:{clock:{value:0},voice:{value:0}},
    vertexShader:`
      varying vec2 point;
      void main(){point=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 point;
      uniform float clock,voice;
      void main(){
        if(length(point)>.849)discard;
        float d=length(point-vec2(.014,.096));
        float ripple=smoothstep(.87,1.,cos(32.*d-clock*9.))*(1.-smoothstep(.24,.82,d));
        gl_FragColor=vec4(vec3(.031,.085,.12)+vec3(.33,.68,.73)*ripple*(.09+.7*voice),1.);
      }`,
  }))
  water.position.set(0,.047,z)
  water.rotation.x=-PI/2
  c.root.add(water)
  c.local.water=(t,answer)=>{
    water.material.uniforms.clock.value=t
    water.material.uniforms.voice.value=answer?1:0
  }
}

// Woven on a slant. The whole bell lifts from its weighted lower edge. Scaling
// around the crown keeps the upper knot fixed while the mesh draws tight.
export function snares(c,pen){
  const {rod,finish}=pen
  const rim=(a,t)=>{
    const r=1.46*(1-.81*t**5)
    return [r*sin(a),t*4.5,r*cos(a)]
  }
  for(let i=0;i<34;i++){
    const a=i*PI/17
    rod(rim(a,0),rim(a+PI/17,0),.022,teak,5)
    for(const s of sides)for(let j=0;j<14;j++){
      const point=k=>rim(a+s*k*PI/17,k/14)
      rod(point(j),point(j+1),.008,s===1?light:gold,4)
    }
  }
  for(let i=0;i<17;i++){
    const [x,y,z]=rim(2*PI*i/17,0)
    pen.turned(x,y,z,[[-.026,.027,teak],[.027,.059,gold],[.062,.033,teak]],8)
  }
  c.local.bell=finish('The catcher’s draw net')
  rod([-2.38,5.82,8.63],[0,5.82,8],.009,gold)
  pen.turned(-2.38,5.82,8.63,[[-.1,.063,teak],[0,.087,gold],[.21,.044,teak]])
  finish('The gallery pulley')
  rod([0,0,0],[0,0,1],.009,gold)
  c.local.cord=finish('The draw cord')
  rod([0,0,0],[0,1,0],.017,teak)
  c.local.hoist=finish('The tightening line',0,4.59,8)
  for(const s of sides)for(let j=-20;j<20;j++){
    const start=Math.max(0,-12-j), stop=Math.min(9,12-j)
    if(stop<=start)continue
    const at=k=>[s*(j+k)*.25,5*k/9,0]
    rod(at(start),at(stop),.011,s<0?gold:light,4)
  }
  for(const y of [0,5])rod([-3,y,0],[3,y,0],.034,crimson)
  c.local.curtain=finish('The last falling net',0,5.9,16)
}
