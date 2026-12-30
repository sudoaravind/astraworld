import {makeMullai} from './mullai.mjs'
import * as T from '../vendor/three.js'

// Sculpt in millimetres. Each joint is a single indexed patchwork, including
// all its embroidery, jewellery and painted details. Palettes go from the
// reflected light in the shadows through the local dye to the sunlit edge.
const {sin,cos,PI,sqrt,abs,max,min} = Math
const tau=PI*2, clamp=(x,a=0,b=1)=>max(a,min(b,x)), mix=(a,b,t)=>a+(b-a)*t
const sides=[-1,1]
// Broken, overlapping strokes. Map the pigment in modelling coordinates
// so the weave stays put on the skin and cloth through every pose.
function brush(broad=false){
  const n=128, data=new Uint8Array(n*n*4).fill(255)
  let seed=314
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<(broad?260:1100);i++){
    const x=roll()*n,y=roll()*n,len=3+roll()*28,shift=roll()*4-2
    const w=roll()*(broad?11:3), shade=broad?12+roll()*67:11+roll()*23
    for(let j=0;j<len;j++){
      const f=j/len, r=sin(f*PI)
      for(let k=0;k<w*r;k++){
        const a=Math.floor(x+k+shift*f+r),b=Math.floor(y+j)
        const at=4*((a&127)+(b&127)*n)
        const v=255-shade*r*(.65+roll()*.35)
        data[at]=min(data[at],v)
        data[at+1]=min(data[at+1],v*.99)
        data[at+2]=min(data[at+2],v+3)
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
const paintedSilk=material.clone()
paintedSilk.map=brush(true)
paintedSilk.map.repeat.set(.48,.46)
const palette=(a,b,c)=>[a,b,c].map(hex=>new T.Color(hex))
const gold=palette(0x8d4324,0xef9d26,0xfff2a1)
const pearl=palette(0x707771,0xeedeb1,0xfffcea)
const ruby=palette(0x651833,0xc12536,0xff9054)
const jade=palette(0x062e3a,0x06847e,0x7fd1a1)
const indigo=palette(0x161c37,0x274675,0x4c91a3)
const lake=palette(0x10353a,0x117370,0x46b597)
const flame=palette(0x65132b,0xcb3728,0xff8052)
const madder=palette(0x46142c,0x97253b,0xe65b46)
const saffron=palette(0x933529,0xe37716,0xffd451)
const rose=palette(0x582043,0xc33961,0xff9479)
const silk=palette(0x302047,0x6a4379,0xcf79a2)
const cotton=palette(0x545a62,0xd3b584,0xffedc3)
const ink=palette(0x100f1c,0x201a25,0x474254)
const silver=palette(0x302733,0x676068,0xb5afa0)
const kajal=palette(0x160e1a,0x23101b,0x381b25)
const clay=palette(0x562333,0xb75b36,0xffad67)
const umber=palette(0x401f2c,0x88412e,0xe0894d)
const copper=palette(0x52202b,0x9e4c32,0xf29657)
const cast={
  Mullai:{gardener:true, flower:pearl, size:1,
    skin:palette(0x492233,0x9e4828,0xffb964),
    cloth:palette(0x101f32,0x125354,0x65a78a),
    trim:palette(0x54182a,0xa02b22,0xf57537)},
  Tara:  {skin:umber, cloth:saffron, trim:indigo, size:1.025, short:true},
  Leela: {skin:copper, cloth:rose, trim:jade, flower:saffron, size:.985},
  Uma:   {skin:clay, cloth:silk, trim:rose, flower:rose, size:1.01},
  Asha:  {skin:copper, cloth:madder, trim:cotton, flower:pearl, size:.96, elder:true},
  Dev:   {skin:copper, cloth:cotton, trim:saffron, size:1.035, man:true, elder:true},
  Balu:  {skin:umber, cloth:indigo, trim:cotton, size:.97, man:true, elder:true, short:true},
  Ravi:  {skin:umber, cloth:madder, trim:lake, size:1.035, man:true, short:true},
  Kayal: {skin:copper, cloth:saffron, trim:rose, flower:pearl, size:.674, child:true},
  Ilango:{skin:clay, cloth:jade, trim:flame, size:.67, child:true, man:true, short:true}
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
      return [x+(w+folds*f)*sin(a),y,z+(d+folds*f)*cos(a),c,.5+.27*sin(a)+.19*cos(a)+bias+f*folds*.016]
    })
  }
  function finish(dye=material){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    const uv=[]
    for(let i=0;i<pos.length;i+=3)uv.push((pos[i]+pos[i+2]*.69-pos[i+1]*.13)/125,(pos[i+1]+pos[i+2]*.31)/151)
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(tri)
    const mesh=new T.Mesh(geo,dye)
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
  const {skin,child,man,name,elder}=p
  const b=patch(parent,'Portrait'), {grid,line,oval}=b
  const jaw=child?86:man?92:elder?83:76
  const face=[[0,20,37,42],[6,35,31,54],[19,56,61,34],[40,jaw,88,15],[63,94,105,4],
    [85,104,113,0],[103,109,116,-3],[121,110,117,-7],[140,108,121,-7],[160,109,123,-6],
    [188,110,122,-6],[211,106,115,-6],[243,89,97,-7],[267,57,64,-7],[278,0,0,0]]
  if(p.gardener){
    face.splice(0,7,[0,16,26,45],[6,41,42,43],[19,67,69,29],[40,91,90,15],
      [63,104,105,4],[85,111,113,0],[103,112,116,-3])
  }
  function surface(x,y){
    const [w,d,z]=section(face,y)
    return z+d*sqrt(max(0,1-(x/w)**2))
  }
  grid(40,face.length-1,(u,v,i,j)=>{
    const [y,w,d,z]=face[j],a=u*tau,x=w*sin(a),f=cos(a)
    const blush=clamp(1-abs(abs(x)-68)/38)*max(0,1-abs(y-88)/28)*max(0,f)
    const depth=[-.21,-.12,-.03,0,0,.05,.03,-.1,.02,.06,.04,-.09,-.18,-.18,-.2][j]
    return [x,y,z+d*f,skin,.42+.21*sin(a)+.255*f+depth-.2*blush+.055*cos(6*a)*f+.038*sin(j*4+a*6)]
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
    if(p.gardener){
      for(const [cx,cy,dx,dy] of [[28,74,15,-15],[35,60,9,3],[60,105,19,-3]]){
        line(skin,steps(9,t=>{
          const x=s*(cx+dx*t+3*sin(PI*t)),y=cy+dy*t-2*sin(PI*t)
          return [x,y,surface(x,y)+1,1.2*sin(PI*t)]
        }),4,-.16)
      }
    }
    if(elder){
      for(let j=0;j<2;j++)line(umber,steps(5,t=>{
        const x=s*(71+20*t), y=113-j*7-4*t*t+2*t
        return [x,y,surface(x,y)+1,1.4*sin(PI*t)]
      }),4,-.15)
    }
    const brow=man?7:p.gardener?5.6:4.6
    line(ink,steps(10,t=>{
      const x=(19+68*t)*s,y=(p.gardener?143:149)+11*sin(PI*t)-3*t+(s===1?3:0)
      return [x,y,surface(x,y)+2,brow*(.45+.64*sin(PI*t)-.42*t*t)]
    }),5)
    if(!man)line(copper,steps(10,t=>{
      const x=s*(23+60*t),y=125+14*sin(PI*t)+5*t
      return [x,y,surface(x,y)+1,1.6*sin(t*PI)]
    }),4,-.28)
  }
  // The bridge, tip and alae share a curved profile with the face.
  const nose=[[73,11,3,-.3],[79,19,14,-.15],[84,19,22,.03],[91,14,24,.18],[103,11,16,.1],[124,10,7,.02],[144,15,0,-.08]]
  grid(10,nose.length-1,(u,v,i,j)=>{
    const [y,w,d,bias]=nose[j], x=w*(2*u-1)
    return [x,y,surface(x,y)+d*sin(PI*u)-.6,skin,.45+.2*u+.19*sin(u*PI)+bias]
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
    oval(madder,0,169,117,7.5,8,3)
    oval(ruby,1,170,119,5,6,2)
    if(!man)oval(gold,0,182,117,2.5,2.5,2,6,4)
  }
  hair(b,p)
  b.finish()

  // Eyeliner follows the almond's upper edge right out past the eye.
  // A single folding patch for both eyes lets the catchlights blink too.
  const eyes=patch(parent,'Eyes')
  for(const s of sides){
    const w=child?33:man?26:p.gardener?25:30, h=child?18:elder||p.gardener?10:man?11:name==='Tara'?12:14
    function eye(t,v,offset=0){
      const x=s*(50+w*t), arc=max(0,1-t*t),y=115+3*t+h*(v<0?.72:1)*v*arc
      return [x,y,surface(x,y)+2.3+6*arc*(1-v*v)+offset]
    }
    eyes.grid(18,6,(u,v)=>[...eye(u*2-1,v*2-1),pearl,.87-.46*v*v])
    for(const [r,col,lift] of [[1,kajal,.9],[.81,umber,1.7],[.58,kajal,2.5]]){
      eyes.grid(16,3,(u,v)=>{
        const a=tau*u,t=.424*r*v*cos(a)-.04*s
        const k=clamp((1.03*r*v*sin(a)+.08)/(1-t*t),-1,1)
        return [...eye(t,k,lift),col,.45-.45*sin(a)*v]
      })
    }
    eyes.oval(pearl,...eye(.12*s,.46,3.2),3.1,3,2,7,4,.35)
    eyes.oval(gold,...eye(-.19*s,-.53,2.5),1.6,1.5,1,6,3,.25)
    for(const edge of sides)eyes.line(kajal,steps(14,u=>{
      const t=u*2-1+(!man && edge>0?.25*u**8:0)
      const [x,y,z]=eye(t,edge,1.5)
      return [x,y+max(0,t-1)*24,z,(edge>0?3.5:1.35)*(.07+sin(u*PI)**.6+.22*u)]
    }),5)
  }
  const lids=eyes.finish()
  const mouth=patch(parent,'Smile')
  const lip=man?palette(0x421721,0x803233,0xba593c):palette(0x481124,0xa83233,0xea7356)
  for(const edge of sides){
    mouth.grid(20,4,(u,v)=>{
      const t=u*2-1,x=t*(p.gardener?39:man?34:31), k=1-t*t
      const y=49+(p.gardener?12:8)*t*t+edge*v*k*(edge>0?6+3*sin(abs(t)*7):9)
      return [x,y,surface(x,y)+1+(4+sin(v*PI)*3)*k,lip,edge>0?.27+.22*v:.42+.46*sin(v*PI)]
    })
  }
  mouth.line(kajal,steps(16,u=>{
    const t=u*2-1,x=t*(p.gardener?39:man?34:31),y=49+(p.gardener?12:8)*t*t
    return [x,y,surface(x,y)+1.7+4*(1-t*t),1.65-.9*t*t]
  }))
  const lips=mouth.finish()
  const opening=patch(parent,'Whistle')
  opening.oval(kajal,0,49,116,5,3.4,1.6,10,4)
  const note=opening.finish()
  const shape=lips.geometry.attributes.position
  const smile=shape.array.slice()
  let down=false
  return (blink,sing,hesitate,speech,emote)=>{
    if(down!==hesitate){
      down=hesitate
      for(let i=0;i<shape.count;i++){
        const x=smile[3*i]/32
        shape.setY(i,smile[3*i+1]-(down?15*x*x:0))
      }
      shape.needsUpdate=true
    }
    lids.scale.y=1-.94*blink
    lids.position.y=115*(1-lids.scale.y)
    lips.scale.set(1-.59*sing-.11*speech,1+.24*sing+.34*speech,1)
    lips.position.set(0,49*(1-lips.scale.y)-2*speech,4*sing+speech)
    note.scale.set(1+2.6*speech,sing?1:(emote?2.48:1.65)*speech,1)
    // The aperture is painted at lip height, 49 mm above the jaw pivot.
    // Keep its centre between the lips as the jaw opens and closes.
    note.position.y=49*(1-note.scale.y)-2*speech
    note.visible=sing>.63 || speech>.12
  }
}

function hair(b,p){
  const {name,child,elder,man,flower}=p,{line,grid,oval,turn}=b
  const colour=elder?silver:ink
  // Arcs travel from the centre part over each temple and into the knot.
  for(const s of sides){
    grid(36,18,(u,v)=>{
      const a=PI*u, edge=.327+.13*sin(6*a)*max(0,1-1.3*a)-1.64*clamp((a-.56)/1.83)
      const h=mix(edge,1.571,v), lock=cos(tau*(v*8+.52*sin(a*1.5)))
      const r=cos(h)*(1+.015*lock),light=sin(h)*.21+s*sin(a)*.11+.15*cos(a)
      return [s*126*sin(a)*r,149+148*sin(h),-13+149*cos(a)*r,colour,.26+light+.12*lock+.1*cos(a*14+v*4)]
    })
    for(let j=0;j<6;j++){
      const pale=elder && j%3===1
      line(pale?cotton:colour,steps(14,t=>{
        const a=t*2.72,h=.36+.184*j+.21*sin(a*2.4)-(.82+.18*j)*t
        return [s*128*sin(a)*cos(h),149+149*sin(h),-13+150*cos(a)*cos(h),
          (pale?2:6+2*sin(j*13))*(.33+sin(t*PI)**.5)]
      }),5,.055)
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
    for(let i=0;i<4;i++)turn(i===1?lake:cotton,[[179+i*27,122-i*i*3,139-i*i*3,-10,-.15],[202+i*27,134-i*i*4,149-i*i*4,-10,.1],[226+i*27,116-i*i*5,127-i*i*5,-10,.22]],20,2)
    oval(cotton,0,298,-8,82,24,89)
  }else if(name==='Ravi'){
    turn(p.trim,[[171,120,131,-8,-.18],[189,125,138,-8,.1],[225,124,130,-8,.1]],24)
    grid(56,14,(u,v,i,j)=>{
      const a=u*tau,r=v*255
      return [r*sin(a),373-r*.58+v*v*(11*sin(a*3)+16*sin(a)),r*cos(a)-7,
        j===13?p.cloth:p.hat??gold,.53+.22*sin(a)+.08*cos(9*a*v)+.08*(i%2)+.12*(j%2)]
    })
    line(cotton,steps(56,t=>[255*sin(t*tau),225+11*sin(t*tau*3)+16*sin(t*tau),255*cos(t*tau)-7,6]))
  }else if(name!=='Kayal'){
    const top=man || name==='Tara'
    const x=name==='Uma'?-58:name==='Mullai'?39:0,y=top?270:name==='Leela'?194:112,z=top?-55:-148
    const r=child?45:top?65:name==='Mullai'?94:72
    oval(colour,x,y,z,r,r*.92,r,18,11)
    for(let j=-2;j<=2;j++){
      const d=j*r*.29
      line(colour,steps(16,t=>{
        const a=t*tau,w=sqrt(r*r-d*d)
        return [x+w*sin(a),y+d+7*sin(a),z+w*cos(a),6]
      }),5,.13)
    }
    if(flower){
      const count=name==='Mullai'?22:15
      for(let j=0;j<count;j++){
        const a=tau*j/count,fx=x+(r+1)*sin(a),fy=y+.86*r*cos(a),fz=z-8+14*sin(a*3)
        oval(jade,fx,fy,fz,13,12,10,7,4)
        for(let k=0;k<3;k++){
          const b=k*tau/3+j*1.6
          oval(flower,fx+10*sin(b),fy+10*cos(b),fz-5,11,12,15,6,4,.05)
        }
        oval(gold,fx,fy,fz-16,4,4,5,5,3)
      }
    }
    if(top){
      turn(p.trim,[[236,83,86,-44],[257,r+5,r+5,z,.12],[269,r,r,z,-.19]],20)
      if(!man){
        turn(indigo,[[176,129,150,-11,-.12],[197,133,153,-11,.1],[218,126,145,-11,.24]],24)
        turn(gold,[[182,132,154,-11],[189,135,155,-11,.16]],24)
        oval(indigo,110,204,54,34,23,29)
      }
    }
  }
}

function bodice(parent,p){
  const {man,child,skin,trim,cloth,name}=p
  const b=patch(parent,'Bodice and drape'),{turn,line,oval,grid}=b
  // Origin at the waist. The drape winds around the actual sections of
  // the bodice before it crests the shoulder and falls freely at the back.
  const waist=p.gardener?146:man?143:p.elder?139:122
  const chest=[[0,133,99],[60,waist,92],[131,waist+4,98,4],[191,man?168:149,111,8],
    [242,man?188:170,118,6],[286,man?201:183,106,0],[328,man?190:176,86,-7],[350,129,75,-8],[363,62,63,-7]]
  if(p.gardener){
    chest.splice(0,6,[0,155,119],[60,151,116],[131,158,118,5],[191,174,134,10],
      [242,188,131,7],[286,195,112,0])
  }
  const bare=!p.tunic && (name==='Dev'||name==='Ravi')
  turn(bare?skin:trim,chest,26,2)
  turn(skin,[[314,89,74,1,-.05],[365,60,60,-6,-.08],[406,55,56,-7,-.12],[445,52,52,-2,-.17],[468,36,42,0,-.14],[474,1,1,0,-.13]])
  if(!bare){
    turn(trim,[[302,120,98],[334,116,90],[363,75,69,-6]],20)
    turn(gold,[[350,94,82,-5],[358,84,78,-6,.18]],22)
    turn(cloth,[[4,137,103],[70,135,98],[77,132,95]],28,2)
    turn(gold,[[62,139,103],[69,139,102,.5,.2]],28)
  }
  if(!child && name!=='Balu'){
    const fabric=man?p.trim:p.cloth
    function fold(t,v,extra=0){
      const y=p.gardener?mix(-12+42*v,351,t):7+t*344+(1-t)*v*79
      const [w,d,z]=section(chest,y)
      const a=mix(-1.99+(p.gardener?3.6:2.16)*v,.17+1.17*v,t)+.19*sin(PI*t)
      const weave=sin(v*23+sin(t*5))+.51*sin(v*46+2*t)
      const r=15+5*weave+extra
      const x=(w+r)*sin(a),f=z+(d+r)*cos(a)
      const blend=clamp((t-.79)/.21)
      const shade=.54+.23*sin(a)+.13*cos(a)+.14*weave+.04*sin(v*129+t*6)
      return [mix(x,66+135*v,blend),y+blend*(15-13*v+(p.gardener?extra*.33:extra))+17*sin(blend*PI),
        mix(f,5,blend)+blend*((p.gardener?extra*.33:extra)+27*sin(blend*PI)),shade]
    }
    grid(30,20,(v,t,i)=>{
      const [x,y,z,k]=fold(t,v)
      return [x,y,z,fabric,k]
    })
    const edging=man?p.edging??madder:trim
    for(const edge of [0,1]){
      for(const [v0,v1,c] of [[0,.16,edging],[0,.034,gold],[.128,.15,gold]]){
        grid(3,20,(u,t)=>{
          const v=abs(edge-mix(v0,v1,u)),[x,y,z,k]=fold(t,v,c===gold?9:4)
          return [x,y,z,c,k]
        })
      }
      for(let i=1;i<12;i++){
        grid(2,2,(u,v)=>{
          const [x,y,z,k]=fold((i+.54*(v-.5))/12,abs(edge-.08-.077*(u-.5)*(1-abs(2*v-1))),13)
          return [x,y,z,gold,k+.13]
        })
      }
    }
    const end=man?15:-205
    function tail(v,t){
      const f=sin(v*25+t*4)
      return [66+v*(135+40*t)-t*58+22*sin(t*5),366-13*v+(end-353)*t+sin(v*8)*t*16,
        5-156*(1-(1-t)**9)-34*t+f*12*t,.44+.19*f+.12*cos(9*t)]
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
  b.finish(p.gardener?paintedSilk:material)
}

function pleats(parent,p){
  const b=patch(parent,'Pleats and woven border')
  const {man,child,cloth,trim,short}=p
  const bottom=short?312:man?180:112, width=man?189:child?252:217
  const skirt=p.gardener?
    [[bottom,240,191,7],[310,226,178,4],[560,230,179,1],[700,243,182,-8],
      [789,226,174,-4],[860,180,144,0],[930,155,121,0]]:
    [[bottom,width,width*.78,9],[bottom+93,width-10,width*.75,7],
    [550,178,141,0],[710,184,140,-8],[789,176,132,-4],[860,138,103,0],[910,134,99,0]]
  function drape(a,t,offset=0){
    const y=mix(bottom,910,t), [w,d,z]=section(skirt,y)
    if(p.gardener){
      const gather=sin(PI*t), twist=a+.52*t+.24*gather
      const fold=sin(9*a+2*t)+.48*sin(18*a+4*t)+.25*cos(25*a-t)
      const front=max(0,cos(twist))**5
      const radius=offset+(18-13*t)*fold+front*18
      const hem=(1-t)**3*(32*sin(3*a)+21*cos(a)+60*front)
      return [(w+radius)*sin(twist)+24*gather,y+hem,z+(d+radius)*cos(twist),
        .42+.18*sin(twist)+.11*cos(twist)+.21*fold+.08*sin(22*a+12*t)-.16*t**6]
    }
    const front=max(0,cos(a))**10
    const angle=a+.12*t+.032*sin(t*5+2*a)
    const flute=sin(15*a+.6*t)+.41*cos(30*a+t)+front*sin(28*a-t)
    const f=flute*(1-.57*t)
    const x=(w+10*f+offset)*sin(angle)
    return [x,y+(1-t)**3*(10*sin(3*a)+4*cos(a*7)),z+(d+10*f+offset+front*14)*cos(angle),
      .49+.19*sin(angle)+.12*cos(angle)+.204*f+.059*sin(32*a+3*t)-.18*t**9-.07*sin(t*31-a*4)*sin(a*9+t)]
  }
  b.grid(96,16,(u,v)=>{
    const [x,y,z,k]=drape(tau*u,v)
    return [x,y,z,cloth,k]
  })
  for(const [low,high,c] of [[0,.107,trim],[.014,.029,gold],[.085,.097,gold],[.117,.124,gold]]){
    b.grid(96,2,(u,v)=>{
      const [x,y,z,k]=drape(tau*u,mix(low,high,v),c===gold?6:3)
      return [x,y,z,c,k]
    })
  }
  if(!p.gardener)for(let j=0;j<32;j++){
    b.grid(2,2,(u,v)=>{
      const [x,y,z,k]=drape(tau*(j+.5+.63*(u-.5)*(1-abs(v*2-1)))/32,.032+.049*v,8)
      return [x,y,z,gold,k+.1]
    })
  }
  // Small scattered flower buds worked in gold thread above the border.
  if(p.gardener){
    // A second length of silk sweeps up from the knee into the waist tuck.
    for(const [lo,hi,dye] of [[0,1,cloth],[0,.14,trim],[.02,.06,gold],[.135,.16,gold]]){
      b.grid(74,14,(u,v)=>{
        const a=tau*u, h=mix(lo,hi,v)
        const low=.46+.31*sin(a+.35)
        const t=mix(low,1,h)
        const ripple=sin(h*19+2*sin(a))+.45*cos(h*34+a*2)
        const [x,y,z,k]=drape(a,t,(16+11*ripple)*(1-h**5)+(dye===gold?9:dye===trim?5:0))
        return [x,y,z,dye,.75*k+.14+.17*ripple]
      })
    }
  }else if(p.flower){
    for(let i=0;i<15;i++)for(let j=0;j<4;j++){
      const a=tau*(i+.25+(j%2)*.5)/15, level=.19+.157*j
      for(const s of sides)b.grid(2,2,(u,v)=>{
        const t=level+.026*v
        const [x,y,z,k]=drape(a+s*(.048*v+.046*sin(PI*v)*(u-.5)),t,4)
        return [x,y,z,gold,.93*k]
      })
    }
  }
  if(!p.gardener){
    b.turn(trim,[[834,160,130,-1,-.23],[869,153,128],[914,143,116,-1,.1]],36,2)
    b.turn(gold,[[863,159,134],[876,158,133,0,.18]],32)
    b.oval(gold,-17,870,134,30,27,10)
    b.oval(trim,-17,870,143,18,17,5)
  }
  const mesh=b.finish(p.gardener?paintedSilk:material),position=mesh.geometry.attributes.position,base=position.array.slice()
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
function flowerBasket(parent){
  const b=patch(parent,'Jasmine basket')
  const reed=palette(0x582725,0xb57236,0xffce75)
  b.turn(reed,[[-330,0,0],[-328,108,108],[-196,158,158],[-192,0,0]],32)
  for(let i=0;i<8;i++){
    const y=-324+18*i,w=111+i*6.8
    b.grid(64,3,(u,v)=>{
      const a=tau*u,r=w+4+4*sin(PI*v)+3*cos(16*a+i*PI)
      return [r*sin(a),y+16*v,r*cos(a),reed,.39+.22*sin(a)+.21*sin(PI*v)+.11*cos(16*a+i*PI)]
    })
  }
  b.line(reed,steps(30,t=>[154*cos(t*PI),-203+203*sin(t*PI),0,10]),8)
  for(let i=0;i<22;i++){
    const a=i*2.4,r=132*sqrt(i/22),x=r*sin(a),z=r*cos(a),y=-168-.21*r+11*sin(i)
    b.oval(jade,x,y-13,z,38,23,37,7,4)
    for(let j=0;j<5;j++){
      const t=j*tau/5+a
      b.oval(i%3?pearl:rose,x+16*sin(t),y+9,z+16*cos(t),13,16,14,6,4)
    }
    b.oval(gold,x,y+18,z,10,10,10,6,4)
  }
  return b.finish()
}

function arm(parent,p,s){
  const {skin,man,trim,name}=p,shoulder=new T.Vector3((p.gardener?195:174)*s,282,0)
  const upper=joint(parent,'Shoulder',...shoulder), fore=joint(parent,'Elbow'), hand=joint(parent,'Wrist')
  const b=patch(upper,'Upper arm')
  const bare=!p.tunic && (name==='Dev'||name==='Ravi')
  b.turn(skin,[[-303,1,1],[-288,33,33],[-261,41,42],[-175,47,49],[-61,56,59],[0,55,53],[37,36,41],[49,1,1]],12)
  if(!bare){
    b.turn(trim,[[-141,58,61,0,-.18],[-113,63,65],[-50,65,72],[0,67,71],[39,48,56,0,.06],[58,4,4,0,.21]],18,2)
    for(const h of [-142,-117])b.turn(gold,[[h,66,67],[h+8,68,71,0,.15]],16)
  }else b.turn(p.cloth,[[-146,51,55],[-137,55,58],[-128,53,54]],14)
  const sleeve=b.finish()
  if(p.gardener)sleeve.scale.set(1.22,1,1.22)
  const f=patch(fore,'Lower arm')
  f.oval(skin,0,-232,0,29,30,28,10,6)
  f.turn(skin,[[-242,23,23],[-224,27,27],[-149,32,31],[-74,44,42],[-28,43,42],[4,39,38],[24,22,23],[29,0,0]],12)
  const bands=man?[trim,gold]:[gold,p.cloth,gold,trim,gold]
  bands.forEach((c,i)=>{
    const y=-222+10*i,w=34+i
    f.turn(c,[[y,w,w,0,-.11],[y+5,w+2,w+2,0,.16],[y+10,w,w,0,.12]],12)
  })
  const lower=f.finish()
  if(p.gardener)lower.scale.set(1.16,1,1.16)
  const palm=patch(hand,'Hand')
  palm.turn(skin,[[-81,26,14],[-67,36,18],[-32,34,23],[-4,27,23],[9,22,19]],12)
  palm.line(skin,[[-19*s,-29,6,14],[-40*s,-49,7,13],[-48*s,-70,12,10],[-48*s,-80,13,4]],7)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*16*s,h=[132,140,134,119][i]
    palm.line(skin,[[x,-65,1,10],[x*1.16,-94,2,9],[x*1.25,-h+8,9,7],[x*1.23,-h,12,3],[x*1.23,-h-2,12,0]],7)
  }
  const fingers=palm.finish().geometry.attributes.position
  const straight=fingers.array.slice()
  let lastGrip=0,lastWeight=1
  function grasp(grip,weight=1){
    if(grip===lastGrip&&weight===lastWeight)return
    lastGrip=grip
    lastWeight=weight
    for(let i=0;i<straight.length;i+=3){
      const x=straight[i],y=straight[i+1],z=straight[i+2]
      if(y>-71)continue
      const curl=grip===2 || (grip===1 && x*s>-15)
      const a=clamp((-y-71)/68)*2.38
      fingers.array[i+1]=curl?mix(y,-71-31*sin(a),weight):y
      fingers.array[i+2]=curl?z+24*(1-cos(a))*weight:z
    }
    fingers.needsUpdate=true
  }
  // The elbow opens outwards while the hand finds its mark. Keeping the
  // pole behind the shoulder makes the arms hang softly at rest.
  const wrist=new T.Vector3(),elbow=new T.Vector3(),axis=new T.Vector3(),pole=new T.Vector3()
  const gripTurn=new T.Quaternion(),grip=new T.Vector3(),stroke=new T.Euler(),inverse=new T.Quaternion()
  const palmTurn=new T.Quaternion()
  const basket=p.gardener && s>0?flowerBasket(parent):null
  let strand
  if(p.gardener && s<0){
    const reed=patch(hand,'Pip’s first basket · a loose end')
    reed.line(gold,[[-96,-76,36,4],[-44,-77,40,8],[0,-78,42,7],[92,-63,45,7],[174,-87,49,6],[213,-139,55,2]],7)
    strand=reed.finish()
  }
  return (time,action,k,stride,lift,carrying,contact)=>{
    if(strand)strand.visible=action==='offer' && k>.25
    const hold=carrying && !!basket
    if(contact?.curl)grasp(2,contact.curl)
    else grasp(hold || action==='row'?2:action==='point' && s<0 && k>.4?1:0)
    const beat=sin(time*3.1),wave=sin(time*5.8)
    const sway=sin(time*1.65+s)
    const idleX=s*((p.gardener?310:219)+10*sway),idleY=-209+7*sway,idleZ=71+s*17
    let x=idleX,y=idleY,z=idleZ,dx=-s*.12,dy=-1,dz=.14,twist=-s*1.07
    if(hold){
      x=399;y=-104+12*sway;z=202;dx=.08;dy=-1;dz=.15;twist=-1.45
    }else if(action==='offer'){
      x=mix(254,-139,k);y=mix(-155,158,k);z=342
      dx=.22;dy=.4;dz=.89;twist=-1
    }else if(action==='embrace'){
      x=s*391;y=138;z=340;dx=-s*.84;dy=.13;dz=.55;twist=s*.84
    }else if(action==='hesitate' && s<0){
      x=-116;y=19;z=231;dx=.54;dy=-.48;dz=.46;twist=-1.47
    }else if(action==='heart' && s<0){
      x=-48;y=174;z=159;dx=.76;dy=.64;dz=-.18;twist=-1.4
    }else if(action==='salute' && s<0){
      x=-141;y=460;z=172;dx=.62;dy=1;dz=-.46;twist=-.55
    }else if(action==='steady'){
      x=s*94;y=115+s*85;z=465;dx=-s*.24;dy=.36;dz=.88
    }else if(action==='walk'){
      x+=s*22;y+=28*abs(stride);z-=s*stride*187
      dz-=.35*s*stride
    }else if(p.gardener && action==='look' && s<0){
      x=-343;y=361+14*beat;z=385;dx=-.14;dy=.71;dz=.65;twist=.4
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
    const reach=action==='offer'?1:k
    wrist.set(mix(idleX,x,reach),mix(idleY,y,reach),mix(idleZ,z,reach))
    // The wrist describes a small outward arc. Turn the palm only after
    // the elbow has started to lift, then relax it before the arm drops.
    const gesturing=['point','heart','steady','hesitate'].includes(action)
    const turn=gesturing?T.MathUtils.smoothstep(reach,.08,.86):1
    if(gesturing && (s<0 || action==='steady')){
      const arc=4*reach*(1-reach)
      wrist.x+=s*31*arc
      wrist.z+=61*arc
    }
    if(contact){
      // The caller directs the centre of the grip (or an open fingertip).
      // Solve back to the wrist before the elbow, including the lean.
      parent.worldToLocal(grip.copy(contact.mark))
      palmTurn.setFromEuler(stroke.set(-PI/2-contact.tilt,contact.twist??0,0))
      palmTurn.premultiply(inverse.copy(parent.quaternion).invert())
      axis.set(0,contact.tip?-138:-71,contact.tip?10:35).applyQuaternion(palmTurn)
      wrist.lerp(grip.sub(axis),contact.weight)
    }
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
    if(turn<1){
      inverse.setFromUnitVectors(down,axis.set(-s*.12,-1,.14).normalize())
      inverse.multiply(gripTurn.setFromAxisAngle(down,s*1.07))
      hand.quaternion.slerp(inverse,1-turn)
    }
    if(contact)hand.quaternion.slerp(palmTurn,contact.weight)
    if(basket){
      basket.visible=!!hold
      if(hold){
        basket.position.set(0,-85,26).applyQuaternion(hand.quaternion).add(wrist)
        basket.rotation.set(-parent.rotation.x,.86,-parent.rotation.z,'ZXY')
      }
    }
  }
}

const halfStep=136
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
    leg.position.z=halfStep*s*stride-9*s+328*sit-142*kneel
    leg.rotation.set(1.39*kneel+.12*step,s*.15,0)
  }
}

export function makeHuman(name,costume={}){
  if(name==='Mullai' && !Object.keys(costume).length)return makeMullai()
  const p={...(cast[name]||cast.Ravi),name,tunic:costume.tunic}
  for(const dye of ['cloth','trim','hat','edging']){
    if(costume[dye])p[dye]=palette(...costume[dye])
  }
  const root=new T.Group()
  root.name=name
  const body=joint(root,'Figure')
  body.scale.setScalar(.001*p.size)
  const hips=joint(body,'Hips')
  const torso=joint(hips,'Spine',0,875)
  const head=joint(torso,'Head',0,p.gardener?396:421,0)
  if(p.gardener)head.scale.set(1.08,1.02,1.05)
  else if(p.child)head.scale.setScalar(1.31)
  else head.scale.set(p.man?1.015:1,1,1)
  const expression=portrait(head,p)
  let lotus
  if(name==='Ravi' || name==='Kayal'){
    const flower=patch(head,'Lotus from Pip')
    for(let i=0;i<9;i++){
      const a=i*tau/9
      flower.oval(rose,31*cos(a),31*sin(a),0,24,25,16,9,6)
    }
    flower.oval(gold,0,0,14,21,21,12)
    lotus=flower.finish()
    if(name==='Ravi')lotus.position.set(-86,267,202)
    else lotus.position.set(107,188,78)
    lotus.visible=false
  }
  bodice(torso,p)
  const drape=pleats(hips,p)
  const arms=sides.map(s=>arm(torso,p,s))
  const legs=sides.map(s=>leg(body,p,s))
  const target=new T.Vector3()
  function pose(time,action='idle',amount=1,look,carrying=false,speech=0,blocking){
    const memory=action==='memory'
    if(memory)action='look'
    const k=clamp(amount),breath=sin(time*2.24),sway=sin(time*1.41+.7)
    const walk=action==='walk'?k:0,cycle=time*(p.child?9:7.4)
    // A directed stance specifies the signed distance between steps in metres.
    const stride=blocking?.stance===undefined?walk*sin(cycle):blocking.stance*1000/(2*halfStep*p.size)
    const sit=action==='sit'?k:0,kneel=action==='kneel' || action==='embrace'?k:0,bend=sit+kneel
    const work=action==='work'?k:0,open=action==='open'?k:0,row=action==='row'?k:0
    const sing=action==='whistle'?k:0,tip=action==='wave'&&name==='Ravi'?k:0
    const beat=sin(time*3.1)
    hips.position.set(8*sway+16*stride,-386*sit-417*kneel-25*stride*stride,0)
    torso.position.y=875+4*breath
    torso.rotation.set(.04*walk+.4*work+.23*kneel+.15*open+.11*row*beat-.047*sing+.014*breath,
      -.115*stride+.085*work*beat+.08*row*beat,.023*sway-.043*sing)
    if(p.gardener){
      const rest=1-walk-bend-work-open
      hips.position.x+=22*rest
      torso.rotation.z+=.07*rest
    }
    if(blocking){
      hips.position.y-=(blocking.sink??0)*1000/p.size
      torso.rotation.x+=blocking.lean??0
      torso.rotation.y+=blocking.turn??0
      torso.rotation.z+=blocking.roll??0
    }
    let yaw=.086*sway,lift=.06+.032*breath
    if(look && Number.isFinite(look.y)){
      target.copy(look)
      root.worldToLocal(target)
      const dy=target.y/(p.size*.001)-hips.position.y-1429
      yaw=clamp(Math.atan2(target.x,target.z),-.91,.91)
      lift=clamp(Math.atan2(dy,Math.hypot(target.x,target.z)/(p.size*.001)),-.46,.93)
    }else if(action==='look'||sing)lift=.38
    if(action==='hesitate')lift=mix(lift,-.36,k)
    if(action==='heart')lift=mix(lift,-.18,k)
    head.rotation.set(-lift-torso.rotation.x*.78+.037*sway+tip*(.25+.23*beat)-.038*sing*beat,
      yaw-.3*torso.rotation.y+.033*breath,.035*sway+.1*sing+.03*beat*sing,'YXZ')
    if(memory)head.rotation.set(.27+.048*sin(time*2.6),.09,.082,'YXZ')
    head.rotation.x+=.018*speech+(blocking?.nod??0)
    const blink=clamp(1-abs((time+1.3)%4.38-2.96)/.107)
    expression(max(blink,blocking?.blink??0),sing*(.9+.1*sin(8*time)),action==='hesitate'||!!blocking?.sad,speech,!!blocking)
    drape(stride,bend,sit)
    for(let i=0;i<2;i++){
      arms[i](time,action,k,stride,lift,carrying,blocking?.hands?.[i])
      legs[i](stride,blocking?.steps?.[i]??walk*max(0,cos(cycle)*sides[i]),kneel,sit)
    }
  }
  pose(0)
  return {root,pose,lotus}
}
