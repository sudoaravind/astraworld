import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {PerspectiveCamera,Vector3} from '../web/vendor/three.js'
import {direction,fitShot} from '../web/note/direction.mjs'
import {mouth} from '../web/note/palace-echo.mjs'
import {readSave,lastScene} from '../web/note/campaign.mjs'
import {gardenTakeSeconds,performanceClock,journeyClock} from '../web/note/capture.mjs'
import {play,read,memory,actions,journey,quiet,stone} from './note-sim.mjs'

test('the first whistle and the water surge keep both ends of the action in view',async()=>{
  const solid=await stone()
  for(const id of [1,8]){
    const flags=id===8?{pipPalaceEntry:'arcade'}:{}
    const game=play(memory({id,flags}),{places:true,solid})
    const next=performanceClock(game,game.send)
    const c=game.current,s=c.local
    let frames=0
    for(let i=0;i<60*33&&!game.transitioning;i++){
      next(i?1/60:0,journey[id])
      const whistle=s.phase==='listen'&&c.time-s.taught<1.1
      const surge=s.phase==='song'&&c.line?.index===0
      if(!whistle&&!surge){
        if(frames)break
        continue
      }
      const mark=whistle?
        {x:s.man.x-.05,y:s.man.y+1.46,z:s.man.z-.109}:
        {...mouth,x:mouth.x-.112}
      const original=c.camera.aspect
      for(const aspect of [390/844,9/16,3/4,1,4/3,3/2,16/9]){
        c.camera.aspect=aspect
        const shot=fitShot(direction(c.line?.shot??c.shot,c),aspect)
        const camera=new PerspectiveCamera(shot.fov,aspect,.001,100)
        camera.position.copy(shot.eye)
        camera.lookAt(shot.target.x,shot.target.y,shot.target.z)
        camera.updateMatrixWorld()
        for(const subject of [mark,c.g]){
          const p=new Vector3().copy(subject).project(camera)
          assert.ok(Math.abs(p.x)<.96&&Math.abs(p.y)<.8&&Math.abs(p.z)<1,
            'Chapter '+id+' at '+c.time+'s, aspect '+aspect+', screen '+p.toArray())
        }
      }
      c.camera.aspect=original
      frames++
    }
    assert.ok(frames>=(id===1?60:165),'Missing the two-shot in chapter '+id)
  }
})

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
  const opening=c.line
  assert.equal(opening.text,'')
  for(let i=0;i<31;i++)game.tick(.1,{})
  const first=c.line
  assert.equal(first.answer,'Peep')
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
  send('call')
  send('skip')
  assert.equal(game.tick(0,{}).main,'Let her help')
  send('main')
  for(let i=0;i<9;i++)game.tick(.1,{})
  assert.ok(c.local.lifting)
  assert.ok(c.line)
  send('skip')
  assert.equal(c.local.phase,'nurse')
  assert.ok(c.line)
  send('skip')
  assert.equal(game.tick(0,{}).main,'Sip nectar')
  send('mute')
  send('restart')
  const state=game.tick(0,{})
  assert.equal(state.line.text,opening.text)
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

function perform(game,fps,events=actions[game.current.id],sequences=new Set(),continuous=false){
  const c=game.current, advance=performanceClock(game,game.send)
  assert.ok(events?.length,'Controls for scene '+c.id)
  for(let n=0;n<fps*(c.id===lastScene?continuous?gardenTakeSeconds:60:120);n++){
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
      const game=play(memory({id,flags}),{places:id===10})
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
      const game=play(memory({id,flags}),{places:id===10})
      game.tick(0,{})
      perform(game,60,events,expected)
    }
    const recorded=new Set(clips.map(clip=>clip.sequence))
    assert.equal(recorded.size,clips.length,'Duplicate conversations in '+folder)
    assert.deepEqual(recorded,expected,'Rebuild with make films SCENES='+id)
    const files=readdirSync(new URL('../'+folder,import.meta.url)).filter(file=>file.endsWith('.mp4'))
    assert.deepEqual(files.sort(),[...new Set(clips.map(clip=>clip.file))].sort(),folder)
    for(const clip of clips){
      assert.equal(clip.starts.length,JSON.parse(clip.sequence).length-1)
      assert.equal(clip.starts[0],0)
      const path=fileURLToPath(new URL('../'+folder+clip.file,import.meta.url))
      const bytes=readFileSync(path)
      assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,16)+'.mp4',clip.file,path)
      assert.ok(bytes.indexOf('moov')>0&&bytes.indexOf('moov')<bytes.indexOf('mdat'),path)
      const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',path]))
      assert.equal(streams.length,1,'Film sound belongs to the game')
      const [video]=streams
      assert.equal(video.codec_name,'h264')
      assert.equal(video.pix_fmt,'yuv420p')
      for(const tag of ['color_space','color_transfer','color_primaries'])assert.equal(video[tag],'bt709',path)
      assert.equal(video.color_range,'tv',path)
      assert.ok(Math.abs(video.width*9/16-video.height)<=1,path)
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

// A standalone recording can succeed even if choices from an earlier
// chapter select a different shot. Exercise both routes against the index.
function continueJourney(game,fps,events){
  const shots=new Set()
  const folder='web/films/'+String(game.current.id).padStart(2,'0')+'/'
  perform(game,fps,events,shots,true)
  if(!process.env.NOTE_CHECK_FILMS)return
  const available=new Set(JSON.parse(read(folder+'index.json')).map(clip=>clip.sequence))
  for(const shot of shots)assert.ok(available.has(shot),'Missing performance in '+folder+shot)
}

