import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readPalette, savePalette, swatches as choices, tintMaterial} from '../../web/pigments.js';
const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas');
const unpack=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0)).buffer;
const bytes=unpack(bird64);
const fields={Crown:'Crown',Mantle:'Back & chest',Gorget:'Throat',Breast:'Belly',Flight:'Wings & tail'};
const names=Object.keys(fields);
const views=[...document.querySelectorAll('[data-view]')];

const materials={};

const docFrom=buffer=>JSON.parse(new TextDecoder().decode(buffer.slice(20,20+new DataView(buffer).getUint32(12,true))));
const defaults=choices.Native;
const inputs={},buttons={};
function apply(palette){
  for(const [i,key] of names.entries()){
    const color=palette[i],input=inputs[key];
    input.value=color;
    input.parentElement.querySelector('i').style.background=color;
    input.parentElement.querySelector('code').textContent=color.toUpperCase();
    for(const m of materials[key]||[])tintMaterial(m,color);
  }
  for(const [name,list] of Object.entries(choices))buttons[name].setAttribute('aria-pressed',list.every((c,i)=>c===palette[i]));
  savePalette(palette);
}
function palette(){return names.map(k=>inputs[k].value)}
for(const [key,label] of Object.entries(fields)){
  const row=document.createElement('label');
  row.className='swatch';
  row.innerHTML='<i></i><span>'+label+'</span><code></code><input type="color" aria-label="'+label+'">';
  inputs[key]=row.querySelector('input');
  inputs[key].addEventListener('input',()=>apply(palette()));
  $('colors').append(row);
}
for(const [label,list] of Object.entries(choices)){
  const b=document.createElement('button');buttons[label]=b;
  b.innerHTML='<span></span>'+label;
  b.firstChild.style.background='linear-gradient(110deg,'+list.map((c,i)=>c+' '+20*i+'% '+20*(i+1)+'%').join(',')+')';
  b.onclick=()=>apply(list);$('presets').append(b);
}
apply(readPalette());
$('reset').onclick=()=>apply(defaults);
// Bake gains into the unlit vertex colors. Every animation, weight,
 // position and normal is copied from the Blender export unchanged.
