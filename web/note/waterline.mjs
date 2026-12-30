import * as T from '../vendor/three.js'
import {paint} from '../story/landmark-paint.mjs'

// The valley's water is painted into the background, with no depth plane.
// Do not project the submerged portion of a solid in front of its reflection.
export function wetted(gardens){
  const mat=paint(gardens)
  mat.fragmentShader=mat.fragmentShader.replace('void main(){',`void main(){
    float height=world.y+.006*sin(dot(world.xz,vec2(21.,8.)));
    if(height<0.) discard;
  `).replace('gl_FragColor=vec4(throughMist(c,d,world.y),1.);',`
    c=mix(c*vec3(.55,.74,.83),c,smoothstep(.012,.074,height));
    c=mix(c,vec3(.66,.84,.75),.63*(1.-smoothstep(.004,.012,height)));
    gl_FragColor=vec4(throughMist(c,d,world.y),1.);`)
  return mat
}

// The shadow stays on the surface when the skiff rolls. Break the long
// edge against the reflected sky with a narrow moving band of foam.
export function waterline(parent,width,length,still=false){
  const clock={value:0},speed={value:0}
  const surface=new T.Mesh(new T.PlaneGeometry(width,length),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock,speed},
    vertexShader:`
      varying vec2 p;
      void main(){
        p=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float clock,speed;
      void main(){
        float t=clock*2.34;
        vec2 q=p;
        float swell=sin(27.*p.y+sin(p.x*8.+t)-t);
        float broken=swell*.013+.012*cos(53.*p.y+sin(t+23.*p.x)+t)+.009*sin(86.*p.x+t);
        q.x+=broken;
        float d=length(q*vec2(1.45,1.12));
        float deep=exp(-4.2*d*d);
        float bow=abs(q.x)-.31*(1.-q.y*q.y);
        float front=smoothstep(.0,.13,q.y+.91)*(1.-smoothstep(.45,.82,q.y));
        float wave=cos(bow*55.+swell-3.1*t);
        float light=front*smoothstep(.7,1.,wave)*(1.-smoothstep(.16,.48,bow))*smoothstep(.04,.091,bow);
        float wake=smoothstep(.21,.92,speed);
        float gap=abs(cos(9.*p.y+t+.7*sin(p.x*18.+p.y*31.-t)));
        float edge=light*(.13+.67*wake)*gap;
        float opacity=(1.-smoothstep(.81,1.,d))*.76*deep;
        gl_FragColor=vec4(mix(vec3(.02,.095,.091),vec3(.76,1.,.93),smoothstep(.0,.139,edge)),
          min(.79,opacity+edge)*(1.-smoothstep(.88,1.,abs(q.y))));
      }`,
  }))
  surface.name=still?'Sheltered water':'Waterline · pressure at the bow'
  surface.rotation.order='YXZ'
  surface.rotation.x=-Math.PI/2
  surface.renderOrder=1
  parent.add(surface)
  return (point,yaw,t,rate)=>{
    surface.position.set(point.x,.018,point.z)
    surface.rotation.y=yaw
    clock.value=t
    speed.value=rate
  }
}
