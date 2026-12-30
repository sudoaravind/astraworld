import {aim,glidePath} from '../story/flight.mjs'
import {makeGarden} from './freedom-garden.mjs'
import {bearing,between,callFriend,direction,ease,follow,gardenSpots,ground,offset,reply} from './freedom-flight.mjs'
import {duet,hand,openSky,release,remember,sun,waiting} from './freedom-release.mjs'
import {credits} from './freedom-credits.mjs'
import {sanctuary} from './freedom-sanctuary.mjs'

const {sin,cos}=Math
const atHome=c=>c.perched && c.distance(c.local.perch)<.08
const withinReach=c=>c.distance(c.local.spots.branch)<6.3

function setup(c) {
  const l=c.local, p=c.sites.falls
  c.pullback=.21
  l.spots=gardenSpots(c)
  l.perch=c.flags.riverReunion==='window'?l.spots.window:l.spots.branch
  l.garden=makeGarden(c,l.spots)
  l.bank=ground(c,p.x-4.63,p.z+4.79)
  l.opening=true
  c.spawn(p,l.spots.branch)
  c.say([
    ['Gardener','Look at you in the sun.',sun],
    ['Gardener','There. I nearly put my hand out again.',hand],
    ['Gardener','Go on. Both of you.',openSky],
  ],()=>{
    l.opening=false
    c.spawn(p,l.spots.branch)
    c.sound('wing')
    homeHint(c)
  })
}

function homeHint(c) {
  const {perch,spots:{branch,window}}=c.local
  if(atHome(c)){
    c.hint(perch===window?'Two notes. Leave the last one for him.':'He can hear you from here. Sing whenever you’re ready.')
    c.prompt('Whistle two notes',perch===window?'Fly to the branch':'Move closer')
  }else if(withinReach(c)){
    c.hint(perch===window?'The basket is still on the sill.':'He’s walking home. The rose branch is just behind him.')
    c.prompt(perch===window?'Land by the window':'Land behind him')
  }else{
    const turn=direction(c,branch)
    c.hint(c.distance(branch)>23?`His red roof is ${turn}, beneath the pink trees.`:
      `The low branch by his window is ${turn}.`)
    c.prompt('')
  }
}

function land(c,perch){
  const l=c.local
  const from=l.perch
  l.arrival??=c.t
  l.perch=perch
  const glide=glidePath(c.g,perch,{height:c.height},true,aim(perch,l.spots.door))
  // The trunk stands between the two perches. Bank around its sunny side.
  let bend=0
  l.glide=from===perch?glide:(g,dt)=>{
    g.x-=bend
    const done=glide(g,dt)
    bend=.87*sin(Math.PI*(g.z-from.z)/(perch.z-from.z))
    g.x+=bend
    g.bank=(perch===l.spots.window?-.56:.56)*bend
    return done
  }
  c.lock=c.silentCall=true
  c.perched=false
  c.prompt('')
  c.hint('')
}

function action(c,key) {
  const l=c.local
  if(l.titles){
    if(key==='main')c.next()
    return true
  }
  if(c.lock)return true
  if(atHome(c) && key==='alt'){
    land(c,l.perch===l.spots.branch?l.spots.window:l.spots.branch)
    return true
  }
  if(atHome(c) && (key==='main'||key==='call')){
    c.cinematic=true
    l.song=c.t
    l.echo=undefined
    l.incoming=l.friend??offset(l.perch,-1,.42,.35)
    c.lock=c.silentCall=true
    c.callAge=0
    c.hint('')
    c.prompt('')
    c.sound('pair',l.perch)
    return true
  }
  if(!atHome(c) && withinReach(c) && (key==='main'||key==='land'&&!c.perched)){
    // The choice commits only to the short descent. Pip can still take
    // off for another lap, or stay as long as she likes before singing.
    land(c,l.perch)
    return true
  }
  if(key==='call')callFriend(c)
}

function update(c,dt) {
  const l=c.local
  const {branch,door}=l.spots
  if(l.song!==undefined){
    const beat=c.t-l.song
    if(beat>=1.68 && !l.answered){
      l.answered=true
      c.sound('last',offset(door,0,1.5,0))
    }
    if(beat>=5.4){
      if(!l.titles){
        c.flags.freeDuet=true
        c.flags.freeReunion=l.perch===branch?'branch':'window'
        c.save()
        l.titles=credits(c)
        c.prompt('Fly on together')
      }
      l.titles(beat-5.4)
    }
    return
  }
  reply(c)
  if(l.glide){
    if(!l.glide(c.g,dt))return
    c.spawn(l.perch,door,true)
    l.glide=null
    c.lock=c.silentCall=false
    c.sound('rustle')
    if(c.flags.riverReunion&&!l.remembered){
      l.remembered=true
      const line=l.perch===branch?'He said he could hear me from here.':'He moved over. I can see the river.'
      c.say([['Pip',line,remember]],()=>homeHint(c))
      return
    }
  }
  if(c.distance(c.sites.falls)>3)l.departure??=c.t
  if(c.distance(branch)<17)l.arrival??=c.t
  homeHint(c)
}

function gardener(c,beat) {
  const l=c.local, {bank,spots:{branch,door}}=l
  if(l.arrival===undefined && c.distance(branch)>32){
    const leaving=ease((c.t-(l.departure??c.t))/1.28)
    const p=ground(c,bank.x-leaving*.94,bank.z-leaving*.36)
    const pose=leaving===1?'idle':leaving>0?'walk':'wave'
    const man=c.actor('Gardener',p,bearing(bank,c.sites.falls)-leaving*3.68,pose)
    man.visible=leaving<1 || c.distance(bank)<32
    return
  }
  const approach=beat>=0?1:ease((c.t-(l.arrival??c.t))/2)
  const walker=between(offset(door,-2.18,0,.67),door,approach)
  const p=ground(c,walker.x,walker.z)
  const turn=bearing(door,l.perch)-.11
  const heading=1.87-1.76*approach+turn*ease((beat-.43)/1.1)
  const singing=ease((beat-1.19)/.42)*ease((2.71-beat)/.31)
  const walking=approach>0&&approach<1
  const eyes=.11+turn*ease((beat-.35)/.94)
  const look=between(offset(p,4*sin(eyes),1.49,4*cos(eyes)),l.perch,ease((beat-1.07)/.31))
  c.actor('Gardener',p,heading,singing?'whistle':walking?'walk':'idle',singing||1,
    walking?null:{look,nod:.087*sin(Math.PI*ease((beat-1.81)/.91))})
}

function draw(c,dt) {
  const l=c.local, {perch}=l
  l.garden.update(c.flags,'',c.time)
  if(l.opening)return release(c)
  const beat=l.song===undefined?-1:c.t-l.song
  gardener(c,beat)
  if(beat>=0){
    if(!l.flying)duet(c,beat)
  }else if(l.glide||atHome(c)){
    if(l.glide)follow(c,dt)
    else{
      const wait=offset(perch,-.36,.155+.024*sin(c.time*3),.145+.032*cos(c.time))
      l.friend=wait
      c.bird('Royal',wait,bearing(wait,perch),false,1.08)
    }
    c.shot=waiting(c)
  }else{
    c.shot=null
    follow(c,dt)
  }
}

export const scenes={
  21:{title:'Freedom',setup,action,update,draw},
  22:sanctuary,
}
