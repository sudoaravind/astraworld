import {Group} from '../vendor/three.js'
import {paint,workshop,mix,ink,gold,light,jade,teak} from '../story/landmark-paint.mjs'
import {drawPin} from './palace-hall.mjs'
import {point as p,offset,clamp,ease} from './river-camera.mjs'

const {abs,sin,cos,PI,hypot}=Math
const slate=0x3d4b58,indigo=0x1a383d,copper=0xb96734,flame=0xcd3724
const origin=p(0,0,0)
export const curtainZ=7.68
export const bustle={up:5.14,closed:.477,braced:1.159}
export const pin=p(-2.822,3.132,curtainZ-.648)
export const loop=offset(pin,0,-.085,-.007)
export const foothold=offset(pin,0,-.091,-.052)
export const drawLength=.103
export function silkAt(t,taut=0){
  return offset(loop,0,.006*sin(PI*t)+.01*taut,-drawLength*t-.03384*taut)
}

// The drum spans the causeway. The peg with the silk pull holds the
// travelling weight at the top of its guide when the blind is down.
export function buildBlind(c){
  const material=paint(c.gardens)
  const pen=workshop(c.root,material,origin)
  const {rod,box,face,turned,finish}=pen
  const z=curtainZ
  for(const s of [-1,1]){
    const x=s*3.761
    box(x,z,.578,.663,-.16,6.21,slate,0x183638)
    for(const y of [.42,.624,4.843,5.463]){
      box(x,z,.643,.726,y,y+.126,copper,ink)
      box(x,z,.679,.746,y+.112,y+.172,gold,copper)
    }
    for(const k of [-1,1]){
      box(s*3.518,z+.151*k,.146,.071,.26,5.272,teak,ink)
      box(s*3.483,z+.196*k,.046,.017,.27,5.27,copper,ink)
    }
    box(s*4.725,z,1.627,.529,-.12,6.48,indigo,ink)
    for(let j=0;j<7;j++)box(s*(4.106+.183*j),z,.091,.613,.047,5.961,0x374251)
  }
  box(0,z,8.54,.936,5.565,6.411,slate,indigo)
  for(let i=-11;i<=11;i++){
    const x=i*.36
    box(x,z,.317,.991,5.592,5.796,0x874433)
    for(const s of [-1,1])face([ink,copper,light,copper],[x,5.844,z+.517*s],
      [x+.107,5.695,z+.517*s],[x,5.516,z+.517*s],[x-.107,5.695,z+.517*s])
  }
  turned(0,5.376,z,[[-4.047,.107,light],[-3.736,.198,gold],[-3.666,.219,teak],[-3.441,.205,teak],
    [3.439,.209,teak],[3.509,.233,teak],[3.756,.197,gold],[4.081,.11,light]],20,'x')
  for(let i=-6;i<=6;i++)turned(i*.515,5.376,z,[[-.04,.211,copper],[0,.221,gold],[.04,.211,copper]],18,'x')

  // A slotted guide, pulley cheeks, bronze bushing, and two painted flags
  // of red silk. The brass shank comes out towards the viewer on the river.
  const x=pin.x
  const post=pin.z+.26
  box(x,post,.363,.244,.04,5.503,teak,indigo)
  for(const s of [-1,1])box(x+.139*s,post-.149,.032,.069,.213,5.521,gold,copper)
  box(x,pin.z+.114,.176,.116,pin.y-.091,pin.y+.083,teak,ink)
  turned(x,pin.y,pin.z,[[.009,.011,ink],[.016,.021,gold],[.021,.033,copper],[.032,.028,teak],
    [.054,.043,gold],[.062,.038,teak]],20,'z')
  box(x,pin.z-.039,.294,.247,pin.y-.14,pin.y-.12,teak)
  for(const sign of [-1,1])box(x+.143*sign,pin.z-.039,.011,.251,pin.y-.136,pin.y-.101,gold)
  box(x,pin.z-.161,.299,.012,pin.y-.127,pin.y-.108,gold)
  for(let i=-3;i<=3;i++){
    rod([x+i*.028,pin.y-.1199,pin.z-.156],[x+i*.028,pin.y-.1199,pin.z+.011],.0008,i%2?0x73513c:copper)
  }
  for(let i=0;i<8;i++){
    const a=i*PI/4
    turned(x+.198*cos(a),5.229+.198*sin(a),pin.z+.153,[[-.06,.019,gold],[.081,.026,teak]],6,'z')
  }
  turned(x,5.229,pin.z+.159,[[-.077,.223,gold],[-.048,.271,teak],[.069,.243,copper]],16,'z')
  rod([x+.239,5.218,pin.z+.156],[x+.239,5.319,z],.028,light)
  rod([x,5.431,pin.z+.139],[x,5.431,z],.035,teak)
  finish('Sluice · lintel, weight guide and pulley')
  const peg=drawPin(c.root,material)
  peg.rotation.set(0,PI/2,0,'YXZ')
  const weightRoot=new Group()
  c.root.add(weightRoot)
  turned(0,0,0,[[-.424,.046,teak],[-.382,.133,gold],[-.316,.168,slate],[.182,.172,ink],
    [.216,.183,copper],[.264,.154,gold],[.32,.074,teak],[.36,.03,ink]],12)
  rod([0,.329,0],[0,4.2,0],.025,0xe5ac62)
  weightRoot.add(finish('Sluice · travelling weight'))

  // A hinged tooth beside the weight locks it in the upper notch. Its
  // short axle is secured by the bamboo cotter. The cotton loop carries
  // only the free end once both hands unload the batten.
  const ratchet=new Group()
  ratchet.position.copy(pin)
  c.root.add(ratchet)
  box(-.086,.062,.191,.069,-.025,.029,copper,ink)
  box(-.152,.064,.078,.088,-.014,.044,gold,teak)
  turned(0,0,0,[[.014,.038,light],[.088,.039,gold]],14,'z')
  ratchet.add(finish('Sluice · spring tooth'))
  // Many thin reeds lashed onto five cords. Feed them up to the roller
  // rather than stretching a picture as the weight moves.
  for(let j=0;j<76;j++){
    const h=.064*j
    const d=.014*sin(j*2.37)
    for(let k=-8;k<8;k++){
      const edge=abs(k+.5)>6.75
      const tone=edge||j===3||j===6?j%4===0?gold:flame:j%4===1?0x985f39:0xbd7a44
      const tint=mix(tone,indigo,.21+.161*cos(k*3.18+j*.627))
      const x=k*.437,v=x+.437
      face([mix(tint,ink,.51),mix(tint,ink,.32),tone,tint],
        [x,h,d],[v,h,d],[v,h+.051,d],[x,h+.051,d])
    }
  }
  for(let j=-4;j<=4;j++)rod([j*.797,0,-.03],[j*.797,4.88,-.03],.009,j%2?teak:indigo)
  const curtain=finish('Sluice · bound reed mat')
  const reed=curtain.material=paint(c.gardens)
  reed.fragmentShader=reed.fragmentShader.replace('void main(){','void main(){ if(world.y>5.366) discard;')
  for(let j=-7;j<=7;j++){
    const x=j*.463
    box(x,0,.464,.167,-.066,.111,j%2?0x824330:0x944a35)
    box(x,-.037,.062,.184,-.069,.114,gold)
    for(const s of [-1,1]){
      face([ink,flame,light,copper], [x,.114,s*.09],[x+.079,.028,s*.09],[x,-.041,s*.09],[x-.079,.029,s*.09])
    }
  }
  const hem=finish('Sluice · weighted batten')
  function update(level=bustle.up,pull=0,taut=0){
    const fraction=clamp((level-bustle.braced)/(bustle.up-bustle.braced))
    const height=(pin.y+.053)-2.34*fraction
    weightRoot.position.set(x-.251,height,pin.z+.115)
    hem.position.set(0,level,z)
    curtain.position.set(0,level+.079,z)
    const tug=clamp(pull)
    ratchet.rotation.z=1.364*ease((pull-.74)/.53)
    peg.tension(taut)
    peg.position.copy(silkAt(tug))
    peg.position.y+=.085
    peg.position.z+=.007
    // Once the bill opens, the pin tumbles onto the shallow teak tray.
    const fall=clamp((pull-1)*1.83)
    peg.position.y-=.111*fall*fall
    peg.position.x+=.049*fall
    peg.position.z-=.017*fall
    peg.rotation.x=PI*.5*ease(fall)
    peg.rotation.z=.061*sin(2*PI*fall)
    return peg
  }
  update()
  return {update,peg,weight:weightRoot}
}

export function blindBlocked(x,y,z,r,level=bustle.up){
  if(abs(z-curtainZ)<r+.142&&(y>level-r-.071||abs(x)>3.416-r))return true
  if(abs(z-curtainZ)<.39+r&&abs(x)>=3.397-r)return true
  if(hypot(x-pin.x,z-(pin.z+.27))<r+.211)return true
  if(abs(x-pin.x)<.23+r&&abs(z-pin.z)<.142+r&&abs(y-(pin.y-.126))<.016+r)return true
  return false
}
