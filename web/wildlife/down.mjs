import {T, joint, surface, coat, mix, sin, cos, tau} from './paint.mjs'
import {livingPaint} from './wash.mjs'

// Follow a curved neck with sections running between the dorsal and
// ventral outlines. Each station is [back z,y, breast z,y, half width]
// in millimetres. Both ends close at a point. Positive Z faces forward.
export function section(rows,t){
  const i=Math.min(Math.floor(t),rows.length-2),u=t-i
  return rows[i].map((a,j)=>{
    const l=rows[i-1]?.[j]??a, b=rows[i+1][j], r=rows[i+2]?.[j]??b
    return a+.5*u*(b-l+u*(2*l-5*a+4*b-r+u*(3*(a-b)+r-l)))
  })
}

// Same tapered down as the native kingfisher. Down, skin and markings
// carry the same rotation falloff from the shoulders into the skull.
export function down({rows,dye,flow,weight,tufts,length,width,lift=.158,steps=5,sides=72}){
  const group=joint()
  const stations=Array.from({length:(rows.length-1)*steps+1},(_,i)=>section(rows,i/steps))
  const skin=surface(group,stations.length-1,sides,(u,w,i)=>{
    const [back,nape,front,chest,r]=stations[i]
    const a=tau*w,b=cos(a),v=(1-b)*.5
    const x=-r*sin(a),y=mix(nape,chest,v),z=mix(back,front,v)
    return [x,y,z,...dye(x,y,z,i/steps,b)]
  })
  // Weld the light at the dorsal seam, while keeping a wrap in the UVs.
  const n=skin.geometry.attributes.normal
  const v=new T.Vector3(),w=new T.Vector3()
  for(let j=0;j<n.count;j+=sides+1){
    v.fromBufferAttribute(n,j).add(w.fromBufferAttribute(n,j+sides)).normalize()
    n.setXYZ(j,v.x,v.y,v.z)
    n.setXYZ(j+sides,v.x,v.y,v.z)
  }
  if(tufts)coat(skin,tufts,length,width,flow,lift)
  const g=T.mergeGeometries(group.children.map(mesh=>mesh.geometry))
  const p=g.attributes.position
  const neck=new Uint8Array(p.count)
  for(let i=0;i<p.count;i++)neck[i]=Math.round(255*weight(p.getX(i),p.getY(i),p.getZ(i)))
  g.setAttribute('neck',new T.BufferAttribute(neck,1,true))
  g.scale(.001,.001,.001)
  g.computeBoundingSphere()
  g.boundingSphere.radius*=1.31
  return g
}

export function mantle(parent,head,geometry,name){
  const pivot=new T.Matrix4().makeTranslation(-head.position.x,-head.position.y,-head.position.z)
  const look=new T.Matrix4()
  const material=livingPaint({look:{value:look}},
    'attribute float neck; uniform mat4 look;',`
    p=mix(p,look*p,neck);
    n=mix(n,mat3(look)*n,neck);`)
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  // A sip or a bite can change the bill after the general pose is set.
  // Read the final local transform at draw time, once per bird.
  mesh.onBeforeRender=()=>look.multiplyMatrices(head.matrix,pivot)
  parent.add(mesh)
  return mesh
}
