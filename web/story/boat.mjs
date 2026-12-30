import * as T from '../vendor/three.js'
import {ferryLanding} from './journey.mjs'
import {west, north} from '../gardens/plan.mjs'

const {sin, cos, PI, abs} = Math
const turn = 2*PI
const mix = (a,b,t) => a+(b-a)*t
function ease(t,a,b) {
  const s = Math.max(0,Math.min(1,(t-a)/(b-a)))
  return s*s*(3-2*s)
}

const teak=0xa45531, honey=0xea9950, dark=0x41232c, shade=0x202737
const lac=0xb22b28, gold=0xf7b542, cream=0xffe49a, peacock=0x116567

// A single painted mesh per moving part. Separate the top, wet underside
// and two sun exposures even on the small pieces of joinery.
function paint() {
  const position=[], color=[], indices=[], sway=[], ink=new T.Color()
  function face(tint,...points) {
    const base=position.length/3
    for(let i=0;i<points.length;i++){
      const [x,y,z,light=1]=points[i]
      position.push(x,y,z)
      sway.push(points[i][4]||0)
      ink.setHex(Array.isArray(tint)?tint[i]:tint)
      color.push(ink.r*light,ink.g*light,ink.b*light)
      if(i>1) indices.push(base,base+i-1,base+i)
    }
  }
  function plank(x,y,z,w,h,d,top,side=teak) {
    const a=[x-w/2,y,z-d/2], b=[x+w/2,y,z-d/2], c=[x+w/2,y,z+d/2], e=[x-w/2,y,z+d/2]
    const corners=[a,b,c,e]
    face(top,a,b,c,e)
    const low=corners.map(([x,y,z])=>[x,y-h,z,.65])
    face(dark,...low)
    corners.forEach((p,i)=>{
      const j=(i+1)%4
      face([side,side,dark,dark],p,corners[j],low[j],low[i])
    })
  }
  function rod(a,b,r,tint,end=r,sides=7) {
    const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
    const u=new T.Vector3().crossVectors(axis,abs(axis.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
    const v=new T.Vector3().crossVectors(axis,u)
    const start=[],finish=[]
    for(let i=0;i<sides;i++){
      const phi=i*turn/sides
      const n=u.clone().multiplyScalar(cos(phi)).addScaledVector(v,sin(phi))
      const light=.76+.46*n.y-.32*n.x-.23*n.z
      start.push([a[0]+r*n.x,a[1]+r*n.y,a[2]+r*n.z,light])
      finish.push([b[0]+end*n.x,b[1]+end*n.y,b[2]+end*n.z,light])
    }
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides
      face(tint,start[i],start[j],finish[j],finish[i])
    }
    face(tint,...start)
    face(tint,...finish)
  }
  function mesh(name,options={}) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(position,3))
    g.setAttribute('color',new T.Float32BufferAttribute(color,3))
    if(sway.some(Boolean))g.setAttribute('sway',new T.Float32BufferAttribute(sway,1))
    g.setIndex(indices)
    const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false,...options}))
    m.name=name
    return m
  }
  return {face,plank,rod,mesh}
}

const seats=[
  ['Tara',0,-1.85], ['Balu',-.33,-.54], ['Asha',.33,-.54],
  ['Kayal',-.30,.88], ['Ilango',.30,.88]
]

