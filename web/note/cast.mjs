import * as T from '../vendor/three.js'
import {ringneck} from './ringneck.mjs'
import { makeHuman } from '../story/human.mjs'
import { makeGlbLibrary } from '../story/cast-glb.mjs'

const { sin, cos, PI, abs, sqrt, max, min } = Math
const { clamp, lerp, smoothstep } = T.MathUtils
const tau = 2*PI, sides = [-1,1]
const steps = (n,fn) => Array.from({length:n+1},(_,i)=>fn(i/n,i))

// The figures and birds use millimetres inside the rig. Bake the reflected
// colour, dye and sunlit edge into one patchwork mesh per moving part.
const gold = [0x782326,0xe99226,0xfff2a6], straw = [0x702e20,0xc88338,0xffda74]
const silk = [0x574768,0xd8bb90,0xfff6d1], red = [0x41132d,0xb21e37,0xff7650]
const leaf = [0x052933,0x15816a,0x9ed66d], jade = [0x052037,0x087475,0x64eee0]
const blue = [0x111329,0x194374,0x62abcc], ink = [0x090c1f,0x1b2439,0x586586]
const plum = [0x30163a,0x753163,0xec7292], bronze = [0x2a1929,0x80512d,0xffbd54]

function paint(){
  const xyz=[], rgb=[], triangles=[]
  const colour=new T.Color(), light=new T.Color()
  function grid(n,m,draw){
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const [x,y,z,dye,shade=.5]=draw(i/n,j/m,i,j)
      const k=clamp(shade*2,0,2), low=k>1?1:0
      colour.setHex(dye[low]).lerp(light.setHex(dye[low+1]),k-low).toArray(rgb,rgb.length)
      const at=xyz.length/3
      xyz.push(x,y,z)
      if(i && j)triangles.push(at-n-2,at-1,at,at-n-2,at,at-n-1)
    }
  }
  function oval(dye,x,y,z,w,h,d,n=10){
    grid(n,6,(u,v)=>{
      const a=u*tau, b=(v-.5)*PI, r=cos(b)
      return [x+w*r*sin(a),y+h*sin(b),z+d*r*cos(a),dye,.52+.36*sin(b)+r*(.23*cos(a)+.16*sin(a))]
    })
  }
  function band(dye,y,w,d,h,tilt=0,offset=-10){
    grid(40,5,(u,v)=>{
      const a=tau*u, f=sin(PI*v)
      return [(w+4*f)*sin(a),y+v*h+tilt*sin(a),offset+(d+4*f)*cos(a),dye,
        .27+.38*f+.19*sin(a)+.09*cos(a)+.04*cos(a*19)]
    })
  }
  function stroke(dye,path,n=6){
    const axis=new T.Vector3(), side=new T.Vector3(0,0,1), up=new T.Vector3()
    grid(n,path.length-1,(u,v,i,j)=>{
      if(!i){
        axis.fromArray(path[min(path.length-1,j+1)]).sub(up.fromArray(path[max(0,j-1)])).normalize()
        if(abs(side.dot(axis))>.99)side.set(1,0,0)
        up.crossVectors(axis,side).normalize()
        side.crossVectors(up,axis)
      }
      const [x,y,z,r]=path[j], a=cos(u*tau), b=sin(u*tau)
      const dx=side.x*a+up.x*b, dy=side.y*a+up.y*b, dz=side.z*a+up.z*b
      return [x+r*dx,y+r*dy,z+r*dz,dye,.45+.21*dx+.38*dy+.19*dz]
    })
  }
  function geometry(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.setIndex(triangles)
    return geo
  }
  function mount(parent,material,name){
    const mesh=new T.Mesh(geometry(),material)
    mesh.name=name
    parent.add(mesh)
    return mesh
  }
  return {grid,oval,stroke,band,geometry,mount}
}

