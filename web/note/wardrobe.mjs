import * as T from '../vendor/three.js'

const {PI,sin,cos,pow,max}=Math,tau=PI*2
const brass=0xe4ac59,cream=0xffdda0,ink=0x281c21
const palettes={
  Keeper:[0xc17840,0x643638,0x214555],
  Guard:[0x854432,0x352434,0x275464],
  Captain:[0xa13c2f,0x472033,0x28485a],
  Merchant:[0x603055,0xb25e40,0x774058],
  Child:[0x982b35,0xe08a3e,0x115663],
  Villager:[0x566039,0x934027,0x12443e],
}

// Fit the wraps, brasswork and folded waist cloth in bind space so they
// share the portrait's head and trunk matrices, even through a deep bow.
export function wardrobe(model,variant,age){
  const position=[],paint=[],joints=[],indices=[]
  const ageGrey=age>.8
  const child=model==='Child',keeper=model==='Keeper',soldier=['Captain','Guard','Scout'].includes(model)
  const smith=model==='Merchant',boatman=model==='Villager'&&variant===3
  const carpenter=model==='Villager'&&variant===4
  const [cloth,edge,stone]=boatman?[0x2b5067,0xacb890,0x884434]:carpenter?[0x8e3a2d,0xd69351,0x423645]
    :palettes[model]??palettes.Guard
  let joint=1
  const color=new T.Color()
  function patch(n,m,surface){
    const first=position.length/3
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const [x,y,z,dye,shade=1,kind=0]=surface(i/n,j/m,i,j)
      const a=first+j*(n+1)+i
      position.push(x,y,z)
      color.setHex(dye).multiplyScalar(shade)
      paint.push(Math.sqrt(color.r),Math.sqrt(color.g),Math.sqrt(color.b),kind)
      joints.push(joint,joint,0)
      if(i&&j)indices.push(a-n-2,a-n-1,a,a-n-2,a,a-1)
    }
  }
  function bead(x,y,z,w,h,d,tint,metal=0){
    patch(18,10,(u,v)=>{
      const a=tau*u,t=PI*(v-.5)
      return [x+w*sin(a)*cos(t),y+h*sin(t),z+d*cos(a)*cos(t),tint,.86+.24*sin(t),metal]
    })
  }
  const floristsKnot=smith&&variant===2
  const fruitSeller=smith&&variant===0
  const neighbour=model==='Villager'&&variant<2
  if(floristsKnot||fruitSeller||neighbour){
    const x=floristsKnot?.027:fruitSeller?.004:-.008
    const y=floristsKnot?1.575:fruitSeller?1.494:1.427
    const z=floristsKnot?-.068:fruitSeller?-.111:-.097
    // A wound coil held by a cotton tie. The flower seller tucks a
    // sprig of marigold into the loop above her left temple.
    const grey=fruitSeller||ageGrey
    const shade=grey?0x665559:0x241822
    patch(48,32,(u,v)=>{
      const a=tau*u,t=PI*(v-.5)
      const roll=.004*sin(11*a+2.73*t)+.002*sin(23*a+3*t)
      const r=(floristsKnot?.066:.056)+roll
      return [x+r*cos(a)*cos(t),y+.052*sin(t)-.016*cos(a)*cos(t),z+.056*sin(a)*cos(t),
        shade,.74+.156*sin(t)+.09*sin(11*a+3*t),4]
    })
    if(fruitSeller){
      // Narrow indigo stripe at each selvedge of the ochre headcloth.
      patch(112,28,(u,v,i,j)=>{
        const a=tau*u,k=sin(PI*v)
        const fold=.004*sin(3*PI*v+.677*sin(3*a))+.004*k
        const side=sin(a),front=cos(a)
        const height=1.494+.042*front-.012*side+.007*cos(2*a+.57)
        const r=.094+fold-.022*v*v-.011*v*front*front
        return [side*r-.003,height+(.057-.014*front)*v,
          -.009+front*(r+.009),j===2||j===25?0x233349:j===4||j===23?cream:0xe19035,
          .68+.11*sin(3*PI*v+.677*sin(3*a))+.15*k]
      })
      bead(-.087,1.53,-.04,.024,.019,.028,0xc26830)
      for(const d of [-1,1]){
        patch(8,19,(u,v)=>{
          const f=u-.5
          return [-.083-d*.007+f*.017-.016*sin(PI*v),1.524-.103*v+.017*f*d,
            -.038-.059*v+.026*f,v>.819&&v<.91?0x293351:0xe48b32,.82+.17*sin(PI*u)]
        })
      }
    }
    if(floristsKnot){
      for(let j=0;j<=20;j++){
        const a=j*.22+.433
        const pos=[x+.058*cos(a),y-.014-.013*cos(a)+.012*sin(a),z+.051*sin(a)]
        const q=j%4===0?0x9e2d2d:j%3===0?0xd96414:0xf3b33f
        bead(...pos,.009,.01,.011,q)
      }
      for(let j=1;j<=6;j++){
        const f=j/6
        bead(.085+.003*sin(4*j),1.569-.051*f,-.053+.091*f,.009,.009,.009,
          j%3?0xf79820:0xe75a20)
      }
    }else for(const d of [-1,1]){
      bead(d*.08-.003,1.444,.014,.0068,.0072,.0049,brass,2)
    }
    return finish()
  }
  if(!child){
    // Fit the folds to a common crown. Each pass of the cloth takes
    // its own line from the tight gather to the outside of the brow.
    const twist=keeper?-.78:soldier?.46:2.8
    const top=keeper?1.624:smith?1.618:soldier?1.645:1.612
    const hem=a=>1.502+.027*cos(a)+(keeper?-.011:.014)*sin(a)+.003*cos(3*a+.8)
    const form=(a,y,loft=0)=>{
      const t=max(0,Math.min(1,(y-1.524)/(top-1.524)))
      const edge=pow(max(0,1-t*t),.416)
      const loose=.0018*cos(9*a+6*t)+.0016*sin(a*5-3*t)
      const w=(.098+loose+loft)*edge
      return [w*sin(a)-.005*t*t,y,-.011+1.095*w*cos(a)+.016*t*t]
    }
    function fold(a,t,turn){
      const tight=pow(.5+.5*cos(a-twist),3)
      const lift=turn[0]+turn[1]*sin(a-turn[2])*(1-.47*tight)
      const cross=.004*sin(a*2+turn[2])+.0023*cos(a*5-.5)
      const height=turn[3]*(1-.61*tight+.09*cos(a+turn[2]))
      return hem(a)+lift+cross+(t-.13)*height
    }
    const layers=[
      [.044,.011,2,.049,cloth], [.019,-.019,.8,.043,cloth],
      [.013,.029,1.47,.04,edge], [.004,-.023,-.35,.038,cloth],
    ]
    if(!boatman&&!carpenter){
      patch(88,33,(u,v)=>{
        const a=tau*u,t=sin(v*PI*.5)
        const r=.0026*sin(a*11-2*v)*v
        const y=hem(a)*(1-t)+top*t
        return [...form(a,y,r),cloth,.47+.23*v+.15*sin(a*11-2*v)]
      })
      patch(96,5,(u,v)=>{
        const a=tau*u
        return [...form(a,hem(a)-.004*sin(PI*v),-.033*v),edge,.72-.31*v]
      })
      for(const [k,turn] of layers.entries()){
        patch(110,21,(u,v,i,j)=>{
          const a=tau*u
          const y=fold(a,v,turn)
          const crease=sin(PI*v)
          const pinch=pow(.5+.5*cos(a-twist),4)
          const wrinkles=.00085*sin(4*PI*v+2.4*cos(a-twist))+.00052*sin(a*21+v*7)
          const loft=.0029+k*.00385+.0031*pow(crease,.37)+wrinkles*(1+.33*pinch)
          const border=k===3&&(j===3||j===6)||k===2&&j===18
          const plane=.58+.27*pow(crease,.64)+wrinkles*59+.093*v
          return [...form(a,y,loft),border?brass:turn[4],plane,border?2:0]
        })
      }
    }
    if(soldier){
      bead(0,1.637,-.009,.029,.013,.029,edge)
      bead(0,1.648,-.009,.018,.012,.018,brass,2)
      bead(0,1.658,-.009,.008,.011,.008,brass,2)
    }
    if(keeper||soldier){
      // An amber-centred brooch closes the folds beside his temple.
      const pin=keeper?twist:-.3
      const height=fold(pin,.41,layers[3])
      function jewel(offset,dy,relief,w,h,d,tint,metal=0){
        const [x,y,z]=form(pin+offset,height+dy,.021+relief)
        bead(x,y,z,w,h,d,tint,metal)
      }
      jewel(0,0,0,.014,.018,.011,brass,2)
      jewel(0,0,.008,.0079,.011,.006,stone)
      for(let i=0;i<8;i++){
        const a=tau*i/8
        jewel(.097*sin(a),.014*cos(a),.006,.002,.002,.002,cream,2)
      }
      // A tucked fan, with the short loom edge still visible.
      patch(37,19,(u,v)=>{
        const a=pin+.033+(u-.5)*(.17+.46*v)+.36*v*v
        const pleat=sin(PI*8*u)
        const y=height+v*(.069+.02*sin(u*PI))+.003*v*pleat
        const w=.108-.021*v*v+.004*sin(PI*v)+(.001+.002*v)*pleat
        return [w*sin(a),y,-.011+1.095*w*cos(a),v>.91?brass:edge,.74+.22*pleat]
      })
    }else if(boatman||carpenter){
      // Sunlight falls on the hair above the narrow wet band. The two
      // ends of the boatman's knot fall down the side of his neck.
      for(let k=0;k<2;k++){
        patch(96,15,(u,v,i,j)=>{
          const a=tau*u,fold=sin(PI*v)
          const r=.091+.0034*k+.003*fold+.0015*sin(12*a-6*v)
          const y=1.522+.017*cos(a)+.007*sin(a)+.006*cos(3*a-.73)
            +v*(boatman?.034:.021)+k*(.014*sin(a-1)-.006)
          const band=(j===3||j===6)&&k===1
          return [r*sin(a)-.002,y,-.009+1.138*r*cos(a),band?edge:cloth,
            .54+.36*fold+.073*cos(a*8+13*v)]
        })
      }
      const a=boatman?-2.36:2.49
      const x=.093*sin(a),z=-.009+.11*cos(a)
      bead(x,1.511,z,.024,.023,.023,cloth)
      bead(x*1.09,1.516,z,.021,.014,.021,cloth)
      for(const s of [-1,1]){
        patch(24,26,(u,v)=>{
          const fan=v*(.29*s+.07),end=s>0?.137:.102
          const angle=a+fan+(u-.5)*(.19+.22*v)
          const w=.103+.012*sin(PI*v)+.002*sin(13*u+v*2)-.011*v
          return [w*sin(angle),1.518-end*v+.006*u+.008*v*sin(4*u-s),-.009+w*cos(angle)*1.12,
            v>.88&&v<.965?edge:cloth,.63+.22*sin(13*u+v*2)+.104*cos(5*v)]
        })
      }
      // Loose, swept-over locks break the centre part.
      for(let i=0;i<11;i++){
        patch(24,10,(u,v)=>{
          const a=tau*v,t=i/10,sh=sin(PI*u)
          const x=-.074+.106*u+.044*t
          const h=.019*sh+.016*sin(PI*t)+.008*t-.014*pow(t,4)
          const w=.014*pow(sh,.48)
          const y=1.546+h+.022*u+.003*cos(t*8)
          return [x,y+w*sin(a),.047-.041*t+.017*sh-.047*u*u+w*cos(a),ink,
            .49+.071*i+.42*sin(PI*u)+.19*sin(a)]
        })
      }
    }
    for(const s of [-1,1]){
      if(smith||carpenter){
        // The smith's beard follows the jaw down to the chin. Grouping
        // the tips into locks gives his profile a softer, broken edge.
        for(let n=0;n<29;n++){
          patch(10,17,(u,v)=>{
            const a=u*tau,t=n/28
            const lip=max(0,1-t*2.84)
            const start=1.43+.062*t*t-.027*lip
            const end=(smith?1.362:1.373)+.069*t*t+.003*sin(7*n+s)
            const w=(.006+.0018*cos(n))*pow(sin(PI*(.1+.9*v)),.49)
            const tint=smith?(n%4===0?0x968278:0x796b66):ink
            const r=.075*sin(1.595*t)
            const x=s*(r*(1-.169*v*v)+w*sin(a))-.004
            const y=start+(end-start)*v
            const z=.094-.057*pow(t,2.47)-.029*v*v+.009*sin(v*PI)
            return [x,y,z+w*cos(a),tint,.54+.14*sin(7*t)+.14*cos(a)+.08*sin(8*n)]
          })
        }
      }
      if(!boatman){
        for(let j=0;j<7;j++){
          patch(36,10,(u,v)=>{
            const a=tau*v,arch=sin(u*PI)
            const hair=pow(sin(PI*(.17+.83*u)),.68)
            const length=keeper?.036:smith?.043:.046
            const r=(j===0?keeper?.0058:.009:.0012)*hair
            const y=1.4366-(keeper?.012:.017)*u*u+.0028*arch+.001*s*arch+.005*pow(u,5)
            const z=.1047-(keeper?.015:.022)*pow(u,1.39)+.001*arch
            const grey=ageGrey&&(j===4||j===6||smith&&j%3===2)
            const tint=grey?0x877263:ageGrey?0x443234:ink
            const tip=keeper?.0037:.006
            return [s*(length*u)-.004,y+r*sin(a)+(j?(j-3.4)*tip*.36*hair:0),
              z+r*.8*cos(a)+(j?tip*hair:0),tint,.75+.035*j+.16*arch]
          })
        }
      }
      if(keeper||soldier||smith){
        patch(32,7,(u,v)=>{
          const a=tau*u,b=tau*v,r=.007+.0012*sin(b)
          return [s*(.079+r*cos(a)),1.439+r*sin(a),.012+.0015*cos(b),brass,1,2]
        })
      }else if(boatman&&s===1){
        bead(.08,1.447,.017,.0035,.004,.0032,brass,2)
      }
    }
  }else{
    // The child has a cloth tie with two short tails.
    patch(80,12,(u,v)=>{
      const a=tau*u,r=.091+.003*sin(v*PI)
      return [r*sin(a),1.524+.019*v+.011*cos(a)+.006*sin(a),r*1.13*cos(a)-.005,
        v<.12||v>.88?brass:cloth,.71+.29*sin(v*PI)]
    })
    bead(.077,1.527,-.059,.023,.019,.022,cloth)
    for(const s of [-1,1]){
      patch(13,14,(u,v)=>[.077+.026*v+.013*sin(PI*v)+.008*s,
        1.53-v*(.109+.026*s)+.026*(u-.5),-.061-.027*u-.023*sin(v*PI)+s*.012,
        v>.91?brass:cloth,.72+.28*sin(u*PI)])
    }
  }
  joint=0
  for(let i=0;i<3;i++){
    patch(104,14,(u,v,a,j)=>{
      const t=u*tau
      const y=.904+i*.034+v*.052+.014*sin(t-.36*i)
      const fold=.007*sin(PI*v)+.0028*sin(t*17+v)
      const w=.181-.18*(y-.92)+fold
      return [w*sin(t),y,(w-.049)*cos(t)-.003,j===2||j===11?brass:i===1?cloth:edge,
        .62+.34*sin(PI*v)+.036*cos(4*t-3*v),j===2||j===11?2:0]
    })
  }
  if(keeper||soldier){
    bead(0,.964,.134,.041,.042,.014,brass,2)
    bead(0,.964,.145,.028,.029,.012,stone)
    bead(0,.964,.158,.013,.014,.003,brass,2)
  }
  if(!child&&!boatman&&!smith){
    // A brass-edged, pleated stole. The back layer passes beneath the
    // shoulder yoke, then reappears at the belt.
    for(const s of [-1,1]){
      patch(16,70,(u,v,i)=>{
        const l=.011*sin(u*PI)+.004*sin(4*PI*u+.33*sin(v*17))
        const x=.214*v-.127+.071*(u-.5)
        const y=1.305-.291*v+.02*(u-.5)
        const front=.035+.08*pow(sin(PI*v),.83)+.059*v*v+.008*(1-v)**6
        const back=.091+.031*sin(v*PI)+.007*v
        const z=s*((s===1?front:back)+l)
        return [x,y,z,i===2||i===15?brass:edge,.66+.15*sin(4*PI*u)+.13*sin(u*PI),i===2||i===15?2:0]
      })
    }
    patch(16,32,(u,v,i)=>{
      const a=PI*v,fold=.011*sin(PI*u)+.004*sin(4*PI*u)
      const x=-.127+.071*(u-.5)
      const y=1.305+.02*(u-.5)+(.027+fold*.56)*sin(a)
      const z=-.024+(.067+fold)*cos(a)
      return [x,y,z,i===2||i===15?brass:edge,.67+.16*sin(4*PI*u)+.16*sin(u*PI),i===2||i===15?2:0]
    })
    if(soldier){
      for(const s of [-1,1]){
        bead(s*.158,1.287,-.023,.073,.05,.104,brass,2)
        bead(s*.158,1.297,-.023,.071,.047,.102,edge)
      }
    }
  }
  return finish()

  function finish(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
    geo.setAttribute('paint',new T.Float32BufferAttribute(paint,4))
    geo.setAttribute('joints',new T.Float32BufferAttribute(joints,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }
}
