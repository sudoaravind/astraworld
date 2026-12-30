// A seamless cylindrical painting in angular coordinates. The water shader
// looks into the very same painting for each reflected ray.
import { createCanvas } from '@napi-rs/canvas'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const W=8192, H=1536, horizon=H-24, unit=W/(2*Math.PI)
const canvas=createCanvas(W,H)
let c=canvas.getContext('2d')
const {cos,sin,abs,exp,pow,PI,min,max}=Math
let seed=16467
function r(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const range=(a,b)=>a+(b-a)*r()
const pick=a=>a[Math.floor(r()*a.length)]
const clamp=t=>min(1,max(0,t))
const col=hex=>hex.match(/../g).map(p=>parseInt(p,16))
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*clamp(t))
const rgb=a=>'rgb('+a.map(v=>Math.round(min(255,max(0,v)))).join(',')+')'
const adjust=(a,value)=>a.map(q=>q+value)
const sunX=W/2+.316*unit, sunY=horizon-.145*unit
const delta=x=>((x-sunX+W*1.5)%W)-W*.5
const solar=(x,scale)=>exp(-((delta(x)/scale)**2))
function wash(x,y,w,h,color,alpha){
  c.save()
  c.translate(x,y);c.scale(w,h)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color);g.addColorStop(1,color+'00')
  c.fillStyle=g;c.globalAlpha=alpha;c.fillRect(-1,-1,2,2);c.restore()
}
function mark(x,y,w,h,a,color,alpha=1,wrap=W){
  const co=cos(a),si=sin(a)
  const line=[[-.52,range(-.54,.11)],[-.31,-.44],[.23,-.46],[.44,-.48],[.51,.07],[.34,.14],[.47,.26],[.14,.42],[-.25,.51],[-.47,.27]]
  c.fillStyle=color;c.globalAlpha=clamp(alpha)
  function draw(cx){
    c.beginPath()
    for(const [u,v] of line)c.lineTo(cx+w*co*u-h*si*v,y+w*si*u+h*co*v)
    c.closePath();c.fill()
  }
  draw(x);if(x<w)draw(x+wrap);if(x>wrap-w)draw(x-wrap)
  c.globalAlpha=1
}
const grad=c.createLinearGradient(0,0,0,horizon)
for(const [stop,color] of [[0,'#122945'],[.48,'#30628b'],[.726,'#61a8bc'],[.86,'#b7dacf'],[.966,'#f0dbad'],[1,'#f6d8a0']])grad.addColorStop(stop,color)
c.fillStyle=grad;c.fillRect(0,0,W,H)
wash(sunX,sunY,1330,510,'#ffbc68',.88)
wash(sunX,sunY,570,365,'#fff8c3',.98)
// Lay the sky down in long diagonal passes.
for(let i=0;i<56000;i++) {
  const x=r()*W,y=r()*H
  mark(x,y,range(13,136),range(3,24),-.36+.22*sin(x*.007+y*.003)+range(-.14,.14),pick(['#285179','#76c7d6','#fff4d7','#144665']),range(.014,.052))
}
function cloud(x,y,w,h) {
  const warm=.2+.77*solar(x,1000)+.32*(y/H-.74)
  const base=lerp(col('587fa0'),col('c17972'),warm)
  const tip=lerp(col('d2f2ee'),col('ffdfab'),warm)
  const angle=range(-.14,.14)
  for(let k=0;k<18;k++){
    const z=range(-.5,.5), u=x+z*w
    const height=h*(.16+1.3*(.5-abs(z)))*range(.38,1.74)
    const v=y+z*w*angle+range(-.09,.09)*h
    const size=range(.046,.19)*w
    for(let j=0;j<56;j++){
      const dx=range(-1,1), dy=range(.03,1)*Math.sqrt(1-dx*dx)
      const color=lerp(base,tip,clamp(.21+r()*.19+(dy>.65?.38:.0)+.15*(dx>0)))
      mark(u+dx*size,v-height*dy,size*range(.18,1.39),height*range(.09,.36),angle+range(-.32,.24),rgb(color),range(.09,.39)*(1-.8*solar(x,215)))
    }
    for(let j=0;j<20;j++)mark(u+size*range(-1,1),v+height*range(-.13,.08),size*range(.28,2.1),range(1,8),angle-.03,rgb(tip),.32)
  }
}
for(let i=0;i<75;i++)cloud(r()*W,horizon-range(120,990),range(120,682),range(28,137))
cloud(3820,1137,900,183)
cloud(5290,1260,1100,165)
wash(sunX,sunY,612,485,'#ffe3a0',.83)
wash(sunX,sunY,258,224,'#fff3b4',.94)
wash(sunX,sunY,118,118,'#fff8c6',.98)
c.fillStyle='#ffffe6';c.beginPath();c.arc(sunX,sunY,48,0,PI*2);c.fill()
// Vary the scale and leading edge of each distant ridge. Leave an opening
// around the strongest light. The nearest crowns are broken up by hand.
function terrain(x,i) {
  const angle=x/unit
  const j=i*9.67
  let n=sin(angle*(i+4)+j)*.27+sin(angle*15+j*1.2)*.22
  for(const f of [27,45,79,133,253,493,897,1601,2491])
    n+=sin(angle*f+sin(angle*17+j)*1.35+4*j)*4.84/f
  const opening=1-solar(x,[432,517,658,794][i])*.95
  const spread=.63+.47*cos(angle*3.0+j*.13)**2
  return [398,289,215,115][i]*max(.08,.72+n)*opening*spread + [74,29,3,-9][i]
}
const ranges=[
  ['738ea1','a0c7cc','c4dade','98c2c4'],
  ['416781','5f9099','96bdad','78b5b2'],
  ['183e52','245767','618b75','5c989c'],
  ['081d30','103340','365b4b','376b72'],
]
for(let i=0;i<4;i++){
  const [base,mid,lite,fog]=ranges[i].map(col)
  const ridge=Array.from({length:W},(_,x)=>terrain(x,i))
  const skyGold=col('ffe6ac')
  // The sweeps under each crown follow the slope and cool toward the shadows.
  for(let x=0;x<W;x++){
    const h=ridge[x]
    if(h<=0)continue
    const edge=clamp(h/28)
    const shade=lerp(mid,base,.31+.48*cos(x*.009+i)+.25*cos(x*.041))
    const air=solar(x,550-i*80)*(.66-i*.04)
    const g=c.createLinearGradient(0,horizon-h,0,horizon)
    g.addColorStop(0,rgb(lerp(shade,skyGold,air)))
    g.addColorStop(.63,rgb(lerp(base,skyGold,air)))
    g.addColorStop(1,rgb(lerp(fog,skyGold,air)))
    c.globalAlpha=edge*edge*(3-2*edge)
    c.fillStyle=g;c.fillRect(x,Math.floor(horizon-h),1,Math.ceil(h)+26);c.globalAlpha=1
  }
  for(let j=0;j<25000;j++){
    const x=Math.floor(W*r()), h=ridge[x], v=r()
    if(h<=6)continue
    const l=range(.28,1.15)
    const k=sin(x*.027+v*5.1)+.36*cos(x*.098)
    const color=lerp(lerp(base,lite,k*.35+.31),skyGold,.62*solar(x,590-i*80))
    mark(x,horizon-h*v,range(4,35)*l,range(1.4,12)*l,range(-.47,.61)+k*.36,rgb(color),range(.085,.34))
  }
  for(let j=0;j<1950;j++){
    const x=Math.floor(r()*W),h=ridge[x]
    if(h<8)continue
    const y=horizon-h*range(.36,1.02)
    const size=range(3,11)*(i+1)*.88
    const light=clamp(.35+.48*sin(x*.018-i)+.21*cos(y*.091)+range(-.3,.32))
    for(let b=0;b<20;b++){
      const dx=range(-.88,.88),dy=range(-.83,.7)*Math.sqrt(1-dx*dx)
      const value=light*.61-.49*dy+(delta(x)>0?-dx:dx)*.18
      const color=lerp(lerp(base,mid,value*1.8),lite,(value-.48)*1.76)
      mark(x+dx*size,y+dy*size*.72,range(.27,.83)*size,range(.1,.41)*size,range(-.61,.45),rgb(lerp(color,skyGold,.6*solar(x,550-82*i))),.69)
    }
  }
  for(let j=0;j<3800;j++){
    const x=Math.floor(r()*W),h=ridge[x],w=range(14,176)
    if(h<2)continue
    mark(x,horizon-range(-6,24),w,range(2,9),range(-.055,.055),rgb(lerp(fog,skyGold,solar(x,569-i*84))),range(.08,.23))
  }
  wash(sunX,horizon-40,920-i*142,190,'#ffefa8',.217)
}
// A ragged veil of horizontal mist joins the silhouettes to their reflections.
for(let x=0;x<W;x++){
  const air=solar(x,517)
  const g=c.createLinearGradient(0,horizon-28,0,horizon+2)
  const color=lerp(col('679996'),col('ffe7a9'),air)
  g.addColorStop(0,'rgba(162,199,185,0)')
  g.addColorStop(1,rgb(color))
  c.fillStyle=g;c.globalAlpha=.76
  c.fillRect(x,horizon-28,1,54)
}
c.globalAlpha=1
for(let j=0;j<2800;j++){
  const x=r()*W
  mark(x,horizon-range(-4,18),range(27,202),range(1,6),range(-.024,.024),rgb(lerp(col('bed0c3'),col('ffefb4'),solar(x,576))),range(.015,.1))
}
// A few slanting breaks in the haze, softened by many uneven dry strokes.
for(let i=0;i<13;i++){
  const x=sunX+range(-1020,1010), w=range(29,189)
  for(let j=0;j<220;j++){
    const t=range(.04,.97),v=range(-.5,.5)
    mark(x-t*235+v*w,1098+t*395,range(61,311),range(1.6,14),-1.036,'#ffeead',.016*(1-abs(2*v)))
  }
}
for(let j=0;j<44000;j++){
  const x=r()*W,y=r()*H
  mark(x,y,range(9,82),range(.84,5.1),range(-.93,-.63),pick(['#92bdd4','#fff8d2','#152541']),range(.013,.044))
}
writeFileSync('../../web/paint/estuary.webp',canvas.toBuffer('image/webp',94))
// Tileable pigment and bristle breakup for horizontal reflections and ripples.
const tile=createCanvas(1024,1024)
c=tile.getContext('2d')
c.fillStyle='#808080';c.fillRect(0,0,1024,1024)
for(let i=0;i<14500;i++){
  const x=r()*1024,y=r()*1024
  const size=i<1700?range(38,225):range(6,92)
  const w=range(.061,.29)*size
  const a=range(-.24,.19)
  const color=pick(['#242424','#424242','#bcbcbc','#efefef'])
  const alpha=range(.16,.64)
  const s=seed
  for(const off of (y<80?[0,1024]:y>944?[0,-1024]:[0])){
    seed=s
    mark(x,y+off,size,w,a,color,alpha,1024)
    mark(x+.12*size,y+off+w*.15,size*.64,w*.13,a,color,alpha*.68,1024)
  }
}
writeFileSync('../../web/paint/ripples.webp',tile.toBuffer('image/webp',94))
