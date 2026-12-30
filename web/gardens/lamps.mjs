import * as T from '../vendor/three.js'
import { masonry } from './build.mjs'
import { tanks, palaceHall, north, west, scale } from './plan.mjs'
import { villageSites, doorway } from './village.mjs'

// Shallow brass lamps along the tank, the palace landing and the village
// verandas. Wick positions come from the actual lip of each turned bowl.
export function lampStands(group,material,height,{lamplight,seconds}){
  const batch=masonry(group,material), wicks=[]
  function lamp(x,y,z,r){
    const u=768-x/scale,v=512-z/scale
    const count=12
    function point(i,w,h){
      const a=i*Math.PI/6
      return [u+w*r*Math.cos(a)/scale,y+r*h,v+w*r*Math.sin(a)/scale]
    }
    let last
    for(const [w,h,ink] of [
      [.72,-.12,0x522132],[.72,.14,0xfca936],[.38,.31,0x6d2c24],
      [.28,.65,0xd17824],[.98,1.06,0xb24f1e],[1,1.16,0xffd564],[.84,1.09,0x6d2921],
    ]){
      const row=Array.from({length:count},(_,i)=>point(i,w,h))
      if(last)for(let i=0;i<count;i++){
        const j=(i+1)%count
        const sun=i===1 || i===8
        const lip=sun ? 0xffda87 : i>4 && i<9 ? ink : 0x6e3722
        batch.gradient([0x592132,ink,lip,ink],last[i],last[j],row[j],row[i])
      }
      last=row
    }
    batch.face(0x793c14,...last)
    wicks.push(x,y+1.18*r,z,r)
  }

  const [u,v,w,d,y]=tanks[0]
  for(const side of [-1,1]){
    for(let j=-5;j<=5;j++){
      const tier=Math.abs(j)%2?3:1
      const h=y*(1-tier/tanks[0][5])+.07
      lamp(west(u+j*22),h,north(v+side*(d/2-1.8*tier-.92)),.19)
    }
    for(let j=-3;j<=3;j++){
      lamp(west(u+side*(w/2-2.72)),y*5/6+.07,north(v+j*19),.18)
    }
    for(const delta of [6.6,10.9,16.3,23.8,32.7]){
      const x=palaceHall.x+side*delta,z=north(255)
      lamp(x,height(x,z),z,.27)
    }
  }
  for(const [i,site] of villageSites.entries()){
    for(const side of [-1,1]){
      const [u,v]=doorway(site,.46)
      const x=west(u)+side*1.28*Math.cos(site[3]),z=north(v)+side*1.28*Math.sin(site[3])
      lamp(x,height(x,z),z,i%3===0?.205:.155)
    }
  }
  batch.finish('Brass oil bowls',false)

  const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  geometry.setAttribute('wick',new T.InstancedBufferAttribute(new Float32Array(wicks),4))
  geometry.instanceCount=wicks.length/4
  const glow=new T.ShaderMaterial({
    uniforms:{lamplight,seconds},side:T.DoubleSide,forceSinglePass:true,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 wick;
      uniform float seconds;
      varying vec2 point;
      varying float flicker;
      void main(){
        float phase=wick.x*1.9+wick.z;
        flicker=.87+.082*sin(seconds*4.5+phase)+.048*cos(seconds*9.+phase);
        vec4 eye=viewMatrix*vec4(wick.xyz,1.);
        // In the mirror the screen's up vector is reversed.
        vec2 up=vec2(viewMatrix[1].xy);
        eye.xy+=up*wick.w*.59*flicker;
        float spread=1.+.86*smoothstep(9.,65.,-eye.z);
        eye.xy+=position.xy*wick.w*8.*spread;
        point=position.xy;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec2 point;
      varying float flicker;
      uniform float lamplight;
      void main(){
        float r=length(point);
        float flame=length(vec2(point.x*1.56,point.y*.78/flicker));
        vec3 core=vec3(1.,.94,.55)*(1.-smoothstep(.025,.088,flame));
        vec3 halo=vec3(1.,.387,.041)*exp(-4.9*r)*(1.-smoothstep(.55,1.,r));
        gl_FragColor=vec4(core+halo,lamplight*flicker);
      }`
  })
  const lights=new T.Mesh(geometry,glow)
  lights.frustumCulled=false
  lights.visible=false
  lights.name='Lamplight on the river'
  lights.renderOrder=409
  group.add(lights)
  return lights
}
