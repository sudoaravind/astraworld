import { Float32BufferAttribute } from '../vendor/three.js'
import { masonry } from './build.mjs'
import { west, north, scale } from './plan.mjs'
import { windfalls } from './orchards.mjs'

// Trunk foot, height in metres, then optional lean in plan pixels. Keep
// the pairs on the bunds together, with the outside palm reaching over water.
const stands = {
  'Palace': [
    [406,178,13,-8,-3],[438,144,8,4,-2],[590,-5,12],[619,-9,15],
    [688,0,11],[936,-2,12],[1000,1,14],[1068,0,15],
    [1117,143,14,8,1],[1129,302,13,6,-3],[1145,346,8,-3,-2],
  ],
  'Island': [
    [693,493,6],[715,582,7],[829,516,8,3,6],[710,645,6],
    [943,642,7,3,-6],[1025,439,9,7,3],
  ],
  'Lotus Lake': [
    [1126,105,14,5,-5],[1157,128,11,6,4],[1175,192,16,2,-6],[1209,223,14,2,-8],
    [1231,234,11,7,-4],[1267,249,8,6,-7],[1157,71,16],[1180,48,11],
    [1206,73,16,7,4],[1234,46,13],[1256,55,10,2,6],[1293,38,15],
    [1321,21,11],[1333,38,17,6,8],[1362,28,14],[1420,13,14],
    [1473,14,16],[1507,-1,11],[1576,28,16,-4,5],[1614,48,14],
    [1650,123,14,0,-8],[1642,175,17,-9,1],
  ],
  'Court': [
    [1176,273,10],[1156,393,16],[1159,453,10],[1540,325,14],
    [1537,431,16],[1517,254,14,4,-5],[1546,244,15],[1556,289,9],
    [1491,271,10],[1159,569,11],
  ],
  'Market': [
    [583,858,14,-7,3],[608,858,12],[666,852,16,-8,-3],[953,779,8],
    [1042,787,9],[1210,931,12,6,7],[1227,937,16,-1,7],[1265,959,15,10,4],
    [1303,969,12,7,-3],[1335,1011,9,7,-5],
  ],
  'Fields': [
    [390,686,16,-6,1],[411,709,13,6,-5],[455,706,14,-3,-5],[500,717,12,4,-4],
    [527,713,7],[493,854,14,-5,4],[512,835,16,4,5],[464,833,7],
    [394,843,5],[341,835,4],[23,913,15,0,-5],[51,921,18,-8,-7],
    [78,926,9,1,-5],[104,925,14,7,1],[262,970,17,-8,-4],[313,963,13,-6,-1],
    [348,974,15,7,-3],
  ],
}

const {sin,cos,PI} = Math
const tau = PI*2

// Apply the plan's half-turn to normals as well as positions.
function normal(east,up,south) {
  const d = Math.hypot(east,up,south)
  return [-east/d,up/d,-south/d]
}

function surface(group, material) {
  const {gradient,finish} = masonry(group,material)
  const joins = new Map()
  let normals = []
  function panel(...points) {
    gradient(points.map(p=>p.ink),...points.map(p=>p.xyz))
    for(let i=2;i<points.length;i++) normals.push(...points[0].n,...points[i-1].n,...points[i].n)
  }
  // Keep the painted creases, but carry light over the triangulation.
  // The two sides of a midrib may have opposite winding. Face both
  // toward the sky, or out from the trunk for an upright sheath.
  function fold(...points) {
    gradient(points.map(p=>p.ink),...points.map(p=>p.xyz))
    const [x,y,z]=points[0].xyz
    const axis=points[0].n || [0,1,0]
    for(let i=2;i<points.length;i++) {
      const [u,h,v]=points[i-1].xyz, [a,b,c]=points[i].xyz
      const n=normal((h-y)*(c-z)-(v-z)*(b-y),
        ((v-z)*(a-x)-(u-x)*(c-z))*scale,(u-x)*(b-y)-(h-y)*(a-x))
      const sign=n[0]*axis[0]+n[1]*axis[1]+n[2]*axis[2]<0?-1:1
      for(const {xyz} of [points[0],points[i-1],points[i]]) {
        let joint=joins.get(xyz)
        if(!joint)joins.set(xyz,joint=[0,0,0])
        for(let k=0;k<3;k++)joint[k]+=sign*n[k]
        joint.push(normals.length)
        normals.push(0,0,0)
      }
    }
  }
  function flush(name,solid) {
    const mesh = finish(name,solid)
    for(const joint of joins.values()) {
      const length=Math.hypot(joint[0],joint[1],joint[2])
      for(let i=3;i<joint.length;i++) {
        for(let k=0;k<3;k++)normals[joint[i]+k]=joint[k]/length
      }
    }
    joins.clear()
    if(mesh)mesh.geometry.setAttribute('normal',new Float32BufferAttribute(normals,3))
    normals = []
  }
  return {panel,fold,flush}
}

