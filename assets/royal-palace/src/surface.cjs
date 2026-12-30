// Three repeatable monochrome plates in one linear texture. Red is the
// overlapping tile courses, green is drawn along the cut of a beam, and
// blue is the dry brush used to break the glaze over all three materials.
const {createCanvas, Path2D, ImageData}=require('../cache/node_modules/@napi-rs/canvas')
const fs=require('node:fs')
const side=1536, ctx=createCanvas(side,side).getContext('2d')
let seed=1783
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function colour(t){t=Math.max(0,Math.min(255,t|0));return 'rgb('+t+','+t+','+t+')'}
function ground(value){ctx.fillStyle=colour(value);ctx.fillRect(0,0,side,side)}
function plate(){return ctx.getImageData(0,0,side,side).data}
function stroke(points,value,opacity=1){
  const p=new Path2D()
  for(const [x,y] of points)p.lineTo(x,y)
  p.closePath()
  ctx.fillStyle=colour(value);ctx.globalAlpha=opacity;ctx.fill(p);ctx.globalAlpha=1
}
function mark(x,y,length,width,angle,tone,a){
  const lift=rnd()*.43-.19, bristle=.43+.32*rnd()
  ctx.save()
  ctx.translate(x,y);ctx.rotate(angle);ctx.scale(length,width)
  stroke([[0,0],[.04,-.43],[.47,-.5+lift],[.88,-.35],[.74,-.25],[1,-.13],
    [.89,.01],[.98,.11],[bristle,.18+lift],[.91,.21],[.61,.36+lift],[.18,.5],[.035,.31]],tone,a)
  stroke([[.16,-.54],[.41,-.61+lift],[.82,-.455],[.39,-.51+lift]],tone,a*.57)
  ctx.restore()
}
// Draw overlapping courses on a torus. Neighbours share a ragged edge but
// have different shoulders, thickness, highlights and worn noses.
ground(96)
const tiles=Array.from({length:96},()=>Array.from({length:74},rnd))
for(let j=-1;j<=8;j++)for(let i=-2;i<=13;i++){
  const r=tiles[((j+8)%8)*12+((i+12)%12)]
  seed=Math.floor(r[72]*4294967296)
  const d=(j+8)%8
  ctx.save()
  ctx.translate(128*(i+d/8)+r[1]*3-1,192*j+r[2]*7-3)
  const z=119+28*r[0], a=r[3]*4, b=r[4]*5, w=127+r[5]*2
  const nick=24+r[7]*78, depth=r[71]<.68?0:2+5*r[73]
  const lip=[[2,7+a],[7,3+a],[nick-14,1+a],[nick-6,2+b],[nick,2+depth+b],
    [nick+1+r[0]*8,1+b],[w-7,b],[w-1,7+2*b]]
  stroke(lip.map(([x,y])=>[x-4,y-15]).concat([[w+5,38],[-4,40]]),46,.49)
  stroke(lip.map(([x,y])=>[x,y-6]).concat([[w,27],[1,24]]),20,.84)
  stroke(lip.concat([[w-1,80],[w+2,226],[-1,226],[3,133]]),z)
  stroke([[2,8],[7,4+a],[14,8],[9,81],[15,139],[12,213],[-1,210],[2,127]],z-50,.88)
  stroke([[4,12],[9,9],[5,82],[7,170],[2,198]],30,.6)
  stroke([[13,7],[26,19],[20,79],[35,176],[20,201],[12,71]],z-23,.8)
  stroke([[w-10,5+b],[w-4,13],[w-5,91],[w-8,129],[w-5,180],[w-13,173],[w-16,94]],z+33,.93)
  stroke([[w-2,8],[w,118],[w+2,218],[w-4,214]],z-72)
  stroke([[53,12],[106,6],[99,85],[102,47],[78,182],[65,150],[71,81],[49,123]],z+19,.68)
  for(let k=0;k<9;k++){
    const s=8+7*k
    mark(13+97*r[s],14+99*r[s+1],17+r[s+2]*61,1.6+r[s+3]*18,1.54+.14*r[s+4],r[s+5]>.43?217:57,.097+.28*r[s+6])
  }
  stroke(lip.concat(lip.slice().reverse().map(([x,y])=>[x,y+3+r[6]*3])),229,.91)
  if(r[0]>.4)stroke([[11,9+a],[48,5+a],[37,8+a],[78,8+b],[54,16],[26,12]],196,.7)
  if(r[2]>.45)stroke([[80,5+b],[w-8,2+b],[w-4,12+b],[w-21,9+b],[w-26,14+b]],241,.53)
  for(let k=0;k<3;k++){
    const x=13+rnd()*93,y=26+rnd()*131
    mark(x,y,5+35*rnd(),1+2*rnd(),1.42+.3*rnd(),rnd()<.5?37:217,.55)
  }
  ctx.restore()
}
const clay=plate()
// Reuse the very same impressions at each wrap. Make directional cuts of
// several lengths and taper individual strands at the lifted end.
function pass(total,size,ratio,angle,alpha){
  for(let i=0;i<total;i++){
    const x=rnd()*side,y=rnd()*side,length=size*(.35+rnd()),width=length*ratio*(.4+rnd())
    const tilt=angle*(rnd()-.5),tone=rnd()<.54?48+rnd()*66:146+91*rnd()
    const a=alpha*(.33+rnd()*.65)
    const id=seed
    for(let dx of [0,-side,side])for(let dy of [0,-side,side]){
      if(x+dx>side+width||x+dx+length+width<0||y+dy>side+length||y+dy+length<0)continue
      seed=id
      mark(x+dx,y+dy,length,width,tilt,tone,a)
    }
  }
}
ground(128)
pass(500,391,.088,.064,.77)
pass(1650,233,.031,.078,.82)
pass(5400,122,.013,.099,.74)
const straight=plate()
const grain=Buffer.alloc(side*side)
for(let j=0;j<side;j++)for(let i=0;i<side;i++){
  const phase=i*2*Math.PI/side,scale=j*2*Math.PI/side
  const y=j+4.1*Math.sin(phase*2+scale*4)+1.3*Math.cos(phase*5-scale*11)+.62*Math.sin(phase*14+scale*7)
  const k=Math.floor(y),sample=n=>straight[4*(i+((n+side)%side)*side)]
  grain[i+j*side]=Math.round(sample(k)*(1-y+k)+sample(k+1)*(y-k))
}
ground(126)
pass(300,238,.31,.67,.78)
pass(1150,96,.206,.7,.9)
pass(4110,54,.146,.64,.84)
pass(7810,30,.067,.52,.7)
const dry=plate()
const pixels=new Uint8ClampedArray(side*side*4)
for(let i=0;i<side*side;i++){
  pixels[4*i]=clay[4*i];pixels[4*i+1]=grain[i];pixels[4*i+2]=dry[4*i];pixels[4*i+3]=255
}
ctx.putImageData(new ImageData(pixels,side,side),0,0)
fs.writeFileSync('export/Palace-grain.png',ctx.canvas.toBuffer('image/png'))
