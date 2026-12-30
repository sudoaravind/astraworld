import {test} from 'node:test'
import assert from 'node:assert/strict'
import {filmTime} from '../web/note/films.mjs'
import {direction} from '../web/note/direction.mjs'

test('manual reading holds just before the next camera cut and never advances the picture past the clip',()=>{
  const film={starts:[0,3.75,6],duration:10}
  assert.deepEqual(filmTime(film,0,2),{time:2,hold:false})
  assert.deepEqual(filmTime(film,0,20),{time:3.7,hold:true})
  assert.deepEqual(filmTime(film,1,0),{time:3.75,hold:false})
  assert.deepEqual(filmTime(film,0,3.74,true),{time:3.74,hold:false})
  assert.deepEqual(filmTime(film,1,0,true),{time:3.75,hold:false})
  assert.deepEqual(filmTime(film,2,10),{time:9.95,hold:true})
  assert.equal(filmTime(film,3,0),null)
})

test('camera motion respects hand-directed marks and holds the last framing on a paused caption',()=>{
  const view={eye:{x:1,y:2,z:3},target:{x:0,y:0,z:0},fov:44}
  const state={id:1,elapsed:0,line:{index:1,seconds:4}}
  const opening=direction(view,state)
  state.elapsed=4
  const final=direction(view,state)
  assert.notDeepEqual(opening.eye,final.eye)
  assert.equal(final.fov,44)
  state.elapsed=20
  assert.deepEqual(direction(view,state),final)
  const authored={...view,directed:true}
  assert.equal(direction(authored,state),authored)
  assert.equal(direction(view,{line:null}),view)
})
