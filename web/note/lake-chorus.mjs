import {onWater} from '../wildlife/wash.mjs'
import * as T from '../vendor/three.js'
import {treeFrog} from '../wildlife/tree-frog.mjs'
import {frogSeat,pool} from './lake-bank.mjs'

const {sin,cos,PI,atan2,hypot,max}=Math
const {smoothstep,clamp}=T.MathUtils

export function ripple(parent){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{fade:{value:0}},
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float fade;
      varying vec2 p;
      void main(){
        float r=length(p),w=sin(12.*p.x+3.*p.y);
        float ring=1.-smoothstep(.008,.043,abs(r-.87+.009*w));
        ring+=.55*(1.-smoothstep(.006,.034,abs(r-.6-.018*w)));
        gl_FragColor=vec4(.92,.98,.8,ring*fade*(.63+.3*w));
      }`,
  })
  const wake=new T.Mesh(new T.PlaneGeometry(2,2),material)
  wake.rotation.x=-PI/2
  parent.add(wake)
  return (x,z,r,fade)=>{
    wake.visible=fade>0
    wake.position.set(x,.014,z)
    wake.scale.setScalar(r)
    material.uniforms.fade.value=fade
  }
}

// One singer leaves the ledge. It dives, paddles around under the
// surface and springs back. A short second hop settles it on the rim.
export const landing={x:.315,z:.353}
function leap(body,seat,age,height,splash){
  const returning=age>.268
  const seconds=returning?.384:.373
  const u=clamp(returning?(age-.574)/seconds:1+age/seconds,0,1)
  const wet=returning?1-u:u
  const turn=clamp((age-1.18)/.206,0,1)
  const above=4*u*(1-u),skip=4*turn*(1-turn)
  const direction=atan2(landing.x,landing.z)
  const turnInWater=smoothstep(age,.037,.517)
  const yaw=1.3+(direction-1.3)*smoothstep(age,-.421,-.227)-PI*turnInWater+
    (PI+1.3-direction)*smoothstep(turn,0,1)
  body.position.x+=landing.x*wet-.029*skip
  body.position.z+=landing.z*wet+.023*skip
  body.position.y+=4.9*seconds*seconds*u*(1-u)+(.003-height)*wet+.051*skip
    -.026*smoothstep(age,.02,.13)*(1-smoothstep(age,.381,.569))
  const pitch=(u-.46)*1.46*above+(turn-.5)*skip*.36
  const kick=smoothstep(u,.017,.23)*(1-smoothstep(u,.633,.949))
  const wake=age<.574?age:age-.574
  splash(seat.x+landing.x,seat.z+landing.z,.041+.343*max(wake,0),wake<0?0:max(0,1-1.91*wake))
  return {yaw,pitch,kick}
}

// Story and free flight share the same residents of this shelf. Story
// alone records the encounter and cues the third singer for a close-up.
export function lakeChorus(parent,rock){
  const root=new T.Group()
  root.name='Frogs · three voices'
  root.visible=false
  parent.add(root)
  const singers=Array.from({length:3},(_,i)=>{
    const f=treeFrog(root,i)
    f.body.scale.setScalar(i===2?.84:1.24)
    return {...f,seat:frogSeat(i)}
  })
  onWater(root)
  const splash=ripple(root)
  const feet=rock.material.uniforms.feet.value
  let start,last,hummed
  function reset(){
    root.visible=false
    for(const foot of feet)foot.y=4
    start=-Infinity
    last=2
    hummed=false
  }
  reset()
  function call(time){
    if(time-start<2.718)return
    start=time
    last=-1
    return true
  }
  function draw(player,time,beat,sound,framed=false){
    const distance=hypot(player.x-pool.x,player.z-pool.z)
    if(distance>=14&&time-start>=3&&!framed){
      if(root.visible)reset()
      return
    }
    root.visible=true
    for(const [i,{body,perform,seat}] of singers.entries()){
      const age=time-start-[.42,.74,1.32][i]
      const clear=i===2?smoothstep(beat,.51,.73)*(1-smoothstep(beat,.76,.95)):0
      const sing=clear+(i===2?0:smoothstep(age,-.16,.04)*(1-smoothstep(age,.05,.22)))
      const h=seat.y+body.scale.x*.031
      body.position.set(seat.x,h,seat.z)
      const facing=atan2(player.x-seat.x,player.z-seat.z)
      const turn=atan2(sin(facing-1.12),cos(facing-1.12))
      const action=i===2&&age<1.39?leap(body,seat,age,h,splash):null
      if(i===2&&!action)splash(0,0,0,0)
      body.rotation.set(seat.pitch+(action?.pitch??0),action?.yaw??1.12+.18*(i-1),seat.roll,'ZXY')
      feet[i].copy(body.position).sub(rock.position)
      const listen=(i===2?0:-.61*smoothstep(beat,.48,.84))+.216*turn
      perform(time,sing,listen,action?.kick??0)
      if(clear>.43&&!hummed){sound('croak',body.position,'treble');hummed=true}
      if(age<0||last>=i)continue
      last=i
      sound(i===2?'water':'croak',body.position,i===1?'treble':'bass')
    }
  }
  return {call,draw,reset}
}
