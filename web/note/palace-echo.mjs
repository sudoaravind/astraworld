import * as T from '../vendor/three.js'
import {gold,teak,light,ink,mix} from '../story/landmark-paint.mjs'
import {p,take,ease} from './palace-shots.mjs'

const {cos,sin,PI,min,max,abs}=Math
const tau=2*PI
const verdigris=0x34847a,red=0xaf4130
// A brass floor vent between the columns, and its sister on the last
// submerged stair of the lotus tank. The king's gallery is between them.
export const lotus=p(-10.61,2.864,92.341)
export const mouth=p(-9.36,.193,115.393)
export const lip=p(-9.198,.142,115.694)
export const turn=p(-10.949,3.568,99.32)
export const aisle=p(-8.822,3.43,104.307)
export const stair=p(-8.818,2.82,110.8)

// Ribbed lotus castings frame rings of saw cuts. The open slit under
// each petal stays visible with the camera flat against the stone.
export function medallion(pen,r=1){
  const {face,turned,rod}=pen
  turned(0,0,0,[[0,.981*r,teak],[.021*r,1*r,gold],[.039*r,.911*r,light],
    [.021*r,.86*r,teak],[.027*r,.825*r,verdigris],[.026*r,.788*r,0x101c26]],72)
  for(let i=0;i<16;i++){
    const a=tau*i/16
    const pt=(u,w,h=0)=>{
      const radius=(.081+.799*u)*r,y=(.038+h+.037*sin(u*PI))*r
      const side=.181*radius*w*sin(PI*u)**.74
      return [radius*cos(a)+side*sin(a),y,radius*sin(a)-side*cos(a)]
    }
    for(let j=0;j<6;j++)for(const k of [-1,1]){
      const t=j/6,u=(j+1)/6
      const base=k>0?mix(verdigris,gold,.29+.71*u):mix(teak,red,.49)
      face([mix(base,ink,.28),base,light,gold],pt(t,k),pt(u,k),pt(u,0,.032),pt(t,0,.032))
      face([teak,ink,base,base],pt(t,k,-.026),pt(u,k,-.026),pt(u,k),pt(t,k))
    }
    const side=a+PI/16
    const bolt=(q,h)=>[q*r*cos(side),h*r,q*r*sin(side)]
    rod(bolt(.13,.056),bolt(.83,.052),.008*r,verdigris,5)
    turned(.941*r*cos(a),.032*r,.941*r*sin(a),[[0,.029*r,teak],[.023*r,.022*r,light]],6)
  }
  turned(0,0,0,[[.01*r,.153*r,teak],[.059*r,.126*r,gold],[.096*r,.089*r,light],[.11*r,.02*r,red]],18)
}

