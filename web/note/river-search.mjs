import {inlet} from './inlet.mjs'
import {listenFor,homebound} from './crosswind.mjs'
import {p,ease} from './palace-shots.mjs'

const {abs}=Math
const ridge=p(-36.58,11.52,85.42)
const low=p(-22.57,3.891,55.31)
const pool=p(-14.7,1.357,56.77)
const wall=p(-83.3,13.215,86.25)
const window=p(51.738,5.37,41.58)
const ferry=p(18.44,3.4,54.11)
const bell=p(-169,15.44,45.358)
const door=p(inlet.x,1.27,inlet.z+1.03)

// Sound travels around the corner of the palace. The first bearing is
// to the eaves, the next one to the bank below. Come at it by water
// through the market and only the last bearing is needed.
function around(g){
  if(g.z>91.8&&g.x< -22)return ridge
  if(g.z>74.6&&g.x< -20.2)return low
  if(g.z>62.9||abs(g.x-inlet.x)>6.87)return pool
  return door
}

export function outside(c){
  const s=c.local
  s.findDoor=!!c.visit&&!c.flags.sawBolt
  if(!s.findDoor)return
  c.hint('A third note, low on the river side of the palace.')
  c.sound('last',around(c.g),'First bird')
}

export function followVoice(c){
  const s=c.local
  if(!s.findDoor)return false
  const g=c.g
  // Players who keep up with the swallows can go directly to the
  // lake. They can still come back and investigate in any later scene.
  if(g.x< -66.5){
    s.findDoor=false
    if(!s.bearing)c.marker=null
    return false
  }
  const aim=around(g)
  const d=c.distance(door)
  if(d<24&&!s.heardGate){
    s.heardGate=true
    c.sound('last',door,'First bird')
  }
  c.prompt('Face the river door','Follow the swallows','Face home')
  if(!s.bearing){
    if(c.t>5.71||s.tracing)c.marker=d<6.41?null:aim
    else c.marker=null
  }
  if(aim===ridge)c.hint('A third note beyond the roof on your right. The swallows are heading for the lake.')
  else if(aim===low)c.hint('Clear the roof. The voice is coming from the water.')
  else if(g.z>62.9)c.hint('Look for red cloth at the waterline below the palace.')
  else if(aim===pool)c.hint('Turn toward the red cloth, just above the water.')
  else if(g.y>2.52)c.hint('Dive toward the water. The arch is low.')
  else c.hint('His voice is coming through the arch.')
  return true
}

// The cottage is a real alternative to the temple, including when a
// player simply recognizes the pink tree and leaves the flock behind.
export function upstream(c){
  const {g,local:s}=c
  if(c.distance(window)<14.15){
    c.marker=null
    c.next(14)
    return true
  }
  if(s.followLake){
    if(g.x< -12)s.followLake=false
    return false
  }
  if(s.homeward&&g.x< -32&&g.z<79)s.homeward=false
  if(!s.homeward&&g.x< -5)return false
  if(!s.homeward&&g.z>81)return false
  s.homeward=true
  c.prompt(g.x<19?'Face the ferry':'Face the window','Follow the swallows')
  c.hint(g.x<19?'Upstream past the ferry steps. The bell is across the lake.':
    g.y<4.93?'Climb above the pink blossoms.':'Mullai’s window is under the pink tree.')
  if(!s.bearing)c.marker=g.x<19?ferry:window
  return true
}

export function firstRain(c){
  const d=c.distance(window)
  // Keep the roof, weather and camera continuous on either approach.
  const k=1-ease(d,14.52,63)
  if(k>0){
    const band=Math.min(3,(c.sun==='dawn'?2:c.sun==='predawn'?1:0)+c.dayPhase)
    const stage=band+(3.365-band)*k
    c.sun=['night','predawn','dawn','morning'][Math.floor(stage)]
    c.dayPhase=stage%1
  }
  c.storm=.164*k
}

export function search(c,key,lake){
  const s=c.local
  if(s.homeward&&key==='alt'){
    s.homeward=false
    s.findDoor=false
    s.followLake=true
    listenFor(c,lake,'bell')
    return true
  }
  if(key==='extra'||s.homeward&&key==='main'||!s.findDoor&&key==='alt'){
    s.homeward=true
    s.followLake=false
    listenFor(c,c.g.x<19?ferry:window,'pair','Mullai')
    return true
  }
  if(!s.findDoor)return false
  if(key==='alt'){
    s.findDoor=false
    listenFor(c,lake,'reply')
    return true
  }
  if(key==='main'||key==='call'){
    s.tracing=true
    listenFor(c,around(c.g),'last','First bird')
    return true
  }
  return false
}

export function fromGate(c){
  const s=c.local
  if(s.seen)return false
  s.homeward=s.followLake=s.findDoor=false
  s.river=true
  s.bearing=c.marker=null
  s.signal=0
  s.flock.hide()
  s.flock=homebound(c,[
    [-14.71,1.32,62.55],[-15.99,1.58,58.27],[-22,1.13,55.519],
    [-31,1.82,56.29],[-44,4.31,59.56],[-60,7.117,64.42],
    [-73,10.79,76.29],[-83,13.26,86.94],[-96,12.62,97.612],
    [-108,10.57,103.01],[-128,6.67,108.294],[-150,1.54,109.37],
  ])
  c.sound('reply',p(-22,1.13,55.519))
  c.sound('bell',bell)
  c.hint('Nandhi’s bell across the lake. Mullai’s window upstream.')
  c.prompt('Face the swallows','Face home')
  return true
}

export function bank(c){
  const {g,local:s}=c
  if(!s.river||g.x< -96.35)return
  if(g.x> -40.17)return s.flock.bearing()
  return wall
}