function ferryHull(){
  const {face,rod,plank,mesh}=paint()
  const length=3.55
  const width=t=>.9-.46*t*t-.4*t**4
  const rise=t=>.14*t*t+(.37+.068*t)*t**6
  // Cross section from keel around the lacquered rail and back into the bilge.
  // Keep an actual lip and a dark reveal under the gold rubbing strake.
  const section=[
    [0,-.32,shade],[.62,-.21,0x303139],[.84,.036,0x55232a],[.923,.165,teak],
    [.947,.206,0x81222b],[.972,.268,gold],[.977,.287,peacock],[1,.419,cream],
    [1,.442,lac],[1,.475,dark],[1.035,.48,gold],[1.035,.516,cream],
    [.997,.532,honey],[.902,.522,0x763331],[.895,.47,teak],[.813,.22,0x643237],
    [.744,.045,dark],[0,.038,dark]
  ]
  function sidePoint(side,z,f,y,offset=0,light=1) {
    const t=z/length
    return [side*(f*width(t)+offset),y+rise(t),z,light]
  }
  for(const side of [-1,1]){
    for(let i=0;i<52;i++){
      const a=length*(i/26-1), b=length*((i+1)/26-1)
      const point=(z,j)=>{
        const [f,y]=section[j]
        const light=(j>=11 && j<=13?1.13:j<5?.66:.92)-.1*side+.082*sin(z*5.1+j*.12)+.043*cos(z*14+j)
        return sidePoint(side,z,f,y,0,light)
      }
      for(let j=0;j<section.length-1;j++){
        face(section[j][2],point(a,j),point(b,j),point(b,j+1),point(a,j+1))
      }
    }
    // Tiny paired leaves and bright centres follow the changing flare of the bow.
    function frieze(z,h) { return sidePoint(side,z,.977+.023*h,.287+.132*h,.009) }
    for(let i=-10;i<=10;i++){
      const z=i*.28
      for(const d of [-1,1]){
        face([cream,honey,cream],frieze(z+d*.02,.41),frieze(z+d*.118,.84),frieze(z+d*.071,.17))
      }
      face(gold,frieze(z-.026,.49),frieze(z,.86),frieze(z+.026,.49),frieze(z,.13))
    }
    for(let i=0;i<61;i++){
      const z=2.93*sin(43.25*i), h=.052+.104*(.5+.5*cos(i*8))
      const stroke=(z,h)=>sidePoint(side,z,.84+.64*(h-.036),h,.01)
      face(i%3?honey:0x8c342b,stroke(z-.115,h),stroke(z+.095,h+.009),stroke(z+.041,h-.004))
    }
    for(const z of [-2.15,-1.38,-.62,.17,1.06,1.89,2.42]){
      const w=width(z/length)
      rod([side*w*.69,.07+rise(z/length),z],[side*w*.899,.505+rise(z/length),z],.046,teak)
      for(let i=-1;i<=1;i++){
        const p=z+i*.026
        rod([side*w*.87,.513+rise(p/length),p],[side*w*1.04,.524+rise(p/length),p],.016,i?gold:cream)
      }
    }
  }

  // Shadow at the edge of each sole board and split strokes in the grain.
  for(let i=-4;i<=4;i++){
    const z=2.44-.078*i*i, x=i*.145
    plank(x,.118,0,.141,.053,z*2,[0x995238,0xaa6039,0xbe7140][(i+4)%3])
    for(let k=0;k<13;k++){
      const a=x+.064*cos(k*42+i), b=(z-.23)*sin(k*13.07+i*4)
      face(k%3?0x874535:0xd98a4a,[a,.12,b-.22],[a+.01,.12,b+.04],[a-.004,.12,b+.17])
    }
  }
  for(const z of [-.54,.88]){
    const w=width(z/length)*1.86
    for(const s of [-1,1]){
      plank(s*.53,.36,z,.085,.246,.315,teak,dark)
      plank(0,.386,z+.092*s,w,.066,.177,[honey,0xd38242,teak,0xcd713b])
      for(const x of [-1,1]) rod([x*.642,.386,z+s*.115],[x*.642,.39,z+s*.115],.018,dark)
    }
    plank(0,.388,z,.91,.008,.315,lac)
    for(const s of [-1,1])for(const x of [.375,.394,.43])plank(s*x,.391,z,.011,.006,.316,cream)
  }
  // Raised end-decks. The carved prow curls back into a little landing
  // pad for Pip, high enough to see above the garland from the saddle.
  for(const s of [-1,1]){
    for(let k=0;k<11;k++){
      const a=s*(2.52+.091*k),b=a+.088*s
      const deck=(z,d)=>sidePoint(d,z,.908,.48)
      face([honey,0xc87537,teak,0xc27c44],deck(a,-1),deck(a,1),deck(b,1),deck(b,-1))
    }
    const h=.532+rise(s)
    rod([0,h-.82,s*3.47],[0,h+.048,s*3.57],.073,lac,.099)
    rod([0,h-.04,s*3.55],[0,h+.16,s*3.675],.118,honey,.089)
    rod([0,h+.13,s*3.66],[0,h+.24,s*3.66],.093,lac,.079)
    rod([0,h+.22,s*3.66],[0,h+.27,s*3.62],.082,gold,.106)
    if(s===1)plank(0,h+.28,3.62,.195,.024,.176,cream,gold)
    for(let i=-8;i<=8;i++){
      const t=i/8, z=s*(2.84+.14*t*t)
      const x=t*width(z/length), y=.608+rise(z/length)-.052*cos(t*8)
      rod([x,y-.064,z],[x,y+.036,z],.078,i%4===0?0xd53624:i%2?gold:0xf0801c,.051)
      rod([x,y+.025,z],[x,y+.057,z],.048,i%4===0?0xff8562:cream,.023)
    }
  }
  // A few nested turns of coir laid on the stern.
  let last
  for(let i=0;i<=54;i++){
    const a=turn*i/16, r=.058+i*.0035
    const p=[r*cos(a),.508+rise((-2.78+r*sin(a))/length),-2.78+r*sin(a)]
    if(last)rod(last,p,.022,i%4?0xca883e:gold,.022,5)
    last=p
  }
  return mesh('Tara · teak, lacquer and marigolds')
}

