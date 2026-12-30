import {painting, gouache} from './story/home.mjs'
import * as T from './vendor/three.js'
import { columns } from './air.mjs'
import { obstacles } from './gardens/ground.mjs'

const v=(...args)=>new T.Vector3(...args)
const leaf=[0x0c3035,0x125142,0x298052,0x8eb639,0xe5d864]

// There is a broad channel on the first dive. Just south of it a fault
// splits one boulder in two. Its inner faces are 11 cm apart.
export function granite(material) {
  const vertices=[],colors=[],triangles=[]
  const ring=[[-1,-.46],[-.46,-1],[.46,-1],[1,-.46],[1,.46],[.46,1],[-.46,1],[-1,.46]]
  const caps=[]
  function stone(x,z,h,w,d,split=0){
    let previous
    for(const [level,r,tint] of [[-.14,1,0x203a38],[.09,1,0x374244],[.52,.97,0x76605f],[.57,.92,0x564c55],
      [.61,1,0x92746a],[.79,.88,0x846964],[.97,.54,0x958574],[1,.24,0x697444],[1,0,0x5b7639]]){
      const row=vertices.length/3
      for(const [i,[a,b]] of ring.entries()){
        const inner=split && b===-split && level<.79
        const q=Math.sin(x*2.51+i*17+z)
        const radius=r*(1+.16*q+.04*Math.sin(i+level*28))
        const y=h*(level+(a*.08+b*.07+.064*q)*Math.min(1,2*r))
        vertices.push(x+w*(a*radius+.17*level*level),y,z+d*(inner ? b : b*radius))
        const k=(.91+.15*q)/255
        colors.push((tint>>16)*k,(tint>>8&255)*k,(tint&255)*k)
        if(previous!==undefined){
          const j=(i+1)%8
          triangles.push(previous+i,row+i,row+j,previous+i,row+j,previous+j)
        }
      }
      previous=row
    }
    caps.push(v(x+.17*w,h,z))
  }
  stone(151,-13.79,3.63,1.23,1.155,1)
  stone(151,-15.96,2.25,1.06,.905,-1)
  stone(150.8,-8.7,2.42,1.68,1.17)
  stone(152,-8.33,.85,.72,1)
  stone(144,-12.97,1.3,1.32,1)
  stone(145,-17.45,3.18,1.55,1.56)
  stone(144.2,-18.74,1.52,1.13,1)
  stone(138.3,-13.2,2.86,1.84,1.15)
  stone(139,-16.48,1.33,.96,.86)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(triangles)
  geo.computeVertexNormals()
  const rock=new T.Mesh(geo,material)
  rock.userData.solid=true
  const moss=painting()
  for(const cap of caps)for(let i=0;i<37;i++){
    const a=i*2.4
    const p=cap.clone().add(v(.22*Math.cos(a),-.067,.21*Math.sin(a)))
    moss.blade(p,a,.42+.21*Math.sin(i*37),.24*Math.cos(i*11),.076,.19,leaf,.7*Math.sin(i))
  }
  rock.add(moss.finish('Banyan Pool · rock ferns'))
  return rock
}

export function makeOutcrop({scene,gardens}) {
  const root=granite(gardens.granite)
  const blocked=obstacles(root)
  gardens.group.add(root)
  const pigment=gouache(gardens.river.strokes)
  const {stem,blade,finish}=painting()
  const fork=v(.27,.87,-.34), branch=v()
  stem([v(),v(.04,.4,-.08),fork,v(.83,.94,-.34),v(1.58,.98,-.34)],[.15,.13,.065,.044,.016])
  stem([fork,v(-.19,1.13,-.35),v(-.3,1.53,-.24)],[.068,.048,.026])
  for(let i=0;i<16;i++){
    const a=i*2.4
    const tip=v(-.3+.56*Math.cos(a),1.38+.032*i,-.24+.49*Math.sin(a))
    stem([v(-.3,1.53,-.24),tip],[.026,.007])
    for(let j=0;j<12;j++)blade(tip,a+j*2.4,.21+.13*Math.sin(j*4),.13*Math.cos(j),.064,.08,leaf,j%3-1)
  }
  for(let i=0;i<7;i++)blade(v(1.57,.98,-.34),i*2.4,.14,.05*Math.cos(i),.029,.044,leaf)
  const tree=finish('Banyan Pool · windblown perch')
  tree.material=pigment
  root.add(tree)
  tree.position.set(151,3.46,-13.9)
  const count=280
  const motes=new Float32Array(columns.length*count*3)
  const particles=new T.BufferGeometry()
  particles.setAttribute('position',new T.BufferAttribute(motes,3))
  const seeds=new T.Points(particles,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying float fade;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        fade=smoothstep(.4,2.,-p.z)*(1.-smoothstep(23.,47.,-p.z));
        gl_PointSize=clamp(106./max(1.,-p.z),2.,12.);
      }`,
    fragmentShader:`
      varying float fade;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float d=length(vec2(p.x+p.y*.6,p.y*.55));
        gl_FragColor=vec4(1.,.84,.36,fade*(1.-smoothstep(.11,.39,d)));
      }`
  }))
  seeds.frustumCulled=false
  scene.add(seeds)
  function update(f){
    seeds.visible=root.visible=f.mode==='free' && !f.walking && f.step<0 && !f.editing && !f.aerial
    if(!root.visible)return
    tree.rotation.z=.046*Math.sin(f.time*1.9)
    tree.localToWorld(branch.set(1.32,1.017,-.34))
    let n=0
    for(const [x,z,r] of columns){
      if(Math.hypot(f.game.x-x,f.game.z-z)>48)continue
      for(let i=0;i<count;i++){
        const a=i*2.4+f.time*.83, d=r*(.12+.5*((i*37%101)/101))
        motes[n++]=x+d*Math.cos(a)
        motes[n++]=5+(i*7.37+f.time*2.6)%55
        motes[n++]=z+d*Math.sin(a)
      }
    }
    particles.setDrawRange(0,n/3)
    particles.attributes.position.needsUpdate=true
  }
  return {branch,update,blocked}
}
