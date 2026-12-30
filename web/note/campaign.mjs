import {Game} from '../loop.mjs'
import {aim,distance,rest,perchBelow} from '../story/flight.mjs'

export const saveKey='astra.third-note.v1'
export const lastScene=22

export function readSave(storage) {
  let data
  try { data=JSON.parse(storage?.getItem(saveKey)) } catch {}
  const id=Number.isInteger(data?.id) && data.id>=1 && data.id<=lastScene ? data.id : 1
  const record=x=>x && typeof x==='object' && !Array.isArray(x) ? x : {}
  return {id,flags:record(data?.flags),starts:record(data?.starts),auto:data?.auto!==false,muted:!!data?.muted}
}

// This clock is shared by gameplay and offline capture. A conversation holds
// movement, but the actors, weather and current shot keep their own time.
function conversation(c,reset) {
  const queue=[]
  let index=0
  function show() {
    c.elapsed=0
    const item=queue[0]
    if(!item){c.line=null;return}
    const [speaker,text,shot,answer,delay]=item.lines[index]
    c.line={speaker,text,shot,answer,delay,index,sequence:item.sequence,seconds:speaker==='Intertitle'?3.8:Math.max(2.65,.94+text.length/15.5)}
  }
  c.say=(lines,done)=>{
    if(!lines.length){done?.();return}
    // Changed dialogue or a different decision falls back to live direction
    // until that exact exchange has been recorded.
    const sequence=JSON.stringify([c.variant??'',...lines.map(([speaker,text])=>[speaker,text])])
    queue.push({lines,done,sequence})
    if(queue.length===1){
      reset()
      show()
    }
  }
  return skip=>{
    if(!queue.length)return
    if(!skip && ++index<queue[0].lines.length)return show()
    const {done}=queue.shift()
    index=0
    show()
    reset()
    done?.()
  }
}

