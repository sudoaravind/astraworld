import { obstacles } from './ground.mjs'
import { palaceHall, north, west } from './plan.mjs'
import { loadGrain, palacePaint } from './palace-paint.mjs'

// Distance to the footprint, including the projecting landing. The compound
// is nearly 200 m wide, so the centre alone is a poor guide at either wing.
function distance(x,z) {
  return Math.hypot(Math.max(0,Math.abs(x-palaceHall.x)-100),
    Math.max(0,palaceHall.z-21-z,z-palaceHall.z-59))
}

// Fill the shallow recess under the coping out to the plinth. A bird climbing
// while pressing into the wall can then slide up past the projecting trim.
function perimeter(x,y,z,r) {
  if(y>palaceHall.y+2.716+r)return false
  const dx=Math.abs(x-palaceHall.x), reach=.605+r
  const south=north(251), northWall=north(15), half=west(454)-palaceHall.x
  if(dx>half+reach || z<south-reach || z>northWall+reach)return false
  return dx>half-reach || z>northWall-reach || (z<south+reach && dx>4.2-r)
}

export async function loadPalace(loader) {
  const far=await loader.loadAsync('./models/royal-palace.glb')
  return function installPalace(group,paint) {
    function place(model,name,grain) {
      model.name=name
      model.position.copy(palaceHall)
      model.rotation.y=Math.PI
      // The bays share one baked atlas and linear vertex colour per level.
      let material
      model.traverse(node=>{
        if(!node.isMesh)return
        if(!material){
          const map=node.material.map
          map.anisotropy=4
          material=paint({PAINTED:1,PALACE:1},map)
          if(grain && node.geometry.attributes._craft)palacePaint(material,grain)
        }
        node.material=material
        node.userData.solid=true
      })
      group.add(model)
      return model
    }
    const skyline=place(far.scene,'Royal Palace · skyline')
    let solid=obstacles(skyline), close, pending
    let detailed=false
    function preload(){
      if(!pending){
        pending=Promise.all([loader.loadAsync('./models/royal-palace-close.glb'),loadGrain()]).then(([{scene},grain])=>{
          scene.visible=false
          close=place(scene,'Royal Palace · three courts',grain)
          solid=obstacles(close)
        }).catch(error=>console.warn('Using the Royal Palace skyline model',error))
      }
      return pending
    }
    function update(position,aerial){
      if(!aerial){
        const d=distance(position.x,position.z)
        // The gateway's garlands and layered eaves resolve from the island.
        // Allow 24 m of streaming lead at boost and keep the flight level
        // through a map toggle in the 10 m transition band.
        if(d<110)preload()
        detailed=d<(detailed?96:86)
      }
      if(!close)return pending
      close.visible=!aerial && detailed
      skyline.visible=!close.visible
    }
    function blocked(x,y,z,r=.105){
      // The map and the reflection pass never change the collision mesh.
      return y<=palaceHall.y+14+r && distance(x,z)<=r && (perimeter(x,y,z,r)||solid(x,y,z,r))
    }
    return {preload,update,blocked}
  }
}
