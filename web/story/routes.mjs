import * as T from '../vendor/three.js'

const {cos,sin,PI}=Math
const turn=2*PI
const row=(n,fn)=>Array.from({length:n},(_,i)=>fn(turn*i/n,i))

// The signed weight is height along a reed (+) or distance from a knot (-).
// Both kinds of stroke keep their paint and their roots fixed in a gust.
function pigments(gardens){
  return new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    uniforms:{strokes:{value:gardens.river?.strokes},seconds:{value:0},storm:{value:0}},
    vertexShader:`
      uniform float seconds,storm;
      attribute float flex;
      varying vec3 tint,local,world;
      void main(){
        local=position;
        tint=color;
        world=(modelMatrix*vec4(position,1.)).xyz;
        float wave=dot(world.xz,vec2(.52,.74));
        if(flex>0.){
          float wind=sin(seconds*2.1+wave)+.32*sin(seconds*3.3+wave*2.2);
          world.xz+=vec2(.058,.026)*flex*(wind*(.55+storm)+storm);
        }else if(flex<0.){
          float t=-flex;
          float phase=wave+seconds*6.7-9.*t;
          float ripple=sin(phase)+.34*sin(phase*1.97+world.y*9.);
          world.z+=t*(.052+.052*storm)*ripple;
          world.y+=t*(.12*storm+.06*cos(phase*.71)+.022*ripple);
          tint*=1.+.13*cos(phase)*t;
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform sampler2D strokes;
      uniform float storm;
      varying vec3 tint,local,world;
      void main(){
        vec2 uv=local.xz*vec2(2.6,1.8)+local.y*vec2(.17,.46);
        float brush=texture2D(strokes,uv).r-.5;
        float grain=texture2D(strokes,uv*4.1).r-.5;
        vec3 wash=tint+vec3(.19,.16,.12)*(brush+.53*grain);
        wash*=1.-vec3(.23,.17,.11)*storm;
        float d=distance(cameraPosition,world);
        gl_FragColor=vec4(mix(wash,vec3(.36,.56,.64),.48*smoothstep(17.,134.,d)),1.);
      }`,
  })
}

// Share vertices along every fold, cut or chased ring. One draw per moving part.
function batch(){
  const position=[],color=[],flex=[],index=[]
  function dot(x,y,z,c,light=1,bend=0){
    position.push(x,y,z)
    color.push((c>>16)*light/255,(c>>8&255)*light/255,(c&255)*light/255)
    return flex.push(bend)-1
  }
  function join(a,b,closed=true){
    for(let i=0;i<(closed?a.length:a.length-1);i++){
      const j=(i+1)%a.length
      index.push(a[i],a[j],b[i],b[i],a[j],b[j])
    }
  }
  function fan(center,edge,closed=true){
    for(let j=0;j<(closed?edge.length:edge.length-1);j++)index.push(center,edge[j],edge[(j+1)%edge.length])
  }
  function finish(group,material,name){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(position,3))
    g.setAttribute('color',new T.Float32BufferAttribute(color,3))
    g.setAttribute('flex',new T.Float32BufferAttribute(flex,1))
    g.setIndex(index)
    g.computeBoundingSphere()
    g.boundingSphere.radius+=.6
    const mesh=new T.Mesh(g,material)
    mesh.name=name
    group.add(mesh)
    return mesh
  }
  return {dot,join,fan,finish}
}

