// Match the actual attribute generated in the game against the material of
// each baked face in the source model, using the unique island corners.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {GLTFLoader,DataTexture} from '../../../web/vendor/three.js'
import {brushMarket} from '../../../web/gardens/market-surface.mjs'

const loader=new GLTFLoader()
loader.register(()=>({name:'paint',async loadTexture(){return new DataTexture()}}))
const bytes=readFileSync('exports/Egret.glb')
const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
const material={
  isShaderMaterial:true, uniforms:{pigment:{value:{}}}, vertexShader:'',fragmentShader:'',addEventListener(){}
}
scene.children.forEach(m=>m.material=material)
brushMarket(scene,{light:{},stroke:{}})

const form=readFileSync('cache/forms.bin')
const lookup=new Map()
let faces=0
for(let p=0;p<form.length;p+=112){
  const f=new Float32Array(form.buffer,form.byteOffset+p,28)
  if(f[25]===0 || f[27]===3)continue // reusable plates and studio floor
  const id=f[3]<1024?'tile':f[3]<2048?'teak':'stone'
  for(let i=0;i<4;i++){
    const x=f[23]+(i===1||i===2?f[25]-1:0),y=f[24]+(i>=2?f[26]-1:0)
    lookup.set(x+4096*y,id)
  }
  faces++
}
let corners=0
for(const mesh of scene.children){
  const {index,attributes:{riverAxis:r,uv}}=mesh.geometry
  for(let i=0;i<index.count;i+=3) {
    let last
    for(let j=i;j<i+3;j++){
      const k=index.array[j],x=Math.floor(4096*uv.getX(k)),y=Math.floor(4096*uv.getY(k))
      const actual=r.getW(k)>0?'tile':r.getZ(k)>.8?'teak':r.getZ(k)>.2?'stone':'raw'
      if(last)assert.equal(actual,last,mesh.name+' crosses material classes')
      last=actual
      if(y<2048)continue
      assert.equal(actual,lookup.get(x+4096*y),mesh.name+' at '+x+','+y)
      corners++
    }
  }
}
assert.equal(corners,6*faces)
console.log('Verified',faces,'baked patches and',corners,'triangle corners')
