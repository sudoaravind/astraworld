import * as T from '../vendor/three.js'
import { west, north } from '../gardens/plan.mjs'
import { inletTree } from '../gardens/flowering.mjs'
import { closePlanting } from '../gardens/brush.mjs'

const {sin,cos,PI}=Math
const tau=2*PI, V=(...p)=>new T.Vector3(...p)
const ray=(a,r,y=0)=>V(r*cos(a),y,r*sin(a))
const steps=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
const bark=[0x202c40,0x473044,0x764238,0xb0643c,0xe89d57]
const cane=[0x332637,0x683837,0xa55332,0xdb8946,0xffcd77]
const flax=[0x473239,0x955533,0xcf8d42,0xf5c86b,0xffedaa]
const green=[0x0d2936,0x115044,0x337f4a,0x91b33a,0xeee072]
const jade=[0x101e34,0x103448,0x145650,0x378956,0xaac64d]
const rose=[0x762046,0xc63161,0xff6580,0xffac9e,0xffedbf]
const red=[0x811333,0xc0162e,0xf23122,0xff632c,0xffbd50]
const gold=[0xb54223,0xfc7c29,0xf8ac42,0xffcf60,0xffefac]
const earth=[0x2c2132,0x3d2932,0x623936,0x895338,0xb27445]
const ink=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
const sun=V(.46,.71,.53)

// Anchor the garden's dry strokes to the turning surface, at the scale
// of the bird rather than the landscape seen from above.
export function gouache(strokes){
  if(!strokes)return ink
  return new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms:{strokes:{value:strokes}},
    vertexShader:`
      varying vec3 p, paint;
      void main(){
        p=position;
        paint=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 p, paint;
      uniform sampler2D strokes;
      void main(){
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        vec2 uv=p.xz*n.y*n.y+p.xy*n.z*n.z+p.zy*n.x*n.x;
        float wash=texture2D(strokes,uv*vec2(2.6,1.3)).r-.5;
        float dry=texture2D(strokes,uv*vec2(14.,7.)).r-.5;
        vec3 base=sRGBTransferOETF(vec4(paint,1.)).rgb;
        gl_FragColor=vec4(base+vec3(1.,.81,.67)*(.19*wash+.11*dry),1.);
      }`
  })
}

// One indexed surface per moving part. Rings carry alternating dark grain
// and sunlit ridges all the way around the bends in a strand.
export function painting(){
  const positions=[],colors=[],indices=[],tint=new T.Color()
  function point(p,palette,shade){
    const i=positions.length/3
    positions.push(p.x,p.y,p.z)
    tint.setHex(palette[Math.max(0,Math.min(4,Math.round(shade)))])
    colors.push(tint.r,tint.g,tint.b)
    return i
  }
  function quad(a,b,c,d){indices.push(a,b,c,a,c,d)}
  function stem(path,radii,palette=bark,n=6,light=0){
    const side=V(1,0,0)
    for(let j=0;j<path.length;j++){
      const center=path[j],r=radii[j]
      const axis=V().subVectors(path[j+1]||center,path[j-1]||center).normalize()
      if(Math.abs(side.dot(axis))>.98)side.set(0,Math.abs(axis.y)<.8?1:0,1)
      side.addScaledVector(axis,-side.dot(axis)).normalize()
      const normal=V().crossVectors(axis,side),start=positions.length/3
      for(let k=0;k<n;k++){
        const a=tau*k/n+j*.08
        const dir=side.clone().multiplyScalar(cos(a)).addScaledVector(normal,sin(a))
        const grain=sin(k*11+j*.51)
        const p=center.clone().addScaledVector(dir,r*(1+grain*.07))
        point(p,palette,1.8+light+1.82*dir.dot(sun)+.48*grain)
        if(j){
          const i=start+k,h=start+(k+1)%n
          quad(i-n,h-n,h,i)
        }
      }
    }
  }

  // Fold each leaf lengthwise. The two halves pick up different colours.
  function blade(p,a,length,rise,width,arch,palette,roll=0,cupped=false){
    const side=ray(a+PI/2,width,roll*width),end=ray(a,length,rise)
    const light=.64*cos(a-.86)-.35
    const rib=steps(8,(t,j)=>{
      const w=cupped ? sin(PI*t)**.5*(.53+t) : sin(PI*t)**.83*(1.11-.39*t)
      const q=p.clone().addScaledVector(end,t).addScaledVector(side,.16*sin(t*5))
      q.y+=arch*4*t*(1-t)
      const i=point(q,palette,cupped ? .6+3.7*t : 1.9+t*2+light)
      for(const sign of [-1,1]){
        const v=q.clone().addScaledVector(side,sign*w*(1+.09*sin(j*11+sign)))
        v.y+=w*width*((cupped ? .46 : -.35)-.16*sin(t*5+sign))
        const k=point(v,palette,cupped ? 1+3*t+.6*sign : light+t*2+.78+sign*.61+(j%2)*.34)
        if(j)quad(i-3,k-3,k,i)
      }
      return q
    })
    return rib
  }

  function finish(name){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.setIndex(indices)
    const mesh=new T.Mesh(geometry,ink)
    mesh.name=name
    return mesh
  }
  return {stem,blade,point,quad,finish}
}

