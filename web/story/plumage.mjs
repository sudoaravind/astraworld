import * as T from '../vendor/three.js'

// The nectar bill in Sunbird.glb is a tube with 28 samples around each
// section. Split along the painted black commissure, leaving both glints
// and the nostrils on the upper bill. Close the two newly exposed surfaces.
function mandible(head) {
  const bill = head.children.find(part => part.name.startsWith('Bill_'))
  const shell = bill.children.find(part => part.material.name === 'Lacquer')
  const {index, attributes:{position}} = shell.geometry
  const upper = [], lower = []
  const below = i => i % 28 > 8 && i % 28 < 20
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i+1), c = index.getX(i+2)
    const half = below(a) || below(b) || below(c) ? lower : upper
    half.push(a,b,c)
  }
  for (let i = 8; i+28 < position.count; i += 28) {
    upper.push(i,i+12,i+28, i+28,i+12,i+40)
    lower.push(i,i+28,i+12, i+28,i+40,i+12)
  }
  const centre = row => new T.Vector3().fromBufferAttribute(position,28*row+8)
    .lerp(new T.Vector3().fromBufferAttribute(position,28*row+20),.5)
  const hinge = centre(0)
  const jaw = new T.Mesh(shell.geometry.clone(), shell.material)
  jaw.name = 'Lower_bill'
  jaw.position.copy(hinge)
  jaw.geometry.setIndex(lower)
  jaw.geometry.translate(-hinge.x,-hinge.y,-hinge.z)
  shell.geometry.setIndex(upper)
  bill.add(jaw)

  const grip = new T.Group()
  grip.name = 'Bill_grip'
  grip.position.copy(centre(20)).sub(hinge).applyAxisAngle(new T.Vector3(1,0,0),.06).add(hinge)
  const point = new T.Group()
  point.name = 'Bill_point'
  point.position.copy(centre(30)).sub(hinge).applyAxisAngle(new T.Vector3(1,0,0),.06).add(hinge)
  bill.add(grip, point)
  return {jaw, grip}
}

// Coordinates are in the bird's local units (1.25 cm). Both bundles are
// made from tapered strokes, batched into one draw each with baked shading.
function bundle(name, draw, displayPaint) {
  const points = [], colors = [], indices = []
  const pigment = new T.Color()
  function point(x,y,z,hex,light=1) {
    points.push(x,y,z)
    pigment.setHex(hex).multiplyScalar(light).toArray(colors, colors.length)
  }
  function join(width, wrap = false) {
    const a = points.length/3 - 2*width
    for (let i=0; i<width-(wrap ? 0 : 1); i++) {
      const l = a+i, r = a+(i+1)%width
      indices.push(l,r,l+width, r,r+width,l+width)
    }
  }
  function stroke(path, paint) {
    const up = new T.Vector3(0,0,1)
    const axis = new T.Vector3(), side = new T.Vector3(), normal = new T.Vector3()
    for (let i=0; i<path.length; i++) {
      const [x,y,z,r] = path[i]
      axis.fromArray(path[Math.min(i+1,path.length-1)]).sub(side.fromArray(path[Math.max(0,i-1)])).normalize()
      side.crossVectors(up,axis).normalize()
      normal.crossVectors(axis,side)
      for (let j=0; j<8; j++) {
        const a = j*Math.PI/4, u = Math.cos(a)*r, v = Math.sin(a)*r
        point(x+side.x*u+normal.x*v,y+side.y*u+normal.y*v,z+normal.z*v,paint[j],1+.09*Math.sin(4*i+j))
      }
      if (i) join(8,true)
    }
  }
  draw(stroke,point,join)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  const paint = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  paint.onBeforeCompile = displayPaint
  const item = new T.Mesh(geometry,paint)
  item.name = name
  item.visible = false
  return item
}

