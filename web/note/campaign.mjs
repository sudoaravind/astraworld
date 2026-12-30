import {people} from './people.mjs'
import {Game} from '../loop.mjs'
import {aim,distance,rest,perchBelow} from '../story/flight.mjs'

export const saveKey='astra.third-note.v1'
export const lastScene=22

export function readSave(storage) {
  let data
  try { data=JSON.parse(storage?.getItem(saveKey)) } catch {}
  const id=Number.isInteger(data?.id) && data.id>=1 && data.id<=lastScene ? data.id : 1
  const record=x=>x && typeof x==='object' && !Array.isArray(x) ? x : {}
  const flags=record(data?.flags),starts=record(data?.starts)
  // Older crossings wrote a yes/no answer over a distance. Recover the
  // best valid pass from chapter snapshots, including on a replay.
  let longest=0
  for(const state of [flags,...Object.values(starts)]){
    const history=record(state),value=history.riverSkim
    if(Number.isFinite(value)&&value>=5)longest=Math.max(longest,value)
    else{
      if(typeof value==='boolean')history.skimmedCrossing??=value
      delete history.riverSkim
    }
  }
  if(longest)flags.riverSkim=longest
  return {id,flags,starts,auto:data?.auto!==false,muted:!!data?.muted}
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
    const [speaker,text,shot,answer,delay,hold]=item.lines[index]
    c.line={speaker,text,shot,answer,delay,index,sequence:item.sequence,seconds:hold??(speaker==='Intertitle'?3.85:Math.max(2.12,.84+text.length/16.8))}
  }
  c.say=(lines,done)=>{
    if(!lines.length){done?.();return}
    // Changed dialogue or a different decision falls back to live direction
    // until that exact exchange has been recorded.
    const sequence=JSON.stringify(['garden-3/'+(c.variant??''),...lines.map(([speaker,text,,,,hold])=>hold?[speaker,text,hold]:[speaker,text])])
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
  let volatile=!storage, replayDone=false, activity=0, returnSite
  const ui={titles}
  const world={
    get maxStep(){return scene.interior?.06:undefined},
    height(x,z){
      if(c?.visit?.inside)return outdoors.height(x,z)
      return Math.max(scene.interior?0:outdoors.height(x,z),scene.height?.(c,x,z)??0)
    },
    blocked(x,y,z,r,camera=false){
      if(c?.visit?.inside)return outdoors.blocked(x,y,z,r,camera)
      if(c?.nearPerson?.(x,y,z,r,camera))return true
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
    const arrival=transition&&!fresh?prior.relay:null
    const next=scenes[id]
    if(!fresh && !!scene?.interior!==!!next.interior)fresh=true
    stage?.dispose()
    scene=next
    transition=replayDone=false
    const g=fresh?new Game(world):prior.g
    const flags=replaying?clone(data.starts[id]??{}):data.flags
    // Race records belong to the player. Carry later personal bests into
    // an earlier chapter without copying future narrative decisions.
    if(replaying)for(const key of ['inletRace','highRace','stormFlight','riverSkim']){
      if(data.flags[key])flags[key]=clone(data.flags[key])
    }
    if(!replaying){
      data.id=id
      data.starts[id]??=clone(flags)
      save()
    }
    Object.assign(ui,{id,title:scene.title,toast:'',main:'',alt:'',extra:'',hint:'',progress:null})
    let until=0
    c={
      id,fresh,flags,sites,gardens,camera,g,arrival,local:{},activity:activity===id,t:0,time:0,excursion:0,dt:0,elapsed:0,
      line:null,cues:transitionCues,perched:!fresh && prior.perched,storm:0,callAge:999,lock:false,
      height:world.height,blocked:world.blocked,distance:p=>distance(g,p),
      spawn(p,look,perched=false){
        rest(g,p)
        g.fold=g.stroke=g.braking=0
        g.creep=g.soaring=g.flare=false
        g.chase=g.heading=look?aim(p,look):0
        c.perched=perched
        reset()
      },
      hint(text){ui.hint=text||''},
      toast(text){ui.toast=text;until=c.time+3.2},
      prompt(main,alt,extra){ui.main=main||'';ui.alt=alt||'';ui.extra=extra||''},
      progress(value){ui.progress=value},
      save(){if(!replaying)save()},
      raceResult(key,record){
        if(!['inletRace','highRace','stormFlight'].includes(key)||!(record.time>0))return
        if(data.flags[key]?.time<=record.time)return
        data.flags[key]=flags[key]=record
        save()
      },
      longestSkim(distance){
        if(!Number.isFinite(distance)||distance<5||distance<=(data.flags.riverSkim??0))return
        data.flags.riverSkim=flags.riverSkim=distance
        save()
      },
      retry(){send('restart')},
      revisit(target){
        if(id!==lastScene||replaying||![4,11].includes(target))return
        returnSite={x:g.x,y:g.y,z:g.z,heading:g.heading,perched:c.perched}
        activity=target
        send('replay',target)
      },
      next(to=id+1){
        if(id<lastScene&&(to===id+1||id===10&&to===14))transition=to
      },
    }
    advance=conversation(c,reset)
    stage=mount(c,!!scene.interior)
    if(c.actor)c.nearPerson=people(c)
    stage.notifications=()=>{if(c.time>=until)ui.toast=''}
    scene.setup?.(c)
    if(returnSite&&!replaying&&id===lastScene){
      const {x,y,z,heading,perched}=returnSite
      c.spawn({x,y,z},{x:x-Math.sin(heading),z:z+Math.cos(heading)},perched)
      returnSite=null
    }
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
        activity=0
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
    const handled=c.visit?.inside?c.visit.action(c,key):scene.action?.(c,key)
    if(key==='call'&&!c.cues.some(cue=>['call','pair','last','whisper'].includes(cue.name)))c.sound('call')
    if(key==='land'&&!handled&&!c.lock&&!transition&&!c.line){
      if(c.perched){c.perched=false;c.sound('wing');return}
      const p=perchBelow(c.g,world,scene.interior?()=>-1:outdoors.water)
      if(!p)c.toast('Come closer to a clear surface to perch.')
      else c.spawn(p,{x:c.g.x-Math.sin(c.g.heading),z:c.g.z+Math.cos(c.g.heading)},true)
    }
  }
  // A detour is reversible. Freeze the current scene's clock, bearings,
  // actors and prompts while the player explores the lower channels.
  function visit(dt,input){
    if(c.visit.inside){
      if(input.thrust||input.lift||input.turn||input.boost)c.perched=false
      if(!c.perched&&!c.visit.held)c.g.frame(dt,{...input,manual:true})
      if(c.visit.cross(c.g)){
        Object.assign(ui,c.returnTo.ui)
        Object.assign(c,c.returnTo.marks)
        c.returnTo=null
        if(!scene.fromGate?.(c))c.toast('Back on the river')
      }else c.visit.inspect(c,input)
      return true
    }
    if(c.lock||c.race||c.coasting||c.line||transition||!c.visit.cross(c.g))return false
    const {main,alt,extra,progress,hint}=ui
    c.returnTo={ui:{main,alt,extra,progress,hint},marks:{shot:c.shot,marker:c.marker,callLabel:c.callLabel}}
    c.prompt('')
    c.hint('Under the palace · Return through the water gate to resume your journey.')
    c.progress(null)
    c.callLabel=''
    c.shot=c.marker=null
    c.flags.visitedRiver=true
    c.visit.arrive(c)
    c.visit.inspect(c,input)
    return true
  }
  function tick(seconds,input){
    if(transition&&!paused&&!c.line){
      if(c.activity)send('continue')
      else if(replaying){transition=false;replayDone=true;paused=true;reset()}
      else{
        // A direct flight to Mullai leaves Nandhi available on the
        // chapter shelf. A later visit only knows what Pip knew then.
        for(let i=c.id+1;i<transition;i++)data.starts[i]??=clone(c.flags)
        enter(transition,false)
      }
    }
    const dt=c.dt=paused?0:Math.min(.1,Math.max(0,seconds))
    if(dt){
      c.time+=dt
      c.callAge+=dt
      if(c.answerAt && c.time>=c.answerAt)send('call')
      if(c.line){
        c.elapsed+=dt
        if((data.auto||!c.line.text)&&c.elapsed+1e-8>=c.line.seconds)advance(false)
      }else if(c.visit?.inside){
        c.excursion+=dt
        c.visit.before(c,input)
        visit(dt,input)
      }else if(!transition){
        c.t+=dt
        scene.before?.(c,dt,input)
        if(!c.lock&&!c.coasting&&!c.line&&!transition){
          if(input.lift||input.thrust||input.turn||input.boost)c.perched=false
          // Carry Free Flight's tuck, thermal lift, bank and dive energy into
          // the valley. Still air indoors and timed courses favour precision.
          if(c.perched)c.g.reserve=Math.min(1,c.g.reserve+.8*dt)
          else c.g.frame(dt,{...input,wind:c.wind,manual:!scene.interior&&!c.race})
        }
        if(!c.visit||!visit(dt,input))scene.update?.(c,dt,input)
      }
    }
    if(!paused&&!c.visit?.inside){
      scene.draw?.(c,dt)
      stage.update(dt)
    }
    stage.notifications()
    return Object.assign(ui,{line:c.line,paused,auto:data.auto,muted:data.muted,perched:c.perched,
      age:c.time,elapsed:c.elapsed,watch:c.watch,unlocked:data.id,locked:!!c.lock,wingOnly:!!c.wingOnly,
      flight:!scene.interior&&!c.race&&!c.lock&&!c.coasting&&!c.perched,energy:c.g.reserve,
      silentCall:!!c.silentCall,callLabel:c.callLabel,replayDone,replaying})
  }
  enter(data.id)
  return {tick,send,world,get current(){return c},get stage(){return stage},
    get paused(){return paused},get replaying(){return replaying},get transitioning(){return !!transition}}
}
