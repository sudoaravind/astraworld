import { bridges, west, north } from './plan.mjs'
import { obstacles } from './ground.mjs'
import { CanvasTexture, RepeatWrapping } from '../vendor/three.js'

// The models are already arched to the two surveyed bank heights. Local
// +X follows the plan from A to B, with the origin on the water at midspan.
const spans=bridges.map(([a,b,c,d],i)=>{
  const dx=west(c)-west(a),dz=north(d)-north(b)
  const length=Math.hypot(dx,dz)
  return {
    name:['west','east','south'][i],
    x:west((a+c)/2), z:north((b+d)/2),
    yaw:Math.PI-Math.atan2(d-b,c-a),
    ux:dx/length,uz:dz/length,half:length/2,
  }
})

// Measure from the nearest point on the crossing. A landing can be 23 m
// closer than the midpoint when approaching along the deck.
const show=72,keep=78,release=92
function distance({span},p){
  const dx=p.x-span.x,dz=p.z-span.z
  const along=Math.max(-span.half,Math.min(span.half,dx*span.ux+dz*span.uz))
  return Math.hypot(dx-along*span.ux,p.y-3,dz-along*span.uz)
}

// One mipmapped sheet for the three crossings. The GLB's _CUT attribute
// carries metres along/across the grain, face width and a material/stock ID.
async function loadBrush(){
  if(typeof Image==='undefined')return
  const image=new Image()
  image.src=new URL('../models/garden-crossings/grain.png',import.meta.url)
  await image.decode()
  const sheet=new CanvasTexture(image)
  sheet.wrapS=sheet.wrapT=RepeatWrapping
  return sheet
}

function finish(material,brush,span){
  const transfer='col=sRGBTransferOETF(vec4(linearPaint,1.)).rgb;'
  if(!material.fragmentShader.includes(transfer))return
  material.uniforms.crossingBrush={value:brush}
  material.uniforms.crossingLight={value:span.name==='west'?1:.68}
  const frame='varying vec4 cut; varying vec3 bridgePoint;\n'
  material.vertexShader=frame+'attribute vec4 _cut;\n'+
    material.vertexShader.replace('void main(){','void main(){ cut=_cut*8.; bridgePoint=position;')
  material.fragmentShader=frame+'uniform sampler2D crossingBrush; uniform float crossingLight;\n'+
    material.fragmentShader.replace(transfer,transfer+`
    // Keep both loads of the brush fixed to the stock. The staggered
    // offsets and longitudinal bend vary with the individual piece.
    float stock=fract(cut.w);
    float kind=floor(cut.w);
    float stone=1.-step(.5,abs(kind-1.));
    vec2 grain=cut.xy+vec2(stock*5.1,stock*3.7);
    grain.y+=.007*sin(7.1*grain.x+3.2*grain.y)+.002*sin(21.3*grain.x+stock*8.);
    vec2 drag=grain*mix(vec2(1.02,1.18),vec2(1.42,1.71),stone);
    vec2 tip=vec2(3.39*grain.x-.38*grain.y,3.22*grain.y+.14*grain.x);
    vec2 dx=dFdx(drag),dy=dFdy(drag),tx=dFdx(tip),ty=dFdy(tip);
    // A break in the canopy cuts from the crown down the right fork.
    // Follow the light already painted into the timber, so the underside
    // stays dark and the coloured inlays retain their own pigment.
    float value=dot(col,vec3(.26,.61,.13));
    float edge=min(cut.y,cut.z-cut.y);
    float feather=.5*fwidth(cut.y);
    vec2 river=vec2(bridgePoint.x-.71*bridgePoint.z,bridgePoint.y+.047*bridgePoint.x+.08*bridgePoint.z);
    river*=vec2(.129,.31);
    vec2 rx=dFdx(river),ry=dFdy(river);
    float approach=crossingLight*smoothstep(.75,3.8,dist)*(1.-smoothstep(42.,68.,dist));
    if(approach>0. && kind<2.5){
      vec2 stroke=textureGrad(crossingBrush,drag*.18,dx*.18,dy*.18).rb-.5;
      float slant=bridgePoint.x+1.12*(bridgePoint.y-4.)-.32*bridgePoint.z;
      float opening=1.-smoothstep(1.7,7.6,abs(slant+1.9*stroke.x));
      float sun=smoothstep(.035,.32,col.r-col.b)*smoothstep(.20,.48,value);
      float shade=1.-smoothstep(.16,.39,value);
      vec3 colour=col*mix(vec3(1.),vec3(.63,.83,.96),shade);
      float load=smoothstep(-.16,.23,stroke.x+.52*stroke.y);
      float rim=1.-smoothstep(.008-feather,.036+feather,edge);
      rim*=smoothstep(.042,.11,cut.z)*(1.-smoothstep(.04,.14,feather));
      float honey=sun*(.38+.62*opening)*(.46+.54*load);
      colour+=vec3(.21,.122,.029)*honey;
      colour=mix(colour,vec3(1.,.87,.52),honey*rim*.69);
      // The river throws horizontal ribbons across the grain. Let a
      // thin broken crest catch gold above the wet stone at the waterline.
      if(bridgePoint.y<3.6){
        vec2 wave=textureGrad(crossingBrush,river,rx,ry).rb-.5;
        float bounce=1.-smoothstep(.16,3.6,bridgePoint.y);
        float glint=smoothstep(.025,.33,wave.x+.41*wave.y);
        float tide=bridgePoint.y-.105-.057*wave.x-.024*wave.y;
        float crest=1.-smoothstep(.012,.061,abs(tide));
        colour*=mix(vec3(.54,.71,.79),vec3(1.),smoothstep(-.04,.08,tide));
        colour+=vec3(.036,.18,.167)*bounce*(.22+glint)*(1.-.72*sun);
        colour=mix(colour,vec3(.99,.87,.54),.84*crest*glint);
      }
      col=mix(col,min(colour,vec3(1.)),approach);
    }
    float reach=1.-smoothstep(1.35,7.5,dist);
    if(reach>0.){
      vec3 wide=textureGrad(crossingBrush,drag,dx,dy).rgb-.5;
      vec3 fine=textureGrad(crossingBrush,tip,tx,ty).rgb-.5;
      float blade=mix(wide.r,wide.g,stone);
      float tooth=mix(fine.r,fine.g,stone);
      float wear=1.-smoothstep(.0006,.007,edge);
      float fineLoad=1.-smoothstep(.6,3.,dist);
      float pressure=.26*blade+.16*wide.b+fineLoad*(.15*tooth+.105*fine.b);
      pressure+=wear*(.047+.14*tooth+.15*wide.b);
      // Shift from blue-green reflected light to sun-warmed fibres.
      vec3 hue=mix(vec3(.32,.92,1.18),vec3(1.19,.91,.48),smoothstep(.2,.58,value));
      float amount=reach*(kind<1.5?1.:kind<2.5?.66:.21);
      col+=amount*(mix(.23,.79,value)*pressure*hue+vec3(.054,-.008,-.062)*wide.b);
    }
  `)
}

