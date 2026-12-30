import * as T from '../vendor/three.js'
import {coat} from '../wildlife/paint.mjs'
import {plumage} from './plumage.mjs'

const {sin,cos,PI,abs,max}=Math
const {smoothstep}=T.MathUtils

// In the glTF, Closed folds both wings at once. Split the offsets at
// the centre line so one shoulder can lift while the far wing stays
// tucked. Keep the adult's rest surface and the seam weights intact.
function pinFeathers(geometry){
  const g=geometry.clone()
  const {position}=g.attributes
  // The longest filaments of his crest are still coming in. Preserve
  // the finer tips and glints together, across the two material seams.
  for(let i=0;i<position.count;i++){
    const h=position.getY(i)
    if(h>.024){
      const k=smoothstep(h,.024,.033)
      position.setY(i,h-.00391*k)
      position.setZ(i,position.getZ(i)+.00137*k)
    }
  }
  // The two wind targets can be reused at rest. Keep the two halves
  // of Closed independent, including their normals, on the same skin.
  for(const [whole,left] of Object.values(g.morphAttributes)){
    for(let i=0;i<position.count;i++){
      if(position.getX(i)<0){
        left.setXYZ(i,whole.getX(i),whole.getY(i),whole.getZ(i))
        whole.setXYZ(i,0,0,0)
      }else left.setXYZ(i,0,0,0)
    }
  }
  return g
}

// Short, loose natal down grows out of the existing crown and breast.
// Stay inside the rigid part of each weight field so even the finest
// filaments move with the same skull and chest as the grown feathers.
function natalDown(mesh){
  const crown=mesh.material.name==='Crown'
  const source=new T.Mesh(mesh.geometry)
  const frame=new T.Group()
  frame.add(source)
  const tuft=coat(source,crown?6840:4590,.00173,.000183,(p,n)=>{
    if(crown){
      if(p.y<.0197||p.y>.0274||p.z<.0036||n.y<-.11)return null
      return [.32*n.x,-.19,-1,.62+.38*smoothstep(p.y,.0197,.024)]
    }
    if(p.z<.001||n.z<-.17)return null
    return [.33*n.x,-1,-.47]
  },.394)
  const g=tuft.geometry, count=g.attributes.position.count
  const joints=new Uint8Array(count*4),weights=new Uint8Array(count*4)
  const bone=mesh.skeleton.bones.findIndex(b=>b.name===(crown?'Skull':'Chest'))
  for(let i=0;i<count;i++){
    joints[i*4]=bone
    weights[i*4]=255
  }
  g.setAttribute('skinIndex',new T.BufferAttribute(joints,4))
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true))
  const down=mesh.clone(false)
  down.name='Pip · '+(crown?'crown':'breast')+' down'
  down.geometry=g
  mesh.parent.add(down)
  return g
}

