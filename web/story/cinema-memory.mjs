import * as T from '../vendor/three.js'

const { sin, cos, PI } = Math
const { smoothstep } = T.MathUtils

// A few centimetres of down and silk, seen right up close. Paint the large
// planes in cool shadow, with a narrow warm edge on the window side.
function nestling() {
  const material = new T.MeshBasicMaterial({vertexColors:true, toneMapped:false, side:T.DoubleSide})
  const parts = []
  const normal = new T.Vector3(), light = new T.Vector3(-.53,.79,.33).normalize()
  function stroke(geometry, low, high) {
    const {position, normal:n} = geometry.attributes
    const colors = [], a = new T.Color(low), b = new T.Color(high), paint = new T.Color()
    for (let i = 0; i < position.count; i++) {
      normal.fromBufferAttribute(n,i)
      const wash = .05*sin(310*position.getX(i)+90*position.getZ(i))
      paint.lerpColors(a,b,smoothstep(normal.dot(light)+wash,-.7,1))
      colors.push(paint.r,paint.g,paint.b)
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    parts.push(geometry)
  }
  function dab(x,y,z,rx,ry,rz,low,high,pitch=0,roll=0) {
    stroke(new T.SphereGeometry(1,18,12).scale(rx,ry,rz)
      .rotateX(pitch).rotateZ(roll).translate(x,y,z),low,high)
  }
  function finish(parent) {
    const mesh = new T.Mesh(T.mergeGeometries(parts),material)
    parent.add(mesh)
    parts.length = 0
    return mesh
  }

  const nest = new T.Group(), down = new T.Group(), head = new T.Group()
  nest.add(down)
  down.add(head)
  // A gathered fold of cotton with two lines of saffron couching.
  const silk = new T.PlaneGeometry(1,1,96,18)
  const {position} = silk.attributes
  const colors = [], shade = new T.Color(0x202f44), dye = new T.Color(), paint = new T.Color()
  for (let i=0; i<position.count; i++) {
    const a = 2*PI*(i%97)/96, j = Math.floor(i/97), v = j/18
    const pleat = sin(9*a+4*v)+.5*sin(17*a+2*v)
    const r = .003 + .091*v + .004*pleat*v
    const crest = sin(PI*v)**2
    position.setXYZ(i,1.2*r*cos(a),.018*crest+.005*pleat*v+.007*sin(3*a)*v-.006,r*sin(a))
    dye.set(j===11 || j===13 ? 0xffc668 : j<11 ? 0xffe2aa : 0xc54a37)
    paint.lerpColors(shade,dye,(.2+.69*crest+.08*pleat)*(.86-.14*cos(a)))
    colors.push(paint.r,paint.g,paint.b)
  }
  silk.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  nest.add(new T.Mesh(silk,material))

  // The adult's copper mantle and turquoise crown are just coming in.
  dab(0,.022,-.009,.029,.024,.037,0x76403f,0xffc06e,-.2)
  dab(0,.027,.009,.023,.021,.022,0xce703c,0xffefbd)
  for (const s of [-1,1]) {
    dab(.022*s,.027,-.015,.011,.015,.027,0x553043,0xe87441,-.36,.22*s)
    for (let i=0;i<5;i++) {
      dab(.029*s,.018+i*.003,-.021-i*.002,.003,.004,.018,0x1a3541,0x5d9d87,-.27-i*.09,.08*s)
      dab(.018*s,.032-i*.003,.013,.006,.002,.009,0xdd874a,0xffe6a1,-.45,-s*.23)
    }
  }
  finish(down)
  dab(0,.004,0,.025,.023,.024,0x16323f,0x40988a)
  dab(0,-.002,.008,.024,.016,.019,0x944839,0xffda8a)
  for (const s of [-1,1]) {
    dab(.019*s,.005,.01,.007,.008,.014,0x212330,0x374c56,.18)
    dab(.021*s,.013,.008,.003,.002,.013,0xc7713c,0xffe6a5,.12,.26*s)
    for(let i=0;i<4;i++) {
      dab(.021*s,-.002-.002*i,.007,.003,.0014,.009,0xc36942,0xffdf94,.14*i)
    }
  }
  for(let i=-2;i<=2;i++) {
    dab(i*.005,.024,-.008,.003,.004,.014,0x205159,0x94cc9c,.44+i*.08,i*.18)
  }
  stroke(new T.ConeGeometry(.007,.023,12).scale(1,1,.61)
    .rotateX(1.49).translate(0,.002,.033),0x1a1a30,0x795345)
  dab(0,-.001,.026,.009,.002,.009,0xad4e33,0xffc755)
  finish(head)
  const eyes = [-1,1].map(s=>{
    dab(0,0,0,.0049,.0057,.0055,0x0e1121,0x342531)
    dab(.0027*s,.002,.003,.0016,.0016,.0016,0xffcf85,0xfffbe8)
    const eye = finish(head)
    eye.position.set(s*.0218,.006,.015)
    return eye
  })
  function pose(t) {
    const lift = smoothstep(t,.45,1.6)
    const peep = smoothstep(t,3.9,4.45)-smoothstep(t,4.8,5.6)
    down.position.y = .001*sin(t*5) + .004*lift
    head.position.set(0,.044+.004*lift+.003*peep,.012)
    head.rotation.set(.26-.63*lift-.24*peep,-.32+.59*lift,.14*sin(2*t)-.17*peep)
    const blink = smoothstep(t,1.82,1.9)-smoothstep(t,1.97,2.08)
      +smoothstep(t,4.76,4.85)-smoothstep(t,4.89,5.01)
    for(const eye of eyes)eye.scale.y = .05+.95*smoothstep(t,.63,1.2)*(1-blink)
  }
  return {nest,pose}
}

export function makeMemory(scene, mullai) {
  const {nest,pose} = nestling()
  const group = new T.Group()
  group.visible = false
  group.name = 'A window in the rain'
  scene.add(group)
  group.add(nest)
  // A separate instance shares the painted meshes. The actual gardener can
  // be anywhere, including walking to the inlet on the frame we cut back.
  const gardener = mullai?.clone()
  const head = gardener?.getObjectByName('Head')
  if(gardener) {
    gardener.visible = true
    group.add(gardener)
  }
  function update(t, origin) {
    group.visible = true
    group.position.copy(origin)
    pose(t)
    if(gardener) {
      gardener.position.set(.21,-1.14,.68)
      gardener.rotation.set(.11+.035*sin(t*1.5),Math.PI+.31,0,'YXZ')
      if (head) head.rotation.set(.27+.048*sin(t*2.6),.09,.082,'YXZ')
    }
  }
  return {group, update}
}
