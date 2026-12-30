import * as T from '../vendor/three.js'
import {makeMullai} from './mullai.mjs'

// Sculpt in millimetres. Each joint is a single indexed patchwork, including
// all its embroidery, jewellery and painted details. Palettes go from the
// reflected light in the shadows through the local dye to the sunlit edge.
const {sin,cos,PI,sqrt,abs,max,min} = Math
const tau=PI*2, clamp=(x,a=0,b=1)=>max(a,min(b,x)), mix=(a,b,t)=>a+(b-a)*t
const sides=[-1,1]
// Broken, overlapping strokes. Map the pigment in modelling coordinates
// so the weave stays put on the skin and cloth through every pose.
function brush(){
  const n=128, data=new Uint8Array(n*n*4).fill(255)
  let seed=314
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<1100;i++){
    const x=roll()*n,y=roll()*n,len=3+roll()*28,shift=roll()*4-2
    const w=roll()*4, shade=15+roll()*39
    const warm=roll()>.72
    for(let j=0;j<len;j++){
      const f=j/len, r=sin(f*PI)
      for(let k=0;k<w*r;k++){
        const a=Math.floor(x+k+shift*f+r),b=Math.floor(y+j)
        const at=4*((a&127)+(b&127)*n)
        const v=255-shade*r*(.65+roll()*.35)
        data[at]=min(data[at],warm?v+19:v)
        data[at+1]=min(data[at+1],v+4)
        data[at+2]=min(data[at+2],warm?v:v+16)
      }
    }
  }
  const tex=new T.DataTexture(data,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.generateMipmaps=tex.needsUpdate=true
  return tex
}
const material=new T.MeshBasicMaterial({map:brush(),vertexColors:true,side:T.DoubleSide,toneMapped:false})
const palette=(a,b,c)=>[a,b,c].map(hex=>new T.Color(hex))
const gold=palette(0x6b3027,0xe39732,0xfff3af)
const pearl=palette(0x707771,0xeedeb1,0xfffcea)
const ruby=palette(0x651833,0xc12536,0xff9054)
const jade=palette(0x062e3a,0x06847e,0x7fd1a1)
const indigo=palette(0x0d1b32,0x205077,0x6fb7bd)
const lake=palette(0x10273b,0x0d736d,0x7ecc95)
const flame=palette(0x521933,0xc43b22,0xff9453)
const madder=palette(0x31192f,0x9b2933,0xf07143)
const saffron=palette(0x612236,0xd96a17,0xffde67)
const rose=palette(0x401e3c,0xb02f50,0xff9670)
const silk=palette(0x192442,0x693e73,0xe18e9d)
const cotton=palette(0x2c444e,0xc3a576,0xffefc5)
const ink=palette(0x0a111e,0x1e1923,0x495667)
const silver=palette(0x1b2836,0x64585c,0xd9c49b)
const kajal=palette(0x160e1a,0x23101b,0x381b25)
const clay=palette(0x452039,0xb65732,0xffba74)
const umber=palette(0x281d31,0x85392b,0xe79552)
const copper=palette(0x321e31,0xa3482b,0xfaa25c)
const cast={
  Tara:  {skin:umber, cloth:saffron, trim:indigo, size:1.025, short:true, jaw:85, arch:7, smile:6},
  Leela: {skin:copper, cloth:rose, trim:jade, flower:saffron, size:.985, jaw:73, arch:14, smile:12},
  Uma:   {skin:clay, cloth:silk, trim:rose, flower:rose, size:1.01, jaw:78, arch:11, smile:5},
  Asha:  {skin:copper, cloth:madder, trim:cotton, flower:pearl, size:.96, elder:true, jaw:87, arch:10, smile:9},
  Dev:   {skin:copper, cloth:cotton, trim:saffron, size:1.035, man:true, elder:true, jaw:84, arch:7, smile:4},
  Balu:  {skin:umber, cloth:indigo, trim:cotton, size:.97, man:true, elder:true, short:true, jaw:94, arch:12, smile:8},
  Ravi:  {skin:umber, cloth:madder, trim:lake, size:1.035, man:true, short:true, jaw:91, arch:9, smile:10},
  Kayal: {skin:copper, cloth:saffron, trim:rose, flower:pearl, size:.674, child:true, jaw:87, arch:15, smile:12},
  Ilango:{skin:clay, cloth:jade, trim:flame, size:.67, child:true, man:true, short:true, jaw:83, arch:11, smile:11}
}

