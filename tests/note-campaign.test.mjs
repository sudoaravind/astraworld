import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {Group,PerspectiveCamera} from '../web/vendor/three.js'
import {obstacles,relief} from '../web/gardens/ground.mjs'
import flowering from '../web/gardens/flowering.mjs'
import cascades,{cascadeSurfaces} from '../web/gardens/cascades.mjs'
import {makeLandmarks} from '../web/story/landmarks.mjs'
import {makeSites} from '../web/story/sites.mjs'
import {makeCampaign,readSave,saveKey,lastScene} from '../web/note/campaign.mjs'
import {performanceClock} from '../web/note/capture.mjs'
import {scenes} from '../web/note/scenes.mjs'

function memory(initial){
  let value=JSON.stringify(initial)
  return {
    getItem(key){assert.equal(key,saveKey);return value},
    setItem(key,data){assert.equal(key,saveKey);value=data},
  }
}

const read=name=>readFileSync(new URL('../'+name,import.meta.url))
const actions=JSON.parse(read('tools/performances.json'))
const gardens=relief(read('web/gardens/relief.bin'))
const sites=makeSites(gardens.height), scene=new Group()
flowering(scene,null,gardens.height)
const pools=cascadeSurfaces(cascades(scene,null,gardens.height))
const blocked=obstacles(scene)
const landmarks=makeLandmarks({scene,sites,gardens})
const outdoors={
  water:pools.water,
  height:(x,z)=>Math.max(gardens.height(x,z),pools.water(x,z),pools.bank(x,z)),
  blocked:(...args)=>blocked(...args)||landmarks.blocked(...args),
}

// Use real levels, collisions, shot selection and inputs. Stand in for the GPU,
// the audio output and the animated cast, which have their own test suite.
function play(storage){
  return makeCampaign({
    scenes,storage,sites,gardens:{...gardens,blocked},outdoors,camera:new PerspectiveCamera(55,16/9),
    mount(c){
      const cast={}
      c.root=new Group()
      c.sound=(name,position)=>c.cues.push({name,position})
      c.actor=c.bird=(name,pos,yaw)=>{
        const actor=cast[name]??=new Group()
        actor.position.copy(pos)
        actor.rotation.y=yaw
        actor.visible=true
        return actor
      }
      return {dispose(){},update(){c.cues.length=0}}
    }
  })
}

test('missing, unreadable and invalid checkpoints start in the prologue',()=>{
  for(const storage of [null,memory({id:1.1}),memory({id:23}),memory({id:'8'}),
      {getItem(){throw Error('disabled')}},{getItem(){return '{'}}]){
    assert.equal(readSave(storage).id,1)
  }
  const game=play({setItem(){throw Error('quota')}})
  assert.match(game.tick(0,{}).toast,/page stays open/)
})

test('the conversation clock respects pause, single steps, nested skips and restart',()=>{
  const storage=memory({auto:false})
  const game=play(storage)
  const {send,current:c}=game
  const first=c.line
  for(let i=0;i<100;i++)game.tick(.1,{thrust:1})
  assert.equal(c.line,first)
  assert.equal(c.t,0)
  send('pause')
  const before=c.time
  send('skip')
  game.tick(.1,{})
  assert.equal(c.time,before)
  assert.equal(c.line,first)
  send('resume')
  send('advance')
  assert.notEqual(c.line,first)
  send('skip')
  send('call')
  send('skip')
  assert.ok(c.line)
  send('skip')
  assert.equal(game.tick(0,{}).main,'Sip nectar')
  send('mute')
  send('restart')
  const state=game.tick(0,{})
  assert.equal(state.line.text,first.text)
  assert.equal(state.auto,false)
  assert.equal(readSave(storage).muted,true)
})

test('an unlocked replay uses the original choices, never overwrites progression and returns to the saved scene',()=>{
  const storage=memory({id:6,flags:{future:true},starts:{5:{past:true}}})
  const game=play(storage)
  game.send('replay',7)
  assert.equal(game.current.id,6)
  game.send('replay',5)
  assert.deepEqual(game.current.flags,{past:true})
  game.current.flags.future=false
  game.current.save()
  game.send('restart')
  assert.deepEqual(game.current.flags,{past:true})
  game.send('skip')
  game.current.next()
  game.send('call')
  assert.equal(game.tick(.05,{}).replayDone,true)
  game.send('resume')
  assert.equal(game.current.id,6)
  assert.equal(game.paused,false)
  assert.deepEqual(readSave(storage).flags,{future:true})
})

