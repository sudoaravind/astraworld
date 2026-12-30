import { adjacent, mistLevels, periodSeconds, times } from './daylight.mjs'

// A step describes the next thing Pip can do. The map only changes on a
// successful action. Elapsed time is used for performances, never deadlines.
export const chapters = [
  'The first twig', 'Above the valley', 'The marks in the stone',
  'The last crossing', 'Make room for the river', 'After the rain',
]
function beat(site, action, objective, label, range, vertical) {
  return {site, action, objective, label, range, vertical}
}
export const beats = [
  beat('twig','land','Find the twig with a red leaf','Pick up twig',4,4),
  beat('nest','land','Weave the twig into the old nest','Weave twig',4,4),
  beat('nest','call','Call to Mullai below the tree','Call Mullai',4,3),
  beat('falls','fly','Follow the branches to the waterfall','Fly through the spray',12,9),
  beat('grass','land','Gather long grass by the stream','Gather grass',4,4),
  beat('nest','land','Bind the nest against the wind','Bind nest',4,4),
  beat('reeds','fly','Fly low through the sheltered reeds','Dip below 3 m',9,2.15),
  beat('lake','fly','Skim the lotus lake below 2 m','Skim the water',10,1.55),
  beat('palace','land','Look out from the palace roof','Perch on the ridge',6,6),
  beat('dev','call','Draw Dev out of the temple','Call Dev',8,6),
  beat('steps','land','Lead him to the river steps','Land on the steps',3.7,4),
  beat('steps','call','Call again beside the flood marks','Call Dev again',3.7,4),
  beat('ravi','call','Catch Ravi’s attention in the fields','Call Ravi',8,6),
  beat('field','land','Show Ravi the break in the path','Land by the break',5,4),
  beat('ridge','land','Lead the workers to the high bank','Perch on the post',5,4),
  beat('ferry','call','Find Tara at the low crossing','Call Tara',9,6),
  beat('roof','circle','Circle above Balu and Asha’s roof','Circle the roof',12,6),
  beat('landing','fly','Guide Tara to the sheltered landing','Fly ahead of Tara',7,4),
  beat('cloth','circle','Circle the red cloth above the children','Circle the cloth',12,6),
  beat('launch','call','Signal Tara at the last landing','Call Tara',8,6),
  beat('gate','call','Return to the inlet and call Mullai','Call Mullai',6,6),
  beat('berm','call','Lead Mullai up the bank to see the boat','Call from the bank',5,5),
  beat('nest','land','Take the red-leafed twig from the nest','Take the twig',4,4),
  beat('safe','land','Carry the twig to the cottage roof','Land on the roof',5,5),
  beat('sapling','land','Find Mullai beside the young tree','Place the twig',4,4),
  beat('sapling','call','Give Mullai your three-note call','Call Mullai',4,3)
]
export const end = beats.length
export const chapter = step => [6,9,15,20,24,Infinity].findIndex(n => step<n)
export const carry = step => [1,23,24].includes(step) ? 'twig' : step===5 ? 'grass' : null
export const storm = step => step<4 || step>=24 ? 0 :
  step<6 ? .18 : step<9 ? .37 : step<12 ? .52 : step<15 ? .76 : 1
export const scenes = [
  [0,'opening',5,'The return','start'], [3,'reply',5,'An old friend','nest'],
  [3,'memory',6,'A memory of rain','basket'], [9,'valley',6,'Above the valley','palace'],
  [12,'bell',5,'The warning','steps'], [15,'workers',4,'Higher ground','ridge'],
  [18,'rescue',4.5,'The sheltered landing','landing'], [20,'launch',5,'The last crossing','launch'],
  [22,'gate',10,'Make room for the river','berm'], [24,'fall',7,'The old tree','safe'],
  [26,'ending',8,'The first twig','sapling']
].map(([step,id,duration,title,site])=>({step,id,duration,title,site}))

export function inReach(p, goal, beat) {
  return Math.hypot(goal.x-p.x,goal.z-p.z) <= beat.range &&
    Math.abs(goal.y-p.y)<=beat.vertical
}

