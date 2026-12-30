import { obstacles } from './ground.mjs'
import { west, north } from './plan.mjs'
import { marketPlates, brushMarket } from './market-surface.mjs'

// Both exports measure height from the water under the centre of the quay.
// Shop elevations and individual roof angles are already in the meshes.
export const quay = {x:west(938), y:0, z:north(938)}

export async function loadMarket(loader) {
  const skyline = await loader.loadAsync('./models/river-market.glb')
  return function installMarket(group,paint) {
    function place(model,name) {
      model.name = name
      model.position.copy(quay)
      model.rotation.y = Math.PI
      const map = model.children[0].material.map
      map.anisotropy = 4
      const material = paint({PAINTED:1},map)
      for (const mesh of model.children) {
        mesh.material = material
        mesh.userData.solid = true
      }
      group.add(model)
      return obstacles(model)
    }
    const distant = place(skyline.scene,'River Market · skyline')
    // At the flight camera's 52° vertical field of view a 9 cm cloth hem
    // still covers a pixel at 74 m on an 800 px frame. Keep the longer
    // silhouettes of the hall and quay for another 10 m.
    const sites = skyline.scene.children.map(far=>{
      far.geometry.computeBoundingBox()
      const bounds = far.geometry.boundingBox.clone().applyMatrix4(far.matrixWorld)
      const reach = bounds.max.x-bounds.min.x > 20 ? 84 : 74
      return {far,bounds,reach,near:false}
    })
    let pending, detail
    function preload() {
      if (!pending) {
        const plates=marketPlates().catch(error=>console.warn('Using the original market paint',error))
        pending = loader.loadAsync('./models/river-market-close.glb').then(async ({scene})=>{
          const parts = new Map(scene.children.map(mesh=>[mesh.name,mesh]))
          if (sites.some(({far})=>!parts.has(far.name))) throw Error('Mismatched river market exports')
          const texture = scene.children[0].material.map
          const strokes = await plates
          const solid = place(scene,'River Market · Egret Hall and landing')
          brushMarket(scene,strokes)
          detail = {scene,texture,solid}
          for (const site of sites) {
            site.close = parts.get(site.far.name)
            site.close.visible = false
          }
        }).catch(error=>console.warn('Using the river market skyline model',error))
      }
      return pending
    }
    function update(position,aerial) {
      let nearest = Infinity
      for (const site of sites) {
        const {far,bounds,close,reach} = site
        const d = bounds.distanceToPoint(position)
        nearest = Math.min(nearest,d)
        if (!close) continue
        // Opening the map should not reset a flight's transition distances.
        if (!aerial) site.near = d < reach + (site.near ? 8 : 0)
        close.visible = !aerial && site.near
        far.visible = !close.visible
      }
      // Allow a boosted approach time to decode the atlas. The initial
      // garden spawn is 99.5 m away and only needs the skyline.
      if (!aerial && nearest<96 && !pending) preload()
      // Free the 4K atlas and detailed meshes after leaving the entire reach.
      // Opening the map above the stalls must not unload them.
      if (detail && nearest>110) {
        group.remove(detail.scene)
        detail.scene.children[0].material.dispose()
        detail.texture.dispose()
        detail.texture.image?.close?.()
        for (const site of sites) {
          site.close.geometry.dispose()
          site.close = null
          site.near = false
        }
        detail = pending = null
      }
    }
    function blocked(x,y,z,r) {
      return (detail?.solid ?? distant)(x,y,z,r)
    }
    return {preload,update,blocked}
  }
}
