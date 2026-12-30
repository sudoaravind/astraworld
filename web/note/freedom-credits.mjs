import * as T from '../vendor/three.js'
import {lastFlight} from './freedom-release.mjs'
import {ease,offset,pairShot,shot} from './freedom-flight.mjs'

const titles=[
  ['A S T R A   W O R L D','The Third Note'],
  ['I N   F L I G H T','Pip & the golden bird'],
  ['A T   T H E   W I N D O W','The Gardener'],
  ['F O R   T U R N I N G   B A C K','Thank you'],
]
const duration=4.2

// A single transparent leaf in front of the lens. Keep the stage live
// behind it, including falling petals, shadows and the birds' breathing.
function lettering(c) {
  if(typeof document==='undefined')return ()=>{}
  const sheet=document.createElement('canvas')
  sheet.width=1536
  sheet.height=384
  const pen=sheet.getContext('2d')
  const map=new T.CanvasTexture(sheet)
  const paint=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,depthTest:false,toneMapped:false})
  const leaf=new T.Mesh(new T.PlaneGeometry(1,1),paint)
  leaf.name='The Third Note · end titles'
  leaf.renderOrder=500
  c.root.add(leaf)
  let last
  return (index,opacity)=>{
    if(index!==last){
      last=index
      const [credit,name]=titles[index]
      pen.clearRect(0,0,1536,384)
      pen.save()
      pen.translate(768,192)
      pen.scale(1,.27)
      const ink=pen.createRadialGradient(0,0,50,0,0,746)
      ink.addColorStop(0,'rgba(4,20,26,.78)')
      ink.addColorStop(.57,'rgba(5,19,25,.55)')
      ink.addColorStop(1,'rgba(5,19,25,0)')
      pen.fillStyle=ink
      pen.fillRect(-768,-746,1536,1492)
      pen.restore()
      pen.textAlign='center'
      pen.shadowColor='#102530'
      pen.shadowBlur=12
      pen.shadowOffsetY=3
      pen.fillStyle='#ffc563'
      pen.font='600 39px Georgia, serif'
      pen.fillText(credit,768,123,1080)
      pen.fillStyle='#ffedc5'
      pen.font='italic 121px Georgia, serif'
      pen.fillText(name,768,254,1200)
      pen.fillStyle='#f7bb52'
      for(const x of [741,768,795]){
        pen.beginPath()
        pen.ellipse(x,308,x===768?7:4,x===768?12:7,Math.PI/4,0,Math.PI*2)
        pen.fill()
      }
      map.needsUpdate=true
    }
    const {eye,target,fov}=c.shot
    const depth=.45, height=2*depth*Math.tan(fov*Math.PI/360)
    const width=height*Math.min(.98,1.12*c.camera.aspect)
    leaf.position.copy(eye).lerp(target,depth/leaf.position.distanceTo(target))
    leaf.lookAt(eye.x,eye.y,eye.z)
    leaf.translateY((index===0?.314:.213)*height)
    if(index===0 && c.local.perch===c.local.spots.branch)
      leaf.translateX(.343*height*ease((c.camera.aspect-1)/.68))
    leaf.scale.set(width,width/4,1)
    paint.opacity=opacity
  }
}

export function credits(c) {
  const sign=lettering(c)
  const {perch,spots:{branch,window}}=c.local
  const {basket}=c.sites
  return age=>{
    const index=Math.floor(age/duration), t=age/duration-index, k=ease(t)
    c.cinematic=index<titles.length-1
    if(index>=titles.length)return c.next()
    // The feather in the old cradle is the one visible in the prologue.
    // Revisit it before she opens that wing over the inlet.
    switch(index){
      // Leave the type in the sky. At the rose, look past the trunk
      // with the Gardener framed between the two birds.
      case 0:{
        const narrow=ease((1.37-c.camera.aspect)/.74)
        c.shot=perch===window?
          shot(offset(window,-.063,.087,.01),-.349+.031*k+narrow*(.156-.021*k),
            -.052+.033*narrow,-.12+.011*k-.072*narrow,48+13*narrow):
          pairShot(c,offset(branch,-.078,.081,-.018),-.261-.009*k,-.039,.477-.033*k,41)
        break
      }
      case 1:c.shot=perch===window?
        pairShot(c,offset(window,-.061,.057,.01),.081-.157*k,.082-.05*k,.33-.04*k,40):
        pairShot(c,offset(branch,-.095,.061,.01),-.112+.2*k,.066-.04*k,-.43+.07*k,40);break
      case 2:c.shot=shot(offset(basket,.046+.128*k,.15-.04*k,.04+.073*k),-.23+.18*k,.23-.13*k,.64-.39*k,41);break
      case 3:
        c.local.flying=true
        c.shot=lastFlight(c,t)
        break
    }
    sign(index,ease(t*5)*ease((1-t)*5))
  }
}
