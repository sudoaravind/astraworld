// Repack the flight models with smaller embedded paintings. Preserve every
// mesh, animation and material name used for collision, rigging and gameplay.
import {createCanvas, loadImage} from '@napi-rs/canvas'
import {mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'

const web=new URL('../../web/',import.meta.url)
function save(path,data){
  const url=new URL('low/'+path,web)
  mkdirSync(new URL('.',url),{recursive:true})
  writeFileSync(url,data)
}

async function painting(bytes,limit,format){
  const image=await loadImage(bytes)
  const scale=Math.min(1,limit/Math.max(image.width,image.height))
  const canvas=createCanvas(Math.round(image.width*scale),Math.round(image.height*scale))
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(image,0,0,canvas.width,canvas.height)
  return canvas.toBuffer(format,82)
}

const pad=n=>(4-n%4)%4
async function model(path){
  const source=readFileSync(new URL(path,web))
  const end=20+source.readUInt32LE(12)
  const gltf=JSON.parse(source.toString('utf8',20,end))
  const binary=source.subarray(end+8)
  if(gltf.buffers.length!==1 || gltf.buffers[0].uri)throw Error('Expected a self-contained GLB at '+path)
  const images=new Map(gltf.images.map(image=>[image.bufferView,image]))
  const parts=[]
  let offset=0
  for(const [index,view] of gltf.bufferViews.entries()){
    const start=view.byteOffset??0
    let bytes=binary.subarray(start,start+view.byteLength)
    const image=images.get(index)
    if(image){
      const limit=path.endsWith('-far.glb')?512:1024
      bytes=await painting(bytes,limit,image.mimeType)
    }
    view.byteOffset=offset
    view.byteLength=bytes.length
    parts.push(bytes,Buffer.alloc(pad(bytes.length)))
    offset+=bytes.length+pad(bytes.length)
  }
  gltf.buffers[0].byteLength=offset
  const json=Buffer.from(JSON.stringify(gltf))
  const length=json.length+pad(json.length)
  const header=Buffer.from(source.subarray(0,20))
  header.writeUInt32LE(28+length+offset,8)
  header.writeUInt32LE(length,12)
  const chunk=Buffer.from(source.subarray(end,end+8))
  chunk.writeUInt32LE(offset,0)
  const glb=Buffer.concat([header,json,Buffer.alloc(length-json.length,32),chunk,...parts])
  save(path+'.gz',gzipSync(glb))
}

for(const name of ['estuary','monsoon']){
  const path='paint/'+name+'.webp'
  save(path,await painting(readFileSync(new URL(path,web)),2048,'image/webp'))
}
for(const name of ['sunbird','kadali','aal','court-garden','lotus-court','queens-pavilion','river-market','royal-palace']){
  await model('models/'+name+'.glb')
}
for(const district of ['garden-crossings','south-village','temple-precinct']){
  const dir='models/'+district+'/'
  for(const file of readdirSync(new URL(dir,web)))if(file.endsWith('-far.glb'))await model(dir+file)
}