function wornPath(site,height){
  const {point,quad,stem,blade,finish}=painting()
  const dust=[0x152b32,0x233d39,0x465044,0x846345,0xc89255]
  const ground=height(site.x,site.z)
  const floor=p=>height(site.x+p.x,site.z+p.z)-ground
  let previous
  for(let j=0;j<=6;j++){
    const ring=steps(36,(t,i)=>{
      const a=t*tau,r=j*.04*(1+.13*cos(a*5)+.07*cos(a*17))
      const p=ray(a,r)
      p.z*=.79
      p.y=floor(p)+.004-.013*(j/6)**8
      const light=cos(a-.7)*sin(PI*j/6)
      return point(p,dust,1.2+2.4*sin(PI*j/6)+light+.42*sin(i*11+j)-j/6)
    })
    if(previous)for(let i=0;i<36;i++)quad(previous[i],previous[i+1],ring[i+1],ring[i])
    previous=ring
  }
  for(let i=0;i<44;i++){
    const a=i*2.4,p=ray(a,.155+.054*sin(i*7))
    p.y=floor(p)+.002
    const r=.005+.004*sin(i*3)
    stem([p,p.clone().add(V(0,r*.7,0)),p.clone().add(V(0,r,0))],[r,r*.8,0],dust,5)
    if(i%6===0)blade(p,a,.044,.007,.011,.007,i%4?flax:jade)
  }
  const path=finish('Inlet · worn path')
  path.position.set(site.x,ground,site.z)
  return path
}

function token(){
  const {stem,point,quad,finish}=painting()
  stem([V(-.058,0,0),V(-.031,.003,-.005),V(-.009,0,0),V(.024,.003,.002),V(.055,0,-.01)],
    [.002,.0024,.0021,.0016,.0004],cane,8)
  stem([V(-.009,0,0),V(.003,.004,.014),V(.022,.005,.026)],[.0018,.0013,.0007],cane)
  stem([V(-.031,.003,-.005),V(-.037,.008,-.01),V(-.046,.009,-.012)],[.0019,.0011,.0002],bark)
  stem([V(.024,.003,.002),V(.028,.005,.007),V(.032,.005,.008)],[.0015,.001,.0001],cane)

  // Keep the folded scarlet leaf and gold midrib from Pip's bill. Follow
  // the same curved surface for the veins, right out to the ragged edge.
  function leaf(t,u){
    const arch=sin(PI*t),side=Math.abs(u)
    const w=.021*arch**.77*(1.28-.61*t)*(1+.056*side*sin(55*t+u))
    const p=V(.022,.005,.026).add(ray(.64,.063*t,.009*t+.01*arch))
    return p.add(ray(.64+PI/2,w*u+.003*sin(5*t),w*(u*(.33-.65*t)-.31*side)))
  }
  const folds=[-1,-.92,-.47,-.04,0,.04,.53,.94,1]
  const shades=[4,2,3,2,4,1,0,1,3]
  let last
  for(let i=0;i<=24;i++){
    const t=i/24
    const row=folds.map((u,j)=>point(leaf(t,u),red,shades[j]+t-.5+.53*sin(i*1.4+j*.49)))
    if(last)for(let j=1;j<row.length;j++)quad(last[j-1],last[j],row[j],row[j-1])
    last=row
  }
  stem(steps(16,t=>leaf(t,0)),steps(16,t=>.00079*(1-.87*t)),gold,5)
  for(let i=1;i<=5;i++)for(const sign of [-1,1]){
    const t=i/8+sign*.014
    const vein=steps(4,u=>leaf(t+.16*u**1.4,sign*u*.9).add(V(0,.00012,0)))
    stem(vein,steps(4,u=>.00044-.0004*u),gold,4)
  }
  return finish('Pip · forked twig and red leaf')
}

