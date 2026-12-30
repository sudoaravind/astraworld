const twig={material:'twig',color:'#ffad39',over:[true,false,true]}
const grass={material:'grass',color:'#b2d45e',over:[false,true,false,true,false]}

// A close-up of the loose edge. Keep the first repair in the nest when
// Pip comes back with the grass.
function nest(binding,fork) {
  return `
    <defs>
      <linearGradient id="weave-bowl" x2="0" y2="1">
        <stop stop-color="#cb8550"/><stop offset=".44" stop-color="#78422b"/><stop offset="1" stop-color="#351c20"/>
      </linearGradient>
      <radialGradient id="weave-lining" cy="75%">
        <stop stop-color="#864b31"/><stop offset="1" stop-color="#341d1d"/>
      </radialGradient>
      <linearGradient id="weave-cane" x2=".25" y2="1">
        <stop stop-color="#fff3ad"/><stop offset=".26" stop-color="#c58442"/>
        <stop offset=".7" stop-color="#87442b"/><stop offset="1" stop-color="#e49e53"/>
      </linearGradient>
      <g id="weave-leaf">
        <path fill="#286060" d="M0 0Q17-35 66-23Q39 11 0 0"/>
        <path fill="#6aa076" d="M0 0Q17-35 66-23Q34-23 0 0"/>
        <path stroke="#b2c678" d="M-7 4Q29-21 58-22"/>
      </g>
      <g id="weave-flower">
        ${[0,72,144,216,288].map(a=>`<path transform="rotate(${a})" fill="#f4a3a1" stroke="#ffceae"
          d="M0 1Q-19-18-5-20Q1-18 5-21Q18-19 0 1"/>`).join('')}
        <circle r="7" fill="#c74648"/><circle r="4.5" fill="#ffda78"/>
      </g>
    </defs>
    <path stroke="#663732" stroke-width="19" d="M39 225Q125 143 280 194T576 124"/>
    <path stroke="#be7850" stroke-width="4" d="M20 236Q110 142 280 187T614 80"/>
    <use href="#weave-leaf" transform="translate(152 179) rotate(201) scale(1.9 1.4)"/>
    <use href="#weave-leaf" transform="translate(125 189) rotate(151) scale(1.25)"/>
    <use href="#weave-leaf" transform="translate(536 147) rotate(-37) scale(1.6)"/>
    <use href="#weave-leaf" transform="translate(544 139) rotate(21) scale(1.28)"/>
    <use href="#weave-leaf" transform="translate(470 189) rotate(41) scale(1.7)"/>
    <use href="#weave-flower" transform="translate(561 108) rotate(-12) scale(1.26)"/>
    <use href="#weave-flower" transform="translate(531 78) rotate(17) scale(.74)"/>
    ${fork ? `<path stroke="#462426" stroke-width="32" d="M325 250Q318 163 123 86M321 220Q362 141 524 77"/>
    <path stroke="url(#weave-cane)" stroke-width="23" d="M325 250Q318 163 123 86M321 220Q362 141 524 77"/>
    <path stroke="#efb455" stroke-width="7" d="M90 115Q322 184 550 113"/>` : `
    <path fill="url(#weave-bowl)" d="M85 84C119 3 509-2 552 85C525 273 133 271 85 84"/>
    <ellipse cx="320" cy="83" rx="214" ry="44" fill="url(#weave-lining)"/>
    ${Array.from({length:14},(_,i)=>{
      const tilt=Math.round(36*Math.sin(i*2.4))
      const d=`M${84+tilt} ${82+i*2} Q${300+tilt*3} ${-54+i*6} ${555-tilt} ${86+i}
        M${87+i*4} ${89+i*4+tilt} Q${318-tilt*2} ${198+i*9} ${560-i*4} ${80+i*5-tilt}`
      return `<path d="${d}" stroke="#462426" stroke-width="10"/>
        <path d="${d}" stroke="${['#985139','#d99856','#723b26','#ad6b3d'][i%4]}" stroke-width="7"/>
        <path d="${d}" stroke="#ffce80" stroke-width="1.6" transform="translate(0 -2)" stroke-dasharray="31 14 48 37"/>`
    }).join('')}
    <path stroke="#30191ae6" stroke-width="24" d="M99 105Q312 187 536 106"/>
    <path stroke="#91512e" stroke-width="7" d="M99 94Q320 183 547 90"/>
    <path stroke="#f2be72" stroke-width="2" d="M77 83Q339 186 554 82M141 148Q263 279 502 154"/>
    `}
    ${binding===grass || binding.undo ? `<path stroke="#eeab51" stroke-width="6" d="M87 116Q307 199 530 124"/>
      <path fill="#aaca67" d="M127 128Q91 136 52 172Q63 142 112 124Q69 136 48 133Q83 121 127 123"/>` : ''}
    <path stroke="#6c3020" stroke-width="11" d="M123 126L88 116L55 119M98 119L81 91"/>
    <path stroke="#ffc668" stroke-width="3" d="M123 123L88 113L54 116M98 117L81 91"/>
    <path fill="#cb3332" stroke="#ff9b55" stroke-width="2" d="M83 98Q25 96 12 25Q94 38 83 98"/>
    <path fill="#ff6540" d="M83 98Q25 96 12 25Q41 73 83 98"/>
    <path stroke="#ffca71" stroke-width="2" d="M88 106Q59 66 19 32M42 54L62 55M61 75L57 53M61 75L39 71M44 56L34 55"/>
    <use href="#weave-flower" transform="translate(127 182) rotate(-8) scale(.82)"/>
    <g class="weave-stitches"></g>`
}

