import * as T from '../vendor/three.js'
import {whiteWater} from './river-race.mjs'
import {wetted,waterline} from './waterline.mjs'
import {workshop,mix} from '../story/landmark-paint.mjs'

const {sin,cos,PI,max,min}=Math
const origin=new T.Vector3(17.61,0,55.24)
export const snagTime=11.72
export const floodStart={x:52.8,y:.91,z:51.56}
export const ferryLog={x:origin.x,y:.62,z:origin.z}
const {smoothstep}=T.MathUtils
const bark=0x643d2d,heart=0xe7a963

// A broken limb caught on the ferry's mooring rope. Two clear runs are
// visible from upstream, one close to the quay and one under the trees.
// The bow and fork move with the current. Their collision follows the wood.
export function driftwood(c){
  const pen=workshop(c.root,wetted(c.gardens),origin)
  const flood=whiteWater(c)
  const pressure=waterline(c.root,3.6,5.7,true)
  const {face,rod,rand,finish}=pen
  const cuts=[],tie=new T.Vector3(.62,.061,1.49)

  function timber(curve,radius,tip,slices,split=false){
    const path=new T.CatmullRomCurve3(curve.map(v=>new T.Vector3(...v)))
    const frames=path.computeFrenetFrames(slices,false)
    const n=split?23:10
    let last,lastCentre
    const stripe=Array.from({length:n},()=>rand())
    for(let i=0;i<=slices;i++){
      const u=i/slices,r=radius+(tip-radius)*u
      const centre=path.getPointAt(u)
      if(i&&r>.032)cuts.push([lastCentre,centre,r+.012])
      const ring=[]
      for(let j=0;j<n;j++){
        const a=2*PI*j/n+.09*sin(u*6)
        const grain=.937+.048*cos(a*6+u)+.124*stripe[j]
        const v=centre.clone().addScaledVector(frames.normals[i],cos(a)*r*grain)
          .addScaledVector(frames.binormals[i],sin(a)*r*grain)
        if(split&&i===0)v.addScaledVector(frames.tangents[0],-.18*stripe[j]**2)
        const tone=(v.y-centre.y)/r
        let tint=mix(0x292134,bark,.42+.39*tone+.15*stripe[j])
        tint=mix(tint,i===0&&split?heart:0xb57942,Math.max(0,tone)*(.19+.47*stripe[j]))
        if(i>1&&tone>.33&&sin(i*.86+a)>.58)tint=mix(tint,0x729a38,.29)
        ring.push({p:v.toArray(),tint})
      }
      for(let j=0;j<n;j++){
        const k=(j+1)%n,a=ring[j],b=ring[k]
        if(!last||i===slices)face([heart,i===0?0xbb733e:bark,0x94492a],centre.toArray(),a.p,b.p)
        if(last)face([last[j].tint,last[k].tint,b.tint,a.tint],last[j].p,last[k].p,b.p,a.p)
      }
      last=ring
      lastCentre=centre
    }
  }

  timber([[.864,.343,-1.462],[.477,.136,-.886],[-.042,.21,-.056],
    [.056,.036,.751],[.544,.113,1.34],[.702,.06,1.531]],.184,.253,26,true)
  timber([[.068,.194,-.233],[-.781,.468,-.627],[-1.219,.468,-1.21],[-1.951,.093,-1.372]],.132,.046,14)
  timber([[.074,.036,.726],[-1,.113,.927],[-1.693,.363,.672],[-2.704,.162,.43]],.125,.02,16)
  timber([[.039,.21,-.06],[-.056,.641,.129],[-.161,.933,.363],[-.664,1.301,.311]],.106,.023,13)
  timber([[-.108,.863,.242],[.408,1.02,-.116],[.565,1.304,-.262]],.046,.014,8)

  for(const [dx,dy,dz] of [[-.513,1.19,.322],[.443,1.121,-.2],[-2.314,.26,.418],
    [-1.559,.357,.666],[-1.203,.436,-1.162],[-1.844,.186,-1.453]]){
    for(let j=0;j<8;j++){
      const a=2.4*j,d=.242+.375*rand()
      const [x,y,z]=[dx+d*cos(a),dy+.282*(rand()-.53),dz+.58*d*sin(a)]
      rod([dx,dy,dz],[x,y,z],.012,bark)
      for(let i=0;i<10;i++){
        const angle=a+i*1.816,side=rand()*.36+.12
        const low=rand()>.24?0x155646:0x854026
        const high=low===0x155646?(i%3?0x79a936:0x478c37):0xd48023
        const mid=mix(low,high,.61)
        const start=(i%4)*.193
        const tip=(u,w)=>[x+(dx-x)*start+u*side*cos(angle)+w*sin(angle),
          y+(dy-y)*start+side*(.39*sin(PI*u)-.69*u*u)+.41*w,
          z+(dz-z)*start+u*side*sin(angle)-w*cos(angle)]
        for(const sign of [-1,1])for(let k=0;k<4;k++){
          const f=k/4,b=(k+1)/4
          const edge=t=>tip(t,sign*.23*side*sin(PI*t))
          face([mid,sign<0?low:mid,sign<0?mid:high,high],tip(f,0),edge(f),edge(b),tip(b,0))
        }
      }
    }
  }
  const branch=finish('Tamarind · fresh break',0,0)
  const peg=new T.Vector3(19,.348,59.78)
  const line=new T.CatmullRomCurve3([tie,new T.Vector3(.89,-.33,2.03),new T.Vector3(.96,-1.04,2.77),
    new T.Vector3(1.24,-.73,3.68),peg.clone().sub(origin)])
  const cord=line.getSpacedPoints(28)
  for(let i=1;i<cord.length;i++)rod(cord[i-1].toArray(),cord[i].toArray(),.023,0xb48d5a,7)
  const painter=finish('Ferry · snagged painter')
  // The loose end drifts until it catches on a lower fork. Sink only
  // that end of the rope. The bolt at the landing never moves.
  const knots=painter.geometry.attributes.position,rest=knots.array.slice()
  let lastTension

  // Thin broken crescents form on the upstream side, pulling foam and
  // flowers through the open water. Both lanes remain legible in rain.
  const trace=new T.BufferGeometry(),n=92
  const xyz=new T.BufferAttribute(new Float32Array(n*12),3)
  const pigment=new T.BufferAttribute(new Float32Array(n*12),3)
  const faces=[]
  const dots=[]
  for(let j=0;j<n;j++){
    const v=j*4
    faces.push(v,v+1,v+2,v,v+2,v+3)
    const flower=j%9===3
    for(let k=0;k<4;k++){
      const d=.78+rand()*.22
      pigment.setXYZ(v+k,flower?1:.63*d,flower?.73:.93*d,flower?.22:.87*d)
    }
    dots.push([rand()*12,rand(),.74+rand()*.42,.064+rand()*.113,flower])
  }
  trace.setAttribute('position',xyz)
  trace.setAttribute('color',pigment)
  trace.setIndex(faces)
  const stream=new T.Mesh(trace,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.832,
    vertexColors:true,depthWrite:false,toneMapped:false}))
  stream.name='Quick water on both banks'
  stream.frustumCulled=false
  c.root.add(stream)

  const test=new T.Vector3(),along=new T.Vector3(),toPoint=new T.Vector3()
  function blocked(x,y,z,r=.092){
    if(y>1.69+r||Math.abs(x-branch.position.x)>3.2+r||Math.abs(z-branch.position.z)>3.2+r)return false
    test.set(x,y,z).sub(branch.position).applyAxisAngle(forward,-branch.rotation.z).applyAxisAngle(up,-branch.rotation.y)
    for(const [a,b,width] of cuts){
      along.subVectors(b,a)
      toPoint.subVectors(test,a)
      const u=max(0,min(1,toPoint.dot(along)/along.lengthSq()))
      if(toPoint.addScaledVector(along,-u).lengthSq()<(width+r)**2)return true
    }
    return false
  }
  const up=new T.Vector3(0,1,0),forward=new T.Vector3(0,0,1)
  function update(t,run=60){
    const toGo=max(snagTime-run,0)
    const swing=min(1,toGo/3.31)
    // ~3.6 m/s until the rope comes taut. The fork keeps turning a
    // little after it hits, then the current holds it against the line.
    const free=toGo-min(1,toGo/.48)*.239
    const slack=smoothstep(toGo,.02,.607)
    if(slack!==lastTension){
      for(let k=0;k<knots.count;k++){
        const fall=smoothstep(4.46-rest[3*k+2],.66,2.813)*slack
        knots.setXYZ(k,rest[3*k]-.285*fall,rest[3*k+1]-.416*fall,rest[3*k+2]+1.424*fall)
      }
      knots.needsUpdate=true
      lastTension=slack
    }
    const impact=max(0,run-snagTime),jerk=Math.exp(-impact*2.69)*sin(impact*9.91)
    branch.rotation.y=.047*sin(t*1.73)+.077*cos(.96*t)+free*.123+.236*jerk
    branch.position.copy(origin).add(tie).sub(test.copy(tie).applyAxisAngle(up,branch.rotation.y))
    branch.position.x+=free*3.46-.097*jerk
    branch.position.z-=swing*(.93+.282*free)
    branch.position.y+=-.142+.035*sin(t*2.66)+.014*sin(t*6.81)-.071*jerk
    flood(branch.position,t,.45+.55*smoothstep(run,0,5.06))
    pressure(branch.position,branch.rotation.y,t,.419+.27*swing)
    branch.rotation.z=.023*cos(t*2.46)+.057*jerk+.038*swing*sin(t*3.39)
    for(let i=0;i<n;i++){
      const [start,q,rate,d,flower]=dots[i]
      const u=(start+t*rate*1.73)%12
      const k=4*i
      const x=branch.position.x+4.85-u
      const width=.52+1.32*q+1.57*Math.exp(-((u-5.21)**2)/13)
      const z=branch.position.z+.18+(i%2?1:-1)*width+.063*sin(t*4.9+start)
      const y=.037+.017*cos(t*3.63+start)
      const w=(flower?.041:.018)*min(1,u,12-u)
      const length=flower?w:d
      xyz.setXYZ(k,x-length,y,z)
      xyz.setXYZ(k+1,x,y+.009,z+w)
      xyz.setXYZ(k+2,x+length,y+.004,z+.011)
      xyz.setXYZ(k+3,x-.006,y+.012,z-w)
    }
    xyz.needsUpdate=true
  }
  update(0)
  return {blocked,update,at:branch.position}
}
