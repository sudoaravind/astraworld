import { Mesh } from '../vendor/three.js'
import { court, lotusCourt, scale, north, west } from './plan.mjs'
import { obstacles } from './ground.mjs'
import { loadBrush, finishSurface } from './precinct-paint.mjs'

const E=-Math.PI/2, W=Math.PI/2, S=Math.PI, N=0

// Pillar axes are measured from the centre of the paving. The open side
// of a section faces the court. Its rear wall is 2.49 m behind the aisle.
function layout(){
  const sites=[]
  function add(name,e,s,yaw,k=1){
    sites.push({name,x:lotusCourt.x-e,z:lotusCourt.z-s,yaw,k})
  }
  function wall(a,b,s,count){
    const length=(b-a)/count
    for(let i=0;i<count;i++)add('Wall',a+(i+.5)*length,s,S,length/6.4)
  }
  const side=47.85, rear=-36.16, front=35.84
  const joint=side-3.2
  const start=rear+3.2, end=20.73, pitch=(end-start)/4
  for(const sign of [-1,1]){
    const left=sign<0, inward=left?E:W
    const e=sign*side, outside=sign*(side+2.49)
    add('Turn',e,rear,left?E:S)
    add('Turn',e,front,left?N:W)
    for(let i=0;i<4;i++){
      // The peacock is the first discovery turning north off the bridge.
      const name=left && i===3?'Walk':'Quiet'
      add(name,e,start+(i+.5)*pitch,inward,pitch/14.4)
    }
    // Leave both side arrivals open, including the line through v=505.
    add('Threshold',outside,21.43,inward)
    add('Threshold',outside,29.79,inward)
    add('Wall',outside,31.56,inward,2.18/6.4)

    // Two open-air gardens interrupt the tiled roof behind the sanctuary.
    // Recess the western wall between two rows of mature palm stems.
    const back=rear-2.49
    const garden=left?-37.52:back
    add('Quiet',sign*(joint+32.72)/2,rear,S,(joint-32.72)/14.4)
    add('Quiet',sign*6.625,rear,S,13.25/14.4)
    for(const x of [13.95,32.02])add('Threshold',sign*x,(garden+back)/2,S)
    wall(left?-31.32:14.65,left?-14.65:31.32,garden,3)

    // The south opening has two freestanding terminals and no crosspiece.
    add('Quiet',sign*(joint+29.88)/2,front,N,(joint-29.88)/14.4)
    wall(left?-29.88:18.90,left?-18.90:29.88,front+2.49,2)
    add('Threshold',sign*18.2,front+2.49,S)
  }
  // The doors face the cloisters, clear of the foliage on the temple side.
  for(const [name,u,v,yaw] of [
    ['Crown',1239,349,W],['Vault',1459,349,E],
    ['Lotus',1239,492,W],['Square',1459,492,E],
    // The stairs look along the clear bank. The open side looks into the banyan.
    ['Pool',1178,638,N],
  ])sites.push({name,x:west(u),z:north(v),yaw,k:1})
  return sites
}

const sites=layout()
const walk=sites.find(site=>site.name==='Walk')
// A whole run of tiled bays is visible from the turn at the other end.
// The four smaller crowns read across the court and from the bridge.
function flightRange(name){
  if(name==='Walk'||name==='Quiet'||name==='Turn')return 62
  if(name==='Wall'||name==='Threshold')return 44
  return 49
}
// Start just inside the south end, facing the full length of the aisle.
export const cloisterStart={x:walk.x-.38,y:court+1.54,z:walk.z-7.2*walk.k+.82,heading:0}

// At the northwest bend the edge of the river terrace drops by 12.5 cm.
// Carry the foot of the paving through the bank without raising the terrain.
export function precinctFootings(box){
  for(const {name,x,z,k,yaw} of sites){
    const e=lotusCourt.x-x,s=lotusCourt.z-z
    if(e>-31 || s>-5)continue
    const u=1349+e/scale,v=419+s/scale
    if(name==='Turn')box(u,v,6.39/scale,6.39/scale,court-.18,court+.003,0x49372c)
    if(name==='Quiet'){
      const w=14.4*k/scale, d=5.07/scale
      box(u,v,yaw===E?d:w,yaw===E?w:d,court-.18,court+.003,0x49372c)
    }
  }
}

// Fit only the plain fields to each wall length. Keep the carved centre
// pier full width even on the 2.18 m returns at the bridge openings.
function fitWall(original,k){
  const g=original.clone()
  const p=g.attributes.position
  const pier=.60, half=3.2
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), d=Math.abs(x)-pier
    if(d>0)p.setX(i,Math.sign(x)*(pier+d*(k*half-pier)/(half-pier)))
  }
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}

