// Two matte paintings for the studio only. The architecture is always rendered in 3D.
const {createCanvas}=require('../cache/node_modules/@napi-rs/canvas')
const fs=require('node:fs')
let seed=778
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function stroke(c,x,y,width,rise,thick,color,a) {
  c.save();c.translate(x,y);c.transform(1,rise/width,0,1,0,0)
  c.fillStyle=color;c.globalAlpha=a
  const q=width,t=thick,d=t*(.4-rand())
  c.beginPath();c.moveTo(0,.34*t)
  c.quadraticCurveTo(.34*q,d-.68*t,.82*q,-.38*t)
  c.lineTo(.93*q,-.37*t);c.lineTo(.82*q,-.24*t)
  c.lineTo(1.04*q,-.35*t);c.lineTo(.79*q,.025*t)
  c.lineTo(q*.87,t*.11);c.lineTo(.71*q,.1*t);c.lineTo(.85*q,.19*t)
  c.quadraticCurveTo(.37*q,d+.4*t,0,.34*t);c.fill()
  c.restore()
}
function save(canvas,name) {
 fs.writeFileSync('cache/'+name+'.jpg',canvas.toBuffer('image/jpeg',96))
}
{
 const sky=createCanvas(4096,2048),c=sky.getContext('2d'),grad=c.createLinearGradient(0,350,0,1061)
 for (const [p,v] of [[0,'#205572'],[.45,'#5099af'],[.67,'#8cc6ce'],[.82,'#badbd3'],[.95,'#fff5c8'],[1,'#ffc586']])grad.addColorStop(p,v)
 c.fillStyle=grad;c.fillRect(0,0,4096,2048)
 const jitter=()=>rand()-.5
 function smear(x,y,w,h,slope,col,a) {
    for(let i=0;i<10;i++){
      let l=w*(.21+rand()*.89),dx=w*jitter()*.53
      stroke(c,x+dx,y+dx*slope+jitter()*h,l,slope*l,h*(.08+rand()*.71),col,a*(.39+rand()*.71))
    }
 }
 // The sky is painted in arcs of increasingly opaque scumble.
 for(let i=0;i<355;i++){
    let x=rand()*4350-205,y=380+rand()*558
    let l=80+rand()*470
    smear(x,y,l,4+rand()*33,-.31+.13*Math.sin(x*.013),rand()>.23?'#fffad5':'#2c6c8a',rand()*.079)
 }
 for(let i=0;i<36;i++){
    let x=rand()*4270-100,y=600+rand()*360
    let l=120+rand()*200
    smear(x,y,l,16+rand()*64,-.33,'#e4ebd6',.168)
    for(let j=0;j<14;j++){
      let dx=jitter()*l*.8,dy=28*jitter(),v=y-.33*dx+dy
      smear(x+dx,v,18+rand()*74,4+rand()*24,-.35,'#ffffd8',.14+rand()*.23)
    }
 }
 // Three cut edges in humid air. Keep a bright opening above the seat of audience.
 const ang=x=>2*Math.PI*x/4096
 const f=x=> Math.sin(ang(x)*11+2.1)*.19+Math.sin(ang(x)*24+1.32)*.125+Math.cos(ang(x)*41)*.087+Math.sin(ang(x)*95)*.053
 const notch=x=>Math.max(.13,Math.min(1,.78-.5*Math.cos(ang(x-1320)*4.)))
 function palm(x,y,h,col,tint) {
   c.save(); c.translate(x,y); c.scale(h,h)
   const tilt=jitter()*.42
   c.fillStyle=col;c.beginPath();c.moveTo(-.034,.19);c.quadraticCurveTo(-.025,-.59,tilt,-1)
   c.quadraticCurveTo(.029,-.53,.042,.18);c.fill()
   c.translate(tilt,-1)
   for(let i=0;i<10;i++){
     c.save();c.rotate(jitter()*.28)
     if(i%2)c.scale(-1,1)
     let w=.17+rand()*.62,d=.1+rand()*.46,y=-.17+rand()*.55
     c.fillStyle=i%3?tint:col
     c.beginPath();c.moveTo(0,0)
     c.quadraticCurveTo(.52*w,-d,w,y)
     for(let j=15;j>=0;j--){
       let p=j/16,t=p*p*y-2*p*d*(1-p)
       c.lineTo(p*w,t+(.018+rand()*.17)*Math.sin(p*Math.PI)); c.lineTo(p*w-.011,t+.017)
     }
     c.fill();c.restore()
   }
   c.restore()
 }
 function crown(x,y,r,low,high,rim) {
   for(let i=0;i<20;i++){
     let u=jitter(),v=jitter(),l=r*(.2+rand()*.68)
     stroke(c,x+u*r*.95-l*.44,y+v*r*.6+u*u*r,l,-r*(.06+jitter()*.35),r*(.15+rand()*.68),v>-.12?low:high,.54+rand()*.37)
   }
   for(let i=0;i<9;i++){
     let u=jitter()*.81,v=jitter(),l=r*(.06+rand()*.22)
     stroke(c,x+u*r-l*.44,y+v*r*.17+(u*u-.37)*r,l,jitter()*l*.88,l*(.4+rand()*.71),rim,.33+rand()*.47)
   }
 }
 for(let i=0;i<5;i++){
   const [low,hi,rim]=[['#88b4bd','#9fc4c2','#cfddd0'],['#6f9eab','#87b8b6','#acd1c3'],['#51838e','#6aa09d','#90bcb2'],['#316265','#417878','#679f8a'],['#20474b','#355f57','#719358']][i]
   function height(x){
     return 1033-Math.max(15,notch(x)*((178-29*i)*(1+f(x+i*330)*(1.08+i*.12))+19*Math.cos(ang(x)*9+i*1.22)))
   }
   c.fillStyle=low;c.beginPath();c.moveTo(0,1260)
   for(let x=0;x<=4096;x+=4)c.lineTo(x,height(x))
   c.lineTo(4096,1260);c.fill()
   for(let j=0;j<1200;j++){
      let x=rand()*4096
      stroke(c,x,height(x)+rand()*98,rand()*75+8,-9,jitter()*17+19,hi,.29)
   }
   if(i>=2){
      for(let j=0;j<72;j++){
        let x=rand()*4096
        palm(x,height(x)+22,(.44+rand()*.62)*(i*21),low,hi)
      }
   }
   for(let x=-24;x<4120;x+=3+rand()*5){
      const r=5+rand()*(4+i*8)
      crown(x,height(x)+jitter()*r*.94,r,low,hi,rim)
      if(i>2)crown(x,height(x)+r*.98+rand()*28,r*1.63,low,hi,rim)
   }
 }
 for(let i=0;i<130;i++)smear(rand()*4180-78,919+rand()*105,55+rand()*311,3+rand()*13,-.026,'#bad6bb',rand()*.043)
 save(sky,'Air')

}
{
 const mat=createCanvas(3072,2048),c=mat.getContext('2d')
 c.translate(1536,1024);c.scale(10,-10);c.translate(0,-20)
 const grad=c.createRadialGradient(-12,27,5,0,20,144)
 for(const [p,v] of [[0,'#52b2a4'],[.43,'#277671'],[.72,'#1c535c'],[1,'#12323e']])grad.addColorStop(p,v)
 c.fillStyle=grad;c.fillRect(-154,-83,308,206)
 for(let j=0;j<4700;j++){
   let x=rand()*322-166,y=rand()*209-81,w=rand()*19+2
   stroke(c,x,y,w,.28*w+.7*rand(),rand()*3.7+.11,rand()>.5?'#66b2a4':'#122d39',.018+.077*rand())
 }
 for(let i=0;i<7000;i++){
    let x=rand()*226-113,y=rand()*112-35,w=.41+rand()*8
    let col=rand()<.57?'#0d4646':rand()<.6?'#74cfab':'#e4f5ca'
    stroke(c,x,y,w,jitterY(),rand()*.49+.035,col,.032+rand()*.19)
 }
 function jitterY(){return (rand()-.5)*.37}
 // Contact washes around the outside of the walls and under the stair flights.
 for(let j=0;j<42;j++){
   let k=j*.178
   c.globalAlpha=.047
   c.strokeStyle='#052330';c.lineWidth=k+.24
   c.strokeRect(-97.21+k*.021,-13.8+k*.154,194.4+k*.24,70.8+k*.15)
   c.strokeRect(-3.74,-19.1,7.48,3.44)
 }
 // Fall off to a solid ground before the clamp sampler reaches the edges.
 c.resetTransform();c.translate(1536,1024);c.scale(1.5,1);c.translate(-1536,-1024)
 c.globalAlpha=1
 const edge=c.createRadialGradient(1536,1024,729,1536,1024,1014)
 edge.addColorStop(0,'rgba(18,50,62,0)');edge.addColorStop(1,'#12323e')
 c.fillStyle=edge;c.fillRect(0,0,3072,2048)
 save(mat,'Studio')
}
