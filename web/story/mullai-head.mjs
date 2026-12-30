import {patch,joint,clamp,tau,sides,samples,section,mix,rosette} from './mullai-mesh.mjs'
const {sin,cos,abs,sqrt,exp,max,PI}=Math

// Coordinates on the near cheek of the original three-quarter painting.
// The axes are the projections of the head's right, down and forward axes
// when she's looking up at the bird. Bake once, never project from the camera.
function paint(x,y,z){
  return [300+.68754*x-.41688*y-.59456*z,273+.24687*x+.90421*y-.34852*z]
}

// Sections from forehead to chin. Depth at the centre, under the pupil
// and across the cheek is independent of the outline at the temples.
const sections=[
  [-72, 9,  9, 6,  3,-2],[-64,26,27,22,14,-1],[-55,35,34,30,19,0],
  [-46,40,38,38,27,1],[-38,40,41,39,28,0],[-32,41,41,38,28,0],
  [-27,41,41,39,30,0],[-22,42,41,40.5,31,0],[-16,45,41,42,36,0],
  [-10,45,41,42,36,0],[-4,44,40,40,34,0],[2,42,40,38,32,0],
  [8,39,40,37,30,1],[15,32,44,38,27,4],[20,24,41,36,24,8],
  [24,16,34,30,23,13],[26,11,28,25,21,15],[27,0,21,21,21,21]
]
const nose=[[-36,0,5],[-24,1.6,4],[-14,8,5],[-10,10,5.6],[-7,8,5],[-5,3,6],[-3,0,6]]
const mound=(x,y)=>exp(-x*x-y*y)
function surface(row,x,y){
  const [w,centre,inner,outer,side]=row
  const [height,radius]=section(nose,y)
  const t=abs(x)/max(w,.001)
  const depth=t<.41?mix(centre,inner,(t/.41)**1.65):
    t<.68?mix(inner,outer,(t-.41)/.27):mix(side,outer,sqrt((1-t)/.32))
  return depth+height*exp(-((x/radius)**2))+4.1*mound((abs(x)-7)/4,(y+9)/3)
    +1.2*mound(x/13,(y-2)/4)-1.6*mound((abs(x)-17)/3,(y+2)/5)
}

// Paint the eyes in head coordinates on the sculpted sockets. The source
// only shows one complete eye. Copy its lid shape, but move both irises
// together so the eyes converge on Pip instead of mirroring the gaze.
function paintGaze(shader,eyes){
  shader.uniforms.expression=eyes
  const varying='varying vec2 vFace;\n'
  shader.vertexShader='attribute vec3 rest;\n'+varying+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vFace = vec2(rest.x,-rest.y);`)
  shader.fragmentShader='uniform vec2 expression;\n'+varying+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float x = abs(vFace.x);
    float y = vFace.y;
    if (y > -36.0 && y < -15.0 && x > 5.0 && x < 36.0){
      float t = (x-18.4)/10.2;
      float mid = -24.0-1.3*t;
      float arch = max(0.0,1.0-t*t);
      float top = mid - arch*(4.85-1.1*t);
      float base = mid + 1.14*arch;
      top = mix(top,base,expression.x);
      float cover = max(abs(t)*.75, abs(y+25.7)/8.3);
      vec3 wash = texture2D(map,vec2(.595+.016*t, .754-.0003*(y+26.0))).rgb;
      wash *= .83+.15*t+.06*(y+26.0);
      vec3 ink = vec3(.014,.007,.009);
      vec3 iris = mix(vec3(.029,.011,.009),vec3(.19,.066,.019),smoothstep(-1.,3.,y+25.35));
      float aa = clamp(fwidth(y)*.6,.45,1.24);
      vec3 sclera = mix(vec3(.16,.059,.027),vec3(.79,.545,.335),smoothstep(top-.6,base+.02,y));
      vec2 pupil = vec2(sign(vFace.x)*(x-16.4)+expression.y,y+25.35);
      float r = length(pupil);
      sclera=mix(sclera,iris,1.-smoothstep(5.0-aa,5.0+aa,r));
      sclera=mix(sclera,ink,1.-smoothstep(3.3-aa,3.3+aa,r));
      sclera+=vec3(.89,.67,.44)*(1.-smoothstep(.2,1.12,length(pupil-vec2(-1.05,-.55))));
      float lower=smoothstep(-aa,aa,base-y);
      wash*=1.-.24*exp(-2.*abs(base+.75-y))*arch;
      float upper=smoothstep(-aa,aa,y-top);
      vec3 color=mix(wash,sclera,lower*upper*(1.-smoothstep(.92,1.0,abs(t))));
      float lash=abs(y-top+max(0.,t-1.)*5.);
      float width=1.49*(1.-smoothstep(.68,1.42,t))*smoothstep(-1.08,-.45,t);
      color=mix(color,ink,(1.-smoothstep(width-aa,width+aa,lash))*smoothstep(0.,.36,width));
      diffuseColor.rgb = mix(color,diffuseColor.rgb,smoothstep(.76,1.18,cover));
    }`)
}