function sunhat(p,ribbon){
  // Interlaced palm strips, turned-up brim and a fresh spray of jasmine.
  p.grid(112,23,(u,v,i,j)=>{
    const a=tau*u, r=v*249, weave=(i+j)%2
    const y=356-84*v*v-63*v+v*v*(17*sin(a)+10*sin(a*3)+6*cos(a))
    return [r*sin(a),y+weave*1.5,r*cos(a)-13,j===22?ribbon:straw,
      .46+.16*sin(a)+.09*cos(a)+.11*weave+.13*(j%2)+.045*sin(i*37)]
  })
  p.band(ribbon,177,132,151,78,9)
  p.band(gold,186,136,155,7,9)
  p.band(ribbon,287,125,129,24,0,-13)
  p.band(gold,292,131,134,6,0,-13)
  const rim=steps(80,t=>{
    const a=t*tau
    return [249*sin(a),209+17*sin(a)+10*sin(a*3)+6*cos(a),249*cos(a)-13,5]
  })
  p.stroke(straw,rim)
  // The plaited edge turns over the underside of the brim.
  p.grid(112,2,(u,v)=>{
    const a=tau*u, r=249-10*v
    return [r*sin(a),207+17*sin(a)+10*sin(a*3)+6*cos(a)+5*v,r*cos(a)-13,straw,.38+.18*v]
  })
  for(const s of sides)p.oval(gold,116*s,65,9,8,9,10)
  for(const s of sides)p.stroke(leaf,[[-85,288,95,3],[-86+s*29,308,96-s*17,12],[-83+s*49,330,82-s*29,0]])
  for(let j=0;j<5;j++){
    const a=j*tau/5
    p.oval(silk,-88+12*sin(a),298+18*cos(a),102+9*sin(a),10,13,12)
  }
  p.oval(gold,-97,298,115,9,9,8)
}

function helmet(p,captain){
  const metal=captain?gold:bronze, dye=captain?red:blue
  p.grid(72,16,(u,v,i)=>{
    const a=tau*u, r=cos(PI*v/2)**.78*(1+.025*cos(12*a))
    return [143*sin(a)*r,184+171*v,-13-27*v+163*cos(a)*r,i%6===0?metal:dye,
      .4+.23*sin(a)+.13*cos(a)+.21*v+.12*cos(12*a)]
  })
  p.band(metal,171,149,166,45)
  p.band(gold,174,154,171,9)
  p.band(gold,209,153,170,8)
  for(let i=0;i<16;i++)p.oval(gold,155*sin(i*PI/8),195,172*cos(i*PI/8)-10,6,6,6,6)
  p.oval(gold,0,201,163,24,35,8)
  p.oval(captain?jade:red,0,201,170,14,23,6)
  for(const s of sides){
    p.oval(metal,134*s,126,-16,14,77,57)
    p.oval(gold,146*s,122,-13,9,29,29)
    p.oval(dye,152*s,122,-13,6,19,19)
  }
  p.stroke(gold,[[0,336,-40,27],[0,368,-41,19],[0,394,-41,1]],12)
  if(captain){
    for(const s of sides){
      p.stroke(ink,[[0,68,112,6],[s*32,63,104,10],[s*51,66,94,8],[s*64,77,91,1]])
      p.stroke(ink,[[s*93,83,53,4],[s*90,48,43,10],[s*75,31,60,14],
        [s*49,13,75,18],[s*19,4,83,18],[0,1,84,18]])
    }
    p.oval(red,0,167,117,5,10,3)
  }
  if(captain)for(let j=-4;j<=4;j++){
    const y=437-3*j*j
    p.stroke(j%2?red:plum,[[0,363,-40,7],[j*6,y-9,-66,17],[j*10,y,-138,19],
      [j*11,y-34,-189,13],[j*12,y-109,-212,1]],9)
  }
}

function wrap(p,dye,merchant){
  p.oval(dye,0,251,-27,147,102,160,28)
  for(let i=0;i<4;i++){
    const tilt=i%2?25:-22, w=145-i*4
    p.band(dye,181+i*32,w,w+24,60,tilt,-18)
    p.band(i%2 || merchant?gold:straw,188+i*32,w+4,w+28,7,tilt,-18)
  }
  p.oval(dye,105,207,104,44,32,35)
  if(merchant){
    p.oval(gold,74,229,136,34,43,12)
    p.oval(jade,74,231,146,19,28,8)
    for(const s of sides)p.oval(gold,s*119,61,10,11,18,10)
  }else{
    p.stroke(ink,[[-14,20,94,4],[0,15,95,11],[14,20,94,4]])
    p.stroke(ink,[[0,24,95,9],[0,6,91,11],[0,-12,87,1]])
    p.oval(gold,-115,63,11,9,10,10)
    for(let i=0;i<2;i++)p.stroke(dye,[[121,210,93,13],[146,183,35,23],
      [150,103,-64,20],[143+i*26,36,-101-i*38,12],[133+i*41,5,-137-i*39,1]])
  }
}