function rosette(brush,p,a,size){
  for(let j=0;j<5;j++){
    const f=a+j*tau/5
    brush.blade(p,f,.021*size,(.011+.007*cos(f))*size,.011*size,-.004*size,rose,.32,true)
    brush.stem([p,p.clone().add(ray(f,.005*size,.014*size))],[.0007,.0017],gold,4)
  }
}

function spray(brush,p,a,length,lift,flowers){
  const path=steps(7,t=>p.clone().add(ray(a+.25*t,length*t,lift*t+.08*length*sin(t*5))))
  brush.stem(path,steps(7,t=>length*(.031-.027*t)),bark)
  for(let i=2;i<=7;i++){
    const f=a+(i%2?1:-1)*(1.95-.18*i)
    const span=length*(.46+.12*sin(i*11+a))
    brush.blade(path[i],f,span,span*(.39+.68*sin(i*3.8)),.27*span,.37*span,i%2?green:jade,.56*sin(f))
    if(flowers && i>=5)rosette(brush,path[i],f,1+.3*cos(i))
  }
}

function oldFork(){
  const brush=painting()
  brush.stem([V(-1.26,-.86,-.55),V(-.55,-.24,-.24),V(-.29,-.17,-.1),V(-.11,-.086,0),
    V(0,-.079,0),V(.13,-.084,.034),V(.21,-.048,.071),V(.31,.023,.147)],
  [.126,.092,.064,.037,.023,.019,.014,.004],bark,11)
  brush.stem([V(-.11,-.086,0),V(-.057,-.069,-.058),V(.046,-.053,-.074),V(.135,-.061,-.105)],
    [.024,.013,.008,.002],bark,9)
  spray(brush,V(.21,-.048,.071),1.28,.17,.066,true)
  spray(brush,V(.31,.023,.147),.48,.14,.009,true)
  spray(brush,V(-.24,-.143,-.08),-1.55,.22,.13,true)
  spray(brush,V(-.27,-.153,-.09),1.3,.27,.06,false)
  return brush.finish('Inlet rose · nesting fork')
}