function wash(a,b,t) {
  const channel = shift => Math.round((a>>shift&255)*(1-t)+(b>>shift&255)*t)
  return channel(16)<<16 | channel(8)<<8 | channel(0)
}

// Local distances in metres. A broken frond may cross several triangles
// of the bank, so sample the soil under each crease and free tip.
function litter(group,height,{fold,panel}) {
  const fallen=group.userData.fallen||=[]
  const press=([u,,v],r)=>fallen.push([west(u),north(v),r])
  function patch(u,v,angle) {
    const c=cos(angle)/scale, s=sin(angle)/scale
    return (along,across,rise=0,ink)=>{
      const x=u+c*along-s*across, z=v+s*along+c*across
      return {xyz:[x,height(west(x),north(z))+rise,z],ink}
    }
  }

  // Fallen fruit rests on one cheek. Keep it rigid even where the bank
  // slopes, with a full shoulder and a narrower, slightly upturned beak.
  function fruit(pos,angle,r,palette) {
    const [u,y,v]=pos
    press(pos,r)
    const [base,shade,sun,glint]=palette
    const c=cos(angle), s=sin(angle)
    const p=(x,z,h,ink)=>({
      xyz:[u+(c*x-s*z)*r/scale,y+r*h,v+(s*x+c*z)*r/scale],
      n:normal(.51*c*x-s*z,h-.92,.51*s*x+c*z),ink,
    })
    const stem=p(-1.31,0,1.09,base), tip=p(1.49,0,.83,shade)
    let prev
    for(let i=0;i<=10;i++) {
      const a=(i%10)*tau/10, z=sin(a), h=cos(a)
      const ink=h<0 ? wash(base,shade,1+h) : wash(shade,sun,h)
      const arc=[p(-1.07,.65*z,1+.65*h,wash(ink,shade,.35)),
        p(-.48,z,.96+h,h===1?glint:ink),
        p(.38,.89*z,.88+.89*h,ink),p(1.07,.54*z,.77+.54*h,ink)]
      if(prev) {
        panel(stem,prev[0],arc[0])
        for(let j=1;j<4;j++)panel(prev[j-1],prev[j],arc[j],arc[j-1])
        panel(prev[3],tip,arc[3])
      }
      prev=arc
    }
  }
  return {patch,fruit,fold,press}
}

