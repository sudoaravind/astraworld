const fs=require('node:fs')
const validator=require('../.work/node_modules/gltf-validator')
async function run(){
 const summary={}
 for (const item of ['west','east','south']){
  for(const suffix of ['','-far']){
   const key=item+suffix
   const bytes=fs.readFileSync(key+'.glb')
   const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
   const result=await validator.validateBytes(new Uint8Array(bytes),{uri:key+'.glb',writeTimestamp:false})
   const {numErrors,numWarnings,numInfos,messages}=result.issues
   const {totalTriangleCount,totalVertexCount,drawCallCount}=result.info
   if(!doc.materials[0].extensions.KHR_materials_unlit||doc.images.length!==1||doc.images[0].bufferView==null||doc.meshes.some(m=>m.primitives.some(p=>p.attributes.COLOR_0==null||p.attributes.TEXCOORD_0==null)))throw Error(key)
   summary[key]={bytes:bytes.length,totalTriangleCount,totalVertexCount,drawCallCount,numErrors,numWarnings,numInfos,messages}
   console.log(key,summary[key])
   if(numErrors||numWarnings)process.exitCode=1
  }
 }
 fs.writeFileSync('validation.json',JSON.stringify(summary,null,2)+'\n')
}
run()
