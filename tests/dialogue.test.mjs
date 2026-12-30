import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dialogueFor} from '../web/story/dialogue.mjs'
import {Journey, scenes} from '../web/story/journey.mjs'
import {makeReading} from '../web/story/reading.mjs'

const scene = id => scenes.find(s => s.id===id)
const words = (id,outcome) => dialogueFor(scene(id),outcome).map(c => c.text).join(' ')
const choices = [false,true]

test('every scene has ordered, readable lines for the cast on each route', () => {
  const cast = new Set(['Mullai','Pip','Kayal','Ilango','Ravi','Leela','Dev','Tara','Uma','Balu','Asha','Narrator'])
  for (const salvaged of choices) for (const lotus of choices) for (const relay of choices) {
    for (const cut of scenes) {
      const cues = dialogueFor(cut,{salvaged,lotus,relay})
      assert.ok(cues.length,cut.id)
      let previous = 0
      for (const {speaker,text,at,seconds} of cues) {
        assert.ok(cast.has(speaker),speaker)
        assert.ok(at>=previous && at<cut.duration,cut.id)
        previous = at
        assert.ok(text.trim() && text===text.trim() && text.length<=72,text)
        assert.ok(seconds>=3 && seconds<=6,text)
        assert.ok(text.length/seconds<=15 && text.split(' ').length/seconds<=3,text)
      }
    }
  }
})

test('the welcome introduces the family, the first repair and the signal before danger', () => {
  const opening = dialogueFor(scene('opening'))
  assert.ok(opening.every(c => c.at>2.65))
  for (const speaker of ['Kayal','Ilango','Mullai']) assert.ok(opening.some(c => c.speaker===speaker))
  assert.match(words('opening'),/Pip.*sunbird.*nest.*twig.*red leaf.*whistle/i)
  assert.match(words('duet'),/supper.*promise.*palace roof.*lake/i)
  assert.match(words('bank'),/tree.*oar.*Ravi.*children/i)
})

test('the crew hear the chosen warning and Kayal accounts for the flowers she has', () => {
  const direct = {lotus:true,relay:false}
  const bells = {lotus:true,relay:true}
  assert.match(words('workers',direct),/lotus in my hat/i)
  assert.match(words('workers',bells),/three bells/i)
  assert.doesNotMatch(words('workers',bells),/lotus/i)
  assert.match(words('launch',bells),/both flowers/i)
  assert.match(words('launch',direct),/Appa has a lotus/i)
  assert.notEqual(words('crossing',direct),words('crossing',bells))
  for (const relay of choices) for (const id of ['valley','workers','launch','crossing']) {
    assert.doesNotMatch(words(id,{relay,lotus:false}),/lotus|flower/i)
  }
})

// Exercise the same clock the game uses. Live shots can start partway through
// the replay or stop early so Pip can fly before the next shot.
function play(cut,outcome) {
  const reading = makeReading(dialogueFor)
  const lines = []
  let last
  for (let frame=0; frame<2000 && cut.t<cut.duration; frame++) {
    cut.t += reading.update(cut,outcome,.05)
    if (reading.line && reading.line!==last) {
      last = reading.line
      assert.ok(Math.abs(cut.t-last.at)<1e-6,cut.id)
      lines.push(last.text)
    }
  }
  assert.ok(cut.t>=cut.duration,cut.id)
  return lines
}

test('live gate starts at the wheel and only the braced route lingers on the broken oar', () => {
  for (const salvaged of choices) {
    const story = new Journey()
    story.checkpoint = 22
    story.salvaged = salvaged
    story.beginScene()
    const live = play(story.cinematic,story.outcome)
    const replay = play({...scene('gate'),t:0},story.outcome)
    assert.match(replay[0],/Ready/)
    assert.deepEqual(live,replay.slice(1,salvaged ? undefined : -2))
    assert.match(live.join(' '),salvaged ? /one notch.*carve you another/i : /all the way up/i)
  }
})

test('the two live tree scenes together tell the full replay, with the right offering', () => {
  for (const salvaged of choices) {
    const story = new Journey()
    story.checkpoint = 24
    story.mode = 'story'
    story.salvaged = salvaged
    story.beginScene()
    const tree = play(story.cinematic,story.outcome)
    story.skip()
    assert.ok(story.receiveBinding())
    const gift = play(story.cinematic,story.outcome)
    assert.deepEqual([...tree,...gift],play({...scene('fall'),t:0},story.outcome))
    assert.match(tree.join(' '),salvaged ? /roots held.*whistle/i : /planted.*sapling/i)
    assert.match(gift.join(' '),salvaged ? /oar.*grass/i : /basket.*strand/i)
    assert.doesNotMatch(tree.join(' '),/basket|oar/i)
  }
})

test('whistles, steering, the oar snap and the final response have room to play', () => {
  for (const salvaged of choices) {
    const cues = id => dialogueFor(scene(id),{salvaged,relay:true,lotus:true})
    assert.ok(cues('duet').every(c => c.at<1.55 || c.at>3.6))
    assert.ok(cues('workers').every(c => c.at>1.88))
    assert.ok(cues('channel').every(c => c.at>3.25))
    assert.ok(cues('rescue').every(c => c.at<5.55 || c.at>7.45))
    assert.ok(cues('gate').every(c => c.at<7.35 || c.at>9.96))
    assert.ok(cues('crossing').every(c => c.at<1.55 || c.at>6.75))
    assert.ok(cues('ending').every(c => c.at>3.6 && c.at<4.45))
  }
})
