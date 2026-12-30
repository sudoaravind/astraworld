import { BufferGeometry, Float32BufferAttribute, Mesh } from '../vendor/three.js'
import { brushwork } from './brush.mjs'
import { west, north, scale } from './plan.mjs'

const {sin,cos,PI,hypot} = Math
const leaf  = [0x102d3a,0x256044,0x88b338,0xe3e967]
const jade  = [0x0a2038,0x105052,0x30906a,0xa5d665]
const rose  = [0x70204a,0xd82f61,0xff6997,0xffd0b1]
const flame = [0x872133,0xf4451f,0xff8526,0xffde60]
const cream = [0x795366,0xe5ac79,0xffefb8,0xfffef1]

// Long pools of shade cross several plants. Sample in plan space so the
// hedge, its undergrowth and the tall shoots share the same openings.
export function gardenLight(x,z) {
  return .54*sin(.081*x+.116*z+.86*sin(.13*z))+.32*cos(.167*x-.103*z)
}

export function wash(palette,t) {
  t=Math.max(0,Math.min(palette.length-1,t))
  const i=Math.min(palette.length-2,Math.floor(t)), f=t-i
  const channel=s=>Math.round((palette[i]>>s&255)*(1-f)+(palette[i+1]>>s&255)*f)
  return channel(16)<<16 | channel(8)<<8 | channel(0)
}

// A shared point carries one wash and one normal along a fold. Separate
// petals can brush against each other without sharing their lighting.
export function bedSurfaces(group,material) {
  const {brush,flush}=brushwork(group,material)
  const vertices=new Map(), positions=[], colors=[], indices=[]
  function gradient(inks,...points) {
    const row=points.map((p,i)=>{
      if(!vertices.has(p)){
        vertices.set(p,vertices.size)
        positions.push(west(p[0]),p[1],north(p[2]))
        const ink=inks[i]
        colors.push((ink>>16&255)/255,(ink>>8&255)/255,(ink&255)/255)
      }
      return vertices.get(p)
    })
    for(let i=2;i<row.length;i++)indices.push(row[0],row[i-1],row[i])
    return row
  }
  function finish(name) {
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const mesh=new Mesh(geometry,material)
    mesh.name=name
    mesh.userData.solid=false
    group.add(mesh)
    flush(name)
    vertices.clear()
    positions.length=colors.length=indices.length=0
    return geometry
  }
  return {gradient,brush,finish}
}

