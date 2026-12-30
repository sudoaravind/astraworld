import {patch,clamp,tau,mix,section,samples,rosette} from './mullai-mesh.mjs'
const {sin,cos,PI,max,min,abs}=Math

// x coordinates and the front contours follow the painted full-length study.
// The hip pivot is (284,490). Back sections continue the same weave around
// the body, with a separate free end falling from the left shoulder.
const chest=[
  [249,272,320,22,22],[282,269,325,27,25],[295,267,325,29,29],
  [302,264,328,33,34],[310,235,350,40,44],[318,210,365,47,51],
  [333,203,378,57,57],[355,202,380,68,59],[379,200,381,81,63],
  [399,203,376,82,65],[424,208,370,73,66],[450,215,364,66,65],
  [470,211,364,72,65],[491,198,370,80,72],[519,193,374,84,78]
]
function across(a){
  return .5+.5*(.48*sin(a)+.52*Math.asin(sin(a))*2/PI)
}

function trunk(a,y,extra=0){
  const [l,r,front,back]=section(chest,y)
  const c=cos(a),s=sin(a)
  return [mix(l,r,.5+.5*s)-284+extra*s,y-490,((c>0?front:back)+extra)*c]
}
// A continuous necklace lies across the clavicle, clear of the seam.
const pendantAngle=-.015
function neckline(a){
  const s=sin(a)
  const c=max(0,cos(a-pendantAngle))
  return 296+9*c**3+36*c**(15-12*min(0,s))
}

// Broken warm ridges against a cooler underpainting. These are linear
// pigment multipliers baked into the cloth, so they travel with each fold.
function silkLight(k,fold,sun){
  const glint=clamp((fold-.38)*2)*sun,shadow=clamp(.43-fold)
  return [k*(1+.64*glint-.28*shadow),k*(1.06+.46*glint-.13*shadow),k*(1.1+.18*glint+.09*shadow)]
}

