import {mix} from '../story/landmark-paint.mjs'

const {PI,pow,sin,cos}=Math
const dark=0x123d3b
const colours=[0x326951,0x509348,0x44743f,0x366d53,0x467f40,0x7d922d]

// A cupped blade has its own midrib. The lifted side picks up the warm
// light of the shaft, the underside reflects the blue of the river.
function blade(pen,rib,colour,segments){
  const pale=mix(colour,0xf1da74,.58)
  const at=(t,w)=>{
    const span=pow(sin(PI*t),.74)*(.81+.46*sin(PI*t+.76))
    return rib(t,w*span,w*w*span)
  }
  for(const side of [-1,1]){
    const green=side<0?colour:mix(colour,0x057065,.43)
    const mid=t=>mix(green,pale,.47*t*t)
    const tint=t=>mix(dark,green,.29+.62*sin(2.38*t))
    for(let i=0;i<segments;i++){
      const a=i/segments,b=(i+1)/segments
      pen.face([mid(a),tint(a),tint(b),mid(b)],at(a,0),at(a,side),at(b,side),at(b,0))
    }
  }
  if(segments>4){
    const tip=mix(colour,0xd4cd74,.65)
    for(let i=0;i<segments-1;i++){
      const t=i/segments,u=(i+1)/segments
      const a=t=>rib(t,-.037*(1-t),-.015)
      const b=t=>rib(t,.037*(1-t),-.015)
      pen.face([tip,tip,pale,pale],a(t),b(t),b(u),a(u))
    }
  }
}

export function shoot(pen,x,y,z,span=.48){
  const {rand}=pen
  const turn=2*PI*rand()
  for(let j=0;j<7;j++){
    const a=turn+2.4*j,r=span*(.23+.55*rand())
    const up=.24+.39*rand(),lean=rand()-.5
    const width=.231+.11*rand()
    const rib=(t,w,h)=>{
      const b=r*(width*w+.12*sin(PI*t)*lean)
      return [x+r*sin(a)*t+b*cos(a),y+r*(up*sin(t*PI*.87)+.4*lean*w-.24*t-.16*h),
        z+r*cos(a)*t-b*sin(a)]
    }
    blade(pen,rib,colours[Math.floor(rand()*colours.length)],6)
  }
}

export function curtain(pen,x,y,z,length,close=false){
  const {rod,rand}=pen
  const phase=rand()*6.28
  const n=Math.max(2,Math.floor(length/(close?.173:.263)))
  const dir=(rand()-.5)*.23
  const anchor=t=>[x+.073*sin(phase+t*9)+dir*t,y-t*length,z+.084*cos(phase+7*t)]
  for(let i=0;i<n;i++){
    const here=anchor(i/n)
    rod(here,anchor((i+1)/n),.012-.008*i/n,i%2?0x594630:0x4e4929,4,false)
    const a=phase+i*2.408
    const [u,v,k]=here
    const r=.11+.21*rand()
    const dx=sin(a),dz=cos(a)
    const drop=.39+rand()*.49
    const rib=(t,w,h)=>{
      const bend=.69*t+.13*sin(t*PI)
      const curl=.114*sin(t*3.1+.22)-.148*h
      return [u+r*(dx*bend+.276*dz*w),v+r*(curl-drop*t*t-.207*w),
        k+r*(dz*bend-.276*dx*w)]
    }
    blade(pen,rib,colours[Math.floor(rand()*colours.length)],close?6:3)
    if(close&&i%3===0){
      const p=rib(.034,0,0)
      const grip=j=>[p[0]+.028*sin(j),p[1]-.014*j,p[2]+.019*(1-cos(j))]
      for(let j=0;j<12;j++)rod(grip(j*.649),grip((j+1)*.649),.0029,0x938646,3,false)
    }
  }
}
