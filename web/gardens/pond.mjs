import { BufferGeometry, Float32BufferAttribute, Mesh } from '../vendor/three.js'
import { masonry } from './build.mjs'
import { erodedBank } from './islet.mjs'
import { west, north } from './plan.mjs'

// Landmarks along the waterline, with the number of fans and exposed
// stones at each. Keep the stream mouth and the pavilion's view open.
const banks = [
  [[684,541,2,4], [709,517,3,3], [778,522,2,4], [802,529,1,0],
    [841,531,3,5], [879,534,2,0], [922,546,1,3], [945,565,3,4]],
  [[951,586,1,2], [927,614,2,4], [899,623,1,0], [855,629,2,2],
    [808,619,3,5], [765,601,1,0], [736,586,2,4], [698,573,1,3]],
]

// Short, uneven breaks between the fans and granite. Half-lengths in
// plan pixels, height of the exposed earth in metres.
const slips = [
  [[692,529,7,.39],[727,515,11,.32],[798,528,10,.54],
    [854,531,7,.36],[892,536,12,.48],[934,554,6,.32]],
  [[943,601,8,.43],[915,620,6,.3],[880,629,10,.52],
    [835,627,13,.42],[788,610,8,.34],[717,578,10,.46]],
]

const greens = [
  [0x0d303d,0x116055,0x3d9556,0x9ec949],
  [0x113541,0x14625a,0x39a375,0x98d98a],
  [0x193e3d,0x387638,0x80ad3e,0xd2de5e],
  [0x0b2940,0x10545b,0x228475,0x74bc79],
]

