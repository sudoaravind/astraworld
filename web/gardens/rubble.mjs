import { BufferGeometry, Float32BufferAttribute, Mesh, Triangle, Vector3 } from '../vendor/three.js'
import { west, north, scale } from './plan.mjs'

// Undercut, broken face, worn shoulder, sunlit split. Keep the same
// mineral colour through the chips that have come off one parent rock.
const rose = [0x132e38,0x774752,0xc1755c,0xf1ae79]
const ash  = [0x0c3038,0x49515b,0xac7962,0xe7ba89]
const clay = [0x232d39,0x814437,0xc66b3e,0xefad60]
const grey = [0x092e36,0x31535b,0x847570,0xd9aa79]

// Plan silhouettes. Leave a long cleft face on the blocks and taper
// the loose flakes to a chisel edge. The narrow facets wear down first.
const block = [[-1,-.26],[-.76,-.86],[.32,-1],[.83,-.68],[1,.13],
  [.73,.82],[.21,.93],[-.61,.74],[-.97,.41]]
const slab = [[-.94,-.61],[-.53,-1],[.41,-.86],[.96,-.39],[.78,.69],
  [.4,.98],[-.53,.92],[-1,.35]]
const flake = [[-1,-.38],[.23,-1],[1,-.13],[.54,.63],[-.58,.83]]

// Weight by corner angle so a long face cannot pull a narrow bevel's
// normal through the stone. Both halves of a flat quad contribute the
// same total angle whichever way it is split.
function stoneNormals(geometry) {
  const {index,attributes:{position}}=geometry
  const normals=new Float32Array(position.count*3)
  const a=new Vector3(), b=new Vector3(), c=new Vector3()
  const u=new Vector3(), v=new Vector3(), face=new Vector3()
  function corner(i,p,q,r) {
    const angle=u.subVectors(q,p).angleTo(v.subVectors(r,p))
    normals[i*3]+=face.x*angle
    normals[i*3+1]+=face.y*angle
    normals[i*3+2]+=face.z*angle
  }
  for(let i=0;i<index.count;i+=3){
    const j=index.getX(i), k=index.getX(i+1), l=index.getX(i+2)
    a.fromBufferAttribute(position,j)
    b.fromBufferAttribute(position,k)
    c.fromBufferAttribute(position,l)
    Triangle.getNormal(a,b,c,face)
    corner(j,a,b,c)
    corner(k,b,c,a)
    corner(l,c,a,b)
  }
  geometry.setAttribute('normal',new Float32BufferAttribute(normals,3))
  geometry.normalizeNormals()
}