function weave(){
  const bowl=painting(),binding=painting()
  // The lining spirals out from the landing spot, then turns up at
  // the rim. A broken sector leaves frayed ends either side of the gap.
  for(let i=0;i<18;i++){
    const r=.001+.0039*i
    const path=steps(16+i,(t,j)=>{
      const a=t*tau+.93*i
      return ray(a,r+.0018*sin(a*5+i),-.03243+.017*(r/.069)**3+.0013*sin(j*1.7+i))
    })
    bowl.stem(path,path.map(()=>.0024),i%4===0?flax:cane,4,-1.7+1.5*(i/17)**2)
  }
  for(let i=0;i<32;i++){
    const a=i*2.4,h=i/31,r=.024+.046*Math.sqrt(h)
    const broken=i>20
    const path=steps(42,t=>{
      const u=broken ? .15+(tau-1.07)*t : a+t*tau
      const loose=broken?Math.max(0,1-9*Math.min(t,1-t)):0
      const wave=.0026*sin(7*u+i*2.6)+.002*sin(11*u-a)
      return ray(u,r+wave+loose*(.008+.013*sin(i)), -.06+h*.052+.0038*sin(3*u+a)+loose*.021*cos(i))
    })
    bowl.stem(path,steps(42,t=>.001+.00166*sin(t*PI)**.34),[bark,cane,cane,flax][i%4],5,h*1.46-1.2)
    if(broken){
      const s=i%2?1:-1,p=s>0?path[0]:path.at(-1)
      const tip=steps(4,t=>p.clone().add(ray((s>0?.15:-.92)-s*1.24+t*.46,
        (.009+.005*sin(i))*t,t*(.006*cos(i*7)-.011*t))))
      bowl.stem(tip,[.0012,.001,.00074,.00038,.00006],i%3?flax:cane,4)
    }
  }
  // Two reeds cross over and under one another along the surviving lip.
  for(const s of [-1,1]){
    const rim=steps(80,t=>{
      const a=.15+(tau-1.07)*t,twist=53*t+.5*sin(19*t)
      return ray(a,.068+.002*cos(5*a)+s*.0021*sin(twist),
        -.006+.003*sin(3*a+.3)+s*.0021*cos(twist))
    })
    bowl.stem(rim,steps(80,t=>.00035+.0023*sin(PI*t)**.36),s>0?flax:cane,5,.21)
  }
  for(let i=0;i<40;i++){
    const a=i*tau/40
    const lash=a>tau-.93 || a<.15
    const path=steps(11,t=>{
      const u=a+.39*t
      return ray(u,.042+.03*sin(t*2.15)+.003*sin(25*t+i),-.056+.054*t-.004*sin(i*3))
    })
    const width=steps(11,t=>.0022-.0014*t)
    const strand=lash?binding:bowl
    strand.stem(path,width,lash?green:i%2?cane:flax,5,.53*cos(a-.86)-.44)
  }
  for(let k=0;k<11;k++){
    const path=steps(17,t=>ray(-1.34+1.88*t,.07+.003*cos(t*16+k),-.029+k*.0025+.003*sin(9*t+k)))
    binding.stem(path,steps(17,t=>.0004+.0019*sin(PI*t)),k%3?green:flax,5)
  }
  for(let k=0;k<6;k++){
    const a=-1.08+.225*k
    const loop=steps(12,t=>ray(a+.25*t,.069+.008*sin(tau*t),-.018-.016*cos(tau*t)))
    binding.stem(loop,steps(12,t=>.0015+.0005*sin(PI*t)),k%3?green:flax,5,.35)
  }
  return [bowl.finish('Pip · winter nest'),binding.finish('Pip · fresh grass binding')]
}

function grasses(){
  const brush=painting()
  for(let i=0;i<32;i++){
    const a=i*2.4,p=ray(a,.012+.023*sin(i*8),-.015)
    const h=.115+.049*cos(i*13)
    const ribs=brush.blade(p,a,h*.62,h,.005,h*.43,i%3?green:flax,.71*cos(i))
    if(i%4)continue
    // A nodding seed head with paired, tapering gold husks.
    const ear=steps(8,t=>ribs[4].clone().add(ray(a+.28*t,h*t*.37,h*t*(.52-.39*t))))
    brush.stem(ear,steps(8,t=>.0014-.0012*t),flax,4)
    for(let j=1;j<=8;j++){
      const f=a+(j%2?1:-1)*(.93-.07*j),length=.02-.0009*j
      const grain=steps(3,t=>ear[j].clone().add(ray(f,length*t,length*t*(1.3-.14*j-.4*t))))
      brush.stem(grain,[.00065,.003,.0014,.00006],j%3?flax:gold,4,.45)
    }
  }
  return brush.finish('Pip · golden sedge')
}

