import { obstacles } from './ground.mjs'
import { pavilionSite } from './plan.mjs'

// A level flight from the lotus pond passes between both pairs of posts.
export const pavilionStart = {
  x:pavilionSite.x+9.2, y:3.74, z:pavilionSite.z-29.4, heading:Math.atan2(9.2,29.4),
}

// The brush sheet is already bound by paint(). Follow each member's UVs
// so the strokes turn with the tiles, run up the posts and cross the steps.
// Pixel bounds and base texels per metre come from atlas.py and loom.py.
function finishSurfaces(material) {
  // Keep multisample fragments at a tile edge inside its own atlas patch.
  const centroid = source=>source.replace(/^varying vec2 st;/m,'centroid varying vec2 st;')
  // This unlit export has no normals. Reuse the spare slope varying for
  // distances from the pavilion centre, with axes aligned to the garden.
  material.vertexShader = centroid(material.vertexShader).replace('slope=normal;',
    'slope=mat3(modelMatrix)*position;')
  const sample = 'texture2D(pigment,st)'
  const finish = `
    vec4 pavilionPaint(sampler2D base, sampler2D brush, vec2 uv, float metres) {
      vec2 dx=dFdx(uv), dy=dFdy(uv);
      if(metres>=7.)return textureGrad(base,uv,dx,dy);
      vec2 px=4096.*uv;
      bool floorStone=px.x<2048. && px.y>2048.;
      bool stepStone=px.x<2048. && px.y>1330. && px.y<2048.;
      bool board=px.y>710. && px.y<1330. && px.x<3060.;
      bool post=px.x>2048. && px.y>2048. && px.y<3040.;
      bool tile=px.x>2050. && px.y>1544. && px.y<2040.;
      bool stone=floorStone || stepStone;
      float density=stone ? (floorStone ? 118. : 205.) : (tile || post) ? 350. : board ? 260. : 940.;
      vec2 rate=vec2(density);
      if(post || board)rate*=vec2(1.55,.71);
      vec2 grain=px/rate, gx=4096.*dx/rate, gy=4096.*dy/rate;
      mat2 pull=mat2(1.17,.21,-.19,1.49);
      mat2 nib=mat2(3.72,-.79,.61,4.19);
      float stroke=textureGrad(brush,pull*grain,pull*gx,pull*gy).r-.508;
      float tip=textureGrad(brush,nib*grain,nib*gx,nib*gy).r-.508;
      float fade=1.-smoothstep(1.2,7.,metres);
      // Break the sampled edge of the shadow by less than one texel.
      // Gradients stay tied to the underlying face, including at grazing angles.
      vec2 shift=floorStone ? vec2(tip,stroke)*1.36*fade/4096. : vec2(0.);
      vec4 pigmentColour=textureGrad(base,uv+shift,dx,dy);
      float drag=stroke+.54*tip;
      float weight=stone ? .68 : tile ? .62 : (board || post) ? .59 : .29;
      pigmentColour.rgb*=1.+vec3(1.07,1.,.89)*weight*fade*drag;
      return pigmentColour;
    }

    // Trace the reflected sightline to the first row of pillars. The
    // middle opening is wide, with two narrow bays either side. Soften
    // the silhouettes as they stretch across the worn flagstones.
    vec3 reflectedBays(vec2 p,vec3 ray,float dab){
      vec2 span=vec2(5.94,4.98);
      vec2 travel=(span-sign(ray.xz)*p)/max(abs(ray.xz),vec2(.001));
      float t=max(0.,min(travel.x,travel.y));
      vec2 hit=abs(p+ray.xz*t);
      vec3 bay=travel.x<travel.y ? vec3(hit.y,2.56,span.y) : vec3(hit.x,3.14,span.x);
      float h=-ray.y*t+.54*dab;
      float width=.09+.073*t;
      float gap=min(abs(bay.x-bay.y),bay.z-bay.x)+.43*dab;
      float openBay=smoothstep(.31-width,.31+width,gap);
      float sky=smoothstep(.03,1.76,h)*(1.-smoothstep(2.15,3.65,h));
      float lintel=1.-smoothstep(.10,.53+width,abs(h-3.68));
      float polish=(1.-smoothstep(.19,.73,-ray.y))*smoothstep(.0,.58,t);
      vec3 light=mix(vec3(.012,.044,.039),vec3(.097,.184,.222),sky);
      return polish*(openBay*light*(1.-smoothstep(2.8,3.54,h))
                    +vec3(.075,.032,.009)*lintel);
    }

    vec3 pavilionGlaze(vec3 base,sampler2D brush,vec2 uv,vec3 p,vec3 sight,float dusk){
      vec2 px=4096.*uv, dx=dFdx(px), dy=dFdy(px);
      float metres=length(sight);
      bool deck=px.x<2048. && px.y>2048.;
      bool post=px.x>2048. && px.y>2048. && px.y<3040.;
      bool frieze=px.x<3060. && px.y<710.;
      if(metres>=40. || !(deck || post || frieze))return base;
      // Coarse, surface-locked dry strokes interrupt the reflected light.
      vec2 rate=deck ? vec2(.00037,.0011) : vec2(.000064,.00043);
      float dab=textureGrad(brush,px*rate,dx*rate,dy*rate).r-.508;
      float strength=(1.-smoothstep(24.,40.,metres))*(1.-.87*dusk);
      float load=strength*(.43+.57*smoothstep(-.19,.21,dab));
      vec3 ray=sight/max(.001,metres);
      if(deck){
        vec2 edge=abs(p.xz)-vec2(5.94,4.98);
        float interior=1.-smoothstep(-.48,0.,max(edge.x,edge.y));
        float shade=1.-smoothstep(.085,.42,base.r);
        return base+reflectedBays(p.xz,ray,dab)*load*interior*shade;
      }
      if(post){
        // Recover the round shaft from its centre. Broad pond light
        // turns into a narrow honey stroke on the sunward shoulder.
        vec2 centre=mix(vec2(3.14,2.56),vec2(5.94,4.98),step(vec2(4.54,3.77),abs(p.xz)));
        vec2 radial=normalize(p.xz-sign(p.xz)*centre);
        vec2 turn=reflect(ray.xz,radial);
        float pond=smoothstep(.48,.98,dot(turn,vec2(-.36,-.93))+.25*dab);
        float honey=smoothstep(.83,.995,dot(turn,vec2(.86,.51))+.18*dab);
        float foot=1.-smoothstep(1.22,2.74,p.y+.32*dab);
        vec3 gleam=vec3(.033,.117,.13)*pond*(.33+.67*foot)
                  +vec3(.249,.108,.028)*honey*(.92-.47*foot);
        return base+load*gleam;
      }
      // Pick out the herons and the gilded vine, leaving the dark
      // negative spaces in the painted lintel intact.
      float gilt=smoothstep(.018,.14,base.r+.025*dab);
      return base+load*gilt*vec3(.161,.076,.021);
    }
  `
  material.fragmentShader = finish+centroid(material.fragmentShader)
    .replace(sample,'pavilionPaint(pigment,strokes,st,length(world-cameraPosition))')
    .replace('tint*paint.rgb','pavilionGlaze(tint*paint.rgb,strokes,st,slope,world-cameraPosition,lamplight)')
}

