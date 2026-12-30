import {paceBird} from './race.mjs'

// Only the return flight from the sanctuary has a fixed start, so the
// two approaches to the temple during the story never compete for time.
export function stormRun(c,start,look){
  const best=c.flags.stormFlight
  const ghost=paceBird(c,90)
  let launch,finished=false
  c.spawn(start,look)
  c.coasting=true
  c.prompt('','Return to the garden')
  c.hint('Fly when ready. Catch the gusts and reach the two lamps.')
  ghost.reset(start)
  const time=()=>launch===undefined?0:c.t-launch
  const clock=(t,record)=>t.toFixed(2)+' s'+(record?'   Best '+record.time.toFixed(2)+' s':'')
  c.watch=clock(0,best)
  return {
    time,
    before(input){
      if(finished)return false
      if(launch===undefined){
        if(!(input.thrust||input.turn||input.lift||input.boost))return false
        launch=c.t-c.dt
        c.g.ticks=0
        c.coasting=false
      }
      return true
    },
    update(there){
      if(finished||launch===undefined)return true
      const t=time()
      ghost.record(t,c.dt,c.g)
      if(!there){
        ghost.draw(t,best?.path)
        c.watch=clock(t,best)
        return false
      }
      const path=ghost.finish(t)
      const faster=!best||t<best.time
      c.raceResult('stormFlight',{time:t,path})
      finished=c.coasting=true
      c.sound('bell',c.g)
      c.marker=null
      c.watch=clock(t,c.flags.stormFlight)
      c.hint(faster?'Your fastest crossing.':'The rain has eased under the eaves.')
      c.prompt('Fly again','Return to the garden')
      return true
    },
    action(key){
      if(key==='alt'){c.next();return true}
      if((finished&&key==='main')||key==='extra'){
        // Re-enter through the same reset as the pause sheet, retaining
        // the return perch and the best performance from this flight.
        c.retry()
        return true
      }
      return finished||launch===undefined
    },
  }
}