export function makeBodice(spine){
  const b=patch(spine,'Crossed silk')
  const neck=patch(spine,'Throat and collar')
  neck.grid(112,27,(u,t)=>{
    const a=tau*u,y=mix(249,neckline(a),t)
    const side=sin(a),light=clamp((-side-.48)*4)
    const shade=.72+.17*cos(a)-.13*side+.27*t-.33*clamp((309-y)/13)
    return [...trunk(a,y),294+17*side-5*light,309+15*t+1.7*sin(5*a),shade+.37*light]
  })
  for(const side of [-1,1]){
    neck.tube(samples(64,t=>{
      const a=(1-t)*PI*side+pendantAngle
      return [...trunk(a,neckline(a)-1,1.5),1.65]
    }),326,300,4,1,1.46)
    for(const [arc,r] of [[.105,2.5],[.18,2.9],[.244,2.4],[.3,2.8],[.36,2.2],[.42,2.5],[.49,2]]){
      const a=side*arc+pendantAngle
      const [x,y,z]=trunk(a,neckline(a)-1,2.4)
      neck.dab(x,y,z,r,r+.5,r,321,618,4,6,1.56+.34*cos(arc*27),7,4)
    }
  }
  const [x,y,z]=trunk(pendantAngle,neckline(pendantAngle)+1,4)
  rosette(neck,x,y,z,7.5)
  neck.dab(x,y+9.6,z+4,2.3,3.2,2.5,369,321,3,2,1.9,8,5)
  neck.finish()
  b.grid(112,48,(u,t)=>{
    const a=tau*u,y=mix(neckline(a),506,t)
    const k=.81+.28*cos(a)-.16*sin(a)+.13*cos(12*a+7*t)
    return [...trunk(a,y),221+14*sin(a*3+.45*tau*t),319+28*sin(t*4.6)**2,k]
  })

  // Explicit selvedges keep the two gold stripes on the outer folds, even
  // where the fabric turns over the shoulder. Last pair is the painted span.
  const sash=[
    [0,324,.57,1.44,340,367,345],[.08,339,.335,1.26,326,371,348],
    [.18,348,.17,1.25,300,379,349],[.32,360,-.06,1.22,275,376,366],
    [.48,383,-.4,1.04,249,371,390],[.63,403,-.77,.99,225,365,416],
    [.81,444,-1.47,.97,216,356,449],[.93,469,-1.7,.77,204,350,468],[1,494,-1.77,.63,209,338,490]
  ]
  function silk(u,t,offset=0){
    const [y,l,r,left,right,py]=section(sash,t)
    const a=mix(l,r,u),wave=sin(24*u-5*t)+.41*sin(44*u+2*t)
    const [x,h,z]=trunk(a,y,9+2.5*wave+offset+6*sin(PI*t)**2-4*clamp((t-.81)*6))
    const shoulder=clamp(1-t/.17)
    return [mix(x,56+37*u+offset,shoulder),mix(h,-173+22*u-5*sin(PI*u),shoulder),
      mix(z,54-19*u+2*wave+offset,shoulder)+6*clamp((.24-t)*5),mix(left,right,u),py,1.09+.21*wave-.23*clamp(-cos(a))]
  }
  b.grid(49,50,(u,t)=>{
    const [x,y,z,px,py,k]=silk(u,t)
    return [x,y,z,px,py,silkLight(k,sin(24*u-5*t),.74+.26*sin(32*t+11*u))]
  })
  b.grid(6,35,(u,v)=>{
    const t=v*.79
    const [x,y,z,,,shade]=silk(u*mix(.2,.056,v),t,1.4)
    return [x,y,z,279+44*t,635+u*32-24*t,shade*(1+.27*cos(49*t)+.58*sin(PI*3*u))]
  })
  // Carry the narrow gold edge through the turn at the shoulder.
  b.grid(6,50,(u,t)=>{
    const [x,y,z,,,shade]=silk(1-(1-u)*mix(.31,.061,clamp(t*1.7)),t,2)
    return [x,y,z,279+44*t,634+u*33-24*t,shade]
  })
  // Widen the free end as it falls, carrying both woven borders over the
  // shoulder. The scalloped lower edge catches light on the raised pleats.
  b.grid(48,40,(u,t,i,j)=>{
    const ripple=sin(24*u-5*t)+.42*cos(44*u)
    const [x,y,z]=silk(u,0)
    const fold=clamp(t*6)
    const w=mix(36,69,t),edge=min(i,48-i)
    const p=[mix(x,74-52*t+w*(u-.5),fold),y+237*t-17*sin(PI*fold)+t*(9*u+5*ripple),
      mix(z,-69-44*t+7*ripple,fold)]
    const k=.94+.22*ripple
    if(edge<=5 || j>=36){
      const red=edge<2 || j>=39
      return [...p,318+5*sin(17*t+8*u),red?638:619,k*(edge===4 || j===37?1.64:1.02)]
    }
    return [...p,235+104*u+22*(1-t),410+58*t-43*u,silkLight(k,ripple,.74)]
  })
  b.finish()
}
// The profile narrows under the waist tuck, then opens toward the forward foot.
// Last two columns mark the visible dye on either side of the hand and basket.
const skirt=[
  [441,219,355,66,220,355],[454,212,357,74,213,354],[468,210,366,80,207,360],
  [484,208,376,86,211,367],[504,188,388,93,195,365],[532,176,399,94,183,367],
  [566,172,403,100,178,362],[594,160,408,102,167,358],[618,158,412,101,166,351],
  [647,154,412,97,160,349],[680,158,403,95,164,350],[726,152,404,93,164,392],
  [768,153,401,95,161,390],[816,148,383,98,154,375],[861,157,379,100,161,371],
  [924,148,381,107,163,371]
]
const hem=[[0,861],[.09,878],[.32,897],[.52,909],[.6,914],[.67,896],[.8,884],[.99,867],[1,864]]
const templePoints=[0,4,14,4]
function wrap(a,y){
  const s=sin(a),c=cos(a),[l,r,d,left,right]=section(skirt,y)
  const t=clamp((y-465)/428)
  const gather=clamp((y-443)/76)
  const fold=a*10-3.4*t+.62*sin(4*a+6*t)
  const flutes=(sin(fold)+.42*sin(fold*2+1))*gather
  const x=mix(l,r,.5+.5*s)+s*(4*flutes+2*sin(.14*y+3*a))
  const z=(d+9*clamp((532-y)/46)*clamp((y-454)/30)+flutes*(6+6*t)+3*cos(.13*y+5*a))*c
  const turn=abs(s)**3
  const span=mix(across(a),.5+.5*s,.38)
  const px=mix(left,right,span)+13*clamp((y-506)/86)*clamp((804-y)/57)*clamp((c-.17)*2)+(c<0?1:-1)*turn*min(10,abs(c)*26)
  const py=y+7*clamp((y-460)/35)*clamp((800-y)/150)+7*sin(a*9+2*y/147)*turn*clamp((842-y)/49)
  const edge=clamp((947-px*.91-y)/12)
  const fall=10*gather*edge*clamp((y-490)/125)*clamp(c*3)
  const light=1.04+.23*flutes+.06*cos(3*a)-.18*clamp(-c*6)-.14*abs(s)**5
  const sun=(.68-.36*s)*(.74+.26*sin(36*t+7*a))
  return [x-284,y-490,z+fall,px,py,silkLight(light,flutes,sun)]
}

export function makeSari(hips){
  const b=patch(hips,'Pleated sari and lifted hem')
  // Share the edge positions with the woven temple points. Duplicating
  // the two seam rows lets the pigment change without a floating overlay.
  b.grid(100,71,(u,t,i,j)=>{
    const a=tau*u,[end]=section(hem,across(a))
    if(j<58)return wrap(a,mix(441,end-60,j/57))
    const tip=end-39-templePoints[i%4]
    if(j===58)return wrap(a,tip)
    if(j>=63)return wrap(a,mix(end-31,end,(j-63)/8))
    const row=j-59
    const [x,h,z,,,light]=wrap(a,[tip,end-36,end-33,end-31][row])
    const k=[.72,1.22,.85,.43][row]*(.83+.19*cos(a*25)+.14*sin(a*11))
    return [x,h,z,319+4*sin(7*a),614+4*row,light.map(c=>c*k)]
  })
  const skirtMesh=b.finish(),p=skirtMesh.geometry.attributes.position,base=p.array.slice()
  let last=0
  return (stride,bend,sit)=>{
    if(!stride&&!bend&&!last)return
    last=abs(stride)+bend
    for(let i=0;i<base.length;i+=3){
      const x=base[i],y=base[i+1],z=base[i+2]
      const t=clamp(-y/400),lap=clamp(-y/210)
      const depth=clamp((z+96)/192)
      p.array[i]=x+stride*13*t
      p.array[i+1]=y+t*abs(stride)*20+sit*lap*(148+62*depth)+(bend-sit)*(lap*94+86*t)
      p.array[i+2]=z+stride*t*x*.54+sit*lap*(94+71*depth)+(bend-sit)*lap*(115*depth-33)
    }
    p.needsUpdate=true
  }
}
