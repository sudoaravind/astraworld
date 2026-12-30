import {Vector3} from '../vendor/three.js'

const {sin,cos,min,max,abs,exp}=Math
const bank=[0,.31,-.31,.62,-.62,1,-1,1.38,-1.38,1.81,-1.81,2.31,-2.31,2.86,-2.86]
const rise=[0,.19,-.21,.38,-.46,.82,-.91]

// Pip fits under a branch or cage with much less headroom than the lens.
// Test a short stretch of her velocity ahead and ease down under the
// obstruction before it would force an abrupt change of shoulder.
export function shoulder(follow){
  const offset=new Vector3(),previous=new Vector3(),test=new Vector3(),best=new Vector3()
  const last=new Vector3(),ahead=new Vector3(),probe=new Vector3()
  let active=false,prior,time,sheltered=-1
  function future(p,q,pad){
    probe.subVectors(q,p).add(ahead)
    return follow.clear(ahead,probe,pad)
  }
  function centre(p,eye,target,angle,pitch){
    const sense=test.set(sin(angle)*cos(pitch),sin(pitch),-cos(angle)*cos(pitch))
    const shift=offset.subVectors(eye,p).normalize().dot(sense)
    target.lerp(p,min(1,2.4*max(0,1-shift)))
  }
  function slide(c,p,eye,to,rate=12){
    if(previous.lengthSq()>.88**2)rate=min(9,rate)
    function fits(t){
      offset.lerpVectors(previous,to,t)
      test.copy(p).add(offset)
      return offset.lengthSq()>=.221**2&&follow.clear(p,test,.005)===1
    }
    let low=1-exp(-rate*c.dt),high=1
    const size=previous.length(),gain=to.length()-size
    // A wide two-shot can put the camera a metre behind the bird.
    // Grow the arm gently until the last pillar has cleared the lens.
    if(gain>0){
      const open=min(1,max(0,(c.time-sheltered)/.135))
      low=min(low,size*(exp((2+3.8*open)*c.dt)-1)/gain)
    }
    // When the eased position clips the surface, travel only as
    // far towards the safe endpoint as the obstruction requires.
    if(!fits(low)){
      if(!fits(high))return false
      for(let i=0;i<4;i++){
        const mid=(low+high)*.5
        if(fits(mid))high=mid
        else low=mid
      }
      fits(high)
    }
    previous.copy(offset)
    eye.copy(test)
    return true
  }
  return (c,p,eye,target,angle,pitch,radius)=>{
    const elapsed=c.time-time
    if(active&&c===prior&&elapsed===0&&last.distanceToSquared(p)<1e-12){
      eye.copy(p).add(previous)
      centre(p,eye,target,angle,pitch)
      return
    }
    const moving=c===prior&&elapsed>0&&elapsed<.185&&last.distanceToSquared(p)<3
    if(!moving){active=false;sheltered=-1}
    prior=c
    time=c.time
    const long=max(0,min(1,radius-.56))
    if(moving)ahead.subVectors(p,last).multiplyScalar((.118+.07*long)/elapsed).clampLength(0,.68+.61*long).add(p)
    last.copy(p)
    const size=eye.distanceTo(p)
    const d=min(.372,radius)
    const pad=.038
    const clear=size>=.297&&follow.clear(p,eye,pad)===1
    const anticipate=moving&&ahead.distanceToSquared(p)>.0004&&future(p,eye,pad)<1
    if(clear&&!anticipate){
      best.subVectors(eye,p)
      if(!active){previous.copy(best);return}
      if(slide(c,p,eye,best,10)){
        active=previous.distanceToSquared(best)>.000024
        centre(p,eye,target,angle,pitch)
        return
      }
    }
    sheltered=c.time
    let score=-Infinity
    for(const a of bank){
      if(abs(a)*.69>2.01-score)break
      for(const h of rise){
        const tilt=min(1.29,max(-.97,pitch+h))
        test.set(sin(angle+a)*cos(tilt),sin(tilt),-cos(angle+a)*cos(tilt)).multiplyScalar(d).add(p)
        const room=follow.clear(p,test,pad)
        if(room*d<.202)continue
        offset.subVectors(test,p).multiplyScalar(room)
        const proximity=active?offset.distanceTo(previous):0
        const obstruction=anticipate?1-future(p,test,pad):0
        const grade=2*room-.69*abs(a)-.88*abs(h)-2.49*proximity-1.36*obstruction
        if(grade>score){score=grade;best.copy(offset)}
      }
    }
    if(score===-Infinity){active=false;return}
    if(!moving||!slide(c,p,eye,best)){
      previous.copy(best)
      eye.copy(p).add(best)
    }
    active=true
    centre(p,eye,target,angle,pitch)
  }
}
