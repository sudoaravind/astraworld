import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from '../web/vendor/three.js'
import {direction,fitShot} from '../web/note/direction.mjs'
import {chapter,journey,actions,sites,play,stone} from './note-sim.mjs'
import {readSave} from '../web/note/campaign.mjs'
import {offset} from '../web/note/river-camera.mjs'
import {perch} from '../web/note/wild-temple.mjs'
import {parakeet} from '../web/note/palace-hall.mjs'
import {onLining} from '../web/note/home-art.mjs'
import {distance} from '../web/story/flight.mjs'

test('the scarf supports a diving takeoff, with room to pass under the bench',()=>{
  const a=chapter(22,{freeCare:2})
  const {c,s,g}=a
  c.spawn(s.beside,s.spots.pool,true)
  const p=s.spots.mat
  assert.ok(!c.blocked(g.x,g.y,g.z,.068))
  assert.ok(c.blocked(g.x,g.y-.072,g.z,.068))
  assert.ok(c.blocked(p.x-.366,p.y,p.z+.017,.03))
  assert.ok(!c.blocked(p.x,p.y-.31,p.z,.063))
  assert.ok(c.blocked(p.x+.45,p.y-.31,p.z-.171,.063))
  a.step(.13,{thrust:1,lift:-1})
  assert.ok(g.y>=p.y-.003&&g.speed>1)
  a.step(.36,{thrust:1,lift:-1})
  assert.ok(g.y<p.y-.21 && g.z>p.z+.54)
})

function waitForHer(place){
  const a=chapter(21,{riverReunion:place})
  a.c.spawn(offset(a.s.spots.branch,.07,.43,.61),a.s.perch)
  a.tick()
  a.press('main')
  a.until(()=>a.s.phase==='open')
  a.skip()
  a.tick()
  return a
}

test('players can fly home, leave while Mullai waits and return without triggering the song',()=>{
  const a=waitForHer('branch')
  const {s,c,ui}=a
  assert.equal(ui.main,'Whistle two notes')
  assert.equal(ui.extra,'Stay quiet')
  a.step(1.56,{thrust:1,lift:1})
  assert.equal(s.phase,'home')
  assert.ok(!c.perched&&!c.line)
  c.spawn(offset(s.spots.window,1,.4,.71),s.spots.branch)
  a.step(.1)
  assert.equal(ui.alt,'Land at the window')
  a.press('alt')
  a.until(()=>s.phase==='listen')
  assert.ok(c.perched&&c.distance(s.spots.window)<.001)
  a.step(4)
  assert.equal(ui.main,'Whistle two notes')
  assert.equal(c.flags.freeReunion,undefined)
})

for(const original of ['window','branch'])for(const quiet of [true,false]){
  const where=quiet?(original==='window'?'branch':'window'):original
  test(`Pip can ${quiet?'remain quiet':'whistle'} on the ${where} after choosing the ${original}`,()=>{
    const a=waitForHer(original)
    const {c,s,sounds,cast}=a
    if(quiet){
      a.press('alt')
      a.until(()=>s.phase==='listen')
    }
    assert.ok(c.perched&&c.distance(s.spots[where])<.001)
    const song=()=>sounds.filter(e=>e.name==='pair'||e.name==='last').map(e=>[e.name,e.voice])
    assert.deepEqual(song(),[])
    a.press(quiet?'extra':'main')
    if(quiet){
      a.step(1.61)
      assert.deepEqual(song(),[])
      a.step(3.1)
      assert.deepEqual(song(),[['pair','Mullai']])
    }
    a.until(()=>s.phase==='together')
    assert.deepEqual(song(),quiet?[['pair','Mullai'],['last','First bird']]:[['pair','Pip'],['last','Mullai']])
    const {flags}=readSave(a.storage)
    assert.equal(flags.riverReunion,original)
    assert.equal(flags.freeReunion,where)
    assert.equal(flags.freeQuiet,quiet)
    assert.equal(flags.freeDuet,!quiet)
    assert.equal(cast.Royal.pose,true)
    if(where==='window'){
      assert.ok(c.distance(onLining(sites.basket,.021,.021))<.003)
      assert.ok(distance(cast.Royal.position,onLining(sites.basket,-.096,-.018,.0315))<.003)
    }
    a.press('alt')
    a.tick(0)
    assert.equal(a.game.current.id,22)
    assert.ok(a.game.current.perched&&a.game.current.distance(s.spots[where])<.001)
  })
}