function youngTree(height){
  const brush=painting()
  const p=V(0,-.0463,0)
  const path=[V(-.03,-height-.05,0),V(-.056,-.82*height,.033),V(.046,-.54*height,.06),
    V(.024,-.34*height,0),V(-.038,-.22*height,-.039),V(-.062,-.123,-.013),p,
    V(.075,-.052,.014),V(.117,-.021,.072),V(.15,.084,.139)]
  brush.stem(path,[.062,.042,.04,.031,.023,.022,.021,.014,.01,.005],bark,10)
  brush.stem([p,V(-.055,-.041,-.06),V(-.082,.008,-.143),V(-.11,.06,-.19)],
    [.016,.012,.009,.002],cane,9)
  spray(brush,path.at(-1),1,.23,.11,true)
  spray(brush,V(-.11,.06,-.19),-2.49,.18,.135,true)
  for(let j=0;j<9;j++){
    const root=path[2+j%3],a=2.4*j
    const length=.32+.12*sin(j*8),h=.26+.13*cos(j*5)
    const b=root.clone().add(ray(a-.27,length*.42,h*.35))
    const c=root.clone().add(ray(a,length,h))
    brush.stem([root,b,c],[.02,.014,.007],bark,8)
    spray(brush,b,a-.87,.22,.095,false)
    spray(brush,c,a+.81,.23,.12,j%3===1)
    spray(brush,c,a-.39,.245,.19,j%3===2)
  }
  return brush.finish('Mullai · young inlet rose')
}

function earthworks(radius){
  const brush=painting()
  brush.stem([V(0,-.54*radius,0),V(0,0,0),V(0,.08*radius,0),V(0,.14*radius,0)],
    [radius*.78,radius,radius*.69,0],earth,33)
  for(let i=0;i<26;i++){
    const a=i*2.4,r=radius*(.72+.32*cos(i*5))
    const path=steps(6,t=>ray(a+.17*sin(9*t+i),r*t,r*(.14+.13*sin(PI*t)-t*.22)))
    brush.stem(path,steps(6,t=>r*(.106-.1*t)),i%4?earth:bark)
    if(i%2)brush.blade(path[3],a,.065,.018,.027,.014,rose)
  }
  return brush.finish('Inlet · torn earth')
}

function pot(){
  const {point,quad,finish}=painting()
  const clay=[0x41273a,0x782e2b,0xb54a2b,0xe77e40,0xffb868]
  const slip=[0x734337,0xb76a3f,0xe69e57,0xffda8d,0xffefc2]
  // Turn the belly, incised bands and rolled lip together. A scalloped
  // line of pale slip follows the same slight wobble as the fired clay.
  const n=48
  let last
  for(let i=0;i<=n;i++){
    const a=tau*(i%n)/n
    const light=1.68+1.54*cos(a-.86)+.23*sin(7*a)+.18*cos(19*a)
    const wobble=.002*sin(a*3)+.0016*cos(5*a)
    const mark=.049*Math.abs(sin(4*a))+.003*sin(9*a)
    const ring=(y,r,l,palette=clay)=>point(ray(a,r*(1+.012*sin(a*5)),y+wobble),palette,light+l)
    const row=[
      ring(-.055,.125,-1),ring(.032,.165,-.56),ring(.087,.19,.18),
      ring(.094,.19,-.79),ring(.1,.193,.3,slip),ring(.107,.195,.56,slip),
      ring(.113,.196,-.48),ring(.12+mark,.197+mark*.1,-.13),
      ring(.124+mark,.1974+mark*.1,.64,slip),ring(.13+mark,.198+mark*.1,.84,slip),
      ring(.134+mark,.1984+mark*.1,.05),ring(.196,.205,.25),
      ring(.2,.205,.62,slip),ring(.206,.205,.4,slip),ring(.219,.204,-.97),
      ring(.233,.213,-.82),ring(.247,.228,.23),ring(.26,.23,.5),
      ring(.276,.224,1.23),ring(.281,.2,1.64),ring(.274,.19,-.29),
      ring(.249,.19,-1.42),ring(.252,.176,-.84,earth),point(V(0,.257,0),earth,1)
    ]
    if(last)for(let j=1;j<row.length;j++)quad(last[j-1],last[j],row[j],row[j-1])
    last=row
  }
  return finish('Mullai · terracotta pot')
}