function paddle(broken=false,bladeOnly=false){
  const {rod,face,mesh}=paint()
  // An angled grip lets Tara reach over the rail. The bend carries the
  // blade outboard while her upper hand stays across her shoulder.
  if(!bladeOnly){
    rod([-.194,.33,-.05],[0,0,0],.032,teak,.036)
    rod([-.247,.302,-.05],[-.14,.362,-.05],.031,honey)
    rod([0,0,0],[1.16,-.525,0],.036,honey,.042)
    for(let i=0;i<9;i++){
      const p=j=>[.9+.03*j,-.405-.0137*j,0]
      rod(p(i),p(i+1),.047,i%4===0?gold:lac)
    }
    if(broken){
      for(let i=0;i<4;i++)rod([1.14,-.51,.012*i],[1.18+.055*(i%3),-.555-.012*i,.012*i],.014,cream,.001)
      return mesh('Tara · the sapling stake')
    }
  }
  rod([1.14,-.51,0],[1.54,-1.02,0],.042,teak,.041)
  const edge=[[1.29,-.69,.04],[1.43,-.88,.105],[1.69,-1.21,.144],[1.81,-1.36,.102],[1.85,-1.4,.03]]
  for(const s of [-1,1])for(const d of [-1,1]){
    for(let i=1;i<edge.length;i++){
      const [x,a,r]=edge[i-1],[y,b,q]=edge[i]
      face([honey,teak,0x6d3028,gold],[x+s*.034,a,0],[x,a,r*d],[y,b,q*d],[y+s*.034,b,0])
    }
  }
  return mesh(bladeOnly?'Tara · broken blade':'Tara · steering oar')
}

