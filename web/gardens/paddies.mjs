import { masonry } from './build.mjs'
import { west, north } from './plan.mjs'

// Junctions of the earthen banks painted in assets/gardens/sculpt.mjs.
// A negative stage marks a flooded plot. The dry plots ripen at different
// times, following the green to yellow washes in the ground painting.
const banks = [
  [[-62,847],[121,779],[258,780],[350,742],[466,711],[563,748]],
  [[-57,884],[91,867],[206,818],[341,805],[469,769],[563,785]],
  [[-38,950],[140,924],[222,883],[354,842],[456,844],[520,879]],
  [[-52,1041],[153,966],[261,961],[372,967],[498,942],[683,969]],
  [[-65,1149],[66,1103],[213,1049],[358,1041],[549,1050],[722,1062]],
]
const stages = [
  [ 4,-1, 3, 1,-1],
  [ 3, 1, 2,-1, 1],
  [-1, 0, 2,-1, 4],
  [ 3,-1, 4, 1,-1],
]
// Shaded stems, lower leaves, sunlit heads and the leading edge of a gust.
const pigments = [
  [0x15594b,0x5ba634,0xb8e637,0xeefa76],
  [0x246344,0x82b729,0xd3ed32,0xfffa66],
  [0x466b31,0xabbf22,0xecef2a,0xfff873],
  [0x636e23,0xd2bf22,0xffe32d,0xfff68a],
  [0x826024,0xe4ab22,0xffd337,0xfff2a2],
]