// Back pressure forces water through the bottom of the grille, then
// a second pulse runs over the step. Keep the leading edge irregular
// and let the petals slide on the same wave.
function outflow(parent){
  const sheet=new T.Mesh(new T.PlaneGeometry(1,1,26,41),new T.ShaderMaterial({
    uniforms:{age:{value:0},rise:{value:0}},
    side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float age,rise;
      varying vec2 q;
      varying float height;
      void main(){
        float u=uv.y,x=uv.x*2.-1.;
        q=vec2(x,u);
        float body=1.-x*x;
        float tremble=sin(13.*x+.86*sin(age*13.)+u*9.)+.73*cos(23.*x-11.*u-age*16.);
        float flight=1.-smoothstep(.0,.28,u);
        float jet=.073*body*(.46+.68*rise)+.006*tremble;
        float fall=smoothstep(.65,.79,u+.018*tremble);
        height=.074+.009*body+.004*tremble+jet*flight-.088*fall;
        vec3 p=vec3(x*(.073+u*.33),height, .017+u*.751+.006*tremble);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 q;
      varying float height;
      uniform float age,rise;
      void main(){
        float u=q.y,x=q.x;
        float s=age*9.;
        float lanes=sin(44.*x+4.*u-.4*s)+.51*sin(81.*x+sin(26.*u-s));
        float d=u+.026*lanes+.189*x*x;
        float cap=mix(.041,1.065,rise);
        float edge=1.-smoothstep(cap-.047,cap,d);
        float threads=smoothstep(.44,1.42,lanes)*(.6+.34*cos(58.*u-s*2.3+7.*x));
        float cusp=smoothstep(.951,.999,cos(48.*d-s*1.91+.36*lanes));
        float foam=smoothstep(cap-.071,cap,d);
        float glint=threads*.51+.34*cusp+.56*foam;
        vec3 jade=mix(vec3(.058,.26,.315),vec3(.25,.62,.64),clamp((height-.071)*8.,0.,1.));
        vec3 c=mix(jade,vec3(.95,.929,.751),glint);
        float a=clamp(.42+glint,0.,1.)*edge*(1.-smoothstep(.87,1.,abs(x)));
        gl_FragColor=vec4(c,a);
      }`,
  }))
  sheet.name='Rain well · backwash'
  sheet.position.set(mouth.x,0,mouth.z)
  parent.add(sheet)
  return (t,rise)=>{
    sheet.visible=rise>.001
    sheet.material.uniforms.age.value=t
    sheet.material.uniforms.rise.value=rise
  }
}

function floatingPetals(pen){
  const point=(t,d)=>[.009*d*sin(PI*t)**.61,.0029*(t*t+d*d)-.0017*sin(t*PI),.028*(t-.5)]
  for(let i=0;i<7;i++)for(const d of [-1,1]){
    const u=i/7,v=(i+1)/7
    pen.face([0xffde94,0xffefcb,0xffffed,0xfffcf0],point(u,0),point(v,0),point(v,d),point(u,d))
  }
  const flower=pen.finish('Fallen jasmine')
  const all=new T.InstancedMesh(flower.geometry,flower.material,41)
  all.name=flower.name
  all.frustumCulled=false
  flower.parent.add(all)
  flower.removeFromParent()
  const mesh=new T.Object3D()
  const points=Array.from({length:all.count},(_,i)=>({phase:pen.rand(),a:i*2.4,small:i>=26,r:pen.rand()}))
  return (t,pulse,surge)=>{
    for(let i=0;i<points.length;i++){
      const {phase,a,small,r}=points[i]
      const k=max(0,pulse*(.95-phase*.37)+surge*.81)
      const twirl=t*(1.18+phase)+a
      if(small){
        const slide=ease(surge,.12+phase*.19,.769+r*.21)
        const spread=(r-.5)*(.224+.405*slide)
        const z=115.467+.146*phase+.019*sin(twirl)+.617*slide
        const fall=ease(z,115.893,116.023)
        const lift=ease(surge,.02,.33)
        mesh.position.set(mouth.x+spread+.011*cos(twirl),.072+.004*r+.014*lift-.075*fall,z)
        mesh.rotation.set(.147*cos(twirl)-fall*(1-fall)*3.7,a+slide*4.48+.32*sin(twirl),.213*k)
      }else{
        const radius=.179+r*.474+.074*k*cos(twirl)
        mesh.position.set(lotus.x+cos(a)*radius,lotus.y+.044+.017*r+.194*k*r,
          lotus.z+sin(a)*radius)
        mesh.rotation.set(.202*cos(twirl)+k*4.46,a+.44*sin(twirl)+k*3.44,.19+k*.82)
      }
      mesh.scale.setScalar((small?.81:1.14)+.25*r)
      mesh.updateMatrix()
      all.setMatrixAt(i,mesh.matrix)
    }
    all.instanceMatrix.needsUpdate=true
  }
}

// Jasmine petals gather near the edge of the vent. A pulse from
// the channel lifts the palest ones, then scatters them back on the floor.
export function passages(c,pen){
  medallion(pen,.479)
  pen.finish('Palace · floor lotus',lotus.x,lotus.y-.018,lotus.z)
  medallion(pen,.112)
  const plate=pen.finish('Palace · water lotus',mouth.x,mouth.y,mouth.z)
  plate.rotation.x=PI/2
  const run=outflow(c.root),petals=floatingPetals(pen)
  const ripples=new T.Mesh(new T.PlaneGeometry(1.04,1.12),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{age:{value:0},pulse:{value:0}},
    vertexShader:`varying vec2 q;
      void main(){
        q=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 q;
      uniform float age,pulse;
      void main(){
        float d=length(q+vec2(.0,.27))+.009*sin(57.*q.x+age*3.);
        float surge=.24+.76*pulse;
        float comb=smoothstep(.74,.98,cos(67.*d-age*13.));
        gl_FragColor=vec4(.84,.91,.63,comb*surge*(1.-smoothstep(.16,.51,d)));
      }`,
  }))
  ripples.rotation.x=-PI/2
  ripples.position.set(mouth.x,.011,116.05)
  c.root.add(ripples)
  return (t,pulse,surge)=>{
    const excited=pulse||surge
    ripples.material.uniforms.age.value=t
    ripples.material.uniforms.pulse.value=excited
    run(t,surge)
    petals(t,pulse,surge)
  }
}

export const lotusView=take(p(-10.013,3.128,91.739),p(-10.53,2.908,92.239),41,
  p(-10.21,3.041,91.991),p(-10.595,2.93,92.299),42)
export const underStep=take(p(-9.348,.225,116.238),p(-9.295,.174,115.483),34,
  p(-9.661,.232,116.049),p(-9.25,.153,115.538),34)
export const listenClose=take(p(-9.285,.171,115.865),p(-9.222,.146,115.662),33,
  p(-9.323,.169,115.789),p(-9.21,.148,115.686),36)

// Repeated calls are never required to solve the route. A patient hover
// lets the low answer arrive too. Leave enough time to hear the copy
// from the swing before the genuine third note comes back through stone.
export function startPhrase(c,from){
  const s=c.local
  if(c.t<s.repeat)return false
  c.sound('pair',c.g,'Pip')
  s.soundAt=c.t+.81
  s.replyAt=c.t+1.61
  s.from=from
  s.repeat=c.t+2.76
  return true
}
export function phrase(c,parakeet){
  const s=c.local
  if(s.soundAt&&c.t>=s.soundAt){
    s.soundAt=0
    s.call=c.time
    c.sound('imitate',parakeet)
  }
  if(s.replyAt&&c.t>=s.replyAt){
    c.sound('last',s.from,'First bird')
    s.replyAt=0
    s.pulse=c.time
    c.marker=s.from
    s.indicate=c.t+3.6
    return true
  }
  if(c.t>s.indicate&&!s.bearing)c.marker=null
  return false
}
export function flutter(c){
  return max(0,1-abs(c.time-(c.local.pulse??-4)-.32)/.51)
}