function equipment(p,model){
  if(model==='Catcher'){
    // A cane hoop slung diagonally across the back. The mesh sags into a pocket.
    const rim=(x,y)=>[99+191*x,306+191*y,-222-36*y]
    p.stroke(straw,steps(44,t=>[...rim(cos(t*tau),sin(t*tau)),9]))
    p.stroke(bronze,[[30,127,-188,13],[-200,-296,-198,10],[-209,-312,-199,1]])
    for(const s of sides)for(let i=-5;i<=5;i++){
      const h=i/6, r=sqrt(1-h*h)
      p.stroke(silk,steps(8,t=>{
        const w=r*(t*2-1), [x,y,z]=rim((w+h)*.707,s*(w-h)*.707)
        return [x,y,z-82*(1-w*w-h*h),1.8]
      }),4)
    }
  }else{
    const metal=model==='Captain'?gold:bronze
    for(const s of sides){
      p.oval(metal,s*184,320,-6,81,54,109,16)
      for(let i=-2;i<=2;i++)p.oval(gold,s*(184+i*26),327,99-6*i*i,6,6,7,6)
    }
    for(let i=0;i<3;i++)p.band(i===1?metal:gold,26+i*21,161,137,19,0,1)
    p.oval(metal,0,242,151,60,63,18,20)
    for(let i=0;i<8;i++)p.oval(gold,34*sin(i*PI/4),242+34*cos(i*PI/4),168,12,12,7)
    p.oval(model==='Captain'?jade:red,0,242,171,24,25,11)
  }
}

const costumes={
  Gardener:[silk,leaf,red], Captain:[red,ink,gold], Guard:[blue,red,bronze], Scout:[blue,jade,gold],
  Catcher:[ink,plum,red], Child:[gold,jade,red], Merchant:[plum,gold,jade], Villager:[jade,straw,red],
}

function human({model,index,material},demo=false){
  const soldier=['Guard','Captain','Scout'].includes(model)
  const [cloth,trim,edging]=demo?[blue,plum,jade]:costumes[model]??costumes.Villager
  const child=model==='Child', elder=model==='Villager' && index%3===1
  const {root,pose}=makeHuman(child?'Ilango':elder?'Balu':model,{tunic:true,cloth,trim,edging})
  const head=root.getObjectByName('Head'), spine=root.getObjectByName('Spine')
  if(!child)head.position.y=405
  const p=paint()
  if(model==='Gardener')sunhat(p,demo?plum:leaf)
  else if(soldier)helmet(p,model==='Captain')
  else if(model==='Catcher'||model==='Merchant')wrap(p,model==='Merchant'?plum:red,model==='Merchant')
  else if(!elder){
    p.band(child?red:cloth,181,127,148,40,14)
    p.band(gold,185,131,152,6,14)
    p.oval(child?red:cloth,113,214,72,32,23,25)
  }
  if(!elder)p.mount(head,material,model+' headwear')
  if(soldier || model==='Catcher'){
    const gear=paint()
    equipment(gear,model)
    gear.mount(spine,material,soldier?'Sun guard armour':'Cane net')
  }
  if(model==='Catcher')head.scale.x=.94
  if(model==='Merchant')root.scale.set(1.17,.96,1.12)
  if(model==='Captain'){
    root.scale.x=1.1
    head.scale.y=1.045
  }
  if(model==='Villager')root.scale.setScalar(.94+index%3*.035)
  return {root,pose({time,action,amount,look,speech,dialogue,elapsed,blocking}){
    // Keep prop contacts in world space. The ordinary speech gestures
    // rotate the whole spine, which would pull a planted hand off its mark.
    if(blocking){
      pose(time,action,amount,blocking.look??look,false,min(1.12,speech*(blocking.voice??1)),blocking)
      return
    }
    const talk=dialogue && action!=='whistle' && action!=='walk' && action!=='row'
    const u=talk?clamp(elapsed/(dialogue.seconds||3),0,1):0
    // The eyes lead, the shoulders turn and the wrist settles last. A short
    // question and a command land at different points in the line.
    const ask=talk && dialogue.text?.endsWith('?')
    const accent=ask?.58:soldier?.22:.34
    const move=(start,peak,hold,end)=>smoothstep(u,start,peak)*(1-smoothstep(u,hold,end))
    const beat=move(.055,accent,accent+.12,.9)
    const emphasis=move(.015,accent-.06,accent,accent+.23)
    // Drive an open palm, a point or a hand to the chest with the arm IK.
    // Return to the authored pose at the cut, even on a held line.
    let gesture=action==='reach'?'steady':action
    if(talk && action==='idle'){
      gesture=soldier?'point':ask?'steady':'heart'
      amount=move(.09,accent+.085,accent+.16,.96)
    }
    const confession=talk && model==='Gardener' && action==='hesitate'
    const pause=confession?T.MathUtils.smoothstep(u,.06,.19)*(1-T.MathUtils.smoothstep(u,.27,.44)):0
    pose(time,gesture,amount,look,false,speech*(1-pause))
    if(confession){
      // Break eye contact. The shoulder drops before he can meet her gaze.
      const turn=T.MathUtils.smoothstep(u,.1,.32)*(1-T.MathUtils.smoothstep(u,.63,.88))
      spine.rotation.z+=.052*turn
      head.rotation.x+=.19*turn
      head.rotation.y-=.32*turn
      head.rotation.z+=.08*pause
    }
    if(talk){
      spine.rotation.y+=beat*(soldier?.15:-.115)
      spine.rotation.x+=emphasis*.067
      head.rotation.z+=(ask?.15:-.074)*beat
      head.rotation.x+=emphasis*(ask?-.11:.12)-.05*beat
      head.rotation.y+=sin(2*PI*u)*beat*.15
    }
  }}
}

