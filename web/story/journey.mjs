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
  beat('falls','fly','Find what tore the branches loose','Fly through the spray',12,9),
  beat('grass','land','Gather sedge before the bank goes under','Gather grass',4,4),
  beat('nest','land','Bind the nest against the wind','Bind nest',4,4),
  beat('reeds','fly','Take the lake route for Kayal’s flowers','Dip below 3 m',9,2.15),
  beat('lake','fly','Skim below 2 m for two pink lotuses','Skim the water',10,1.55),
  beat('palace','land','Climb to see where the flood is heading','Perch on the ridge',6,6),
  beat('dev','call','Fetch Dev, keeper of the warning bell','Call Dev',8,6),
  beat('steps','fly','Lead Dev down to the river','Fly over the steps',5,5),
  beat('steps','land','Uncover the flood mark for Dev','Pull away the moss',3.7,4),
  beat('ravi','call','Warn Ravi before he leads the workers home','Call Ravi',8,6),
  beat('field','fly','Trace the break through the rice','Fly over the breach',6,5),
  beat('ridge','land','Show Ravi where his crew can wait for the ferry','Perch on the post',5,4),
  beat('ferry','call','Find Tara’s ferry before the bridge goes under','Call Tara',9,6),
  beat('roof','circle','Circle above the stranded neighbours','Circle the roof',12,6),
  beat('jetty','fly','Lead Tara back to the jetty','Fly ahead of Tara',3.4,3),
  beat('cloth','fly','Follow the broken whistle to the red cloth','Fly over the red cloth',8,5),
  beat('launch','call','Answer Kayal at the last landing','Whistle the third note',8,6),
  beat('gate','call','Bring Mullai to the floodgate','Call Mullai',6,6),
  beat('berm','call','Show Mullai the trapped ferry','Show her the crossing',5,5),
  beat('nest','land','Pull the red twig from the waterlogged nest','Take the twig',4,4),
  beat('safe','land','Carry the twig to the cottage roof','Land on the roof',5,5),
  beat('sapling','land','Find Mullai beside the young tree','Place the twig',4,4),
  beat('sapling','call','Give Mullai your three-note call','Call Mullai',4,3)
]
const bundledTwig=beat('nest','land','Take one twig to the children’s tree','Take the bundle',4,4)
const bankActions={
  decide:beat('berm','call','The children will reach shore either way','Open the gate now',5,5),
  loosen:beat('nest','land','Unpick the binding to start a second nest','Save the binding',4,4),
  signal:beat('nest','call','Signal Dev to raise the gate one notch at a time','Open the gate',4,4)
}
export const end = beats.length
export const chapter = step => [6,9,15,20,24,Infinity].findIndex(n => step<n)
export const carry = step => [1,23,24].includes(step) ? 'twig' : step===5 ? 'grass' : null
export const storm = step => step<4 || step>=24 ? 0 :
  step<6 ? .18 : step<9 ? .37 : step<12 ? .52 : step<15 ? .76 : 1
export const scenes = [
  [0,'opening',5,'The return','start'], [3,'reply',5,'An old friend','nest'],
  [3,'memory',6,'A memory of rain','basket'], [4,'torrent',4,'A branch from home','falls'],
  [6,'duet',7.8,'The third note','nest'], [9,'valley',9.5,'Above the valley','palace'],
  [12,'bell',9.5,'The warning','steps'], [15,'workers',6.5,'Higher ground','ridge'],
  [17,'channel',5,'Through the flooded lane','landing'], [18,'rescue',8.85,'The sheltered landing','landing'], [20,'launch',5,'The children’s boat','launch'],
  [21,'bank',8.5,'The price of the crossing','berm'], [21,'brace',3.5,'Hold fast','berm'],
  [22,'gate',16,'Make room for the river','berm'], [23,'crossing',8,'The last boat','safe'],
  [24,'fall',14.5,'The old tree','safe'],
  [26,'ending',16.5,'The first twig','sapling']
].map(([step,id,duration,title,site])=>({step,id,duration,title,site}))

export function inReach(p, goal, beat) {
  return Math.hypot(goal.x-p.x,goal.z-p.z) <= beat.range &&
    Math.abs(goal.y-p.y)<=beat.vertical
}

export const ferryLanding={x:1.55,z:-4.82,rise:1.6,radius:1.35}
export const showLaneHint=cut=>cut.scouting>5 || !!cut.blocked

// Only the last stretch of open water counts, whichever bank Pip came from.
export const skimRun={height:2, length:9, radius:20}
export const rescueOrbit={radius:6.3, rise:1.2}
const fullLap=Math.PI*1.8