export async function loadPavilion(loader) {
  const skyline = await loader.loadAsync('./models/queens-pavilion.glb')
  return function install(group,paint,height) {
    const {x,z} = pavilionSite
    const y = height(x,z)
    // On the full-resolution map the roof still spans several hundred pixels
    // across the pond. Keep the lighter streaming budget in balanced mode.
    const full = globalThis.location && new URLSearchParams(location.search).get('quality')!=='balanced'
    const reach = full ? 75 : 45
    function place(model,near) {
      model.name = 'Queen’s Garden · pavilion'+(near?'':' · skyline')
      model.position.set(x,y,z)
      model.rotation.y = Math.PI
      model.visible = !near
      // The seven close batches share one painted atlas and linear vertex colours.
      const map = model.children[0].material.map
      map.anisotropy = 4
      const material = paint({PAINTED:1},map)
      if (near && material.isShaderMaterial) finishSurfaces(material)
      for (const mesh of model.children) {
        mesh.material = material
        mesh.userData.solid = true
      }
      group.add(model)
      return {model,map,material,solid:obstacles(model)}
    }
    const far = place(skyline.scene,false)
    let close, pending, detailed=false
    function preload() {
      if (!pending) {
        pending = loader.loadAsync('./models/queens-pavilion-close.glb').then(({scene})=>{
          close = place(scene,true)
        }).catch(error=>console.warn('Using the Queen’s Garden pavilion skyline',error))
      }
      return pending
    }
    function update(position,aerial) {
      const distance = Math.hypot(position.x-x,position.y-y,position.z-z)
      if (!aerial && distance<reach+20) preload()
      if (!close) return
      if (!aerial) detailed = distance<reach+(detailed?8:0)
      close.model.visible = !aerial && detailed
      far.model.visible = !close.model.visible
      // Free the 4K atlas after leaving the island. Keep it across map toggles.
      if (distance>reach+45 && !aerial) {
        group.remove(close.model)
        for (const mesh of close.model.children) mesh.geometry.dispose()
        close.map.dispose()
        close.map.image.close?.()
        close.material.dispose()
        close = pending = null
      }
    }
    function blocked(px,py,pz,r=.105) {
      if (Math.abs(px-x)>8.55+r || Math.abs(pz-z)>7.5+r || py>y+9.9+r) return false
      // Keep the flight lane below the painted fascia. Its hollow trim
      // otherwise admits Pip between the crossbeam and the tiled roof.
      if(Math.abs(py-y-3.74)<.09+r)return true
      return (close||far).solid(px,py,pz,r)
    }
    return {preload,update,blocked}
  }
}