export function crossingStart(site){
  if(site==='bridge' || site==='bridge-west')return {x:west(405),z:north(520),y:1.12,heading:.32}
  const span=spans.find(({name})=>site==='bridge-'+name)
  if(!span)return
  // Look through the centre bay, leaving the temple visible on the bank.
  const heading=span.yaw-(span.name==='east'?Math.PI:0)
  // Begin beyond the ferry pier on the south approach.
  const run=span.name==='south'?19:32
  return {x:span.x+run*Math.sin(heading),z:span.z-run*Math.cos(heading),y:1.12,heading}
}

export async function loadCrossings(loader){
  const load=(span,suffix)=>loader.loadAsync('./models/garden-crossings/'+span.name+suffix+'.glb')
  const distant=await Promise.all(spans.map(span=>load(span,'-far')))

  return function install(group,paint){
    let sheet
    function place(span,model,near,brush){
      model.name=span.name+' crossing'+(near?'':' · skyline')
      model.position.set(span.x,0,span.z)
      model.rotation.y=span.yaw
      model.visible=!near
      let material,map
      model.traverse(mesh=>{
        if(!mesh.isMesh)return
        if(!material){
          map=mesh.material.map
          map.anisotropy=4
          material=paint({PAINTED:1},map)
          if(brush && mesh.geometry.attributes._cut){
            brush.anisotropy=map.anisotropy
            finish(material,brush,span)
          }
        }
        mesh.material=material
        mesh.userData.solid=true
      })
      group.add(model)
      return {model,material,map,solid:obstacles(model)}
    }
    const sites=spans.map((span,i)=>({span,far:place(span,distant[i].scene,false)}))
    function request(site){
      if(!site.pending){
        sheet??=loadBrush().catch(error=>console.warn('Using base crossing paint',error))
        site.pending=Promise.all([load(site.span,''),sheet]).then(([{scene},brush])=>{
          site.close=place(site.span,scene,true,brush)
        }).catch(error=>console.warn('Using the '+site.span.name+' crossing skyline',error))
      }
      return site.pending
    }
    function preload(p){
      return Promise.all(sites.filter(site=>distance(site,p)<keep).map(request))
    }
    function update(p,aerial){
      for(const site of sites){
        const d=distance(site,p)
        if(!aerial && d<keep && !site.pending)request(site)
        const {close,far}=site
        if(!close)continue
        if(!aerial)site.detail=d<(site.detail?keep:show)
        close.model.visible=!aerial && site.detail
        far.model.visible=!close.model.visible
        // Each mipmapped 4K atlas costs 85 MiB. At most two spans can be
        // within 78 m together. Evict an idle third even inside the buffer.
        if(!aerial && (d>release || (d>=keep && sites.every(s=>s.close)))){
          group.remove(close.model)
          close.model.traverse(mesh=>{if(mesh.isMesh)mesh.geometry.dispose()})
          const map=close.map
          map.dispose()
          map.image.close?.()
          close.material.dispose()
          site.close=site.pending=null
        }
      }
    }
    function blocked(x,y,z,r=.105){
      if(y>7.5+r)return false
      for(const {span,close,far} of sites){
        if(Math.abs(x-span.x)>24+r || Math.abs(z-span.z)>24+r)continue
        if((close||far).solid(x,y,z,r))return true
      }
      return false
    }
    return {preload,update,blocked}
  }
}
