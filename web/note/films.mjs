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

// A 16:9 master can lose a face on a tall display and letterboxing
// would shrink the bird to a few pixels. Use the responsive lens there.
export function fitsFilm(aspect){
  return aspect>=1.5&&aspect<=2
}

export function makeFilms(canvas,options,first){
  if(['capture','live','castDemo'].some(k=>options.has(k)) || options.get('paint')==='off' ||
    readPalette().some((colour,i)=>colour!==swatches.Native[i]))return ()=>false

  const cast=options.get('cast')
  const root=new URL('../films/'+(cast?'cast/'+cast+'/':''),import.meta.url)
  let folder,scene,clips=[],active,video,line,request,blocked=false
  let showing,waiting
  function close(){
    if(!video)return
    request.abort()
    if(video.src.startsWith('blob:'))URL.revokeObjectURL(video.src)
    video.pause()
    video.removeAttribute('src')
    video.load()
    video.remove()
    video=active=line=null
    showing=waiting=undefined
  }
  function open(clip){
    blocked=false
    const player=document.createElement('video')
    player.muted=player.playsInline=true
    player.className='note-film'
    player.setAttribute('aria-hidden','true')
    player.hidden=true
    player.preload='auto'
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
  function prepare(c){
    if(scene===c.id)return
    close()
    scene=c.id
    clips=[]
    const url=folder=new URL(String(scene).padStart(2,'0')+'/',root)
    fetch(new URL('index.json',url),{cache:'no-cache'})
      .then(r=>r.ok?r.json():[])
      .then(list=>{
        if(folder!==url||!Array.isArray(list))return
        clips=list
        const clip=select(c)
        if(clip&&!video)open(clip)
      })
      .catch(()=>{}) // A scene can be developed before its first take.
  }
  function select(c){
    return c.line&&fitsFilm(c.camera.aspect)&&clips.find(shot=>shot.sequence===c.line.sequence)
  }
  if(first)prepare(first)
  function play(c,paused,autoplay){
    prepare(c)
    const clip=select(c)
    if(clip!==active){close();blocked=false}
    if(!clip)return false
    if(!video)open(clip)
    const clock=filmTime(clip,c.line.index,c.elapsed,autoplay)
    if(blocked || !clock){
      video.hidden=true
      video.pause()
      return false
    }
    if(paused){
      video.pause()
      return !video.hidden && video.style.opacity===''
    }
    if(video.readyState<1)return false
    const drift=clock.time-video.currentTime
    const hold=clock.hold
    const jump=line!==c.line.index && Math.abs(drift)>.061
    if(hold)video.pause()
    const tolerance=hold?.033:showing===undefined?.081:.144
    if(!video.seeking && (jump||Math.abs(drift)>tolerance)){
      video.currentTime=clock.time
    }
    line=c.line.index
    if(!hold && video.paused && !video.ended){
      const player=video
      player.play().catch(err=>{
        if(video===player && err.name!=='AbortError')blocked=true
      })
    }
    // A seek keeps the last decoded image on screen. A decoder that
    // actually stalls yields to the matching performance in the world.
    if(video.seeking||video.readyState<2){
      waiting??=c.time
      if(c.time-waiting>.2){video.hidden=true;showing=undefined}
      return !video.hidden
    }
    waiting=undefined
    // On a slow connection keep the live shot through to the next edit.
    // Blend the first few decoded frames over that same camera move.
    if(showing===undefined){
      if(c.elapsed>.36)return false
      showing=c.time
    }
    const t=Math.min(1,Math.max(0,(c.time-showing)/.146))
    video.hidden=false
    video.style.opacity=t===1?'':String(t*t*(3-2*t))
    return t===1
  }
  // Background tabs can lose their next animation frame immediately.
  play.pause=()=>video?.pause()
  return play
}