function wetland(b,{reeds,lake},rand){
  const dx=lake.x-reeds.x,dz=lake.z-reeds.z,length=Math.hypot(dx,dz)
  const u=dx/length,v=dz/length
  const ink=(x,y,z,c,l)=>b.dot(x,y,z,c,l,Math.min(3,Math.max(0,y)**2))
  function blade(x,z,a,h,r,w,warm){
    const c=cos(a),s=sin(a)
    const foot=ink(x,-.1,z,0x163d3c)
    function fold(t,y,width,middle,edge){
      const reach=r*t*t
      const p=(d,color,l)=>ink(x+reach*c-d*s,y*h,z+reach*s+d*c,color,l)
      return [p(-width,edge,.8),ink(x+(reach-.6*width)*c,y*h,z+(reach-.6*width)*s,middle),p(width,edge,1.08)]
    }
    const lower=fold(.31,.39,w,0x65943b,0x286244)
    const high=fold(.71,.78,w*.62,warm?0xd3d74e:0x93c650,warm?0x93ae37:0x4a9c50)
    b.fan(foot,lower,false)
    b.join(lower,high,false)
    b.fan(ink(x+c*r,h-.09*r,z+s*r,warm?0xffec92:0xcce669),high,false)
  }
  function spike(x,z,h,a,flower){
    const c=cos(a),s=sin(a),lean=.18*h
    const stem=(t,r,y,color)=>row(4,q=>ink(x+c*t*lean+r*cos(q),y,z+s*t*lean+r*sin(q),color,.87+.17*cos(q-.72)))
    const base=stem(0,.014,-.07,0x1c5044),mid=stem(.32,.011,h*.57,0x689439),tip=stem(1,.008,h,0xc5c351)
    b.join(base,mid)
    b.join(mid,tip)
    x+=c*lean
    z+=s*lean
    if(flower){
      // Tiny rose stars and butter-yellow pollen on the inside of the passage.
      const center=ink(x,h+.038,z,0xffe486),foot=ink(x,h-.012,z,0xac4161)
      const pollen=row(6,q=>ink(x+.024*cos(q),h+.024,z+.024*sin(q),0xffa529))
      b.fan(center,pollen)
      b.fan(foot,pollen)
      for(let j=0;j<6;j++){
        const angle=a+turn*j/6,r=.069+.022*rand()
        const p=(d,da,y,col)=>ink(x+d*cos(angle+da),h+y,z+d*sin(angle+da),col)
        const rim=[p(r*.59,-.56,.027,0xf74d72),p(r*.7,0,.021,0xffac9d),p(r*.59,.56,.027,0xef657c)]
        b.fan(foot,rim,false)
        b.fan(p(r,0,.042+.026*rand(),0xffddbd),rim,false)
      }
    }else{
      let last=tip
      for(const [t,w,tint] of [[.016,.032,0x804128],[.13,.036,0xd58539],[.22,.027,0xf2b451],[.25,.009,0xffdf84]]){
        const next=row(4,q=>ink(x+c*t*.37+w*cos(q),h+t,z+s*t*.37+w*sin(q),tint,.86+.21*cos(q-.78)))
        b.join(last,next)
        last=next
      }
      b.fan(ink(x+c*.115,h+.32,z+s*.115,0xffecad),last)
    }
  }

  // An S that opens into the existing lotus drifts. Leave a straight skim
  // line clear as well, even at full extension of the inside blades.
  for(const side of [-1,1]){
    for(let d=-7+rand();d<length+1;d+=.33+rand()*.39){
      const bend=.84*sin(d*turn/length)+.32*sin(d*2*turn/length)
      const fringe=1.52+Math.abs(bend)+side*bend+.6*Math.max(0,-d/6)
      const gap=sin(.91*d+side)+.54*cos(d*1.62-side)
      const scale=(1.2+.36*cos(d*.52)+.25*gap)*(1-.54*Math.max(0,d/length))
      const at=r=>[reeds.x+u*d-side*v*r,reeds.z+v*d+side*u*r]
      if(gap>-.9){
        const count=d<12?3:2
        for(let i=0;i<count;i++){
          const [x,z]=at(fringe+i*.63+rand()*.46)
          const h=Math.max(.43,scale*(.75+rand()*.64))
          for(let j=0;j<9;j++){
            const r=(.19+rand()*.56)*Math.min(1,h)
            blade(x,z,j*2.4+d,h*(.66+rand()*.6),r,.025+.031*rand(),j%3===0)
          }
          if(rand()<.67)spike(x,z,h*1.12,turn*rand(),false)
        }
      }
      if(rand()<(d>13?.57:.24)){
        const y=reeds.y+(lake.y-reeds.y)*Math.max(0,d/length)
        for(let i=0;i<3;i++){
          const [x,z]=at(fringe-.58+rand()*.38)
          const a=turn*rand()
          spike(x+i*.17,z,y*(.65+rand()*.33),a,true)
          blade(x+i*.17,z,a+1.9,y*.66,.24,.044,false)
          blade(x+i*.17,z,a-1.9,y*.7,.18,.035,true)
        }
      }
    }
  }
}

