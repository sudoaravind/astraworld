const labels={auto:'Auto',low:'Low',balanced:'Balanced',high:'High'}
const storageKey='pip-graphics'

// Pick once per launch. Rotation, zoom and attaching a mouse must not
// rebuild a running game or switch the set of models under the player.
export function recommendGraphics({mobile,coarse,touch,shortSide,cores,memory,saveData,pixels}){
  if(mobile || coarse || (touch && shortSide<=600) || saveData ||
     (cores>0 && cores<=4) || (memory>0 && memory<=4))return 'low'
  if(cores>=8 && pixels<=3840*2160)return 'high'
  return 'balanced'
}

export function graphicsProfile(options,saved,automatic){
  const query=options.get('quality')
  const choice=Object.hasOwn(labels,query)?query:Object.hasOwn(labels,saved)?saved:'auto'
  const level=choice==='auto'?automatic:choice
  return {choice,automatic,level,low:level==='low',full:level==='high',
    painted:level!=='low' && options.get('paint')!=='off'}
}

export function deviceGraphics(){
  const automatic=recommendGraphics({
    mobile:navigator.userAgentData?.mobile,
    coarse:matchMedia('(pointer: coarse)').matches,
    touch:navigator.maxTouchPoints>0,
    shortSide:Math.min(screen.width,screen.height),
    cores:navigator.hardwareConcurrency,
    memory:navigator.deviceMemory,
    saveData:navigator.connection?.saveData,
    pixels:innerWidth*innerHeight*(window.devicePixelRatio||1)**2,
  })
  let saved
  try{saved=localStorage.getItem(storageKey)}catch{}
  return graphicsProfile(new URLSearchParams(location.search),saved,automatic)
}

function apply(choice){
  const url=new URL(location.href)
  // A link overrides the saved preference only until the player chooses.
  try{
    localStorage.setItem(storageKey,choice)
    url.searchParams.delete('quality')
  }catch{
    url.searchParams.set('quality',choice)
  }
  if(url.href===location.href)location.reload()
  else location.replace(url)
}

export function graphicsControl(container,graphics){
  const loading=container.id==='load-graphics'
  container.innerHTML=`
    <label>
      <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8m-4-3v3M3 15l5-5 4 4 3-3 6 6"/><circle cx="16" cy="8" r="1"/></svg>
      Graphics
      <select aria-label="Graphics"></select>
    </label>
    <div class="graphics-change">
      <span></span>
      <button type="button">Apply &amp; reload</button>
    </div>`
  const select=container.querySelector('select')
  for(const [key,title] of Object.entries(labels)){
    select.add(new Option(key==='auto'?title+' · '+labels[graphics.automatic]:title,key))
  }
  const change=container.querySelector('.graphics-change')
  const hint=change.querySelector('span')
  const button=change.querySelector('button')
  select.value=graphics.choice
  hint.id=container.id+'-hint'
  select.setAttribute('aria-describedby',hint.id)
  if(loading){
    hint.textContent='Low uses less memory. Changing levels reloads the game.'
    button.remove()
    select.onchange=()=>apply(select.value)
  }else{
    const options=new URLSearchParams(location.search)
    const story=options.get('mode')
    hint.textContent=story==='story'?'Reloading restarts the scene.':
      story==='flood'?'Reloading returns to your last save.':
      options.get('start')==='mullai'?'Reloading restarts the walk.':'Reloading restarts this flight.'
    select.onchange=()=>{change.hidden=select.value===graphics.choice}
    button.onclick=()=>apply(select.value)
    function reset(){
      select.value=graphics.choice
      change.hidden=true
    }
    reset()
    container.closest('dialog').addEventListener('close',reset)
    return reset
  }
}
