import {hold,compose} from './direction.mjs'
import {offset,between,ease,frame} from './river-camera.mjs'

const {sin,PI,min,max}=Math

// Mullai pauses with her palm against the slope. Pip can pull the
// injured wing away from the wire a little at a time. A peep also asks
// for help, so the rescue is possible with a single switch or tap.
function low(chick){
  return compose(frame(offset(chick,-.153,.075,.119),offset(chick,-.012,.022,.014),39),.804,-.022)
}
export function offerPalm(c){
  const s=c.local
  c.coasting=true
  c.lock=false
  c.silentCall=false
  s.ready=true
  s.wing=0
  c.wingOnly=true
  c.callLabel='Peep'
  c.shot=low(c.g)
  c.hint(c.touch?'Drag up to raise your wing.':'Hold Space to lift your wing.')
  c.prompt('Let her help')
}

function lift(c){
  const s=c.local
  const scoop=ease((c.elapsed-.119)/.902)
  const u=ease((c.elapsed-.974)/1.56)
  s.wing=.92+.073*sin(PI*u)-.751*ease((c.elapsed-1.062)/1.22)
  s.press=scoop
  s.up=u
  s.chickAt=offset(c.g,.069*u+.008*scoop,.034*ease((scoop-.257)/.722)+.14*u,.018*scoop+.113*u)
  if(u>.04&&!s.lifted){
    s.lifted=true
    c.sound('rustle')
  }
}

function follow(c){
  const s=c.local
  const a=low(c.g),q=s.chickAt
  const b=frame(offset(q,-.112,.072,.086),offset(q,-.01,.018,.011),38)
  const k=ease(c.elapsed/1.79)
  return compose(frame(between(a.eye,b.eye,k),between(a.target,b.target,k),39-1.3*k),.804,-.022)
}

export function raise(c,dt,input,nurse){
  const s=c.local
  const effort=s.help?1:max(0,input.lift??0)
  s.wing=max(0,min(1,s.wing+dt*(effort>.03?.711+effort*.56:-.81)))
  if(s.wing<.92)return
  c.hint('')
  c.prompt('')
  c.shot=null
  s.ready=false
  s.lifting=true
  c.lock=true
  c.coasting=c.wingOnly=false
  c.callLabel=''
  c.say([hold(2.936,follow)],()=>{
    s.lifting=false
    s.chickAt=null
    nurse(c)
  })
}

export function cradle(c){
  const s=c.local
  if(s.lifting)lift(c)
  const u=s.up||0
  const palm=ease((c.time-s.found-.815)/2.42)
  const slide=s.press||0
  const hand=ease(s.lifting?.92:s.wing||0)*.68+.332*slide
  const q=s.chickAt||c.g
  // Slide the thumb below the injured wing before bringing the palm
  // up to support the feet. The bird stays still until the fingers meet.
  const tuck=ease((slide-.18)/.82)
  const follow=ease((u-.012)/.33)
  const scoop=.031*ease((hand-.28)/.316)*(1-ease((slide-.558)/.286))
  const a=offset(q,.066-.064*hand,-.067+.088*hand+.029*sin(hand*PI)-.001*follow-scoop,.137-.137*hand)
  const left=offset(q,-.118+.039*tuck,-.075+.076*hand+.003*follow,.193-.063*tuck-.086*follow)
  const roll=sin(PI*slide)
  return [
    {mark:a,support:1,weight:palm,tilt:.312-.354*hand-.031*u,yaw:-.48-.082*roll,curl:.019*u},
    {mark:left,support:1,weight:palm,tilt:.48-.573*hand+.044*u,yaw:-.231,curl:.086*u},
  ]
}