function crown(b,{x,y,z}){
  // The existing centre spike reaches 14.7249 m in both palace models.
  // Sleeve its neck below that point. The last ring is a flat perch.
  const base=14.565,h=y-.03-base
  const at=(t,r,a,c,l)=>b.dot(x+r*cos(a),base+t*h,z+r*sin(a),c,l)
  const metal=a=>.78+.22*cos(a-.78)+.13*cos(5*a+.3)
  let last
  for(const [t,r,c] of [
    [0,.083,0x84422b],[.027,.112,0xffbf59],[.066,.117,0xc5652f],[.082,.107,0x69342c],
    [.1,.142,0xde7937],[.13,.15,0xffdc79],[.152,.147,0x87412a],[.166,.13,0x5b312c],
    [.24,.093,0x206064],[.29,.095,0x3a9081],[.31,.113,0xffc854],[.34,.127,0xa84a24],
    [.46,.163,0xb2522b],[.56,.152,0xe28a38],[.66,.115,0xffd15c],[.71,.072,0xa64b23],
    [.73,.085,0xffdc7d],[.755,.078,0x82361e],[.79,.051,0x633333],[.82,.059,0xffc454],
    [.86,.07,0xed8832],[.94,.042,0xffdb69],[.965,.057,0x994924],[.986,.061,0xf9ac40],[1,.056,0xffe495]
  ]){
    const ring=row(32,a=>at(t,r*(1+.03*cos(a*8)),a,c,metal(a)))
    if(last)b.join(last,ring)
    last=ring
  }
  // A shallow flower worked into the flat boss, visible under Pip's feet.
  for(const [r,c] of [[.051,0xa8512c],[.049,0xffcd62],[.044,0xf59a3a],[.037,0x88452d],
    [.033,0xf7bb4e],[.013,0xb7622b],[.009,0xffdb78]]){
    const rim=row(32,(a,i)=>{
      const fluted=r<=.037 && r>=.033
      const petal=fluted?.73+.27*cos(8*a):1
      return at(1,r*petal,a,i%4===0 && r===.033?0xffeca1:c,metal(a))
    })
    b.join(last,rim)
    last=rim
  }
  b.fan(at(1,0,0,0xf9bf55),last)
  // Eight repoussé lotus petals, each with a sharp central fold, over
  // little gold teardrops set into the turquoise neck.
  for(let i=0;i<8;i++){
    const a=i*turn/8
    const p=(t,r,w,c)=>at(t,r,a+w,c,metal(a+w))
    const petal=(t,r,w)=>[p(t,r,-w,0xa95129),p(t,r+.012,-w*.74,0xf9983a),
      p(t,r+.025,0,0xffec8c),p(t,r+.012,w*.74,0xf3a441),p(t,r,w,0x944328)]
    const cup=petal(.445,.165,.39),lip=petal(.54,.161,.32)
    b.fan(p(.334,.127,0,0xb85025),cup,false)
    b.join(cup,lip,false)
    b.fan(p(.666,.121,0,0xffda61),lip,false)
    b.fan(p(.238,.109,0,0xffd761),[p(.17,.131,0,0xc07a40),p(.224,.107,-.175,0xf19846),
      p(.3,.101,0,0xffeca7),p(.224,.107,.175,0xc56b2a)])
  }
}