function stitches(binding,placed) {
  const width=400/binding.over.length
  const rim=x=>148-24*((x-320)/200)**2
  return binding.over.map((over,i)=>{
    const left=120+i*width, x=left+width/2, right=left+width
    const y=rim(x), bend=y+(over?-30:30)
    const loop=`<path d="M${x-15} ${y-44} q21-9 19 29 t9 58" stroke="#341e1b" stroke-width="22"/>
      <path d="M${x-15} ${y-44} q21-9 19 29 t9 58" stroke="url(#weave-cane)" stroke-width="15"/>
      <path d="M${x-15} ${y-48} q17-6 15 29 t7 61" stroke="#ffd987" stroke-width="2"/>`
    const path=`M${left} ${rim(left)} C${left+width*.32} ${bend} ${right-width*.32} ${bend} ${right} ${rim(right)}`
    const empty=binding.undo ? i<placed : i>=placed
    const thread=empty ? `<path d="${path}" stroke="#ffe5a7" stroke-width="3" stroke-dasharray="3 9"/>` :
      `<g class="${!binding.undo && i===placed-1?'weave-pull':''}">
        <path d="${path}" pathLength="1" stroke="#522419" stroke-width="15"/>
        <path d="${path}" pathLength="1" stroke="${binding.color}" stroke-width="10"/>
        <path d="${path}" pathLength="1" stroke="#fff4a5" stroke-width="3" transform="translate(0 -2)"/>
      </g>`
    return (over?loop+thread:thread+loop)+(i===placed && !(binding.free && !placed) ? `
      <g transform="translate(${x} ${y+(over?-23:23)})">
        <circle r="22" stroke="#ffdb81" stroke-width="2" fill="#58301d"/>
        <circle r="18" fill="#ffe5a0"/>
        <path transform="scale(1 ${over?1:-1})" stroke="#4f291a" stroke-width="4" d="M0 9V-9M-8-1L0-9L8-1"/>
      </g>` : '')
  }).join('')
}

