import {raceClock} from './race.mjs'
import {graphicsControl} from '../graphics.mjs'
import {Vector3} from '../vendor/three.js'

const bird = `<svg class="note-bird" viewBox="0 0 52 46" aria-hidden="true">
  <path d="M4 43l12-16C6 23 5 14 3 6c12 7 18 6 24 15 1-9 10-12 15-6l8 3-9 1C37 32 27 35 20 32Z" fill="currentColor" stroke="none"/>
  <path d="M7 12q5 13 18 15M12 14q5 3 10 8" stroke="#735633"/>
  <circle cx="36" cy="16" r="1.5" fill="#173437" stroke="none"/>
  <path d="M17 40l8-5M34 7V3m7 6 3-4m2 8 4-1"/>
</svg>`

const paths = {
  pause:'M8 6v12m8-12v12', play:'M7 4l12 8-12 8z', next:'M8 5l7 7-7 7',
  manual:'M3 5h18v12H9l-4 3v-3H3z M9 9v4m5-4v4',
  auto:'M3 5h18v12H9l-4 3v-3H3z M10 9l4 2-4 2z',
  call:'M3 17c4 0 6-2 6-6V7l5 3-5 2m7-5q4 4 0 8m3-11q7 7 0 14',
  land:'M3 20h18M12 3v12m-5-5 5 5 5-5', rise:'M3 20h18M12 15V3m-5 5 5-5 5 5',
  restart:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  sound:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12',
  muted:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
}
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`
const number = id => String(id).padStart(2,'0')
function button(action, label, key, glyph) {
  return `<button type="button" data-action="${action}"${key ? ` aria-keyshortcuts="${key}"` : ''}>
    ${glyph ? icon(glyph) : ''}<span>${label}</span>${key ? `<kbd aria-hidden="true">${key}</kbd>` : ''}
  </button>`
}
function write(node, text) {
  if (node.textContent !== text) node.textContent = text
}
function hide(node, hidden) {
  if (node.hidden !== hidden) node.hidden = hidden
}

export function makeUI(send,graphics) {
  const root = document.createElement('div')
  root.id = 'note-ui'
  root.hidden = true
  root.innerHTML = `
    <div class="note-top">
      <div class="note-title">
        ${bird}
        <div><small></small><strong></strong></div>
      </div>
      ${button('skip','Skip','K')}
      <button type="button" data-action="pause" aria-label="Pause" title="Pause (Esc)" aria-keyshortcuts="Escape">${icon('pause')}</button>
    </div>
    <section class="note-flight" aria-label="Flight">
      <div class="note-task">
        <div role="status"></div>
        <div class="note-race-clock" aria-hidden="true" hidden></div>
        <progress value="0" max="1" aria-label="Progress"></progress>
        <div class="note-reserve" hidden>
          <span>Wing power</span><progress max="1" value="1" aria-label="Wing power"></progress>
        </div>
      </div>
      <div class="note-gate" hidden aria-hidden="true"></div>
      <div class="note-bottom">
        <div class="note-toast" role="status"></div>
        <div class="note-tools">
          <div class="note-keys">
            <span><kbd>WASD</kbd> Fly</span><span><kbd>Space</kbd> Rise</span><span><kbd>Shift</kbd> Dive</span>
            <span class="note-touch">Drag to fly</span>
          </div>
          <div class="note-options" role="group" aria-label="Choices" aria-live="polite">
            ${button('main','','Enter')}${button('alt','','2')}${button('extra','','3')}
          </div>
          <div class="note-verbs">${button('fold','Tuck')}${button('call','Call','X','call')}${button('land','Perch','L','land')}</div>
        </div>
      </div>
    </section>
    <section class="note-line" aria-label="Dialogue">
      <div role="status" aria-atomic="true"><small></small> <p></p></div>
      <div class="note-read">${button('answer','','X','call')}${button('auto','','P','manual')}${button('advance','Next','Enter','next')}</div>
    </section>
    <dialog aria-labelledby="note-state note-heading">
      <small id="note-state"></small>
      <h1 id="note-heading">The Third Note</h1>
      <div class="note-scene"></div>
      <div class="note-restore" hidden>
        <p role="status" tabindex="-1">Restoring the picture. If it doesn’t return, reload the game.</p>
        ${button('reload','Reload game')}
      </div>
      ${button('resume','Resume','Escape','play')}
      ${button('continue','Return to story')}
      <div class="note-pair">${button('restart','Restart scene',null,'restart')}${button('mute','',null,'sound')}</div>
      <div id="note-graphics" class="graphics"></div>
      <details>
        <summary>How to play</summary>
        <p>Drag on the sky to fly. Move sideways to turn, up to rise or down to dive. Drag well past the circle to boost. Lift your finger to hover.</p>
        <p>In a tight space, hold a second finger on the sky to brake. Drag with your first finger to turn or change height in place. Hold Tuck while flying to slip through a gap.</p>
        <p>Glide to recover wing power. A dive gives you speed for a climb.</p>
        <dl>
          <dt>Fly forward / back</dt><dd>W / S</dd>
          <dt>Turn left / right</dt><dd>A / D</dd>
          <dt>Rise / dive</dt><dd>Space / Shift</dd>
          <dt>Power stroke / tuck</dt><dd>B / V</dd>
          <dt>Brake / creep</dt><dd>S / W + S</dd>
          <dt>Call / perch</dt><dd>X / L</dd>
          <dt>Choose an action</dt><dd>Enter or 1 / 2 / 3</dd>
          <dt>Next line / skip dialogue</dt><dd>Enter / K</dd>
          <dt>Pause or resume autoplay</dt><dd>P</dd>
          <dt>Pause or resume game</dt><dd>Esc</dd>
          <dt>Restart scene</dt><dd>R</dd>
        </dl>
      </details>
      <details>
        <summary>Replay a scene <span></span></summary>
        <div class="note-replays"></div>
      </details>
      <small>Leave this story</small>
      ${button('free','Free Flight from here')}
      <p class="note-explore">Explore outside the story. When you return, your saved scene starts over.</p>
      ${button('flood','The Garden That Let the River Through')}
    </dialog>`
  document.body.append(root)

  const get = selector => root.querySelector(selector)
  const actions = {}
  for (const b of root.querySelectorAll('button')) {
    const key = b.dataset.action
    actions[key] = b
    b.onclick = event => {
      if (event.detail) b.blur()
      send(key==='answer'?'call':key)
    }
  }
  graphicsControl(get('#note-graphics'),graphics)
  const tuck=actions.fold
  let grip
  function unfold(){
    if(grip===undefined)return
    if(tuck.hasPointerCapture(grip))tuck.releasePointerCapture(grip)
    grip=undefined
    tuck.classList.remove('pressed')
  }
  tuck.title='Hold to tuck your wings'
  tuck.onclick=null
  tuck.onpointerdown=e=>{
    if(grip!==undefined||e.button!==0)return
    e.preventDefault()
    grip=e.pointerId
    tuck.setPointerCapture(grip)
    tuck.classList.add('pressed')
  }
  tuck.onpointerup=tuck.onpointercancel=tuck.onlostpointercapture=e=>{
    if(e.pointerId===grip)unfold()
  }
  window.addEventListener('blur',unfold)
  const reserve=get('.note-reserve')
  const power=reserve.querySelector('progress')
  const powerLabel=reserve.querySelector('span')
  const chapter = get('.note-title small'), title = get('.note-title strong')
  const flight = get('.note-flight'), hint = get('.note-task div'), meter = get('progress')
  const toast = get('.note-toast'), options = get('.note-options'), keys = get('.note-keys')
  const line = get('.note-line'), speaker = get('.note-line small'), words = get('.note-line p')
  const sheet = get('dialog'), status = get('#note-state'), scene = get('.note-scene')
  const replays = get('.note-replays'), restore = get('.note-restore')
  sheet.oncancel = event => { event.preventDefault(); send('resume') }

  function toggle(action, label, glyph) {
    const b = actions[action]
    if (b.dataset.icon === glyph) return
    b.dataset.icon = glyph
    b.setAttribute('aria-label',label)
    b.title=label
    b.querySelector('path').setAttribute('d',paths[glyph])
    write(b.querySelector('span'),label)
  }

  function pause(s) {
    toggle('mute',s.muted ? 'Sound off' : 'Sound on',s.muted ? 'muted' : 'sound')
    write(status,s.replayDone ? 'Replay complete' : s.replaying ? 'Replay paused' : 'Story paused')
    write(scene,`Scene ${number(s.id)} · ${s.title}`)
    hide(actions.resume,!!s.replayDone)
    hide(actions.continue,!s.replaying && !s.replayDone)
    const recovering=!!s.recovering
    if(recovering===restore.hidden){
      hide(restore,!recovering)
      if(sheet.open){
        const focus=recovering?restore.querySelector('p'):s.replayDone?actions.continue:actions.resume
        focus.focus()
      }
    }
    if (sheet.open) return
    for (const section of sheet.querySelectorAll('details')) section.open = false
    replays.parentElement.hidden = !s.unlocked
    write(get('summary span'),`${s.unlocked} / ${s.titles.length}`)
    replays.replaceChildren()
    s.titles.slice(0,s.unlocked).forEach((name, index) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.dataset.action = 'replay'
      b.textContent = `${number(index+1)} · ${name}`
      if (index+1 === s.id) b.setAttribute('aria-current','true')
      b.onclick = () => send('replay',index+1)
      replays.append(b)
    })
    sheet.showModal()
    if(recovering)restore.querySelector('p').focus()
    sheet.scrollTop = 0
  }

  const stopwatch=get('.note-race-clock'),garland=get('.note-gate')
  const mark=new Vector3()
  function ringMarker(point,camera){
    mark.copy(point).applyMatrix4(camera.matrixWorldInverse)
    const side=mark.x<0?-1:1
    if(mark.z>=-.05)return {side,back:true}
    mark.applyMatrix4(camera.projectionMatrix)
    if(Math.abs(mark.x)>.91)return {side}
    const x=50+50*mark.x
    if(mark.y>.57||mark.y<-.55)return {x,y:mark.y>0?25:73,lift:Math.sign(mark.y)}
    return {x,y:50-50*mark.y}
  }
  function flightDisplay(race,camera,target,watch){
    hide(stopwatch,!race&&!watch)
    const marker=target?ringMarker(target,camera):race?.course.marker(race.gate,camera)
    hide(garland,!marker)
    if(watch||race)write(stopwatch,watch||raceClock(race))
    if(!marker)return
    garland.style.left=(marker.x??(marker.side>0?94:6))+'%'
    garland.style.top='max(var(--gate-top, 0px), '+(marker.y??47)+'%)'
    const offscreen=!!marker.side||!!marker.lift
    garland.classList.toggle('offscreen',offscreen)
    garland.classList.toggle('ring',!!target&&!offscreen)
    const arrow=marker.back?(marker.side>0?'↷':'↶'):marker.lift?(marker.lift>0?'↑':'↓'):marker.side>0?'➜':marker.side<0?'←':''
    write(garland,arrow || (target?'':String(race.gate+1)))
  }

  // Leave the film and captions unobstructed once the player is watching.
  // A touch, pointer motion, key or focus restores the controls immediately.
  let interaction=0,lastConversation
  function wake(){
    interaction=performance.now()
    root.classList.remove('watching')
  }
  for(const event of ['pointermove','pointerdown','keydown','focusin'])window.addEventListener(event,wake)
  let previousOpacity,reading
  function render(s,race,camera,cinematic,target,reveal=1) {
    // Use story time for the intertitle, including when paused.
    const titleCard=s.line?.speaker==='Intertitle'
    if(s.line?.text){
      const opacity=Math.min(1,s.elapsed/(titleCard?.68:.153),
        s.auto?Math.max(0,s.line.seconds-s.elapsed)/(titleCard?.46:.128):1)
      reveal*=opacity*opacity*(3-2*opacity)
      if(titleCard)root.style.setProperty('--title-ink',String(reveal))
    }
    if(previousOpacity!==reveal||reading!==!!s.line){
      reading=!!s.line
      const value=reveal===1?'':String(reveal)
      flight.style.opacity=value
      get('.note-top').style.opacity=reading?'':value
      speaker.parentElement.style.opacity=value
      line.style.setProperty('--caption-ink',String(reveal))
      previousOpacity=reveal
    }
    const conversation=s.line?.sequence
    if(lastConversation!==conversation){wake();lastConversation=conversation}
    const quiet=s.line && s.auto && !s.line.answer && !s.paused && !root.matches(':focus-within')
    root.classList.toggle('watching',!!quiet && performance.now()-interaction>3200)
    root.classList.toggle('cinematic',!!cinematic)
    root.classList.toggle('racing',!!race)
    root.classList.toggle('final-credit',s.id===21 && s.locked && !!s.main && !cinematic)
    hide(root,false)
    if(s.paused||s.line||!s.flight)unfold()
    if (s.paused) return pause(s)
    if (sheet.open) sheet.close()
    write(chapter,`${s.replaying ? 'Replay' : 'The Third Note'} · ${number(s.id)}`)
    write(title,s.title)
    hide(actions.skip,!s.line)
    hide(line,!s.line)
    hide(flight,!!s.line)
    const intertitle=s.line?.speaker==='Intertitle'
    root.classList.toggle('intertitle',intertitle)
    root.classList.toggle('clearing',intertitle&&s.id===5)
    if (s.line) {
      hide(speaker.parentElement,!s.line.text)
      line.classList.toggle('listening',!s.line.text)
      write(speaker,intertitle?'Chola Water Gardens':s.line.speaker)
      write(words,s.line.text)
      hide(actions.answer,!s.line.answer)
      if(s.line.answer)write(actions.answer.querySelector('span'),s.line.answer)
      toggle('auto',s.auto ? 'Pause autoplay' : 'Resume autoplay',s.auto ? 'manual' : 'auto')
      return
    }
    flightDisplay(race,camera,target,s.watch)
    write(hint,s.hint)
    write(toast,s.toast)
    hide(tuck,!s.flight)
    hide(reserve,!s.flight||s.energy>.965||s.progress!=null)
    if(!reserve.hidden){
      power.value=s.energy
      write(powerLabel,s.energy<.13?'Glide to recover':'Wing power')
    }
    hide(meter,s.progress == null)
    if (!meter.hidden && meter.value !== s.progress) meter.value = s.progress
    hide(keys,s.locked||s.wingOnly)
    hide(actions.call,!!s.silentCall)
    write(actions.call.querySelector('span'),s.callLabel||'Call')
    actions.call.classList.toggle('ready',!!s.callLabel)
    hide(actions.land,s.locked||s.wingOnly)
    toggle('land',s.perched ? 'Take off' : 'Perch',s.perched ? 'rise' : 'land')
    hide(options,!s.main && !s.alt && !s.extra)
    for (const key of ['main','alt','extra']) {
      hide(actions[key],!s[key])
      write(actions[key].firstElementChild,s[key])
    }
  }
  return {render,get tucking(){return grip!==undefined}}
}