function patch(parent,name){
  const pos=[],rgb=[],tri=[]
  function grid(nx,ny,draw){
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const [x,y,z,paint,value]=draw(i/nx,j/ny,i,j)
      const n=pos.length/3
      pos.push(x,y,z)
      const k=clamp(value)*2, base=k<1?0:1, t=k-base
      const a=paint[base],b=paint[base+1]
      rgb.push(mix(a.r,b.r,t),mix(a.g,b.g,t),mix(a.b,b.b,t))
      if(i && j)tri.push(n-nx-2,n-1,n,n-nx-2,n,n-nx-1)
    }
  }
  function oval(c,x,y,z,w,h,d,n=10,m=6,light=0){
    grid(n,m,(u,v)=>{
      const a=tau*u,b=PI*(v-.5),s=sin(a)*cos(b),f=cos(a)*cos(b)
      return [x+w*s,y+h*sin(b),z+d*f,c,.43+.21*s+.36*sin(b)+.21*f+light]
    })
  }
  // A tapered stroke with its section transported around the bend. Points
  // are [x,y,z,radius]. A vanishing radius gives a brush-like pointed end.
  function line(c,path,n=5,light=0){
    let side=new T.Vector3(0,0,1), up, axis
    grid(n,path.length-1,(u,v,i,j)=>{
      const p=path[j]
      if(!i){
        axis=new T.Vector3().fromArray(path[min(j+1,path.length-1)]).sub(new T.Vector3().fromArray(path[max(0,j-1)])).normalize()
        if(abs(axis.dot(side))>.99)side.set(1,0,0)
        up=new T.Vector3().crossVectors(axis,side).normalize()
        side.crossVectors(up,axis)
      }
      const a=tau*u, r=p[3], x=side.x*cos(a)+up.x*sin(a), y=side.y*cos(a)+up.y*sin(a), z=side.z*cos(a)+up.z*sin(a)
      return [p[0]+x*r,p[1]+y*r,p[2]+z*r,c,.47+.21*x+.35*y+.25*z+light]
    })
  }
  // Horizontal sections [height, half width, half depth, centre depth, shade, centre x].
  function turn(c,rows,n=16,folds=0){
    grid(n,rows.length-1,(u,v,i,j)=>{
      const [y,w,d,z=0,bias=0,x=0]=rows[j], a=tau*u
      const f=sin(a*7+v*2)+.5*cos(a*11-v)
      const side=sin(a),front=cos(a)
      const light=.41+.34*side+.18*front+.09*v+.16*clamp(-side*5-3.9)-.08*cos(3*a+v)
      return [x+(w+folds*f)*side,y,z+(d+folds*f)*front,c,light+bias+f*folds*.026]
    })
  }
  function finish(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    const uv=[]
    for(let i=0;i<pos.length;i+=3)uv.push((pos[i]+pos[i+2]*.69-pos[i+1]*.13)/125,(pos[i+1]+pos[i+2]*.31)/151)
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(tri)
    const mesh=new T.Mesh(geo,material)
    mesh.name=name
    parent.add(mesh)
    return mesh
  }
  return {grid,oval,line,turn,finish}
}

function joint(parent,name,x=0,y=0,z=0){
  const group=new T.Group()
  group.position.set(x,y,z)
  group.name=name
  parent.add(group)
  return group
}
const steps=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
function section(rows,y){
  let j=1
  while(j<rows.length-1 && y>rows[j][0])j++
  const a=rows[j-1],b=rows[j],k=clamp((y-a[0])/(b[0]-a[0]))
  return [mix(a[1],b[1],k),mix(a[2],b[2],k),mix(a[3]||0,b[3]||0,k)]
}