export function makeWeave() {
  const panel=document.createElement('section')
  panel.id='weave'
  panel.setAttribute('aria-label','Weave the nest')
  panel.innerHTML=`
    <svg viewBox="0 0 640 244" aria-hidden="true"></svg>
    <p role="status"></p>
    <div>
      <button type="button" aria-keyshortcuts="ArrowUp W"><kbd aria-hidden="true">↑</kbd>Over</button>
      <button type="button" aria-keyshortcuts="ArrowDown S"><kbd aria-hidden="true">↓</kbd>Under</button>
    </div>`
  const picture=panel.querySelector('svg'), cue=panel.querySelector('p')
  const [over,under]=panel.querySelectorAll('button')
  let leafUnder=false,binding=null,placed=0,swipe=null,repair=0

  function blocked() {
    return !binding || panel.hidden || document.hidden || document.querySelector('#menu[open], #hud.overview')
  }
  function render() {
    const {over,material}=binding
    cue.textContent=placed===over.length ? (binding.undo?'The grass comes free':'Tucked in snugly') :
      over[placed] ? 'Lift the '+material+' over' : 'Slip the '+material+' under'
    if(placed<over.length && repair===21)cue.textContent=over[placed]?'Lift the knot free':'Pull the grass underneath'
    if(placed<over.length && repair===24)cue.textContent=placed
      ? (over[placed]?'Lift '+material+' over':'Slip '+material+' under')
      : 'Start '+material+' over or under to turn the leaf'
    picture.querySelector('.weave-stitches').innerHTML=stitches(binding,placed)
  }
  function pass(up) {
    if(blocked() || placed===binding.over.length)return
    if(binding.free && placed===0){
      binding.over=binding.over.map((_,i)=>i%2?!up:up)
      leafUnder=!up
    }
    if(up!==binding.over[placed]){
      cue.textContent=up?'Try under this loop':'Try over this loop'
      return
    }
    placed=binding.assist?binding.over.length:placed+1
    render()
  }
  over.onclick=()=>pass(true)
  under.onclick=()=>pass(false)

  // Follow changes in direction so a single rising and falling stroke
  // can thread several loops without lifting a finger.
  picture.onpointerdown=e=>{
    if(blocked() || e.button!==0 || swipe)return
    picture.setPointerCapture(e.pointerId)
    swipe={id:e.pointerId,y:e.clientY,sign:0}
  }
  picture.onpointermove=e=>{
    if(blocked() || swipe?.id!==e.pointerId)return
    const dy=swipe.y-e.clientY
    if(Math.abs(dy)>=24 && Math.sign(dy)!==swipe.sign){
      swipe.sign=Math.sign(dy)
      pass(dy>0)
    }
    if(Math.sign(dy)===swipe.sign)swipe.y=e.clientY
  }
  picture.onlostpointercapture=picture.onpointercancel=picture.onpointerup=e=>{
    if(swipe?.id===e.pointerId)swipe=null
  }
  function keydown(e) {
    if(blocked() || e.metaKey || e.altKey || e.ctrlKey || e.isComposing)return
    const up=e.code==='ArrowUp'||e.code==='KeyW'
    if(!up && e.code!=='ArrowDown' && e.code!=='KeyS')return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(!e.repeat)pass(up)
  }
  function close(tied) {
    binding=null
    placed=0
    swipe=null
    window.removeEventListener('keydown',keydown,true)
    panel.inert=tied
    panel.hidden=true
    if(!tied)panel.remove()
  }
  function cancel() { close(false) }
  function start(step,salvaged=false,assist=false) {
    cancel()
    repair=step
    if(step===21)binding={...grass,undo:true,material:'knot',over:[true,false,true]}
    else if(step===24)binding={...(salvaged?grass:twig),free:true,assist,material:salvaged?'the old grass':'the basket strand',color:salvaged?grass.color:'#ffde93'}
    else if(step===1 || step===5)binding=step===1?twig:grass
    else return
    panel.hidden=false
    picture.innerHTML=nest(binding,step===24)
    document.body.append(panel)
    render()
    window.addEventListener('keydown',keydown,true)
  }
  function update(dt,controls,paused,assist=binding?.assist) {
    if(!binding)return false
    if(panel.hidden!==!!paused)panel.hidden=!!paused
    if(binding.free){
      binding.assist=assist
      if(assist && placed)placed=binding.over.length
    }
    if(paused)swipe=null
    if(placed!==binding.over.length || blocked())return false
    close(true)
    return true
  }
  return {start,update,cancel,get leafUnder(){return leafUnder},get active(){return !!binding}}
}
