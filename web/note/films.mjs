import {readPalette,swatches} from '../pigments.js'

// Use the story clock for captions and input. A cut, manual advance or pause
// can always be resolved to a frame without waiting for a media event.
export function filmTime(clip,index,elapsed,autoplay=false){
  const start=clip.starts[index],end=clip.starts[index+1]??clip.duration
  if(!Number.isFinite(start)||!(start<end))return null
  // In autoplay the next line is already in the same file. Pausing or
  // seeking just before every edit would throw away three frames at 60 Hz.
  if(autoplay)return {time:Math.min(start+elapsed,end),hold:false}
  return {time:Math.min(start+elapsed,end-.05),hold:elapsed>=end-start-.05}
}

export function makeFilms(canvas,options){
  if(['capture','live','castDemo'].some(k=>options.has(k)) || options.get('paint')==='off' ||
    readPalette().some((colour,i)=>colour!==swatches.Native[i]))return ()=>false

  const cast=options.get('cast')
  const root=new URL('../films/'+(cast?'cast/'+cast+'/':''),import.meta.url)
  let folder,scene,clips=[],active,video,line,request,blocked=false
  function close(){
    if(!video)return
    request.abort()
    if(video.src.startsWith('blob:'))URL.revokeObjectURL(video.src)
    video.pause()
    video.removeAttribute('src')
    video.load()
    video.remove()
    video=active=line=null
  }
  function open(clip){
    const player=document.createElement('video')
    player.muted=player.playsInline=true
    player.className='note-film'
    player.setAttribute('aria-hidden','true')
    player.hidden=true
    // A blob remains seekable even on a static server without byte ranges.
    request=new AbortController()
    fetch(new URL(clip.file,folder),{signal:request.signal})
      .then(response=>response.ok?response.blob():null)
      .then(blob=>{
        if(player!==video)return
        if(blob)player.src=URL.createObjectURL(blob)
        else blocked=true
      }).catch(()=>{if(player===video)blocked=true})
    player.onerror=()=>{if(player===video)blocked=true}
    canvas.after(player)
    active=clip
    video=player
  }
  return (c,paused,autoplay)=>{
    if(scene!==c.id){
      close()
      scene=c.id
      clips=[]
      const url=folder=new URL(String(scene).padStart(2,'0')+'/',root)
      fetch(new URL('index.json',url),{cache:'no-cache'})
        .then(r=>r.ok?r.json():[])
        .then(list=>{if(folder===url && Array.isArray(list))clips=list})
        .catch(()=>{}) // A scene can be developed before its first take.
    }
    const clip=c.line && clips.find(shot=>shot.sequence===c.line.sequence)
    if(clip!==active){close();blocked=false}
    if(!clip)return false
    if(!video)open(clip)
    const clock=filmTime(clip,c.line.index,c.elapsed,autoplay)
    if(blocked || !clock){
      video.hidden=true
      video.pause()
      return false
    }
    if(video.readyState<1)return false
    const drift=Math.abs(video.currentTime-clock.time)
    // Distinguish a deliberate jump from a continuous cut. Never spin the
    // decoder back up for a frame or two of ordinary clock difference.
    const tolerance=clock.hold || (!autoplay && line!==c.line.index) ? .045 : .16
    if(!video.seeking && drift>tolerance){
      video.currentTime=clock.time
    }
    line=c.line.index
    if(paused||clock.hold)video.pause()
    else if(video.paused && !video.ended){
      const player=video
      player.play().catch(err=>{
        if(video===player && err.name!=='AbortError')blocked=true
      })
    }
    video.hidden=video.readyState<2 || video.seeking
    return !video.hidden
  }
}