export function makeCampaign({scenes,storage,mount,reset=()=>{},outdoors,sites,gardens,camera}) {
  const data=readSave(storage)
  const titles=Array.from({length:lastScene},(_,i)=>scenes[i+1].title)
  let c,scene,stage,advance,transition=false,paused=false,replaying=false
  let volatile=!storage, replayDone=false
  const ui={titles}
  const world={
    height(x,z){
      return Math.max(scene.interior?0:outdoors.height(x,z),scene.height?.(c,x,z)??0)
    },
    blocked(x,y,z,r,camera=false){
      return !!(scene.blocked?.(c,x,y,z,r,camera) || !scene.interior && outdoors.blocked(x,y,z,r))
    }
  }
  function save(){
    if(!volatile)try{storage.setItem(saveKey,JSON.stringify(data))}catch{volatile=true}
  }
  const clone=value=>JSON.parse(JSON.stringify(value))
  function enter(id,fresh=true) {
    reset()
    const prior=c
    const transitionCues=transition&&!fresh ? prior.cues : []
    const next=scenes[id]
    if(!fresh && !!scene?.interior!==!!next.interior)fresh=true
    stage?.dispose()
    scene=next
    transition=replayDone=false
    const g=fresh?new Game(world):prior.g
    const flags=replaying?clone(data.starts[id]??{}):data.flags
    if(!replaying){
      data.id=id
      data.starts[id]??=clone(flags)
      save()
    }
    Object.assign(ui,{id,title:scene.title,toast:'',main:'',alt:'',extra:'',hint:'',progress:null})
    let until=0
    c={
      id,fresh,flags,sites,gardens,camera,g,local:{},t:0,time:0,dt:0,elapsed:0,
      line:null,cues:transitionCues,perched:!fresh && prior.perched,storm:0,callAge:999,lock:false,
      height:world.height,distance:p=>distance(g,p),
      spawn(p,look,perched=false){
        rest(g,p)
        g.chase=g.heading=look?aim(p,look):0
        c.perched=perched
        reset()
      },
      hint(text){ui.hint=text||''},
      toast(text){ui.toast=text;until=c.time+3.2},
      prompt(main,alt,extra){ui.main=main||'';ui.alt=alt||'';ui.extra=extra||''},
      progress(value){ui.progress=value},
      save(){if(!replaying)save()},
      next(){if(id<lastScene)transition=true},
    }
    advance=conversation(c,reset)
    stage=mount(c,!!scene.interior)
    stage.notifications=()=>{if(c.time>=until)ui.toast=''}
    scene.setup?.(c)
    if(volatile && !replaying)c.toast('Progress can only be kept while this page stays open.')
  }
  function send(key,n) {
    switch(key){
      case 'resume':
        if(replayDone)return send('continue')
        paused=false;reset();return
      case 'pause':
        paused=true;reset();return
      case 'mute':data.muted=!data.muted;save();return
      case 'auto':data.auto=!data.auto;save();return
      case 'restart':paused=false;return enter(c.id)
      case 'replay':
        if(!Number.isInteger(n)||n<1||n>data.id)return
        replaying=true;paused=false;return enter(n)
      case 'continue':
        if(!replaying)return
        replaying=false;paused=false;return enter(data.id)
    }
    if(paused||transition)return
    if(c.line){
      if(c.line.answer && key==='call'){
        const delay=c.line.delay
        advance(false)
        if(!c.line && delay)c.answerAt=c.time+delay
        if(!c.line && !c.answerAt)send('call')
        return
      }
      if(key==='advance'||key==='main'||key==='skip')advance(key==='skip')
      return
    }
    if(!['main','alt','call','land'].includes(key) && !(key==='extra' && ui.extra))return
    if(key==='call' && c.silentCall)return
    c.answerAt=null
    if(key==='call')c.callAge=0
    const handled=scene.action?.(c,key)
    if(key==='call'&&!c.cues.some(cue=>['call','pair','last','whisper'].includes(cue.name)))c.sound('call')
    if(key==='land'&&!handled&&!c.lock&&!transition&&!c.line){
      if(c.perched){c.perched=false;c.sound('wing');return}
      const p=perchBelow(c.g,world,scene.interior?()=>-1:outdoors.water)
      if(!p)c.toast('Come closer to a clear surface to perch.')
      else c.spawn(p,{x:c.g.x-Math.sin(c.g.heading),z:c.g.z+Math.cos(c.g.heading)},true)
    }
  }
  function tick(seconds,input){
    if(transition&&!paused&&!c.line){
      if(replaying){transition=false;replayDone=true;paused=true;reset()}
      else enter(c.id+1,false)
    }
    const dt=c.dt=paused?0:Math.min(.1,Math.max(0,seconds))
    if(dt){
      c.time+=dt
      c.callAge+=dt
      if(c.answerAt && c.time>=c.answerAt)send('call')
      if(c.line){
        c.elapsed+=dt
        if(data.auto&&c.elapsed>=c.line.seconds)advance(false)
      }else if(!transition){
        c.t+=dt
        scene.before?.(c,dt,input)
        if(!c.lock&&!c.line){
          if(input.lift||input.thrust||input.turn)c.perched=false
          if(!c.perched)c.g.frame(dt,input)
        }
        scene.update?.(c,dt,input)
      }
    }
    if(!paused){
      scene.draw?.(c,dt)
      stage.update(dt)
    }
    stage.notifications()
    return Object.assign(ui,{line:c.line,paused,auto:data.auto,muted:data.muted,perched:c.perched,
      age:c.time,unlocked:data.id,locked:!!c.lock,turnOnly:!!c.turnOnly,
      silentCall:!!c.silentCall,callLabel:c.callLabel,replayDone,replaying})
  }
  enter(data.id)
  return {tick,send,world,get current(){return c},get stage(){return stage},
    get paused(){return paused},get replaying(){return replaying},get transitioning(){return transition}}
}
