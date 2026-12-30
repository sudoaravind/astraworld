import {cutDelta} from './inlet.mjs'
import {MathUtils,Vector3,Quaternion} from '../vendor/three.js'

// A hold is as deliberate as a tracking shot. Clamp an authored move at
// its last mark when reading manually, while the performance keeps breathing.
export function direction(shot,c){
  if(typeof shot!=='function')return shot
  if(!c.line || c.elapsed<=c.line.seconds)return shot(c)
  return shot({...c,elapsed:c.line.seconds})
}

// Reserve room for both ends of a gesture on a narrow display. Span is
// measured in frame heights at the subject. Pan is a fraction of that
// same height, positive to camera right. Ordinary portraits need neither.
export function compose(shot,span,pan=0,clearance=Infinity){
  const layout=v=>({...v,span,pan,clearance})
  return typeof shot==='function'?c=>layout(shot(c)):layout(shot)
}

export function fitShot(view,aspect){
  if(view.fitted)return view
  const fov=view.fov||48
  const base=Math.min(85,fov*Math.sqrt(Math.max(1,.84/aspect)))
  if(!view.span||aspect>=1.5)return base===fov?view:{...view,fov:base}
  const half=Math.tan(fov*Math.PI/360)
  const rise=Math.max(Math.tan(base*Math.PI/360),half*view.span/Math.max(.3,aspect))
  const field=Math.min(rise,Math.tan(78*Math.PI/360))
  const ray=new Vector3().subVectors(view.eye,view.target)
  const side=new Vector3(ray.z,0,-ray.x).normalize()
  const shift=(view.pan??0)*2*half*ray.length()*(1-MathUtils.smoothstep(aspect,.52,1.28))
  const target=new Vector3().copy(view.target).addScaledVector(side,shift)
  // Pull back along the same axis past a 78° field. Where a branch
  // or a cage rib is close behind, widen the lens for the last inches.
  const scale=Math.min(rise/field,1+(view.clearance??Infinity)/Math.max(.001,ray.length()))
  const eye=new Vector3().copy(view.target).addScaledVector(ray,scale)
  return {...view,eye,target,fov:Math.min(88,Math.atan(rise/scale)*360/Math.PI)}
}

// Continue a single camera move under several lines, including silent
// reaction beats. Move only after the first hold and settle before the edit.
export function carry(from,to,first,last,start=0,end=1){
  const v=(a,b,t)=>new Vector3().lerpVectors(a,b,t)
  return c=>{
    const {index,seconds}=c.line
    const u=(index-first+Math.min(1,c.elapsed/seconds))/(last-first+1)
    const t=MathUtils.smoothstep(u,start,end)
    return {eye:v(from.eye,to.eye,t),target:v(from.target,to.target,t),
      fov:MathUtils.lerp(from.fov,to.fov,t)}
  }
}

// The first field is empty on a silent beat. It participates in timing,
// skip, manual advance and film matching just like a spoken line.
export const hold=(seconds,shot)=>['','',shot,null,null,seconds]

export function editLength(a,b,dt){
  if(!a || !b)return 0
  const shift=a.eye.distanceTo(b.eye)
  const angle=a.rotation.angleTo(b.rotation)
  const changed=a.id!==b.id || a.stage!==b.stage
  const edit=a.line!==b.line || a.directed!==b.directed
  const move=shift/Math.max(.08,Math.min(a.range,b.range))
  const jump=angle>.56 || move>.62 || Math.abs(a.fov-b.fov)>14
  if(changed){
    if(!jump && !edit)return 0
    return a.room!==b.room?.62:shift>10?.78:.47
  }
  if(!a.directed && !b.directed && !edit){
    if(shift>10)return .584
    return shift>Math.max(1.6,dt*18)?.38:0
  }
  if(!edit && (!jump || shift<dt*6 && angle<dt*4))return 0
  if(!jump && angle<.12 && move<.14 && Math.abs(a.fov-b.fov)<4)return 0
  // Cross a shadow on a change of place. Keep a short cut on a reverse
  // and a still shorter one when only the lens or eyeline changes.
  if(a.sequence!==b.sequence)return shift>10?.58:.29
  if(shift>14)return .55
  return jump?.18:.145
}

function mark(){
  return {eye:new Vector3(),rotation:new Quaternion()}
}

