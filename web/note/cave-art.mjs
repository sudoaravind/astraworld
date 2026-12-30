import * as T from '../vendor/three.js'

const {sin,cos,PI,max,min,abs} = Math
const tau=2*PI
const brass=0xf2a64b, edge=0xffdf86, copper=0x994530, rope=0xe4a569
const granite=0x35505c, shale=0x263848
export const pathX=2.15, deck=.42, cageZ=35, posts=[4,16,29], traps=[24,8]
export const loft={x:-2.9,y:1.59,z:19.5}, snareZ=14

// Build one batch per moving part. Static stone has a baked wash from the
// lamps, broken into facets, and cool reflected light along the waterline.
function batch(stone=false) {
  const pos=[],rgb=[],indices=[],paint=new Map()
  function vertex([x,y,z],hex,shade){
    if(!paint.has(hex)) paint.set(hex,new T.Color(hex))
    let {r,g,b}=paint.get(hex)
    if(stone){
      const dx=abs(x)-3.54, dy=y-1.97
      const dz=min(...posts.map(p=>abs(z-p)),abs(z-35))
      const glow=1/(1+.8*(dx*dx+dy*dy+dz*dz))
      const rim=max(0,1-y*.36)*(.67+.33*sin(z*2+x))
      const sky=max(0,1-(z+4)/11)
      r=r*(.45+glow*3)+glow*.48+sky*.09
      g=g*(.58+glow*.48)+glow*.1+rim*.04+sky*.28
      b=b*.78+glow*.02+rim*.036+sky*.29
    }
    pos.push(x,y,z)
    rgb.push(r*shade,g*shade,b*shade)
  }
  function quad(a,b,c,d,color,k=1){
    const i=pos.length/3
    vertex(a,color,k);vertex(b,color,k);vertex(c,color,k);vertex(d,color,k)
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  function tube(a,b,r,color,end=r,n=6){
    const dir=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
    const u=new T.Vector3(abs(dir.x)<.85?1:0,abs(dir.x)<.85?0:1,0).cross(dir).normalize()
    const v=new T.Vector3().crossVectors(u,dir)
    const start=pos.length/3
    for(let i=0;i<n;i++){
      const t=i*tau/n
      const d=u.clone().multiplyScalar(cos(t)).addScaledVector(v,sin(t))
      const k=.74+.24*d.x+.35*d.y+.17*d.z
      vertex([a[0]+d.x*r,a[1]+d.y*r,a[2]+d.z*r],color,k)
      vertex([b[0]+d.x*end,b[1]+d.y*end,b[2]+d.z*end],color,k)
      const j=start+2*i,l=start+2*((i+1)%n)
      indices.push(j,l,j+1,j+1,l,l+1)
    }
  }
  function turn(x,z,profile,color,n=12){
    for(let i=1;i<profile.length;i++){
      const [y,r]=profile[i-1],[h,s]=profile[i]
      // A flat lip still needs a well-defined axis.
      tube([x,y,z],[x,h===y?h+.0001:h,z],r,color,s,n)
    }
  }
  function box(x,y,z,w,h,d,color){
    const a=x-w/2,b=x+w/2,f=z-d/2,t=z+d/2,s=y+h
    quad([a,s,f],[a,s,t],[b,s,t],[b,s,f],color,1.28)
    quad([a,y,f],[a,y,t],[a,s,t],[a,s,f],color,.7)
    quad([b,y,f],[b,y,t],[b,s,t],[b,s,f],color,.91)
    for(const q of [t,f]) quad([a,y,q],[b,y,q],[b,s,q],[a,s,q],color,.79)
    quad([a,y,f],[a,y,t],[b,y,t],[b,y,f],color,.5)
  }
  function finish(parent,name,options={}){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(indices)
    const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false,...options})
    const mesh=new T.Mesh(g,material)
    mesh.name=name
    parent.add(mesh)
    return mesh
  }
  return {quad,tube,box,turn,finish}
}

