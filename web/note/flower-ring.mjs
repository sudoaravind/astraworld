import * as T from '../vendor/three.js'

const {PI,cos,sin,pow}=Math
const ink=[0xffcb47,0xf35326,0xff9132,0xfff0a1,0xff754c,0xffd858]

// A folded lip and a narrow throat give the petals an edge even when
// the player passes within a wing's breadth. Tints run from throat to tip.
export function petal(){
  const geo=new T.BufferGeometry()
  const xyz=[],colors=[],index=[]
  for(let j=0;j<=7;j++)for(let i=0;i<=4;i++){
    const t=j/7,u=i*.5-1
    const y=u*pow(sin(t*2.931),.64)*(.61+.56*t)
    xyz.push(t*2-1-.086*t*t*cos(7*u),y,.29*y*y+.25*t*t+.093*sin(7*u)*t)
    const k=.347+.667*t+.182*u*u
    colors.push(k+.184,k,k*.816)
    const a=j*5+i
    if(i&&j)index.push(a-6,a-5,a,a-6,a,a-1)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(index)
  return geo
}

// Draw the line of a thermal in blossom. The dense inner curl marks the
// scoring plane. Looser petals tumble past it and carry on down the inlet.
export function garland(radius,finish){
  const root=new T.Group(),n=finish?103:86
  const petals=new T.InstancedMesh(petal(),new T.MeshBasicMaterial({
    vertexColors:true,toneMapped:false,side:T.DoubleSide,
  }),n*3)
  const at=new T.Object3D()
  for(let j=0;j<petals.count;j++){
    const color=finish&&j%8<4?3:(j+Math.floor(j*.311))%ink.length
    petals.setColorAt(j,new T.Color(ink[color]))
  }
  petals.frustumCulled=false
  root.add(petals)
  function fly(time,loose=0,photo=false){
    const t=time*.62
    for(let j=0;j<petals.count;j++){
      const i=j%n,layer=Math.floor(j/n)
      const angle=2*PI*(i+.29*layer)/n+t*(.73+.256*layer)
      const a=sin(13.14*j+2.63*t),b=cos(3.47*j+1.93*t)
      const width=layer===0?.043:layer===1?.032:.021
      const flick=sin(4*angle+2*t+layer*.54)
      const flutter=1+.21*a+.092*b
      const radiusScale=1+.015*flick+.41*loose+.013*a+
        (layer===0?0:layer===1?.046*b:.134*flick+.096*b)
      const depth=.023*a+.082*layer*sin(2*angle+t+layer)+loose*.37*b
      at.position.set(radius*radiusScale*cos(angle),radius*radiusScale*sin(angle),radius*depth)
      at.rotation.set(a+loose*5,layer*.64*b+.13*a,angle+PI*.5+layer*.14+.38*b,'ZXY')
      const scale=radius*width*flutter*(1-loose*.687)
      // In the finish insert the lens rides between two flowers on the
      // near edge. Let the far bank of petals establish the crossing.
      const w=photo?T.MathUtils.smoothstep(-at.position.x,-.27,.137):1
      at.scale.set(scale*1.58,scale*(.86+.173*a),scale).multiplyScalar(w)
      at.updateMatrix()
      petals.setMatrixAt(j,at.matrix)
    }
    petals.instanceMatrix.needsUpdate=true
  }
  fly(0)
  return {root,petals,fly}
}
