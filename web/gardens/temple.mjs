import { lotusCourt } from './plan.mjs'
import { obstacles } from './ground.mjs'

// Keep collision independent of the view (including the overhead map).
// Start streaming on the crossing, well before the carved walls fill the view.
export function lotusLevels(skyline, loadCourt) {
  let close, pending
  let solid=obstacles(skyline)
  function preload(){
    if(!pending){
      pending=loadCourt().then(model=>{
        model.visible=false
        solid=obstacles(model)
        close=model
      }).catch(error=>{
        console.warn('Using the Lotus Court skyline model',error)
      })
    }
    return pending
  }
  function update(position,aerial,fullQuality=false){
    const distance=Math.hypot(position.x-lotusCourt.x,position.z-lotusCourt.z)
    // At native desktop resolution the tower fills hundreds of pixels
    // even from across the island and on the north-up map.
    if(aerial ? fullQuality : distance<(fullQuality?295:225))preload()
    if(close){
      const reach=fullQuality?245:155
      close.visible=aerial ? fullQuality : distance<reach+(close.visible?15:0)
      skyline.visible=!close.visible
    }else return pending
  }
  function blocked(x,y,z,r){
    if(Math.abs(x-lotusCourt.x)>17 || Math.abs(z-lotusCourt.z)>32)return false
    return solid(x,y,z,r)
  }
  return {update,blocked,preload}
}
