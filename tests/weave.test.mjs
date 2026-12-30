import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeWeave } from '../web/story/weave.mjs'

// Exercise the public lifecycle and the same input handlers the game uses.
function setup(t) {
  const buttons=[{},{}], cue={}, stitches={}
  const picture={querySelector:()=>stitches,setPointerCapture(){}}
  const panel={
    setAttribute(){},remove(){},
    querySelector:selector=>selector==='svg'?picture:cue,
    querySelectorAll:()=>buttons,
  }
  globalThis.window=new EventTarget()
  globalThis.document={
    body:{append(){}},createElement:()=>panel,querySelector:()=>null,
  }
  const weave=makeWeave()
  t.after(()=>{
    weave.cancel()
    delete globalThis.document
    delete globalThis.window
  })
  function key(code,options={}) {
    const event=Object.assign(new Event('keydown',{cancelable:true}),{code,...options})
    window.dispatchEvent(event)
    return event.defaultPrevented
  }
  return {
    weave,key,picture,cue,
    frame:(paused=false)=>weave.update(1/60,{},paused),
    over:()=>buttons[0].onclick(),under:()=>buttons[1].onclick(),
  }
}

test('the twig takes three fresh passes, keeps good stitches and completes exactly once',t=>{
  const {weave,key,frame,cue}=setup(t)
  assert.equal(weave.active,false)
  weave.start(1)
  assert.equal(weave.active,true)
  assert.equal(key('Escape'),false)
  assert.equal(key('KeyW',{metaKey:true}),false)
  assert.equal(key('ArrowUp',{repeat:true}),true)
  key('ArrowDown')
  assert.match(cue.textContent,/over/)
  assert.equal(key('ArrowUp'),true)
  key('ArrowUp')
  assert.match(cue.textContent,/under/)
  assert.equal(weave.update(86400,{thrust:-1},false),false)
  key('KeyS')
  assert.equal(frame(),false)
  key('KeyW')
  assert.equal(frame(),true)
  assert.equal(weave.active,false)
  assert.equal(frame(),false)
  assert.equal(key('ArrowUp'),false)
})

test('grass starts underneath and alternates for five passes, with no input while paused',t=>{
  const {weave,frame,over,under,key,cue}=setup(t)
  weave.start(5)
  over()
  assert.match(cue.textContent,/under/)
  under()
  const before=cue.textContent
  assert.equal(frame(true),false)
  over()
  key('ArrowUp')
  assert.equal(cue.textContent,before)
  assert.equal(frame(),false)
  over()
  key('ArrowDown')
  over()
  assert.equal(frame(),false)
  under()
  assert.equal(frame(true),false)
  assert.equal(weave.active,true)
  assert.equal(frame(),true)
  assert.equal(frame(),false)
})

test('a continuous swipe follows direction changes and ignores jitter, other fingers and interrupted drags',t=>{
  const {weave,frame,picture,over,cue}=setup(t)
  weave.start(1)
  const down=()=>picture.onpointerdown({button:0,pointerId:1,clientY:100})
  const move=(clientY,pointerId=1)=>picture.onpointermove({pointerId,clientY})
  down()
  move(92)
  move(50,2)
  picture.onpointercancel({pointerId:1})
  move(50)
  assert.match(cue.textContent,/over/)
  down()
  move(74)
  move(40)
  move(70)
  down()
  frame(true)
  frame()
  move(20)
  assert.equal(frame(),false)
  over()
  assert.equal(frame(),true)
})

test('opening the menu blocks events immediately, even before the next frame',t=>{
  const {weave,frame,key,over,cue}=setup(t)
  weave.start(1)
  const before=cue.textContent
  document.querySelector=()=>({open:true})
  assert.equal(key('ArrowUp'),false)
  over()
  assert.equal(cue.textContent,before)
  document.querySelector=()=>null
  document.hidden=true
  key('ArrowUp')
  assert.equal(cue.textContent,before)
  assert.equal(frame(),false)
})

test('cancelling discards pending completion and a new repair always starts fresh',t=>{
  const {weave,frame,key,over,under}=setup(t)
  weave.start(1)
  over()
  under()
  over()
  weave.cancel()
  assert.equal(frame(),false)
  assert.equal(key('ArrowDown'),false)
  weave.start(5)
  under()
  weave.start(1)
  over()
  under()
  assert.equal(frame(),false)
  over()
  assert.equal(frame(),true)
  weave.start(22)
  assert.equal(weave.active,false)
})

test('undoing the binding removes the old stitches and the new fork remembers the choice',t=>{
  const {weave,picture,over,under,cue,frame}=setup(t)
  const count=()=>picture.querySelector('.weave-stitches').innerHTML.split('#b2d45e').length-1
  weave.start(21)
  assert.equal(count(),3)
  over()
  assert.equal(count(),2)
  under()
  over()
  assert.equal(count(),0)
  assert.ok(frame())
  for(const saved of [false,true]){
    weave.start(24,saved)
    assert.match(cue.textContent,saved?/old grass/:/basket strand/)
    for(const pass of saved?[under,over,under,over,under]:[over,under,over])pass()
    assert.equal(count(),saved?5:0)
    assert.ok(frame())
  }
})

test('either first stitch sets the direction of the red leaf on both routes',t=>{
  const {weave,over,under,frame}=setup(t)
  for(const saved of [false,true])for(const first of [over,under]){
    weave.start(24,saved)
    const next=first===over?under:over
    first()
    assert.equal(weave.leafUnder,first===under)
    for(let i=0;i<(saved?2:1);i++){
      next()
      first()
    }
    assert.ok(frame())
  }
})

test('full guide leaves the first stitch to the player and completes the rest',t=>{
  const {weave,under,frame}=setup(t)
  weave.start(24,true,true)
  assert.equal(frame(),false)
  under()
  assert.equal(frame(),true)
  assert.equal(weave.leafUnder,true)
})