const honey=[0x9b3118,0xffad12,0xfff89d], lemon=[0x9d6317,0xefd942,0xfff8c4]
const lime=[0x175544,0x73bf3a,0xe1f876], sky=[0x073154,0x1598bf,0x85ffde]
const pearl=[0x7a5255,0xffe9a5,0xfffffb], ruby=[0x5b0f25,0xe53127,0xffb237]
const royal=[honey,lemon,honey,bronze], parrot=[lime,lime,leaf,sky]
const flock=[[jade,silk,sky,blue],[red,gold,plum,ink],[blue,lemon,jade,ink],[plum,silk,red,blue]]

// Each row gives the centreline height and the horizontal and vertical radii
// at a station along +Z. Use the same profiles for both halves of the bill.
function form(p,rows,paintAt,n=16){
  p.grid(n,rows.length-1,(u,v,i,j)=>{
    const [z,y,w,h]=rows[j], a=tau*u, s=sin(a), f=cos(a)
    return [s*w,y+f*h,z,paintAt(f,v),.55+.27*f+.08*s+.08*v+.051*sin(a*7+j*2.2)]
  })
}

// On landing each primary slides over its neighbour and lays down along
// the flank. Build both poses on the same grid, then let the GPU fold them.
function wing(p,colours,fold){
  const [,,mantle,flight]=colours
  function vane(u,v,h,dye,light){
    if(fold){
      const arch=sin(PI*u), radius=1-.68*u**2
      return [radius*(2+5*arch+2*sin(v*PI)+h),6+3*arch-16*v-7*u,8-53*u-7*v,dye,light]
    }
    return [66*u,5*sin(PI*u)-4*u**3+2*sin(v*PI)-v*3+h,
      5+3*sin(PI*u)-12*u**3-v*(38-19*u*u),dye,light]
  }
  p.grid(16,8,(u,v)=>vane(.71*u,.72*v*(1-u**4),-.32,flight,.42+.12*u-.21*v))
  for(let row=0;row<4;row++){
    const count=[13,11,9,12][row], under=row===3
    for(let i=0;i<count;i++){
      const q=i/(count-1), span=under?.84:1-row*.16
      p.grid(6,10,(x,t,j,k)=>{
        const f=2*x-1, curve=sin(t*PI)**.63
        const u=span*(lerp(q*.56,.053+.947*q,t)+curve*f*.086)
        const v=t*(under?.84:1-row*.31)*(1-.8*q**6)+.09*q**4+.012*f
        const h=under?-.56-curve*(2-.48*abs(f)):(.7+row*.86)*curve+.47*(1-abs(f))+.21*q
        const mark=colours===royal && !row && (k===8 || k===7 && j>1 && j<5)
        const dye=mark?honey:!row?flight:row===1?mantle:colours[0]
        return vane(u,v,h,dye,mark?.95:.28+.39*t+(under?.06:.12*row)+.09*sin(k*5.8+i)-.16*abs(f)+(j===3?.23:0))
      })
    }
  }
}