function portrait(parent,p){
  const {skin,child,man,name,elder,jaw,arch,smile}=p
  const b=patch(parent,'Portrait'), {grid,line,oval}=b
  const cheek=child?110:man?103:99
  const face=[[0,20,37,42],[6,35,31,54],[19,jaw*.7,61,34],[40,jaw,88,15],[63,(jaw+cheek)*.52,105,4],
    [85,cheek,113,0],[103,cheek+6,116,-3],[121,109,117,-7],[140,108,121,-7],[160,109,123,-6],
    [188,110,122,-6],[211,106,115,-6],[243,89,97,-7],[267,57,64,-7],[278,0,0,0]]
  function surface(x,y){
    const [w,d,z]=section(face,y)
    return z+d*sqrt(max(0,1-(x/w)**2))
  }
  // The light breaks across the brow, cheekbone and chin. Keep the hollow
  // under the eye warm, with a narrow band of reflected light at the jaw.
  const planes=[-.24,-.13,.07,-.06,-.015,.035,.04,-.11,.035,.085,.04,-.16,-.2,-.2,-.2]
  const hat=name==='Ravi'||name==='Balu'||name==='Tara'
  grid(40,face.length-1,(u,v,i,j)=>{
    const [y,w,d,z]=face[j],a=u*tau,x=w*sin(a),f=cos(a),s=sin(a)
    const bone=clamp(1-abs(abs(x)-57)/39)*max(0,f)
    const socket=bone*clamp(1-abs(y-121)/26)
    const cheekLight=bone*clamp(1-abs(y-97)/23)
    const shade=.34+.29*s+.31*f+planes[j]+.23*clamp(-s*6-4.7)
      +.22*cheekLight-.19*socket-.12*bone*clamp(1-abs(y-64)/25)
      -.075*clamp(1-abs(x+17)/15)*clamp(1-abs(y-88)/40)
      -(hat?.21:.12)*clamp((y-143+s*9)/30)+.035*sin(j*4+a*6)
    return [x,y,z+d*f,skin,shade]
  })
  for(const s of sides){
    oval(skin,s*108,91,-4,20,34,15,10,7)
    oval(copper,s*115,94,6,10,22,6,8,5,-.18)
    if(!man || name==='Dev'){
      oval(gold,s*114,67,12,12,12,8)
      oval(p.trim,s*114,67,19,6,6,4,7,4)
      if(!man){
        const x=s*116
        line(gold,[[x,65,13,4],[x,48,16,3],[x,44,16,6]])
        b.turn(gold,[[29,2,2,16,-.1,x],[30,18,18,16,.1,x],[35,17,17,16,-.1,x],[44,8,8,16,.24,x],[48,2,2,16,0,x]],10)
        for(let i=-1;i<=1;i++)oval(pearl,x+i*11,26-3*!i,27-abs(i)*4,4,6,4,6,3)
      }
    }
    if(elder){
      for(let j=0;j<2;j++)line(umber,steps(5,t=>{
        const x=s*(71+20*t), y=113-j*7-4*t*t+2*t
        return [x,y,surface(x,y)+1,1.4*sin(PI*t)]
      }),4,-.15)
    }
    const brow=man&&!child?6.7:4.9
    const tilt=child?1:elder?-4:name==='Tara'?7:4
    line(ink,steps(10,t=>{
      const x=(17+72*t)*s,y=143+arch*sin(PI*t)+tilt*t+s*(name==='Tara'?4:2)*(1-t*t)
      return [x,y,surface(x,y)+2,brow*(.55+.61*sin(PI*t)-.54*t)]
    }),5)
    if(!man)line(umber,steps(10,t=>{
      const x=s*(20+64*t),y=121+(child?20:15)*sin(PI*t)+7*t
      return [x,y,surface(x,y)+1,2*sin(t*PI)]
    }),4,-.32)
    grid(7,2,(t,v)=>{
      const x=s*(35+43*t),y=93+7*t+3*t*t+7*(v-.5)*sin(t*PI)
      return [x,y,surface(x,y)+.55,skin,(s>0?.88:.57)+.17*sin(t*PI)*sin(v*PI)]
    })
  }
  // The bridge, tip and alae share a curved profile with the face.
  const nose=[[73,11,3,-.3],[79,19,14,-.22],[84,19,22,.02],[91,14,24,.18],[103,11,16,.08],[124,10,7,.02],[144,14,0,-.04]]
  grid(10,nose.length-1,(u,v,i,j)=>{
    const [y,w,d,bias]=nose[j], x=w*(2*u-1),ridge=sin(PI*u)
    return [x,y,surface(x,y)+d*ridge-1.6,skin,.27+.37*u+.35*ridge**3+bias]
  })
  for(const s of sides){
    oval(skin,s*13,82,111,9,6,9,9,5,-.05)
    oval(kajal,s*11,79,119,4,1.9,2,7,4)
  }
  if(!man && !child)oval(gold,18,86,119,3.8,3.8,4,7,5,.14)
  if(name==='Dev'){
    for(let i=0;i<3;i++)line(pearl,steps(10,t=>{
      const x=78*t-39,y=164+i*8
      return [x,y,surface(x,y)+1.6,2.9]
    }),4)
  }
  if(!man || name==='Dev'){
    oval(madder,0,169,117,7.5,9,3)
    oval(ruby,1,170,119,5,7,2)
    if(!man&&!hat)line(gold,[[0,179,117,1],[0,186,120,4],[0,195,119,0]],6,.15)
  }
  hair(b,p)
  b.finish()

  // Eyeliner follows the almond's upper edge right out past the eye.
  // A single folding patch for both eyes lets the catchlights blink too.
  const eyes=patch(parent,'Eyes')
  for(const s of sides){
    const w=child?32:man?27:31, h=child?17:elder?10:man?11:name==='Tara'?12:14
    function eye(t,v,offset=0){
      const x=s*(50+w*t), arc=max(0,1-t*t),y=115+(child?2:elder?1:5)*t+h*(v<0?.64:1)*v*arc
      return [x,y,surface(x,y)+2.3+6*arc*(1-v*v)+offset]
    }
    eyes.grid(18,6,(u,v)=>[...eye(u*2-1,v*2-1),pearl,.78-.5*v*v-.25*abs(u*2-1)**3])
    for(const [r,col,lift] of [[1,kajal,.9],[.81,umber,1.7],[.64,kajal,2.5]]){
      eyes.grid(16,3,(u,v)=>{
        const a=tau*u,t=.46*r*v*cos(a)-.052*s-.045
        const dy=1.08*r*v*sin(a)+.09
        const k=clamp(dy/((dy<0?.64:1)*(1-t*t)),-1,1)
        return [...eye(t,k,lift),col,.24-.46*sin(a)*v]
      })
    }
    eyes.oval(pearl,...eye(.12*s-.04,.4,3.2),3.5,3.3,2,7,4,.35)
    eyes.oval(gold,...eye(-.19*s,-.53,2.5),1.6,1.5,1,6,3,.25)
    for(const edge of sides)eyes.line(kajal,steps(14,u=>{
      const t=u*2-1+(edge>0?(man?.13:.29)*u**8:0)
      const [x,y,z]=eye(t,edge,1.5)
      return [x,y+max(0,t-1)*27,z,(edge>0?4.3:1.55)*(.06+sin(u*PI)**.7*(.68+.75*u))]
    }),5)
  }
  const lids=eyes.finish()
  const mouth=patch(parent,'Smile')
  const lip=man?palette(0x421721,0x803233,0xba593c):palette(0x481124,0xa83233,0xea7356)
  const curve=t=>49+smile*t*t+2*t*sin(PI*t*.5)**2*(name==='Tara'?-1:1)
  const span=(child?25:man?31:27)+smile*.65
  for(const edge of sides){
    mouth.grid(20,4,(u,v)=>{
      const t=u*2-1,x=t*span, k=1-t*t
      const y=curve(t)+edge*v*k*(edge>0?6+3*sin(abs(t)*7):10)
      return [x,y,surface(x,y)+1+(4+sin(v*PI)*3)*k,lip,edge>0?.21+.22*v:.31+.68*sin(v*PI)*k+.14*t]
    })
  }
  mouth.line(kajal,steps(16,u=>{
    const t=u*2-1,x=t*span,y=curve(t)
    return [x,y,surface(x,y)+1.7+4*(1-t*t),2.15-1.6*t*t]
  }))
  const lips=mouth.finish()
  const opening=patch(parent,'Whistle')
  opening.oval(kajal,0,49,116,5,3.4,1.6,10,4)
  const note=opening.finish()
  return (blink,sing)=>{
    lids.scale.y=1-.94*blink
    lids.position.y=115*(1-lids.scale.y)
    lips.scale.set(1-.59*sing,1+.24*sing,1)
    lips.position.set(0,49*(1-lips.scale.y),4*sing)
    note.visible=sing>.63
  }
}

