import {GLTFLoader,DoubleSide,MeshBasicMaterial} from '../vendor/three.js'

const locations={
  workshop:[1,2,3,4,5,14,21,22],
  cavern:[16,17,18,19,20],
}

// The art is static and shared across shots. Moving doors, actors and
// collision shapes belong to the scene, so rebuilding a set can't move them.
export async function prepareSets(options,painted){
  const sets=new Map()
  const loader=new GLTFLoader()
  await Promise.all(Object.keys(locations).map(async name=>{
    try{
      const url=new URL('../models/sets/'+name+'.glb',import.meta.url)
      const response=await fetch(url,{cache:'no-cache'})
      if(!response.ok)throw Error('Could not load '+name)
      const {scene}=await loader.parseAsync(await response.arrayBuffer(),'')
      const ink=new MeshBasicMaterial({vertexColors:true,toneMapped:false,side:DoubleSide})
      // The workshop joins the valley after its pigment setup. The indoor
      // pass registers its own materials whenever a room is mounted.
      if(name==='workshop' && painted){
        ink.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',
            'gl_FragColor = sRGBTransferOETF(gl_FragColor);')
        }
      }
      scene.traverse(part=>{
        if(!part.isMesh)return
        // The old end cap painted daylight across the navigable arch.
        if(/^Beyond[ _]the[ _]roots/.test(part.name))part.visible=false
        if(!part.geometry.hasAttribute('color'))throw Error('Missing vertex paint on '+part.name)
        part.material.dispose()
        part.material=ink
      })
      scene.name='Set · '+name
      sets.set(name,scene)
    }catch(error){
      if(options.has('capture'))throw error
      console.warn('Using the base scenery for '+name,error)
    }
  }))
  return (space,c,copy=false)=>{
    const name=Object.keys(locations).find(key=>locations[key].includes(c.id))
    const set=copy?sets.get(name)?.clone(true):sets.get(name)
    if(!set)return
    if(name==='workshop')set.position.copy(c.sites.basket)
    set.traverse(object=>{
      const mark=/^S(\d+)_/.exec(object.name)
      if(mark)object.visible=Number(mark[1])===c.id
    })
    space.add(set)
    return set
  }
}
