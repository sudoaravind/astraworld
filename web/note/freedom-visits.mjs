import {court,lotusCourt} from '../gardens/plan.mjs'
import {direction,offset,shot} from './freedom-flight.mjs'

// Names come from places Pip can already recognise. Asking again changes
// the destination, never Pip’s position or heading.
const trips=[
  ['falls','the falls','Remember the spray','freeFalls'],
  ['palace','the palace','Answer the aviary','freePalace'],
  ['lake','the heron’s lake','Sing to the heron','freeLake'],
  ['nandhi','Nandhi’s court','Whisper to Nandhi','freeNandhi'],
  ['branch','the cottage','Go home'],
]

export function visits(c) {
  const bull={x:lotusCourt.x,y:court+.89,z:lotusCourt.z-28.42409}
  const places={...c.sites,branch:c.local.spots.branch,nandhi:offset(bull,0,2.52,1)}
  let trip
  function another(){
    trip=trip===undefined?trips.findIndex(([, , ,flag])=>!c.flags[flag]):(trip+1)%trips.length
    if(trip<0)trip=0
  }
  function visit(place){
    const [id,,,flag]=place, again=c.flags[flag], p=places[id]
    trip=undefined
    c.flags[flag]=true
    c.save()
    if(id==='nandhi'){
      const s=c.g.x<p.x?-1:1
      const ear=offset(bull,s*.92,2.642,1.007)
      c.spawn(ear,p,true)
      c.sound('whisper',ear)
      c.say([
        ['Pip',again?'I’ll be very quiet this time.':'I came back to say thank you. He’s flying with me.',
          shot(ear,s*.63,.19,.83,36)],
        ['Nandhi',again?'That was your tail.':'I know. I can feel him tickling my other ear.',
          shot(offset(bull,0,1.71,.35),s*3.25,1.18,4.73,43)],
      ])
    }else if(id==='falls'){
      c.sound('water',p)
      c.say([
        ['Royal',again?'Right through the middle this time.':'I used to count the drops that came through the roof.',
          shot(p,-8,2.3,-7.5,42)],
        ['Pip',again?'Last one through gets the wet branch.':'How many are there now?',shot(c.g,-.39,.15,-.35,39)],
        ['Royal',again?'They’re both wet!':'I’ve lost count.',shot(p,-12,4,-10,46)],
      ])
    }else if(id==='lake'){
      c.sound('call')
      c.say([
        ['Pip',c.flags.wildDuck?'There’s the little one I took back to his mum. Look how big he is.':
          'See how still the heron stands? Even the fish forget he’s there.',shot(p,4,1.1,-3.8,38)],
        ['Royal',again?'He blinked first.':'He blinked. I saw him.',shot(p,-2,1.3,-2.8,37)],
      ])
    }else{
      c.sound('pair')
      c.say([
        ['Royal',again?'Listen.':'I wondered if it would be quiet here without us.',shot(p,17,9,21,50)],
        ['Pip',again?'They keep coming back to sing.':'They’ve built nests in the eaves.',shot(p,11,7,18,43)],
      ],()=>c.sound('reply',p))
    }
  }
  function find(){
    const near=trips.slice(0,-1).find(([id])=>c.distance(places[id])<(id==='nandhi'?3:id==='palace'?22:12))
    if(near)return {main:[near[2],()=>visit(near)],hint:'Your companion is listening.'}
    if(trip===undefined)return {main:['Where next?',another],hint:''}
    const [id,label]=trips[trip]
    return {main:['Somewhere else',another],alt:['Just fly',()=>{trip=undefined}],
      hint:`Look ${direction(c,places[id])} for ${label}.`}
  }
  function otherEar(){
    if(!c.perched || c.distance(places.nandhi)>1.1)return
    return offset(bull,c.g.x<bull.x?.92:-.92,2.642,1.007)
  }
  return {find,otherEar}
}