// At the waterline, irregular curls of foam run aft and dissolve. Keep this
// plane level as the passengers and hull pitch, with a wash under the keel.
function wake(scene){
  const {face,mesh}=paint()
  for(const s of [-1,1]){
    for(let i=0;i<24;i++){
      const a=PI*i/24,b=PI*(i+1)/24
      const edge=(a,r)=>[s*r*1.19*sin(a),0,r*3.65*cos(a)]
      face(0x153638,edge(a,.52),edge(b,.52),edge(b,1),edge(a,1))
    }
  }
  const wash=mesh('Ferry · contact shadow',{transparent:true,depthWrite:false,opacity:.46})
  const lace=paint()
  for(let i=0;i<66;i++)lace.face(i%3?0xfff4cc:0x94f2df,[0,0,0],[0,0,0],[0,0,0],[0,0,0])
  const foam=lace.mesh('Ferry · wake',{transparent:true,depthWrite:false})
  const pos=foam.geometry.attributes.position
  pos.setUsage(T.DynamicDrawUsage)
  foam.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,0,-2),7)
  wash.renderOrder=2
  foam.renderOrder=3
  scene.add(wash,foam)
  return (root,y,time,speed,beached)=>{
    foam.visible=wash.visible=!beached
    if(beached)return
    wash.position.set(root.position.x,y+.017,root.position.z)
    foam.position.copy(wash.position)
    wash.rotation.y=foam.rotation.y=root.rotation.y
    foam.material.opacity=.27+.58*speed
    for(let i=0;i<66;i++){
      const s=i%2?1:-1
      const a=(i*.6180339+time*(.086+.193*speed)*(1+.195*cos(55*i)))%1
      const w=(.021+.049*speed)*sin(PI*a)
      const z=2.81-(6.3+4.45*speed)*a
      const x=.36+.5*(1-Math.exp(-a*13))+a*(.48+speed*1.5)+.128*sin(14*a+i*17)
      const dz=w*(3.5+5.2*cos(i*57)**2), dx=dz*(.15+2.4*Math.exp(-a*14))
      pos.setXYZ(4*i,s*(x-dx),.005,z+dz)
      pos.setXYZ(4*i+1,s*(x+w),.005,z)
      pos.setXYZ(4*i+2,s*(x+dx),.005,z-dz)
      pos.setXYZ(4*i+3,s*(x-w*.5),.005,z)
    }
    pos.needsUpdate=true
  }
}

function crossing(scene){
  const {rod,plank,mesh}=paint()
  const span=31.2
  for(let i=0;i<120;i++){
    const z=span*(i/120-.5)+.15, y=1.148+.034*cos(z*.73)
    plank(.018*sin(i*43),y,z,1.38+.081*sin(i*4.82),.098,.248,[0xad6539,0xd28e49,0xc2793c,0xc8884c][i%4])
    for(const s of [-1,1])plank(s*.51,y+.002,z,.031,.012,.036,dark)
  }
  for(let i=-5;i<=5;i++)for(const s of [-1,1]){
    const z=i*3
    rod([s*.45,-.47,z],[s*.52,1.14,z],.096,teak,.075)
    if(i<5)rod([s*.52,1.034,z],[s*.52,1.034,z+3],.079,teak)
    if(s===1 && i%2===0){
      rod([.587,.69,z],[.6,1.63,z],.065,teak,.053)
      rod([.6,1.44,z],[.6,1.52,z],.065,lac)
      rod([.6,1.52,z],[.6,1.55,z],.066,gold)
      if(i<4)for(let j=0;j<6;j++){
        const p=k=>[.6,1.47-.167*sin(k*PI/6),z+k]
        rod(p(j),p(j+1),.021,honey)
      }
    }
  }
  const path=mesh('Low foot crossing')
  path.position.set(west(711),0,north(696))
  scene.add(path)
  return (step,t)=>{
    const lost=step>15?1:step===15?ease(t,.35,2.84):0
    path.visible=lost<1
    path.position.y=-1.28*lost
    path.rotation.z=lost*.24
  }
}