function galleries(root,roll){
  const rock=batch(true), trim=batch()
  let previous
  for(let i=0;i<=46;i++){
    const z=i-6, ring=[]
    for(let j=0;j<=20;j++){
      const t=PI*j/20
      const x=(5.55+roll()*1.3)*cos(t)
      const y=j===0||j===20?-1:j===1||j===19?1.7:4+sin(t)*4+roll()*1.4
      ring.push([x,y,z+roll()*.68])
      if(!previous||!j)continue
      const a=previous[j-1],b=previous[j],c=ring[j],d=ring[j-1]
      const pigment=roll()<.45?granite:shale
      rock.quad(a,b,c,c,pigment,.55+roll()*.67)
      rock.quad(c,d,a,a,pigment,.41+roll()*.73)
    }
    previous=ring
  }
  rock.box(0,-1,39.4,15,11,1,shale)
  for(let i=0;i<96;i++){
    const x=roll()*10.4-5.2,z=roll()*44-5
    const tip=6.15+roll()*1.4
    rock.tube([x,9.3,z],[x+.2,tip,z+.28],.14+roll()*.68,shale,.018)
    if(i%4===0)rock.tube([x,9.2,38.5],[x,.05,38.4],.33+roll(),granite,.24+roll())
  }
  for(const s of [-1,1]){
    for(let i=0;i<70;i++){
      const z=roll()*43-5,x=s*(5.2+.65*roll())
      rock.tube([x,-.5,z],[x+.18*s,.12+roll()*2,z+.3],.63+roll()*.42,granite,.08)
    }
    // Hanging roots at the opening, silhouetted against the river.
    for(let i=0;i<26;i++){
      const x=s*(.2+roll()*5.5), z=-4.6+.65*roll(),y=6.7-roll()*(1+abs(x)*.85)
      rock.tube([x,8.5,z],[x+.16,y,z-.2],.024+roll()*.055,0x182d32,.006)
      for(let j=0;j<9;j++){
        const a=y+roll()*1.86
        rock.tube([x+.13,a,z-.16],[x+.12+roll()*.43-.21,a-.31,z-.28],.064,0x387169,0)
      }
    }
  }
  for(let i=-5;i<37;i++){
    rock.box(pathX,-.2,i+.5,2,.615,.991,i%3?0x495364:granite)
    for(const side of [-1,1]){
      rock.box(pathX+side,.35,i+.5,.098,.07,.98,0x896345)
      const x=pathX+side*.825, z=i+.5
      rock.quad([x,.419,z-.27],[x+.071,.419,z],[x,.419,z+.27],[x-.071,.419,z],0xcd9763)
      rock.quad([x,.42,z-.2],[x+.045,.42,z],[x,.42,z+.2],[x-.045,.42,z],granite)
    }
  }
  for(let i=-5;i<39;i++){
    rock.box(-4.85,-.2,i+.5,2.15,.62,.99,i%3?granite:shale)
    rock.box(-3.79,.33,i+.5,.08,.093,.97,0x80665f)
  }
  for(let i=32;i<=37;i++)rock.box(0,-.2,i+.5,6.6,.62,.986,0x584857)
  for(const z of [...posts,35]){
    for(const s of [-1,1]){
      const x=s*3.74
      rock.turn(x,z,[[-.2,.65],[.6,.64],[.75,.52],[.91,.44],[1,.5],[1.12,.37],[5.33,.34],[5.62,.53],[5.8,.68],[6.2,.7]],granite,8)
      for(const h of [.72,1,4.92,5.15,5.49])trim.tube([x,h,z],[x,h+.048,z],h<1.1?.51:h>5.3?.5:.36,copper,.01+(h<1.1?.51:h>5.3?.5:.36),8)
      for(const h of [5.6,5.98])rock.box(x,h,z,1.65,.21,1.38,granite)
      const torch=x-s*.49
      trim.tube([x,1.2,z],[torch,1.7,z],.046,copper,.065)
      trim.turn(torch,z,[[1.61,.095],[1.73,.2],[1.78,.21],[1.79,0]],brass)
      for(let i=0;i<7;i++){
        const t=i*tau/7
        trim.tube([torch,1.64,z],[torch+sin(t)*.25,1.89,z+cos(t)*.25],.055,copper,.009)
      }
    }
    rock.box(0,6.09,z,9.55,.74,1.2,granite)
    for(let i=-8;i<=8;i++)rock.box(i*.49,5.93,z,.41,.19,1.32,granite)
    for(const s of [-1,1]){
      for(let i=-7;i<7;i++){
        const at=x=>[x*.46,5.92-.16*abs(sin(x*PI/3.5)),z+s*.66]
        trim.tube(at(i),at(i+1),.018,brass,.018,4)
      }
    }
  }
  rock.finish(root,'River-cut basalt and carved causeway')
  trim.finish(root,'Petal fire bowls and bronze collars')
}