function twig(stroke,point,join) {
  const bark = [0xffce7c,0xbd723d,0x984b36,0x642e2c,0x48202b,0x692e28,0xad5330,0xe79242]
  const gold = [0xffeda4,0xffb743,0xf46a2e,0xa43426,0xbc3125,0xfb6724,0xffaf32,0xffe68b]
  stroke([[-4.16,.17,-.39,.006],[-4.1,.16,-.38,.06],[-3.64,.08,-.32,.076],
    [-2.7,.27,-.16,.092],[-1.12,-.08,.03,.073],[-.35,0,0,.052],[0,0,0,.047],
    [.44,0,0,.052],[1.4,.16,-.1,.068],[2.24,.08,-.19,.073],[2.72,.24,-.25,.05],
    [3.63,.11,-.36,.034],[4.16,.27,-.48,.005]],bark)
  stroke([[1.97,.1,-.17,.058],[2.34,.34,-.26,.059],[2.57,.79,-.34,.043],
    [2.97,.99,-.48,.021],[3.23,1.14,-.51,.004]],bark)
  stroke([[-2.67,.23,-.16,.053],[-2.91,.51,-.31,.047],[-3.54,.87,-.51,.008]],bark)
  stroke([[-3.7,.094,-.31,.05],[-3.91,-.16,-.36,.022],[-4.1,-.19,-.42,.003]],bark)
  // A single curved leaf. Fold the two lobes away from a gold midrib.
  const wash = [0xffad45,0xe92a24,0xff5123,0xf43d23,0xffd467,0xb6142b,0x94152f,0xe92a24,0xff792a]
  function leaf(t,u) {
    const arch = Math.sin(Math.PI*t), v = u*.64*arch**.77*(1.28-.61*t)
    return [2.81+2.15*t-.47*v, .92+1.25*t+.23*arch+.89*v,
      -.42-.99*t+.10*arch+.39*v+.18*Math.abs(v)]
  }
  for (let i=0; i<=24; i++) {
    for (let j=0; j<=8; j++) {
      const u = [-1,-.94,-.52,-.035,0,.04,.49,.94,1][j]
      point(...leaf(i/24,u),wash[j],
        (.78+.31*i/24+.16*Math.sin(i*1.3+j*.52))*(i%4===1 && j<4 ? 1.24 : 1))
    }
    if (i) join(9)
  }
  stroke([[2.6,.8,-.34,.029],[...leaf(0,0),.032],[...leaf(.21,0),.016]],gold)
  for (let i=1; i<=5; i++) for (const side of [-1,1]) {
    const t = i/8 + side*.014
    stroke([[...leaf(t,0),.018],[...leaf(t+.067,side*.52),.013],[...leaf(t+.153,side*.88),.002]],gold)
  }
}

function grass(stroke,point,join) {
  const stalk = [0xffefa1,0xe9b53c,0x948532,0x526132,0x365540,0x717536,0xd7bd49,0xffed8e]
  const seeds = [0xfff7ba,0xffd565,0xfa9546,0xcf6027,0x783424,0xda7832,0xffcd5e,0xffe787]
  for (let k=-2; k<=2; k++) {
    const length = 4.18 + .29*k
    const paint = k%2 ? [0xacc943,0xd6e84e,0xf8ef8a,0x8daa32,0x397344]
      : [0xfeac2c,0xfadd55,0xfff59e,0xd6a13a,0x82692c]
    for (let i=-24; i<=24; i++) {
      const t = i/24, s = Math.abs(t)
      const rise = t*t*(1.74+.84*k*Math.sign(t))*(1.49-s)
      for (let j=0; j<5; j++) {
        const u = (j-2)*.5, v = u*(.017+.12*Math.sin(Math.PI*s))*(1-s**5)
        point(t*length, rise+.013*k+v*Math.cos(3*t+k), -.64*t*t+.019*k+v*Math.sin(3*t+k)+.018*Math.abs(u),
          paint[j],.84+.16*Math.sin(1.7*i+k))
      }
      if (i>-24) join(5)
    }
  }
  for (const sign of [-1,1]) {
    stroke([[0,0,0,.025],[sign*1.46,.22,-.1,.033],[sign*2.7,1.13,-.35,.026],
      [sign*3.81,1.37,-.63,.005]],stalk)
    for (let j=0; j<10; j++) {
      const x = sign*(2.71+j*.108), y = 1.13+j*.024, z = -.35-j*.027
      const offset = j%2 ? .16 : -.061
      stroke([[x,y,z,.015],[x+.106*sign,y+offset*.66,z-.03,.069-j*.003],
        [x+.245*sign,y+offset,z-.06,.002]],seeds)
    }
  }
}

export function rigBill(head, displayPaint) {
  const {jaw,grip} = mandible(head)
  const branch = bundle('Red_leaf_twig',twig,displayPaint)
  const blades = bundle('Binding_grass',grass,displayPaint)
  grip.add(branch,blades)
  const {smoothstep} = T.MathUtils
  const note = (age,length) => smoothstep(age,0,.04)*(1-smoothstep(age,length-.069,length))
  return (carry,age,time,speech=0) => {
    branch.visible = carry === 'twig'
    blades.visible = carry === 'grass'
    grip.rotation.set(.51+.08*Math.sin(9*time), .07, .106+.039*Math.sin(6*time),'XYZ')
    // Match the three attacks and the held last note in Pip's whistle.
    const open = .81*note(age,.14) + .94*note(age-.165,.177) + note(age-.382,.278)
    jaw.rotation.x = carry ? .12 : Math.max(.31*open,.24*speech)
    const lift = smoothstep(age,0,.107)*(1-smoothstep(age,.56,.81))
    return Math.max(.65*lift + .35*open,.14*speech)
  }
}
