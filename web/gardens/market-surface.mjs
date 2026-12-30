import { CanvasTexture, RepeatWrapping } from '../vendor/three.js'

// The seven roofs in GLB order. Unrotate each slope around its own anchor.
// Width, depth and yaw in metres/radians, then the top-left sample boundary
// in the continuous light field. Also used by the offline baker.
export const roofs = [
  [10.2,6.3,.29,16,18], [29.4,9.6,-.07,410,18], [13.8,6.9,.24,1495,18],
  [12,7.8,.40,16,398], [14.7,8.4,.66,482,398], [10.5,7.5,.19,1048,398],
  [14.1,7.8,-.13,1462,398],
]

// Keep the studio GLB intact. Derive physical coordinates for its baked
// islands once when it enters flight range. The unbaked half of the atlas
// already runs along the grain of a post or the warp of a textile.
function brushAxes(mesh) {
  const g=mesh.geometry, p=g.attributes.position.array, uv=g.attributes.uv.array
  const tri=g.index.array, data=new Uint16Array(g.attributes.position.count*4)
  const unit=parseInt(mesh.name,10)
  const [width,depth,yaw,u,v]=roofs[unit-1]||[0,0,0,0,0]
  if(unit>=8 && unit<=13){
    // The awning UV repeats four times across each stall. Measure the
    // actual folds against a slack line between the front and back ties
    // so the light stays continuous across seams. XY is free on cloth.
    const sag=4*(.265+.064*Math.sin(unit-8))
    for(let k=0;k<p.length/3;k++){
      if(p[3*k+1]<2 || uv[2*k]>=.5 || uv[2*k+1]<.25 || uv[2*k+1]>=.5)continue
      const t=(p[3*k+2]+3)/5.7
      const rise=p[3*k+1]-(3.13-.65*t-sag*t*(1-t))
      data[4*k]=Math.round(65535*Math.max(0,Math.min(1,.5+rise*2.6)))
      data[4*k+1]=32768
    }
  }
  const c=Math.cos(yaw), s=Math.sin(yaw)
  for(let i=0;i<tri.length;i+=3) {
    const a=tri[i], b=tri[i+1], d=tri[i+2]
    const plate=uv[2*a+1]<.5
    // Hip triangles touch the top of the clay plate. The gabled vent
    // uses the other end and keeps its own lighting above the roof.
    if(plate && !(width && uv[2*a]<.25 && uv[2*a+1]<.1))continue
    const dx=p[3*b]-p[3*a], dz=p[3*b+2]-p[3*a+2]
    const ex=p[3*d]-p[3*a], ez=p[3*d+2]-p[3*a+2]
    const dy=p[3*b+1]-p[3*a+1], ey=p[3*d+1]-p[3*a+1]
    const up=Math.abs(dx*ez-dz*ex)
    const slope=Math.hypot(dx*ey-dy*ex,dz*ey-dy*ez)
    const horizontal=up>slope
    const height=p[3*a+1]+mesh.position.y
    const tile=width && horizontal && height>3.95 && slope>.095*up
    const timber=horizontal && ((height>1.65 && height<2.4) || (!width && Math.abs(height-1.33)<.001))
    const x0=(p[3*a]+p[3*b]+p[3*d])/3, z0=(p[3*a+2]+p[3*b+2]+p[3*d+2])/3
    const across=c*x0+s*z0, along=c*z0-s*x0
    const hip=tile && Math.abs(across)>width/2-.85*(depth/2-Math.abs(along))
    const edgeX=Math.abs(c*dx+s*dz)+Math.abs(c*ex+s*ez)>Math.abs(c*dz-s*dx)+Math.abs(c*ez-s*ex)
    for(let j=i;j<i+3;j++){
      const k=tri[j], off=4*k
      const x=c*p[3*k]+s*p[3*k+2], z=c*p[3*k+2]-s*p[3*k]
      let l=x, t=z
      if(tile){
        // Coordinates travel down the pitch, not across the UV packing grid.
        l=hip?z:x
        t=Math.abs(hip?x:z)*1.18
        data[off+2]=Math.round(65535*(u+(x+width/2)*36)/2048)
        data[off+3]=Math.round(65535*(v+(z+depth/2)*36)/768)
      }else if(timber){
        const quay=!width && Math.abs(z0)<=2.11
        if(quay){ l=z; t=x }
        data[off+2]=65535
      }else{
        if(!horizontal){l=edgeX?x:z; t=p[3*k+1]}
        data[off+2]=32768
      }
      data[off]=Math.round(32768+l*768)
      data[off+1]=Math.round(32768+t*768)
    }
  }
  const Attribute=g.attributes.color.constructor
  g.setAttribute('riverAxis',new Attribute(data,4,true))
}