test('a fresh save can play all 22 scenes, roll credits and reload in the sanctuary',async()=>{
  const storage=memory()
  const game=play(storage,{solid:await stone(),places:true})
  for(let id=1;id<=lastScene;id++){
    const state=game.tick(0,{})
    assert.equal(state.id,id)
    assert.equal(state.unlocked,id)
    continueJourney(game,24,journey[id])
  }
  const resumed=play(storage)
  assert.equal(resumed.current.id,22)
  assert.ok(resumed.current.flags.freeDuet)
  const {flags}=resumed.current
  for(const key of ['wildDuck','wildChorus','wildCarp','wildOutlet','wildTailwind','freeWater','freeDuck','freeParakeet','handPulled'])assert.equal(flags[key],true,key)
  for(const key of ['wingSkims','freeRose','freeInlet','freeCare'])assert.equal(flags[key],3,key)
  assert.match(resumed.tick(.1,{}).main,/Mullai/)
})

test('the quiet route needs no races, scouting or offering, including after reload',async()=>{
  const storage=memory()
  const game=play(storage,{solid:await stone(),places:true})
  for(let id=1;id<=lastScene;id++){
    const ui=game.tick(0,{})
    assert.equal(ui.id,id)
    continueJourney(game,30,quiet[id])
  }
  const {flags,id}=play(storage).current
  assert.equal(id,lastScene)
  for(const key of ['sawBolt','mangoJuice','wildDuck','sharedNectar','freeDuet','inletRace','freeSwing'])assert.ok(!flags[key],key)
  for(const key of ['wildAskedWing','handPulled','freeQuiet','freeParakeet','freeWater'])assert.equal(flags[key],true,key)
  for(const key of ['riverReunion','freeReunion'])assert.equal(flags[key],'branch',key)
  for(const key of ['freeCare','freeInlet','freeRose'])assert.equal(flags[key],3,key)
})

test('a continuous camera roll follows the same save through the credits and epilogue',async()=>{
  const solid=await stone()
  for(const [route,fps] of [[journey,60],[quiet,24]]){
    const game=play(memory(),{solid,places:true})
    const clock=journeyClock(game,game.send),chapters=[]
    let elapsed=0
    for(let n=0;n<fps*960;n++){
      const frame=clock(n?1/fps:0,route)
      elapsed+=frame.elapsed
      assert.ok(Math.abs(elapsed-n/fps)<1/60+1e-6)
      const {id,time}=game.current
      assert.equal(frame.state.id,id)
      if(chapters.at(-1)!==id)chapters.push(id)
      if(id===lastScene&&time>=gardenTakeSeconds)break
    }
    assert.deepEqual(chapters,Array.from({length:lastScene},(_,i)=>i+1))
    assert.equal(game.current.flags.freeParakeet,true)
    assert.equal(game.current.flags.freeReunion,route===quiet?'branch':'window')
  }
})

test('export frame rate does not change steering around the river pier',()=>{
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

test('legacy crossing flags cannot turn into a distance on the score display',()=>{
  for(const v of [false,true,'11',null,4.9,-10,{}]){
    const save=readSave(memory({id:22,flags:{riverSkim:v},starts:{4:{riverSkim:v}}}))
    assert.equal(save.flags.riverSkim,undefined)
    assert.equal(save.starts[4].riverSkim,undefined)
    if(typeof v==='boolean')assert.equal(save.flags.skimmedCrossing,v)
  }
  const fixed=readSave(memory({id:22,flags:{riverSkim:true},
    starts:{4:{riverSkim:8.43},5:{riverSkim:40.12},15:{riverSkim:39.1},16:{riverSkim:true}}}))
  assert.equal(fixed.flags.riverSkim,40.12)
  assert.equal(fixed.starts[16].skimmedCrossing,true)
  assert.equal(fixed.starts[16].riverSkim,undefined)
})

test('either crossing preserves the skim record through reload and a longer garden rematch',()=>{
  for(const skim of [false,true]){
    const storage=memory({id:15,flags:{riverSkim:22.3,inletRace:{time:4.68}}})
    const game=play(storage)
    const c=game.current
    game.send('skip')
    if(skim){
      c.spawn({x:10,y:.37,z:55.4},{x:0,z:55.4})
      c.g.speed=5
      game.tick(1/60,{thrust:1})
    }
    c.spawn({x:-14.7,y:1,z:63.68})
    game.tick(1/60,{})
    assert.ok(game.transitioning)
    game.tick(0,{})
    const saved=readSave(storage)
    assert.equal(saved.id,16)
    assert.equal(saved.flags.skimmedCrossing,skim)
    assert.equal(saved.flags.riverSkim,22.3)
    const home=memory({...saved,id:22})
    const replay=play(home)
    replay.current.revisit(4)
    assert.ok(replay.current.activity)
    assert.equal(replay.current.flags.riverSkim,22.3)
    assert.equal(replay.current.local.high,true)
    const race=journey[4].filter(q=>q.at>=12.51&&q.at<18.07).map(q=>({...q,at:q.at-12.51}))
    delete race[0].key
    const advance=performanceClock(replay,replay.send)
    for(let i=0;i<600;i++)advance(i?1/60:0,race)
    assert.equal(replay.current.local.phase,'rest')
    replay.current.spawn({x:30,y:.24,z:-54.4},{x:-20,z:-54.4})
    for(let i=0;i<220;i++)replay.tick(1/60,{thrust:1,boost:true})
    assert.match(replay.tick(0,{}).hint,/Best +22\.3 m/)
    replay.send('main')
    assert.equal(replay.tick(0,{}).id,22)
    assert.ok(readSave(home).flags.riverSkim>30)
    replay.send('replay',4)
    perform(replay,60,journey[4])
    assert.ok(readSave(home).flags.riverSkim>70)
    assert.equal(readSave(home).flags.skimmedCrossing,skim)
  }
})