test('the optional journey to the swing, calling both birds out and skimming his wake all survive the titles',()=>{
  for(const route of [actions,journey]){
    const a=chapter(21,{riverReunion:'window'},{places:true})
    a.run(route[21],87)
    assert.ok(a.game.transitioning)
    const {flags}=a.c
    assert.equal(!!flags.broughtGreen,route===journey)
    assert.equal(!!flags.calledGreen,route===journey)
    assert.equal(flags.wingSkims??0,route===journey?3:0)
    assert.ok(flags.freeDuet)
    const here=offset(a.g,0,0,0)
    a.tick(0)
    const next=a.game.current
    assert.equal(next.id,22)
    assert.ok(next.g.speed>5&&!next.perched&&next.distance(here)<1e-7)
    a.step(1,{thrust:1,lift:1})
    assert.ok(next.distance(here)>3.5)
    assert.ok(next.distance(a.game.stage.cast.Royal.position)<1.34)
    assert.ok(!a.game.stage.cast.Royal.pose)
  }
})

function visit(a,q,face=sites.safe){
  a.game.current.spawn(q,face)
  return a.tick()
}
function select(a,key='main'){
  a.press(key)
  a.until(()=>!a.game.current.local.glide)
  return a.tick()
}

test('gather a lining, restart mid-delivery, slip off a strand and finish by diving',()=>{
  const a=chapter(22)
  const {straw,down,branch}=a.s.spots
  assert.equal(a.ui.alt,'Build a nest')
  select(a,'alt')
  assert.equal(visit(a,straw).main,'Pluck straw')
  select(a)
  assert.equal(readSave(a.storage).flags.freeCarry,'straw')
  assert.equal(visit(a,branch).main,'Loop the straw')
  select(a)
  assert.equal(a.c.flags.freeRose,1)
  assert.equal(visit(a,down).main,'Gather down')
  select(a)
  a.send('restart')
  const c=a.game.current
  assert.equal(c.flags.freeCarry,'down')
  assert.equal(a.tick().main,'Line the nest')
  assert.equal(select(a).main,'Pull the thread')
  select(a)
  a.step(.85,{lift:1})
  assert.ok(!c.local.pulling)
  assert.equal(c.flags.freeRose,2)
  select(a)
  a.step(.84,{lift:-1})
  a.step(.67)
  assert.ok(c.perched&&c.line)
  assert.equal(readSave(a.storage).flags.freeRose,3)
  a.skip()
  assert.ok(!c.flags.freeCarry)
})

test('the other bird supplies down at the inlet, leaving Pip to thread a real loop around the fork',()=>{
  const a=chapter(22,{freeRose:3})
  const {straw,fork}=a.s.spots
  visit(a,straw)
  select(a)
  assert.equal(a.c.flags.freeTo,'fork')
  visit(a,fork)
  assert.equal(select(a).main,'Thread the fork')
  select(a)
  a.step(.72,{lift:-1})
  assert.equal(a.s.loop.step,0)
  assert.ok(a.g.y>=fork.y)
  a.press('alt')
  assert.ok(!a.s.loop&&!a.c.coasting)
  select(a)
  for(const input of [{thrust:1},{lift:-1},{thrust:-1},{lift:1}]){
    const prior=a.s.loop.step
    a.until(()=>a.s.loop?.step!==prior,2,input)
  }
  assert.equal(a.c.flags.freeInlet,3)
  assert.ok(!a.s.loop&&!a.c.coasting)
  const loaded=play(a.storage)
  loaded.tick(0,{})
  for(const tree of ['Rose','Inlet'])for(const part of ['straw sling','soft lining','roof and woven coat']){
    assert.ok(loaded.current.root.getObjectByName(tree+' · '+part).visible)
  }
})

