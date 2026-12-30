// Three independent monochrome brush plates. The shader supplies the warm
// glaze and reflected light, and reads each channel at its physical scale.
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
const {createCanvas,ImageData}=createRequire(new URL('../../gardens/package.json',import.meta.url))('@napi-rs/canvas')
const W=1536, N=W*W, plates=new Uint8ClampedArray(N*4).fill(255)
const canvas=createCanvas(W,W), g=canvas.getContext('2d')
let state=621
const r=(a=0,b=1)=>a+(b-a)*((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
const pick=a=>a[Math.floor(r()*a.length)]
const grey=(t,a=1)=>{const k=Math.round(t);return 'rgba('+k+','+k+','+k+','+a+')'}
function clear(){g.fillStyle=grey(128);g.fillRect(0,0,W,W)}
function record(k){
  const data=g.getImageData(0,0,W,W).data
  let sum=0
  for(let i=0;i<N;i++)sum+=data[4*i]
  for(let i=0;i<N;i++)plates[4*i+k]=data[i*4]+127.5-sum/N
}
function wrap(x,y,radius,paint){
  for(let a=x+radius>=W?-W:0;a<=(x-radius<0?W:0);a+=W)
    for(let b=y+radius>=W?-W:0;b<=(y-radius<0?W:0);b+=W){
      g.save();g.translate(x+a,y+b);paint();g.restore()
    }
}
function shape(points,value,opacity=1){
  g.beginPath()
  for(const [u,v] of points)g.lineTo(u,v)
  g.closePath()
  g.fillStyle=grey(value,opacity);g.fill()
}
// Chisel brush. Turn the wrist once, then run the last bristles out past the tip.
function stroke(x,y,l,w,angle,ink,alpha=1,turn=.16){
  const curl=w*r(-turn,turn), heel=r(.5,1), split=r(.5,.96)
  const points=[[-.035,-.1],[.03,-.45],[.19,-.47],[.2,-.52],[.63,-.41],[1,-.24],[split,-.10],[.96,-.018],[.87,.04],[.9,.15],[.69,.34],[.54,.31],[.31,.5],[.04,heel*.47],[.10,.27]]
  const run=points.map(([a,b])=>[a*l,b*w+4*a*(1-a)*curl])
  if(w>3)for(let i=0;i<3;i++){
    const a=r(.02,.35),b=r(.53,1.09),y=w*pick([-.55,.54]),t=r(.04,.125)*w
    run.push([[l*a,y],[l*(a+b)*.49,y+curl],[b*l,y*.56],[b*l*.715,curl*.64+y*.84+t]])
  }
  const draw=()=>{
    g.rotate(angle)
    shape(run.slice(0,15),ink,alpha)
    for(let i=15;i<run.length;i++)shape(run[i],ink,alpha*.6)
  }
  wrap(x,y,l*1.17+w,draw)
}
function scumble(n,l,w,angle,spread,opacity,tones){
  for(let i=0;i<n;i++){
    const x=r(0,W),y=r(0,W),a=angle+r(-spread,spread),size=l*r(.29,1.5)
    stroke(x,y,size,w*r(.41,1.28),a,pick(tones),r(.32,1)*opacity)
  }
}
const loose=[54,78,105,118,147,163,187,202]
clear()
// A running bond of moulded tiles. Offset the contact shadow, leave a
// strip of fired ochre on the lip and an uneven dark cut along the flank.
for(let row=0;row<4;row++)for(let col=0;col<6;col++){
  const x=256*col+128*(row%2),y=384*row,t=r(110,144),left=r(3,10),lip=r(4,15)
  wrap(x,y,440,()=>{
    shape([[0,0],[256,0],[256,384],[0,384]],69)
    shape([[left,-4],[235,-2],[255,6],[253,346],[241,377],[45,383],[13,376],[5,341]],95)
    shape([[left,2],[247,6],[245,325],[232,365],[37,378-lip],[11,355]],t)
    shape([[left+2,10],[31,101],[24,281],[37,367],[15,348]],185,.54)
    shape([[218,24],[248,7],[244,238],[237,333],[218,355],[232,169]],73,.46)
    shape([[15,350],[83,358-lip],[155,354],[237,346],[229,368],[120,371],[47,378],[20,370]],191,.76)
    shape([[18,355],[36,354],[78,366],[224,351],[187,363],[68,370],[39,367]],231,.71)
    shape([[6,1],[250,0],[235,15],[110,17],[38,26],[18,36]],58,.66)
    if(r()<.34)shape([[178,360],[187,338],[191,340],[200,346],[205,363],[203,378],[169,376]],88,.76)
  })
  for(let i=0;i<42;i++)stroke(x+r(10,216),y+r(17,318),r(12,82),r(3,36),r(.93,1.82),pick(loose),r(.1,.53))
  for(let i=0;i<16;i++)stroke(x+r(4,173),y+r(337,381),r(10,76),r(1,10),r(-.23,.045),pick([227,208,70,50]),r(.28,.67))
}
scumble(1200,82,16,-.37,.28,.36,loose)
scumble(2850,32,5,-.33,.30,.49,loose)
record(0)
clear()
// Long pulls converge on carved knots. A split grain is painted as a
// pair of nested tapers, so it stays readable under the oblique eaves.
for(const [n,l,w,a] of [[180,418,72,.56],[720,220,24,.62],[1700,124,8,.67],[2200,53,3,.54]])
  scumble(n,l,w,0,.035,a,[45,67,84,101,144,182,200,207])
for(let i=0;i<10;i++){
  const x=r(0,W),y=r(0,W),l=r(68,172),h=r(8,27)
  wrap(x,y,l*2.2,()=>{
    g.rotate(r(-.044,.044))
    for(let j=0;j<6;j++){
      const m=l*(1.7-.19*j),v=h*(1.61-.26*j)
      g.beginPath();g.moveTo(-m,0)
      g.bezierCurveTo(-.21*m,0,-.32*m,-v,.03*m,-v)
      g.bezierCurveTo(.54*m,-.9*v,.28*m,-.07*v,m,0)
      g.bezierCurveTo(.32*m,.14*v,.14*m,1.12*v,-.17*m,.86*v)
      g.bezierCurveTo(-.44*m,.63*v,-.48*m,.12*v,-m,0)
      g.fillStyle=grey(j%2?62:193,j===5?.94:.56);g.fill()
    }
  })
}
scumble(1080,87,3.4,.004,.04,.54,loose)
record(1)
clear()
// Broad scumbled stone. Broken groups of flecks follow individual mineral
// seams, with quiet stretches between them.
scumble(210,239,84,-.27,.31,.59,loose)
scumble(1020,97,32,-.29,.43,.52,loose)
for(let j=0;j<88;j++){
  const x=r(0,W),y=r(0,W),a=r(-.69,.16),tone=pick([42,67,91,176,190,215])
  for(let i=0;i<21;i++){
    let d=r(-100,140),t=r(-27,23)
    stroke(x+d,y+a*d+t,r(4,64),r(1.3,12),a+r(-.28,.24),tone,r(.18,.52))
  }
}
scumble(1060,36,6,-.12,.66,.46,loose)
record(2)
g.putImageData(new ImageData(plates,W,W),0,0)
writeFileSync('exports/river-market-strokes.png',canvas.toBuffer('image/png'))
