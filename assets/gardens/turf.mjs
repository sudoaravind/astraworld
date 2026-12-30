// The ground wash under the living grass. Draw a periodic field of
// tapered strokes, with separate pigment on the two sides of each fold.
import { createCanvas } from '@napi-rs/canvas'
import { writeFileSync } from 'node:fs'

const n=1024, canvas=createCanvas(n,n), ctx=canvas.getContext('2d')
let seed=71982
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const {cos,sin,PI}=Math
const tone=v=>'rgb('+[v,v,v].map(Math.round)+')'

ctx.fillStyle=tone(84)
ctx.fillRect(0,0,n,n)
for(let i=0;i<19200;i++){
  const x=n*random(), y=n*random()
  const flow=sin(2*PI*(y+x)/n)+.56*cos(4*PI*y/n)
  const angle=.32*flow+.88*(random()-.5)
  const dx=cos(angle), dy=sin(angle)
  const l=22+random()*62, w=1.7+random()*3.7
  const curl=(random()-.5)*.33*l
  const value=95+91*random()+flow*11
  const shine=7+random()*28
  for(const a of [x-n,x,x+n])for(const b of [y-n,y,y+n]){
    if(a< -95 || a>n+95 || b< -95 || b>n+95)continue
    ctx.setTransform(dx,dy,-dy,dx,a,b)
    for(const side of [-1,1]){
      const gradient=ctx.createLinearGradient(0,0,l,0)
      gradient.addColorStop(0,tone(value*.48))
      gradient.addColorStop(.64,tone(value+side*shine*.68))
      gradient.addColorStop(1,tone(value+32+side*shine*.45))
      ctx.fillStyle=gradient
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.quadraticCurveTo(l*.52,curl,l,0)
      ctx.quadraticCurveTo(l*.45,curl+side*w*1.7,0,side*w*.54)
      ctx.fill()
    }
  }
}
writeFileSync(new URL('../../web/gardens/turf.webp',import.meta.url),canvas.toBuffer('image/webp',94))