function birdShape(colours,material){
  const [crown,belly,mantle,flight]=colours, hooked=colours===parrot, sunbird=colours===royal
  const root=new T.Group()
  root.scale.setScalar(.001)
  const breast=paint()
  form(breast,[[-36,1,0,0],[-29,1,7,6],[-17,0,12,11],[-6,0,14,14],[4,0,14,15],
    [12,1,13,15],[18,4,11,13],[23,7,8,9],[27,8,0,0]],f=>f>.12?mantle:belly,26)
  for(let i=-5;i<=5;i++){
    const a=i*.233
    breast.grid(4,8,(u,t)=>{
      const r=sin(PI*t)**.61, f=2*u-1
      const arc=a+f*r*.26, w=13.8+5.5*r-5*t
      return [sin(arc)*w,cos(arc)*w,11-39*t+7*t*abs(a),mantle,
        .41+.25*t+.14*cos(a)-.19*abs(f)+.08*sin(i*10+t*24)]
    })
  }
  // Scalloped throat, with a rose and charcoal collar on the parakeet.
  for(let i=-6;i<=6;i++){
    const a=i*.219, s=sin(a), f=cos(a)
    breast.grid(6,7,(u,t)=>{
      const k=u*2-1, r=sin(PI*t)**.58
      const x=(13+1.5*r)*s+3.8*f*k*r, z=12+11*f-5*t+3.6*r*f-3*s*k*r
      const dye=hooked?(t<.45?ink:plum):sunbird?(t>.74?honey:gold):crown
      return [x,11-18*t+5*t*s*s,z,dye,.36+.21*f+.16*t-.16*abs(k)+.07*sin(i*7)]
    })
  }
  const body=breast.mount(root,material,'Breast')
  const fan=paint()
  for(let i=-4;i<=4;i++){
    fan.grid(6,12,(u,t,j,k)=>{
      const x=u*2-1, r=sin(PI*t)**.58, len=hooked?68-9*abs(i):52-i*i*.61
      const dye=k===10 && sunbird?lemon:abs(i)>2?flight:mantle
      return [i*(1.6+3.35*t)+5.9*r*x,3.7*r-.48*abs(i)+.64*(1-abs(x))-1.7*t,-t*len,
        dye,.37+.33*t-.14*abs(x)+(j===3?.19:0)+.05*sin(k*4.2+i)]
    })
  }
  fan.mount(body,material,'Tail').position.set(0,1,-22)
  const spread=paint(), closed=paint()
  wing(spread,colours,false)
  wing(closed,colours,true)
  const geo=spread.geometry()
  geo.morphAttributes.position=[closed.geometry().attributes.position]
  for(const s of sides){
    const panel=new T.Mesh(geo,material)
    panel.name=s<0?'Left wing':'Right wing'
    panel.position.set(s*9,5,9)
    panel.scale.x=s
    body.add(panel)
  }
  const face=paint()
  form(face,[[-17,0,0,0],[-14,1,7,8],[-8,1,12,12],[0,0,13.8,13.7],[6,0,12.6,12],
    [10,0,10,10],[13,-.4,7,7],[15,-1,0,0]],f=>f<-.35?belly:crown,30)
  const eyes=paint(), bill=paint()
  for(const s of sides){
    // Swept brows and narrowing eye-stripes trace the cheek in profile.
    for(const [height,dye] of [[1.8,hooked?leaf:ink],[5.6,hooked?lime:pearl]]){
      face.stroke(dye,[[s*5,height-1,13,1],[s*10,height,9,1.8],[s*12,height,5,2.2],
        [s*13,height,-1,1.65],[s*11,height+1,-8,1.2],[s*7,height+3,-14,.1]])
    }
    eyes.oval(ink,s*11.9,0,5.8,2.6,4.3,4.7,16)
    eyes.oval(hooked?pearl:gold,s*12.6,0,6.1,2.37,3.69,3.85,16)
    eyes.oval(ink,s*13.3,.12,6.4,2.06,3.24,3.27,16)
    eyes.oval(pearl,s*15,1.42,7.35,.57,.93,.89)
    eyes.oval(silk,s*15,-1.12,5.6,.28,.35,.39,6)
    if(sunbird)for(let i=0;i<4;i++){
      const x=s*(1+i*2.3)
      face.stroke(i%2?lemon:honey,[[x,11-i*.6,6,1],[x,13.32-i*.6,-3,1.7],
        [x*1.18,12.4-i*.69,-11,1.66],[x*.87,14.5-i*1.46,-21+i,0]])
    }
  }
  const upper=hooked?
    [[10,0,6.6,6.3],[15,.3,6.7,6],[19,-1,4.6,4.8],[21,-4,2.9,3.5],[21.4,-10,0,0]]:
    [[10,-.6,4,3.1],[15,-.1,3,2.1],[19,-.2,2,1.41],[25,-1.6,1.46,1.19],
      [31,-4.5,.96,.84],[36,-8.6,0,0]]
  const lower=hooked?[[0,0,4.8,3],[5,-1,5,3.9],[8,1,2.5,2],[9,2,0,0]]:
    [[0,0,3,1.5],[4,.32,2.4,1.2],[8,.43,1.8,.86],[14,-.6,1.19,.81],[20,-3.35,.79,.57],[25,-6.8,0,0]]
  form(face,upper,f=>hooked?ruby:f>.8?blue:ink)
  form(bill,lower,()=>hooked?red:ink)
  for(const s of sides)face.oval(ink,s*(hooked?5.9:2.4),hooked?2.3:.89,15,.64,.55,1.16,6)
  const head=face.mount(body,material,'Head')
  head.position.set(0,11,19)
  eyes.mount(head,material,'Eyes').position.y=1.93
  bill.mount(head,material,'Lower bill').position.set(0,hooked?-4:-2.54,10.5)

  const feet=paint()
  for(const s of sides){
    const x=s*5
    feet.stroke(bronze,[[x,0,-3,1.67],[x,-6,-5,1.23],[x,-14,0,1.12]])
    for(const i of [-1,0,1])feet.stroke(bronze,[[x,-14,0,1.14],[x+i*2,-13.9,4,.86],
      [x+i*3.5,-15,9-abs(i)*2,.65],[x+i*4,-17,10-abs(i)*2,.23]])
    feet.stroke(ink,[[x,-14,0,1],[x,-14,-5,.8],[x,-16,-7,.54],[x,-17,-6,.12]])
  }
  feet.mount(root,material,'Feet').position.y=-15
  return root
}

