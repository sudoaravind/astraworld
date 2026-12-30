import {DataTexture,RepeatWrapping,LinearMipmapLinearFilter,LinearFilter} from './vendor/three.js'

// A repeating sheet of curved, flat-brush impressions. RG carries the pull
// towards the paint in the middle of a dab, B the light/dark of its load,
// and A the raised edge and separate hairs left behind by the brush.
export function brushSheet(){
  const n=512, data=new Uint8ClampedArray(n*n*4)
  let seed=27646
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const {abs,cos,sin,max,min}=Math
  const clamp=x=>min(1,max(0,x))
  data.fill(128)
  function stroke(x,y,a,length,width,load,opacity){
    const c=cos(a),s=sin(a), bend=(roll()-.5)*width*.95
    const taper=roll()-.5,slant=roll()-.5,grain=roll()*6.28
    // Dry tufts stop short of the tip. A few longer hairs split away.
    const hairs=Array.from({length:Math.ceil(width*2)+2},()=>({
      start:.67+.38*roll(),end:.71+.34*roll(),pressure:.64+.43*roll(),ink:roll()-.5,
    }))
    const dx=Math.ceil(abs(c)*length+2*abs(s)*width)+1
    const dy=Math.ceil(abs(s)*length+2*abs(c)*width)+1
    for(let j=-dy;j<=dy;j++)for(let i=-dx;i<=dx;i++){
      const u=(i*c+j*s)/length
      if(abs(u)>1.07)continue
      const across=j*c-i*s-bend*(1-u*u)
      const v=across/width
      if(abs(v)>1)continue
      const hair=hairs[Math.floor(across+width)]
      const t=u+v*slant*.32
      const limit=(t<0?hair.start:hair.end)-.12*v*v
      const side=.83+.45*t*taper-.28*t*t+.046*sin(4*t+grain)
      const cover=clamp((side-abs(v))*width)*clamp((limit-abs(t))*length)
      if(!cover)continue
      const rim=clamp(1-abs((side-v)*width-1.6)*.74)
      const alpha=clamp(opacity*cover*hair.pressure)
      const base=(((x+i)&(n-1))+n*((y+j)&(n-1)))*4
      const k=load+.18*hair.ink+.10*sin(3*u+grain)+.26*rim
      const ridge=.44*hair.ink+.36*rim-.20*clamp((abs(t)-.66)*4)+.08*(roll()-.5)
      data[base]+=alpha*(128-3.9*i-data[base])
      data[base+1]+=alpha*(128-3.9*j-data[base+1])
      data[base+2]+=alpha*(128+105*k-data[base+2])
      data[base+3]+=alpha*(128+208*ridge-data[base+3])
    }
  }
  for(let i=0;i<275;i++){
    const x=roll()*n,y=roll()*n
    const a=.36*sin(x*.07363)+.42*cos(y*.04909)+(roll()-.5)*1.43
    const length=14+roll()*19, width=3.4+roll()*7.6
    const load=(roll()-.5)*1.9
    for(let j=0;j<5;j++){
      const u=(roll()-.5)*length*2, v=(j-2)*width*1.04
      stroke(Math.round(x+u*cos(a)-v*sin(a)),Math.round(y+u*sin(a)+v*cos(a)),
        a+.33*(roll()-.5),length*(.58+roll()*.8),width*(.52+roll()*.66),
        load*.64+.9*(roll()-.5),.72+.28*roll())
    }
  }
  const sheet=new DataTexture(new Uint8Array(data.buffer),n,n)
  sheet.wrapS=sheet.wrapT=RepeatWrapping
  sheet.minFilter=LinearMipmapLinearFilter
  sheet.magFilter=LinearFilter
  sheet.generateMipmaps=sheet.needsUpdate=true
  return sheet
}