function hair(b,p){
  const {name,child,elder,man,flower}=p,{line,grid,oval,turn}=b
  const colour=elder?silver:ink
  // Arcs travel from the centre part over each temple and into the knot.
  for(const s of sides){
    grid(32,16,(u,v)=>{
      const a=PI*u, edge=.327+.13*sin(6*a)*max(0,1-1.3*a)-1.64*clamp((a-.56)/1.83)
      const h=mix(edge,PI/2,v), lock=cos(tau*(v*6+.52*sin(a*1.5)))
      const r=cos(h)*(1+.015*lock),light=sin(h)*.19+s*sin(a)*.13+.08*cos(a)
      const sheen=clamp(1-abs(h-.75+.25*sin(a*3))/.21)
      return [s*126*sin(a)*r,149+148*sin(h),-13+149*cos(a)*r,colour,.19+light+.1*lock+.28*sheen]
    })
    for(let j=0;j<6;j++){
      const pale=elder && j%3===1
      line(pale?cotton:colour,steps(14,t=>{
        const a=t*2.72,h=.36+.184*j+.21*sin(a*2.4)-(.82+.18*j)*t
        return [s*128*sin(a)*cos(h),149+149*sin(h),-13+150*cos(a)*cos(h),
          (pale?2:6+2*sin(j*13))*(.33+sin(t*PI)**.5)]
      }),5,-.16)
    }
    if(!man)line(colour,[[s*89,168,74,7],[s*103,143,51,8],[s*101,118,46,5],[s*107,102,44,3],[s*103,84,44,0]])
    if(name==='Kayal'){
      for(let i=0;i<6;i++)oval(ink,s*(121+6*sin(i*2)),80-i*28,-78-i*6,32-i*2,30,29-i*2,9,5)
      oval(rose,s*120,-73,-113,26,10,24)
      oval(ink,s*120,-95,-118,21,26,22)
      for(let i=0;i<5;i++)oval(pearl,s*(107+12*sin(i*2)),120-i*12,-41,10,11,11,6,4)
    }
    if(man && !child && name!=='Dev'){
      line(colour,[[0,67,111,5],[s*14,67,111,8],[s*32,64,103,9],[s*43,60,96,6],[s*52,65,89,1]],7)
    }
  }
  if(name==='Balu'){
    turn(silver,[[-23,3,6,59],[0,59,48,47],[23,76,67,31],[48,92,64,22],[71,95,48,17]],24,4)
    for(let i=-3;i<=3;i++)line(silver,[[i*18,40,95-i*i*3,10],[i*14,13,95-i*i*3,12],[i*9,-18+abs(i)*6,78,1]],5,.1)
    for(let i=0;i<4;i++)grid(20,2,(u,v)=>{
      const a=tau*u, r=134-4*i*i+13*sin(PI*v)
      return [r*sin(a)-5*i,177+29*i+49*v+(i*10-15)*sin(a+.4),(r+15)*cos(a)-10,
        i===1?lake:cotton,.31+.44*v+.27*sin(a)+.11*cos(a)]
    })
    oval(cotton,-17,301,-8,99,33,106)
  }else if(name==='Ravi'){
    turn(lake,[[171,120,131,-8,-.18],[189,125,138,-8,.1],[225,124,130,-8,.1]],24)
    grid(56,14,(u,v,i,j)=>{
      const a=u*tau,r=v*255
      return [r*sin(a),373-r*.58+v*v*(11*sin(a*3)+16*sin(a)),r*cos(a)-7,
        j===13?madder:gold,.53+.22*sin(a)+.08*cos(9*a*v)+.08*(i%2)+.12*(j%2)]
    })
    line(cotton,steps(56,t=>[255*sin(t*tau),225+11*sin(t*tau*3)+16*sin(t*tau),255*cos(t*tau)-7,6]))
  }else if(name!=='Kayal'){
    const top=man || name==='Tara'
    const x=name==='Uma'?-95:name==='Leela'?74:child?-43:0
    const y=child?293:top?296:name==='Leela'?198:117
    const z=top?-50:name==='Uma'?-104:-139
    const r=child?46:top?61:name==='Leela'?81:72
    oval(colour,x,y,z,r,r*.97,r,16,10)
    for(let j=-2;j<=2;j++){
      const d=j*r*.29
      line(colour,steps(16,t=>{
        const a=t*tau,w=sqrt(r*r-d*d)
        return [x+w*sin(a),y+d+7*sin(a),z+w*cos(a),6]
      }),5,-.05)
    }
    if(flower){
      const count=13
      for(let j=0;j<count;j++){
        const a=tau*j/count,fx=x+(r+1)*sin(a),fy=y+.86*r*cos(a),fz=z-8+14*sin(a*3)
        const petals=13+3*cos(5*a)
        oval(jade,fx,fy,fz,17,19,13,6,4)
        for(let k=0;k<3;k++){
          const b=k*tau/3+j*1.6
          oval(flower,fx+12*sin(b),fy+12*cos(b),fz-5,petals,petals,19,6,4,.13)
        }
        oval(gold,fx,fy,fz-21,7,7,6,5,3,.1)
      }
    }
    if(top){
      turn(p.trim,[[256,83,86,-44],[276,r+9,r+9,z,.12,x],[286,r+4,r+4,z,-.19,x]],20)
      if(!man){
        turn(indigo,[[176,129,150,-11,-.12],[197,133,153,-11,.1],[218,126,145,-11,.24]],24)
        turn(gold,[[182,132,154,-11],[189,135,155,-11,.16]],24)
        oval(indigo,110,204,54,34,23,29)
        for(const s of sides)grid(4,6,(u,v)=>{
          const w=(u-.5)*(28+19*v),wave=sin(PI*(v+u*.25))
          return [110+v*(52+s*14)+w,207+v*(45*s-13)+wave*14-w*s*.55,54-v*104+w,
            u===0||u===1?gold:indigo,.34+.27*wave+.24*u]
        })
      }
    }
  }
}