export const saveKey='astra.garden.v1'
export class Journey {
  constructor(storage) {
    this.storage = storage
    let saved
    try { saved=JSON.parse(storage?.getItem(saveKey)) } catch {}
    this.checkpoint = Number.isInteger(saved?.checkpoint) && saved.checkpoint>=0 && saved.checkpoint<=end ? saved.checkpoint : -1
    this.finished = saved?.finished===true || this.checkpoint===end
    this.memory = saved?.memory===true
    this.muted = saved?.muted===true
    this.sun = times.includes(saved?.sun) ? saved.sun : 'day'
    this.mist = typeof saved?.mist==='string' && Object.hasOwn(mistLevels,saved.mist) ? saved.mist : 'auto'
    this.cycle = saved?.cycle===true
    this.phase = Number.isFinite(saved?.phase) && Math.abs(saved.phase)<=.5 ? saved.phase : 0
    this.mode = saved?.mode==='story' && this.checkpoint>=0 && this.checkpoint<end ? 'story' :
      saved?.mode==='after' && this.finished ? 'after' : 'free'
    this.resetMotion()
  }
  get step() {
    if(this.replay) return this.replay.step
    return this.mode==='free' ? -1 : this.mode==='after' ? end : this.checkpoint
  }
  get goal(){ return beats[this.step] }
  get unlocked() {
    return scenes.filter(s=>s.id==='memory' ? this.memory : this.finished || s.step<=this.checkpoint)
  }
  save() {
    const {checkpoint,finished,mode,memory,muted,sun,mist,cycle,phase}=this
    try { this.storage?.setItem(saveKey,JSON.stringify({checkpoint,finished,mode,memory,muted,sun,mist,cycle,phase})) }
    catch { this.volatile=true }
  }
  resetMotion() {
    this.replay = this.cinematic = null
    this.age = this.callAge = 999
    this.resetCircle()
  }
  select(mode) {
    if(mode==='after' && !this.finished) return false
    this.resetMotion()
    if(mode==='story' && (this.checkpoint===end || this.checkpoint===-1)) {
      this.checkpoint=0
      this.beginScene()
    }
    this.mode=mode
    this.save()
    return true
  }
  beginScene() {
    this.age=0
    const s=scenes.find(s=>s.step===this.checkpoint && s.id!=='memory')
    this.cinematic = s ? {...s,t:0} : null
  }
  watch(id) {
    const s=this.unlocked.find(s=>s.id===id)
    if(!s || this.cinematic)return false
    this.replay=s
    this.cinematic={...s,t:0}
    this.age=0
    this.callAge=['reply','ending'].includes(id)?0:999
    return true
  }
  remember() {
    if(this.cinematic)return
    this.memory=true
    this.save()
    this.cinematic={...scenes.find(s=>s.id==='memory'),t:0}
  }
  skip() {
    if(!this.cinematic)return
    this.cinematic=null
    this.replay=null
    this.age=this.callAge=999
  }
  tick(dt) {
    this.age+=dt
    this.callAge+=dt
    if(this.cinematic) this.cinematic.t+=dt
    if(this.cycle && this.step<0 && !this.cinematic){
      // Keep sun at the closest preset for the picker, wildlife and sound.
      const offset=this.phase+dt/periodSeconds
      const steps=Math.floor(offset+.5)
      if(steps)this.sun=adjacent(this.sun,steps)
      this.phase=offset-steps
    }
  }
  next() {
    this.checkpoint++
    this.resetCircle()
    if(this.checkpoint===end) {
      this.finished=true
      this.mode='after'
    }
    this.beginScene()
    this.save()
    return true
  }
  resetCircle() {
    this.angle=null
    this.sweep=0
  }
  get lap() { return Math.min(1,Math.abs(this.sweep)/(Math.PI*1.8)) }
  act(action,p,sites) {
    if(this.cinematic)return false
    if(action==='call' && this.callAge>=.65) this.callAge=0
    const b=this.goal
    if(!b || b.action!==action)return false
    const target=sites[b.site]
    if(!inReach(p,target,b)) {
      if(action==='circle')this.resetCircle()
      return false
    }
    if(action==='circle') {
      const x=p.x-target.x, z=p.z-target.z
      if(Math.hypot(x,z)<1.5 || p.y<target.y-1.5){this.resetCircle();return false}
      const a=Math.atan2(x,z)
      if(this.angle!==null){
        const d=a-this.angle
        const delta=Math.atan2(Math.sin(d),Math.cos(d))
        if(Math.abs(delta)<1.1)this.sweep+=delta
        else this.sweep=0
      }
      this.angle=a
      if(this.lap<1)return false
      this.callAge=0
    }
    return this.next()
  }
}
