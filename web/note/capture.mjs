// A performance uses gameplay time. Extending a dialogue line won't move
// the controls to the wrong side of a cut. A flight under the palace
// pauses the surrounding scene, but the player keeps steering.
import {lastScene} from './campaign.mjs'

// The credits hand back to free play. The two recorded routes continue
// through the sanctuary, ending just after the visit to the window.
export const gardenTakeSeconds=84

// Quantize steering and trigger times to the flight simulation's own clock.
// Changing the export rate must never change which side of a sandbar the skiff passes on.
export function performanceClock(campaign,send){
  const scene=campaign.current
  const controls={thrust:0,turn:0,lift:0,boost:false,fold:false,creep:false}
  let index=0,pending=0
  return (dt,events)=>{
    pending+=dt
    let state,elapsed=0
    do {
      while(!campaign.transitioning && !scene.line && index<events.length && events[index].at<=scene.t+(scene.excursion??0)+1e-6){
        const event=events[index++]
        for(const key in controls)if(Object.hasOwn(event,key))controls[key]=event[key]
        if(event.key)send(event.key)
      }
      if(campaign.transitioning)return null
      const step=pending+1e-9>=1/60?1/60:0
      state=campaign.tick(step,{...controls})
      pending-=step
      elapsed+=step
    }while(!campaign.transitioning && pending+1e-9>=1/60)
    return {state,controls,elapsed}
  }
}

// One camera roll across chapters. Keep the audio timeline continuous,
// reset just the local controls, and never present the obsolete chase
// view on the tick that hands the player to the next chapter.
export function journeyClock(campaign,send){
  let advance=performanceClock(campaign,send)
  let pending=0
  return (dt,route)=>{
    pending+=dt
    let frame,elapsed=0
    do{
      const step=pending+1e-9>=1/60?1/60:0
      const {id}=campaign.current
      if(!Array.isArray(route[id]))throw Error('Missing performance for chapter '+id)
      frame=advance(step,route[id])
      pending-=step
      elapsed+=step
      if(campaign.transitioning){
        campaign.tick(0,{})
        advance=performanceClock(campaign,send)
        frame=advance(0,route[campaign.current.id]??[])
      }
      if(!frame)throw Error('Incomplete transition in chapter '+id)
    }while(pending+1e-9>=1/60)
    return {...frame,elapsed}
  }
}

export async function prepare({render,present,redraw,negative,send,campaign,audio,options,gardens}){
  const initial=campaign.current
  const journey=options.has('journey')
  const limit=journey?960:180
  const length=Number(options.get('seconds')??(journey?limit:initial.id===lastScene?60:120))
  if(!Number.isFinite(length)||length<=0||length>limit)throw Error('Choose up to '+limit+' seconds per take.')
  document.body.classList.add('note-take')
  if(options.has('clean'))document.body.classList.add('clean-take')
  const films=options.has('films')
  const mix=films?null:audio.record(length+1)
  // Render the sound bed a few seconds at a time. This releases finished
  // effects without interrupting a whistle, a reverb tail or a changing wind.
  let rendering,until=8
  async function printSound(){
    if(!journey||frameTime<until)return
    const ready=mix.suspend(until-.5)
    if(rendering)await mix.resume()
    else rendering=mix.startRendering()
    await ready
    until+=8
  }
  const loads={6:'loadPalace',7:'loadPalace',8:'loadPalace',9:'loadPalace',10:'loadPalace',11:'loadCourt',12:'loadCourt',13:'loadCourt',15:'loadPalace',16:'loadPalace',20:'loadPalace',21:'loadPalace',22:'loadPalace'}
  if(journey)await Promise.all([gardens.loadPalace(),gardens.loadCourt()])
  else if(loads[initial.id])await gardens[loads[initial.id]]()
  await document.fonts.ready
  render(0,{})
  await campaign.stage.actors.ready
  const advance=(journey?journeyClock:performanceClock)(campaign,send)
  const filmed=new Set()
  let frameTime=0
  window.astraTake={
    exclude(sequences){for(const sequence of sequences)filmed.add(sequence)},
    async next(dt,events=[]){
      if(campaign.transitioning || journey&&campaign.current.id===lastScene&&campaign.current.time+dt>=gardenTakeSeconds-1e-6)return {done:true}
      frameTime+=dt
      if(frameTime+1e-6>=length){
        if(!options.has('seconds') && initial.id!==lastScene)
          throw Error('Scene '+campaign.current.id+' did not finish. Check the controls in the performance file.')
        return {done:true}
      }
      const frame=advance(dt,events)
      if(!frame)return {done:true}
      // Gameplay still runs on the flight clock between conversations.
      // Only the camera negative needs to go through the GPU and encoder.
      if(films && (!frame.state.line || filmed.has(frame.state.line.sequence))){
        // Carry the wing cycle and the landing pose across gameplay gaps.
        present(frame.state,frame.controls,frame.elapsed,true)
        return {gap:true}
      }
      const {line}=present(frame.state,frame.controls,frame.elapsed)
      const {stage,current}=campaign
      const [replacements,visitors]=await Promise.all([stage.actors.ready,current.visit?.ready])
      if(replacements?.length||visitors?.some(batch=>batch?.length))redraw()
      const failures=campaign.stage.actors.failures
      if(failures?.length)throw Error(JSON.stringify(failures))
      if(films){
        const jpeg=negative().toDataURL('image/jpeg',.94).split(',')[1]
        return {sequence:line.sequence,index:line.index,jpeg}
      }
      if(journey){
        if(current.id===lastScene && current.time>gardenTakeSeconds-2){
          const t=Math.min(1,(current.time-gardenTakeSeconds+2)/1.86)
          document.body.style.setProperty('--closing',String(t*t*(3-2*t)))
        }
        await printSound()
      }
      return {done:false,id:current.id,text:line?.text ? (line.speaker==='Intertitle'?'':line.speaker+' — ')+line.text : ''}
    },
    async sound(start=0,count=Infinity){
      if(!rendering)rendering=mix.startRendering()
      else if(mix.state==='suspended')await mix.resume()
      const buffer=await rendering
      const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
      const end=Math.min(buffer.length,Math.ceil((journey?frameTime:initial.time)*48000))
      const pcm=new Int16Array(Math.max(0,Math.min(end-start,count))*2)
      for(let i=0;i<pcm.length/2;i++){
        pcm[2*i]=32767*Math.max(-1,Math.min(1,left[start+i]))
        pcm[2*i+1]=32767*Math.max(-1,Math.min(1,right[start+i]))
      }
      const bytes=new Uint8Array(pcm.buffer)
      let raw=''
      for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384))
      return btoa(raw)
    }
  }
}