function bodice(parent,p){
  const {man,child,skin,trim,cloth,name}=p
  const b=patch(parent,'Bodice and drape'),{turn,line,oval,grid}=b
  // Origin at the waist. The drape winds around the actual sections of
  // the bodice before it crests the shoulder and falls freely at the back.
  const waist=man?143:p.elder?139:122
  const chest=[[0,133,99],[60,waist,92],[131,waist+4,98,4],[191,man?168:149,111,8],
    [242,man?188:170,118,6],[286,man?201:183,106,0],[328,man?190:176,86,-7],[350,129,75,-8],[363,62,63,-7]]
  const bare=name==='Dev'||name==='Ravi'
  const sash=!child&&name!=='Balu'
  // Cast shadows from the arms, sash and chin are part of the paint.
  grid(26,chest.length-1,(u,v,i,j)=>{
    const [y,w,d,z=0]=chest[j],a=u*tau,s=sin(a),f=cos(a)
    const shadow=sash?clamp(1-abs(s-y/220+1.1)*1.6)*max(0,f):0
    const light=.44+.32*s+.19*f-.28*shadow-.15*abs(s)**6-.15*(1-v)**4
      +.13*sin(PI*v)+.06*cos(8*a+2*v)-.14*clamp((v-.7)*4)
    return [w*s,y,z+d*f,bare?skin:trim,light]
  })
  turn(skin,[[314,89,74,1,-.13],[365,60,60,-6,-.13],[383,55,57,-7,-.07],[406,55,56,-7,-.34],[445,52,52,-2,-.43],[468,36,42,0,-.19],[474,1,1,0,-.13]])
  if(!bare){
    turn(trim,[[314,108,81,-5,-.12],[344,97,81,-5,-.19],[363,75,69,-6,-.11]],20)
    turn(gold,[[350,94,82,-5],[358,84,78,-6,.18]],22)
    turn(cloth,[[4,137,103],[70,135,98],[77,132,95]],28,2)
    turn(gold,[[62,139,103],[69,139,102,.5,.2]],28)
  }
  if(sash){
    const fabric=man?p.trim:p.cloth
    function fold(t,v,extra=0){
      const y=7+t*344+(1-t)*v*79
      const [w,d,z]=section(chest,y)
      const a=mix(-1.99+2.16*v,.17+1.17*v,t)+.19*sin(PI*t)
      const phase=v*23+sin(t*5)
      const weave=sin(phase)+.39*sin(2*phase+.6)
      const r=18+7*weave+extra
      const x=(w+r)*sin(a),f=z+(d+r)*cos(a)
      const blend=clamp((t-.79)/.21)
      const shade=.44+.21*sin(a)+.1*cos(a)+.22*weave+.09*cos(phase)
        +.055*sin(v*99+t*7)+.11*t-.14*(1-t)**4
      return [mix(x,66+135*v,blend),y+blend*(15-13*v+extra)+21*sin(blend*PI),
        mix(f,5,blend)+blend*(extra+27*sin(blend*PI)),shade]
    }
    const edging=man?madder:trim
    grid(32,20,(v,t,i)=>{
      const [x,y,z,k]=fold(t,v)
      return [x,y,z,i<=5||i>=27?edging:fabric,k]
    })
    for(const edge of [0,1]){
      for(const [v0,v1] of [[0,.035],[.136,.16]]){
        grid(1,20,(u,t)=>{
          const v=abs(edge-mix(v0,v1,u)),[x,y,z,k]=fold(t,v,2.5)
          return [x,y,z,gold,k+.1]
        })
      }
      for(let i=1;i<12;i++){
        grid(2,2,(u,v)=>{
          const [x,y,z,k]=fold((i+.61*(v-.5))/12,abs(edge-.085-.086*(u-.5)*(1-abs(2*v-1))),4)
          return [x,y,z,gold,k+.13]
        })
      }
    }
    const end=man?15:-205
    function tail(v,t){
      const f=sin(v*25+t*4)+.27*sin(v*50+t*8+.7)
      return [66+v*(135+57*t)-t*69+27*sin(t*5),366-13*v+(end-353)*t+sin(v*8)*t*18,
        5-156*(1-(1-t)**9)-34*t+f*13*t,.33+.27*f+.23*v+.12*cos(9*t)-.15*sin(PI*t)]
    }
    grid(30,23,(v,t,i,j)=>{
      const [x,y,z,k]=tail(v,t)
      return [x,y,z,i<3||i>27||j===21?edging:i===3||i===27||j===20||j===22?gold:fabric,k]
    })
    for(let i=0;i<13;i++){
      const [x,y,z]=tail(i/12,1)
      line(i%2?gold:edging,[[x,y,z,2],[x+3,y-17,z-3,4],[x+6,y-31,z-2,1]])
    }
  }
  if(name!=='Ravi' && name!=='Balu'){
    const drop=name==='Dev'?150:child?91:123
    const chain=t=>{
      const y=360-drop*(1-t*t),[w,d,z]=section(chest,y)
      const x=t*73
      return [x,y,z+d*sqrt(max(0,1-(x/w)**2))+16+19*(1-t*t)-15*abs(t)**8,4]
    }
    for(const s of sides)line(name==='Dev'?ink:gold,[[s*52,362,-23,4],[s*68,361,19,4],chain(s)],6)
    line(name==='Dev'?ink:gold,steps(24,t=>chain(t*2-1)),6)
    for(let i=-10;i<=10;i++){
      const [x,y,z]=chain(i/10)
      oval(name==='Dev'?copper:gold,x,y,z,6,7,6,6,4)
    }
    const [,y,z]=chain(0)
    oval(gold,0,y-13,z,17,21,8)
    oval(trim,0,y-12,z+7,10,12,4)
    oval(pearl,0,y-36,z,5,7,5,6,4)
  }
  b.finish()
}