// Copy Pip's armature, down to the beak hinge. Both ages wear the same
// crest, eye rings, feather pattern and live palette. Only the skeleton,
// stance and a partial fold for the injured shoulder belong to the chick.
function chick(parent,{player,clip}){
  const copies=new Map(),skins=new Map()
  function copy(node){
    const unit=node.clone(false)
    copies.set(node,unit)
    for(const child of node.children)copy(child)
    if(node.parent!==player)copies.get(node.parent).add(unit)
    return unit
  }
  const young=copy(player.children[0])
  const part=name=>young.getObjectByName(name)
  const shoulder=part('Humerus_L'),wrist=part('Wrist_L')
  const head=part('Eye_L').parent,skull=part('Skull')
  const tail=part('Rectrix_05').parent
  const lower=part('Lower_bill'),point=part('Bill_point')
  const eyes=[part('Eye_L'),part('Eye_R')]
  const wing=[]
  for(const [node,unit] of copies){
    if(!node.isSkinnedMesh)continue
    const source=node.skeleton
    if(!skins.has(source)){
      const skin=source.clone()
      skin.bones=source.bones.map(b=>copies.get(b))
      skins.set(source,skin)
    }
    unit.skeleton=skins.get(source)
    const g=unit.geometry
    if(g.morphAttributes.position[0].array.some(x=>x!==0))
      wing.push(unit)
  }
  const mixer=new T.AnimationMixer(young)
  mixer.clipAction(clip).play()
  mixer.setTime(207/60)
  for(const node of copies.values())if(node.isSkinnedMesh){
    node.morphTargetInfluences.fill(0)
    node.morphTargetInfluences[node.morphTargetDictionary.Closed]=1
  }
  for(const mesh of wing)mesh.geometry=pinFeathers(mesh.geometry)
  const tufts=[...copies.values()].filter(o=>o.isSkinnedMesh&&['Crown','Breast'].includes(o.material.name)).map(natalDown)
  const folded=shoulder.quaternion.clone(),tucked=wrist.quaternion.clone()
  young.name='Pip · fledgling'
  young.scale.setScalar(.903)
  young.rotation.set(.321,0,0)
  young.position.set(0,.0229,0)
  tail.scale.set(.88,.87,.518)
  tail.rotation.x=.41
  head.scale.setScalar(1.057)
  skull.scale.copy(head.scale)
  point.parent.scale.set(1,1,.859)
  for(const eye of eyes)eye.scale.set(1.032,1,1.077)
  for(const i of [-1,1])part('06___Tarsus_'+i).rotation.x=.51
  part('Red_leaf_twig').visible=part('Binding_grass').visible=false
  parent.add(young)

  function pose({time,found,peep,awake,blink,sip,strain,raise,lift,up,chirp}){
    const breath=sin(time*6.52)
    const comfort=smoothstep(awake,.14,.95)
    const change=found?.78*peep+.22*up:comfort
    const close=max(blink,1-comfort,smoothstep(time%4.15,2.43,2.51)-smoothstep(time%4.15,2.63,2.742))
    for(const eye of eyes)eye.scale.y=(1.024+.067*change)*(1-.958*close)
    for(const mesh of wing)mesh.morphTargetInfluences[1]=found?0:1
    if(found){
      shoulder.rotation.set(.32-.13*raise,-.246+.218*strain+.568*raise-.084*up+.017*sin(time*24),.25,'ZYX')
      wrist.rotation.set(-.049,-.051+.152*strain+.041*raise,.038,'ZYX')
    }else{
      shoulder.quaternion.copy(folded)
      wrist.quaternion.copy(tucked)
    }
    const tilt=found?.236-.289*change:.429-.413*comfort-.131*lift+.23*sip
    const glance=found?-.367+.291*change-.092*up:-.228+.245*comfort+.141*lift
    head.rotation.set(tilt+.031*breath-.09*chirp,glance+.057*sin(time*1.8),
      .071*sin(time*2.11)+.139*(1-change)-.104*sip,'YXZ')
    const q=head.quaternion
    skull.quaternion.set(q.x,-q.z,q.y,q.w)
    lower.rotation.x=.184*chirp+.084*sip
  }
  function dispose(){
    young.removeFromParent()
    for(const part of wing)part.geometry.dispose()
    for(const g of tufts)g.dispose()
    for(const s of skins.values())s.dispose()
  }
  return {pose,point,dispose}
}

export function makeFledgling(parent,sunbird){
  const group=new T.Group(),down=new T.Group()
  parent.add(group)
  group.add(down)
  const {patch,finish}=plumage()
  const tau=2*PI
  // Cotton rests in the actual basket. Embroidered edges and a narrow
  // shadow mark the hollow that is still there when the chick grows up.
  patch(128,29,(u,v,i,j)=>{
    const a=tau*u,fold=.72*sin(11*a+3*v)+.31*cos(19*a+v)
    const r=99*v+3*fold*v
    const y=-5+16*sin(PI*v)**2+5*v*fold+4*v*sin(4*a)
    return [r*1.22*cos(a),y,r*sin(a),j===17||j===21?0xffc65f:j<21?0xffe1ae:0x973525,
      (.54+.25*fold)*(.16+smoothstep(v,.046,.38))]
  })
  const silk=finish(group,'Scarf · saffron stitching')

  const baby=sunbird&&chick(down,sunbird)
  function tip(out){
    if(!baby)return out.set(.003,.036,.032)
    // Work locally. Composing through the world origin can lose a
    // fraction of a millimetre at the edge of a nectar bead.
    out.set(0,0,0)
    for(let o=baby.point;o!==group;o=o.parent){
      o.updateMatrix()
      out.applyMatrix4(o.matrix)
    }
    return out
  }
  return {group,down,silk,pose:params=>baby?.pose(params),tip,dispose:()=>baby?.dispose()}
}