// The flock has a fixed set of plumages. Paint each one once and give
// each scene its own disposable buffers, shared by birds of that colour.
const patterns=new Map()
function songbird({model,index,material,templates}){
  const colours=model==='Royal'?royal:model==='Parrot'?parrot:flock[index%flock.length]
  if(!templates.has(colours)){
    if(!patterns.has(colours))patterns.set(colours,birdShape(colours,material))
    const model=patterns.get(colours).clone()
    const copies=new Map()
    model.traverse(part=>{
      if(!part.isMesh)return
      const g=part.geometry
      if(!copies.has(g))copies.set(g,g.clone())
      part.geometry=copies.get(g)
      part.material=material
    })
    templates.set(colours,model)
  }
  const root=templates.get(colours).clone()
  const part=name=>root.getObjectByName(name)
  const body=part('Breast'), head=part('Head'), eyes=part('Eyes'), jaw=part('Lower bill')
  const tail=part('Tail'), feet=part('Feet'), wings=[part('Left wing'),part('Right wing')]
  let fold
  function pose({dt,time,perched,speech,dialogue,elapsed}){
    fold ??= +perched
    fold=clamp(fold+dt*(perched?3.5:-5),0,1)
    const rest=smoothstep(fold,0,1), air=1-rest
    const cycle=time*(colours===parrot?24:32+index%4*.66)
    const flap=sin(cycle)+.11*cos(2*cycle), glide=.68*smoothstep(sin(time*3.1),.6,.95)
    const address=dialogue?.seconds?smoothstep(elapsed,0,.19)*(1-smoothstep(elapsed,dialogue.seconds-.42,dialogue.seconds)):0
    const glance=rest*(1-.83*address)*(smoothstep(sin(time*1.92),.52,.92)-smoothstep(-cos(time*2.45),.81,.99))
    const flick=rest*smoothstep(sin(time*3.3),.9,1)
    const settle=sin(PI*rest)
    body.position.y=rest*.62*sin(5*time)-air*1.8*flap-1.38*settle
    body.rotation.x=-.43*rest+.04*air*cos(cycle)-.13*settle
    // Stabilise the gaze while the breast moves through the downstroke.
    head.position.y=11+air*1.46*flap
    head.rotation.set(-body.rotation.x+.057*sin(3*time)-.105*address-.055*speech,
      .56*glance+.08*sin(4*time),.19*glance+.09*address,'YXZ')
    eyes.scale.y=1-.96*max(0,1-abs(time%3.78-2.63)/.073)
    jaw.rotation.x=speech*(colours===parrot?.68:.38)
    tail.rotation.set(.24*flick+.13*rest+.08*air*sin(cycle-.84),-.1*glance,0)
    tail.scale.x=.66+.4*air+.18*flick+.25*settle
    const tucked=1-smoothstep(fold,0,.68)
    feet.position.y=-15+4*tucked
    feet.rotation.x=1.48*tucked
    for(let i=0;i<2;i++){
      const s=sides[i], panel=wings[i]
      panel.morphTargetInfluences[0]=rest
      panel.rotation.set(.22*air*cos(cycle),s*air*(.14-.16*cos(cycle)),s*air*(.23+1.02*flap*(1-glide)),'ZXY')
    }
  }
  return {root,pose}
}

// A role can be a rig factory or a local GLB descriptor. Numbered characters
// inherit their base role unless given an entry of their own.
export const registry={
  Gardener:human, Keeper:human, Captain:human, Guard:human, Scout:human, Catcher:human,
  Merchant:human, Villager:human, Child:human,
  Royal:songbird, Parrot:ringneck, Flock:songbird,
}

