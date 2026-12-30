import {T,joint,surface,sin,PI,random,mix} from './paint.mjs'
import {livingPaint} from './wash.mjs'

// As in the native kingfisher, every vane has a folded and a spread
// attachment, and keeps its own shaft, pigment and tip through the beat.
// Work in millimetres facing +Z. The two wings mirror one rest mesh.
export function remiges(distant=false){
  const closed=[],open=[],g=joint(),rng=random(355)
  function feather(rest,flight,width,tint,long=false){
    const seed=rng()*12
    function vane(path,deployed){
      const [x,y,z,X,Y,Z]=path
      const a=deployed?X-x:Y-y,b=Z-z,len=Math.hypot(a,b)
      return surface(g,distant?6:long?19:11,distant?4:8,(u,w,i,j)=>{
        const t=1-(1-u)**1.26,h=w*2-1
        const r=width*(deployed?1:.81)*sin(PI*t)**.58*(1+.13*t)
        const bow=width*.23*sin(PI*t)
        const f=r*h*(1+.091*h+.043*sin(j+seed+i*1.57))+bow
        const lift=r*(.46-.31*h*h)+.62*sin(t*PI)-.13*h
        const color=tint(t,h)
        const value=(.55+.54*t+.073*sin(i*3.9+.89*j+seed))*
          (1-.14*h*h)*(h===0?1.26:1)
        return [mix(x,X,t)+(deployed?-b*f/len:lift),
          mix(y,Y,t)+(deployed?lift:-b*f/len),z+b*t+a*f/len,color,value]
      }).geometry
    }
    if(!distant)closed.push(vane(rest,false))
    open.push(vane(flight,true))
  }
  function panel(fold,flight){
    const skin=sample=>surface(g,distant?16:36,distant?10:21,sample).geometry
    if(!distant)closed.push(skin(fold))
    open.push(skin(flight))
  }
  function finish(){
    const spread=T.mergeGeometries(open).scale(.001,.001,.001)
    if(distant)return spread
    const folded=T.mergeGeometries(closed).scale(.001,.001,.001)
    folded.setAttribute('flight',spread.attributes.position)
    folded.setAttribute('deployed',spread.attributes.normal)
    // Culling uses the rest vertices. Bound both poses, including the
    // wrist when the wing sweeps behind the shoulder on recovery.
    spread.computeBoundingSphere()
    folded.computeBoundingSphere()
    const edge=g=>g.boundingSphere.center.length()+g.boundingSphere.radius
    folded.boundingSphere=new T.Sphere(new T.Vector3(),Math.max(edge(folded),edge(spread))*1.17)
    return folded
  }
  return {feather,panel,finish}
}

// The wrist lags the shoulder on recovery. Sweep back around the wrist,
// preserving the length of the outer primaries as the elbow closes.
export function wings(root,geometry,{shoulder,wrist,height,socket,names}){
  const beat=Float32Array.of(1,0,0,0)
  const material=livingPaint({beat:{value:beat},joints:{value:Float32Array.of(
    shoulder*.001,wrist*.001,height*.001,socket*.001)}},
    'attribute vec3 flight,deployed;uniform vec4 beat,joints;',`
    float upper=joints.y-joints.x;
    float f=smoothstep(joints.y-.15*upper,joints.y+upper,flight.x);
    float r=beat.y+beat.z*f,k=beat.w*f;
    float c=cos(r),s=sin(r),a=cos(k),b=sin(k);
    float x=flight.x-joints.y, y=flight.y-joints.z, z=flight.z-joints.w;
    float span=x*a+z*b;
    vec3 tip=vec3(joints.x+upper*cos(beat.y)+span*c-y*s,
      joints.z+upper*sin(beat.y)+y*c+span*s,joints.w+z*a-x*b);
    float d=deployed.x*a+deployed.z*b;
    vec3 ns=vec3(d*c-deployed.y*s,deployed.y*c+d*s,deployed.z*a-deployed.x*b);
    p.xyz=mix(p.xyz,tip,beat.x);
    n=mix(n,ns,beat.x);
  `)
  for(const side of [-1,1]){
    const wing=new T.Mesh(geometry,material)
    wing.name=(names??['Near wing','Far wing'])[side<0?0:1]
    wing.scale.x=side
    root.add(wing)
  }
  return beat
}
