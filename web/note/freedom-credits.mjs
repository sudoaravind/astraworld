import * as T from '../vendor/three.js'
import {CatmullRomCurve3,Vector3} from '../vendor/three.js'
import {hold} from './direction.mjs'
import {otherSeat} from './freedom-release.mjs'
import {bearing,between,ease,offset,shot} from './freedom-flight.mjs'

const {sin,cos,atan2,PI,min}=Math
const titles=[['A S T R A   W O R L D','The Third Note']]

// A single transparent leaf in front of the lens. Keep the stage live
// behind it, including falling petals, shadows and the birds' breathing.
function lettering(c) {
  if(typeof document==='undefined')return ()=>{}
  const sheet=document.createElement('canvas')
  sheet.width=1536
  sheet.height=384
  const pen=sheet.getContext('2d')
  const map=new T.CanvasTexture(sheet)
  const paint=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,depthTest:false,toneMapped:false})
  const leaf=new T.Mesh(new T.PlaneGeometry(1,1),paint)
  leaf.name='The Third Note · end titles'
  leaf.renderOrder=500
  c.root.add(leaf)
  let last
  return (view,opacity)=>{
    const index=0
    if(index!==last){
      last=index
      const [credit,name]=titles[index]
      pen.clearRect(0,0,1536,384)
      pen.save()
      pen.translate(768,192)
      pen.scale(1,.27)
      const ink=pen.createRadialGradient(0,0,50,0,0,746)
      ink.addColorStop(0,'rgba(4,20,26,.78)')
      ink.addColorStop(.57,'rgba(5,19,25,.55)')
      ink.addColorStop(1,'rgba(5,19,25,0)')
      pen.fillStyle=ink
      pen.fillRect(-768,-746,1536,1492)
      pen.restore()
      pen.textAlign='center'
      pen.shadowColor='#102530'
      pen.shadowBlur=12
      pen.shadowOffsetY=3
      pen.fillStyle='#ffc563'
      pen.font='600 39px Georgia, serif'
      pen.fillText(credit,768,123,1080)
      pen.fillStyle='#ffedc5'
      pen.font='italic 121px Georgia, serif'
      pen.fillText(name,768,254,1200)
      pen.fillStyle='#f7bb52'
      for(const x of [741,768,795]){
        pen.beginPath()
        pen.ellipse(x,308,x===768?7:4,x===768?12:7,Math.PI/4,0,Math.PI*2)
        pen.fill()
      }
      map.needsUpdate=true
    }
    const {eye,target,fov}=view
    const depth=.45, height=2*depth*Math.tan(fov*Math.PI/360)
    const width=height*Math.min(.98,1.12*c.camera.aspect)
    leaf.position.copy(eye).lerp(target,depth/leaf.position.distanceTo(target))
    leaf.lookAt(eye.x,eye.y,eye.z)
    leaf.translateY(.282*height)
    leaf.scale.set(width,width/4,1)
    paint.opacity=opacity
  }
}

const duration=5.38
export function skyPath(spot,perch){
  const route=spot.window===perch?[
    perch,offset(perch,.053,.079,.117),offset(perch,.149,.521,.578),
    offset(perch,.659,.908,1.373),offset(perch,1.016,1.171,2.844)
  ]:[perch,offset(perch,.042,.051,.116),offset(perch,.264,.311,.806),offset(perch,.164,.688,1.73)]
  route.push(...[[51.31,6.545,44.779],[50.581,6.728,47.079],[48.036,6.891,50.15],
    [43.199,7.379,53.38],[36.025,7.667,55.49],[30.29,7.867,55.391]].map(a=>new Vector3(...a)))
  return new CatmullRomCurve3(route.map(q=>new Vector3().copy(q)))
}

export function free(c,fly){
  const l=c.local
  const home=l.perch,b=otherSeat(l)
  const path=skyPath(l.spots,home)
  c.shot=null
  c.prompt('')
  c.silentCall=c.lock=true
  c.variant=l.perch===l.spots.window?'window':'branch'
  const end=()=>{
    if(fly){
      const q=path.getPointAt(1),v=path.getTangentAt(1)
      const heading=atan2(-v.x,v.z)
      c.spawn(q,q.clone().add(v))
      c.g.speed=6.51
      c.relay={fly:true,friend:offset(q,-.156,.06,-.179),heading}
    }else c.relay={fly:false,friend:b,window:l.perch===l.spots.window}
    c.next()
  }
  if(!fly)return end()
  const title=lettering(c)
  l.phase='flying'
  c.sound('wing')
  const turn=(a,b,t)=>a+t*atan2(sin(b-a),cos(b-a))
  l.outgoing=()=>{
    const t=min(1,c.elapsed/duration)
    const u=(t**1.91)*(.71+.29*ease(t/.25))
    const k=ease(t/.183)
    const s=ease(t/.419)
    const q=path.getPointAt(u),v=path.getTangentAt(u)
    const r=path.getPointAt(Math.max(0,u-.0034))
    const yaw=turn(-bearing(home,b),atan2(-v.x,v.z),k)
    c.perched=t<.032
    Object.assign(c.g,{x:q.x,y:q.y,z:q.z,heading:yaw,chase:yaw,pitch:v.y*k,bank:-.43*sin(PI*2*u),speed:6.51*k})
    const side=offset(r,-.173*ramp(t)*v.z,.047,.173*ramp(t)*v.x)
    const h=between(b,side,ease((t-.061)/.161))
    h.y+=.086*sin(PI*ease((t-.063)/.179))
    l.friend=h
    const bird=c.bird('Royal',h,turn(bearing(b,home),-yaw,ease((t-.047)/.19)),t<.078,1.08)
    bird.rotation.z=.317*sin(5*PI*u)
    const aim=between(q,h,.478)
    const back=.441+s*.156
    const angle=1.91*(1-ease(t/.337))
    const az=angle+atan2(v.x,v.z)*s
    const view=shot(aim,-back*sin(az),.053-.061*ease((t-.189)/.39),-back*cos(az),47)
    view.focus=0
    title(view,ease((t-.302)/.152)*(1-ease((t-.796)/.173)))
    return view
  }
  c.say([hold(duration,()=>l.view)],end)
}

const ramp=t=>.83+.17*sin(PI*t)