const vertexShader=`
  varying vec3 p;
  void main(){
    p=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
function atmosphere({root,g},roll){
  const clock={value:0}, flyer={value:new T.Vector3()}, velocity={value:new T.Vector2()}
  const geo=new T.PlaneGeometry(16,48)
  geo.rotateX(-PI/2)
  geo.translate(0,.014,17)
  const water=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{t:clock,flyer,velocity},vertexShader,
    fragmentShader:`
    varying vec3 p;
    uniform float t;
    uniform vec3 flyer;
    uniform vec2 velocity;
    void main(){
      float h=p.z*14.+t*3.+sin(p.x*5.-t);
      float swell=sin(h*.34+sin(p.z*3.-p.x*4.+t))+.6*sin(h*1.44+p.x*2.)+.24*sin(h*3.+t);
      vec3 ray=normalize(p-cameraPosition);
      float edge=pow(1.-abs(ray.y),3.);
      vec3 color=mix(vec3(.007,.073,.094),vec3(.018,.16,.19),edge)+swell*.009;
      vec2 reflected=p.xz+ray.xz*(1.91/max(.035,-ray.y+.032*swell));
      float z=reflected.y;
      float dz=min(min(abs(z-4.),abs(z-16.)),min(abs(z-29.),abs(z-35.)));
      float dx=abs(reflected.x+swell*.21)-3.25;
      float glint=1./(1.+dx*dx*16.+dz*dz*.32);
      color+=glint*vec3(1.37,.47,.075)*(.77+.34*swell);
      color+=vec3(.19,.46,.5)*(1.-smoothstep(-5.,8.,p.z+swell*.45));
      color+=vec3(.21,.39,.42)*smoothstep(1.43,1.8,swell)*(.54+.45*sin(p.x*4.+t));
      float speed=length(velocity);
      vec2 axis=velocity/max(.05,speed), offset=flyer.xz-p.xz;
      float behind=dot(axis,offset);
      float beam=abs(dot(vec2(axis.y,-axis.x),offset));
      float foam=abs(beam-.06-.22*behind+.012*swell);
      float wake=(1.-smoothstep(.27,.83,flyer.y))*smoothstep(.7,3.2,speed);
      wake*=smoothstep(-.08,.06,behind)*(1.-smoothstep(.1,1.6,behind));
      color+=vec3(.34,.6,.59)*wake*(1.-smoothstep(.004,.047,foam));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`
  }))
  water.name='Lamplight on the underground river'
  root.add(water)
  const sky=new T.Mesh(new T.PlaneGeometry(16,14),new T.ShaderMaterial({
    vertexShader,fragmentShader:`
    varying vec3 p;
    void main(){
      float k=clamp(1.-length(vec2(p.x*.14,(p.y+2.)*.16)),0.,1.);
      gl_FragColor=vec4(mix(vec3(.025,.31,.38),vec3(1.,.95,.68),k*k),1.);
      #include <colorspace_fragment>
    }`
  }))
  sky.position.set(0,3,-5.13)
  root.add(sky)
  const fire=batch(), lamps=[]
  for(const side of [-1,1])for(const z of [...posts,35]){
    const x=side*3.25
    fire.turn(x,z,[[0,.105],[.17,.16],[.43,.02]],0xff972f,7)
    for(let j=0;j<6;j++){
      const a=j*tau/6
      fire.tube([x+sin(a)*.12,.02,z+cos(a)*.12],[x+sin(a+.46)*.062,.29+.13*roll(),z+cos(a+.46)*.062],.058,j%2?0xffdc55:0xfff3af,0,5)
    }
    lamps.push([x,1.96,z,1])
  }
  const flames=fire.finish(root,'Wicks')
  flames.position.y=1.77

  // World-sized soft particles. Keep the halos and the flying sparks in
  // a single draw, even when looking back through the entire tunnel.
  for(let i=0;i<135;i++){
    const [x,y,z]=lamps[i%8]
    lamps.push([x+roll()*.34-.17,y+roll()*1.2,z+roll()*.34-.17,.013+roll()*.035])
  }
  const motes=new T.BufferGeometry()
  motes.setAttribute('position',new T.Float32BufferAttribute(lamps.flatMap(([x,y,z])=>[x,y,z]),3))
  motes.setAttribute('size',new T.Float32BufferAttribute(lamps.map(a=>a[3]),1))
  const sparks=new T.Points(motes,new T.ShaderMaterial({
    uniforms:{t:clock}, transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      uniform float t;
      attribute float size;
      varying float glow;
      void main(){
        vec3 a=position;
        float phase=t*4.+a.z+a.x;
        glow=size>.5?.20+.02*sin(phase):.8;
        if(size<.5){
          float k=fract(a.y+t*.48);
          a.y=1.96+1.36*k;
          a.x+=.23*k*sin(phase*.55+a.y);
          glow*=1.-k;
        }
        vec4 v=modelViewMatrix*vec4(a,1.);
        gl_PointSize=clamp(size*1400./max(.1,-v.z),1.,490.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying float glow;
      void main(){
        float k=max(0.,1.-length(gl_PointCoord-.5)*2.);
        gl_FragColor=vec4(1.,.4,.07,glow*k*k);
      }`
  }))
  root.add(sparks)
  return t=>{
    clock.value=t
    flyer.value.copy(g)
    velocity.value.set(-sin(g.heading)*g.speed,cos(g.heading)*g.speed)
    flames.scale.y=1+.16*sin(t*11)+.07*sin(t*17)
  }
}