export default function rubble(group, material, height) {
  const positions=[], colours=[], indices=[]
  const {sin,cos,PI}=Math
  const soil=(u,v)=>height(west(u),north(v))
  let seed
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const range=(a,b)=>a+(b-a)*random()

  // The two sides of a stone's lip can turn more than 90 degrees.
  // Keep a single outward normal at the join instead of folding one
  // side back as we would for the reverse of a two-sided leaf.
  function vertex([u,y,v,tint],paint=tint) {
    const i=positions.length/3
    positions.push(west(u),y,north(v))
    colours.push((paint>>16&255)/255,(paint>>8&255)/255,(paint&255)/255)
    return i
  }

  function stone(x,z,r,a,ink,tilt) {
    const y=soil(x,z)
    if(y<.94)return
    const large=r>1.45, chip=r<.76
    const shape=chip?flake:random()<.52?block:slab
    const c=cos(a), s=sin(a), depth=range(.49,.85)
    const h=r*scale*range(.46,.94), roll=range(-.18,.18)
    const [dark,side,edge,light]=ink
    const cut=Math.floor(random()*shape.length)
    // Grow one broken patch around the cleft. The ravine stays wetter
    // than the roads. Use the stone's own phase without reseeding the spill.
    const damp=sin(x*.71+z*.43+a)
    const moss=ink===grey || damp>(ink===clay ? .8 : -.14)
    const lichen=i=>moss && cos((i-cut)*2*PI/shape.length+damp)>.29
    const at=(p,q,l,tint)=>[x+r*(p*c-q*s*depth),y+h*(l+p*tilt+q*roll),
      z+r*(p*s+q*c*depth),tint]
    const peak=vertex(at(range(-.26,.19),range(-.26,.18),1,edge))
    const rim=shape.map(([u,v],i)=>{
      const p=u*range(.89,1.08), q=v*range(.87,1.07)
      const lit=(p*c-q*s)+(p*s+q*c)<-.41
      const toe=at(p,q,0,lit?side:dark)
      const floor=soil(toe[0],toe[2])
      const bottom=[toe[0],floor-.018-r*.044,toe[2],dark]
      toe[1]=floor+h*.095
      const row=[bottom], k=chip?range(.41,.75):range(.61,.85)
      if(!chip)row.push(toe)
      if(large){
        // The split peters out on the far side. Cut into the shoulder
        // and roll the exposed lip back into the broad sloping crown.
        const wear=.5+.5*cos((i-cut)*2*PI/shape.length)
        const w=range(.94,1)-.105*wear
        const shoulder=at(p*w,q*w,range(.62,.75)-.19*wear)
        shoulder[1]=Math.max(shoulder[1],toe[1]+h*.18)
        if(r>2){
          const level=.34+.17*q+.13*wear
          const split=at(p*(w-.048*wear),q*(w-.048*wear),0,dark)
          const lip=at(p*w,q*w,0)
          split[1]=toe[1]+(shoulder[1]-toe[1])*level
          lip[1]=toe[1]+(shoulder[1]-toe[1])*(level+.17)
          row.push(split,lip)
        }
        row.push(shoulder)
        const bevel=.63*w+.37*k
        row.push(at(p*bevel,q*bevel,.8-.135*wear))
      }
      const top=!chip && lichen(i) ? (lit?0xacb742:0x46713c) : (lit?light:edge)
      row.push(at(p*k,q*k,range(.84,.95),top))
      // On a steep uphill edge the buried foot can push the shoulder
      // above its bevel. Keep the lip rising out of the cut.
      for(let j=2;j<row.length;j++)row[j][1]=Math.max(row[j][1],row[j-1][1]+.02*h)
      if(!large)return {ids:row.map(pt=>vertex(pt))}
      const cap=vertex(row.pop()), bevel=row.pop(), shoulder=row.pop()
      const lip=r>2 && row.pop()
      return {ids:row.map(pt=>vertex(pt)),lip,shoulder,bevel,cap}
    })
    // Keep the crown continuous but break the light at the corners of
    // large blocks. Each wall owns its two edges up to the worn rim.
    for(let i=0;i<rim.length;i++){
      const next=(i+1)%rim.length
      const from=rim[i], to=rim[next]
      let left=from.ids, right=to.ids, stroke
      if(large){
        const du=to.shoulder[0]-from.shoulder[0], dv=to.shoulder[2]-from.shoulder[2]
        const sun=(.69*du-.56*dv)/Math.hypot(du,dv)
        const lit=sun>.21, cool=sun<-.23
        const face=lit?edge:cool?0x205056:side
        const glint=lit?light:cool?0x49706b:edge
        const green=lichen(i), overhang=green && lichen(next)
        function wall({ids,lip,shoulder,bevel,cap},leading){
          const column=ids.slice()
          if(lip)column.push(vertex(lip,overhang?0x225342:lit && leading?light:face))
          column.push(vertex(shoulder,overhang && leading?0x376732:face),
            vertex(bevel,green?(lit?0x92a535:0x397042):glint),cap)
          return column
        }
        left=wall(from,true)
        right=wall(to,false)
        // Pull a wedge of yellow moss or ochre along the upper half of
        // the bevel. Split just one corner so the stroke tapers to a point.
        if(green || sun>.57)stroke=vertex(from.shoulder,green?(lit?0xc5c34b:0x779b3a):0xffca82)
      }
      for(let j=1;j<left.length;j++){
        const tip=stroke!==undefined && j===left.length-2 ? stroke : left[j-1]
        indices.push(tip,left[j],right[j],left[j-1],right[j],right[j-1])
      }
      indices.push(right.at(-1),left.at(-1),peak)
    }
  }

  // From the grassy side of the cut to the scuffed tread. The split
  // pieces keep the dip of the seam, then roll apart into two short fans.
  function spill(u,v,a,r,ink) {
    seed=Math.round(u*92171+v*41879)
    const c=cos(a), s=sin(a), dip=range(-.32,.32)
    const flow=random()<.5?1:-1, seam=a+range(-.54,.54)
    function piece(along,out,size,turn,tilt=dip) {
      const x=u+c*along*flow-s*out, z=v+s*along*flow+c*out
      stone(x,z,size,seam+turn,ink,tilt)
    }
    piece(0,r*.42,r,0)
    if(r>1){
      piece(r*1.29,r*range(.13,.87),r*range(.46,.72),range(-.29,.29))
      piece(-r*1.05,r*range(-.28,.34),r*range(.3,.56),range(-.68,.68))
    }
    const reach=r+1.1
    for(const dir of [-1,1]){
      const count=dir===1?Math.ceil(range(.5,2.6)+r):Math.round(range(0,1.35)*r)
      let along=(dir===1?1.15:.87)*r
      for(let i=0;i<count;i++){
        const size=range(.12,.26)*Math.min(reach,3)*(1-.49*i/count)
        along+=size*1.7+range(.05,.4)*reach
        const out=range(-1.08,.49)+.37*sin(i+dip*4)
        piece(dir*along,out,size,range(-1.2,1.2),range(-.32,.32))
      }
    }
  }

  // Exact line, quadratic and cubic controls from the lanes in sculpt.mjs.
  // Each pair gives the signed fraction along the bend and a radius in
  // plan pixels. Negative stations use the opposite side of the walk.
  function trail(width,points,ink,sites) {
    for(const [station,r] of sites){
      const t=Math.abs(station)
      let p=points
      while(p.length>4)p=p.slice(2).map((v,i)=>p[i]+(v-p[i])*t)
      const [x,z,u,v]=p
      const a=Math.atan2(v-z,u-x)+(station<0?PI:0)
      spill(x+t*(u-x)-sin(a)*width/2,z+t*(v-z)+cos(a)*width/2,a,r,ink)
    }
  }
  function batch(name) {
    if(!indices.length)return
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new Float32BufferAttribute(colours,3))
    geometry.setIndex(indices)
    stoneNormals(geometry)
    const mesh=new Mesh(geometry,material)
    mesh.name=name
    mesh.userData.solid=false
    mesh.userData.granite=true
    group.add(mesh)
    positions.length=colours.length=indices.length=0
  }

  // West landing to the jasmine turn. Open soil under Kadali carries
  // the same rose seam on either side of the drift of fallen petals.
  trail(11,[479,408,581,383,629,449],rose,[
    [.27,1.3],[-.32,.62],[-.41,2.3],[.49,.75],[.58,2.9],[-.65,1.1],
    [.74,1.72],[.89,2.4],[-.97,.9],
  ])
  trail(11,[629,449,672,500,584,535,676,576],ash,[
    [-.06,2.65],[.13,1.1],[-.23,.87],[.28,2.36],[-.37,1.55],
    [-.49,2.82],[.55,.74],[.68,2.55],[-.76,1.08],[.84,1.73],[-.93,.83],
  ])
  trail(11,[676,576,749,610,805,652],rose,[
    [.04,2.35],[.19,1.1],[-.28,.58],[.36,2.75],[.52,.86],[-.59,1.18],[.68,1.8],
  ])
  spill(546,413,.17,1.74,rose)
  spill(570,435,.62,2.38,rose)
  spill(579,465,1.03,2.94,rose)
  spill(560,458,-.2,1.42,rose)
  spill(600,479,-.54,1.97,ash)
  spill(593,514,2.71,2.31,ash)
  spill(548,536,.94,2.47,ash)
  spill(634,570,.37,2.06,rose)
  batch('Queen’s Garden · jasmine walk granite')

  // The upper walk forks above the cascade. Leave the watercourse
  // and the pavilion terrace bare, with a long shelf around the ridge.
  trail(9,[614,430,645,377,721,400],grey,[
    [-.16,1.2],[-.51,2.41],[.6,1.17],[-.7,.87],[.79,2.12],[-.93,1.62],
  ])
  trail(9,[721,400,802,427,671,438,784,477],grey,[
    [.05,.93],[-.49,1.65],[-.62,1.12],[-.83,2.54],[.9,1.32],
  ])
  trail(9,[784,477,858,514,984,511],ash,[
    [-.03,1.52],[.1,2.28],[-.24,.84],[.34,1.28],[-.43,2.7],[.53,.64],
    [.63,1.01],[.82,1.51],
  ])
  trail(8,[738,425,845,364,935,420],rose,[
    [-.14,2.08],[.21,1.22],[-.31,1.77],[.42,2.54],[-.49,.91],
    [-.58,2.36],[.71,1.44],[-.83,1.9],[.89,.72],
  ])
  trail(8,[935,420,1025,476,1013,504],rose,[
    [.04,2.3],[-.16,1.28],[.27,.66],[.41,2.57],[-.56,1.31],[-.72,1.9],[.81,.71],
  ])
  trail(12,[805,652,855,628,968,651,979,588],ash,[
    [.16,1.47],[.25,.82],[.4,2.66],[.51,1.21],[-.63,.67],
    [.7,1.89],[-.78,1.26],[.87,2.85],[-.95,1.5],
  ])
  trail(12,[979,588,990,525,958,501,1039,512],ash,[
    [.03,.94],[-.15,2.13],[.24,1.3],[-.37,.83],[.44,1.97],[.83,1.84],
  ])
  spill(770,464,.29,2.23,grey)
  spill(839,431,2.99,2.44,rose)
  spill(882,414,-.12,1.46,rose)
  spill(987,602,-.79,1.62,ash)
  batch('Queen’s Garden · ridge and lotus walk granite')

  trail(9,[362,399,301,424,293,470],grey,[
    [.19,1.04],[-.32,2.44],[.46,1.76],[-.59,.83],[.72,3.06],[-.86,1.61],
  ])
  trail(9,[293,470,285,516,254,516],grey,[
    [.03,2.36],[-.22,1.78],[.34,2.6],[-.43,.93],[.6,1.18],
  ])
  trail(9,[355,402,315,350,348,321],grey,[
    [-.18,1.61],[.34,.76],[-.49,2.61],[.61,1.34],
  ])
  batch('Forest paths · weathered stone')
  trail(31,[166,128,196,155,218,184,252,201],grey,[
    [.11,4.1],[-.18,3.5],[.28,5.2],[-.37,2.7],[.54,3.8],[-.63,4.2],
    [.79,2.7],[-.86,3.3],[.97,2.1],
  ])
  batch('Ravine · split stone')

  trail(11,[423,224,568.35,288.6,728.14,272.88],clay,[
    [.04,1.26],[.16,1.72],[.21,.82],[.37,2.01],[-.46,1.42],
    [.54,1.07],[-.65,2.16],[-.77,.66],[-.93,1.33],
  ])
  trail(11,[818.76,269.24,963.4,264.6,1085,251],clay,[
    [.05,1.67],[.19,.78],[.34,1.24],[.49,2.12],[.61,.91],[.79,1.56],[.92,1.19],
  ])
  batch('Palace promenade · worn granite')

  trail(10,[1175,505,1166,554,1189,608,1156,677],ash,[
    [.16,1.6],[-.24,.81],[.41,1.29],[-.52,1.78],[.94,1.01],
  ])
  trail(10,[1156,677,1149,731,1271,733],ash,[
    [-.1,1.74],[-.32,.92],[-.52,2.11],[-.69,1.45],
  ])
  trail(10,[1271,733,1531,735],ash,[
    [-.11,1.04],[-.28,1.4],[.46,.81],[-.71,1.71],[-.92,1.23],
  ])
  batch('Eastern walk · tank approach')

  // Lower, flatter scatter where the village lanes cross worn earth.
  trail(16,[775,745,778,808,856,806,759,882],clay,[
    [.19,1.17],[.29,.74],[.47,1.51],[-.59,.91],[.72,1.13],[-.91,1.61],
  ])
  trail(16,[759,882,707,919,621,936],clay,[
    [.09,.86],[.29,1.44],[-.47,1.35],[.64,.78],[.82,1.16],
  ])
  trail(16,[562,800,684,794,726,843],clay,[
    [-.07,1.42],[.21,1.05],[-.39,1.22],[.51,.62],[-.66,1.55],[.87,.85],
  ])
  trail(16,[819,793,932,828,1005,880],clay,[
    [.12,1.63],[-.25,1.13],[.73,1.41],[.89,.87],
  ])
  trail(16,[798,848,909,813,1049,873],clay,[
    [.12,.92],[.34,1.52],[-.69,1.25],[-.91,1.67],
  ])
  batch('Village roads · ochre chips')
}
