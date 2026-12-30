import { Mesh } from '../vendor/three.js'
import { market, west, north, scale } from './plan.mjs'
import { obstacles } from './ground.mjs'
import { loadBrush, addSurfacePaint } from './village-paint.mjs'

// Plinth width, depth and step offset in metres. Each entry faces local +Z.
const bases={
  Lac:[10.56,5.82,0], Rain:[11.83,7.432,0], Sheaf:[13.59,6.878,-1.91],
  Reed:[8.36,5.1,-.72], Indigo:[8.35,5.271,-1.425],
}

// Plan centres and clockwise angles. At the two close bends, set the
// eaves back from the painted lane without lowering the veranda beam.
export const villageSites=[
  ['Lac',597,756,.3], ['Rain',651,761,.4], ['Sheaf',707,785,-.47],
  ['Reed',839,773,-.28,.92], ['Indigo',882,778,-.17], ['Lac',932,796,.32],
  ['Indigo',975,806,.14], ['Lac',638,831,-.16], ['Reed',699,863,.34],
  ['Indigo',754,815,-.27], ['Rain',576,894,.38], ['Sheaf',646,891,.22],
  ['Reed',742,916,-.54],
  // Pair the houses across the field lane and turn the gables at the fork.
  ['Indigo',599,822,3.11,.88], ['Reed',550,856,-1.41,.94],
  ['Indigo',677,834,-2.53,.85], ['Indigo',693,896,-.4,.89],
  ['Lac',737,864,.19,.85], ['Reed',627,782,.22,.85],
  // Opposite sides of the bridge landing, then the court on the east bank.
  ['Lac',803,769,1.08,.87], ['Reed',744,758,.05,.86], ['Rain',994,779,.18,.91],
]

export function doorway([name,u,v,a,k=1],distance) {
  const [,d,entry]=bases[name]
  const x=entry*k/scale, z=(d*.5*k+distance)/scale
  return [u+x*Math.cos(a)-z*Math.sin(a),v+x*Math.sin(a)+z*Math.cos(a)]
}

// Extend the lowest masonry into the slope. The steps project beyond
// the plinth, particularly visible looking upriver from the paddies.
export function villageFootings(box){
  for(const [name,u,v,a,k=1] of villageSites){
    const [w,d]=bases[name], px=k/scale
    box(u,v,(w-.13)*px,(d-.13)*px,0,market+.025,0x805037,a)
    box(...doorway([name,u,v,a,k],.235*k),
        1.69*px,.65*px,0,market+.025,0x945437,a)
  }
}

export async function loadVillage(loader){
  async function model(name,suffix){
    const glb=await loader.loadAsync('./models/south-village/'+name+suffix+'.glb')
    const mesh=glb.scene.children[0]
    mesh.userData.solid=true
    return mesh
  }
  const types={}
  await Promise.all(Object.keys(bases).map(async name=>{
    const far=await model(name,'-far')
    types[name]={far,skyline:obstacles(far)}
  }))
  const designs=Object.values(types)

  return function install(group,paint){
    function pigment(mesh){
      const map=mesh.material.map
      map.anisotropy=4
      return paint({PAINTED:1},map)
    }
    for(const type of designs)type.far.material=pigment(type.far)
    const sites=villageSites.map(([name,u,v,a,k=1])=>{
      const type=types[name], yaw=Math.PI-a
      const mesh=new Mesh(type.far.geometry,type.far.material)
      mesh.name='South village · '+name+' '+u+','+v
      mesh.position.set(west(u),market,north(v))
      mesh.rotation.y=yaw
      mesh.scale.set(k,1,k)
      group.add(mesh)
      mesh.updateMatrixWorld()
      const local=mesh.geometry.boundingBox
      const bounds=local.clone().applyMatrix4(mesh.matrixWorld)
      // At 52° a house six widths away still spans about 180 px on a
      // 1080p frame. Keep even the narrow cottages detailed out to 60 m.
      const reach=Math.max(60,6*k*(local.max.x-local.min.x))
      return {name,mesh,type,k,c:Math.cos(yaw),s:Math.sin(yaw),bounds,reach,near:false}
    })

    // Share one mesh, texture and local collision index per design. Load
    // on approach and retain detailed collision when switching to the map.
    let brush, loadingBrush
    function preload({name,type}){
      if(!type.pending){
        loadingBrush??=loadBrush().then(sheet=>brush=sheet).catch(error=>console.warn('Village brush unavailable',error))
        type.pending=Promise.all([model(name,''),loadingBrush]).then(([mesh])=>{
          const material=pigment(mesh)
          if(mesh.geometry.hasAttribute('_fibre'))addSurfacePaint(material,brush)
          type.close={geometry:mesh.geometry,texture:mesh.material.map,
                      material,solid:obstacles(mesh)}
        }).catch(error=>console.warn('Using the '+name+' skyline model',error))
      }
      return type.pending
    }
    function update(p,aerial){
      for(const type of designs)type.nearestMargin=Infinity
      for(const site of sites){
        const {mesh,type,bounds,reach}=site
        if(!aerial){
          const margin=bounds.distanceToPoint(p)-reach
          type.nearestMargin=Math.min(type.nearestMargin,margin)
          // Start decoding two seconds ahead at boost speed. Keep the
          // flight distance band intact while looking at the map.
          if(margin<20 && !type.pending)preload(site)
          site.near=margin<(site.near?9:0)
        }
        const level=!aerial && site.near && type.close ? type.close : type.far
        mesh.geometry=level.geometry
        mesh.material=level.material
      }
      if(aerial)return
      // Every copy of a design must be well outside the loading band
      // before releasing its shared 2560 or 3072 px atlas.
      for(const type of designs){
        if(!type.close || type.nearestMargin<44)continue
        const {geometry,material,texture}=type.close
        geometry.dispose()
        material.dispose()
        texture.dispose()
        texture.image?.close?.()
        type.pending=type.close=null
      }
      if(loadingBrush && !designs.some(type=>type.pending)){
        brush?.dispose()
        brush=loadingBrush=null
      }
    }
    function blocked(x,y,z,r=.105){
      if(y>market+6.1+r)return false
      for(const {mesh,type,k,c,s} of sites){
        const dx=x-mesh.position.x, dz=z-mesh.position.z
        if(Math.abs(dx)>9+r || Math.abs(dz)>9+r)continue
        const solid=type.close?.solid ?? type.skyline
        if(solid((c*dx-s*dz)/k,y-market,(s*dx+c*dz)/k,r/k))return true
      }
      return false
    }
    function preloadView(p){
      return Promise.all(sites.filter(site=>site.bounds.distanceToPoint(p)<site.reach).map(preload))
    }
    return {update,blocked,preload:preloadView}
  }
}