// The screen opens towards the river. The perch runs from the inside
// branch out through the bars so that Pip and the prisoner can share it.
function birdhouse(root,x,z,wide){
  const body=batch(), door=batch(), r=wide?1.05:.68
  body.turn(0,0,[[0,.49],[.42,.54],[.51,.46],[.79,.31],[.85,r],[.91,r],[.92,0]],copper,32)
  for(const y of [.86,.94,2.1,2.21]){
    body.turn(0,0,[[y-.025,r-.09],[y,r+.035],[y+.04,r+.035],[y+.058,r-.09]],brass,36)
  }
  for(let i=-15;i<=16;i++){
    const a=i*tau/32, dx=sin(a)*r,dz=-cos(a)*r
    if(abs(i)>=3)body.tube([dx,.97,dz],[dx,2.14,dz],i%4?.009:.021,i%4?brass:edge)
    body.tube([dx,2.21,dz],[dx*.79,2.56,dz*.79],.016,brass)
    body.tube([dx*.79,2.56,dz*.79],[dx*.16,2.79,dz*.16],.017,brass)
    if(i%2)body.tube([dx,2.17,dz],[dx*1.09,2.34,dz*1.09],.046,0xc93249,.001)
  }
  body.turn(0,0,[[2.69,.29],[2.81,.12],[2.9,.17],[3.18,0]],edge)
  body.tube([0,3,0],[0,7,0],.021,brass)
  body.tube([-r,1.49,0],[r,1.49,0],.028,rope)
  if(wide)body.tube([-.68,1.24,.42],[.68,1.24,.42],.025,rope)
  else body.tube([0,1.492,0],[0,1.494,-1.09],.022,rope)
  const width=2*r*sin(3*tau/32)
  for(let i=0;i<=6;i++)door.tube([i*width/6,.97,0],[i*width/6,2.09,0],i%6?.009:.02,i%6?brass:edge)
  for(const y of [.99,1.88,2.06])door.tube([0,y,0],[width,y,0],.02,edge)
  door.tube([width-.027,1.58,0],[width+.09,1.58,0],.044,edge)
  // Let the ironwork fade on the approach without losing the silk.
  const silk=wide?batch():door
  silk.turn(width-.07,-.04,[[1.59,.024],[1.45,.04],[1.42,.024],[1.24,.09]],0xef3349)
  const cage=body.finish(root,wide?'Parakeet roost':'The king’s bell cage')
  cage.position.set(x,0,z)
  const gate=door.finish(cage,'Vermilion silk latch')
  if(wide)silk.finish(gate,'Red silk')
  gate.position.set(-width/2,0,-r*cos(3*tau/32))
  return gate
}