export default function palms(group, material, height) {
  const wood = surface(group,material), leaves = surface(group,material)
  const ground = litter(group,height,leaves)
  const {patch,fruit,fold,press}=ground
  let seed = 17813
  const random = () => ((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const between = (a,b) => a+(b-a)*random()

  function fallenFrond(p,length,size,pick) {
    // A bare handle, then paired, swept leaflets. The spine arches up
    // from the soil while the torn ends alternately catch and turn up.
    const dry=pick(0,1)<.54, bow=pick(-.32,.32)
    const deep=dry?0x593635:0x183e37, light=dry?0xc98b49:0x95a744
    const stalk=(t,w,ink)=>p(.42+t*length,bow*sin(PI*t)+w,
      size*(-.01+.15*sin(PI*t)+.057*t**6),ink)
    let last
    for(let k=0;k<=8;k++) {
      const t=k/8, width=size*(.052-.045*t)
      const edge=[-1,1].map(s=>stalk(t,s*width,s<0?0x996337:0xe8bc70))
      press(stalk(t,0).xyz,length*(.029+.075*sin(PI*t)))
      if(k)fold(last[0],edge[0],edge[1],last[1])
      if(k>1)for(let j=0;j<2;j++) {
        if(pick(0,1)<.1)continue
        const a=(k-.5)/8, side=j===0?-1:1
        const reach=length*(.035+.166*sin(PI*a))*pick(.73,1.08)
        const drift=reach*pick(.52,1.15), w=length*pick(.031,.058)
        const ink=wash(deep,light,pick(.52,.96))
        const blade=(f,d,h,colour)=>p(.42+length*a+drift*f+d,bow*sin(PI*a)+side*f*reach,h,colour)
        const l=blade(.59,-w,k%2?.014:-.007,deep), r=blade(.59,w,.03,ink)
        const mid=blade(.46,.16*w,size*pick(.11,.22),wash(light,ink,.44))
        const tip=blade(1,.66*w,pick(.003,.11),wash(ink,0x90562b,.39))
        const base={...last[j],ink:deep}, end={...edge[j],ink}
        fold(base,end,mid)
        fold(base,mid,l)
        fold(mid,end,r)
        fold(l,mid,tip)
        fold(mid,r,tip)
      }
      last=edge
    }
  }

  function husk(q) {
    // A torn coir shell tipped onto one side. Give the broken rim
    // enough thickness to catch the sun from inside the hollow.
    const pit=q(-.03,0,.044,0x492633), base=q(-.03,0,-.02,0x392e32)
    press(base.xyz,.17)
    const shell=[]
    for(let j=0;j<10;j++) {
      const a=j*tau/10, c=cos(a), s=sin(a)
      const split=j===2 || j===7
      const h=.178+.072*c+(split?.048:0), r=split?.224:.19
      const lip=q(1.19*(r-.046)*c,(r-.046)*s,h+.007,0xe6b676)
      const rim=q(1.19*r*c,r*s,h,split?0xce924b:0xb57a3e)
      const wall=q(.186*c-.025,.148*s,.06+.03*c,j%2?0x935333:0x67362d)
      shell.push({lip,rim,wall})
    }
    for(let j=0;j<shell.length;j++) {
      const prev=shell[j], {lip,rim,wall}=shell[(j+1)%shell.length]
      fold(pit,prev.lip,lip)
      fold(lip,rim,prev.rim,prev.lip)
      fold(wall,rim,prev.rim,prev.wall)
      fold(base,wall,prev.wall)
    }
  }

  function foot(u,v,start,size,ring) {
    // A separate seed keeps the silhouette of every subsequent palm intact.
    let state=u*15731+v*953
    const pick=(a,b)=>a+(b-a)*(state=Math.imul(1664525,state)+1013904223>>>0)/4294967296

    // Fibrous sheaths curl back from the first scar. Each splits into
    // three uneven tongues, with a narrow light stripe along the fold.
    for(let i=0;i<ring.length;i++) {
      if(pick(0,1)<.38)continue
      const [x,y,z]=ring[i].xyz, angle=start+i*tau/ring.length
      const p=patch(x,z,angle), outward=normal(cos(angle),0,sin(angle))
      const span=size*pick(.12,.166), curl=pick(.12,.25)*size
      const lift=Math.min(y,p(.05*size,0).xyz[1]+.51)
      const at=(r,w,h,ink)=>({
        xyz:[x+(r*cos(angle)-w*sin(angle))/scale,lift+h,z+(r*sin(angle)+w*cos(angle))/scale],ink,
      })
      const pale=wash(0x925038,0xe3a660,pick(.1,.82))
      let low,high
      for(let j=0;j<=3;j++) {
        const f=j/1.5-1
        const a=p(.05*size,span*f,-.04,0x332934)
        const b=at((j===1?.125:.052)*size,span*f,.035-.088*f*f,j===1?pale:0x7b4935)
        a.n=b.n=outward
        if(j) {
          const tip=at(curl*pick(.7,1.5),span*(f+.12),pick(.075,.28)*size,
            j===2?pale:0xb27545)
          fold(low,a,b,high)
          fold(high,b,tip)
        }
        low=a
        high=b
      }
    }

    // Set the long axis along a dry, gentle stretch of the bank.
    const length=pick(2.3,3.35)*size
    let p,angle
    for(let j=0;j<6;j++) {
      angle=start+2.4*j
      const trial=patch(u,v,angle)
      const levels=[.45,.95,.45+length*.54,.45+length].map(d=>trial(d,0).xyz[1])
      if(Math.min(...levels)>.24 && Math.max(...levels)-Math.min(...levels)<.44) {
        p=trial
        break
      }
    }
    if(!p)return

    if(pick(0,1)<.69)fallenFrond(p,length,size,pick)
    const roll=pick(0,1)
    if(roll>=.57)return
    const pos=p(pick(.7,1.34),pick(0,1)<.5?-.51:.51).xyz
    if(pos[1]<.22)return
    if(roll<.26)fruit(pos,angle+1.2,pick(.14,.21),[0x482f2b,0x966034,0xe4ad43,0xfad476])
    else husk(patch(pos[0],pos[2],angle+.53))
  }

  function stem(u,v,floor,h,du,dv,size,start) {
    const bend = between(-.28,.28)*h
    const rings = [[-.46,1.64],[.32,1.07],[.82,.91],[h*.25,.81],[h*.42,.74],
      [h*.59,.69],[h*.75,.65],[h*.91,.62],[h*.97,.7],[h,.84]]
    const sides = 7
    let previous
    for(const [elevation,radius] of rings) {
      const t = Math.max(0,elevation/h)
      const lean = t*(1.85-.85*t), arc = sin(PI*t)*bend
      const a = u+du*lean-arc*sin(start), b = v+dv*lean+arc*cos(start)
      const dx = (du*(1.85-1.7*t)-PI*cos(PI*t)*bend*sin(start))*scale/h
      const dz = (dv*(1.85-1.7*t)+PI*cos(PI*t)*bend*cos(start))*scale/h
      const ring = []
      for(let i=0;i<sides;i++) {
        const angle = start+tau*i/sides, c = cos(angle), s = sin(angle)
        const ripple = t===1 ? 0 : .035*sin(angle+elevation*1.6)
        const sunlight = .5-.5*cos(angle-.86)
        const bark = wash(0x302d42,0xad6440,sunlight)
        const streak = sunlight**5*(.72+.24*sin(2*angle+elevation))
        const ink = wash(wash(bark,0xffce77,streak),0x262639,.66*(1-sin(PI*t)**.5))
        ring.push({
          xyz:[a+radius*size*c,floor+elevation+ripple,b+radius*size*s],
          ink,n:normal(c,-dx*c-dz*s,s),
        })
      }
      if(elevation===.32)foot(u,v,start,size,ring)
      if(previous) {
        // A small change in value at each old leaf scar, flush with the bark.
        const rim = ring.map(p=>({...p,ink:wash(p.ink,0x412435,.32)}))
        for(let i=0;i<sides;i++) {
          const j = (i+1)%sides
          wood.panel(previous[i],rim[i],rim[j],previous[j])
        }
      }
      previous = ring
    }
    wood.panel(...previous.reverse().map(p=>({...p,n:[0,1,0]})))
  }

  function frond(x,y,z,angle,youth,length,highlight) {
    const dx = cos(angle), dz = sin(angle)
    const spread = length*(.44+.56*sin(PI*(.15+.87*youth)))
    const lift = length*(youth*1.19-.61+between(-.07,.07))
    const arch = length*between(.27,.38)*(1-.56*youth**3)
    const curl = length*between(-.16,.16)
    const width = length*between(.135,.18)*(1-.44*youth**4)
    const fold = between(.58,.94)
    const steps = youth>.2 && youth<.72 ? 10 : 8
    const light = .34+.46*youth-.12*dx-.15*dz
    const base = wash(0x092337,0x135645,youth)
    const sun = wash(0x3a9149,highlight,light)
    const gold = wash(highlight,0xffec89,.45)
    function point(t,side,drop,ink) {
      // Carry the crest out along the rib, then turn down sharply at the whip.
      const bow = 4*t*(1-t), r = spread*(t+.16*bow), w = side+curl*bow
      const bend = .76+.46*t
      const dr = spread*(1.64-1.28*t), dy = lift+arch*(4*(1-2*t)*bend+.46*bow)
      const tilt = dr*fold*sin(side/width)
      return {
        xyz:[x+(r*dx-w*dz)/scale,y+lift*t+arch*bow*bend-drop,z+(r*dz+w*dx)/scale],
        n:normal(-dy*dx-tilt*dz,dr,-dy*dz+tilt*dx),ink,
      }
    }

    // The first handspan is bare. Paired, swept-back leaflets share their
    // inner edge with the rib and part gently towards their free ends.
    const stem = width*.056
    leaves.panel(point(0,stem,0,base),point(.085,stem,0,sun),
      point(.085,-stem,0,sun),point(0,-stem,0,base))
    const tip = point(1.065,0,0,wash(sun,gold,light))
    for(const side of [-1,1]) {
      // The two halves share a crease. Keep one in river shadow and
      // trail a broken yellow stroke down the sunward half.
      const lit = side*(.56*dz-.69*dx)>0
      const tint = lit ? sun : wash(0x106050,sun,.38)
      const ridge = lit ? wash(sun,gold,.36) : wash(tint,sun,.42)
      function rib(t) {
        return point(t,0,0,wash(base,ridge,Math.min(1,t*3.2)))
      }
      function edge(t,reach,ink) {
        const blade = width*reach*sin(PI*t)
        const sweep = blade/length*(.84+.62*t)
        return point(t+sweep,side*blade,fold*blade*(1.18-.42*t),ink)
      }
      let p = rib(.085)
      for(let j=0;j<steps;j++) {
        const step = .84/steps, t = .085+j*step
        const q = rib(t+step)
        const stroke = random(), reach = between(.85,1.12)
        const shade = wash(base,tint,.16+.38*stroke)
        const glint = lit && stroke+.42*t>.87
        const a = edge(t+step*between(.04,.24),reach*.81,shade)
        const b = edge(t+step*between(.76,.99),reach,
          glint ? gold : wash(shade,tint,.33+.55*t))
        if(side>0)leaves.panel(p,a,b,q)
        else leaves.panel(p,q,b,a)
        if(j===steps-1) {
          if(side>0)leaves.panel(q,b,tip)
          else leaves.panel(q,tip,b)
        }
        p = q
      }
    }
  }

  function coconuts(x,y,z,size,start) {
    for(let i=0;i<4;i++) {
      const angle = start+i*1.43, r = size*between(.5,.72)
      const a = x+size*cos(angle), b = z+size*sin(angle)
      const mid = y-size*between(.23,.38)
      const top = {xyz:[x+(a-x)*.55,y-.075,z+(b-z)*.55],n:[0,1,0],ink:0x937630}
      const tip = {xyz:[a,mid-r*.41,b],n:[0,-1,0],ink:0x713b23}
      const ring = []
      for(let j=0;j<6;j++) {
        const c = cos(j*tau/6), s = sin(j*tau/6)
        ring.push({xyz:[a+r*c,mid,b+r*s],n:normal(c,0,s),ink:i%2 ? 0xc8ad47 : 0xd9943d})
      }
      for(let j=0;j<6;j++) {
        const p = ring[j], q = ring[(j+1)%6]
        leaves.panel(top,q,p)
        leaves.panel(tip,p,q)
      }
    }
  }

  function palm(u,v,h,du=between(-7,7),dv=between(-6,6)) {
    const floor = height(west(u),north(v))
    if(floor < .35) return
    const start = random()*tau, size = (.57+.032*Math.min(14,h))*between(.9,1.11)
    const x = u+du, z = v+dv, y = floor+h
    stem(u,v,floor,h,du,dv,size,start)
    const highlight = wash(0xbade48,0xffd248,random())
    for(let i=0;i<11;i++) {
      const angle = start+i*2.4+between(-.14,.14)
      frond(x,y,z,angle,i/10,size*between(5.3,6.7),highlight)
    }
    coconuts(x,y,z,size,start)
  }

  for(const [name,trees] of Object.entries(stands)) {
    for(const tree of trees) palm(...tree)
    windfalls(name,ground)
    wood.flush(name+' · coconut trunks',true)
    leaves.flush(name+' · fronds and coconuts',false)
  }
}