function landings(scene,sites){
  const {rod,plank,mesh}=paint()
  // The short first run ends alongside this jetty. The last run noses
  // between a pair of mooring posts at Balu's landing, further downstream.
  const x=sites.jetty.x, z=sites.jetty.z+.56
  for(let i=0;i<13;i++){
    const y=1.637-.034*Math.max(0,i-4)
    plank(x,y,z-i*.259,3.49+.06*sin(i*42),.164,.252,[0xc27a44,0xb66339,0xd68c4b][i%3])
    for(const s of [-1,1])plank(x+1.44*s,y+.002,z-i*.259,.031,.012,.037,dark)
  }
  function post(x,z,h){
    rod([x,-.5,z],[x,h,z],.134,teak,.104)
    for(let j=0;j<5;j++)rod([x,h-.23+j*.034,z],[x,h-.196+j*.034,z],.118,j%2?honey:cream)
    rod([x,h-.044,z],[x,h+.061,z],.114,lac,.134)
    rod([x,h+.061,z],[x,h+.113,z],.134,gold,.076)
  }
  for(const s of [-1,1]){
    post(x+1.62*s,z,2.09)
    post(x+1.62*s,z-2.79,1.78)
    post(sites.ferry.x+4+2.18*s,sites.ferry.z-13.53,1.77)
  }
  // High landing between the downstream posts, above the diverted crest.
  for(let i=0;i<12;i++){
    const x=sites.ferry.x+4,z=sites.ferry.z-14.35-i*.245
    plank(x,1.55,z,4.4,.16,.238,[honey,teak,0xc27a44][i%3])
    for(const side of [-1,1])plank(x+side*1.98,1.635,z,.04,.01,.04,dark)
  }
  const dock=mesh('Village · the two landings')
  scene.add(dock)
  return dock
}

function fence(scene,x,z,name){
  const {rod,plank,mesh}=paint()
  for(let i=0;i<10;i++){
    const y=.46+.22*sin(i*7.4)
    rod([i*.46-2.1,-.26,0],[i*.46-2.04,y,.05*sin(i)],.054,i%3?honey:teak,.035)
  }
  plank(0,.09,-.06,4.52,.13,.075,teak)
  plank(-.45,.347,.06,3.21,.079,.078,honey)
  for(const a of [-1.62,1.01])rod([a,-.01,-.12],[a,.43,-.12],.068,lac)
  for(const a of [-1.64,0,1.58]){
    plank(a,.52,0,.32,.22,.37,lac)
    plank(a,.64,0,.1,.03,.38,cream)
  }
  const rails=mesh(name)
  rails.position.set(x,0,z)
  scene.add(rails)
  return rails
}

// Uma's two lines leave a clear flight lane between them. The hanging edge
// moves more than the pinned fold. Borders are woven into the same grid.
function laundry(scene,site,height){
  const {face,rod,mesh}=paint()
  const lines=[[-.28,5.04,4.5],[1.35,-5.96,4.08]]
  const cloths=[0xf1393c,0xff9e16,0xb21859,0x0a9291,0xf34136]
  const hems=[0xffca47,0x883446,0xffbf31,0xffe688,0xffca47]
  for(const [cx,z,h] of lines){
    function cord(x){return [cx+x,h-.37*(1-(x/5.23)**2),z]}
    for(const s of [-1,1]){
      const [x,y]=cord(s*5.23)
      const soil=height(site.x+x,site.z+z)
      rod([x+s*.13,soil-.12,z],[x,y+.24,z],.089,teak,.057)
      for(let j=0;j<4;j++)rod([x,y+.033*j,z],[x,y+.033*(j+1),z],.073,j%2?cream:lac)
      rod([x,y+.24,z],[x,y+.32,z],.082,gold,.031)
    }
    for(let i=0;i<20;i++)rod(cord(-5.23+i*.523),cord(-5.23+(i+1)*.523),.019,honey,.019,5)
    for(let k=0;k<5;k++){
      const dye=(k+(z>0?0:3))%5, w=[1.81,1.47,1.08,1.74,1.75][k]
      const x=(k-2)*2.03, length=[1.92,1.42,2.04,1.56,1.86][dye]
      const hem=[0,.045,.074,.81,.829,.859,.934,.946,.975,1]
      function fabric(i,j){
        const u=i/24,v=hem[j], p=cord(x+w*(u-.5))
        const phase=turn*u*3+k, ripple=.5*sin(phase)+.35*sin(phase*2.02)+.13*sin(phase*3)
        const light=(.85+.29*cos(phase)+.12*cos(phase*2)+.05*cos(u*63))*(1-.26*v)
        return [p[0]+.042*sin(9*u)*v,p[1]-length*v+.028*v*sin(phase),p[2]+.078*ripple+.135*v,light,v]
      }
      for(let i=0;i<24;i++)for(let j=0;j<hem.length-1;j++){
        const border=j===1||j===3||j===6||i===0||i===23
        const c=border?hems[dye]:j===5&&i%3===1?cream:cloths[dye]
        face(c,fabric(i,j),fabric(i+1,j),fabric(i+1,j+1),fabric(i,j+1))
      }
      for(const s of [-1,1]){
        const [px,y]=cord(x+w*.43*s)
        rod([px,y-.065,z-.048],[px,y+.084,z+.02],.026,teak,.021,5)
      }
    }
  }
  const sheets=mesh('Uma · woven borders')
  sheets.position.set(site.x,0,site.z)
  scene.add(sheets)
  return sheets
}