const axis=V(-.87,0,-.49).normalize()
function roll(t){
  const impact=t-3.18
  return impact<=0
    ? .092*Math.min(t,1)+1.38*(t/3.18)**3+.006*sin(t*17)
    : 1.47+.097*sin(impact*11)*Math.exp(-4*impact)
}
function settle(p,angle){
  const f=1-cos(angle)
  p.x-=axis.z*1.8*f
  p.z+=axis.x*1.8*f
  p.y+=.29*sin(angle)
  return p
}

// Sample actual flowering strokes, detaching each petal at the angle the
// tree held then. The same instant looks identical after scrubbing or a skip.
function shower(parent,base,crown,height){
  const brush=painting()
  brush.blade(V(-.066,0,0),0,.132,.017,.051,.018,rose)
  const count=520,petals=new T.InstancedMesh(brush.finish('').geometry,ink,count)
  petals.name='Inlet · falling blossom'
  petals.frustumCulled=false
  parent.add(petals)
  const pos=crown.geometry.attributes.position
  const drops=Array.from({length:count},(_,i)=>{
    const t=.32+2.86*Math.sqrt(i/count),a=roll(t)
    const p=V().fromBufferAttribute(pos,(i*911)%pos.count)
    settle(p.sub(base).applyAxisAngle(axis,a).add(base),a)
    return {p,t,spin:i*2.4,size:.53+.73*sin(i*77)**2}
  })
  const petal=new T.Object3D()
  return (time,water)=>{
    petals.visible=time>.32 && time<12
    if(!petals.visible)return
    let n=0
    for(const {p,t,spin,size} of drops){
      const u=time-t
      if(u<0)break
      const x=p.x+u*(.78+.48*sin(spin))+.49*(sin(spin+u*2)-sin(spin))
      const z=p.z+u*.58+.69*(cos(spin+u*2)-cos(spin))
      const y=p.y+.61*sin(3.1*u)-1.15*u*size
      const floor=Math.max(water(x,z),height(x,z))+.023
      petal.position.set(x,Math.max(y,floor),z)
      petal.rotation.set(y<floor?0:sin(spin+u*5)*1.38,spin+u*1.8,y<floor?0:cos(u*5)*.94)
      petal.scale.setScalar(size*Math.min(1,u*8,(12-time)*.6))
      petal.updateMatrix()
      petals.setMatrixAt(n++,petal.matrix)
    }
    petals.count=n
    petals.instanceMatrix.needsUpdate=true
  }
}

function animateTree(trunk,base,height){
  const garden=trunk.parent
  const crown=garden.getObjectByName(inletTree+' crown · gouache')
  const shoots=trunk.getObjectByName(inletTree+' shoots')
  trunk.add(garden.getObjectByName(inletTree+' crown'),crown)
  // Use the garden's brush uniforms and the companion close-up texture,
  // streaming in the tree's original coordinates even as the root turns.
  const wash=crown.material
  const tips=wash?.uniforms?.shoots && new T.ShaderMaterial({
    vertexShader:wash.vertexShader,fragmentShader:wash.fragmentShader,
    vertexColors:true,side:T.DoubleSide,alphaToCoverage:wash.alphaToCoverage,
    defines:{...wash.defines,SPRAYS:1},
    uniforms:{...wash.uniforms,pigment:wash.uniforms.shoots,cutoff:{value:.39}}
  })
  const details=closePlanting(shoots,tips)
  const bed=earthworks(1.48),roots=earthworks(1.93)
  bed.position.copy(base)
  roots.position.copy(base)
  roots.position.y-=.53
  roots.rotation.x=PI
  trunk.add(roots)
  garden.add(bed)
  const petals=shower(garden,base,crown,height)
  const eye=V()
  return ({step,age,game,water,aerial,cinematic,salvaged})=>{
    const t=salvaged || step<24?0:step>24?999:cinematic?.id==='fall'?cinematic.t:age
    const angle=roll(t)
    trunk.quaternion.setFromAxisAngle(axis,angle)
    trunk.position.copy(base).applyQuaternion(trunk.quaternion).negate().add(base)
    settle(trunk.position,angle)
    trunk.userData.solid=t===0
    bed.visible=roots.visible=t>0
    details(eye.copy(game).sub(trunk.position).applyAxisAngle(axis,-angle),aerial)
    petals(t,water)
  }
}

