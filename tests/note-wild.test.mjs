import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group,GLTFLoader,DataTexture,MeshBasicMaterial} from '../web/vendor/three.js'
import {buildDistricts} from '../web/gardens/build.mjs'
import {relief,obstacles} from '../web/gardens/ground.mjs'
import {lotusCourt,court} from '../web/gardens/plan.mjs'
import {makeSites,cascadePools} from '../web/story/sites.mjs'
import {makeCampaign,lastScene} from '../web/note/campaign.mjs'
import {scenes} from '../web/note/wild.mjs'

const read=name=>readFileSync(new URL('../web/'+name,import.meta.url))
const {height}=relief(read('gardens/relief.bin'))
const district=new Group()
buildDistricts(district,new MeshBasicMaterial())
const loader=new GLTFLoader()
loader.register(()=>({name:'paint',async loadTexture(){return new DataTexture()}}))
for(const model of ['lotus-court-close','court-garden']){
  const b=read('models/'+model+'.glb')
  const {scene}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
  scene.traverse(n=>{if(n.isMesh)n.userData.solid=model==='lotus-court-close'||/stems|limbs/.test(n.name)})
  scene.position.set(lotusCourt.x,court,lotusCourt.z)
  scene.rotation.y=Math.PI
  district.add(scene)
}
const outdoors={height,water:()=>0,blocked:obstacles(district)}
const sites=makeSites(height)
const chapters=Object.fromEntries(Array.from({length:lastScene},(_,i)=>[i+1,scenes[i+1]??{title:'Other'}]))

function run(id,flags={}){
  let saved=JSON.stringify({id,flags})
  const sounds=[]
  const game=makeCampaign({
    scenes:chapters,gardens:outdoors,sites,outdoors,
    storage:{getItem:()=>saved,setItem(k,v){saved=v}},
    mount(c){
      c.root=new Group()
      district.add(c.root)
      c.sound=(name,position)=>c.cues.push({name,position})
      return {update(){
        sounds.push(...c.cues.splice(0))
      },dispose(){c.root.removeFromParent()}}
    },
  })
  function play(duration=1/60,input={}){
    let ui
    for(let i=0;i<Math.round(duration*60);i++)ui=game.tick(1/60,{...input})
    return ui
  }
  return {game,send:game.send,play,sounds,saved:()=>JSON.parse(saved)}
}

test('the lake waits for the player and no discoveries are required to leave',()=>{
  const {game,send,play}=run(10)
  send('skip')
  assert.equal(play(24).main,'Fly on')
  assert.deepEqual(game.current.flags,{})
  send('main')
  assert.equal(play().id,11)
})

test('frog replies, skimming the water and bringing the chick to its mother are independent',()=>{
  const {game,send,play,saved,sounds}=run(10)
  send('skip')
  send('call')
  play(1.5)
  assert.ok(saved().flags.wildChorus)
  assert.ok(sounds.some(cue=>cue.name==='water'))
  play(.47,{lift:-1,thrust:1})
  play(1.6,{thrust:1})
  assert.ok(saved().flags.wildCarp)
  const c=game.current
  c.spawn({x:-157,y:.54,z:114},{x:-167,y:.54,z:114})
  send('call')
  play(2.6,{thrust:1})
  assert.ok(saved().flags.wildDuck)
  assert.equal(game.current.id,10)
})

test('the banyan and the spray pools respond to a detour without ending free flight',()=>{
  const {game,send,play,saved}=run(10)
  send('skip')
  const c=game.current
  c.spawn(sites.banyan,sites.falls)
  send('call')
  play(.9)
  assert.ok(saved().flags.wildBanyan)
  for(const p of cascadePools.slice(2,4)){
    c.spawn({...p,y:p.y+1.4},sites.lake)
    play(.2)
  }
  assert.ok(saved().flags.wildSpray)
  assert.equal(play().main,'Fly on')
  assert.equal(game.current.id,10)
})

test('a high sprint is blown back, diving and clearing both banks reaches shelter',()=>{
  const {game,send,play}=run(11)
  send('skip')
  play(3.9,{thrust:1,boost:true})
  assert.ok(game.current.g.z<-86,'flying high and fast should exhaust Pip')
  send('restart')
  send('skip')
  const c=game.current
  play(1.72,{thrust:1,lift:-1})
  for(let i=0;i<60 && c.g.z<-16;i++){
    const rise=c.g.z>-80 && c.g.z<-62 || c.g.z>-27
    play(.4,{thrust:1,lift:rise && c.g.y<1.55?1:!rise && c.g.y>1.7?-1:0})
  }
  assert.ok(c.g.z>=-16 || game.current.id===12,'failed to reach the court at '+[c.g.x,c.g.y,c.g.z])
  assert.equal(play().id,12)
})