export const watchX=-4.45, reach=8.5, spread=.32
// Twin offerings at the waterline mark the far edge of each watch. Keep
// the swimming lane between them clear, even for a flight at ripple height.
export function lotusPair(root,z){
  const flowers=batch()
  for(const x of [-3.08,.89]){
    flowers.turn(x,z,[[.018,.06],[.048,.41],[.064,.35],[.077,0]],0x24806b,16)
    flowers.turn(x,z,[[.056,.05],[.211,.11],[.227,0]],brass)
    for(let i=0;i<14;i++){
      const t=tau*i/14,dx=sin(t),dz=cos(t)
      const r=i%2?.19:.32
      const h=i%2?.42:.26
      const tip=[x+r*dx,h,z+r*dz],foot=[x,.068,z]
      const mid=[x+r*.8*dx,h*.56,z+r*.8*dz]
      for(const side of [-1,1]){
        const edge=[x+.6*r*dx+.087*dz*side,h*.73,z+.6*r*dz-.087*dx*side]
        flowers.quad(foot,edge,tip,mid,side<0?0xffd7b5:0xfff4da)
      }
    }
  }
  return flowers.finish(root,'White lotuses at the crossing')
}
export function lantern(root,z){
  const housing=batch(), light=batch()
  housing.turn(0,.47,[[1.56,.085],[1.62,.13],[1.84,.13],[1.9,.068]],brass,8)
  housing.turn(0,.47,[[1.63,.134],[1.82,.134]],0xfff2a4,8)
  housing.tube([0,1.87,.47],[0,2,.47],.018,copper)
  const stand=housing.finish(root,'Watch lantern')
  stand.position.set(watchX,0,z)
  const origin=[0,1.72,.49]
  for(let i=0;i<16;i++){
    const at=(n,y)=>[sin(n)*reach,y,cos(n)*reach]
    const a=spread*(i/8-1),b=a+spread/8
    const l=at(a,.64),r=at(b,.64),u=at(b,3.15),v=at(a,3.15)
    light.quad(l,r,u,v,0xe79646,.45)
    light.quad(origin,l,r,origin,0xffd36a)
    light.quad(origin,u,v,origin,0xffd575,.48)
    if(i===0)light.quad(origin,l,v,origin,0xffb149)
    if(i===15)light.quad(origin,r,u,origin,0xffb149)
  }
  light.finish(stand,'Sweeping lantern light',{transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false})
  return stand
}