export function makeHome({scene,sites,gardens:{height,river,bakeLight}}){
  const trunk=scene.getObjectByName(inletTree)
  const base=V(west(660),0,north(371))
  base.y=height(base.x,base.z)
  const fall=animateTree(trunk,base,height)
  const nest=new T.Group()
  nest.name='Pip · first home'
  nest.position.copy(sites.nest)
  const [bowl,binding]=weave()
  nest.add(oldFork(),bowl,binding)
  trunk.add(nest)

  const {twig,grass,sapling}=sites
  const young=youngTree(sapling.y-height(sapling.x,sapling.z)),clay=pot(),soil=earthworks(.355)
  young.position.copy(sapling)
  clay.position.copy(sapling)
  clay.position.y=height(sapling.x,sapling.z)
  soil.position.copy(clay.position)
  const sedge=grasses(),leaf=token(),trail=wornPath(twig,height)
  sedge.position.copy(grass)
  sedge.position.y=height(grass.x,grass.z)
  const path=V().copy(twig)
  path.y=height(path.x,path.z)+.012
  const edge=V(.063,-.01,-.027)
  const fork=V().copy(sapling).add(V(.045,-.032,.028))
  const reed=painting()
  for(let i=0;i<3;i++){
    reed.stem(steps(28,t=>ray(t*tau,.044+i*.003,-.012+.008*sin(t*6*PI+i))),steps(28,()=>.003),flax,5)
  }
  const basketReed=reed.finish('Mullai · a strand from the basket')
  basketReed.position.copy(fork)
  scene.add(basketReed)
  const savedGrass=binding.clone()
  savedGrass.position.copy(fork)
  savedGrass.position.y+=.013
  savedGrass.name='The binding from the old tree'
  scene.add(savedGrass)
  const pigment=gouache(river?.strokes)
  for(const part of [...nest.children,basketReed,savedGrass,young,clay,soil,sedge,leaf,trail])part.material=pigment
  scene.add(young,clay,soil,sedge,leaf,trail)
  let fallen=false
  function update(f){
    const {step,age}=f
    fall(f)
    const down=!f.salvaged && (step>24 || (step===24 && age>=3.25))
    if(down!==fallen){
      fallen=down
      bakeLight?.()
    }
    const onPath=step<1,inNest=step>=2 && step<=22
    leaf.visible=onPath || inNest || step>=25
    if(leaf.visible){
      const parent=inNest?nest:scene
      if(parent!==leaf.parent)parent.add(leaf)
      leaf.position.copy(onPath?path:inNest?edge:fork)
      leaf.rotation.set(onPath?-.09:-.38,onPath?-.34:inNest?-1.16:f.leafUnder?2.55:-.25,onPath?.115:.18)
      if(step===2 || step===25)leaf.position.y+=.027*(1-Math.min(1,age*3))**2
    }
    nest.visible=base.distanceToSquared(f.game)<45**2 || ['gate','bank','valley'].includes(f.cinematic?.id)
    young.visible=young.position.distanceToSquared(f.game)<75**2
    trail.visible=path.distanceToSquared(f.game)<20**2
    binding.visible=step>=6 && f.bank!=='signal' && !(step>=22 && f.salvaged)
    basketReed.visible=step>=25 && !f.salvaged
    savedGrass.visible=step>=25 && !!f.salvaged
    sedge.visible=step<5
    clay.visible=step<24
    soil.visible=!clay.visible
    young.position.y=sapling.y+(clay.visible?.25:0)
  }
  return {update}
}