// Sample a cubic B-spline with four hardware bilinear reads. Only used
// where one lighting texel covers several pixels. The two-texel extrusion
// on the existing islands is sufficient for this footprint.
const brushGLSL=`
centroid varying vec4 bankAxis;
uniform sampler2D marketLight, marketStroke;
vec3 coat(sampler2D sheet, vec2 uv){
  vec2 size=vec2(textureSize(sheet,0));
  vec2 q=uv*size-.5, f=fract(q), a=1.-f;
  vec2 w0=a*a*a/6., w1=(4.+f*f*(3.*f-6.))/6.;
  vec2 w3=f*f*f/6., w2=1.-w0-w1-w3;
  vec2 g=w0+w1, h=w2+w3;
  vec2 lo=(floor(q)-.5+w1/g)/size, hi=(floor(q)+1.5+w3/h)/size;
  return mix(mix(textureLod(sheet,lo,0.).rgb,textureLod(sheet,vec2(hi.x,lo.y),0.).rgb,h.x),
             mix(textureLod(sheet,vec2(lo.x,hi.y),0.).rgb,textureLod(sheet,hi,0.).rgb,h.x),h.y);
}
// The four-point rosettes on the original fabric are only 20 painted
// texels wide. Follow the stitch outline in the coordinates of paint.py.
vec3 stitches(vec3 cloth, float rate){
  vec2 p=(vec2(mod(st.x,.125),st.y-.25)*4096.-3.5)*vec2(512./506.,1024./1018.);
  float row=round((p.y-233.)/116.);
  float column=round((p.x-88.-mod(row,2.)*56.)/112.);
  if(row<0. || row>4. || column<0. || column>3.)return cloth;
  p-=vec2(88.+mod(row,2.)*56.+112.*column,233.+116.*row);
  vec2 a=abs(p);
  float x=max(a.x,a.y), y=min(a.x,a.y);
  float petal=max((x+1.92*y-10.)*.46,y-.43*x-.5);
  float line=max(.18,rate*.85);
  float ring=abs(length(p)-2.8)-.67;
  vec3 thread=st.x<.125?vec3(.98,.76,.39):st.x<.25?vec3(1.,.85,.54):
              st.x<.375?vec3(1.,.95,.74):vec3(1.,.73,.31);
  vec3 ink=st.x<.125?vec3(.19,.31,.34):st.x<.375?vec3(.77,.36,.27):vec3(.23,.29,.34);
  vec3 dye=mix(ink,thread,smoothstep(-line,line,min(max(-petal,2.2-length(p)),ring)));
  vec3 lit=sRGBTransferOETF(vec4(sRGBTransferEOTF(vec4(dye,1.)).rgb*tint,1.)).rgb;
  float amount=(1.-smoothstep(.24,.85,rate))*(1.-smoothstep(.45,1.9,min(petal,length(p)-3.6)));
  return mix(cloth,lit,amount*.93);
}
vec3 marketDetail(vec3 base, float d, bool tile, bool board, bool timber, bool cloth) {
  vec2 grid=(bankAxis.xy*65535.-32768.)/768.;
  bool slab=!tile && bankAxis.z>.1 && !board;
  vec2 q=tile ? grid/vec2(1.32,1.14) : board ? grid/vec2(1.58,.86) :
         slab ? grid/1.24 : timber ? (st-vec2(.25,0.))*vec2(12.1,8.3) :
         cloth ? st*vec2(14.,17.) : st*9.;
  vec2 dx=dFdx(q), dy=dFdy(q);
  vec2 du=dFdx(st), dv=dFdy(st);
  vec2 lx=dFdx(bankAxis.zw), ly=dFdy(bankAxis.zw);
  if(d>=11.)return base;
  float fade=1.-smoothstep(3.,11.,d);
  vec3 marks=textureGrad(marketStroke,q,dx,dy).rgb-.5;
  vec3 fine=textureGrad(marketStroke,q*3.71+.16,dx*3.71,dy*3.71).rgb-.5;
  vec3 ground=base;
  if(tile){
    vec2 texels=vec2(textureSize(marketLight,0));
    float footprint=max(length(lx*texels),length(ly*texels));
    if(footprint<1.)ground=coat(marketLight,bankAxis.zw);
    if(footprint>.5){
      vec3 filtered=textureGrad(marketLight,bankAxis.zw,lx,ly).rgb;
      ground=mix(ground,filtered,smoothstep(.5,1.,footprint));
      // At a grazing angle keep the footprint inside the extruded rim.
      fade*=1.-smoothstep(4.,9.,footprint);
    }
  }else{
    float rate=4096.*max(length(du),length(dv));
    float magnify=1.-smoothstep(.38,.96,rate);
    if(magnify>0.)ground=mix(base,sRGBTransferOETF(vec4(coat(pigment,st)*tint,1.)).rgb,magnify);
    if(cloth && rate<.85)ground=stitches(ground,rate);
  }
  float pull=tile ? marks.r*1.04+fine.b*.36 :
             timber ? marks.g*.64+fine.g*.16+fine.b*.24 :
             slab ? marks.b*.84+fine.b*.32 : marks.b*.43+fine.b*.19;
  if(cloth){
    float warp=textureGrad(marketStroke,q.yx*1.59,dx.yx*1.59,dy.yx*1.59).g-.5;
    pull=marks.g*.39+warp*.36+fine.b*.2;
  }
  vec3 glow=tile ? vec3(1.05,.78,.59) : timber ? vec3(.99,.79,.62) : vec3(.85,.83,.74);
  vec3 edge=mix(ground,glow,.20);
  vec3 tone=ground+pull*(pull>0.?edge:ground*vec3(1.02,.97,.87));
  return mix(base,tone,fade);
}
vec3 riverPigment(vec3 base) {
  if(aerial>0. || casting)return base;
  float d=length(world-bird);
  bool tile=bankAxis.w>.001;
  bool board=!tile && bankAxis.z>.8;
  bool timber=board || (st.y<.25 && st.x>=.25 && st.x<.5);
  bool cloth=st.y>=.25 && st.y<.5 && st.x<.5;
  vec3 paint=marketDetail(base,d,tile,board,timber,cloth);

  // Project along the baked sun direction. A single broken stroke can
  // cross an eave, a cloth and the boards below it without a UV seam.
  vec2 sun=(world.xz-vec2(.88,-1.37)*world.y)*vec2(.088,.16);
  vec2 sx=dFdx(sun), sy=dFdy(sun);
  if(d>=72.)return base;
  vec2 dab=textureGrad(marketStroke,sun,sx,sy).gb-.5;
  float drag=.62*dab.y+.38*dab.x;
  float value=dot(paint,vec3(.47,.44,.09));
  float light=smoothstep(.18,.68,value+.32*drag);
  vec3 shade=paint*vec3(.82,.97,1.06)+vec3(.004,.023,.037);
  vec3 warm=paint*vec3(1.09,1.035,.93)+vec3(.038,.023,.008);
  vec3 tone=mix(shade,warm,light);
  if(cloth){
    // Madder and saffron glow through the raised folds. Keep the
    // lagoon thread cool and catch just the last line of the gold hem.
    float fold=bankAxis.x-bankAxis.y;
    float dye=smoothstep(.015,.22,paint.r-paint.b);
    float hem=smoothstep(.489,.499,st.y);
    float crest=smoothstep(.03,.43,fold+.55*drag);
    tone+=dye*(vec3(.10,.026,.008)+crest*vec3(.092,.088,.037));
    tone+=vec3(.092,.059,.035)*fold;
    tone=mix(tone,vec3(1.,.76,.34),hem*dye*(.36+.46*light));
  }else if(tile){
    // Sun-baked clay, with russet showing through the shaded pitch.
    tone+=vec3(.082,.018,.006)+drag*vec3(.36,.19,.09);
  }else if(timber){
    float worn=smoothstep(.045,.18,dab.x+.35*dab.y);
    tone+=vec3(.13,.078,.029)*worn*(.26+.74*light);
    tone+=vec3(.042,.026,.012)*light;
  }
  tone+=drag*mix(vec3(.095,.16,.19),vec3(.28,.23,.13),light);

  // Jade light under the landing breaks into long, pale flecks on
  // the piles and the stair. Leave the sunlit deck in warm timber.
  float bounce=(1.-smoothstep(.23,1.82,world.y+.44*dab.y))*(1.-light);
  float glint=smoothstep(.055,.19,dab.x+.31*dab.y);
  tone+=bounce*(vec3(.006,.113,.104)+glint*vec3(.18,.27,.19));
  // Preserve the weave in the brightest reds and sunlit ivory.
  tone-=max(tone-paint,0.)*smoothstep(vec3(.60),vec3(1.),paint);
  return mix(base,clamp(tone,0.,1.),1.-smoothstep(43.,72.,d));
}
`