function curtain(root,z,h){
  const b=batch()
  const at=(i,j)=>[i*.35-5.6,j*.32,.08*sin(i*.33+j*.45)]
  for(let i=0;i<32;i++){
    for(let j=0;j<h;j++){
      const a=at(i,j),d=at(i+1,j),l=at(i,j+1),r=at(i+1,j+1)
      b.tube(a,r,.012,rope,.012,4)
      b.tube(d,l,.012,0xb97748,.012,4)
    }
    const [x,,q]=at(i,0)
    b.tube(at(i,0),at(i+1,0),.042,brass)
    if(i%2===0)b.turn(x,q,[[.02,.06],[-.064,.086],[-.121,.009]],copper,6)
  }
  b.tube([-5.6,h*.32,0],[5.6,h*.32,0],.061,copper)
  if(z===traps[1]){
    // A continuous striped binding reads against the cave mouth even
    // when the weave disappears into the light. Fly over this edge.
    const y=h*.32
    for(let i=0;i<32;i++){
      const x=i*.35-5.6
      b.tube([x,y,0],[x+.35,y,0],.077,i%2?0x95243a:edge,.077,8)
      if(i%2===1){
        for(const side of [-1,1]){
          const w=side*.049
          b.quad([x,y,w],[x+.35,y,w],[x+.174,y-.31,w],[x+.174,y-.31,w],0xc33a27)
        }
      }
    }
  }
  for(const x of [-3.2,3.2])b.tube([x,h*.32,0],[x,9,0],.025,rope)
  const mesh=b.finish(root,'Weighted drop net')
  mesh.position.set(0,5.42,z)
  return mesh
}

function castNet(root){
  const b=batch(),n=24
  const knot=(i,j)=>{
    const a=tau*(i+.5*(j%2))/n, r=.22+.077*j
    return [sin(a)*r,1.62-.095*j-.012*j*j,cos(a)*r]
  }
  for(let i=0;i<n;i++){
    for(let j=0;j<8;j++)for(const k of [0,j%2?1:-1])b.tube(knot(i,j),knot(i+k,j+1),.014,rope,.014,4)
    b.tube(knot(i,0),knot(i+1,0),.025,brass)
    b.tube(knot(i,8),knot(i+1,8),.03,copper)
    if(i%3===0)b.tube(knot(i,0),[0,1.81,0],.016,brass)
    const at=t=>[cos(t*tau/n)*.135,1.93+sin(t*tau/n)*.135,0]
    b.tube(at(i),at(i+1),.025,edge)
  }
  b.tube([.04,1.86,0],[.33,1.66,.04],.06,0xe92c37,.023)
  const mesh=b.finish(root,'Throw net and lifting ring')
  mesh.position.set(pathX,deck,snareZ)
  return mesh
}

export function cavern(c) {
  let seed=802
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  galleries(c.root,roll)
  const door=birdhouse(c.root,0,cageZ,false)
  const hatch=birdhouse(c.root,loft.x,loft.z,true)
  const animate=atmosphere(c,roll)
  const nets=c.id>=19?traps.map((z,i)=>curtain(c.root,z,i===0?16:7)):[]
  const net=c.id>=19?castNet(c.root):null
  if(c.id>=19)door.rotation.y=2.14
  return {door,hatch,animate,nets,net}
}

export function height(c,x,z){
  if(abs(x-pathX)<=1.05&&z<37 || x< -3.78 || z>=32&&z<38&&abs(x)<3.3)return deck
  return 0
}

export function blocked(c,x,y,z,r=0,camera=false){
  if(abs(x)+r>5.07||y+r>5.65||z-r< -3.7||z+r>37.7)return true
  if(abs(abs(x)-3.74)<.75+r){
    for(const p of [...posts,35]){
      if(Math.hypot(abs(x)-3.74,z-p)<r+(y<1.1?.65:y>5.3?.56:.42))return true
      if(y>1.25-r&&y<2.25+r&&Math.hypot(abs(x)-3.25,z-p)<.24+r)return true
    }
  }
  if(y<3+r&&Math.hypot(x,z-cageZ)<r+.72)return true
  if(y<3+r&&Math.hypot(x-loft.x,z-loft.z)<r+1.08){
    // Only the lens can pass through the fading roost. Keep Pip outside.
    return !(camera&&c.local.art.hatch.parent.material.transparent)
  }
  return false
}