export default function pond(group, material, height) {
  const shallows=masonry(group, material)
  const { face, gradient, brush, finish } = shallows
  const vertices=[], colors=[], indices=[]
  const { sin, cos, PI, atan2 } = Math
  const ground = (x,z) => height(west(x),north(z))
  let seed = 25309
  const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296

  // A frame facing out over the water. Distances across and along the
  // bank use the painted plan, elevations are in metres.
  function frame(x,y,z,angle) {
    const u = cos(angle), v = sin(angle)
    return (out,h,along=0) => [x+out*u-along*v,y+h,z+out*v+along*u]
  }

  // One shared colour and normal per corner, including the wraparound
  // seam. The shoulder stays continuous as it passes under the camera.
  function vertex([u,h,v],ink) {
    vertices.push(west(u),h,north(v))
    colors.push((ink>>16&255)/255,(ink>>8&255)/255,(ink&255)/255)
    return vertices.length/3-1
  }

  // Shape granite in low horizontal layers. A dark water line, a warm
  // split along the grain and an uneven bevel frame the sunlit planes.
  function stone(x,z,a,r,spring=false) {
    const angle=a+random()-.5, at=frame(x,0,z,angle)
    const h=ground(x,z)*.76+r*(.068+.077*random())
    const tilt=.47*random()-.235, phase=random()*2*PI, moss=random()<.47
    const n=12
    const section=[]
    for(let i=0;i<n;i++){
      const b=i*2*PI/n+.08*random()
      const wall=.8+.10*sin(b*3+phase)+.074*cos(b*5+angle)+.11*random()
      const cut=.64+.21*cos(3*b+phase)
      const corner=v=>Math.sign(v)*Math.abs(v)**.71*r*wall
      const p=corner(cos(b))*.71, q=corner(sin(b))
      const roll=tilt*sin(b)+.084*cos(2*b+phase)+.064*random()
      const lichen=moss && sin(b+phase)>.18
      const warm=cos(b+angle-.89)<-.25
      const hip=.38+.06*cos(b*3.1)+.25*roll
      // Low, scoured ledges swell out at the foot of the slab and tuck
      // back under its lip. Keep the western spring's existing profile.
      const spur=.5+.5*cos(2*b+phase)
      const toe=1+.34*spur*spur
      const inset=.89-.15*spur
      const foot=spring?[
        [at(.92*p,-.24,.92*q),0x263135],
        [at(p,.047,q),0x36403a],
        [at(p*.99,.16*h,q*.98),0x5e4946],
        [at(p*.94,h*hip,.97*q),warm?0xb78974:0x795251],
      ]:[
        [at(p,-.78,q),0x12333e],
        [at(toe*p,.11*h,toe*q),0x1c4447],
        [at(.93*toe*p,(.21+.05*roll)*h,.94*toe*q),warm?0xb27551:0x536162],
        [at(inset*p,h*(hip-.04),inset*q),0x332d3b],
      ]
      const shoulder=!spring && lichen && i%3===0 ? 0x547245 : warm?0xcd8661:0x795960
      const row=[
        ...foot,
        [at(p*.93,h*(hip+.059),.96*q),warm?0x98645a:0x51353a],
        [at(p*.9,h*(.71+roll),q*.92),shoulder],
        [at(p*cut,h*(.89+roll),q*cut),lichen?0x73933e:warm?0xffdb91:0xac8776],
        [at(p*cut*.8,h*(.94+.8*roll),q*cut*.81),lichen?0x9ea54d:warm?0xe6ac73:0xc8a483],
        [at(.25*p,h*(.99+roll*.34),.25*q),0xc3a081],
      ]
      section.push(row.map(([pt,ink])=>vertex(pt,ink)))
      if(spring && moss && r>1.6 && i%3===0){
        brush(8,row[6][0],row[4][0],
          [-sin(angle)*.16*r,.042,cos(angle)*.16*r],0x637339,0x999d45,.05)
      }
    }
    const top=vertex(at(.02*r,h,-.03*r),0xc5a686)
    for(let i=0;i<n;i++){
      const p=section[i],q=section[(i+1)%n]
      for(let j=1;j<p.length;j++){
        indices.push(p[j-1],q[j],q[j-1],p[j-1],p[j],q[j])
      }
      indices.push(top,q.at(-1),p.at(-1))
    }
  }
  // A folded paddle with an arching midrib. The two sides roll at
  // different rates and occasional tears open towards the leaf edge.
  function paddle(x,y,z,a,length,lean,paint) {
    const at = frame(x,y,z,a)
    const bend = random()*1.3-.65, roll = random()*.36-.18
    const width = .65+.45*random()
    const sun = sin(a-.89)
    function point(t,w=0) {
      const spread = lean*t**1.6 + .31*t
      const rise = t*(1.92-.25*lean) + (.23+.10*lean)*sin(PI*t)
      const curl=.15*sin(PI*t)*Math.abs(w)+.12*t**5
      return at(length*spread,length*(rise+roll*w-curl),
        length*(bend*t*t+width*w))
    }
    const mid=Array.from({length:13},(_,i)=>point(i/12))
    for(const side of [-1,1]) {
      let edge=point(0,.058*side), rib=point(0,.019*side)
      let color=paint[0], narrow=paint[0], outer=paint[0]
      const lit=side*sun>0
      const waviness=.83+random()*.26, notch=random()<.43
      const split=notch ? 6+Math.floor(random()*3) : -1
      for(let j=1;j<=12;j++) {
        const t=j/12, blade=Math.max(0,(t-.18)/.82)
        const size=.069*(1-t)+waviness*sin(PI*blade)**.68*(.53+t*.71)
        const next=point(t,side*size), line=point(t,side*.06*size)
        // Keep the rolled side cool. Let light skip the torn edge and
        // pick up again at the midrib as the leaf bends away.
        const body=paint[j<3 ? 0 : j<6 || !lit && j<9 ? 1 : 2]
        const rim=lit && j>5 && j!==split ? paint[3] : body
        const light=j>8 && sun*sun>.62 ? 0xe4e887 : paint[j<4?1:j<7?2:3]
        if(j<12){
          gradient([color,outer,rim,body],rib,edge,next,line)
          gradient([narrow,color,body,light],mid[j-1],rib,line,mid[j])
        }else{
          gradient([color,outer,light],rib,edge,mid[j])
          gradient([narrow,color,light],mid[j-1],rib,mid[j])
        }
        edge=j===split ? point(t+.038,side*size*.94) : next
        rib=line; color=body; narrow=light; outer=rim
      }
    }
  }

  function flower(x,y,z,a,size) {
    const at = frame(x,y,z,a)
    const tip = at(size*1.5,size*1.75)
    const bloom = frame(...tip,a+.45*random()-.22)
    let stem
    for(let j=0;j<=6;j++){
      const t=j/6
      const row=Array.from({length:6},(_,i)=>{
        const p=i*PI/3
        return at(size*(.46*t+1.04*t*t)+.087*cos(p),size*1.75*t,.087*sin(p))
      })
      if(stem)for(let i=0;i<6;i++){
        const k=(i+1)%6
        face([0x63833c,0xadc84d,0x739239,0x407246,0x174c40,0x3c6837][i],
          stem[i],stem[k],row[k],row[i])
      }
      stem=row
    }
    // Roll both margins over a raised vein. The outer bract cups the
    // orange fan, which gradually narrows to an indigo tongue.
    function petal(at,shades){
      for(const edge of [-1,1]){
        let centre=at(0,0), rim=centre
        for(let k=1;k<=8;k++){
          const t=k/8, point=at(t,0), next=at(t,edge*sin(PI*t)**.65)
          const low=k<=3?0:1, light=edge>0?2:1
          if(k===1)gradient([shades[0],shades[1],shades[0]],centre,point,next)
          else if(k===8)gradient([shades[2],shades[3],shades[light]],centre,point,rim)
          else gradient([shades[low+1],shades[low+1],shades[light],shades[low]],
            centre,point,next,rim)
          centre=point; rim=next
        }
      }
    }
    petal((t,w)=>bloom(-.26+t*2.05,.08+t*.17-.172*sin(PI*t)+.13*w*w,.27*w),
      [0x55283f,0x9b2647,0xe65746,0xffbb56])
    for(let j=0;j<4;j++){
      const s=j%2-.5, h=.42+.165*sin(PI*j/3)+.058*random()
      petal((t,w)=>bloom(.23+j*.088+(.46*j-.76)*t**1.8+w*.19,
        .063+h*t+.042*sin(PI*t)-.045*w*w,
        s*.49*t+.18*w+.14*sin(PI*t)),
        [0xb22827,0xe84c1d,0xff9726,j===1?0xffed8f:0xffc748])
    }
    petal((t,w)=>bloom(.36+1.37*t,.12+.24*t+.073*sin(PI*t)+.032*w,.14*w),
      [0x342865,0x593897,0x785ee2,0xaca8ff])
  }

  function pocket(x,z,fans,rocks) {
    const a = atan2(ground(x,z-4)-ground(x,z+4),ground(x-4,z)-ground(x+4,z))
    const bank = frame(x,0,z,a)
    const size = .58+.31*random()
    for(let i=0;i<rocks;i++) {
      const side = (i%2 ? 1 : -1)
      const [u,,v] = bank(random()*2.1-.5,0,side*i*2.1)
      stone(u,v,a,(3.2-.52*i)*(.78+random()*.4))
    }
    for(let i=0;i<fans;i++) {
      const [u,,v] = bank(-1.25-1.75*random(),0,i===0 ? 0 : (i===1 ? -1 : 1)*(4.4+random()))
      const y = ground(u,v)-.13
      const s = size*(i===0 ? 1 : .59+.27*random())
      // Low spreading sprays knit the fans into the bank. Side shoots
      // carry the colour down from the higher leaves to the water.
      for(let j=0;j<6;j++) {
        const dir = a+(j-2.5)*.77
        const reach = s*(j%2 ? 3.34 : 2.56)
        const at = frame(u,y,v,dir)
        brush(j%4,at(0,0),at(reach,s*(.39+.19*sin(j*2))),
          [-sin(dir)*s*1.87,.09,cos(dir)*s*1.87],0x123f39,j%2 ? 0x83af45 : 0x4a9953,s*.31)
      }
      for(let j=0;j<8;j++) {
        const angle = a+(j%2 ? 1 : -1)*(.1+random()*1.83)
        const paint = greens[Math.floor(random()*greens.length)]
        paddle(u,y,v,angle,s*(.77+.45*random()),1.06+j*.54,paint)
      }
      if((i===0 && random()<.66) || random()<.14) {
        flower(u,y,v,a-.93+random()*1.86,s)
      }
    }
  }

  // Low ledges, each with one broad granite face catching the sky.
  for(const [u,v,r] of [
    [902,622,6],[909,622,3],[896,621,4],[890,621,2.5],[901,617,1.7],
    [766,600,4.7],[771,601,3],[764,597,2.6],[758,598,2.9],
    [837,531,5.4],[831,531,3.2],[840,534,2],[822,530,1.7],
  ])stone(u,v,.9,r)
  for(const [u,v,r] of [
    [297,533,5.9],[302,534,4.2],[293,532,3.4],[301,537,2],[288,532,1.5],
  ])stone(u,v,.9,r,true)
  for(const [i,pockets] of banks.entries()) {
    for(const site of pockets)pocket(...site)
    for(const site of slips[i])erodedBank(shallows,ground,...site)
    finish(i ? 'Lotus pond · southern shallows' : 'Lotus pond · northern shallows',false)
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const ledges=new Mesh(geometry,material)
  ledges.name='Pool margins · split granite'
  ledges.userData.solid=false
  ledges.userData.granite=true
  group.add(ledges)
}
