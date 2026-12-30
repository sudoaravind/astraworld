import * as T from '../vendor/three.js'

const {sin,cos,PI,atan2,hypot,min,max,sqrt,exp}=Math
const {lerp,clamp,smoothstep}=T.MathUtils
const vector=(...a)=>new T.Vector3(...a)
const matrix=()=>new T.Matrix4()
const rotation=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const angle=(a,b)=>new T.Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize())
const ease=(from,to,rate,dt)=>lerp(from,to,1-exp(-rate*dt))

function align(mat,pivot,point,q){
  mat.makeRotationFromQuaternion(q)
  const delta=pivot.clone().applyQuaternion(q).negate().add(point)
  return mat.setPosition(delta)
}
function about(mat,pivot,q){return align(mat,pivot,pivot,q)}

function handFrame(forward,normal){
  const across=normal.clone().cross(forward).normalize()
  const up=forward.clone().cross(across).normalize()
  return new T.Quaternion().setFromRotationMatrix(matrix().makeBasis(across,up,forward))
}

// Wrist-to-knuckle axes and palm normals measured separately from the
// open and mirrored hands. The left wrist starts in the basket pose.
const handsAtRest=[
  [vector(.180912,-.858845,.479224),vector(.976163,.097399,-.193958)],
  [vector(-.272299,-.838416,.472135),vector(-.349753,-.37087,-.860307)],
].map(([f,n])=>handFrame(f.normalize(),n).invert())

function marker(root,name,scale=1){
  const mark=new T.Group()
  mark.name=name
  mark.scale.setScalar(scale)
  root.add(mark)
  return mark
}

