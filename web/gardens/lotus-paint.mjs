// Both bakes use the same low key in model space (+Z towards the steps).
// Return multipliers so the relief works on both painted and vertex-lit cuts.
export const templeCarving = `
vec3 chiselLight(vec3 paint,vec3 n){
  float value=dot(paint,vec3(.28,.6,.12));
  float light=smoothstep(.035,.39,value+.23*(paint.r-paint.b));
  float rake=smoothstep(-.32,.84,dot(n,vec3(-.85,.32,.42)));
  float under=smoothstep(.06,.76,-n.y);
  // Pick up the sloping lip between the upright and the level stone.
  float lip=smoothstep(.06,.46,n.y)*(1.-smoothstep(.83,.99,n.y));
  float day=1.-.76*lamplight;
  vec3 shade=vec3(.76,.97,1.05)+vec3(.21,.19,.14)*rake;
  vec3 honey=vec3(1.04,.90,.78)+vec3(.15,.14,.09)*rake;
  vec3 glaze=mix(shade,honey,light*day);
  glaze*=1.-under*vec3(.36,.29,.20);
  glaze+=lip*(.33+.67*rake)*mix(vec3(.14,.34,.36),vec3(.5,.46,.29),day*light);
  // Leave room for the pale lime and gold already on the brightest edges.
  return mix(glaze,vec3(1.),smoothstep(.54,.99,value));
}

// A band of half-open lotus buds cut into the stair risers. The outer petals
// turn up from the root of the centre petal. Filter in metres before wrapping.
vec3 lotusBand(vec2 p,float span,float dry){
  float fade=1.-smoothstep(.005,.021,span);
  if(fade<=0.)return vec3(1.);
  float x=abs(fract(p.x/.18+.5)-.5)*.18;
  float y=p.y+.003*dry;
  float bud=x+.42*abs(y)+8.*y*y-.029;
  float wing=abs(y+.032-.68*x)+6.8*(x-.046)*(x-.046)-.011;
  float petal=min(bud,wing);
  float line=min(abs(petal),abs(abs(y)-.044));
  float aa=.001+.5*span;
  float shadow=1.-smoothstep(.001,.003+aa,line);
  float rim=1.-smoothstep(.001,.003+aa,abs(petal+.006));
  float oxide=1.-smoothstep(-aa,aa,petal);
  float wear=clamp(.83+dry,0.,1.);
  vec3 relief=vec3(.08,-.18,-.29)*oxide-vec3(.54,.51,.43)*shadow;
  relief+=vec3(.88,.61,.26)*rim*wear;
  return 1.+fade*relief;
}
`