function post(b,{x,y,z},ground,rand){
  const top=y-.03,h=top-ground
  const radius=.086+rand()*.008
  const phase=rand()*turn
  // Depress some of the growth lines into irregular, tapering cracks.
  // The light edge follows the same vertices all the way up the trunk.
  const ring=(dy,r,c,warp=0,bark=false)=>row(48,(a,i)=>{
    const depth=bark?Math.max(0,sin(7*a+dy*5+phase)+.32):0
    const ridge=i%4===2
    const grain=ridge?1-.43*depth:1+(i%4===1?.19:-.03)*depth
    a+=.025*sin(4*a+dy*2.6)+.024*sin(a*11+phase)
    const swell=r*(1+.05*cos(a*3)+.032*sin(a*8))
    const d=swell*(ridge?1-.058*depth:1)
    return b.dot(x+d*cos(a),top+dy+warp*sin(2*a+.5),z+d*sin(a),c,(.9+.24*cos(a-.8))*grain)
  })
  let last
  // Peeling silvery sapwood above the water stain, with a chipped bevel
  // and eccentric rings of end grain where the axe cut across the trunk.
  for(const [dy,r,c,w] of [
    [-h-.23,1.48,0x34382f],[-h+.13,1.25,0x494336,.068],[-h+.33,1.05,0x715039,.08],
    [-.39,1.02,0xb68552,.04],[-.26,1.04,0x643929,.02],[-.1,1,0x623c31],
    [-.065,1,0xb07744],[-.017,1.02,0xd7a065,.009],[0,.88,0xecc081]
  ]){
    const edge=ring(dy,r*radius,c,w,true)
    if(last)b.join(last,edge)
    last=edge
  }
  const cut=(r,a,c)=>b.dot(x+.006*(1-r)+radius*r*cos(a),top,z+radius*r*sin(a),c)
  for(const [r,color] of [[.81,0x925732],[.77,0xf1c687],[.52,0xd18a4d],[.49,0x9d552e],[.46,0xe6b075],[.26,0xf4c787],[.21,0xaa613b]]){
    const edge=row(48,(a,i)=>cut(r*(1+.037*cos(3*a)),a,(i===16 || i===42)&&r>.4?0x663624:color))
    b.join(last,edge)
    last=edge
  }
  b.fan(cut(0,0,0xe6a55d),last)
  last=null
  for(const [dy,r,c] of [[-.249,.97,0x661f31],[-.234,1.23,0xda3e25],[-.226,1.24,0xfab442],
    [-.22,1.24,0xc42922],[-.204,1.25,0xff6836],[-.174,1.15,0x861e25],[-.152,1.23,0xed3827],
    [-.14,1.25,0xffb649],[-.134,1.23,0xff6b31],[-.12,.93,0x852331]]){
    const edge=ring(dy,r*radius,c,.011)
    if(last)b.join(last,edge)
    last=edge
  }
  // Each tail is gathered into the knot, weighted with a double yellow
  // selvedge, then split into loose threads along the torn edge.
  for(const short of [false,true]){
    const len=short?.41:.78,width=short?.049:.084
    last=null
    for(let i=0;i<=24;i++){
      const t=i/24
      const edge=Array.from({length:17},(_,j)=>{
        const v=j/8-1, border=Math.abs(j-8)
        const seam=border===6 || i===20 || i===22
        const c=seam?0xffcc63:border>6?0x982236:j<6?0xf54a28:0xde2721
        const fold=sin(9*v+3*t)+.6*cos(5*v-8*t)
        const d=len*t-(i===24?.075*rand():0)
        return b.dot(x-.075-d,top-.18-(short?.43:.23)*t+v*width*(.56+.44*t)+.012*fold,
          z+d*(short?-.42:.31)+.026*fold+.028*sin(t*10),c,.96+.14*fold,-t)
      })
      if(last)b.join(last,edge,false)
      last=edge
    }
  }
}