// Only copy an outgoing frame at a cut. In live play this is a compositor
// layer over the actual decoder or canvas. A clean take burns the same
// internal edits into the recording, never a previous player's approach.
export function makeEdits(canvas,recall,films){
  const plate=document.createElement('canvas')
  const ctx=plate.getContext('2d',{alpha:false})
  plate.className='note-dissolve'
  plate.hidden=true
  const mix=films?document.createElement('canvas'):null
  if(!films)canvas.parentNode.insertBefore(plate,document.getElementById('note-ui'))
  let previous, next=mark(), spare=mark(),age=0,seconds=0,opacity=0,dip=0,reveal=1
  const veil=films?null:document.createElement('div')
  if(veil){
    veil.className='note-veil'
    veil.hidden=true
    plate.after(veil)
  }
  const wide=()=>canvas.clientWidth/canvas.clientHeight
  function snapshot(video){
    const resized=plate.width!==canvas.width||plate.height!==canvas.height
    if(resized){
      plate.width=canvas.width
      plate.height=canvas.height
    }
    // A skip can interrupt a dissolve. Start the next edit on what was
    // on screen, even if an unseen camera was already drawing underneath.
    const {width:w,height:h}=plate
    const exposed=resized?1:1-opacity
    const movie=video?.readyState>=2?exposed*Number(video.style.opacity||1):0
    ctx.save()
    if(exposed>movie){
      recall?.()
      // The decoder goes over the live frame. Compensate for that pass
      // so the previous plate keeps exactly its visible share.
      ctx.globalAlpha=(exposed-movie)/(1-movie)
      ctx.drawImage(canvas,0,0)
    }
    if(movie){
      const scale=(wide()>=1.5&&wide()<=2?Math.max:Math.min)(w/video.videoWidth,h/video.videoHeight)
      const x=video.videoWidth*scale,y=video.videoHeight*scale
      ctx.globalAlpha=movie
      ctx.drawImage(video,(w-x)*.5,(h-y)*.5,x,y)
    }
    if(dip){
      ctx.globalAlpha=dip
      ctx.fillStyle='#082027'
      ctx.fillRect(0,0,w,h)
    }
    ctx.restore()
  }
  function before(c,camera,view,room,dt){
    const movie=canvas.nextElementSibling
    const video=movie?.matches('video.note-film:not([hidden])')?movie:null
    next.eye.copy(camera.position)
    next.rotation.copy(camera.quaternion)
    Object.assign(next,{id:c.id,stage:c.root,room,line:c.line,sequence:c.line?.sequence,
      directed:!!view,fov:camera.fov,range:view?next.eye.distanceTo(view.target):.5})
    // Judge edits in a single frame of reference. Moving through the
    // water gate is an ordinary unbroken tracking shot.
    if(room)next.eye.add(cutDelta)
    const same=previous && previous.sequence===next.sequence
    const duration=editLength(previous,next,dt)
    // Cuts within a pre-rendered sequence are already on the film.
    if(duration && !(same && video) && (!films || same)){
      snapshot(video)
      age=0
      seconds=duration
    }else if(films&&!same)seconds=0
    else age+=dt
    const u=seconds>0?Math.min(1,age/seconds):1
    // Keep the tail of an edit for the controls. Fade through river
    // shadow on changes of place. Short reverses stay in full light.
    const distant=seconds>.5
    dip=distant?.91*Math.sin(Math.PI*u)**2:0
    opacity=1-MathUtils.smootherstep(u,distant?.29:.088,distant?.71:.793)
    reveal=MathUtils.smoothstep(u,.504,1)
    if(!films){
      // A passage of time can cross a clip boundary. Draw its two
      // halves over both the live stage and the decoded performances.
      dip=Math.max(dip,view?.shade??0)
      reveal*=1-dip
      veil.hidden=!dip
      if(!veil.hidden)veil.style.opacity=String(dip)
      plate.hidden=!opacity
      if(opacity)plate.style.opacity=String(opacity)
    }
    const temp=previous??spare
    previous=next
    next=temp
  }
  function negative(){
    if(!mix || !opacity && !dip)return canvas
    if(mix.width!==canvas.width || mix.height!==canvas.height){
      mix.width=canvas.width
      mix.height=canvas.height
    }
    const paint=mix.getContext('2d',{alpha:false})
    paint.globalAlpha=1
    paint.drawImage(canvas,0,0)
    paint.globalAlpha=opacity
    paint.drawImage(plate,0,0)
    if(dip){
      paint.globalAlpha=dip
      paint.fillStyle='#082027'
      paint.fillRect(0,0,mix.width,mix.height)
    }
    return mix
  }
  return {before,negative,get reveal(){return reveal}}
}
