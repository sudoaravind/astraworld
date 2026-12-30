import * as T from '../vendor/three.js'
import {bough} from '../gardens/wood.mjs'
import {scale} from '../gardens/plan.mjs'
import {paint, workshop, mix, gold, ink, jade, light, teak} from '../story/landmark-paint.mjs'
import {newBasket} from './home-art.mjs'
import {jasmineBranch} from './river.mjs'

const {PI, sin, cos} = Math
const tau=2*PI, cream=0xffefc6, coral=0xd24c36, moss=0x477d42
const bark=[0x294056,0x392c41,0x523244,0x70403e,0x8e4d39,0xb46b40,0xe49147,0xffcc79]

// Reuse the receiving surface so a soft shadow bends around the bough
// and follows the folds of the cloth. Sample after the birds have moved.
function contact(surface,first,second,third){
  const uniforms={a:{value:new T.Vector3()},b:{value:new T.Vector3()},c:{value:new T.Vector3()}}
  const ink=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world;
      uniform vec3 a,b,c;
      float shade(vec3 p){
        vec3 d=(p-world-vec3(0.,.031,0.))/vec3(.081,.065,.055);
        float s=max(0.,1.-dot(d,d));
        return s*s;
      }
      void main(){
        gl_FragColor=vec4(.033,.013,.05,.59*max(shade(a),max(shade(b),shade(c))));
      }`,
  })
  const shade=new T.Mesh(surface.geometry,ink)
  shade.name=surface.name+' · contact'
  shade.onBeforeRender=()=>{
    const p=first()
    if(p)uniforms.a.value.copy(p)
    else uniforms.a.value.set(0,-100,0)
    uniforms.b.value.copy(second?.()??uniforms.a.value)
    uniforms.c.value.copy(third?.()??uniforms.a.value)
  }
  surface.add(shade)
}

function blade(pen,[x,y,z],a,length,lift,width,bow,color){
  const point=(t,k=0)=>{
    const arc=sin(t*PI), side=arc*width*k
    return [x+length*t*cos(a)-side*sin(a),y+lift*t+arc*bow-Math.abs(side)*.43,
      z+length*t*sin(a)+side*cos(a)]
  }
  const tip=mix(color,cream,.45), shade=mix(color,ink,.44)
  for(let i=0;i<4;i++)for(const k of [-1,1]){
    const u=i/4,v=u+.25
    pen.face([color,tip,k>0?color:shade,shade],point(u),point(v),point(v,k),point(u,k))
  }
}

function blossom(pen,p,a,size){
  for(let i=0;i<5;i++){
    blade(pen,p,a+i*tau/5,.04*size,(.012+.018*cos(i+a))*size,.022*size,.012*size,
      [0xff6286,0xff95aa,0xe73e69][i%3])
  }
  pen.turned(...p,[[0,.01*size,coral],[.014*size,.006*size,light]],6)
}

function branch(pen,site,rose){
  const d=rose?1:-1
  const base=rose?[49.8,4.05,41.1]:[32.4,3.6,42.3]
  const x=base[0]-site.x,y=base[1]-site.y,z=base[2]-site.z
  // Match the garden trunks' fluting and paint. Both feet grip 3 cm
  // below the bird origin, with room for another bird on the same spur.
  const local=([x,y,z])=>[x*scale,y,z*scale]
  const batch={gradient:(colors,...p)=>pen.face(colors,...p.map(local)),face:(c,...p)=>pen.face(c,...p.map(local))}
  const saddle=rose?-.048:-.05
  const path=[[x,y,z],[x*.72,y*.47,z*.6],[x*.54,y*.42,z*.27],[.48*d,-.114,-.094*d],
    [.24*d,saddle,-.024*d],[0,saddle,0],[-.24*d,saddle,.024*d],[-.39*d,-.043,.042*d],[-.58*d,.054,.096*d]]
  bough(batch,path.map(([x,y,z])=>[x/scale,y,z/scale]),[.114,.079,.046,.029,.02,.019,.018,.011,.003],
    10,3,1.6,bark)

  for(const [i,a,h] of [[2,.34,.18],[2,2.3,-.18],[3,-1.57,.17],[3,1.1,-.11],
    [7,1.29,-.09],[8,3.1,.08],[8,-1.6,.06]]){
    // Leave a clear sweep on the river side for the weaver’s wings.
    if(!rose&&i>6)continue
    const start=path[i],theta=d>0?a:PI-a
    const length=.15+pen.rand()*.11
    const at=t=>[start[0]+length*t*cos(theta),start[1]+t*h+.033*sin(PI*t),start[2]+length*t*sin(theta)]
    for(let j=0;j<4;j++){
      const u=(j+1)/4, f=theta+(j%2?1.3:-1.3)
      pen.rod(at(u-.25),at(u),.007-.005*u,teak,5)
      blade(pen,at(u),f,.105,.08*sin(7*j+a),.037,.035,j%2?moss:0x24644f)
      if(j>=2)blossom(pen,at(u),f,1+pen.rand()*.38)
    }
  }
  return pen.finish(rose?'Rose · a branch for two':'Inlet rose · the lower fork',0,site.y)
}

function petals(c,pen,site){
  const flakes=Array.from({length:64},(_,i)=>{
    const hue=[0xff6685,0xff9c95,0xffcbc1,0xe24070][i%4]
    pen.face([coral,hue,cream,hue],[0,0,0],[0,0,0],[0,0,0],[0,0,0])
    return [pen.rand()*5-2.5,pen.rand()*3.4-1.5,pen.rand(),.014+.016*pen.rand()]
  })
  const mesh=pen.finish('Rose · falling petals',0,site.y)
  mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(),6)
  const pts=mesh.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  return time=>{
    mesh.visible=Math.hypot(c.g.x-site.x,c.g.z-site.z)<40
    if(!mesh.visible)return
    for(const [i,[px,pz,phase,size]] of flakes.entries()){
      const t=(time*(.084+.053*phase)+phase)%1, a=t*tau+i
      const r=size*Math.min(1,t*10,(1-t)*9)
      const x=px+.41*cos(a*1.7)-t, y=3.55-5.92*t+.12*sin(a*2),z=pz+.29*cos(a*2.35)
      for(let j=0;j<4;j++){
        const b=a*3+j*PI/2
        pts.setXYZ(i*4+j,x+r*cos(b),y+r*sin(b)*cos(a*4),z+r*sin(b)*sin(a*4))
      }
    }
    pts.needsUpdate=true
  }
}

// A hanging sunbird nest grows down from loops of grass. Leave the
// entrance cut through the lining and outer weave, under a little hood.
function nest(pen,site,name){
  const at=(i,j,extra=0)=>{
    const t=j/16, a=i*tau/24+PI-.38
    const r=.009+.091*sin(PI*t)**.65*(.49+.78*t)+extra
    return [r*sin(a),-.05-.29*t,.91*r*cos(a)]
  }
  for(let i=0;i<24;i+=4){
    const x=(i-10)*.005
    pen.rod([x,-.042,-.02],at(i,3),.003,teak)
    for(let j=0;j<10;j++){
      const p=k=>[x,-.05+.021*sin(k*PI/10),-.1*x-.022*cos(k*PI/10)]
      pen.rod(p(j),p(j+1),.0025,gold,4)
    }
    pen.rod([x,-.05,.022],at(i,3),.003,gold)
    for(let j=3;j<16;j++)if(i!==0 || j<5 || j>=10)pen.rod(at(i,j),at(i,j+1),.0035,j%2?0xd78b39:light,4)
  }
  for(const j of [4,11,14])for(let i=0;i<24;i++)pen.rod(at(i,j),at(i+1,j),.003,gold,4)
  const sling=pen.finish(name+' · straw sling',0,site.y)

  function wrap(woven){
    for(let j=2;j<16;j++)for(let i=0;i<24;i++){
      if(j>=5 && j<10 && (i<2 || i>21))continue
      const raised=(i+j)%2===0
      const p=(i,j)=>at(i,j,woven?.004+.002*cos(i*PI)*cos(j*PI):-.004)
      const base=woven?(raised?0xc38948:0x965131):(raised?0xd7994a:0xc28037)
      const shade=mix(base,ink,.21+.23*pen.rand())
      pen.face([shade,base,mix(base,cream,.38),base],p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1))
      if(woven && raised){
        pen.rod(p(i,j),p(i+1,j+.85),.0017,pen.rand()<.33?0x7f913c:light,4)
      }
    }
    if(!woven)pen.turned(0,-.34,0,[[-.004,.003,ink],[0,.015,teak]],10)
  }
  wrap(false)
  const lining=pen.finish(name+' · soft lining',0,site.y)
  wrap(true)
  for(let i=-2;i<2;i++){
    const lip=at(i,5,.003),edge=at(i+1,5,.003)
    pen.face([moss,0x6b9041,light,gold],lip,edge,at(i+1,5.8,.055),at(i,5.8,.055))
    pen.rod(at(i,10),at(i+1,10),.005,0xda8541)
  }
  for(const d of [-1,1]){
    for(let j=5;j<10;j++)pen.rod(at(2*d,j),at(2*d,j+1),.004,gold)
    for(let j=0;j<5;j++)blade(pen,at(3*d+j,15),j*2.4,.041,-.048-.056*pen.rand(),.006,.008,j%2?gold:moss)
  }
  const cover=pen.finish(name+' · roof and woven coat',0,site.y)
  return (stage,time)=>{
    sling.visible=stage>=1
    lining.visible=stage>=2
    cover.visible=stage>=3
    sling.rotation.z=lining.rotation.z=cover.rotation.z=.027*sin(time*2.2+site.x)+.013*sin(time*3.4)
  }
}

// The small bench is high enough to fly under. Keep its underside open
// and the perch just clear of the folded cloth, even with both wings out.
export function bedContact(site,x,y,z,r=.068,camera=false){
  if(!site)return false
  const dx=Math.abs(x-site.x),dz=Math.abs(z-site.z),h=y-site.y
  if(dx>.545+r||dz>.26+r||h>r+.01)return false
  const pad=camera?r:Math.min(r,.033)
  if(h>-.221-r && h<-.035+pad)return true
  if(x<site.x-.25 && Math.hypot(x-site.x+.366,z-site.z-.017)<.119+r && h>-.123-r)return true
  return h<-.105+r&&Math.abs(dx-.45)<r+.04&&Math.abs(dz-.171)<r+.04
}

export const bowl={x:-.366,y:-.077,z:.017}

function bed(c,pen,site){
  const {box,face,turned,rod}=pen
  for(const x of [-.45,.45])for(const z of [-.171,.171]){
    const floor=c.height(site.x+x,site.z+z)-site.y
    box(x,z,.07,.07,floor-.07,-.106,teak)
    box(x,z,.092,.092,floor-.02,floor+.056,jade)
    box(x,z,.096,.096,-.25,-.228,gold)
  }
  box(0,0,.97,.405,-.212,-.117,jade)
  box(0,0,1.08,.49,-.146,-.076,teak)
  box(0,0,1.09,.496,-.126,-.116,gold)
  for(let i=-6;i<=6;i++){
    const p=(d,y)=>[i*.071+d,y,.204]
    face([cream,gold,coral,gold],p(0,-.15),p(.025,-.18),p(0,-.207),p(-.025,-.18))
  }
  // A red cotton runner with a striped selvedge, folded over the near
  // edge and tucked around a softer pad under the injured bird.
  const fold=(i,j)=>{
    const x=i*.034-.197,z=-.215+j*.042
    const bump=.011*sin(1.8*i+.64*j)
    if(j>=12)return [x,-.098-(j-12)*.109+bump,.258+bump*.4]
    const cushion=Math.min(1,Math.min(i,18-i)/4)*sin(PI*j/11)
    return [x,-.05+bump*(1-cushion)+.02*cushion,z]
  }
  for(let i=0;i<18;i++)for(let j=0;j<13;j++){
    const line=Math.min(i,17-i)
    const hue=line===0 || j===11?gold:line===2 || j===10?cream:coral
    face([hue,mix(hue,ink,.28),hue,mix(hue,light,.17)],fold(i,j),fold(i+1,j),fold(i+1,j+1),fold(i,j+1))
    if(j===12){
      const a=fold(i,13)
      rod(a,[a[0]+.012,a[1]-.031,a[2]+.014],.004,i%2?light:gold,5)
    }
  }
  turned(bowl.x,bowl.y,bowl.z,[[0,.066,ink],[.022,.073,coral],[.064,.115,jade],[.073,.119,gold],
    [.08,.114,cream],[.08,.105,light],[.022,.063,0x81462f]],22)
  const cloth=pen.finish('Sanctuary · painted teak, cotton and brass',0,site.y)
  contact(cloth,()=>c.local.swallow?.position,()=>c.g,()=>c.local.friend)
  turned(bowl.x,bowl.y,bowl.z,[[.061,.086,0x205952],[.069,.096,0x53b1ad]],22)
  for(let i=0;i<8;i++){
    const a=i*.19,p=(u,r)=>[bowl.x+r*cos(u),-.007,bowl.z+r*sin(u)]
    face(cream,p(a,.084),p(a+.18,.084),p(a+.18,.079),p(a,.08))
  }
  pen.finish('Sanctuary · fresh water',0,site.y)
  // A rolled strip of the unbleached cotton, tied off with indigo.
  turned(.352,-.016,-.146,[[-.051,.002,ink],[-.051,.019,teak],[-.052,.023,cream],
    [-.052,.028,light],[-.046,.029,cream],[-.031,.029,light],[-.03,.03,jade],
    [-.026,.03,jade],[-.025,.029,cream],[.02,.029,light],[.021,.03,jade],
    [.025,.03,jade],[.026,.029,light],[.047,.03,cream],[.051,.027,teak]],16,'x')
  box(.35,-.105,.097,.078,-.048,-.043,cream)
  pen.finish('Sanctuary · unwound bandage',0,site.y)
  blade(pen,[-.132,-.032,.118],1.7,.093,.013,.021,.027,moss)
  blossom(pen,[-.132,-.032,.118],1.92,1.1)
  const flower=pen.finish('Sanctuary · a rose left behind',0,site.y)
  return stage=>{
    flower.visible=stage>=3
  }
}

function puff(pen,[x,y,z],r){
  for(let i=0;i<5;i++){
    const a=i*2.4,s=r*(.46+.06*i)
    pen.turned(x+.47*r*cos(a),y+.18*r*i,z+.47*r*sin(a),[[-s,.12*s,0x906455],[-.63*s,.81*s,0xe7be95],
      [0,s,cream],[s*.66,s*.77,0xfffdf4],[s,.18*s,cream]],7)
  }
}

function supplies(c,pen,site,soft){
  const {rand,rod}=pen
  for(let i=0;i<24;i++){
    const a=i*2.4,r=.08+.31*rand(), x=r*sin(a),z=r*cos(a)
    const h=c.height(site.x+x,site.z+z)-site.y
    const root=[x,h-.032,z]
    for(let j=0;j<4;j++)blade(pen,root,a+j*1.52,.12+.16*rand(),.06-.54*h*rand(),
      .021,.037+.077*rand(),j%2?moss:soft?0x8fba42:0xdca53d)
    const rise=Math.min(-h*(.69+.4*rand()),-root[1]-(soft?.079:.103)),bend=.1*rand()
    const at=t=>[x+bend*cos(a)*t*t,root[1]+rise*t,z+bend*sin(a)*t*t]
    for(let j=0;j<3;j++)rod(at(j/3),at((j+1)/3),.007,soft?moss:gold,5)
    if(soft)puff(pen,at(1),.038+.021*rand())
    else for(let j=0;j<7;j++){
      blade(pen,at(.79+.035*j),a+2.4*j,.049,.082,.016,.014,j%2?light:0xf6a638)
    }
  }
  pen.finish(soft?'Bank · white down':'Path · golden straw',0,site.y)
}

// The spoon Pip finds on the inlet is the same one she carries home.
function spoon(pen){
  for(const side of [-1,1]){
    const at=(t,w)=>[(t-.5)*.054,.003*t+.006*w*w,.019*w*side*sin(PI*t)]
    for(let i=0;i<6;i++){
      const a=i/6,b=(i+1)/6
      pen.face([jade,moss,light,0x9fc855],at(a,0),at(b,0),at(b,1),at(a,1))
      pen.rod(at(a,0),at(b,.82),.00039,0xd9dc69,4)
    }
  }
}

function droplet(pen){
  pen.turned(0,0,0,[[0,.005,0x12596a],[.004,.007,0x209dba],[.007,.006,0x5ae1e8],
    [.01,.003,0xe2ffe9],[.0105,.001,0xfffce1]],12)
}

function bundle(c,material){
  // Pip's rig poses after scene.draw. Sample the jaw at render time so
  // the bundle also follows glances, banking and the touchdown crouch.
  const grip=c.pip?.getObjectByName('Bill_grip')
  class Beak extends T.Group {
    updateMatrixWorld(force){
      if(this.visible && grip){
        grip.getWorldPosition(this.position)
        if(c.flags.freeCarry==='water'){
          // She carries the stem with the curled sides facing up.
          this.rotation.set(0,-PI/2-c.g.heading,-.043+.16*c.g.bank,'YXZ')
        }else grip.getWorldQuaternion(this.quaternion)
      }
      super.updateMatrixWorld(force)
    }
  }
  const bill=new Beak()
  c.root.add(bill)
  const pen=workshop(bill,material,{x:0,z:0})
  puff(pen,[.012,.002,0],.012)
  blade(pen,[0,0,0],PI,.027,.006,.007,.006,cream)
  const down=pen.finish('Pip · a tuft of down')
  for(const k of [-1,1]){
    pen.rod([0,0,0],[.049*k,.005*k,0],.0012,gold)
    blade(pen,[0,0,0],k>0?0:PI,.053,.005,.004,.008,0xdca53d)
  }
  for(let j=0;j<6;j++)blade(pen,[.026+.0039*j,.003,0],0,.013,j%2?.009:-.006,.003,.002,light)
  const straw=pen.finish('Pip · a strand of gold')
  spoon(pen)
  const water=pen.finish('Pip · a leaf of water',.027)
  droplet(pen)
  const dew=pen.finish('Pip · a drop',.0468,.0026)
  const empty=water.clone()
  empty.name='Sanctuary · the empty leaf'
  c.root.add(empty)
  const mat=c.local.spots.mat
  return (carry,flags)=>{
    const t=c.local.offering?c.local.sipTime:0
    const release=t>=1.46
    empty.visible=release||!!flags.freeWater
    if(empty.visible){
      const k=release?Math.min(1,(t-1.46)/.231):1
      empty.position.set(mat.x+.093+.006*k,mat.y+.002-.031*k*k,mat.z+.074*k)
      empty.rotation.set(.16*sin(PI*k),-PI-.91*k,-.043+.081*k,'YXZ')
    }
    dew.scale.setScalar(1-T.MathUtils.smoothstep(t,.938,1.124))
    dew.visible=carry==='water'&&!release
    bill.visible=!!carry && !c.hidePip
    down.visible=carry==='down'
    straw.visible=carry==='straw'
    water.visible=carry==='water'&&!release
    if(!grip && bill.visible){
      const {pitch=0,heading=0,bank=0}=c.g
      bill.rotation.set(c.perched?0:-.85*pitch,-heading,c.perched?0:bank,'YXZ')
      bill.position.set(0,c.perched?.005:.018,.03).applyQuaternion(bill.quaternion).add(c.g)
      if(carry==='water'){
        if(c.grip)bill.position.lerp(c.grip.point,c.grip.weight)
        bill.rotation.set(0,-PI/2-heading,-.043+.16*bank,'YXZ')
      }
    }
  }
}

export function makeGarden(c,spots){
  newBasket(c)
  const pip=()=>c.g, friend=()=>c.local.friend
  contact(c.root.getObjectByName('Window · lotus basket'),friend,pip)
  const material=paint(c.gardens)
  const pen=site=>workshop(c.root,material,site)
  const {branch:rose,fork,mat,straw,down}=spots
  if(!c.branch)jasmineBranch(c)
  const drift=petals(c,pen(rose),rose)
  if(c.id===21)return {update:(_,carry,time)=>drift(time)}
  contact(branch(pen(fork),fork,false),pip,friend)
  const first=nest(pen(rose),rose,'Rose')
  const second=nest(pen(fork),fork,'Inlet')
  const patient=bed(c,pen(mat),mat)
  const stalks=paint(c.gardens,c.g)
  supplies(c,workshop(c.root,stalks,straw),straw,false)
  supplies(c,workshop(c.root,stalks,down),down,true)
  const bill=bundle(c,material)
  const pool=pen(spots.pool)
  spoon(pool)
  droplet(pool)
  const leaf=pool.finish('Inlet · a curled leaf',-.42,.015,.54)
  function update(flags,carry,time){
    drift(time)
    first(flags.freeRose,time)
    second(flags.freeInlet,time)
    patient(flags.freeCare)
    leaf.visible=carry!=='water'&&!flags.freeCare
    leaf.position.y=.014+.003*sin(time*3)
    leaf.rotation.y=.4+.28*sin(time*1.8)
    bill(carry,flags)
  }
  update(c.flags,'',c.time)
  return {update,leaf}
}