// A named file lets artists compare new models against the normal cast without
// changing the game or putting an unfinished model into every player's save.
export async function loadCast(name){
  if(name==null)return
  if(!/^[a-zA-Z0-9_-]+$/.test(name))throw Error('Use a cast name made of letters, numbers, hyphens or underscores.')
  const url=new URL('../models/cast/'+name+'.json',import.meta.url)
  const response=await fetch(url,{cache:'no-store',mode:'same-origin',redirect:'error'})
  if(!response.ok)throw Error('Cannot read '+url.pathname+' ('+response.status+')')
  const roles=await response.json()
  if(!roles || Array.isArray(roles) || typeof roles!=='object' || !Object.keys(roles).length)
    throw Error('Expected a list of roles and their GLB files in '+name+'.json')
  for(const [role,entry] of Object.entries(roles)){
    if(!Object.hasOwn(registry,role.replace(/\d+$/,'')))throw Error('Unknown cast role '+role)
    if(typeof entry?.file!=='string'||!entry.file.toLowerCase().endsWith('.glb'))
      throw Error('A local GLB file is required for '+role)
  }
  return roles
}

function indigoGardener(role){return human(role,true)}

function shadow(){
  const plane=new T.PlaneGeometry(1,.68,10,10)
  const rgb=[], p=plane.attributes.position
  for(let i=0;i<p.count;i++){
    const r=Math.hypot(2*p.getX(i),2*p.getY(i)/.68)
    rgb.push(.014,.02,.037,.54*max(0,1-r*r)**3)
  }
  plane.setAttribute('color',new T.Float32BufferAttribute(rgb,4))
  const mesh=new T.Mesh(plane,new T.MeshBasicMaterial({
    transparent:true,vertexColors:true,depthWrite:false,toneMapped:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  }))
  mesh.name='Footfall'
  mesh.rotation.x=-PI/2
  mesh.position.y=.011
  return mesh
}

// The dialogue is captioned. Give it a phrase rhythm with a breath at a
// comma, a full close at a stop and a quiet tail for the reader.
export function speech(t,line){
  const text=line?.text
  const duration=line?.seconds
  let weight=1
  if(text && duration){
    const end=duration-.31
    weight=smoothstep(t,.045,.14)*(1-smoothstep(t,end-.21,end))
    const at=(t-.11)/(end-.11)*text.length
    for(let i=max(0,Math.floor(at)-4);i<min(text.length,at+4);i++){
      if(!/[,.!?…—]/.test(text[i]))continue
      const gap=abs(at-i-.5)*(end-.11)/text.length
      weight*=smoothstep(gap,text[i]===','?0:.064,.184)
    }
  }
  return weight*(.53+.29*sin(t*23)+.18*sin(t*35))*(.74+.26*sin(t*6.8))
}

const voices={Mullai:'Gardener','First bird':'Royal','Fruit seller':'Merchant0',Coppersmith:'Merchant1','Flower seller':'Merchant2',Scout:'Guard',Parakeet:'Parrot','Royal bird':'Royal'}