export function circlePosition(p,target,beat) {
  const radius=Math.hypot(p.x-target.x,p.z-target.z)
  if(radius>beat.range)return 'far'
  if(p.y<target.y-1.5)return 'low'
  if(p.y>target.y+beat.vertical)return 'high'
  return radius<1.5?'inside':'on'
}

export const saveKey='astra.garden.v1'

export class Journey {
  constructor(storage) {
    this.storage = storage
    let saved
    try { saved=JSON.parse(storage?.getItem(saveKey)) } catch {}
    this.checkpoint = Number.isInteger(saved?.checkpoint) && saved.checkpoint>=0 && saved.checkpoint<=end ? saved.checkpoint : -1
    this.finished = saved?.finished===true || this.checkpoint===end
    this.bank=this.checkpoint===21 && Object.hasOwn(bankActions,saved?.bank) ? saved.bank : null
    this.relay=this.checkpoint>=15 && saved?.relay===true
    this.lotus=this.checkpoint>=8 && saved?.lotus===true
    this.leafUnder=this.checkpoint>=25 && saved?.leafUnder===true
    this.salvaged=this.checkpoint>=22 && saved?.salvaged===true
    const last=saved?.epilogue ?? saved
    this.epilogue=this.finished ? {salvaged:last?.salvaged===true,leafUnder:last?.leafUnder===true,lotus:last?.lotus===true,relay:last?.relay===true} : null
    this.memory = saved?.memory===true
    this.muted = saved?.muted===true
    this.assist = saved?.assist===true || !saved && this.checkpoint===-1
    this.sun = times.includes(saved?.sun) ? saved.sun : 'day'
    this.mist = typeof saved?.mist==='string' && Object.hasOwn(mistLevels,saved.mist) ? saved.mist : 'auto'
    this.cycle = saved?.cycle===true
    this.phase = Number.isFinite(saved?.phase) && Math.abs(saved.phase)<=.5 ? saved.phase : 0
    this.mode = saved?.mode==='story' && this.checkpoint>=0 && this.checkpoint<end ? 'story' :
      saved?.mode==='after' && this.finished ? 'after' : 'free'
    this.lanePending=(this.checkpoint===17 || this.checkpoint===23 && !this.salvaged) && saved?.lanePending===true
    this.resetMotion()
    if(this.mode==='story' && this.lanePending)this.beginScene()
  }
  get step() {
    if(this.replay) return this.replay.step
    return this.mode==='free' ? -1 : this.mode==='after' ? end : this.checkpoint
  }
  get outcome(){
    return this.epilogue && (this.mode==='after' || this.replay && this.checkpoint<22) ? this.epilogue : this
  }
  get goal(){
    if(this.step===21 && this.bank)return bankActions[this.bank]
    if(this.step===22 && this.salvaged)return bundledTwig
    return beats[this.step]
  }
  get steering(){
    return this.cinematic?.id==='channel' || !!this.cinematic?.escort
  }
  leadHome(p,site,{turn,thrust},dt){
    const cut=this.cinematic
    if(cut?.id!=='crossing' || this.assist || cut.t<1.55 || cut.arrived)return
    if(!cut.escort){
      cut.escort=true
      p.x=site.x+1.8
      p.y=site.y+1
      p.z=site.z-1.5
      p.heading=p.chase=Math.PI
    }
    const speed=4.8/Math.max(1,Math.hypot(turn,thrust))
    if(turn || thrust)p.heading=p.chase=Math.atan2(-turn,-thrust)
    p.x=Math.min(site.x+8,Math.max(site.x-2,p.x+turn*speed*dt))
    p.z=Math.min(site.z-1.5,Math.max(site.z-14,p.z-thrust*speed*dt))
    cut.scouting=(cut.scouting||0)+dt
    const range=Math.hypot(p.x-site.x-4,p.z-site.z+13.5)
    cut.t=this.age=Math.max(cut.t,1.55+3.05*Math.max(0,1-range/12))
    if(range<1.65){
      if(!this.replay){this.lanePending=false;this.save()}
      cut.arrived=true
      cut.escort=false
      this.callAge=0
    }
  }
  answerFather(silent){
    const cut=this.cinematic
    if(!cut?.waiting)return
    cut.waiting=false
    cut.answered=true
    cut.silent=silent
    if(!silent)this.callAge=0
  }
  scout(p,site,controls,dt){
    const cut=this.cinematic
    if(cut?.id!=='channel' || cut.cleared)return
    if(!cut.started){
      cut.started=true
      p.x=site.x-5.8
      p.z=site.z+.4
      p.y=site.y+ferryLanding.rise
      p.heading=p.chase=Math.PI
    }
    const {turn,thrust}=controls
    const speed=4.8/Math.max(1,Math.hypot(turn,thrust))
    if(turn || thrust)p.heading=p.chase=Math.atan2(-turn,-thrust)
    p.x=Math.max(site.x-7,Math.min(site.x+4,p.x+speed*dt*turn))
    p.z=Math.max(site.z-6,Math.min(site.z+1,p.z-speed*dt*thrust))
    if(p.x<site.x-2.6 && p.z<site.z-3.4){
      p.z=site.z-3.4
      if(!cut.blocked)this.steerFerry('left')
    }
    if(Math.hypot(p.x-site.x-ferryLanding.x,p.z-site.z-ferryLanding.z)<ferryLanding.radius)this.steerFerry('right')
  }
  steerFerry(side){
    if(this.cinematic?.id!=='channel' || this.cinematic.cleared)return false
    if(this.cinematic.probe>0)return false
    if(side==='left'){
      this.cinematic.probe=2.8
      this.cinematic.blocked=true
      return false
    }
    if(side!=='right')return false
    this.cinematic.cleared=true
    this.callAge=0
    if(!this.replay){this.lanePending=false;this.save()}
    this.age=this.cinematic.t=0
    return true
  }
  answerFromWater(){
    if(this.step!==18 || this.cinematic)return false
    this.callAge=0
    return this.next()
  }
  relayWarning(){
    if(this.cinematic || this.step!==12)return false
    this.relay=true
    this.checkpoint=15
    this.beginScene()
    this.callAge=0
    this.save()
    return true
  }
  takeHighRoad(){
    if(this.cinematic || this.step!==6)return false
    this.checkpoint=8
    this.resetMotion()
    this.save()
    return true
  }
  saveBinding(){
    if(this.cinematic || this.step!==21 || this.bank!=='decide')return false
    this.bank='loosen'
    this.cinematic={...scenes.find(s=>s.id==='brace'),t:0}
    this.save()
    return true
  }
  get unlocked() {
    return scenes.filter(s=>{
      if(s.id==='memory')return this.memory
      if(s.id==='crossing')return !this.outcome.salvaged && (this.finished || this.checkpoint>=23)
      if(s.id==='brace')return this.outcome.salvaged || ['loosen','signal'].includes(this.bank)
      if(s.id==='bank' && !this.bank)return s.step<this.checkpoint
      return this.finished || s.step<=this.checkpoint
    })
  }
  save() {
    const {checkpoint,finished,mode,memory,muted,assist,sun,mist,cycle,phase,bank,salvaged,leafUnder,lotus,relay,lanePending,epilogue}=this
    try { this.storage?.setItem(saveKey,JSON.stringify({checkpoint,finished,mode,memory,muted,assist,sun,mist,cycle,phase,bank,salvaged,leafUnder,lotus,relay,lanePending,epilogue})) }
    catch { this.volatile=true }
  }
  resetMotion() {
    this.replay = this.cinematic = null
    this.age = this.callAge = 999
    this.resetCircle()
    this.resetSkim()
  }
  select(mode) {
    if(mode==='after' && !this.finished) return false
    this.resetMotion()
    if(mode==='story' && (this.checkpoint===end || this.checkpoint===-1)) {
      this.bank=null
      this.salvaged=false
      this.leafUnder=false
      this.lotus=false
      this.relay=false
      this.checkpoint=0
      this.beginScene()
    }
    if(mode==='story' && this.lanePending)this.beginScene()
    this.mode=mode
    this.save()
    return true
  }
  beginScene() {
    // Cut straight to the wheel in play. The replay includes the establishing shots.
    this.age=this.checkpoint===22?3.82:0
    const s=scenes.find(s=>s.step===this.checkpoint && s.id!=='memory' && s.id!=='bank' && s.id!=='brace')
    this.cinematic = s && !(s.id==='crossing' && this.salvaged) ? {...s,t:this.age} : null
    if(this.cinematic?.id==='fall')this.cinematic.duration=7.35
    if(this.cinematic?.id==='gate' && !this.salvaged)this.cinematic.duration=12
  }
  receiveBinding(){
    if(this.cinematic || this.step!==24)return false
    // The complete replay keeps both halves together. In play Pip flies between them.
    this.cinematic={...scenes.find(s=>s.id==='fall'),t:9.75,duration:13.45,offering:true}
    return true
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
    if(this.lanePending && !this.replay){this.lanePending=false;this.save()}
    this.cinematic=null
    this.replay=null
    this.age=this.callAge=999
  }
  tick(dt) {
    if(this.cycle && this.step<0 && !this.cinematic){
      // Keep sun at the closest preset for the picker, wildlife and sound.
      const offset=this.phase+dt/periodSeconds
      const steps=Math.floor(offset+.5)
      if(steps)this.sun=adjacent(this.sun,steps)
      this.phase=offset-steps
    }
    if(this.cinematic?.id==='channel' && !this.cinematic.cleared){
      this.cinematic.scouting=(this.cinematic.scouting||0)+dt
      if(this.cinematic.probe>0){
        this.cinematic.probe=Math.max(0,this.cinematic.probe-dt)
        return
      }
      if(this.assist)this.steerFerry('right')
      else return
    }
    const cut=this.cinematic
    if(cut?.id==='crossing' && this.assist && this.lanePending && !this.replay){this.lanePending=false;this.save()}
    if(cut?.escort)return
    if(cut?.id==='ending' && this.outcome.salvaged && cut.t>=6.65 && !cut.answered){
      cut.pause=(cut.pause||0)+dt
      cut.waiting=true
      if(cut.pause<7)return
      this.answerFather(true)
    }
    this.age+=dt
    this.callAge+=dt
    if(this.cinematic) this.cinematic.t+=dt
  }
  next() {
    this.checkpoint++
    this.lanePending=this.checkpoint===17 || this.checkpoint===23 && !this.salvaged
    this.resetCircle()
    this.resetSkim()
    if(this.checkpoint===end) {
      this.epilogue={salvaged:this.salvaged,leafUnder:this.leafUnder,lotus:this.lotus,relay:this.relay}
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
  get lap() { return Math.min(1,Math.abs(this.sweep)/fullLap) }
  loseCircle(dt) {
    // Re-enter from any bearing without earning the missing arc. A whole
    // circuit takes eight seconds to fade, independent of the frame rate.
    this.angle=null
    this.sweep=Math.sign(this.sweep)*Math.max(0,Math.abs(this.sweep)-fullLap*dt/8)
  }
  resetSkim() {
    this.skimPoint=null
    this.skimMeters=0
  }
  get skim() { return Math.min(1,this.skimMeters/skimRun.length) }
  skimLake(p,target) {
    if(p.y>=skimRun.height || p.y<0 || Math.hypot(p.x-target.x,p.z-target.z)>skimRun.radius){
      this.resetSkim()
      return
    }
    if(this.skimPoint){
      const d=Math.hypot(p.x-this.skimPoint.x,p.z-this.skimPoint.z)
      // Even a boosted flight or guide moves less than 2 m per 100 ms
      // frame. A map jump or reset can't supply part of the run.
      this.skimMeters=d>2 ? 0 : Math.min(skimRun.length,this.skimMeters+d)
    }else this.skimPoint={}
    this.skimPoint.x=p.x
    this.skimPoint.z=p.z
  }
  act(action,p,sites,dt=1/60) {
    if(this.cinematic)return false
    if(action==='call' && this.callAge>=.65) this.callAge=0
    const b=this.goal
    if(!b || b.action!==action)return false
    const target=sites[b.site]
    if(b.site==='lake'){
      this.skimLake(p,target)
      if(this.skim<1)return false
    }
    if(action==='circle') {
      if(circlePosition(p,target,b)!=='on'){
        this.loseCircle(dt)
        return false
      }
      const a=Math.atan2(p.x-target.x,p.z-target.z)
      if(this.angle!==null){
        const d=a-this.angle
        const delta=Math.atan2(Math.sin(d),Math.cos(d))
        if(Math.abs(delta)<1.1)this.sweep+=delta
        else this.loseCircle(dt)
      }
      this.angle=a
      if(this.lap<1)return false
      this.callAge=0
    }else if(!inReach(p,target,b))return false
    if(this.step===7)this.lotus=true
    if(this.step===21){
      if(!this.bank){
        this.bank='decide'
        this.cinematic={...scenes.find(s=>s.id==='bank'),t:0}
        this.age=0
        this.save()
        return true
      }
      if(this.bank==='loosen'){
        this.bank='signal'
        this.save()
        return true
      }
      this.salvaged=this.bank==='signal'
      this.bank=null
    }
    return this.next()
  }
}