// Use the garden's own dry brush in boat space. Pigment stays on the wood
// through a turn, while the wind rolls along each hanging piece of fabric.
function finish(meshes,strokes){
  const time={value:0}, rain={value:0}
  for(const part of meshes){
    const cloth=!!part.geometry.attributes.sway
    const mat=part.material
    mat.customProgramCacheKey=()=> 'teak-'+cloth+'-'+!!strokes
    mat.onBeforeCompile=shader=>{
      shader.uniforms.seconds=time
      shader.uniforms.storm=rain
      shader.uniforms.strokes={value:strokes}
      shader.vertexShader=`
        varying vec3 local;
        uniform float seconds, storm;
        ${cloth?'attribute float sway;':''}
      `+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        local=position;
        ${cloth?`
          float gust=sin(2.9*seconds-position.x*2.7+position.y*3.);
          float roll=sin(5.2*seconds-position.x*5.+position.y*1.5);
          float wave=sway*(.37+.63*sway)*(.55+.55*storm);
          transformed.z+=wave*(.43+.27*gust+.08*roll);
          transformed.y+=wave*(.18+.12*gust+.04*roll);
          transformed.x-=wave*(.18+.09*roll);
        `:''}
      `)
      shader.fragmentShader=`
        varying vec3 local;
        uniform float storm;
        uniform sampler2D strokes;
      `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        ${strokes?`
          vec3 n=normalize(cross(dFdx(local),dFdy(local)));
          vec3 w=n*n;
          vec2 uv=w.x*local.zy+w.y*local.zx+w.z*local.xy;
          float broad=texture2D(strokes,uv*vec2(.24,.93)).r-.5;
          float fine=texture2D(strokes,uv*vec2(1.27,3.6)).r-.5;
          diffuseColor.rgb*=1.+.55*broad+.3*fine;
        `:''}
        diffuseColor.rgb*=mix(vec3(1.),vec3(.67,.72,.79),storm);
      `)
    }
  }
  return f=>{
    time.value=f.time
    rain.value=f.storm||0
  }
}