function pleats(parent,p){
  const b=patch(parent,'Pleats and woven border')
  const {man,child,cloth,trim,short}=p
  const bottom=short?312:man?180:112
  const width=child?264:man?194:short?229:p.elder?213:240
  const skirt=[[bottom,width,width*.78,9],[bottom+93,width-23,width*.72,7],
    [550,177,141,0],[710,190,143,-8],[789,177,132,-4],[860,138,103,0],[910,134,99,0]]
  const sweep=man?-.28:p.elder?.21:.36
  function drape(a,t,offset=0){
    const y=mix(bottom,910,t), [w,d,z]=section(skirt,y)
    const front=max(0,cos(a))**8
    const angle=a+sweep*(t-.74)+.055*sin(t*6+2*a)-.21*t*sin(3*a)*front
    const phase=13*a+.66*t+.71*sin(3*a-2*t)
    const flute=sin(phase)+.4*sin(2*phase+.83)+front*.74*sin(28*a-t)
    const gather=clamp((.91-t)*8)
    const f=flute*(1-.46*t)*gather,s=sin(angle),c=cos(angle)
    const lift=(1-t)**3*((short?29:18)*sin(2*a+.4)+8*cos(a*7))
    const ridge=clamp((f+.1)*1.6)
    const light=.36+.26*s+.13*c+.21*f+.13*ridge+.06*sin(31*a+3*t)
      +.21*clamp(-s*6-4.8)-.22*t**7-.1*sin(t*24-a*4)*sin(a*7+t)
    return [(w+12*f+offset)*s,y+lift,z+(d+12*f+offset+front*21*gather)*c,light]
  }
  b.grid(96,16,(u,v)=>{
    const [x,y,z,k]=drape(tau*u,v)
    return [x,y,z,cloth,k]
  })
  for(const [low,high,c] of [[0,.108,trim],[.012,.029,gold],[.089,.104,gold]]){
    b.grid(96,2,(u,v)=>{
      const [x,y,z,k]=drape(tau*u,mix(low,high,v),c===gold?6:3)
      return [x,y,z,c,k+(c===gold?.14:0)]
    })
  }
  // A row of pointed temple borders grows out of the gold selvedge.
  for(let j=0;j<24;j++){
    b.grid(2,2,(u,v)=>{
      const [x,y,z,k]=drape(tau*(j+.5+.6*(u-.5)*(1-abs(v*2-1)))/24,.032+.051*v,9)
      return [x,y,z,gold,k+.15]
    })
    b.grid(4,1,(u,v)=>{
      const [x,y,z,k]=drape(tau*(j+u)/24,.102+v*(1-abs(u*2-1))*(j%2?.04:.066),8)
      return [x,y,z,v?gold:trim,k+.12*v]
    })
  }
  // Small scattered flower buds worked in gold thread above the border.
  if(p.flower){
    for(let i=0;i<12;i++)for(let j=0;j<4;j++){
      const a=tau*(i+.25+(j%2)*.5)/12, level=.21+.147*j
      for(const s of sides)b.grid(2,2,(u,v)=>{
        const t=level+.036*v
        const [x,y,z,k]=drape(a+s*(.061*v+.072*sin(PI*v)*(u-.5)),t,7)
        return [x,y,z,gold,.89*k+.14*v]
      })
    }
  }
  b.turn(trim,[[834,164,132,-1,-.22],[869,153,128],[914,143,116,-1,.1]],36,2)
  b.turn(gold,[[861,159,134],[876,158,133,0,.18]],32)
  b.oval(gold,-17,870,134,33,30,10)
  b.oval(trim,-17,870,143,21,19,5)
  b.oval(gold,-14,874,148,8,10,4,7,4,.22)
  const mesh=b.finish(),position=mesh.geometry.attributes.position,base=position.array.slice()
  const count=position.count
  let previous=0
  return (stride,bend,sit)=>{
    if(!stride&&!bend&&!previous)return
    previous=abs(stride)+bend
    for(let i=0;i<count*3;i+=3){
      const x=base[i],y=base[i+1],z=base[i+2]
      const t=clamp((810-y)/(810-bottom))
      const lap=clamp((810-y)/355),depth=clamp((z+150)/300)
      position.array[i+1]=y+t*abs(stride)*45+sit*(lap*300+depth*101*t)+(bend-sit)*(lap*146+t*(269-bottom))
      position.array[i+2]=z+stride*t*x*1.51+sit*lap*(180+166*depth)+sit*t*24+(bend-sit)*lap*(270*depth-76)
    }
    position.needsUpdate=true
  }
}

