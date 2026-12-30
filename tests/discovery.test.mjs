import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene} from '../web/vendor/three.js'
import {relief} from '../web/gardens/ground.mjs'
import {makeSites} from '../web/story/sites.mjs'
import {Journey, end, saveKey} from '../web/story/journey.mjs'
import {guidedFlight, rest} from '../web/story/flight.mjs'
import {makeDiscovery} from '../web/story/discovery.mjs'

const gardens=relief(readFileSync(new URL('../web/gardens/relief.bin',import.meta.url)))
const sites=makeSites(gardens.height)
const visits=['banyan','falls','palace','lake','temple','market','cloth','field','lotus','basket']
const key='astra.petals.v1'
const originalDocument=globalThis.document

function storage(initial) {
  const data=new Map([[key,initial]])
  return {
    writes:[],
    getItem(name){return data.get(name)},
    setItem(name,value){this.writes.push(name);data.set(name,value)}
  }
}

function element(textContent='') {
  const classes=new Set()
  return {
    textContent,children:[],dataset:{},
    classList:{toggle(name,on){if(on)classes.add(name);else classes.delete(name)},contains:name=>classes.has(name)},
    style:{setProperty(name,value){this[name]=value},removeProperty(name){delete this[name]}},
    append(...nodes){this.children.push(...nodes)},
    setAttribute(name,value){this[name]=value},removeAttribute(name){delete this[name]}
  }
}

function flight(t,save=storage()) {
  const hud=element(), call=element(), places=['Banyan Grove','Waterfall','Story'].map(element)
  globalThis.document={
    getElementById:id=>({hud,call})[id],createElement:()=>element(),
    querySelectorAll:selector=>selector==='#places button'?places:[]
  }
  t.after(()=>{if(originalDocument)globalThis.document=originalDocument;else delete globalThis.document})
  const scene=new Scene(), story=new Journey(save), game={...sites.banyan,heading:0}
  const discovery=makeDiscovery({scene,sites},story)
  const frame={game,mode:story.mode,callAge:0}
  const update=(extra={},dt=.016)=>discovery.update({...frame,mode:story.mode,...extra},dt)
  const badge=hud.children[0]
  return {story,game,save,update,call:discovery.call,button:call,places,badge,
    message:()=>badge.children.map(node=>node.textContent).join(' '),bloom:scene.getObjectByName('Garden petals')}
}

test('only a player call near a landmark collects its petal, once',t=>{
  const {update,call,game,save,button,message,bloom}=flight(t)
  call()
  update()
  assert.match(message(),/Banyan Grove.*Call for a petal/)
  assert.ok(button.classList.contains('petal-ready'))
  game.y+=30
  update()
  call()
  Object.assign(game,sites.start)
  update()
  call()
  assert.deepEqual(save.writes,[])
  Object.assign(game,sites.banyan)
  update()
  call()
  update()
  assert.match(message(),/Petal collected.*1 \/ 10/)
  assert.ok(bloom.visible)
  assert.ok(!button.classList.contains('petal-ready'))
  call()
  assert.deepEqual(save.writes,[key])
  assert.deepEqual(JSON.parse(save.getItem(key)),['banyan'])
})

test('the map tracks the collection across modes and reloads without changing the story',t=>{
  const save=storage()
  save.setItem(saveKey,JSON.stringify({mode:'free',checkpoint:end,finished:true}))
  const first=flight(t,save)
  first.update()
  first.call()
  const second=flight(t,save)
  second.story.select('after')
  const checkpoint=save.getItem(saveKey)
  second.update({aerial:true,paused:true},0)
  assert.match(second.message(),/Garden petals.*1 \/ 10/)
  assert.deepEqual(second.places.map(p=>p.dataset.petal),['found','open',undefined])
  Object.assign(second.game,sites.sapling)
  second.update()
  second.call()
  assert.deepEqual(JSON.parse(save.getItem(key)),['banyan','basket'])
  assert.equal(save.getItem(saveKey),checkpoint)
  second.story.select('story')
  second.story.skip()
  second.update({aerial:true,paused:true},0)
  assert.ok(second.badge.hidden)
  assert.ok(second.places.every(p=>!p.dataset.petal))
})

test('story, scene replays, pause, map, editing and guided motion cannot collect',t=>{
  const {update,story,save,call,button,badge,bloom}=flight(t)
  for(const state of [{paused:true},{aerial:true},{editing:true},{waypoint:'lake'},
    {landing:true},{cinematic:{}},{activity:true},{mode:'story'}]){
    update(state)
    call()
    assert.ok(!button.classList.contains('petal-ready'))
  }
  story.select('story')
  story.skip()
  update()
  call()
  assert.ok(badge.hidden)
  story.select('free')
  update()
  assert.ok(story.watch('opening'))
  call()
  update()
  call()
  assert.ok(badge.hidden)
  assert.equal(save.getItem(key),undefined)
  story.skip()
  update()
  call()
  update({},.45)
  assert.ok(bloom.visible)
  const transforms=bloom.instanceMatrix.array.slice()
  update({paused:true},10)
  assert.ok(!bloom.visible && badge.hidden)
  update({},0)
  assert.ok(bloom.visible && !badge.hidden)
  assert.deepEqual(bloom.instanceMatrix.array,transforms)
  update({},6)
  assert.ok(!bloom.visible && badge.hidden)
})

test('every map arrival is in range, and full bloom unlocks calls anywhere',t=>{
  const {game,update,call,save,message}=flight(t)
  const world={height:gardens.height,blocked:()=>false}
  rest(game,game)
  for(const site of visits){
    const guide=guidedFlight(game,sites[site],world,'visit',site)
    let frames=0
    while(!guide(game,.05))assert.ok(++frames<1000,site)
    update()
    call()
    update()
    assert.ok(JSON.parse(save.getItem(key)).includes(site),site)
  }
  assert.match(message(),/Full bloom.*10 \/ 10/)
  const reload=flight(t,save)
  Object.assign(reload.game,sites.start)
  reload.update()
  reload.call()
  reload.update({},.5)
  assert.ok(reload.bloom.visible)
  assert.ok(reload.bloom.instanceMatrix.array.every(Number.isFinite))
  assert.equal(save.writes.length,visits.length)
})

test('bad and unavailable saves preserve play and never grant unknown petals',t=>{
  for(const data of ['{','null','{}','["falls","falls","nope",3]']){
    const save=storage(data), {update,call}=flight(t,save)
    update()
    call()
    assert.deepEqual(JSON.parse(save.getItem(key)),data.includes('falls')?['falls','banyan']:['banyan'])
  }
  const locked={getItem(){throw Error()},setItem(){throw Error()}}
  const {update,call,message}=flight(t,locked)
  update()
  call()
  update({aerial:true,paused:true},0)
  assert.match(message(),/1 \/ 10.*This visit only/)
})