export default function parterres(group, material, height) {
  const {gradient,brush,finish}=bedSurfaces(group,material)
  let seed=73846
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const range=(a,b)=>a+(b-a)*random()
  const soil=(x,z)=>height(west(x),north(z))
  const litter=(group.userData.fallen ||= [])

  // A narrow heel opens into a trough resting on the bank. Roll one lip
  // higher than the other and turn it back in at the scalloped end.
  function fallen(x,z,a,r,ink) {
    litter.push([west(x),north(z),r*scale])
    const c=cos(a), s=sin(a), blade=ink===leaf
    const roll=sin(x*3+z), curl=.31+.13*cos(z*7)
    function point(t,w,lift) {
      const d=r*(w*(blade ? .57 : 1)+roll*.1*t*t)
      const u=x+c*t*r-s*d, v=z+s*t*r+c*d
      return [u,soil(u,v)+.0025+r*scale*lift,v]
    }
    function fold(t,w,h,bend) {
      return [point(t-.06,w,h+bend*(1+roll*.68)),point(t,0,h),
        point(t+.04,-w,h+bend*(1-roll*.68))]
    }
    const heel=point(-1,0,.1), lower=fold(-.47,.33,.016,.1)
    const bowl=fold(.08,.6,0,.18), upper=fold(.64,.51,curl*.26,.2)
    const shade=[ink[2],ink[1],ink[2]], light=[ink[3],ink[2],ink[2]]
    function join(p,q,from,to) {
      for(let k=0;k<2;k++)gradient([from[k],to[k],to[k+1],from[k+1]],p[k],q[k],q[k+1],p[k+1])
    }
    gradient([ink[1],...shade],heel,...lower)
    join(lower,bowl,shade,light)
    join(bowl,upper,light,light)
    if(blade)gradient([ink[3],light[2],light[1],light[0]],point(1,0,curl),upper[2],upper[1],upper[0])
    else join(upper,[point(.95,.24,curl+.14),point(.88,0,curl),point(1,-.25,curl+.09)],
      light,[ink[3],ink[2],ink[3]])
  }

  // Fold each leaf over a raised midrib. The outer leaves droop and the
  // spear leaves stand upright, catching the last light above the shrub.
  function rosette(x,z,r) {
    const y=soil(x,z), start=random()*2*PI
    for(let i=0;i<8;i++){
      const a=start+i*2.4, c=cos(a), s=sin(a)
      const length=r*range(.84,1.15)*(1-i*.075), rise=r*(.16+i*.027)
      const width=r*range(.12,.22)
      const droop=range(.43,.7)+i*.053, curl=sin(a*3)*.14
      const edgePhase=11*a
      function at(t,w) {
        const arc=t*(3.05-2.1*t)-(1-droop)*t**5
        const reach=t*length, roll=sin(t*PI)*curl+sin(a)*.16*t
        const scallop=1+.041*sin(25*t+edgePhase*w)+.036*cos(17*t+edgePhase)
        const spread=width*(.76+.48*t)*sin(PI*t)**.79*scallop
        const across=w*spread+width*curl*t*t
        const h=arc-.08+sin(PI*t)*(roll*w-.105*w*w)
        return [x+c*reach-s*across,y+h*rise,z+s*reach+c*across]
      }
      // A pale central rib separates the cool face from the rolled lip.
      const sections=14
      const rib=Array.from({length:sections+1},(_,j)=>at(j/sections,0))
      for(const edge of [-1,1]){
        const palette=edge<0?jade:leaf
        let last, colors
        for(let j=0;j<=sections;j++){
          const t=j/sections, tone=2*t
          // Rib, painted strokes sweeping out to the edge, a rolled lip.
          const f=t+.045*sin(t*PI), g=t+.083*sin(t*PI)
          const row=j===0 || j===sections ? Array(4).fill(rib[j]) :
            [rib[j],at(t,edge*.068),at(f,edge*.75),at(g,edge)]
          const accent=(.26+.24*sin(j*1.53+edgePhase))*sin(t*PI)
          const next=j ? [wash(leaf,tone+.88),wash(palette,tone),
            wash(palette,tone+accent),wash(palette,tone+.84)] : Array(4).fill(jade[0])
          if(j)for(let b=0;b<3;b++){
            const c=[colors[b],next[b],next[b+1],colors[b+1]]
            const p=[last[b],row[b],row[b+1],last[b+1]]
            if(j===1){p.pop(); c.pop()}
            if(j===sections){p.splice(2,1); c.splice(2,1); c[1]=leaf[2]}
            // Reverse the mirrored half without changing the diagonal.
            if(edge>0)gradient([c[0],...c.slice(1).reverse()],p[0],...p.slice(1).reverse())
            else gradient(c,...p)
          }
          last=row; colors=next
        }
      }
    }
  }

  function tuft(x,z,r) {
    const y=soil(x,z)
    for(let i=0;i<7;i++){
      const base=[x,y-.06,z]
      const a=range(0,PI*2), c=cos(a), s=sin(a)
      const w=r*.044, l=r*range(.25,1), h=r*range(.08,.23)
      const u=x+c*l*.43, v=z+s*l*.43, green=i%2 ? leaf : jade
      const knee=[u,Math.max(y+h*.94,soil(u,v)+h*.55),v]
      const curl=w*sin(2*a), p=x+c*l-s*curl, q=z+s*l+c*curl
      const tip=[p,Math.max(y+h,soil(p,q)+h*.32),q]
      for(const side of [-1,1]){
        const edge=[u-s*w*side,knee[1]-w*scale*(.52+.31*c*side),v+c*w*side]
        if(side>0)gradient([green[2],jade[0],green[1],green[3]],knee,base,edge,tip)
        else gradient([green[2],green[3],green[1],jade[0]],knee,tip,edge,base)
      }
    }
  }

  function shrub(x,z,r,bloom,tangent) {
    const y=soil(x,z), a=range(0,PI*2)
    const light=gardenLight(x,z), flowering=bloom!==leaf
    const h=r*range(.092,.162)*(flowering ? 1 : .83)
    const green=random()<.56-.48*light ? jade : leaf
    // Two opposing strokes meet the next crown along the curve. Turn the
    // third across the bed, exposing a scalloped rim on the brighter side.
    const sweep=tangent+.28*sin(a)
    const rim=sweep+(sin(sweep)>cos(sweep) ? .5 : -.5)*PI
    for(let i=0;i<8;i++){
      const top=i>=5, petals=top && flowering
      const axis=i===7 ? rim : i===6 ? sweep+PI : sweep
      const angle=(top ? axis : a+2.4*i)+range(-.25,.25)
      const c=cos(angle), s=sin(angle)
      const key=top ? bloom : green
      const sun=light-.52*c-.64*s+range(-.18,.18)
      const tone=petals ? 2.08+.67*sun : top ? 1.87+.76*sun : 1.2+.61*sun
      const l=r*range(.86,1.18)*(i===7 ? .59 : top ? .94 : 1)
      const w=r*range(.52,.77)*(i===7 ? .84 : 1)
      const u=x+c*l, v=z+s*l
      const base=[x-c*r*.13,y+h*(top ? .42 : -.18),z-s*r*.13]
      const tip=[u,soil(u,v)+h*(top ? range(.82,1.14) : range(.16,.58)),v]
      const side=[-s*w,range(-.21,.21)*h,c*w]
      const tile=(petals ? 4 : 0)+Math.floor(random()*4)
      const root=petals ? wash(key,tone-1.07) : top ? green[1] : jade[0]
      brush(tile,base,tip,side,root,wash(key,tone),h*range(.26,.5))
    }
    const plume=rim+.69*sin(2*a), c=cos(plume), s=sin(plume)
    const tile=flowering ? 14 : 8
    brush(tile+Math.floor(random()*2),
      [x,y+h*.58,z],[x+c*r*.69,y+h*1.39,z+s*r*.69],
      [-s*r*.4,h*.12,c*r*.4],bloom[1],wash(bloom,2.68+.88*light))
    if(random()<.41)tuft(x+cos(a)*r*.91,z+sin(a)*r*.91,r*range(.28,.54))
  }

  // Quadratic sweeps in the same plan coordinates as the painted paths.
  // Stagger their centres so the banks widen and pinch between bends.
  function bed(color,r,x,z,u,v,p,q) {
    const length=(hypot(x-u,z-v)+hypot(p-u,q-v)+hypot(x-p,z-q))*.5
    const count=Math.ceil(length/(r*1.32))
    for(let i=0;i<count;i++){
      const t=(i+range(.32,.68))/count, m=1-t
      const a=m*m*x+2*m*t*u+t*t*p+r*range(-.29,.29)
      const b=m*m*z+2*m*t*v+t*t*q+r*range(-.29,.29)
      const tangent=Math.atan2(m*(v-z)+t*(q-v),m*(u-x)+t*(p-u))
      shrub(a,b,r*range(.71,1.19)*(1+.15*sin(t*8+x)),color,tangent)
    }
  }

  function fern(x,z,r) {
    const y=soil(x,z), start=random()*2*PI
    for(let i=0;i<5;i++){
      const a=start+2.4*i, c=cos(a), s=sin(a)
      const length=r*range(.72,1.14), rise=r*range(.1,.24)
      const bank=Math.max(0,soil(x+c*length,z+s*length)-y-rise*.14)
      const at=(t,w,fold=0)=>[x+c*t*length-s*w*r,
        y-.05+bank*t*t+rise*(t*(3.25-2.47*t)-Math.abs(w)+fold),z+s*t*length+c*w*r]
      const stem=Array.from({length:6},(_,j)=>{
        const t=j*.2, d=.02-.012*t
        return [at(t,-d),at(t,d)]
      })
      for(let j=0;j<5;j++){
        const t=j*.2, base=stem[j], tip=stem[j+1]
        const lo=j<2 ? 0x537242 : 0x829d49, hi=j<1 ? 0x537242 : 0x829d49
        gradient([lo,lo,hi,hi],base[0],base[1],tip[1],tip[0])
        for(let side=0;side<2;side++){
          const w=(.07+.13*sin(PI*t))*(side?1:-1)
          const ink=side ? leaf : jade, k=j<2 ? 1 : 2
          const lip=at(t+.11,w*.7,-.065), end=at(t+.27,w,.04), rim=at(t+.24,w*.55,-.045)
          if(side)gradient([lo,ink[k-1],ink[k+1],ink[k],hi],base[side],lip,end,rim,tip[side])
          else gradient([lo,hi,ink[k],ink[k+1],ink[k-1]],base[side],tip[side],rim,end,lip)
        }
      }
    }
  }

  function border(fans,ferns) {
    for(const [x,z,r] of fans)rosette(x,z,r)
    for(const [x,z,r] of ferns)fern(x,z,r)
  }

  // Low spreading colonies between and in front of the taller shrubs.
  // The widest leaves fan out in the centre, with finer growth at the rim.
  function drift(x,z,r,color) {
    const previous=seed
    seed=18421*x+93677*z
    const start=random()*2*PI
    const count=r<8 ? 6 : 10
    for(let i=0;i<count;i++){
      const a=start+2.4*i, d=r*range(.56,.86)*Math.sqrt(i/(count-1))
      const u=x+cos(a)*d, v=z+sin(a)*d, y=soil(u,v)
      const size=r*range(.38,.67)*(1-.42*d/r)
      const h=size*range(.08,.16)
      const light=gardenLight(u,v)
      const leaves=random()<.48+.5*light ? leaf : jade
      for(let j=0;j<6;j++){
        const c=cos(a+2.4*j), s=sin(a+2.4*j)
        const top=j===5, bloom=top && color && random()<.92-.56*d/r+.23*light
        const reach=size*range(.73,1.09), w=size*range(.5,.78)
        const p=u+c*reach, q=v+s*reach
        const key=bloom ? color : leaves
        const tile=(bloom ? 4 : 0)+Math.floor(4*random())
        const tone=(bloom ? 2.45 : top ? 1.98 : 1.28)+.74*light-.39*c-.48*s
        brush(tile,[u,y+(top ? .06 : -.13),v],
          [p,soil(p,q)+h*(top ? 1.28 : range(.4,.95)),q],
          [-s*w,h*range(-.21,.21),c*w],key[top ? 1 : 0],wash(key,tone),top ? h*.27 : 0)
      }
    }
    // A few pieces settle together at the outer lip of a flowering bed.
    if(color && r>=8){
      const c=cos(start), s=sin(start), u=x+r*c, v=z+r*s
      if(soil(u,v)>.3){
        fallen(u,v,start,.4,leaf)
        fallen(u+.58*c+.26*s,v+.58*s-.26*c,start+.8,.26,color)
        fallen(u+.39*c-.4*s,v+.39*s+.4*c,start-1.4,.19,color)
      }
    }
    seed=previous
  }

  // Petals shed from the long west limb collect on the inside of the bend.
  for(let i=0;i<235;i++){
    const t=random(), offset=range(-1,1)*range(.7,7)
    const x=533+54*t+offset, z=410+58*t+9*sin(5*t)+offset*.4
    fallen(x,z,random()*PI,range(.09,.31),rose)
  }

  // The west bridge opens onto a crescent of rose and jasmine around Kadali.
  bed(leaf,9,558,382,595,372,626,365)
  bed(cream,7,556,388,598,388,614,405)
  bed(leaf,9,533,425,559,418,590,440)
  bed(rose,7,577,435,608,443,621,480)
  bed(leaf,12,486,436,480,464,511,493)
  bed(rose,10,464,486,479,444,539,444)
  bed(cream,6,505,435,516,425,535,427)
  bed(leaf,9,535,468,549,496,588,467)
  bed(leaf,10,466,482,452,519,495,550)
  bed(flame,7,477,526,491,504,536,504)
  bed(leaf,12,494,546,530,515,588,533)
  bed(rose,9,535,514,567,489,624,490)
  bed(cream,6,584,519,600,502,619,508)
  bed(leaf,8,614,520,603,552,628,566)
  bed(leaf,11,517,563,532,583,589,596)
  bed(rose,9,565,571,604,551,655,590)
  bed(flame,7,559,584,581,568,598,575)
  bed(cream,11,611,586,648,610,703,610)
  bed(leaf,9,659,613,692,632,737,635)
  bed(rose,10,705,616,729,626,756,641)
  bed(leaf,7,660,481,674,509,655,541)
  bed(flame,6,666,542,679,523,692,510)
  bed(leaf,9,646,440,673,449,685,473)
  bed(cream,6,662,469,681,484,700,490)
  border([
    [495,421,7],[534,433,5],[544,469,4],[461,500,8],[485,536,6],
    [521,555,8],[547,522,7],[590,453,5],[595,481,7],[608,537,5],
    [663,460,5],[681,499,6],[636,581,6],[680,591,5],[726,636,8],[776,648,6],
  ],[
    [534,411,4],[545,440,5],[554,446,4],[575,470,4],[581,456,4],
    [611,456,5],[646,449,3],[626,497,4],[619,538,5],[650,540,4],
    [638,578,4],[688,599,4],[754,632,4],
  ])
  for(const site of [
    [503,424,10],[528,416,7,rose],[571,422,6],[540,387,6,cream],[597,391,10],
    [475,463,14],[509,464,20,rose],[519,485,14,cream],[502,515,17],
    [552,487,14],[533,526,19,rose],[588,478,12,cream],[608,461,13],
    [585,548,17],[615,556,12,rose],[565,582,18],[623,604,14],
    [665,601,14,rose],[713,621,11],[759,641,8,cream],[777,652,7],
    [644,435,8],[657,464,9,rose],[686,493,13],[650,521,8,cream],
    [671,546,8],[671,555,5,cream],[703,578,3],[719,586,3,flame],
    [742,598,4],[765,610,5,rose],[774,615,5],[781,620,5],[794,624,6],
  ])drift(...site)
  finish('Queen’s Garden · Kadali and jasmine walk')

  // A cool middle layer between the flowering trees and the watercourse.
  bed(leaf,12,620,379,667,354,729,384)
  bed(flame,7,645,381,685,368,717,383)
  bed(leaf,7,683,406,714,418,726,428)
  bed(cream,6,738,391,763,378,804,379)
  bed(leaf,11,778,378,821,375,874,377)
  bed(leaf,10,759,450,785,411,846,414)
  bed(leaf,11,787,458,829,425,881,440)
  bed(cream,7,788,457,820,479,848,479)
  bed(flame,7,765,437,776,426,799,425)
  bed(leaf,9,863,475,874,452,887,448)
  bed(rose,8,862,483,875,489,885,466)
  bed(leaf,9,775,501,802,504,824,515)
  bed(rose,6,769,488,785,489,803,501)
  bed(leaf,7,852,519,876,522,892,523)
  border([
    [610,392,6],[705,384,7],[750,403,5],[807,382,6],[867,415,8],
    [767,457,5],[805,447,9],[850,461,7],[813,509,6],[881,520,5],
  ],[
    [624,397,4],[699,406,5],[757,436,4],[779,419,4],[862,486,5],[796,500,3],
  ])
  for(const site of [
    [636,379,10],[679,374,10,rose],[713,371,15],[748,382,15,cream],
    [706,414,6],[724,422,4,rose],[762,440,11],[786,442,18,cream],
    [820,451,22],[841,463,18,flame],[857,424,18],[886,445,17,rose],
    [914,435,12],[857,377,10],[913,388,12,cream],[775,500,7,flame],
    [801,510,8],[831,516,7,rose],[849,519,7],[876,519,6,cream],
  ])drift(...site)
  finish('Queen’s Garden · cascade glades')

  // The east ridge runs down to the bridge, returning along the lotus walk.
  bed(rose,9,892,383,935,363,969,402)
  bed(leaf,10,974,397,1017,413,1025,457)
  bed(cream,7,1001,439,1020,456,1031,477)
  bed(leaf,9,884,427,927,439,942,447)
  bed(rose,7,906,442,938,440,951,452)
  bed(leaf,7,972,466,996,480,996,495)
  bed(flame,6,1027,473,1041,481,1040,494)
  bed(leaf,9,1014,532,1042,523,1054,556)
  bed(rose,9,997,543,1023,556,1044,538)
  bed(cream,6,995,564,1001,555,1025,562)
  bed(leaf,12,1051,566,1055,611,995,642)
  bed(flame,9,999,579,1036,582,1020,612)
  bed(leaf,9,978,630,1001,606,1001,597)
  bed(rose,6,943,646,973,642,989,622)
  bed(leaf,10,867,669,931,688,999,651)
  bed(cream,6,825,663,846,649,887,657)
  bed(rose,9,872,662,901,646,946,656)
  bed(leaf,7,927,526,954,526,963,554)
  bed(cream,5,957,543,969,544,967,564)
  border([
    [954,413,6],[977,438,6],[1031,456,8],[1047,495,5],
    [997,526,6],[1042,562,8],[1033,618,7],[983,638,7],
    [929,666,8],[893,653,5],[851,667,5],[952,535,6],
  ],[
    [916,422,5],[961,456,4],[1026,490,4],[995,552,4],[991,587,5],
    [976,619,4],[938,640,5],[836,656,4],
  ])
  for(const site of [
    [965,397,12],[992,414,12,rose],[1009,444,12],[1038,486,10],
    [978,486,11,cream],[1014,543,18],[1046,547,16,flame],[1040,589,20],
    [1008,588,17,rose],[1010,619,17],[987,646,15],[951,655,12,cream],
    [926,664,15],[872,662,13],[838,662,9,rose],[814,635,5,rose],
    [815,630,4],[893,523,5],[907,524,7],[933,536,7,cream],[961,567,6],[960,591,6,rose],
    
  ])drift(...site)
  finish('Queen’s Garden · lotus walk')
}
