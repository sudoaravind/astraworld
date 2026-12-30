import {shoot} from './creepers.mjs'
import * as T from '../vendor/three.js'
import {paint,workshop,ink,teak,mix,jade,light} from '../story/landmark-paint.mjs'
import {point as p} from './river-camera.mjs'

const {abs,sin,cos,PI}=Math
const dark=0x1a2935,stone=0x394b53,moss=0x416844,ashes=0x514942
export const roots=15.32, beam=24.46

// A low old drain and a fallen fig determine the shape of the final
// flight. Both are here on the way in. The human walkway stays passable.
export function crossings(x,y,z,r=.06){
  if(abs(z-beam)<.533+r&&x<1.23+r&&x> -4.48-r){
    if(x< -2.658+r||x>.798-r)return y<3.05+r
    if(y>1.101-r&&y<2.834+r)return true
  }
  if(abs(z-roots)<.49+r&&x<1.1+r&&x> -4.172-r&&y<1.42+r)return true
  return false
}
function figs(pen){
  const {rod,face,rand,box,finish}=pen
  const vein=(x,y,z,s)=>shoot(pen,x,y,z,s)
  const bark=t=>[-4.19+5.3*t,.059+.811*t+.234*sin(3.61*t),roots+.24*sin(4*t)]
  for(let i=0;i<52;i++){
    const a=bark(i/52),b=bark((i+1)/52)
    const w=.346-.129*i/52
    rod(a,b,w,i%7===0?0x483833:0x613e33,12)
    for(let k=0;k<6;k++){
      const at=(pos,j)=>[pos[0],pos[1]+w*.997*cos(j*PI/3),pos[2]+w*.997*sin(j*PI/3)]
      rod(at(a,k),at(b,k),.018,k===0?moss:0x3a3432,4)
    }
    const [x,y,z]=a
    const drop=[x+.42*(rand()-.5),-.144,z+.31*(rand()-.5)]
    rod(a,drop,.046+.089*rand(),i%2?0x362a2f:0x493a31,5)
    if(i%5===0)vein(x,y+w*.9,z,.42)
    if(i%3===0)vein(drop[0],.083,drop[2],.77)
  }
  // Light catches the fibres on the broken end.
  for(let j=0;j<33;j++){
    const a=j*PI/16
    rod([.69,.893,roots-.117],[1.06+.143*rand(),.791+.184*sin(a),roots-.148+.191*cos(a)],.019,
      j%2?teak:0xba7437,5)
  }
  for(const [x,w] of [[-3.58,1.85],[1.021,.45]]){
    box(x,beam,w,.78,-.21,2.97,stone,dark)
    for(const y of [.219,.421,1.07,2.56]){
      box(x,beam,w+.065,.93,y,y+.111,ashes,dark)
      box(x,beam,w+.073,.948,y+.092,y+.12,0xbc7547)
    }
  }
  for(let j=0;j<9;j++){
    const x=-2.64+(j+.5)*.387
    box(x,beam,.386,.647,1.132,2.583,mix(stone,ashes,rand()),dark)
    box(x,beam,.384,.816,1.101,1.247,j%2?teak:ashes,ink)
    for(const d of [-1,1]){
      const z=beam+.342*d
      const leaf=(u,w)=>[x+w*.163,1.41+.94*u,z+.033*d*sin(PI*u)]
      face([dark,0x74654b,0xc18f4f,0x815438],leaf(0,0),leaf(.35,1),leaf(1,0),leaf(.37,-1))
      const end=[x,2.04+rand()*.59,z+.158*d]
      const a=[x+.43*(rand()-.5),2.8,z]
      rod(a,end,.022,0x684535,5)
      vein(...end,.36)
    }
    vein(x,2.78,beam,.59)
  }
  for(const [w,y,h,tint] of [[.788,2.564,.106,teak],[.813,2.66,.039,0xe99a4d],[.942,2.7,.13,stone]])
    box(-1.62,beam,5.74,w,y,y+h,tint,stone)
  for(const side of [-1,1]){
    const z=beam+side*.432
    rod([-2.64,1.142,z],[.818,1.142,z],.019,0xe99843)
    for(let k=0;k<11;k++)rod([.8-.32*k,1.123,z],[.799-.32*k,1.062,z],.021,light)
  }
  finish('Banyan roots · drain to the rain well')
}