function riverRoute(s){
  const at=(p,x=0,z=0)=>new T.Vector3(p.x+x,0,p.z+z)
  const channel=(...points)=>new T.CatmullRomCurve3(points)
  const jetty=at(s.ferry,4,-10.65)
  const pickUp=at(s.landing,ferryLanding.x,ferryLanding.z)
  const firstStop=at(s.jetty,0,2.62)
  const arch=new T.Vector3(west(786.5),0,north(702))
  const sunny=channel(at(s.ferry),at(s.ferry,1.6,7.5),at(s.ferry,-1.3,10.3),
    at(s.ferry,-4.85,6.3),at(s.ferry,-4.65,-7.1),at(s.ferry,-.45,-9.6),
    at(s.ferry,4.25,-6.7),at(s.ferry,4.28,-1.85))
  sunny.closed=true
  const approach=channel(at(s.landing,-6.8,1.7),at(s.landing,1.15,.44),at(s.landing,4.17,-2.87),at(s.landing,3.45,-4.49),pickUp)
  const detour=channel(at(s.landing,-6.8,1.7),at(s.landing,-5.9,.4),at(s.landing,-5.8,-3.3))
  const upstream=channel(at(s.ferry),at(s.ferry,-12,-1),at(s.landing,9,2),at(s.landing,-6.8,1.7))
  const rescue=channel(pickUp,at(s.landing,-4,-5.09),firstStop)
  const collect=channel(firstStop,at(s.ferry,13,-.025),at(arch,6,1.55),arch,at(arch,-6,-1.55),
    at(s.launch,1,5),at(s.launch,-3,.38),at(s.launch))
  const waiting=at(s.ferry,-1.23,.69)
  const launch=channel(at(s.launch),at(s.launch,8.5,1.1),at(arch,-6,-1.55),arch,at(arch,6,1.55),waiting)
  const escape=channel(waiting,at(s.ferry,4,-1.28),at(s.ferry,4.84,-7.8),jetty)
  const dir=new T.Vector3()
  let approachProgress=1
  return (f,t,root)=>{
    const {step,time}=f
    function steer(path,u,speed){
      path.getPointAt(u,root.position)
      path.getTangentAt(u,dir)
      root.rotation.y=Math.atan2(dir.x,dir.z)
      return speed
    }
    function run(path,from,to){
      const u=ease(t,from,to)
      return steer(path,u,Math.sqrt(4*u*(1-u)))
    }
    if(step<15 || step===26 && !f.salvaged && !f.cinematic)return steer(sunny,(time%32)/32,.49)
    if(step===16)return steer(upstream,f.rescueProgress || 0,f.ferrySpeed || 0)
    if(step<16){
      root.position.copy(s.ferry)
      root.rotation.y=1.84
      return .05
    }
    if(step===17 && f.cinematic?.probe>0){
      const u=Math.sin(Math.PI*f.cinematic.probe/2.8)**2
      return steer(detour,u,Math.sqrt(4*u*(1-u)))
    }
    if(step===17){
      if(f.cinematic || t<3.25 && !f.jettyProgress)return run(approach,0,3.25)
      const u=.65*(f.jettyProgress||0)
      return steer(rescue,u,Math.sqrt(u))
    }
    if(step===18){
      if(t<4.5){
        const u=ease(t,0,2.32)
        return steer(rescue,mix(.65,1,u),.75*(1-u))
      }
      // Wait outside the flooded lane for Pip to signal the children’s roof.
      const u=ease(t,5.55,18.3)
      approachProgress=.68*u+.32*(f.rescueProgress || 0)
      return steer(collect,approachProgress,Math.max(Math.sqrt(4*u*(1-u)),f.ferrySpeed || 0))
    }
    if(step===19){
      const u=ease(t,0,5)
      return steer(collect,mix(approachProgress,1,u),(1-approachProgress)*Math.sqrt(4*u*(1-u)))
    }
    if(step===20)return run(launch,.67,10.4)
    if(step===21 || step===22 && t<6)return steer(launch,1,.23)
    if(step===22)return run(escape,6,9.96)
    if(f.cinematic?.id==='crossing')return run(escape,0,5.35)
    steer(escape,1,0)
    if(step>=24)root.position.z-=2.48*(step===24?ease(t,0,8):1)
    return 0
  }
}