export async function marketPlates(){
  if(typeof Image==='undefined')return
  const [light,stroke]=await Promise.all(['light','strokes'].map(async name=>{
    const image=new Image()
    image.src=new URL('../models/river-market-'+name+'.png',import.meta.url)
    await image.decode()
    const sheet=new CanvasTexture(image)
    sheet.flipY=false
    return sheet
  }))
  stroke.wrapS=stroke.wrapT=RepeatWrapping
  return {light,stroke}
}

export function brushMarket(scene,plates){
  const material=scene.children[0].material
  if(!plates || !material.isShaderMaterial)return
  const {light,stroke}=plates
  stroke.anisotropy=material.uniforms.pigment.value.anisotropy
  for(const mesh of scene.children)brushAxes(mesh)
  material.uniforms.marketLight={value:light}
  material.uniforms.marketStroke={value:stroke}
  // Keep interpolated pigment on the covered part of thin geometry at
  // multisample edges. Otherwise the UV can land in a neighbouring swatch.
  const inside=shader=>shader.replace(/^varying vec2 st;/m,'centroid varying vec2 st;')
  material.vertexShader='attribute vec4 riverAxis; centroid varying vec4 bankAxis;\n'+
    inside(material.vertexShader).replace('void main(){','void main(){ bankAxis=riverAxis;')
  material.fragmentShader=inside(material.fragmentShader)
    .replace('void main(){',brushGLSL+'\nvoid main(){')
    .replace('col=sRGBTransferOETF(vec4(linearPaint,1.)).rgb;', '$&\n    col=riverPigment(col);')
  material.addEventListener('dispose',()=>{
    light.dispose()
    stroke.dispose()
  })
}