const down=new T.Vector3(0,-1,0)
function arm(parent,p,s){
  const {skin,man,trim,name}=p,shoulder=new T.Vector3(174*s,282,0)
  const upper=joint(parent,'Shoulder',...shoulder), fore=joint(parent,'Elbow'), hand=joint(parent,'Wrist')
  const b=patch(upper,'Upper arm')
  const bare=name==='Dev'||name==='Ravi'
  b.turn(skin,[[-303,1,1],[-288,33,33,0,-.13],[-261,41,42,0,-.09],[-191,46,48,0,.02],[-144,49,51,0,-.21],[-61,56,59],[0,55,53,0,-.05],[37,36,41,0,.02],[49,1,1]],12)
  if(!bare){
    b.turn(trim,[[-141,58,61,0,-.18],[-113,63,65,0,-.12],[-78,68,73,0,.03],[-57,64,70,0,-.09],[0,68,72],[39,48,56,0,.06],[58,4,4,0,.21]],18,3)
    b.turn(p.cloth,[[-141,66,68,0,-.17],[-110,68,72,0,.04]],18)
    for(const h of [-142,-117])b.turn(gold,[[h,69,73],[h+8,70,74,0,.15]],18)
  }else b.turn(p.cloth,[[-146,51,55],[-137,55,58],[-128,53,54]],14)
  b.finish()
  const f=patch(fore,'Lower arm')
  f.oval(skin,0,-232,0,29,30,28,10,6)
  f.turn(skin,[[-242,23,23],[-224,27,27,0,-.17],[-149,32,31,0,-.07],[-74,44,42,0,.05],[-28,43,42,0,-.04],[4,39,38,0,-.17],[24,22,23,0,-.18],[29,0,0]],12)
  const bands=man?[trim,gold]:[gold,p.cloth,gold,trim,gold]
  bands.forEach((c,i)=>{
    const y=-222+10*i,w=34+i
    f.turn(c,[[y,w,w,0,-.11],[y+5,w+2,w+2,0,.16],[y+10,w,w,0,.12]],12)
  })
  f.finish()
  const palm=patch(hand,'Hand')
  palm.turn(skin,[[-81,26,14],[-67,36,18],[-32,34,23],[-4,27,23],[9,22,19]],12)
  palm.line(skin,[[-19*s,-29,6,14],[-40*s,-49,7,13],[-48*s,-70,12,10],[-48*s,-80,13,4]],7)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*16*s,h=[132,140,134,119][i]
    palm.line(skin,[[x,-65,1,10],[x*1.16,-94,2,9],[x*1.25,-h+8,9,7],[x*1.23,-h,12,3],[x*1.23,-h-2,12,0]],7)
  }
  const fingers=palm.finish().geometry.attributes.position
  const straight=fingers.array.slice()
  let lastGrip=0
  function grasp(grip){
    if(grip===lastGrip)return
    lastGrip=grip
    for(let i=0;i<straight.length;i+=3){
      const x=straight[i],y=straight[i+1],z=straight[i+2]
      if(y>-71)continue
      const curl=grip===2 || (grip===1 && x*s>-15)
      const a=clamp((-y-71)/68)*2.38
      fingers.array[i+1]=curl?-71-31*sin(a):y
      fingers.array[i+2]=curl?z+24*(1-cos(a)):z
    }
    fingers.needsUpdate=true
  }
  // The elbow opens outwards while the hand finds its mark. Keeping the
  // pole behind the shoulder makes the arms hang softly at rest.
  const wrist=new T.Vector3(),elbow=new T.Vector3(),axis=new T.Vector3(),pole=new T.Vector3()
  const grip=new T.Vector3(),stroke=new T.Euler(),inverse=new T.Quaternion()
  return (time,action,k,stride,lift)=>{
    grasp(action==='row'?2:action==='point' && s<0?1:0)
    const beat=sin(time*3.1),wave=sin(time*5.8)
    const sway=sin(time*1.65+s)
    const idleX=s*(219+10*sway),idleY=-209+7*sway,idleZ=71+s*17
    let x=idleX,y=idleY,z=idleZ,dx=-s*.12,dy=-1,dz=.14,twist=-s*1.07
    if(action==='walk'){
      x+=s*22;y+=28*abs(stride);z-=s*stride*187
      dz-=.35*s*stride
    }else if(action==='wave' && s<0){
      if(name==='Ravi'){
        x=-215;y=478+17*wave;z=161;dx=.38;dy=1;dz=-.27;twist=-.4
      }else{
        x=-382+72*wave;y=516+24*beat;z=186;dx=.56*wave;dy=1;dz=.12;twist=.05
      }
    }else if(action==='whistle' && s<0){
      x=-124;y=242+13*beat;z=176;dx=.76;dy=.71;dz=-.2;twist=-1.9
    }else if(action==='whistle'||(action==='look'&&s>0&&!man)){
      x=146;y=33+10*sway;z=186;dx=-.92;dy=-.27;dz=-.22;twist=-1.5
    }else if(action==='point' && s<0){
      x=-207;y=263+194*lift;z=482;dx=.19;dy=.4*lift;dz=1;twist=.8
    }else if(action==='open'){
      x=s*150;y=269+112*beat+33*s;z=426+59*cos(time*3.1)
      dx=-s*.13;dy=1;dz=.23;twist=s*.7
    }else if(action==='work'||action==='kneel'){
      x=s*(119+24*beat);y=-105+65*sin(time*2.9+s);z=(action==='kneel'?326:254)+58*cos(time*2.9+s)
      dx=-s*.44;dy=-.6;dz=.77;twist=s*.52
    }else if(action==='row'){
      // The ferry and Tara share a clock. Follow both the bent handle and
      // the lower grip as the oar feathers back out of the water.
      stroke.set(-.11*beat,-.27*beat,.096+.16*cos(time*3.1),'YXZ')
      if(s<0)grip.set(-194,330,-50)
      else grip.set(45,-20,0)
      grip.applyEuler(stroke)
      grip.x+=-160+27*beat; grip.y+=980-40*beat; grip.z+=320+151*beat
      grip.divideScalar(p.size).sub(parent.parent.position).sub(parent.position)
      grip.applyQuaternion(inverse.copy(parent.quaternion).invert())
      dx=s<0?-.26:-.74;dy=s<0?.18:-.16;dz=.8;twist=s*1.25
      grip.addScaledVector(axis.set(dx,dy,dz).normalize(),-65)
      x=grip.x;y=grip.y;z=grip.z
    }else if(action==='sit'){
      x=s*134;y=-12;z=248;dx=-s*.55;dy=-.31;dz=.7;twist=s*.36
    }
    wrist.set(mix(idleX,x,k),mix(idleY,y,k),mix(idleZ,z,k))
    axis.subVectors(wrist,shoulder)
    const d=clamp(axis.length(),53,504)
    axis.normalize()
    wrist.copy(shoulder).addScaledVector(axis,d)
    const along=(d*d+270*270-236*236)/(2*d)
    pole.set(s*.72,-.89,-1)
    pole.addScaledVector(axis,-axis.dot(pole)).normalize()
    elbow.copy(shoulder).addScaledVector(axis,along).addScaledVector(pole,sqrt(max(0,270*270-along*along)))
    upper.quaternion.setFromUnitVectors(down,axis.subVectors(elbow,shoulder).normalize())
    fore.position.copy(elbow)
    fore.quaternion.setFromUnitVectors(down,axis.subVectors(wrist,elbow).normalize())
    hand.position.copy(wrist)
    hand.quaternion.setFromUnitVectors(down,axis.set(dx,dy,dz).normalize())
    hand.rotateY(twist)
  }
}

