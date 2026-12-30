// A cue holds choreography time. The frame clock still drives faces, water,
// rain, and camera motion. Multiple speakers may share a single shot.
export function makeReading(dialogueFor) {
  let scene, cues=[], index=0, line=null, auto=true
  function advance(){
    if(!line)return
    line=null
    index++
  }
  function update(cut,outcome,dt){
    if(scene!==cut){
      scene=cut
      index=0
      line=null
      cues=cut ? dialogueFor(cut,outcome).filter(c=>c.at>=cut.t-1e-6 && c.at<cut.duration) : []
    }
    if(!cut || cut.waiting || cut.escort || cut.id==='channel' && !cut.cleared)return dt
    if(line){
      line.elapsed+=dt
      if(!auto || line.elapsed<line.seconds)return 0
      advance()
    }
    const cue=cues[index]
    if(!cue || cue.at>cut.t+dt)return dt
    line={...cue,elapsed:0}
    return Math.max(0,cue.at-cut.t)
  }
  return {advance,update,toggleAuto(){auto=!auto},get line(){return line},get auto(){return auto}}
}
