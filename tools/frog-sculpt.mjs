// Run with node tools/frog-sculpt.mjs. Adapted from the native squirrel's
// signed distance skin. Bake the field, ambient occlusion and muscle weights
// here so no voxel sampling or mesh construction blocks a live flight.
import {socket,yaw,pitch,hip,knee,heel,shoulder,elbow} from '../web/wildlife/frog-binds.mjs'
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { T, min, max, sat, ramp, pulse, sin, cos, sqrt, abs } from '../web/wildlife/paint.mjs'

// Smooth union of tapered capsules and ellipsoids in the bind pose. Sample
// once, then extract a shared vertex for each cell straddling the skin.
function envelope() {
  const step = .91,
    nx = 165,
    ny = 86,
    nz = 157,
    stride = nx * ny,
    size = stride * nz
  const values = new Float32Array(size).fill(120)
  const keys = new Uint8Array(size)
  const origin = [-82 * step, -37.52, -69.86]
  function form(id, start, end, radius, rounding) {
    const [x, y, z] = start,
      [dx, dy, dz] = end.map((a, i) => a - start[i])
    const [rx, ry, rz, change = 0] = radius
    const l = dx * dx + dy * dy + dz * dz
    const span = max(rx, ry, rz) + max(0, change) + rounding + step * 2
    const low = start.map((a, i) => max(0, Math.floor((min(a, end[i]) - origin[i] - span) / step)))
    const high = start.map((a, i) =>
      min([nx, ny, nz][i] - 1, Math.ceil((max(a, end[i]) - origin[i] + span) / step)),
    )
    for (let k = low[2]; k <= high[2]; k++)
      for (let j = low[1]; j <= high[1]; j++)
        for (let i = low[0]; i <= high[0]; i++) {
          const ax = origin[0] + i * step - x,
            ay = origin[1] + j * step - y,
            az = origin[2] + k * step - z
          const f = l ? sat((ax * dx + ay * dy + az * dz) / l) : 0
          const a = (ax - f * dx) / rx,
            b = (ay - f * dy) / ry,
            c = (az - f * dz) / rz
          const d = (Math.sqrt(a * a + b * b + c * c) - 1) * min(rx, ry, rz) - change * f
          const slot = i + j * nx + k * stride,
            old = values[slot]
          const overlap = max(0, rounding - Math.abs(old - d))
          if (d < old) keys[slot] = id
          values[slot] = min(old, d) - (overlap * overlap) / (4 * rounding)
        }
  }
  // A loft from the vent through the shoulder girdle to the tip of the nose.
  // Higher on the back than on the jaw. The lower jaw is much flatter.
  function loft(rows) {
    const curve = (a,b,c,d,u) =>
      b + .5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
    let n = 0
    for (let k=0;k<nz;k++) {
      const z=origin[2]+k*step
      if(z < rows[0][0] || z > rows.at(-1)[0])continue
      while(rows[n+1][0]<z)n++
      const a=rows[n], b=rows[n+1], t=(z-a[0])/(b[0]-a[0])
      const [cy,top,bottom,width] = [1,2,3,4].map(i=>curve(rows[n-1]?.[i]??a[i],a[i],b[i],rows[n+2]?.[i]??b[i],t))
      for(let j=0;j<ny;j++){
        const y=origin[1]+j*step-cy, h=y>0?top:bottom
        for(let i=0;i<nx;i++){
          const x=origin[0]+i*step
          const d=(sqrt((x/width)**2 + (y/h)**2)-1)*min(width,h)
          values[i+j*nx+k*stride]=d
        }
      }
    }
  }
  function build() {
    // In a one-vertex-per-cell surface net, diagonally opposite corners
    // inside a grid face would produce a four-way edge. Nudge the nearest
    // corner across the surface at those sub-millimetre ambiguities.
    const crossSections=[[1,nx],[nx,stride],[stride,1]]
    for(let pass=0;pass<6;pass++){
      let changed=false
      for(let q=0;q<size-stride-nx-1;q++){
        if(abs(values[q])>2)continue
        const inside=values[q]<0
        for(const [a,b] of crossSections){
          if((values[q+a]<0)===inside||(values[q+b]<0)===inside||(values[q+a+b]<0)!==inside)continue
          const n=[q,q+a,q+b,q+a+b].reduce((p,c)=>abs(values[c])<abs(values[p])?c:p)
          values[n]=values[n]<0?.19:-.19
          changed=true
          break
        }
      }
      if(!changed)break
    }
    const offsets = [1, nx, stride],
      corners = [0, 1, nx, nx + 1, stride, stride + 1, stride + nx, stride + nx + 1]
    const points = [],
      faces = [],
      tags = [],
      vertices = new Int32Array(size).fill(-1)
    for (let k = 1; k < nz - 1; k++)
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const start = i + nx * j + k * stride
          let bits = 0
          for (let n = 0; n < 8; n++) if (values[start + corners[n]] < 0) bits |= 1 << n
          if (bits === 0 || bits === 255) continue
          const index = (vertices[start] = points.length / 3)
          const pos = [0, 0, 0]
          let count = 0,
            best = Infinity,
            bone = 0
          for (let n = 0; n < 8; n++) {
            const at = start + corners[n],
              value = values[at]
            if (Math.abs(value) < best) {
              bone = keys[at]
              best = Math.abs(value)
            }
            for (let d = 0; d < 3; d++) {
              if (n & (1 << d)) continue
              const other = values[at + offsets[d]]
              if (value < 0 === other < 0) continue
              count++
              pos[d] += value / (value - other)
              for (let axis = 0; axis < 3; axis++) pos[axis] += (n >> axis) & 1
            }
          }
          tags.push(bone)
          points.push(
            origin[0] + step * (i + pos[0] / count),
            origin[1] + step * (j + pos[1] / count),
            origin[2] + step * (k + pos[2] / count),
          )
          for (let d = 0; d < 3; d++) {
            if (values[start] < 0 === values[start + offsets[d]] < 0) continue
            const a = offsets[(d + 1) % 3],
              b = offsets[(d + 2) % 3]
            const v1 = vertices[start - a],
              v2 = vertices[start - b],
              diag = vertices[start - a - b]
            if (values[start] < 0) faces.push(index, v1, diag, index, diag, v2)
            else faces.push(index, v2, diag, index, diag, v1)
          }
        }
    // Diffuse weights along the surface instead of through the gap between
    // adjacent feet. Preserve their planted pads.
    const near = tags.map(() => new Set())
    for (let i = 0; i < faces.length; i += 3)
      for (let j = 0; j < 3; j++) {
        const a = faces[i + j],
          b = faces[i + ((j + 1) % 3)]
        near[a].add(b)
        near[b].add(a)
      }
    const bones = 5
    let weights = new Float32Array(tags.length * bones),
      scratch = weights.slice()
    tags.forEach((tag, i) => (weights[i * bones + tag] = 1))
    for (let k = 0; k < 58; k++) {
      for (let i = 0; i < tags.length; i++) {
        const off = i * bones,
          alpha = points[3 * i + 1] < -23 ? 0.21 : 0.726,
          rate = alpha / near[i].size
        for (let j = 0; j < bones; j++) scratch[off + j] = (1 - alpha) * weights[off + j]
        for (let n of near[i]) {
          for (let j = 0; j < bones; j++) scratch[off + j] += rate * weights[n * bones + j]
        }
      }
      ;[scratch, weights] = [weights, scratch]
    }

    // Relax the dual grid while retaining creases and the narrow toe pads.
    const temp = new Float64Array(points.length)
    for (const alpha of [.63, -.47, .61, -.45, .57, .51]) {
      for (let i = 0; i < tags.length; i++) {
        const k = i * 3
        for (let j=0;j<3;j++) {
          let sum = 0
          for (const n of near[i]) sum+=points[n*3+j]
          temp[k+j] = points[k+j] * (1-alpha) + alpha * sum / near[i].size
        }
      }
      for (let j=0;j<points.length;j++) points[j]=temp[j]
    }
    // Trilinear distance to the nearest fold. Sample before hollowing out
    // the eye sockets, so the eyes themselves also shade the lower lids.
    function distance(x,y,z){
      const a=(x-origin[0])/step,b=(y-origin[1])/step,c=(z-origin[2])/step
      const i=Math.floor(a),j=Math.floor(b),k=Math.floor(c)
      if(i<0||i>=nx-1||j<0||j>=ny-1||k<0||k>=nz-1)return 99
      const p=i+j*nx+k*stride
      let d=0
      for(let q=0;q<8;q++){
        d+=values[p+corners[q]] * (q&1?a-i:1-a+i) * (q&2?b-j:1-b+j) * (q&4?c-k:1-c+k)
      }
      return d
    }
    return {points,faces,tags,weights,distance}
  }
  return { form, loft, build }
}

