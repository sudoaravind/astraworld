const fs=require("fs"),val=require("../.work/node_modules/gltf-validator");
(async()=>{
 const out={}
 for(const n of ["Lac","Rain","Sheaf","Reed","Indigo"].flatMap(n=>[n,n+"-far"])){
  const f="models/"+n+".glb"
  const r=await val.validateBytes(new Uint8Array(fs.readFileSync(f)),{uri:f,writeTimestamp:false,maxIssues:50})
  out[n]=r
  console.log(n,r.issues.numErrors,r.issues.numWarnings,r.issues.messages.slice(0,1))
  if(r.issues.numErrors>0||r.issues.numWarnings>0)process.exitCode=1
 }
 fs.writeFileSync("review/validator.json",JSON.stringify(out,null,2))
})()
