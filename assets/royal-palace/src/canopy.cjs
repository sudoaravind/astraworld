// Distances are metres on the catch plane for the southwest sun.
// Paint islands of light with a large knife and an increasingly broken edge.
const {createCanvas}=require('../cache/node_modules/@napi-rs/canvas')
const fs=require('node:fs')
const W=4096,H=2048,c=createCanvas(W,H).getContext('2d')
let state=713
const r=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
c.fillStyle='#101010';c.fillRect(0,0,W,H)
c.setTransform(18,0,0,18,2048,630)
function daub(x,y,w,d,a,k,alpha){
 c.save(); c.translate(x,y);c.rotate(a);c.scale(w,d)
 c.fillStyle=k?'#ffffff':'#020202';c.globalAlpha=alpha
 c.beginPath();c.moveTo(-1,.16);c.lineTo(-.87,-.42)
 c.quadraticCurveTo(-.35,-.81-r()*.31,.21,-.66)
 c.lineTo(.81,-.35);c.lineTo(.62,-.31);c.lineTo(1.1,-.08)
 c.lineTo(.79,.14);c.lineTo(1,.21);c.quadraticCurveTo(.15,.87,-.75,.47);c.closePath();c.fill()
 c.restore()
}
function gap(x,y,w,d,a,light=1) {
 daub(x,y,w*1.22,d*1.14,a,light,.26)
 daub(x,y,w,d,a,light,.9)
 for(let n=0;n<130;n++){
   let t=r()*Math.PI*2,v=.86*r()+.15,dx=w*Math.cos(t)*v,dy=d*Math.sin(t)*v*.73
   let k=r()*.33+.06
   daub(x+dx*Math.cos(a)-dy*Math.sin(a),y+dx*Math.sin(a)+dy*Math.cos(a),w*k,d*k*(.2+r()*.5),a+r()*.77-.385,light,.39+r()*.52)
 }
 // Nested shards and thin broken gaps within each mass.
 for(let n=0;n<65;n++){
   let t=r()*Math.PI*2,v=.62+r()*.75,dx=w*Math.cos(t)*v,dy=d*Math.sin(t)*v*.7
   let X=x+dx*Math.cos(a)-dy*Math.sin(a),Y=y+dx*Math.sin(a)+dy*Math.cos(a),on=r()<.57?light:1-light
   let scale=.23+r()*.97,tilt=a+.95-r()*1.43
   for(let j=0;j<3+r()*14;j++){
     daub(X+(r()-.5)*2.4*scale,Y+(r()-.5)*scale*2,(.14+r()*1.35)*scale,scale*(.045+r()*.69),tilt+(r()-.5)*1.19,on,.37+r()*.6)
   }
 }
}
for(let i=0;i<100;i++){
 let x=r()*212-106,y=r()*97-25
 if(Math.abs(x)<24&&y<23)continue
 gap(x,y,4+r()*15,2+r()*12,.62+r()*.98)
}
for(let p of [[-76,8,19,18,.67],[-59,41,24,17,-.16],[-29,17,21,8,1.24],[-23,16,9,9,1.32],[-8,41,13,14,1.08],[5,32,22,15,1.34],[13,52,17,16,.4],[27,6,18,8,.8],[67,34,22,17,1.13],[56,9,19,14,.69],[61,3,9,12,.79,0],[-16,26,13,12,.66,0],[30,17,15,13,.71,0],[17,11,20,11,1.1,0],[-12,1,19,11,1.41,0],[8.3,9,17.6,12,1.17],[16.4,17,11.5,7.7,.74],[-3,8,8,3,.91],[1,-5.01,4.5,3.25,.66],[12,-6,9,5.3,1.25],[-2,-14.73,6.6,3,.54],[6,-12,11,4,1.05],[3,-16,2.3,1.14,.61]])gap(...p)
// Keep the southern parapet and the right shoulder of the hall together in shade.
for(let p of [[21,6,10.2,11.7,.97,0],[28,-6,18,17,1.19,0],[5,-6.72,6,6,.67,0],[.5,-10.3,7.43,5.26,.64,0],[-4.86,-8.3,7.2,5.1,1.3,0],[4.06,-10.2,5.74,1.93,1.21],[6.78,-6.66,3.3,1.84,.93],[-1.26,-14.1,3.54,2.11,.93],[12,-.9,2.3,1.3,.81],[12,12.9,7.1,5,.84],[43,21,15,17,1.4,0],[74,21,13,18,1.11,0],[59,23,6,4,.78,0],[-12,43,15,14,1.12,0],[16,44,14,12,.84,0],[-24,19,7,8,.98],[3,37,13,9,1.24]])gap(...p)
const px=c.getImageData(0,0,W,H).data
const b=Buffer.alloc(W*H)
for(let i=0;i<b.length;i++)b[i]=px[4*i]
fs.writeFileSync('cache/sun.bin',b)
