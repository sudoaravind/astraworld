import * as T from '../vendor/three.js'

const directory=new URL('../models/',import.meta.url)
async function load(url){
  if(!url.href.startsWith(directory.href) || !url.pathname.toLowerCase().endsWith('.glb'))
    throw Error('Use a local .glb under web/models/')
  const response=await fetch(url,{mode:'same-origin',redirect:'error'})
  if(!response.ok)throw Error(url.pathname+' returned HTTP '+response.status)
  const loader=new T.GLTFLoader()
  // Check before the loader follows any links inside the file.
  loader.register(({json})=>{
    for(const item of [...json.buffers??[],...json.images??[]]){
      if(item.uri)throw Error('Embed buffers and images in the GLB')
    }
    return {name:'embeddedCastResources'}
  })
  return loader.parseAsync(await response.arrayBuffer(),'')
}

// Object3D.clone shares the original skeleton. Remap each skin to the bones
// inside this instance, keeping the template's geometry and textures shared.
function instantiate(source){
  const root=source.clone()
  const copies=new Map()
  function pair(node,copy){
    copies.set(node,copy)
    node.children.forEach((child,i)=>pair(child,copy.children[i]))
  }
  pair(source,root)
  for(const [node,copy] of copies){
    if(!node.isSkinnedMesh)continue
    const skeleton=node.skeleton.clone()
    skeleton.bones=node.skeleton.bones.map(bone=>copies.get(bone))
    if(skeleton.bones.includes(undefined))throw Error('Skin has bones outside the scene')
    copy.bind(skeleton,node.bindMatrix)
  }
  return root
}

function animate(root,animations,clips,name,playback){
  const mixer=new T.AnimationMixer(root)
  const byName=new Map(animations.map(clip=>[clip.name.toLowerCase(),clip]))
  const actions=new Map()
  for(const [action,clip] of Object.entries(clips)){
    if(!byName.has(clip.toLowerCase()))throw Error('Missing clip '+clip+' for '+action)
  }
  for(const [action,mode] of Object.entries(playback)){
    if(!['loop','hold','progress'].includes(mode))throw Error('Unknown playback '+mode+' for '+action)
  }
  const find=action=>byName.get((clips[action]??action).toLowerCase())
  const required={Ravi:'wave',Kayal:'salute',Mullai:'offer'}[name]
  if(required && !find(required))throw Error('Map the '+required+' gesture for '+name)
  let active
  return ({action,time,amount,actionTime=time})=>{
    const gesture=find(action) ?? (action==='memory'?find('look'):null)
    const clip=gesture ?? find('idle')
    if(active?.getClip()!==clip){
      active?.stop()
      if(!clip){active=null;return}
      if(!actions.has(clip))actions.set(clip,mixer.clipAction(clip))
      active=actions.get(clip).reset().play()
    }
    if(!active)return
    // A missing gesture falls back to a looping idle, even if the requested
    // pose was held. Flood scenes still sample their absolute story clock.
    const duration=clip.duration, mode=gesture && playback[action]
    if(action==='offer')active.time=Math.min(amount,.999999)*duration
    else if(mode==='progress')active.time=T.MathUtils.clamp(amount,0,1)*duration
    else if(mode==='hold')active.time=Math.min(actionTime,duration)
    else active.time=duration?actionTime%duration:0
    mixer.update(0)
  }
}

export function makeGlbLibrary(){
  const templates=new Map()
  return async function glb({name},{file,clips={},props={},scale=1,yaw=0,offset=[0,0,0],mouth='jawOpen',playback={}}){
    const url=new URL(file,directory)
    if(!templates.has(url.href))templates.set(url.href,load(url))
    const {scene,animations}=await templates.get(url.href)
    const root=instantiate(scene)
    root.scale.multiplyScalar(scale)
    root.rotation.y+=yaw
    root.position.add(new T.Vector3(...offset))
    const mouths=[]
    let hasMesh=false
    root.traverse(node=>{
      if(node.isMesh)hasMesh=true
      const index=node.morphTargetDictionary?.[mouth]
      if(index!=null)mouths.push({weights:node.morphTargetInfluences,index,rest:node.morphTargetInfluences[index]})
    })
    if(!hasMesh)throw Error('No mesh in '+file)
    const sample=animate(root,animations,clips,name,playback)
    function prop(key,defaultName,required){
      const node=root.getObjectByName(props[key]??defaultName)
      if(!node && (required || props[key]))throw Error('Missing '+key+' node in '+file)
      if(node)node.visible=false
      return node
    }
    const lotus=prop('lotus','Lotus',name==='Ravi'||name==='Kayal')
    const second=prop('second','SecondLotus',false)
    const basket=prop('basket','Basket',name==='Mullai')
    const strand=prop('strand','Strand',name==='Mullai')
    function pose(frame){
      sample(frame)
      for(const {weights,index,rest} of mouths)weights[index]=rest+.42*frame.speech
      if(basket)basket.visible=frame.carrying
      if(strand)strand.visible=frame.action==='offer' && frame.amount>.25
    }
    return {root,pose,lotus,second}
  }
}