$('save').onclick=()=>{
  const output=bytes.slice(0),doc=docFrom(output),data=new DataView(output);
  const base=28+data.getUint32(12,true);
  const done=new Set();
  for(const mesh of doc.meshes)for(const prim of mesh.primitives){
    const material=doc.materials[prim.material], key=material.name;
    if(!Object.hasOwn(fields,key))continue;
    const ref=prim.attributes.COLOR_0;
    if(done.has(ref))continue;
    done.add(ref);
    const a=doc.accessors[ref],view=doc.bufferViews[a.bufferView];
    if(a.componentType!==5123||a.type!=='VEC4'||!a.normalized)throw Error('Expected normalized RGBA16');
    const gain=new T.Color(inputs[key].value).toArray().map((e,k)=>e/material.extras.pigment[k]);
    let start=base+(a.byteOffset||0)+(view.byteOffset||0);
    for(let i=0;i<a.count;i++,start+=view.byteStride||8){
      for(let c=0;c<3;c++){
        const offset=start+c*2;
        data.setUint16(offset,Math.min(65535,Math.round(data.getUint16(offset,true)*gain[c])),true);
      }
    }
  }
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([output],{type:'model/gltf-binary'}));
  link.download='My-Sunbird.glb';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
};
$('save').disabled=false;
async function init(){
  const loader=new GLTFLoader();
  const [bird,twig]=await Promise.all([bytes,unpack(twig64)].map(b=>loader.parseAsync(b,'')));
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(28,1,.001,3);
  const render=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  render.setPixelRatio(Math.min(2,devicePixelRatio||1));
  render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.06;
  const sky=new T.HemisphereLight(0xfff5e5,0xb6d3df,1.60);scene.add(sky);
  function light(col,power,x,y,z){let l=new T.DirectionalLight(col,power);l.position.set(x,y,z);scene.add(l)}
  light(0xffebd1,2.1,3,6,4);light(0xffdcab,3.35,-4,4,-3);light(0xaddfff,1.10,1,1,-3);
  light(0xd6e9ff,.64,5,-1,1);
  const mixers=[bird,twig].map(model=>{
    scene.add(model.scene);
    const m=new T.AnimationMixer(model.scene);m.clipAction(model.animations[0]).play();
    return m;
  });
  bird.scene.traverse(o=>{
    if(!o.isMesh)return;
    o.frustumCulled=false;
    const m=o.material;
    if(m.userData.pigment)m.toneMapped=false;
    if(Object.hasOwn(fields,m.name))(materials[m.name]??=new Set()).add(m);
  });
  apply(palette());
  let az,el,radius,time=0,playing=false,last=performance.now(),yTarget=0;
  function run(value){
    playing=value;
    $('play').setAttribute('aria-label',value?'Pause':'Play');
    $('play').innerHTML='<svg viewBox="0 0 16 16"><path d="'+(value?'M2 1h4v14H2zM10 1h4v14h-4z':'M3 1l12 7-12 7Z')+'"/></svg>';
  }
  function setView(view){
    const back=view==='rear',rest=view==='perched';
    az=back?Math.PI:1.127;el=back?.29:rest?.087:.23;
    radius=back?.264:rest?.164:.237;
    yTarget=rest?-.003:back?-.002:0;
    if(rest){time=203/60;run(false)}
    views.forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view))
  }
  views.forEach(b=>b.onclick=()=>setView(b.dataset.view));
  $('play').onclick=()=>{if(!playing&&radius<.18)setView('profile');run(!playing)};
  $('scrub').oninput=()=>{if(radius<.18)setView('profile');run(false);time=+$('scrub').value/60};
  let anchor;
  canvas.onpointerdown=e=>{anchor=[e.clientX,e.clientY,az,el];canvas.setPointerCapture(e.pointerId)};
  canvas.onlostpointercapture=()=>anchor=null;
  canvas.onpointermove=e=>{
    if(!anchor)return;
    az=anchor[2]-(e.clientX-anchor[0])*.007;
    el=T.MathUtils.clamp(anchor[3]+(e.clientY-anchor[1])*.007,-1.31,1.31);
    views.forEach(b=>b.setAttribute('aria-pressed','false'))
  };
  canvas.onwheel=e=>{e.preventDefault();radius=T.MathUtils.clamp(radius*Math.exp(e.deltaY*.001),.077,.39)};
  const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();render.setSize(w,h,false)};
  new ResizeObserver(resize).observe(canvas);resize();
  setView('profile');run(false);
  const labels=[[0,'Hover'],[1,'Sight'],[1.45,'Bank'],[1.88,'Glide'],[2.32,'Brake'],[2.9,'Land'],[3.37,'Perch'],[3.55,'Listen'],[3.99,'Blink'],[4.29,'Tail flick'],[4.78,'Launch'],[5.2,'Climb'],[5.75,'Hover']];
  // Avoid redrawing the same pose while the user studies the palette.
  let lastState='';
  function draw(now){
    if(playing)time=(time+Math.min(.06,(now-last)/1000)*Number($('speed').value))%6;
    last=now;
    const state=[time,az,el,radius,camera.aspect,canvas.width,canvas.height,...palette()].join('|');
    if(state===lastState){requestAnimationFrame(draw);return}
    lastState=state;
    mixers.forEach(m=>m.setTime(time));
    $('time').textContent=time.toFixed(2)+' s';
    $('scrub').value=Math.round(time*60);
    $('status').textContent=labels.findLast(([start])=>time>=start)[1];
    const r=radius*Math.max(1,1.25/camera.aspect);
    camera.position.set(Math.sin(az)*Math.cos(el)*r,Math.sin(el)*r+yTarget,Math.cos(az)*Math.cos(el)*r);
    camera.lookAt(0,yTarget,0);render.render(scene,camera);
    requestAnimationFrame(draw)
  }
  draw(last);$('loading').hidden=true;
}
init().catch(err=>{console.error(err);$('loading').textContent='Open in a WebGL 2 browser for the 3D view. Color export is still available.'});
