import {Vector3} from '../vendor/three.js'
import {dialogueFor} from './dialogue.mjs'

// Used by tools/record.cjs. No player storage, clocks, or camera coordinates
// are imported from a previous take. Actor and prop changes render live.
export async function prepareTake({journey,frame,options,gardens}) {
  const {story,sites,people,reading}=journey
  const id=options.get('take')
  const salvaged=options.get('route')==='brace'
  document.body.classList.add('recording')
  if(options.has('clean'))document.body.classList.add('clean-take')
  Object.assign(story,{mode:'after',checkpoint:26,finished:true,memory:true,
    salvaged,relay:options.has('relay'),lotus:!options.has('noFlowers'),
    leafUnder:options.has('under'),assist:true})
  journey.watch(id)
  const cut=story.cinematic
  if(!cut)throw Error('Scene unavailable on this route: '+id)
  const village=['channel','rescue','launch','bank','brace','gate','crossing']
  if(village.includes(id))await Promise.all(['landing','launch','ferry'].map(name=>gardens.loadVillage(new Vector3().copy(sites[name]))))
  if(['bell','workers','valley'].includes(id))await gardens.loadCourt()
  if(id==='valley')await gardens.loadPalace()
  await document.fonts.ready
  const maxSeconds=cut.duration+dialogueFor(cut,story.outcome).reduce((n,c)=>n+c.seconds,0)+12
  const mix=journey.audio.record(maxSeconds)
  let now=0
  window.astraTake={
    next(seconds){
      if(cut.waiting && cut.pause>=1.2)story.answerFather(options.has('quiet'))
      if(now>maxSeconds)throw Error('Scene failed to finish: '+id)
      now+=seconds
      frame(now*1000)
      if(people.failures?.length)throw Error(JSON.stringify(people.failures))
      if(story.cinematic!==cut)return {done:true}
      const line=reading.line
      return {done:false,text:line ? line.speaker+' — '+line.text : ''}
    },
    async sound(){
      const buffer=await mix.startRendering()
      const left=buffer.getChannelData(0), right=buffer.getChannelData(1)
      const pcm=new Int16Array(Math.min(buffer.length,Math.ceil(now*buffer.sampleRate))*2)
      for(let i=0;i<pcm.length/2;i++){
        pcm[2*i]=32767*Math.max(-1,Math.min(1,left[i]))
        pcm[2*i+1]=32767*Math.max(-1,Math.min(1,right[i]))
      }
      const bytes=new Uint8Array(pcm.buffer)
      let binary=''
      for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
      return btoa(binary)
    }
  }
}