const {form,loft,build}=envelope()
loft([
  // z, jaw line, depth above, depth below, half breadth
  [-55,-16,0,0,0], [-51,-15,6,6.3,9.3], [-43,-12.8,12.2,11,17.4],
  [-28,-9.5,17.2,16.2,21.4], [-12,-7.1,19.1,18.8,25.3],
  [1,-4.6,19.7,17.5,26.1], [13,-.9,17.6,15.2,28.4],
  [23,2.7,15.4,13.3,30.6], [31,4.5,13.7,12.7,28.9],
  [38,5.6,11.6,11.7,25.3], [46,6.9,9.1,9.4,18.8],
  [51,7.3,6.3,7.6,12.4], [54,7.5,3.8,4.6,7.2], [55.6,7.5,0,0,0],
])
for(const s of [-1,1]){
  function part(bone,a,b,radii,blend){
    form(bone,[s*a[0],a[1],a[2]],[s*b[0],b[1],b[2]],radii,blend)
  }
  // The brow sweeps back into a fold over the ear. A shallow ridge
  // continues over the shoulder and down the length of the flank.
  part(0,[18,13,33],[19.8,15,30],[9.8,10.25,10.46],5.3)
  part(0,[21.6,14.5,26],[23.8,9.6,14],[4.2,4.3,4,-.85],3.1)
  part(0,[22.8,8.7,16],[21.6,5.3,-8],[3.36,3.46,3.4,-.68],2.54)
  part(0,[21.1,5.4,-7],[16.1,1.5,-32],[2.44,2.73,2.3,-.65],2.24)
  part(0,[6.1,13,47],[7,13.7,48],[2.71,1.7,2.35],1.63)

  // The femur, tibia and elongated ankle fold into a Z. Leave daylight
  // between the opposing surfaces except at the knee and heel.
  part(1,[hip[0]-8,hip[1],hip[2]-2],[26.9,-7,-23],[10.8,13.36,14],5.8)
  part(1,[26.9,-7.2,-22],knee,[10.38,12.18,11.25,-3.28],3.34)
  part(2,knee,[48.1,-13.45,-21],[6.57,7.71,7.1,.68],2.91)
  part(2,[48.1,-13.45,-21],heel,[6.95,7.06,7.13,-3.115],1.48)
  part(3,heel,[34.4,-28.3,-33],[3.39,3.21,3.33,-.32],1.29)
  part(3,[34.4,-28.3,-33],[47.1,-28.2,-16],[3.19,2.94,3.13],1.48)
  part(3,[46.1,-28,-19],[51.6,-28.55,-11],[4.37,2.57,4.16,-.43],1.57)
  // Forelimb. The elbow sits behind the shoulder, wrist under the cheek.
  part(4,shoulder,elbow,[7.03,6.71,6.95,-1.8],4)
  part(4,elbow,[36.7,-19.6,22.5],[5.3,5.65,5.32,.74],2.41)
  part(4,[36.7,-19.6,22.5],[39.1,-27,33.7],[5.95,5.7,6.2,-2.8],2.48)
  part(4,[39.1,-27.4,33.1],[40.3,-28.74,38.54],[5.24,2.42,5.8],1.93)
  function digit(bone,a,b,c,r){
    part(bone,a,b,[2.05,1.76,2.1,-.56],.82)
    part(bone,b,c,[1.45,1.39,1.42,-.32],.74)
    part(bone,c,c,[r,1.09,r*1.05],.67)
  }
  for(const [x,z,X,Z,r] of [[31,42,25,46,2.02],[36.4,46,32.6,54.8,2.22],[42.7,47.8,44.7,57.36,2.32],[49,42.1,56,49,2.08]]){
    digit(4,[40+(x-40)*.37,-28.64,38.81],[x,-28.74,z],[X,-30.26,Z],r)
  }
  for(const [x,z,X,Z] of [[43.4,-8,39.38,-3],[48,-4,46.2,4.26],[52.8,-2.97,53.48,8.63],[57.8,-4.5,63.8,7.28],[60.1,-9.43,67,-5.9]]){
    digit(3,[51+(x-51)*.35,-28.6,-12],[x,-28.77,z],[X,-30.24,Z],1.84)
  }
}
const {points,faces,tags,weights,distance}=build()
const geometry=new T.BufferGeometry()
geometry.setIndex(faces)
geometry.setAttribute('position', new T.Float32BufferAttribute(points,3))
geometry.computeVertexNormals()
console.log(tags.length+' vertices, '+faces.length/3+' faces')