test('the near bank catches a second failed crossing',()=>{
  const {game,send,play}=run(11)
  send('skip')
  play(1.6,{lift:-1,thrust:1})
  play(4.6,{thrust:1})
  assert.ok(game.current.g.z>-76)
  for(let i=0;i<450 && game.current.g.y<10;i++)play(1/60,{thrust:1,lift:1})
  assert.ok(game.current.g.y>=10)
  for(let i=0;i<180 && game.current.g.y>10;i++)play(1/60,{thrust:1,lift:1})
  assert.equal(game.current.g.z,-66)
  assert.equal(game.current.g.y,1.73)
  game.current.g.x+=30
  assert.equal(play(1/60,{thrust:1}).main,'Try the crossing again')
  send('main')
  const ui=play()
  assert.equal(ui.main,'')
  assert.match(ui.hint,/tank/)
  assert.equal(game.current.g.x,lotusCourt.x)
})

test('both ears support forward, reverse, climb and touch-style takeoff after lingering',()=>{
  for(const wildEar of [-1,1]){
    for(const input of [{thrust:1},{thrust:-1},{lift:1},{lift:1,turn:.4,thrust:.8}]){
      const {game,send,play}=run(13,{wildEar})
      send('skip')
      send('call')
      send('skip')
      send('alt')
      const c=game.current
      const start={...c.g}
      play(.48,input)
      assert.ok(!c.perched && c.distance(start)>.28,'stuck at ear '+wildEar+' on '+JSON.stringify(input))
    }
  }
})

for(const s of [-1,1])test('an echo in the court and a quiet approach to the '+(s===1?'west':'east')+' ear',()=>{
  const {game,send,play,sounds}=run(12)
  send('skip')
  send('call')
  play(.8)
  assert.ok(sounds.some(cue=>cue.name==='reply'))
  assert.equal(game.current.id,12)
  if(s<0)game.current.g.x=lotusCourt.x-1.36
  const ui=play(3.1,{thrust:1})
  assert.equal(ui.main,'Whisper')
  if(s<0){
    send('land')
    assert.ok(play().perched)
  }
  send(s===1?'call':'alt')
  assert.equal(play().id,13)
  const c=game.current
  assert.equal(c.flags.wildEar,s)
  assert.equal(c.flags.wildRelease,s<0)
  assert.ok(sounds.some(cue=>cue.name==='whisper'))
  assert.ok(outdoors.blocked(c.g.x,c.g.y,c.g.z,.164),'Pip is perched on the actual stone')
  assert.ok(!outdoors.blocked(c.g.x,c.g.y,c.g.z),'Pip clears the ear')
  const stone=district.getObjectByName('Nandi')
  assert.ok(c.local.skin && stone.visible)
  assert.notEqual(c.local.skin.geometry.attributes.position,stone.geometry.attributes.position)
  assert.equal(c.root.getObjectByName('Nandhi · eye').parent.visible,false)
  play(2.2)
  assert.ok(c.root.getObjectByName('Nandhi · eye').parent.visible)
  send('skip')
  assert.equal(play().main,'Sing two notes')
  send(s===1?'call':'alt')
  assert.equal(play().line.speaker,'Shiva')
  assert.ok(sounds.some(cue=>cue.name==='bell' && cue.position.z>32))
  assert.ok(sounds.some(cue=>cue.name===(s===1?'pair':'whisper')))
  send('skip')
  assert.equal(play().main,'Fly home')
  send('alt')
  assert.equal(play().id,13)
  const before=c.g.y
  play(.48,{lift:1})
  assert.ok(c.g.y>before+.2,'Pip can leave the ear to explore')
  send('main')
  assert.equal(play().id,14)
})

test('a fresh awakening waits for the chirp, answers from the sanctum and leaves time to linger',()=>{
  const {game,send,play}=run(13)
  const lines=[]
  for(let i=0;i<2;i++){
    while(game.current.line){
      const {speaker,shot,text}=game.current.line
      assert.ok(!outdoors.blocked(shot.eye.x,shot.eye.y,shot.eye.z,.026),speaker+' shot intersects stone')
      if(speaker==='Shiva')assert.ok(shot.target.z>32)
      lines.push(text)
      play(.3)
      send('advance')
    }
    if(!i){
      assert.equal(play(10).main,'Sing two notes')
      send('call')
    }
  }
  assert.match(lines.join(' '),/Gardener taught the Catcher/)
  assert.match(lines.join(' '),/set you free/)
  assert.equal(play(10).id,13)
})

test('the Call on Shiva’s invitation sings immediately and waiting still allows a peep',()=>{
  for(const quiet of [false,true]){
    const {game,send}=run(13)
    for(let i=0;i<4;i++)send('advance')
    assert.equal(game.current.line.answer,'Sing two notes')
    if(quiet)send('advance')
    send(quiet?'alt':'call')
    assert.match(game.current.line.text,quiet?/little peep/:/first bird heard/)
  }
})
