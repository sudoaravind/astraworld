import {Group,Vector3} from '../vendor/three.js'
import {makeBird} from '../bird.js'

// After the wing and neck mixer has run, close the last few millimetres
// between the mandible and a moving prop. The grip is part of Sunbird.glb's
// live beak rig. The world solver also works inside a scaled companion.
export function holdBill(rig,grip){
  if(!grip)return
  const player=rig.player,tip=player.getObjectByName(grip.pointed?'Bill_point':'Bill_grip')
  if(!tip||!player.parent)return
  if(grip.weight){
    const point=player.parent.worldToLocal(new Vector3().copy(grip.point))
    const jaw=player.parent.worldToLocal(tip.getWorldPosition(new Vector3()))
    player.position.addScaledVector(point.sub(jaw),grip.weight)
  }
  if(grip.prop)tip.getWorldPosition(grip.prop.position)
}

// A second armature is necessary: the wing mixer, beak, grasp and eyelids
// must be able to play on different beats from Pip's. Reuse it across rooms.
export function firstBird(low=false){
  let load
  const prepare=()=>load??=makeBird(new Group(),low).then(rig=>{
    rig.paint(['#256166','#e48029','#32425c','#ffcd63','#725b40'])
    return rig
  })
  async function companion(){
    const rig=await prepare()
    const root=new Group()
    root.name='First bird · amber mantle'
    root.add(rig.player)
    const state={x:0,y:0,z:0,ticks:0,heading:0,speed:0,yawSpeed:0,climb:0,bank:0,pitch:0}
    const previous=new Vector3()
    let yaw=0,fresh=true
    function pose({time,dt,perched,speech,blocking}){
      const at=root.parent
      if(!at)return
      const {x,y,z}=at.position
      const d=fresh||dt===0?0:1/dt
      const turn=at.rotation.y-yaw
      const speed=Math.min(12,previous.distanceTo(at.position)*d)
      const climb=Math.max(-2.5,Math.min(2.5,(y-previous.y)*d))
      state.speed=perched?0:speed
      state.climb=climb
      state.yawSpeed=perched?0:Math.min(2,Math.max(-2,-d*Math.atan2(Math.sin(turn),Math.cos(turn))))
      state.bank=perched?0:state.yawSpeed*.29
      state.pitch=perched?0:Math.atan2(climb,5+speed*.5)
      state.ticks=time*60
      rig.update(state,dt,false,{perched,speech,carry:blocking?.grip?'silk':null,callAge:blocking?.callAge??99})
      if(fresh&&perched)rig.update(state,.5,false,{perched,speech})
      holdBill(rig,blocking?.grip)
      previous.set(x,y,z)
      yaw=at.rotation.y
      fresh=false
    }
    // The loader owns the shared skeleton and pigment maps for this session.
    return {root,pose,dispose(){root.removeFromParent()}}
  }
  return {companion,prepare}
}
