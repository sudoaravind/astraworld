const fs=require('node:fs'), {validateBytes}=require('../.work/node_modules/gltf-validator')
async function run(){
 const reports={}
 for(const n of fs.readdirSync('models').filter(n=>n.endsWith('.glb')).sort()){
  const b=fs.readFileSync('models/'+n)
  const r=await validateBytes(new Uint8Array(b),{uri:n,maxIssues:15})
  console.log(n, r.issues.numErrors, r.issues.numWarnings, r.info.totalTriangleCount)
  reports[n]=r
  if(r.issues.numErrors+r.issues.numWarnings) {console.log(r.issues.messages.slice(0,2)); process.exitCode=1}
 }
 fs.writeFileSync('validation.json',JSON.stringify(reports,null,2)+'\n')
}
run()
