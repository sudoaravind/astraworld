// A performance uses gameplay time. Extending a dialogue line won't move
// the controls to the wrong side of a cut. All movement is real Game input.
import {lastScene} from './campaign.mjs'

// Quantize steering and trigger times to the flight simulation's own clock.
// Changing the export rate must never change which side of a guard Pip flies on.
export function performanceClock(campaign,send){
  const scene=campaign.current
  const controls={thrust:0,turn:0,lift:0,boost:false}
  let index=0,pending=0
  return (dt,events)=>{
    pending+=dt
    let state,elapsed=0
    do {
      while(!campaign.transitioning && !scene.line && index<events.length && events[index].at<=scene.t+1e-6){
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

export async function prepare({render,present,redraw,send,campaign,audio,options,gardens}){
  const initial=campaign.current
  const length=Number(options.get('seconds')??(initial.id===lastScene?27:120))
  if(!Number.isFinite(length)||length<=0||length>180)throw Error('Choose up to 180 seconds per take.')
  document.body.classList.add('note-take')
  if(options.has('clean'))document.body.classList.add('clean-take')
  const films=options.has('films')
  const mix=films?null:audio.record(length+1)
  const canvas=document.querySelector('canvas')
  const loads={6:'loadPalace',12:'loadCourt',13:'loadCourt'}
  if(loads[initial.id])await gardens[loads[initial.id]]()
  await document.fonts.ready
  render(0,{})
  await campaign.stage.actors.ready
  const advance=performanceClock(campaign,send)
  const filmed=new Set()
  let frameTime=0
  window.astraTake={
    exclude(sequences){for(const sequence of sequences)filmed.add(sequence)},
    async next(dt,events=[]){
      if(campaign.transitioning)return {done:true}
      frameTime+=dt
      if(frameTime+1e-6>=length){
        if(!options.has('seconds') && initial.id!==lastScene)
          throw Error('Scene '+initial.id+' did not finish. Check the controls in the performance file.')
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
      const replacements=await campaign.stage.actors.ready
      if(replacements?.length)redraw()
      const failures=campaign.stage.actors.failures
      if(failures?.length)throw Error(JSON.stringify(failures))
      if(films){
        const jpeg=canvas.toDataURL('image/jpeg',.94).split(',')[1]
        return {sequence:line.sequence,index:line.index,jpeg}
      }
      return {done:false,text:line ? line.speaker+' — '+line.text : ''}
    },
    async sound(){
      const buffer=await mix.startRendering()
      const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
      const pcm=new Int16Array(Math.min(buffer.length,Math.ceil(initial.time*48000))*2)
      for(let i=0;i<pcm.length/2;i++){
        pcm[2*i]=32767*Math.max(-1,Math.min(1,left[i]))
        pcm[2*i+1]=32767*Math.max(-1,Math.min(1,right[i]))
      }
      const bytes=new Uint8Array(pcm.buffer)
      let raw=''
      for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384))
      return btoa(raw)
    }
  }
}