export function makeActors(c){
  const people=new Map(), birds=new Map(), templates=new Map(), loading=new Set(), failures=[]
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  const glb=makeGlbLibrary(), shade=shadow()
  let imprint
  const assets=new Set([material,shade.geometry,shade.material])
  const demo=new URLSearchParams(c.search??globalThis.location?.search).get('castDemo')==='Gardener'
  let time=0, disposed=false

  // GLB instances and birds share resources. A replacement may arrive after
  // the scene has already gone away. Release that rig without mounting it.
  function remember(rig,custom){
    if(rig.dispose)assets.add(rig)
    else rig.root.traverse(node=>{
      if(node.geometry)assets.add(node.geometry)
      if(node.skeleton)assets.add(node.skeleton)
      if(custom && node.material)for(const m of [].concat(node.material)){
        assets.add(m)
        for(const value of Object.values(m))if(value?.isTexture)assets.add(value)
      }
    })
    if(disposed)release()
  }
  function release(){
    for(const item of assets)item.dispose()
    assets.clear()
  }

  function create(name,isBird){
    const model=name.replace(/\d+$/,''), index=Number(name.slice(model.length))
    const role={name,model,index,material,templates}
    const standard=isBird?songbird:c.portrait??human
    const entry=demo&&name==='Gardener'?indigoGardener:
      c.castModels?.[name]??c.castModels?.[model]??registry[name]??registry[model]??standard
    const group=new T.Group()
    group.name=name
    c.root.add(group)
    if(!isBird){
      const mark=shade.clone()
      if(model==='Child')mark.scale.setScalar(.68)
      group.add(mark)
    }
    const frame={time:0,dt:0,action:'idle',actionTime:0,amount:1,perched:false,speech:0}
    const phase=index*1.73+(model.charCodeAt(0)%7)*.414
    let rig, usingDefault=false
    function install(next,label='painted',builtIn=false){
      if(!next?.root?.isObject3D || next.root.parent || typeof next.pose!=='function')
        throw Error('Expected a fresh Three root and pose(frame)')
      remember(next,!builtIn && entry!==indigoGardener)
      if(disposed)return
      if(rig)group.remove(rig.root)
      rig=next
      usingDefault=builtIn
      group.add(rig.root)
      group.userData.castModel=label
    }
    function paintDefault(){
      if(!usingDefault)install(standard===c.portrait?standard(role,c):standard(role),standard===c.portrait?'river court':'painted',true)
    }
    function fallback(error){
      if(disposed)return
      group.userData.castError=error?.message??String(error)
      failures.push({name,message:group.userData.castError})
      console.warn('Using painted '+name+' — '+group.userData.castError)
      paintDefault()
    }
    function animate(dt,speaking){
      if(!group.visible)return
      frame.time=time+(frame.action==='row'?0:phase)
      frame.dt=dt
      frame.actionTime+=dt
      frame.dialogue=speaking?c.line:null
      frame.elapsed=c.elapsed??0
      frame.speech=speaking && frame.action!=='whistle'?speech(c.elapsed??time,c.line):0
      // A glance follows the bird only when she is in the actor's eyeline.
      frame.look=null
      if(!isBird && c.g && (model==='Gardener'||speaking||frame.action==='point')){
        const dx=c.g.x-group.position.x, dz=c.g.z-group.position.z, a=group.rotation.y
        if(dx*sin(a)+dz*cos(a)>.21*Math.hypot(dx,dz))frame.look=c.g
      }
      try{rig.pose(frame)}
      catch(error){
        if(usingDefault)throw error
        fallback(error)
        rig.pose(frame)
      }
    }
    if(entry===standard || entry===human)paintDefault()
    else try{
      const factory=typeof entry==='function'
      const next=factory?entry(role):glb(role,{
        ...entry,playback:{reach:'progress',kneel:'progress',point:'progress',...entry.playback},
      })
      const label=factory?entry.name||'custom':entry.file
      if(next?.then){
        paintDefault()
        const pending=next.then(result=>{
          install(result,label)
          if(!disposed)animate(0,!!frame.dialogue)
        }).catch(fallback)
        loading.add(pending)
        pending.then(()=>loading.delete(pending))
      }else install(next,label)
    }catch(error){fallback(error)}
    return {name,model,group,frame,animate}
  }

  function place(map,name,p,heading,action,amount,perched,scale,blocking){
    let slot=map.get(name)
    const fresh=!slot
    if(fresh){
      slot=create(name,map===birds)
      map.set(name,slot)
    }
    const {group,frame}=slot
    group.visible=true
    group.position.copy(p)
    group.rotation.y=heading
    if(map===birds)group.scale.setScalar(scale)
    if(frame.action!==action)frame.actionTime=0
    frame.action=action
    frame.amount=clamp(amount,0,1)
    frame.perched=perched
    frame.blocking=blocking
    if(fresh)slot.animate(0,c.line?.speaker===name)
    return group
  }
  function actor(name,p,heading=0,action='idle',amount=1,blocking){
    const figure=place(people,name,p,heading,action,amount,false,1,blocking)
    if(name==='Gardener')c.mullai=figure
    return figure
  }
  function bird(name,p,heading=0,perched=false,scale=1,blocking){
    return place(birds,name,p,heading,perched?'perch':'fly',1,!!perched,scale,blocking)
  }
  function update(dt=0){
    time+=dt
    // Anchor Pip's toes to the pale fabric. The lining sits just under
    // the basket's origin and the rig's feet are 29 mm below its centre.
    if(c.basket&&c.id!==22){
      const {g,basket:b}=c
      const seated=c.perched && !c.hidePip && Math.hypot(g.x-b.x,g.z-b.z)<.1 && abs(g.y-b.y-.029)<.013
      if(seated){
        if(!imprint){
          imprint=shade.clone()
          imprint.scale.setScalar(.119)
          c.root.add(imprint)
        }
        imprint.position.set(g.x,b.y-.002,g.z)
        imprint.rotation.set(-PI/2,-g.heading,0,'YXZ')
      }
      if(imprint)imprint.visible=seated
    }
    const name=c.line?.speaker
    const voice=voices[name]??name
    for(const map of [people,birds]){
      let speaker=map.get(name)??map.get(voice)
      if(name && !speaker?.group.visible){
        for(const item of map.values())if(item.group.visible && item.model===voice){speaker=item;break}
      }
      for(const item of map.values())item.animate(dt,item===speaker)
    }
  }
  function dispose(){
    disposed=true
    for(const map of [people,birds]){
      for(const {group} of map.values())group.removeFromParent()
      map.clear()
    }
    templates.clear()
    release()
  }
  return {actor,bird,update,dispose,failures,get ready(){return Promise.all(loading)}}
}
