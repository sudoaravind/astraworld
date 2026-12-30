import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeCaptions} from '../web/story/captions.mjs'

const line={at:1,speaker:'Kayal',text:'Will you whistle with me?',seconds:4,elapsed:0}

function setup(t){
  const classes=new Set(), elements=new Map(), actions=[]
  const panel={
    classList:{toggle(name,on){if(on)classes.add(name);else classes.delete(name)}},
    querySelector(selector){
      if(!elements.has(selector))elements.set(selector,{style:{},writes:0,hidden:selector==='footer',
        set textContent(value){this.value=value;this.writes++},
        get textContent(){return this.value}
      })
      return elements.get(selector)
    }
  }
  globalThis.document={
    createElement:()=>panel,
    getElementById:id=>{assert.equal(id,'cinematic');return {append(){}}}
  }
  t.after(()=>{delete globalThis.document})
  const show=makeCaptions({advance:()=>actions.push('next'),toggleAuto:()=>actions.push('toggle')})
  return {show,classes,actions,get:selector=>elements.get(selector)}
}

test('elapsed time updates the timer without repeating the speaker or line to screen readers',t=>{
  const {show,classes,get}=setup(t)
  assert.ok(get('footer').hidden)
  show(line)
  show({...line,elapsed:2})
  assert.equal(get('footer').hidden,false)
  assert.equal(get('.speaker').textContent,'Kayal')
  assert.equal(get('.dialogue').textContent,line.text)
  assert.equal(get('.speaker').writes,1)
  assert.equal(get('.dialogue').writes,1)
  assert.equal(get('.timer').style.strokeDashoffset,.5)
  show({...line,speaker:'Narrator',text:'Two notes, then a wobble.'})
  assert.ok(classes.has('narration'))
  assert.equal(get('.speaker').textContent,'Narrator')
  show(null)
  assert.ok(get('footer').hidden)
  assert.equal(get('.dialogue').textContent,'')
  show(line)
  assert.ok(!classes.has('narration'))
})

test('controls follow playback state and release focus only on pointer activation',t=>{
  const {show,get,actions}=setup(t)
  show(line)
  assert.equal(get('.auto span').textContent,'Pause autoplay')
  let blurs=0
  const currentTarget={blur(){blurs++}}
  get('.auto').onclick({detail:1,currentTarget})
  show(line,false)
  assert.equal(get('.auto span').textContent,'Resume autoplay')
  get('.next').onclick({detail:0,currentTarget})
  assert.deepEqual(actions,['toggle','next'])
  assert.equal(blurs,1)
})