function complexion(head){
  const face=patch(head,'Smile and eyelids')
  const flex=[]
  const columns=96
  face.grid(columns,99,(u,v,i,j)=>{
    const y=-72+99*v,row=section(sections,y)
    const x=row[0]*sin((u-.5)*PI),r=abs(x),z=surface(row,x,y)+1.9*mound((r-19)/9,(y+25)/5)
    const [px,py]=paint(r,y,z-3*mound(x/15,(y-15)/8))
    const lid=clamp((16-abs(r-19))/5)*clamp((12-abs(y+26))/6)
    const lips=mound(x/14,(y-1)/6)
    if(lid||lips>.003)flex.push([3*(j*(columns+1)+i),lid,lips,x,y])
    const light=clamp(-x/12)
    const highlight=1.42*mound((x+25)/13,(y+15)/9)+2.6*mound((x+11)/11,(y-13)/7)
      +1.04*mound((x+3)/4,(y+13)/4)
    const blush=mound((r-27)/13,(y+11)/7)
    const shade=1.15+light*.26+highlight-.59*clamp((y-16)/4)
    const glow=.54*mound((x+22)/8,(y+15+.28*(x+22))/2.1)+.83*mound((x+3)/2,(y+12)/2)
    return [x,y,z,clamp(px,257,335),clamp(py,206,293),
      [shade+.34*blush+glow,shade-.16*blush+glow,shade-.07*blush+glow*.66]]
  })
  const mesh=face.finish()
  mesh.material=mesh.material.clone()
  const eyes={value:[0,0]}
  mesh.material.onBeforeCompile=shader=>paintGaze(shader,eyes)
  const skin=mesh.geometry.attributes.position
  const copy=skin.clone()
  mesh.geometry.setAttribute('rest',copy)
  const rest=copy.array
  let moving=false
  return (blink,sing,reach)=>{
    eyes.value[0]=blink
    eyes.value[1]=reach*1.24
    if(!moving && !blink && !sing)return
    moving=!!(blink||sing)
    if(!moving){
      skin.array.set(rest)
      skin.needsUpdate=true
      return
    }
    for(const [i,lid,mouth,x,y] of flex){
      const purse=mouth*sing
      skin.array[i]=rest[i]-.31*x*purse
      skin.array[i+1]=rest[i+1]+lid*blink*.12*(y+23.8)-.45*purse
      skin.array[i+2]=rest[i+2]+purse*1.9-lid*blink*.66
    }
    skin.needsUpdate=true
  }
}

function coiffure(head){
  const b=patch(head,'Centre part and low knot')
  b.dab(0,-24,-25,55,55,54,350,246,15,17,.91,32,24)
  for(const s of sides){
    b.grid(48,22,(u,v)=>{
      const a=PI*u,edge=.85-.23*sin(a*3)-1.5*clamp((a-.52)/1.76)
      const h=mix(edge,PI/2,v)
      const wave=sin(25*v-2*a+sin(a*6))
      const r=cos(h)*(1+.015*wave+.018*cos(13*a+v*4))
      const x=51*sin(a)*r,y=-25-53*sin(h),z=-8+55*cos(a)*r
      const sheen=clamp((wave-.3)*2)*clamp(1.3-abs(a-.94)*1.5)*sin(PI*v)
      const ink=.86+.15*wave+.16*sin(h)
      return [s*x,y,z,350+13*sin(4*a+v),244+14*cos(a*3-3*v),
        [ink+.58*sheen,ink+.47*sheen,ink+.16+.39*sheen]]
    })
    b.dab(40*s,-2,2,5,10,8,335,282,4,4,1.1,13,10)
  }
  b.dab(34,13,-89,36,33,38,350,248,13,17,1.02,22,16)
  for(const s of sides){
    b.dab(s*12,-65,6,15,10,22,353,238,12,16,1.2,18,9)
  }
  for(let i=-2;i<=2;i++){
    const d=i*8,r=sqrt(31*31-d*d)
    b.tube(samples(28,t=>[34+r*sin(tau*t),13+d+7*sin(tau*t),-87+r*cos(tau*t),5.6]),350,248,12,16,.86,8)
  }
  for(let i=0;i<19;i++){
    const a=tau*i/19,x=31+35*sin(a),y=20+31*cos(a),z=-58+18*sin(a)-4*cos(a*3+1)
    const size=1+.17*sin(5*a)+.11*cos(7*a)
    for(let j=0;j<5;j++){
      const p=a*2+tau*j/5
      b.dab(x+5.6*sin(p),y+5.6*cos(p),z+4*cos(p),4.7*size,5.5*size,5.2*size,392,614,6,5,1.7+.43*sin(2*i+j),8,5)
    }
    b.dab(x+5*sin(a),y+4*cos(a),z+5,2.6,2.6,2.6,321,618,3,4,1.32,6,4)
  }
  b.finish()
}
function bell(head,s){
  const hook=joint(head,'Jhumka',42*s,7,1+6*s)
  const b=patch(hook,'Gold bells')
  rosette(b,0,0,0,4.6)
  b.tube([[0,2,0,1.3],[0,5,0,.95],[0,7,0,1.3]],326,297,1,2,1.1)
  b.grid(24,7,(u,v,i,j)=>{
    const a=tau*u,flute=cos(8*a),r=1+(7+.46*flute)*sin(v*PI*.51)
    const shine=1.19-.4*sin(a)+.33*flute
    return [r*sin(a),5+8*v,r*cos(a),321+4*sin(a),614+11*v,shine*(j===5?.31:j===6?1.63:1)]
  })
  for(let j=0;j<8;j++)b.dab(6.6*cos(tau*j/8),13.6,6.6*sin(tau*j/8),1.5,1.9,1.5,326,301,3,.9,1.45,7,4)
  b.dab(0,15,0,2.65,3.6,2.65,369,321,3,2,1.78,8,5)
  b.finish()
  return hook
}

export function makePortrait(head){
  const animate=complexion(head)
  coiffure(head)
  const earrings=sides.map(s=>bell(head,s))
  return (blink,sing,reach)=>{
    for(const e of earrings)e.rotation.set(-head.rotation.x,0,-head.rotation.z)
    animate(blink,sing,reach)
  }
}
