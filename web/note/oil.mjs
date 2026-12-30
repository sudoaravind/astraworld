import * as T from '../vendor/three.js'
import {workshop,paint,teak,light,gold} from '../story/landmark-paint.mjs'

// A wick, a brass saucer and a very local glow. Source positions also
// supply the depth-aware wash on nearby walls and clothing.
export function wicks(c,points){
  const {turned,finish,rod}=workshop(c.root,paint(c.gardens),{x:0,y:0,z:0})
  for(const [x,y,z,r,hook] of points){
    if(!hook)continue
    if(hook<y)turned(x,hook,z,[[0,.127,teak],[.032,.152,gold],[.115,.072,teak],
      [.183,.051,gold],[y-hook-.244,.032,teak],[y-hook-.145,.048,gold],[y-hook-.13,.081,teak]],12)
    else for(const s of [-1,1]){
      rod([x+.096*s,y-.086,z],[x+.035*s,y+.21,z],.005,gold)
      rod([x+.035*s,y+.21,z],[x,hook,z],.005,teak)
    }
    turned(x,y,z,[[-.144,.021,teak],[-.108,.079,gold],[-.077,.102,teak],
      [-.062,.128,gold],[-.054,.126,light],[-.054,.078,0xde6224],[-.031,.004,0xff8e19]],17)
    turned(x,y,z,[[-.047,.012,0xff631b],[-.008,.028,0xffcd39],[.019,.018,0xffefa3],[.089,.002,0xfff5bc]],12)
  }
  finish('Oil lamps · hand-beaten brass')
  const glow=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
    vertexShader:`varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*(modelViewMatrix*instanceMatrix*vec4(.0,.0,.0,1.)+vec4(position.xy,.045,.0));
      }`,
    fragmentShader:`varying vec2 p;
      void main(){
        float a=dot(p,p);
        float wick=exp(-643.*a);
        float blush=(.176*exp(-6.87*a)+.29*exp(-37.*a))*(1.-smoothstep(.41,1.,a));
        gl_FragColor=vec4(vec3(1.,.472,.111)*blush+vec3(1.,.81,.47)*wick,1.);
      }`
  })
  const lightSpill=new T.InstancedMesh(new T.PlaneGeometry(2,2),glow,points.length)
  let i=0
  const matrix=new T.Matrix4()
  for(const [x,y,z,,hook] of points)if(hook)lightSpill.setMatrixAt(i++,matrix.makeTranslation(x,y,z))
  lightSpill.count=i
  lightSpill.name='Light on the mist'
  c.root.add(lightSpill)
  return new Float32Array(points.flatMap(p=>p.slice(0,4)))
}