test('the swallow drinks in peace, tries her wings, then joins Pip on future visits',()=>{
  const a=chapter(22)
  const {s,c}=a, {pool,mat}=s.spots
  a.press('main')
  assert.equal(c.line.text,'Is that my scarf?')
  a.skip()
  assert.equal(visit(a,pool).main,'Scoop water')
  select(a)
  assert.equal(visit(a,mat).main,'Offer a drop')
  select(a)
  a.until(()=>!c.line)
  a.step(1)
  assert.equal(readSave(a.storage).flags.freeCare,1)
  a.step(.25,{lift:1})
  a.step(3)
  assert.equal(c.flags.freeCare,1)
  select(a,'land')
  assert.equal(a.step(3).main,'Lead her out')
  select(a)
  a.step(1,{thrust:1})
  assert.equal(c.flags.freeCare,2)
  assert.ok(c.distance(s.swallow.position)<1.5)
  a.step(1,{thrust:1})
  assert.equal(readSave(a.storage).flags.freeCare,3)
  a.send('restart')
  assert.equal(visit(a,mat).main,'Fly with her')
  select(a)
  a.step(.84,{thrust:1,lift:1})
  const next=a.game.current
  assert.ok(next.distance(next.local.swallow.position)<1.5)
  assert.ok(next.root.getObjectByName('Sanctuary · a rose left behind').visible)
})

test('the returning bird banks clear of Mullai on the descent to the scarf',()=>{
  for(const fps of [20,60,120]){
    const a=chapter(22),{s,cast}=a
    a.press('main')
    a.skip()
    a.tick()
    assert.equal(a.ui.alt,'Sit with her')
    a.press('alt')
    const prev=cast.Royal.position.clone()
    for(let i=0;i<2*fps;i++){
      a.tick(1/fps)
      const q=cast.Royal.position
      assert.ok(Math.hypot(q.x-s.man.x,q.z-s.man.z)>.327,'room for a folded wing')
      assert.ok(prev.distanceTo(q)*fps<13,'smooth flight')
      prev.copy(q)
    }
    assert.ok(cast.Royal.pose)
    assert.ok(distance(cast.Royal.position,s.spots.mat)<.2)
  }
})

test('sitting quietly with the swallow is another way to help, even without a leaf of water',()=>{
  const a=chapter(22)
  visit(a,a.s.spots.mat)
  select(a,'alt')
  a.step(2.84)
  assert.ok(!a.c.flags.freeCare)
  a.step(1.3)
  assert.equal(a.c.flags.freeCare,2)
  assert.equal(a.c.flags.freeWater,false)
  assert.equal(a.ui.main,'Lead her out')
  assert.ok(a.c.root.getObjectByName('Sanctuary · fresh water').visible)
  assert.ok(!a.c.root.getObjectByName('Sanctuary · the empty leaf').visible)
})

test('calling a duckling is optional, skimming beside him is what earns his trust',()=>{
  const a=chapter(22), {pool,branch}=a.s.spots
  visit(a,pool)
  a.press('call')
  assert.equal(a.tick().alt,'Stop playing')
  assert.equal(a.press('alt').main,'Scoop water')
  a.press('call')
  assert.equal(visit(a,branch).main,'Visit the sanctuary')
  assert.ok(!a.s.duck.playing&&!a.c.flags.freeDuck)
  visit(a,pool,offset(pool,0,0,10))
  a.press('call')
  a.step(2)
  assert.ok(!a.c.flags.freeDuck)
  a.step(2,{thrust:1})
  assert.ok(readSave(a.storage).flags.freeDuck)
  a.send('restart')
  assert.equal(visit(a,pool).alt,'Splash again')
})

test('at Nandhi the question changes if Pip went straight home, and the other ear is occupied',()=>{
  for(const previous of [true,false]){
    const a=chapter(22,previous?{wildEar:1}:{})
    visit(a,perch(1))
    select(a)
    assert.equal(a.c.line.text,previous?'I asked her.':'Is there room for two?')
    a.press('advance')
    assert.equal(a.c.line.text,previous?'I see you brought a friend.':'He can have the other ear.')
    a.step(1)
    assert.ok(a.c.perched&&distance(a.cast.Royal.position,perch(-1))<.02)
    assert.ok(readSave(a.storage).flags.freeNandhi)
    a.skip()
    select(a)
    assert.equal(a.c.line.text,'')
  }
})

test('the parakeet, the kite and the original landmarks stay open to visits after the song',()=>{
  const a=chapter(22)
  for(const [spot,key] of [[sites.basket,'freeParakeet'],[sites.falls,'freeFalls'],
    [sites.lake,'freeLake'],[parakeet,'freePalace'],[a.s.visits.child.p,'freeVillage']]){
    visit(a,spot)
    select(a)
    assert.equal(readSave(a.storage).flags[key],true,key)
    if(key==='freeParakeet'){
      assert.ok(a.c.distance(onLining(sites.basket,-.129,.031))<.003)
      assert.equal(a.c.line.text,'')
      a.press('advance')
      assert.equal(a.c.line.speaker,'First bird')
    }
    if(key==='freePalace')assert.equal(a.c.line.text,'It still squeaks.')
    a.skip()
    assert.equal(a.c.lock,false)
  }
  assert.equal(a.c.id,22)
})