function runoff(c,z,x){
  const uniform={value:0},rain={value:0}
  const material=new T.ShaderMaterial({
    uniforms:{t:uniform,rain,strokes:{value:c.gardens.river?.strokes}},
    transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`
      varying vec2 at;
      void main(){
        at=uv;
        vec3 p=position;
        p.z+=.3*(1.-at.y)*(1.-at.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 at;
      uniform sampler2D strokes;
      uniform float t,rain;
      void main(){
        vec2 q=at+vec2(.012*sin(17.*at.y+t),t*1.34);
        float stream=texture2D(strokes,vec2(q.x*2.6,at.y*.14+t*.09)).r;
        float spatter=texture2D(strokes,vec2(q.x*5.3,q.y*.52)).b;
        float white=smoothstep(.42,.79,stream+.21*spatter);
        float side=1.-smoothstep(.27,.51,abs(at.x-.5));
        float hem=1.-smoothstep(.01,.09,at.y);
        float mist=side*(.08+.32*white+.33*spatter*white+hem*.3)*(.43+.57*rain);
        gl_FragColor=vec4(mix(vec3(.115,.52,.52),vec3(1.,.92,.71),white*spatter+hem*.37),mist);
      }`,
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(.679,1.321,3,14),material)
  mesh.position.set(x,.641,z)
  mesh.name='Rain spilling from the drain'
  c.root.add(mesh)
  return (t,level)=>{uniform.value=t;rain.value=level}
}

export function makeRun(c,inkwork){
  const pen=workshop(c.root,paint(c.gardens),p(0,0,0))
  figs(pen)
  const {box,face,rod,finish,rand}=pen
  // Displaced petals gather in the shelter of the causeway. Fine bright
  // edges at ankle height show how quickly the flood is gaining.
  for(let i=0;i<43;i++){
    const x=1.143,z=-4+i
    for(let j=0;j<4;j++){
      const u=x+.51*j
      box(u+.259,z+.488,.496,.964,.391,.432,rand()>.46?0x424750:0x4d5356,0x282537)
      for(let k=0;k<4;k++){
        const a=u+.17+.16*rand(),b=z+.13+.73*rand()
        const dx=.049+.11*rand()
        face([dark,0x57605a,0x686b61,ashes],[a,.4326,b],[a+dx,.4326,b+.038],
          [a+.049,.4326,b+.072],[a-.043,.4326,b+.058])
      }
    }
    box(x+.038,z+.501,.079,.992,.394,.441,i%2?teak:0x997449,dark)
    if(i%3===0)for(let j=0;j<8;j++){
      const x=1.124-.148*rand(),y=.429+.216*rand(),u=z+rand()
      rod([x,.012,u],[x+.045,y,u+.047],.011,moss,4)
      face([dark,jade,0xb5b248,moss],[x,.175,u],[x+.03,.361,u-.026],
        [x-.101,y,u-.011],[x-.018,.31,u+.02])
    }
  }
  // On the wall behind the bird, the water stain and a high patch of
  // borrowed light leave the bars readable against a cool background.
  for(let i=-9;i<10;i++){
    const x=i*.369
    for(let j=0;j<6;j++)box(x,32.486+j,.357,.974,.382,.427,0x54484a,ink)
  }
  inkwork.replace(finish('The keeper’s path · wet stone'),inkwork.paver)
  const water=[runoff(c,beam+.421,-2.33),runoff(c,beam+.471,.624)]
  return (t,level)=>{for(const sheet of water)sheet(t,level)}
}