export function makeBoat({scene,sites,gardens}){
  const root=new T.Group()
  root.name='Tara’s ferry'
  root.rotation.order='YXZ'
  const hull=ferryHull(), oar=paddle()
  const handle=paddle(true), blade=paddle(false,true)
  handle.name='Tara · broken handle'
  root.add(hull,oar,handle,blade)
  // The striped shaft, planted beside the young trunk after the flood.
  const prop=paddle(true)
  prop.name='Tara · the sapling stake'
  prop.rotation.z=-.89
  prop.position.copy(sites.sapling).add(new T.Vector3(.025,-.13,.022))
  scene.add(prop)
  scene.add(root)
  function marker(name,x,y,z){
    const p=new T.Object3D()
    p.name=name
    p.position.set(x,y,z)
    root.add(p)
    return p
  }
  const bow=marker('Bow perch',0,1.42,3.62)
  const places=seats.map(([name,x,z])=>marker(name,x,.12,z))
  const steer=riverRoute(sites)
  const disturb=wake(scene)
  const submerge=crossing(scene)
  const cloth=laundry(scene,sites.cloth,gardens.height)
  const dock=landings(scene,sites)
  const snag=fence(scene,sites.landing.x-5.55,sites.landing.z-6.9,'The broken fence')
  const drift=fence(scene,sites.launch.x+8,sites.launch.z-5.6,'The closing channel')
  const weather=finish([hull,oar,snag,drift,cloth,dock],gardens.river?.strokes)
  function update(f){
    const {time,step,water}=f
    const t=f.cinematic && f.cinematic.id!=='memory'?f.cinematic.t:f.age
    const speed=steer(f,t,root)
    const p=root.position, level=water(p.x,p.z)
    const ground=gardens.height(p.x,p.z)
    const beached=step>=24 && (step!==26 || f.salvaged || f.cinematic) && ground+.22>level
    const amplitude=beached?0:.023+.025*(f.storm||0)
    p.y=beached?ground+.22:level+amplitude*sin(2.2*time)
    root.rotation.x=amplitude*.39*cos(time*2.2)
    root.rotation.z=amplitude*.7*sin(time*2.9+.7)
    const phase=time*3.1, beat=sin(phase)
    oar.position.set(-.16+.027*beat,1.1-.04*beat,-1.53+.151*beat)
    oar.rotation.set(-.11*beat,-.27*beat,.096+.16*cos(phase),'YXZ')
    prop.visible=!!f.salvaged && (step>24 || step===24 && (f.activity || f.cinematic?.id==='fall' && t>=9.75))
    if(prop.visible){
      const u=step===24 && !f.activity?ease(t,10.15,12.15):1
      // The shaft spans the gap between the children and Mullai before she sets it upright.
      const soil=gardens.height(sites.sapling.x,sites.sapling.z)
      prop.rotation.set(0,mix(-1.45,0,u),mix(.46,-1.06,u),'YXZ')
      prop.position.set(sites.sapling.x+mix(-.4,.025,u),soil+mix(.76,1.21,u),sites.sapling.z+mix(.09,.022,u))
    }
    prop.material=oar.material
    if(f.cinematic?.id==='brace' || step===21 && ['loosen','signal'].includes(f.bank) || step===22 && f.salvaged && t<8){
      const u=f.cinematic?.id==='brace'?ease(t,0,1.5):1
      oar.rotation.set(0,0,-.36*u)
      oar.position.set(-.16,1.1,-1.53)
    }
    if(f.cinematic?.id==='bank' && t<3)oar.rotation.z-=.22*ease(t,.2,2.4)
    const lost=f.salvaged && (step>22 || step===22 && t>=8)
    oar.visible=!beached && !lost
    handle.visible=blade.visible=lost && step===22
    if(handle.visible){
      const u=ease(t,8,10.6)
      handle.material=blade.material=oar.material
      handle.position.set(-.16,1.1,-1.53)
      handle.rotation.z=-.36+.53*ease(t,8,8.6)
      blade.position.set(-.16+2*u,1.1-.18*ease(t,8,8.6),-1.53-4*u)
      blade.rotation.set(0,u*.92,-.36+.5*u)
    }
    root.updateMatrixWorld(true)
    disturb(root,level,time,speed,beached)
    weather(f)
    submerge(step,t)
    snag.visible=step>=16
    drift.visible=step>=19
    const close=step<20?0:step===20?ease(t,1.92,4.72):1
    drift.position.z=sites.launch.z+mix(-5.6,1.14,close)
    drift.rotation.y=mix(-.06,1.32,close)
    snag.rotation.y=.41
    for(const obstacle of [snag,drift]){
      if(!obstacle.visible)continue
      const {x,z}=obstacle.position
      obstacle.position.y=Math.max(gardens.height(x,z),water(x,z))+.042*sin(time*3.1+x)
      obstacle.rotation.x=.41+.14*cos(time*2.2+z)
    }
  }
  return {root,bow,seats:places,update}
}