function expectVisible(c,...subjects){
  const shot=direction(c.line?.shot??c.shot,c)
  for(const aspect of [390/844,9/16,3/4,1,4/3,3/2,16/9]){
    const {eye,target,fov}=fitShot(shot,aspect)
    const camera=new PerspectiveCamera(fov,aspect,.001,100)
    camera.position.copy(eye)
    camera.lookAt(target.x,target.y,target.z)
    camera.updateMatrixWorld()
    for(const p of subjects){
      const q=new Vector3().copy(p).project(camera)
      assert.ok(Math.abs(q.x)<.97&&Math.abs(q.y)<.91&&Math.abs(q.z)<1,
        'At '+c.time+'s, aspect '+aspect+', screen '+q.toArray())
    }
  }
}

test('both feet grip the bowl for two sips, then the swallow hops back onto the scarf',()=>{
  for(const rate of [24,60,120]){
    const a=chapter(22,{freeCare:1,freeWater:true}),{s,c}=a,{mat}=s.spots
    const bird=c.root.getObjectByName('Barn swallow')
    const head=bird.getObjectByName('Swallow · head')
    const previous=bird.position.clone()
    c.spawn(s.beside,mat,true)
    let drinks=0,wet=false
    for(let i=1;i<=rate*3;i++){
      a.tick(1/rate)
      assert.ok(previous.distanceTo(bird.position)<1.6/rate,'hop without a jump cut')
      previous.copy(bird.position)
      if(c.flags.freeCare===1&&i%3===0)expectVisible(c,c.g,bird.position,offset(mat,-.482,-.008,.017))
      if(c.time<.58||c.time>2.38)continue
      for(const side of [-1,1]){
        const foot=bird.localToWorld(new Vector3(side*.011,-.029,.018)).sub(mat)
        const radius=Math.hypot(foot.x+.366,foot.z-.017)
        assert.ok(radius>.105&&radius<.114&&Math.abs(foot.y-.003)<.001)
      }
      const tip=head.localToWorld(new Vector3(0,-.00426,.0331)).sub(mat)
      assert.ok(tip.y>-.011,'bill is just breaking the surface')
      if(tip.y<=-.008){
        if(!wet)drinks++
        assert.ok(Math.hypot(tip.x+.366,tip.z-.017)<.096)
      }
      wet=tip.y<=-.008
    }
    assert.equal(drinks,2)
    assert.equal(c.flags.freeCare,2)
    assert.ok(distance(bird.position,mat)<.006)
  }
})

test('the close-ups keep the swallow and the abandoned swing in view while reading',()=>{
  const a=chapter(22,{freeCare:1,freeWater:true}),{s,c}=a
  visit(a,s.beside)
  a.press('alt')
  assert.equal(c.line.text,'Look. She’s drinking.')
  for(let i=0;i<49;i++){
    a.step(.1)
    expectVisible(c,s.swallow.position,offset(s.spots.mat,-.366,-.008,.017))
  }
  assert.equal(c.flags.freeCare,1)
  a.skip()
  s.task=null
  visit(a,offset(parakeet,0,0,-.5))
  a.press('main')
  assert.equal(c.line.text,'It still squeaks.')
  for(let i=0;i<25;i++){
    a.step(.1)
    expectVisible(c,offset(parakeet,-.295,-.05,.036),offset(parakeet,-.295,.16,.036))
  }
})

test('the first bird flies clear of the horns to the other ear on Nandhi’s reply',async()=>{
  const solid=await stone()
  for(const side of [-1,1]){
    const a=chapter(22,{},{solid}),{s,c}=a
    visit(a,perch(side))
    a.step(1.2)
    a.press('main')
    a.step(2.12)
    expectVisible(c,c.g)
    a.press('advance')
    for(let i=0;i<=64;i++){
      a.tick()
      const p=s.friend
      assert.ok(!solid(p.x,p.y,p.z,.062),'clipped the carving on frame '+i)
      expectVisible(c,c.g,p)
    }
    assert.ok(distance(s.friend,perch(-side))<.001)
    a.press('advance')
    assert.equal(c.line.text,'')
    expectVisible(c,s.friend)
  }
})