// Two tied sections pivot away from a snapped joint on the low south
// branch of the bund. A splint and new split bamboo bridge it after rain.
function fence(scene,material,site,height){
  const line=new T.Group()
  const {x,z}=site
  const angle=Math.atan2(.17,-1)
  line.position.set(x+.45,height(x+.45,z-.45),z-.45)
  line.rotation.y=angle
  scene.add(line)
  const span=2.04
  function stake(b,d,repair){
    let last
    for(const [h,r,c] of [[-.39,.062,0x303833],[.24,.059,0x573c2e],[.82,.051,repair?0xf1c36b:0xae7742],[.855,.041,0xf2ca8d]]){
      const cap=row(9,a=>b.dot(r*cos(a),h,d+r*sin(a),c,.88+.21*sin(a-.7)))
      if(last)b.join(last,cap)
      last=cap
    }
    b.fan(b.dot(0,.855,d,0xb1683d),last)
    for(const h of [.4,.72]){
      let band
      for(let j=0;j<=5;j++){
        const loop=row(12,a=>b.dot(.028+.096*cos(a),h+j*.013+.011*cos(a),d+.066*sin(a),
          j%2?0x91502c:0xfac971,.93+.15*sin(a)))
        if(band)b.join(band,loop)
        band=loop
      }
    }
  }
  function slat(b,d,start,end,h,w,split=false){
    let last
    for(const t of [0,.13,.54,.88,1]){
      const section=row(10,(a,i)=>{
        const endCut=split && t===1
        const col=endCut?0xffd18a:i<5?0xc9904f:0x6f402b
        const length=start+(end-start)*t
        return b.dot(d+w*cos(a),h+w*sin(a)-.021*sin(PI*t),length+(endCut?.13*sin(3*a+.8):0),col,i%3?.97:.75)
      })
      if(last)b.join(last,section)
      if(t===0 || t===1)b.fan(b.dot(d,h,t?end:start,0xdda85e),section)
      last=section
    }
  }
  const arms=[1,-1].map(sign=>{
    const b=batch()
    stake(b,0,false)
    for(const h of [.43,.75])slat(b,.069,-.16*sign,span*sign,h,.044,true)
    const arm=b.finish(line,material,'Low path · split fence')
    arm.position.z=sign===1?0:span*2
    return arm
  })
  // Poles laid across the wet clay. A tied bundle tears free of this mat
  // and catches against the broken rails while the rest stays submerged.
  const m=batch(),loose=batch()
  for(let i=0;i<21;i++){
    const part=i>=9 && i<=13?loose:m
    const d=part===loose?(i-11)*.11:.35+i*.11
    slat(part,d,.33+.04*sin(5*i),1.4+.045*cos(i),.021+.017*sin(4*i),.061)
  }
  const patch=m.finish(line,material,'Low path · fixed bamboo')
  patch.rotation.y=-PI/2
  patch.position.x=1.6
  const raft=loose.finish(line,material,'Low path · loose bamboo')
  const brace=batch()
  stake(brace,span,true)
  for(const h of [.43,.75])slat(brace,-.061,span-.88,span+.9,h,.048)
  // Strands of coir bind the fresh poles across the old fracture.
  for(const d of [span-.69,span+.69]){
    for(const h of [.43,.75]){
      let band
      for(let i=0;i<=8;i++){
        const edge=row(16,a=>brace.dot(.124*cos(a),h-.015+.068*sin(a),d+.014*i+.018*sin(a),i%2?0xffdb82:0x9c562c))
        if(band)brace.join(band,edge)
        band=edge
      }
    }
  }
  const joint=brace.finish(line,material,'Low path · splint')
  return ({step,age,time,water})=>{
    const repair=step>=24
    const cracked=step===14?T.MathUtils.smoothstep(age,.15,2):Number(step>14 && !repair)
    const fallen=step===15?T.MathUtils.smoothstep(age,.5,1.7):Number(step>15 && !repair)
    for(let i=0;i<2;i++){
      const side=i===0?1:-1
      arms[i].rotation.set(side*(.122*cracked+.104*fallen),side*((.56+side*.23)*cracked+.35*fallen),0,'YXZ')
    }
    const lift=cracked?Math.max(0,water(x+.21,z-2.3)-line.position.y):0
    raft.position.set(1.6+cracked*.38,lift*cracked,1.56+.34*fallen)
    raft.rotation.set(.05*cracked,-PI/2+cracked*.44,cracked*(.13+.048*sin(time*3)),'YXZ')
    joint.visible=repair
  }
}

export function makeRoutes({scene,gardens,sites}){
  let seed=27391
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const material=pigments(gardens)
  const channel=batch(),posts=batch(),finial=batch()
  wetland(channel,sites,rand)
  const reeds=channel.finish(scene,material,'Lotus Lake · sheltered passage')
  crown(finial,sites.palace)
  const peak=finial.finish(scene,material,'Audience hall · copper lotus')
  for(const site of [sites.ravi,sites.field,sites.ridge])post(posts,site,gardens.height(site.x,site.z),rand)
  const farm=new T.Group()
  scene.add(farm)
  posts.finish(farm,material,'Rice banks · knotted silk')
  const mend=fence(farm,material,sites.field,gardens.height)
  return {update(f){
    material.uniforms.seconds.value=f.time
    material.uniforms.storm.value=f.storm
    mend(f)
    const near=site=>f.aerial || Math.hypot(f.game.x-site.x,f.game.z-site.z)<119
    reeds.visible=near(sites.reeds)
    peak.visible=near(sites.palace)
    farm.visible=near(sites.field)
  }}
}