export default function paddies(group, material, height) {
  const { gradient, brush, finish } = masonry(group, material)
  const paint=(...points)=>gradient(points.map(p=>p[3]),...points)
  const { sin, cos, hypot, min, max } = Math
  const soil = (u,v) => height(west(u),north(v))
  // Keep the planting sequence independent of the breaks in the bunds.
  const sequence = seed => () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const random=sequence(35391), bank=sequence(4827), ripple=sequence(9125)
  const between=(a,b)=>a+(b-a)*bank()

  // Short, broken cross-strokes leave most of the moving mirror exposed.
  // Sun pools in the western beds, with cooler sky between the eastern palms.
  function glints(x,z,span) {
    const warm=x<250
    const edge=warm ? 0xb9c862 : 0x53b6aa
    const light=warm ? 0xfff09b : 0xa0e3db
    const flash=warm ? 0xfffee0 : 0xd4f5ed
    for(let i=-9;i<=9;i++) {
      const t=(i+ripple()*.6)/10, core=1-t*t
      const v=z+span*t, u=x+4*t+(ripple()-.5)*(19-11*core)
      const w=(1.6+4*ripple())*(.52+.65*core)
      const d=.14+ripple()*.48*core
      if(soil(u-w,v)>0 || soil(u+w,v)>0 || soil(u,v)>0)continue
      const sun=core>.6 && ripple()>.3 ? flash : light
      gradient([edge,sun,sun,light],[u-w,.006,v],[u-.35*w,.006,v-d],
        [u+w,.006,v-.12],[u+.3*w,.006,v+d])
      const tail=u+w+.6
      if(ripple()<.56 && !soil(tail+2,v))gradient([light,sun,edge],
        [tail,.006,v+.32],[tail+.45,.006,v-.04],[tail+2,.006,v+.15])
    }
  }

  // Long, pointed leaves spring from a common root and break the silhouette
  // of the painted clumps. Submerged roots disappear at the water plane.
  function blades(x,y,z,h,green,light) {
    const angle = random()*6.28
    for(let i=0;i<3;i++) {
      const a = angle+i*2.4, u=cos(a), v=sin(a)
      const lean = h*(.65+random())
      const lift=h*(.7+random()*.5)
      const at=(t,w)=>[x+lean*(u*t*t+.38*t)-w*v,y+lift*t*(1.55-.55*t),z+lean*t*t*v+w*u]
      const tip=i===1 ? light : green
      const a0=at(0,-.065),a1=at(0,.065),b0=at(.57,-.11),b1=at(.57,.11)
      gradient([0x276438,green,tip,green],a0,a1,b1,b0)
      gradient([green,tip,light],b0,b1,at(1,0))
    }
  }

  function grain(x,y,z,h) {
    // Carry both edges of the stalk over the bend. The ear swells along
    // the outer edge and rolls under its own weight toward the tip.
    const section=(u,lift,v,w,drop,bright,shade)=>[
      [x+u-w,y+lift,z+v-.036,bright],
      [x+u+w,y+lift-drop,z+v+.036,shade],
    ]
    const base=section(0,-.05,0,.058,0,0x89802a,0x797023)
    const stalk=section(.225,.72*h,.06,.04,.004,0xb3a334,0x9d8a28)
    const neck=section(.49,h-.07,.135,.035,.018,0xf3cd37,0xc29623)
    const lip=section(.84,h+.017,.295,.01,.055,0xfff6a1,0xf5b321)
    const fold=section(1.13,h-.045,.412,-.053,.048,0xffe25c,0xd68720)
    const sweep=[base,stalk,neck,lip]
    for(let i=1;i<sweep.length;i++){
      const [a,b]=sweep[i-1], [c,d]=sweep[i]
      paint(a,b,d,c)
    }
    const crown=[x+1.012,y+h+.013,z+.316,0xfff9ad]
    paint(lip[0],lip[1],fold[1],crown)
    paint(crown,fold[1],fold[0])
    paint(...fold,[x+1.39,y+h-.21,z+.55,0xf4bb3d])
  }

  function sedges(borders) {
    // Tufts on the wet face of each bank leave its narrow crest clear.
    for(const [u,v,x,z] of borders) {
      const along=12+random()*17
      for(let i=0;i<7;i++) {
        const t=along+i*1.2, offset=4+random()*2
        const a=x+t*u-v*offset, b=z+t*v+u*offset
        const y=soil(a,b)
        if(y<.07)continue
        const h=.4+random()*.62
        brush(i%2 ? 8 : 9,[a,y-.45,b],[a-2*v,y+h,b+2*u],
          [1.86*u,0,1.86*v],0x185444,0x98c640)
        if(i%3===0)brush(14,[a,y-.17,b],[a-v,y+h+.24,b+u],
          [u,0,v],0x78a63e,0xffe9a4)
      }
    }
  }

  function band(low,high) {
    for(let i=0;i<low.length;i++) {
      const j=(i+1)%low.length
      paint(low[i],low[j],high[j],high[i])
    }
  }

  // A long fracture follows the bank. Bury each toe on the actual slope,
  // pinching the clay into a ridge but leaving a broad table on the stones.
  function clod(x,z,u,v,r,stone) {
    const y=soil(x,z)
    if(y<.12)return
    const [dark,side,top,sun]=stone ? [0x383b3b,0x916655,0xb29374,0xe2c592]
      : y<.52 ? [0x213d36,0x605039,0x817042,0xb59a55]
      : [0x4e392c,0x975e35,0xba833f,0xe1b35a]
    const turn=between(0,1.26), width=between(.46,.73)
    const h=r*between(.13,.22), cap=stone ? .66 : .35
    const n=r>.92 ? 6 : 5
    const foot=[], shoulder=[], rim=[]
    for(let i=0;i<n;i++) {
      const angle=turn-i*2*Math.PI/n, size=r*between(.83,1.13)
      const a=size*cos(angle), b=size*width*sin(angle)
      const dx=a*u-b*v, dz=a*v+b*u
      const ground=soil(x+dx,z+dz)
      if(ground<.04)return
      foot.push([x+dx,ground-.12,z+dz,dark])
      const lift=y+h*between(.68,1)+.45*(ground-y)
      if(r>1.08)shoulder.push([x+.89*dx,ground+.43*(lift-ground),z+.89*dz,side])
      rim.push([x+.62*a*u-cap*b*v,lift,z+.62*a*v+cap*b*u,dx+dz<-.46*r ? sun : top])
    }
    if(shoulder.length) {
      band(foot,shoulder)
      band(shoulder,rim)
    } else band(foot,rim)
    paint(...rim)
  }

  // Splayed stalks left by the sickle. Each bends away from the common
  // root and ends in a slanting cut that catches a fleck of straw yellow.
  function stubble(x,z) {
    const y=soil(x,z), angle=between(0,6.28)
    if(y<.16)return
    for(let i=0;i<3;i++) {
      const a=angle+2.4*i, u=cos(a), v=sin(a)
      const h=between(.17,.36), lean=between(.18,.55)
      const base=[], bend=[], cut=[]
      for(let k=0;k<3;k++) {
        const b=a-k*2*Math.PI/3, dx=cos(b), dz=sin(b)
        const point=(d,lift,r,ink)=>[x+d*u+r*dx,y+lift,z+d*v+r*dz,ink]
        base.push(point(.09,-.06,.076,0x424022))
        bend.push(point(.13+lean*.23,h*.54,.064,0xae842d))
        cut.push(point(.14+lean,h+.018*cos(b-a),.049,0xe5bf5e))
      }
      band(base,bend)
      band(bend,cut)
      paint(...cut)
    }
  }

  function bunds(borders,wet) {
    for(const [u,v,x,z,len] of borders) {
      for(let t=between(10,32);t<len-10;t+=between(20,48)) {
        // Work inwards from each crest, short of the rice and open water.
        const d=between(2.8,wet ? 4.1 : 3.7)
        const a=x+t*u-d*v, b=z+t*v+d*u
        // Skip the northern lane and the canal at the market.
        if(b<(a<337 ? 796 : 770) || (a>506 && b<943))continue
        const r=between(.87,1.53), sign=bank()<.5 ? -1 : 1
        const stone=bank()<(wet ? .56 : .23)
        clod(a,b,u,v,r,stone)
        const along=sign*r*between(1.1,1.55), down=between(.13,.64)
        clod(a+along*u-down*v,b+along*v+down*u,u,v,r*between(.48,.77),stone)
        if(stone || r>1.12)clod(a-along*u+.28*v,b-along*v-.28*u,u,v,r*between(.27,.49),false)
        if(bank()<.4)stubble(a-.63*v-along*u*.6,b+.63*u-along*v*.6)
      }
    }
  }

  function plot(corners,stage) {
    // Lay out parallel rows along the mean slope of the long sides. Clip
    // them against all four levees, including the acute corners at bends.
    const [[a,b],[c,d],[e,f],[g,h]]=corners
    const slope=(d-b+f-h)/(c-a+e-g)
    const ends=corners.map(([x,z])=>z-x*slope)
    const left=min(a,g), right=max(c,e), far=max(...ends)
    const borders=corners.map(([x,z],i)=>{
      const [u,v]=corners[(i+1)%4], len=hypot(u-x,v-z)
      return [(u-x)/len,(v-z)/len,x,z,len]
    })
    const wet=stage<0
    if(wet)glints((a+c+e+g)/4,(b+d+f+h)/4,(f+h-b-d)*.18)
    const spacing=wet ? 4.8 : 4.42
    for(let r=min(...ends);r<far;r+=spacing) {
      for(let x=left+random()*spacing;x<right;x+=spacing) {
        const z=r+slope*x+(random()-.5)*.8
        // The easternmost dry sliver ends at the feeder canal by the market.
        if(!wet && x>506 && z>868 && z<943)continue
        let margin=Infinity
        for(const [u,v,s,t] of borders)margin=min(margin,u*(z-t)-v*(x-s))
        if(margin < (wet ? 8 : 5.6))continue
        const y=soil(x,z)
        const wind=.52*sin(.18*x+.07*z)+.48*cos(.14*z-.09*x)
        if(wet) {
          // Partially planted beds leave broad mirrors of water. The high
          // contrast yellow shoots along the edge catch the reflected sun.
          if(y>0 || margin>12+6*wind+random()*10)continue
          const size=.33+random()*.24
          blades(x,-.045,z,size,0x328366,0xcbea4d)
          if(wind>0)brush(12,[x,-.13,z],[x+.28,size,z+.74],
            [1.15,0,-.4],0x207156,0xd4ea50)
          continue
        }
        if(y<.46)continue
        // A shallow bow travels along several rows at once. Let the tips
        // roll over in the light and leave a cooler seam against the path.
        const [shade,leaf,head,gold]=pigments[stage]
        const wave=sin(.177*(r-ends[0])+.95*sin(.055*x)+.36*wind)
        const sweep=.66*wave+.34*wind
        const rise=.89+stage*.055-.12*sweep+random()*.18
        const w=3.64+.78*random(), angle=slope+.18*sweep+(random()-.5)*.45
        const sun=sweep+.42*(random()-.5)-max(0,12-margin)*.145
        const base=sun<-.32 ? shade : leaf
        const top=sun<-.52 ? leaf : sun>.46 ? gold : head
        const light=sun>0 ? gold : head
        brush(Math.floor(random()*4),[x,y-.19,z],[x+1.06+wind,y+rise,z+2.18+.73*sweep],
          [w*cos(angle),.10*sweep,w*sin(angle)],base,top,0,stage>=2?'ripe':'young')
        // Turn a second tuft across the row where the levee exposes its side.
        if(margin<10 || random()<.08) {
          // Ripe rows have sculpted ears. Give them a simpler distant wash
          // with the same rice pigment as the main row.
          const tile=(stage>=2 ? 0 : 8)+(random()<.5 ? 0 : 1)
          brush(tile,[x,y-.14,z],[x+1.72,y+rise*.91,z+.38],
            [-2.7*sin(angle),0,2.7*cos(angle)],shade,top,0,'skirt')
        }
        if(margin<10 || random()<.25)blades(x,y-.04,z,rise,leaf,light)
        if(stage>=2 && random()<.19)grain(x,y,z,rise+.13)
      }
    }
    if(wet)sedges(borders)
    bunds(borders,wet)
  }

  for(let j=0;j<4;j++) {
    for(let i=0;i<5;i++) {
      plot([banks[j][i],banks[j][i+1],banks[j+1][i+1],banks[j+1][i]],stages[j][i])
    }
    finish(['Headwaters','Green terraces','Harvest','Southern canals'][j]+' · rice paddies',false)
  }
}