// The near temple atlas contains its own 2048-square dry granite brush
// plate immediately to the right of the ornament sheet (pigment/light.cpp).
// Use the same brush at physical scales on the stone, without another atlas.
export const lotusPaint = `
#ifdef LOTUS_STONE
${templeCarving}

float bristles(vec2 uv, vec2 dx, vec2 dy) {
  // Fold inside the plate. Use derivatives from the unfolded coordinates
  // so crossing a repeat never selects a different mip or a nearby motif.
  vec2 tile=2.*fract(uv*.5)-1.;
  vec2 sampleAt=vec2(.25,0.)+.006+.238*abs(tile);
  vec2 scale=mix(vec2(-.238),vec2(.238),step(0.,tile));
  float ochre=textureGrad(pigment,sampleAt,scale*dx,scale*dy).g;
  return (ochre-.74)*2.55;
}

// Cubic B-spline reconstruction of the baked light using the three-pixel
// padding around each chart. Applies only under strong magnification.
vec3 mineralWash(vec2 uv,vec2 size) {
  vec2 grid=uv*size-.5, f=fract(grid), g=1.-f;
  vec2 w0=g*g*g/6., w3=f*f*f/6.;
  vec2 left=.5+f*(f*(f/3.-.5)-.5)+1./3.;
  vec2 right=1.-left;
  vec2 lo=(floor(grid)+.5-w0/left)/size;
  vec2 hi=(floor(grid)+1.5+w3/right)/size;
  vec3 a=mix(textureLod(pigment,lo,0.).rgb,textureLod(pigment,vec2(hi.x,lo.y),0.).rgb,right.x);
  vec3 b=mix(textureLod(pigment,vec2(lo.x,hi.y),0.).rgb,textureLod(pigment,hi,0.).rgb,right.x);
  return mix(a,b,right.y);
}

vec3 strokesOnPlane(vec2 p,vec2 du,vec2 dv) {
  mat2 sweep=mat2(.63,.047,-.085,.93);
  mat2 cuts=mat2(1.84,-.57,.49,2.24);
  mat2 flecks=mat2(4.62,.86,-.22,5.6);
  return vec3(bristles(sweep*p,sweep*du,sweep*dv),
              bristles(cuts*p,cuts*du,cuts*dv),
              bristles(flecks*p,flecks*du,flecks*dv));
}

vec3 carvedStone(vec3 base) {
  vec3 dx=dFdx(slope), dy=dFdy(slope), plane=cross(dx,dy);
  vec2 size=vec2(textureSize(pigment,0));
  vec2 sx=dFdx(st)*size, sy=dFdy(st)*size;
  vec3 face=abs(plane);
  float area=length(face);
  float range=length(world-cameraPosition);
  if(casting || area<1.e-12 || range>=142.)return base;
  // Undo the half turn used to place the hall. Gauge the light after vertex
  // pigment, even where a small carved detail uses the atlas white swatch.
  vec3 n=plane*vec3(-1.,1.,-1.)*((gl_FrontFacing?1.:-1.)/area);
  float relief=1.-smoothstep(65.,142.,range);
  bool artwork=st.y<.25 && (st.x<.25 || st.x>.5);
  vec3 glaze=mix(vec3(1.),chiselLight(base*tint,n),relief*(artwork?.24:1.));
  float footprint=abs(sx.x*sy.y-sx.y*sy.x);
  float density=sqrt(footprint/area);
  float nearField=1.-smoothstep(2.5,10.,range);
  // Leave the individually painted high-resolution figures, metals
  // and motifs alone. Low-density faces carry the most extra brushwork.
  float strength=nearField*(1.-smoothstep(105.,540.,density));
  if(strength<.001)return base*glaze;
  // Blend along chamfers so a nearly diagonal plane never flips its
  // brush direction as the camera moves. Flat walls need only one tap set.
  float major=max(max(face.x,face.y),face.z);
  vec3 w=smoothstep(.55,1.,face/major);
  w/=w.x+w.y+w.z;
  vec3 marks=vec3(0.);
  if(w.x>0.)marks+=w.x*strokesOnPlane(world.zy,dx.zy,dy.zy);
  if(w.y>0.)marks+=w.y*strokesOnPlane(world.xz,dx.xz,dy.xz);
  if(w.z>0.)marks+=w.z*strokesOnPlane(world.xy,dx.xy,dy.xy);
  float load=dot(marks,vec3(.76,.39,.21));
  // Only offset the low-resolution wash, within its own UV padding.
  float enlarged=1.-smoothstep(.006,.12,max(dot(sx,sx),dot(sy,sy)));
  if(enlarged>0.){
    vec2 trace=marks.yx*.29/size;
    base=mix(base,mineralWash(st+trace,size),strength*enlarged);
  }
  // Fourteen 18 cm rises on the porch and each side of the great hall.
  // Keep the cut below the projecting tread and clear of the newel panels.
  if(slope.y<2.52 && abs(n.y)<.1){
    bool porch=-slope.z>18.802;
    float u=porch?slope.x:slope.z+4.124;
    float run=porch?-slope.z-18.802:abs(slope.x)-10.171;
    float riser=(14.-floor(slope.y/.18))*.354;
    if(abs(run-riser)<.008 && abs(u)<(porch?2.5:1.62)){
      float span=max(length(dx),length(dy));
      vec2 band=vec2(u,mod(slope.y,.18)-.054);
      glaze*=mix(vec3(1.),lotusBand(band,span,load),nearField);
    }
  }
  vec3 grain=vec3(.86,1.,1.08)*load;
  float chip=smoothstep(.14,.48,marks.y+.54*marks.z+.25*marks.x);
  vec3 glint=vec3(1.,.77,.41)*chip*(1.-.6*lamplight);
  vec3 brush=(.48*base+.008)*grain+(.28*base+.012)*glint;
  return max(vec3(0.),(base+strength*brush)*glaze);
}
#endif
`