// Keep one elbow pole and two bone lengths per arm. The wrist target can
// be a prop in the world, a point on the body or a free movement.
function arm(root,points,i,bones,curl){
  const [S,E,W,F]=points.map(a=>vector(...a))
  const upper=E.clone().sub(S),fore=W.clone().sub(E),finger=F.clone().sub(W)
  const a=upper.length(),b=fore.length(),limit=a+b-.0005
  const side=i?1:-1,base=2+3*i
  const bend=marker(root,i?'Left elbow':'Right elbow')
  const wrist=marker(root,'Wrist',.001),tip=marker(root,i?'Left fingers':'Right fingers')
  // Centres inside the two closed fists in the portrait's bind space.
  const grasp=i?vector(.29,.797,.134):vector(-.2547,.8466,.2138)
  const knuckle=marker(root,i?'Left grip':'Right grip')
  const support=marker(root,i?'Left palm':'Right palm')
  const pinch=marker(root,i?'Left pinch':'Right pinch')
  const jointAt=(x,y,z)=>vector(x,y,z).applyQuaternion(handsAtRest[i].clone().invert()).add(W)
  const fingerPad=jointAt(side*.019,.039,.096)
  const palmCentre=jointAt(0,.024,.097)
  const down=vector(0,-1,0)
  const destination=vector(),axis=vector(),pole=vector(),elbow=vector(),at=vector()
  const q=new T.Quaternion()
  let set=false
  return (frame,amount,swing,hold)=>{
    const {time:t,action,dt,blocking}=frame
    const hand=blocking?.hands?.[i],cycle=sin(t*3.1)
    const wave=sin(5.13*t),breath=sin(2.19*t+side)
    const shoulder=S.clone().applyMatrix4(bones[0])
    const rest=vector(side*(.277+.004*breath),.88+.008*breath,.058)
    let twist=0
    const d=vector(-.1*side,-1,.18)
    const point=rest.clone()
    if(hold){
      point.copy(W)
      d.copy(finger)
    }else if(action==='walk'){
      point.set(.296*side,.891+.024*Math.abs(swing),.091-.129*side*swing)
      d.z-=.21*side*swing
    }else if(action==='row'){
      const q=rotation(-.11*cycle,-.27*cycle,.096+.16*cos(t*3.1))
      point.set(...(i?[.045,-.02,0]:[-.194,.33,-.05])).applyQuaternion(q)
        .add(vector(-.16+.027*cycle,.98-.04*cycle,.32+.151*cycle))
      d.set(i?-.85:.28,i?-.28:.1,.9)
      point.addScaledVector(d.normalize(),-.073)
    }else if(action==='kneel'||action==='work'){
      point.set(side*.18,1.005+.029*breath,.29+.032*sin(t*1.25))
      d.set(-side*.32,-.85,.39)
    }else if(action==='steady'||action==='open'){
      point.set(side*.181,1.217+.04*side+.034*breath,.396)
      d.set(-side*.27,.19,1)
    }else if(i===0){
      if(action==='wave'){
        point.set(-.37+.049*wave,1.418+.021*breath,.196)
        d.set(.31*wave,1,.17)
        twist=-.64
      }else if(action==='point'){
        point.set(-.199,1.326+.037*breath,.399)
        d.set(.09,.27,.96)
      }else if(action==='whistle'){
        point.set(-.155,1.32,.232)
        d.set(.62,.7,-.4)
        twist=.29
      }else if(action==='heart'){
        point.set(-.117,1.148,.173)
        d.set(.69,.56,-.21)
      }else if(action==='hesitate'){
        point.set(-.179,1.018,.225)
        d.set(.61,-.57,.33)
      }else if(action==='reach'||action==='offer'){
        point.set(-.153,1.13,.375)
        d.set(.26,.071,.968)
        twist=1.07
      }
    }
    const axisHand=d.clone().normalize()
    const target=rest.lerp(point,amount).applyMatrix4(bones[0])
    const palm=down.clone().lerp(axisHand,amount).transformDirection(bones[0])
    const close=hold?1:hand?.curl!=null?hand.curl*hand.weight:action==='walk'?.31:0
    curl[i]=set?ease(curl[i],close,hand?37:15,dt):close
    let prop
    if(hand){
      const world=root.worldToLocal(vector().copy(hand.mark))
      const normal=vector(0,sin(hand.tilt??0),cos(hand.tilt??0))
      const reach=hand.tip?finger.length():.077
      const palmAim=world.clone().addScaledVector(normal,-reach)
      if(hand.shaft){
        // The axis across the closed fingers follows the moving handle.
        // Estimate the forearm direction with the same elbow pole as the
        // final two-bone solve, then put the wrist behind the contact.
        const across=root.worldToLocal(vector().copy(hand.shaft)).sub(world).normalize()
        const contact=(hand.pinch?fingerPad:grasp).clone().sub(W)
        for(let j=0;j<3;j++){
          const line=at.subVectors(palmAim,shoulder)
          const span=clamp(line.length(),.064,limit)
          line.normalize()
          pole.set(side*.52,hand?.pole??-.85,-.78)
          pole.addScaledVector(line,-line.dot(pole)).normalize()
          const along=(span*span+a*a-b*b)/(2*span)
          elbow.copy(shoulder).addScaledVector(line,along).addScaledVector(pole,sqrt(max(0,a*a-along*along)))
          const forward=palmAim.clone().sub(elbow).normalize()
          forward.addScaledVector(across,-.89*forward.dot(across))
          forward.z+=.22
          forward.normalize()
          prop=handFrame(forward,forward.clone().cross(across)).multiply(handsAtRest[i])
          palmAim.copy(world).sub(contact.clone().applyQuaternion(prop))
        }
      }else if(hand.support){
        const a=hand.yaw??0,k=hand.tilt??0
        const forward=vector(sin(a)*cos(k),sin(k),cos(a)*cos(k))
        const up=vector(0,hand.support===-1?-1:1,0)
        prop=handFrame(forward,up).multiply(handsAtRest[i])
        const centre=palmCentre.clone().sub(W).applyQuaternion(prop)
        palmAim.copy(world).sub(centre)
      }else if(hand.curl){
        const orientation=angle(finger,normal)
        orientation.premultiply(new T.Quaternion().setFromAxisAngle(normal,hand.twist??-.85))
        const centre=grasp.clone().sub(W).applyQuaternion(orientation)
        palmAim.lerp(world.sub(centre),min(1,hand.curl*1.58))
      }
      target.lerp(palmAim,hand.weight)
      palm.lerp(normal,hand.weight).normalize()
      twist=lerp(twist,hand.twist??-.85,hand.weight)
    }
    if(!set){destination.copy(target);axis.copy(palm);set=true}
    else{
      const w=hand||hold||action==='row'?1:1-exp(-dt*(action==='walk'?20:13))
      destination.lerp(target,w)
      // Avoid a flip when the palm comes up to wave.
      if(axis.dot(palm)<-.78)axis.z+=.3
      axis.lerp(palm,w).normalize()
    }
    const line=at.subVectors(destination,shoulder)
    const dist=clamp(line.length(),.064,limit)
    line.normalize()
    pole.set(side*.52,hand?.pole??-.85,-.78)
    pole.addScaledVector(line,-line.dot(pole)).normalize()
    const along=(dist*dist+a*a-b*b)/(2*dist)
    elbow.copy(shoulder).addScaledVector(line,along).addScaledVector(pole,sqrt(max(0,a*a-along*along)))
    const joint=shoulder.clone().addScaledVector(line,dist)
    const reach=elbow.clone().sub(shoulder)
    const forearm=joint.clone().sub(elbow)
    align(bones[base],S,shoulder,angle(upper,reach))
    align(bones[base+1],E,elbow,angle(fore,forearm))
    q.copy(angle(finger,axis))
    if(twist)q.premultiply(new T.Quaternion().setFromAxisAngle(axis,twist))
    if(prop)q.slerp(prop,hand.weight)
    align(bones[base+2],W,joint,q)
    bend.position.copy(elbow)
    wrist.position.copy(joint)
    wrist.quaternion.copy(angle(down,axis))
    tip.position.copy(F).applyMatrix4(bones[base+2])
    knuckle.position.copy(grasp).applyMatrix4(bones[base+2])
    support.position.copy(palmCentre).applyMatrix4(bones[base+2])
    pinch.position.copy(fingerPad).applyMatrix4(bones[base+2])
    if(hold)bones[17].makeTranslation(joint.x-W.x,joint.y-W.y,joint.z-W.z)
  }
}

