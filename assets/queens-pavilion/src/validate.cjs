const fs=require('node:fs')
const validator=require('../work/node_modules/gltf-validator')
async function validate(file) {
  const data=fs.readFileSync(file)
  const report=await validator.validateBytes(new Uint8Array(data),{uri:file})
  fs.writeFileSync(file.replace('.glb','-validator.json'),JSON.stringify(report,null,2)+'\n')
  console.log(file,report.issues.numErrors,report.issues.numWarnings,report.issues.messages.slice(0,3))
  if(report.issues.numErrors+report.issues.numWarnings)process.exitCode=1
}
(async()=>{for(const file of process.argv.slice(2))await validate(file)})()