function leg(parent,p,s){
  const leg=joint(parent,'Leg',s*90)
  const b=patch(leg,'Bare feet and anklets')
  b.turn(p.skin,[[24,30,30,3,-.23],[72,34,33],[142,32,33],[265,51,54,-9],[351,46,46],[426,50,53,7],[466,35,41]],12)
  b.oval(p.skin,0,34,42,49,34,104,12,6,-.06)
  b.oval(p.skin,0,52,12,40,39,70,10,6)
  for(let i=-2;i<=2;i++)b.oval(p.skin,i*17*s,19,138-7*i,12-i,15-i,24-i*2,7,4)
  if(!p.man)b.turn(gold,[[76,37,37],[84,41,41],[93,36,36,0,.17]],14)
  b.finish()
  return (stride,step,kneel,sit)=>{
    leg.scale.y=1-.27*sit
    leg.visible=kneel<.73
    leg.position.y=step*56+144*kneel
    leg.position.z=136*s*stride-9*s+328*sit-142*kneel
    leg.rotation.set(1.39*kneel+.12*step,s*.15,0)
  }
}

export function makeHuman(name){
  if(name==='Mullai')return makeMullai()
  const p={...(cast[name]||cast.Ravi),name}
  const root=new T.Group()
  root.name=name
  const body=joint(root,'Figure')
  body.scale.setScalar(.001*p.size)
  const hips=joint(body,'Hips')
  const torso=joint(hips,'Spine',0,875)
  const head=joint(torso,'Head',0,421,0)
  if(p.child)head.scale.setScalar(1.31)
  else head.scale.set(p.man?1.015:1,1,1)
  const expression=portrait(head,p)
  bodice(torso,p)
  const drape=pleats(hips,p)
  const arms=sides.map(s=>arm(torso,p,s))
  const legs=sides.map(s=>leg(body,p,s))
  const target=new T.Vector3()
  function pose(time,action='idle',amount=1,look){
    const k=clamp(amount),breath=sin(time*2.24),sway=sin(time*1.41+.7)
    const walk=action==='walk'?k:0,cycle=time*(p.child?9:7.4),stride=walk*sin(cycle)
    const sit=action==='sit'?k:0,kneel=action==='kneel'?k:0,bend=sit+kneel
    const work=action==='work'?k:0,open=action==='open'?k:0,row=action==='row'?k:0
    const sing=action==='whistle'?k:0,tip=action==='wave'&&name==='Ravi'?k:0
    const beat=sin(time*3.1)
    hips.position.set(8*sway+16*stride,-386*sit-417*kneel-25*stride*stride,0)
    torso.position.y=875+4*breath
    torso.rotation.set(.04*walk+.4*work+.23*kneel+.15*open+.11*row*beat-.047*sing+.014*breath,
      -.115*stride+.085*work*beat+.08*row*beat,.023*sway-.043*sing)
    let yaw=.086*sway,lift=.06+.032*breath
    if(look && Number.isFinite(look.y)){
      target.copy(look)
      root.worldToLocal(target)
      const dy=target.y/(p.size*.001)-hips.position.y-1429
      yaw=clamp(Math.atan2(target.x,target.z),-.91,.91)
      lift=clamp(Math.atan2(dy,Math.hypot(target.x,target.z)/(p.size*.001)),-.46,.93)
    }else if(action==='look'||sing)lift=.38
    head.rotation.set(-lift-torso.rotation.x*.78+.037*sway+tip*(.25+.23*beat)-.038*sing*beat,
      yaw-.3*torso.rotation.y+.033*breath,.035*sway+.1*sing+.03*beat*sing,'YXZ')
    const blink=clamp(1-abs((time+1.3)%4.38-2.96)/.107)
    expression(blink,sing*(.9+.1*sin(8*time)))
    drape(stride,bend,sit)
    for(let i=0;i<2;i++){
      arms[i](time,action,k,stride,lift)
      legs[i](stride,walk*max(0,cos(cycle)*sides[i]),kneel,sit)
    }
  }
  pose(0)
  return {root,pose}
}