function perform(game,fps,events=actions[game.current.id],sequences=new Set()){
  const c=game.current, advance=performanceClock(game,game.send)
  assert.ok(events?.length,'Controls for scene '+c.id)
  for(let n=0;n<fps*(c.id===lastScene?27:120);n++){
    if(c.line)sequences.add(c.line.sequence)
    if(!advance(n?1/fps:0,events)||game.transitioning)break
    if(!Number.isFinite(c.g.x+c.g.y+c.g.z))assert.fail('Invalid position in scene '+c.id)
  }
  assert.equal(game.transitioning,c.id!==lastScene,'Scene '+c.id+' at '+fps+' fps')
  return [c.g.x,c.g.y,c.g.z,c.t]
}

test('each alternate take reaches the end and contributes distinct film footage',()=>{
  for(const [key,variants] of Object.entries(JSON.parse(read('tools/film-variants.json')))){
    const id=Number(key),sequences=new Set()
    for(const {flags,events} of [{},...variants]){
      const before=sequences.size
      const game=play(memory({id,flags}))
      game.tick(0,{})
      perform(game,60,events,sequences)
      assert.ok(sequences.size>before,'Redundant take for scene '+id)
    }
  }
})

// Artists can run the game and the normal test suite without encoding a film.
// Before sharing a build, check every route against the actual media on disk.
if(process.env.NOTE_CHECK_FILMS){
  const choices=JSON.parse(read('tools/film-variants.json'))
  for(let id=1;id<=lastScene;id++)test('published films for scene '+id,()=>{
    const folder='web/films/'+String(id).padStart(2,'0')+'/'
    const clips=JSON.parse(read(folder+'index.json'))
    const expected=new Set()
    for(const {flags,events} of [{},...choices[id]??[]]){
      const game=play(memory({id,flags}))
      game.tick(0,{})
      perform(game,60,events,expected)
    }
    const recorded=new Set(clips.map(clip=>clip.sequence))
    assert.equal(recorded.size,clips.length,'Duplicate conversations in '+folder)
    assert.deepEqual(recorded,expected,'Rebuild with make films SCENES='+id)
    for(const clip of clips){
      assert.equal(clip.starts.length,JSON.parse(clip.sequence).length-1)
      assert.equal(clip.starts[0],0)
      const path=fileURLToPath(new URL('../'+folder+clip.file,import.meta.url))
      const {streams:[video]}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',path]))
      assert.equal(video.codec_name,'h264')
      const [n,d]=video.avg_frame_rate.split('/').map(Number)
      assert.equal(Number(video.nb_frames),Math.round(clip.duration*n/d),path)
      assert.ok(Math.abs(Number(video.duration)-clip.duration)<.001,path)
      for(const [i,start] of clip.starts.entries()){
        assert.ok(start<(clip.starts[i+1]??clip.duration),path)
        assert.ok(Math.abs(start*n/d-Math.round(start*n/d))<.001,path)
      }
    }
  })
}

test('a fresh save can play all 22 scenes, roll credits and reload in the sanctuary',()=>{
  const storage=memory()
  const game=play(storage)
  for(let id=1;id<=lastScene;id++){
    const state=game.tick(0,{})
    assert.equal(state.id,id)
    assert.equal(state.unlocked,id)
    perform(game,24)
  }
  const resumed=play(storage)
  assert.equal(resumed.current.id,22)
  assert.ok(resumed.current.flags.freeDuet)
  assert.match(resumed.tick(.1,{}).alt,/nest/i)
})

test('export frame rate does not change steering through the river patrols',()=>{
  const end=fps=>perform(play(memory({id:16})),fps)
  const target=end(60)
  for(const rate of [10,15,24,29,30])assert.deepEqual(end(rate),target)
})

test('every recording can also start from its own rehearsal checkpoint',()=>{
  for(let id=1;id<=lastScene;id++){
    const game=play(memory({id}))
    game.tick(0,{})
    perform(game,15)
  }
})