export async function loadPrecinct(loader){
  const types=new Map()
  for(const {name,k} of sites){
    if(!types.has(name))types.set(name,{name,range:flightRange(name),pitches:new Set(),instances:[]})
    types.get(name).pitches.add(k)
  }
  async function load({name,pitches},suffix){
    const glb=await loader.loadAsync('./models/temple-precinct/'+name+suffix+'.glb')
    const source=glb.scene.children[0]
    const spans=new Map()
    for(const k of pitches){
      const geometry=name==='Wall'?fitWall(source.geometry,k):source.geometry
      const mesh=new Mesh(geometry,source.material)
      mesh.scale.x=name==='Wall'?1:k
      mesh.userData.solid=true
      // Index at the built pitch. The bird and camera keep a spherical
      // collision radius even in a shortened bay.
      spans.set(k,{geometry,solid:obstacles(mesh)})
    }
    return {spans,map:source.material.map}
  }
  await Promise.all([...types.values()].map(async type=>{
    type.far=await load(type,'-far')
  }))
  return function install(group,paint){
    function paintStone(level){
      // The shared paint shader raises this to the device limit in full quality.
      level.map.anisotropy=4
      level.material=paint({PAINTED:1,TEMPLE:1},level.map)
      return level
    }
    for(const type of types.values())paintStone(type.far)
    for(const {name,x,z,yaw,k} of sites){
      const type=types.get(name), {far}=type
      const mesh=new Mesh(far.spans.get(k).geometry,far.material)
      mesh.name='Lotus Court · '+name+' '+(lotusCourt.x-x).toFixed(2)+','+(lotusCourt.z-z).toFixed(2)
      mesh.position.set(x,court,z)
      mesh.rotation.y=yaw
      mesh.userData.design=name
      mesh.scale.x=name==='Wall'?1:k
      group.add(mesh)
      type.instances.push({mesh,k,c:Math.cos(yaw),s:Math.sin(yaw)})
    }

    // Share both levels and their collision data between equal spans.
    // A map toggle changes the drawing but never flight collision.
    let brush
    function request(type){
      if(!type.pending){
        brush??=loadBrush().catch(error=>console.warn('Using baked precinct paint',error))
        type.pending=Promise.all([load(type,''),brush]).then(([level,plate])=>{
          type.near=paintStone(level)
          finishSurface(level.material,plate,type.name==='Turn')
        }).catch(error=>console.warn('Using the '+type.name+' precinct skyline',error))
      }
      return type.pending
    }
    function distance(mesh,p){
      const q=mesh.position
      return Math.hypot(p.x-q.x,p.y-court-2.5,p.z-q.z)
    }
    function preload(p){
      const loads=[]
      for(const type of types.values()){
        if(type.instances.some(({mesh})=>distance(mesh,p)<type.range))loads.push(request(type))
      }
      return Promise.all(loads)
    }
    function update(p,aerial){
      for(const type of types.values()){
        const {near,far,instances,range}=type
        let closest=Infinity
        for(const instance of instances){
          const {mesh,k}=instance
          const d=distance(mesh,p)
          closest=Math.min(d,closest)
          // Preserve the flight choice when the map is briefly opened.
          if(!aerial)instance.detail=!!near && d<range+(instance.detail?7:0)
          const level=!aerial && instance.detail?near:far
          mesh.geometry=level.spans.get(k).geometry
          mesh.material=level.material
        }
        if(!aerial && closest<range+13 && !type.pending)request(type)
        // A full set of close atlases would occupy 371 MiB with mipmaps.
        // Retire a shared atlas only once every instance is out of range.
        if(near && closest>range+21 && !aerial){
          const geometries=new Set()
          for(const {geometry} of near.spans.values())geometries.add(geometry)
          for(const g of geometries)g.dispose()
          near.material.dispose()
          near.map.dispose()
          near.map.image?.close?.()
          type.near=type.pending=null
        }
      }
    }
    function blocked(x,y,z,r=.105){
      if(y<court-r || y>court+7.8+r || Math.abs(x-lotusCourt.x)>52+r ||
         z>lotusCourt.z+40+r || z<lotusCourt.z-73-r)return false
      for(const {near,far,instances} of types.values()){
        for(const {mesh,c,s,k} of instances){
          const dx=x-mesh.position.x, dz=z-mesh.position.z
          if(Math.abs(dx)>8+r || Math.abs(dz)>8+r)continue
          const along=c*dx-s*dz, across=s*dx+c*dz
          // Close the gaps between rafters above the walkable gallery.
          if((mesh.userData.design==='Walk'||mesh.userData.design==='Quiet') &&
             Math.abs(along)<7.2*k+r && Math.abs(across)<2.42+r &&
             Math.abs(y-court-3.45)<r+.08)return true
          if((near||far).spans.get(k).solid(along,y-court,across,r))return true
        }
      }
      return false
    }
    return {preload,update,blocked}
  }
}
