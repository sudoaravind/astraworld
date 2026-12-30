import * as T from '../vendor/three.js'
import { makeHuman } from './human.mjs'
import { makeGlbLibrary } from './cast-glb.mjs'

// Replace one entry with a local GLB description or a factory. See CAST.md.
export const registry={
  Mullai: painted,
  Dev: painted,
  Ravi: painted,
  Leela: painted,
  Uma: painted,
  Tara: painted,
  Balu: painted,
  Asha: painted,
  Kayal: painted,
  Ilango: painted,
  Worker1: painted,
  Worker2: painted,
}

export function painted({model},costume){
  const {root,pose,lotus}=makeHuman(model,costume)
  return {
    root,lotus,
    pose({time,action,amount,look,carrying,speech}){
      pose(time,action,amount,look,carrying,speech)
    },
  }
}

function blueRavi(role){
  return painted(role,{
    tunic:true,
    cloth:[0x111863,0x284fea,0x8acfff],
    trim:[0x005475,0x00cee2,0xb9ffed],
    hat:[0x100d67,0x1466ff,0x8df5ff],
    edging:[0x80628f,0xffecbf,0xfffffa],
  })
}

// A quiet, irregular syllable rhythm. The reading clock can advance while
// the scene is held on a frame, and the next line starts again at zero.
function speaking(t){
  if(!(t>0) || !Number.isFinite(t))return 0
  const syllable=.45+.35*Math.sin(t*24)+.2*Math.sin(t*43)
  return Math.min(1,t*12)*syllable*(.73+.27*Math.sin(7*t))
}

export function makeCast({scene,models={},search=globalThis.location?.search}){
  const actors={},cast={},failures=[],loading=[]
  const glb=makeGlbLibrary()
  const demo=new URLSearchParams(search).get('castDemo')==='Ravi'
  function hire(name,index){
    const model=name==='Worker1'?'Asha':name==='Worker2'?'Leela':name
    const size=name==='Worker1'?.94:name==='Worker2'?1.04:1
    const role={name,model}
    const entry=demo && name==='Ravi'?blueRavi:models[name]??registry[name]
    const root=actors[name]=new T.Group()
    root.name=name
    root.scale.setScalar(size)
    scene.add(root)

    // Placement, camera targets and prop state outlive a late model load.
    let rig,count=0,frame
    function flowers(n){
      count=n
      if(rig.lotus)rig.lotus.visible=n>0
      if(rig.second)rig.second.visible=n>1
    }
    function install(next,label){
      if(!next?.root?.isObject3D || next.root.parent || typeof next.pose!=='function')
        throw Error('Expected a fresh Three root and a pose(frame) method')
      if(name==='Ravi' || name==='Kayal'){
        if(!next.lotus?.isObject3D || !next.lotus.parent)throw Error('Missing lotus attachment')
        if(name==='Kayal' && !next.second){
          next.second=next.lotus.clone()
          next.second.position.x*=-1
          next.lotus.parent.add(next.second)
        }
      }
      if(rig)root.remove(rig.root)
      rig=next
      root.add(rig.root)
      root.userData.castModel=label
      flowers(count)
      if(frame)rig.pose(frame)
    }
    function fallback(error){
      const message=error?.message??String(error)
      failures.push({name,message})
      console.warn('Using painted '+name+' — '+message)
      install(painted(role),'painted')
    }
    function pose(time,action,amount,look,carrying,line){
      const dialogue=line?.speaker===name?line:null
      const speech=dialogue && action!=='whistle'?speaking(dialogue.elapsed):0
      frame={time,action,amount,look,carrying,dialogue,speech}
      try{rig.pose(frame)}
      catch(error){fallback(error)}
    }
    // Tara's strokes must stay in phase with the ferry's oar.
    cast[name]={root,size,phase:name==='Tara'?0:index*1.73,gaze:new T.Vector3(),flowers,pose}
    try{
      const custom=typeof entry==='function'
      const next=custom?entry(role):glb(role,entry)
      const label=custom?entry.name||'custom':entry.file
      if(next?.then){
        install(painted(role),'painted')
        loading.push(next.then(rig=>install(rig,label)).catch(fallback))
      }else install(next,label)
    }catch(error){fallback(error)}
  }
  Object.keys(registry).forEach(hire)
  return {actors,cast,failures,ready:Promise.all(loading).then(()=>failures)}
}
