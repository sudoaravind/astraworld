export function makeCaptions({advance,toggleAuto}) {
  const panel=document.createElement('section')
  panel.className='story-line'
  panel.innerHTML=`
    <p role="status" aria-live="polite" aria-atomic="true">
      <span class="speaker"></span> <span class="dialogue"></span>
    </p>
    <footer hidden>
      <button type="button" class="auto" aria-keyshortcuts="P">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/>
          <circle class="timer" cx="12" cy="12" r="10" pathLength="1" transform="rotate(-90 12 12)"/>
          <path class="pause" d="M10 9v6m4-6v6"/>
          <path class="play" d="M10 8.5 15 12l-5 3.5Z"/>
        </svg>
        <span></span><kbd aria-hidden="true">P</kbd>
      </button>
      <button type="button" class="next" aria-keyshortcuts="Space Enter" aria-label="Next line" title="Next line (Space or Enter)">
        Next <kbd aria-hidden="true">Space</kbd>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
      </button>
    </footer>`
  const speaker=panel.querySelector('.speaker'), dialogue=panel.querySelector('.dialogue')
  const label=panel.querySelector('.auto span'), timer=panel.querySelector('.timer')
  const controls=panel.querySelector('footer')
  function bind(selector,action){
    panel.querySelector(selector).onclick=event=>{
      // Give Space back to the game after a tap, keeping keyboard focus for Tab users.
      if(event.detail)event.currentTarget.blur()
      action()
    }
  }
  bind('.auto',toggleAuto)
  bind('.next',advance)
  document.getElementById('cinematic').append(panel)

  let playing
  return (line,auto=true)=>{
    // Keep the empty live region mounted so the next line is announced on arrival.
    if(!line){
      if(!controls.hidden){
        controls.hidden=true
        speaker.textContent=dialogue.textContent=''
      }
      return
    }
    if(controls.hidden)controls.hidden=false
    if(speaker.textContent!==line.speaker){
      speaker.textContent=line.speaker
      panel.classList.toggle('narration',line.speaker==='Narrator')
    }
    if(dialogue.textContent!==line.text)dialogue.textContent=line.text
    if(playing!==auto){
      playing=auto
      panel.classList.toggle('paused',!auto)
      label.textContent=auto?'Pause autoplay':'Resume autoplay'
    }
    if(auto)timer.style.strokeDashoffset=Math.min(1,line.elapsed/line.seconds)
  }
}