export function playFigure({root,bones,skin,curl,basket,step,model,variant,arms,male,child,size,age}){
  const neck=vector(0,1.394,-.013),waist=vector(0,.872,-.01)
  const head=marker(root,'Head'),spine=marker(root,'Spine')
  const hands=arms.map((a,i)=>arm(root,a,i,bones,curl))
  // The irises are thin inlays, only 0.16 mm proud of the whites.
  // Rotate about the fitted spheres, not the centres of the pupils.
  const eye=[vector(-.034865,1.48477,.064185),vector(.027755,1.486898,.066082)]
  const ear=[vector(-.081,1.447,.013),vector(.08,1.45,.017)]
  const feet=vector()
  let yaw,pitch,smile,stride=0,walk=0,lean=0,sink=0,roll=0,whistle=0
  let prevAction
  return frame=>{
    const {time:t,action,blocking:b,dialogue,elapsed,dt}=frame
    const first=prevAction===undefined
    const k=frame.amount
    const posing=(prev,goal,rate=10)=>first?goal:ease(prev,goal,rate,dt)
    const walking=action==='walk'&&b?.stance==null
    const location=root.parent?.position??root.position
    const metres=first?0:feet.distanceTo(location)
    if(walking)stride+=min(dt*1.89,metres/(.858*size))
    feet.copy(location)
    walk=posing(walk,walking?k:0,14)
    const swing=walk*sin(2*PI*stride+.91)
    step(stride,walk)
    const sing=action==='whistle'
    whistle=posing(whistle,b?.whistle??(sing?k:0),17)
    const crouch=action==='kneel'?k:0
    const stroke=action==='row'?sin(t*3.1):0
    const air=.004*sin(2.06*t)
    const beat=dialogue?smoothstep(elapsed,.04,.42)*(1-smoothstep(elapsed,dialogue.seconds*.54,dialogue.seconds*.9)):0
    const question=dialogue?.text?.endsWith('?')
    const lookingAway=action==='hesitate'&&!b?.look
    const angleX=(b?.lean??0)+air*2.1+.34*crouch+.21*Number(action==='work')+.073*stroke+.047*walk+.021*beat
    const h=(b?.sink??0)+.442*crouch+.36*Number(action==='sit')
    lean=posing(lean,angleX,b?32:13)
    sink=posing(sink,h,b?32:15)
    roll=posing(roll,(b?.roll??0)-.012*sin(t*1.42)-.026*swing+.019*beat)
    const bodyTurn=(b?.turn??0)+.059*stroke+.093*swing-.036*beat
    const position=waist.clone().add(vector(.006*sin(1.71*t)-.025*swing,air-sink-.018*walk*swing*swing,.06*crouch))
    align(bones[0],waist,position,rotation(lean,bodyTurn,roll))
    bones[16].makeScale(1,1-sink/.93,1+.32*crouch)
    spine.position.copy(position)
    spine.quaternion.setFromRotationMatrix(bones[0])
    const local=b?.look??frame.look
    let az=.067*sin(1.4*t),el=.039*sin(t*1.79+.6)-.048
    if(local&&Number.isFinite(local.y)){
      const p=root.worldToLocal(vector().copy(local))
      p.sub(vector(0,1.48,.03).applyMatrix4(bones[0]))
      az=clamp(atan2(p.x,p.z),-1.08,1.08)
      el=clamp(-atan2(p.y,hypot(p.x,p.z)),-.68,1.095)
    }else if(sing||action==='look')el=-.218
    if(lookingAway){az-=.38*k;el+=.28*k}
    const offset=az*.8+.027
    yaw=posing(yaw,offset,8.6)
    pitch=posing(pitch,el*.77+(b?.nod??0)+.019*sin(2.42*t)+(question?-.038:.046)*beat,8.2)
    const face=rotation(pitch,yaw,.018*sin(1.7*t+variant)+.046*whistle+roll*.31)
    const neckMark=neck.clone().applyMatrix4(bones[0])
    align(bones[1],neck,neckMark,face)
    head.position.set(0,1.483,.072).applyMatrix4(bones[1])
    head.quaternion.copy(face)
    const blink=max(b?.blink??(b?.sad?.18:male?.11:.068),1-smoothstep(Math.abs(t%4.93-2.98),.012,.125),
      1-smoothstep(Math.abs((t+.2)%7.8-4.57),.017,.097))
    const smileAt=b?.smile??(b?.sad||lookingAway?-.46:child?.99:action==='wave'?.94:sing?.29:male?-.38:.09)
    smile=posing(smile,smileAt,5.6)
    const voice=frame.speech*(b?.voice??1)
    skin.set([smile,blink,min(.87,.78*voice),.85*whistle+voice*.26*max(0,cos(elapsed*12))])
    for(let i=0;i<2;i++){
      const eyeTurn=clamp(az-yaw+.032+(i?-.016:.016),-.183,.183)
      const eyeTilt=clamp(el-pitch+.038,-.103,.159)
      about(bones[8+i],eye[i],rotation(eyeTilt,eyeTurn,0)).premultiply(bones[1])
      const worry=b?.sad?1:0
      bones[10+i].makeTranslation(0,.0032*beat*(i?1:.65)-.0012*blink+.0031*worry+.001*smile,.00012)
        .premultiply(bones[1])
      bones[12+i].makeTranslation(0,-.0092*blink,.00095*blink).premultiply(bones[1])
      about(bones[14+i],ear[i],rotation(.15*sin(t*3.13)-pitch*.66,0,.09*swing)).premultiply(bones[1])
      const hold=!!basket&&i===1&&!!b?.basket
      if(i===1&&basket)basket.visible=hold
      hands[i](frame,hold?1:k,swing,hold)
    }
    prevAction=action
  }
}
