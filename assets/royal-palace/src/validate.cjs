const fs=require('node:fs'), check=require('../cache/node_modules/gltf-validator')
const assert=require('node:assert/strict')

function checkRoof(glb){
  const n=glb.readUInt32LE(12)
  const doc=JSON.parse(glb.subarray(20,20+n))
  function read(id){
    const a=doc.accessors[id], view=doc.bufferViews[a.bufferView]
    const type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
    const offset=glb.byteOffset+28+n+(view.byteOffset||0)+(a.byteOffset||0)
    return new type(glb.buffer,offset,a.count*({SCALAR:1,VEC2:2,VEC3:3}[a.type]))
  }
  let joins=0
  for(const mesh of doc.meshes)for(const primitive of mesh.primitives){
    const index=read(primitive.indices), pos=read(primitive.attributes.POSITION)
    const paint=read(primitive.attributes.TEXCOORD_0), grain=read(primitive.attributes._CRAFT)
    const edges=new Map()
    for(let j=0;j<index.length;j++){
      let a=index[j],b=index[j%3===2?j-2:j+1]
      assert.equal(grain[2*a+1]>>13,grain[2*b+1]>>13,'A triangle spans two media')
      if(grain[2*a+1]>>13!==1 || pos[3*a+1]!==pos[3*b+1])continue
      // A horizontal join inside one slope has two copies with identical
      // paint and course coordinates. Opposite slopes meet at the ridge.
      const point=i=>pos.subarray(3*i,3*i+3).join()
      if(point(a)>point(b))[a,b]=[b,a]
      const key=point(a)+'|'+point(b)
      const uv=[a,b].flatMap(i=>[paint[2*i],paint[2*i+1],grain[2*i],grain[2*i+1]])
      const prev=edges.get(key)
      if(prev && prev.every((v,k)=>v===uv[k]))joins++
      edges.set(key,uv)
    }
  }
  assert.equal(joins,21*4*2,'Unexpected discontinuity at a change of roof pitch')
  console.log(joins,'continuous roof joins')
}
;(async()=>{
 for(const key of ['Palace','Palace-skyline']){
    const name=key+'.glb'
    const bytes=fs.readFileSync('export/'+name)
    if(key==='Palace')checkRoof(bytes)
    const report=await check.validateBytes(bytes,{uri:name,maxIssues:300})
    fs.writeFileSync('export/'+key+'-validator.json',JSON.stringify(report,null,2)+'\n')
    console.log(name,report.issues.numErrors,report.issues.numWarnings,report.issues.messages.slice(0,4))
    if(report.issues.numErrors||report.issues.numWarnings)process.exitCode=1
 }
})()
