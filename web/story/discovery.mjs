import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, MeshBasicMaterial, Object3D
} from '../vendor/three.js'

const saveKey='astra.petals.v1'
const petals=[
  {site:'banyan',name:'Banyan Grove',color:'#c8e883'},
  {site:'falls',name:'Waterfall',color:'#86eadf'},
  {site:'palace',name:'Royal Palace',color:'#ffc572'},
  {site:'lake',name:'Lotus Lake',color:'#ffa3bd'},
  {site:'temple',name:'Lotus Court',color:'#fff0bb'},
  {site:'market',name:'River market',color:'#ff947c'},
  {site:'cloth',name:'Village',color:'#fc88a5'},
  {site:'field',name:'Rice fields',color:'#f3dd78'},
  {site:'lotus',name:'Queen’s Garden',color:'#d8b7ff'},
  {site:'basket',name:'Mullai’s cottage',color:'#fff8e7'}
]

function nearby(game,sites) {
  return petals.find(({site})=>{
    const p=sites[site]
    if(game.y>p.y+8 || game.y<p.y-16)return false
    // The palace tour stops over the river, 38 m south of the roof perch.
    const dz=game.z-p.z
    const along=site==='palace' ? Math.max(0,dz,-38-dz) : dz
    return (game.x-p.x)**2+along**2<=13**2
  })
}

function collection(storage) {
  let saved
  try {saved=JSON.parse(storage?.getItem(saveKey))} catch {}
  const found=new Set()
  if(Array.isArray(saved))for(const {site} of petals)if(saved.includes(site))found.add(site)
  return found
}

// A folded petal with a lighter spine. Keep the whole swirl in one draw,
// local to Pip so a fast pass doesn't leave the reward behind the camera.
function makeBloom(scene) {
  const shape=new BufferGeometry()
  shape.setAttribute('position',new Float32BufferAttribute([
    0,-1,0, -.46,.15,0, 0,0,.24, .46,.15,0, 0,1,0
  ],3))
  shape.setAttribute('color',new Float32BufferAttribute([
    .9,.46,.29, 1,.89,.8, 1,1,1, .81,.6,.45, 1,1,1
  ],3))
  shape.setIndex([0,2,1,0,3,2,1,2,4,2,3,4])
  const material=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,toneMapped:false})
  const bloom=new InstancedMesh(shape,material,petals.length*2)
  bloom.name='Garden petals'
  bloom.visible=bloom.frustumCulled=false
  scene.add(bloom)
  const leaf=new Object3D(), color=new Color()
  let age=Infinity
  function scatter(petal) {
    age=0
    for(let i=0;i<bloom.count;i++){
      bloom.setColorAt(i,color.set((petal??petals[i%petals.length]).color))
    }
    bloom.instanceColor.needsUpdate=true
  }
  function update(game,dt) {
    age+=dt
    bloom.visible=!!game && age<1.8
    if(!bloom.visible)return
    bloom.position.copy(game)
    for(let i=0;i<bloom.count;i++){
      const t=Math.max(0,Math.min(1,(age-.08*(i%5))/1.48))
      const angle=i*2.4+t*1.8, r=.04+(.07+.023*Math.sin(4*i))*t
      leaf.position.set(r*Math.cos(angle),.006+t*(.22+.05*Math.cos(i))-.18*t*t,r*Math.sin(angle))
      leaf.rotation.set(i+t*6,angle*2,i*.7-t*4)
      leaf.scale.setScalar(.008*Math.sin(t*Math.PI))
      leaf.updateMatrix()
      bloom.setMatrixAt(i,leaf.matrix)
    }
    bloom.instanceMatrix.needsUpdate=true
  }
  return {scatter,update,reset(){age=Infinity}}
}

function makeBadge(found) {
  const hud=document.getElementById('hud'), call=document.getElementById('call')
  const badge=document.createElement('div'), flower=document.createElement('div')
  const title=document.createElement('strong'), detail=document.createElement('span')
  badge.id='garden-petals'
  badge.hidden=true
  badge.setAttribute('role','status')
  flower.setAttribute('aria-hidden','true')
  const leaves=petals.map((p,i)=>{
    const leaf=document.createElement('i')
    leaf.style.transform='rotate('+i*360/petals.length+'deg)'
    leaf.style.color=p.color
    flower.append(leaf)
    return leaf
  })
  badge.append(flower,title,detail)
  hud.append(badge)
  function markMap(show) {
    for(const button of document.querySelectorAll('#places button')){
      const p=petals.find(p=>p.name===button.textContent)
      if(!p)continue
      if(show){
        button.style.setProperty('--petal',p.color)
        button.dataset.petal=found.has(p.site)?'found':'open'
        button.setAttribute('aria-description',found.has(p.site)?'Petal collected':'Call here to collect a petal')
      }else{
        button.style.removeProperty('--petal')
        delete button.dataset.petal
        button.removeAttribute('aria-description')
      }
    }
  }
  let current
  return function show(kind,petal,temporary) {
    const key=kind+(petal?.site??'')
    if(key===current)return
    if(kind==='map'||current==='map')markMap(kind==='map')
    current=key
    call.classList.toggle('petal-ready',kind==='hint')
    badge.hidden=!kind
    if(!kind)return
    badge.dataset.state=kind
    leaves.forEach((leaf,i)=>leaf.classList.toggle('open',found.has(petals[i].site)))
    const count=found.size+' / '+petals.length
    if(found.size===petals.length){
      title.textContent='Full bloom  ·  '+count
      detail.textContent='Call anywhere to scatter petals'
    }else if(kind==='map'){
      title.textContent='Garden petals  ·  '+count
      detail.textContent='Call at each landmark'
    }else{
      title.textContent=petal.name
      detail.textContent=kind==='hint'?'Call for a petal':'Petal collected  ·  '+count
    }
    if(temporary && kind!=='hint')detail.textContent+='  ·  This visit only'
  }
}

export function makeDiscovery({sites,scene},story) {
  const found=collection(story.storage)
  const bloom=makeBloom(scene), show=makeBadge(found)
  let frame, game, near, hintTime=0, reward, rewardTime=0, temporary=!story.storage
  function exploring(f) {
    return (story.mode==='free'||story.mode==='after') && f.mode===story.mode &&
      !story.cinematic && !story.replay && !f.cinematic && !f.editing && !f.activity
  }
  function active(f) {
    return exploring(f) && !f.paused && !f.aerial && !f.waypoint && !f.landing
  }
  function call() {
    if(!frame || !active(frame))return
    const petal=nearby(frame.game,sites)
    if(petal && !found.has(petal.site)){
      found.add(petal.site)
      if(story.storage){
        try {
          story.storage.setItem(saveKey,JSON.stringify([...found]))
          temporary=false
        }catch {temporary=true}
      }
      reward=petal
      rewardTime=5
    }
    if(found.size===petals.length)bloom.scatter()
    else if(petal)bloom.scatter(petal)
  }
  function update(f,dt) {
    frame=f
    const enabled=exploring(f)
    if(!enabled || game!==f.game || f.waypoint){
      near=null
      rewardTime=0
      bloom.reset()
    }
    game=f.game
    if(!active(f)){
      bloom.update(null,0)
      return show(enabled && f.aerial?'map':'',null,temporary)
    }
    bloom.update(game,dt)
    const petal=nearby(game,sites)
    if(near!==petal){
      near=petal
      hintTime=7
    }
    hintTime-=dt
    rewardTime-=dt
    if(rewardTime>0)show('reward',reward,temporary)
    else if(near && !found.has(near.site) && hintTime>0)show('hint',near)
    else show('')
  }
  return {update,call}
}