const V=tags.length
if(V>65535)throw Error('Skin has exceeded the 16-bit index budget')
if(V%2)throw Error('Vertex count must be even for aligned 16-bit triangles')
const vertices=new Int16Array(points.length)
const colour=new Uint8Array(points.length)
const fold=new Uint8Array(4*V)
const normal=new T.Vector3(),point=new T.Vector3(),rgb=new T.Color(),other=new T.Color()
const lay=(hex,w)=>rgb.lerp(other.setHex(hex),sat(w))
const gauss=t=>Math.exp(-t*t)
const rotate=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'))
const toEye=rotate.clone().invert()
const centre=new T.Vector3(...socket)
const local=new T.Vector3(),out=new T.Vector3(0,0,1).applyQuaternion(rotate)
for(let i=0;i<V;i++){
  const p=i*3
  point.fromArray(points,p)
  normal.fromBufferAttribute(geometry.attributes.normal,i)
  const s=Math.sign(point.x),x=abs(point.x),y=point.y,z=point.z
  // Fade the thigh's influence into the pelvis over the length of the
  // muscle, including the skin that spans its contact with the back.
  const hinge=ramp(x-.24*y+.12*(z+16),15,37)
  const locked=(1-hinge)*weights[5*i+1]
  weights[5*i+1]-=locked
  weights[5*i]+=locked
  const body=weights[i*5]
  for(let j=0;j<4;j++)fold[i*4+j]=Math.round(255*weights[5*i+1+j])
  const front=weights[i*5+4]
  const fore=front*ramp(z,24,39)
  const web=ramp(1-body,.1,.91)*ramp(y,-19,-28.7)
  const face=ramp(z,4,20)*body
  const drift=sin(.297*x+.41*z+.283*y)*sin(.52*y-.146*z)+.52*sin(.52*x-.21*z+.76*y)
  const mottling=.31*sin(.51*z+.35*y-.16*x)+.49*sin(.25*x-.13*z+.11*y)+.24*drift
  const grain=sin(1.29*x+.36*y-.51*z)*sin(.91*z+1.81*y)+.57*sin(x*1.12+z*1.29-.72*y)
  const line=-1.33+.169*z+1.29*sin(z*.12-.31)
  const chin=y-line
  const flap=ramp(z,18,38)*ramp(-chin,-2,7)
  const underside=ramp(y,-5,-16)*body*ramp(z,-51,-33)
  const pale=max(underside,flap*body)
  const back=ramp(y,-9,16)
  const eye=local.set(x,y,z).sub(centre).applyQuaternion(toEye)
  const lens=sqrt(eye.x**2+(eye.y*1.104)**2)
  const socketWeight=ramp(eye.z,-5,-1.8)*ramp(lens,10.6,6.5)
  const eardrum=Math.hypot(z-18.6,(y-6.74)*1.14)
  const ear=face*ramp(x,23,28)
  const flecks=drift+.41*grain+.19*sin(.5*z)
  const band=ramp(z,-34,-13)*ramp(z,53,38)*
    pulse(chin+.41*drift,1,2.85,6+4*ramp(z,13,25),8+5*ramp(z,13,25))*body
  const mouth=ramp(z,14,24)*body
  const pore=Math.hypot(x-7.09,(z-49.02)*1.14)
  const ridge=x-21.17-.12*min(z+7,0)-1.36*sin(.132*z-.5)
  const seam=gauss(chin/.662)*mouth
  const foldLine=gauss((ridge-.3)/1.76)*body*ramp(y,-1,7)*pulse(z,-36,-22,14,22)
  const eyeRim=gauss((lens-6.95)/.993)*socketWeight
  const high=clampLight(normal,point)
  // Erode the jaw seam, impress the ear, then push up the lids. Match
  // the eye surround to the rim of the cornea in its own tangent plane.
  let bump=(grain*.125+.138*drift)*(1-.64*pale)*(1-.81*socketWeight)
  bump+=.32*foldLine-.42*seam+.15*gauss((chin+1.25)/.63)*mouth
  bump+=ear*(.29*gauss((eardrum-4.7)/.7)-.39*ramp(eardrum,4.64,3.44))
  bump-=.73*gauss(pore/.86)*ramp(y,10,15)
  point.addScaledVector(normal,bump)
  if(socketWeight>0){
    const depth=-.62-.061*eye.y+.48*eyeRim-.94*ramp(lens,6,3.1)
    point.x*=s
    point.addScaledVector(out,(depth-eye.z)*socketWeight)
    point.x*=s
  }
  point.y=max(-31.33,point.y)
  // Faintly stippled green above, translucent ivory beneath. Break bands
  // at the same relief as skin pores so the mark travels with the light.
  rgb.setHex(0x165143)
  lay(0x70a740,.29+.53*back+.21*mottling+.04*grain)
  lay(0xb2cd47,.12+.14*mottling+.29*foldLine)
  lay(0x245441,.65*ramp(flecks,.79,1.42))
  lay(0x174c41,.83*(1-body)*ramp(sin(z*.37+.08*x+.31*y)+.23*drift,.22,.91))
  lay(0xffe99e,pale)
  lay(0xf6dc85,body*gauss((chin+.77+.26*drift)/1.68)*ramp(z,-49,-38))
  lay(0x092f32,.91*band)
  lay(0x453d27,.74*ear*ramp(eardrum,4.77,3.78))
  lay(0x756038,.72*ear*ramp(eardrum,3.62,2.73))
  lay(0x293127,.78*socketWeight*ramp(lens,8.8,7.22))
  lay(0xc4b654,.87*eyeRim)
  lay(0x351d1a,.91*seam)
  lay(0x31291e,ramp(pore,1.28,.45)*ramp(y,9,14))
  lay(0xeaaa3b,max(fore,web)*.92)
  lay(0xffce66,max(fore,web)*ramp(y,-28.5,-30.8))
  lay(0xfff2bc,.88*ramp(flecks,-1.38,-1.75)*ramp(y,-18,8))
  rgb.multiplyScalar((.95+.07*drift+.07*grain)*high)
  rgb.convertLinearToSRGB()
  for(const [j,c] of [rgb.r,rgb.g,rgb.b].entries())colour[p+j]=Math.round(255*sat(c))
  vertices[p]=Math.round(point.x*128)
  vertices[p+1]=Math.round(point.y*128)
  vertices[p+2]=Math.round(point.z*128)
}

function clampLight(n,p){
  let occlusion=0
  for(const r of [2.1,5.8,12.5]){
    const free=distance(p.x+n.x*r,p.y+n.y*r,p.z+n.z*r)
    occlusion+=sat(1-free/r)
  }
  return max(.21,1.075-.33*occlusion)
}
const bytes=Buffer.concat([Uint32Array.of(V,faces.length),vertices,colour,fold,new Uint16Array(faces)]
  .map(a=>Buffer.from(a.buffer)))
writeFileSync(new URL('../web/models/tree-frog.bin.gz',import.meta.url),gzipSync(bytes,{level:9}))
