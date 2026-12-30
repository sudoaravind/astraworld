const fs=require('node:fs'),canvas=require('../cache/node_modules/@napi-rs/canvas')
async function read(file){
 const img=await canvas.loadImage('render/'+file+'.png')
 const c=canvas.createCanvas(img.width,img.height).getContext('2d')
 c.drawImage(img,0,0)
 return c.getImageData(0,0,img.width,img.height).data
}
;(async()=>{
 const report={}
 for(const view of ['Proof','Hall','Durbar','Frieze','Passage','sky-Three courts']){
    const a=await read(view),b=await read('GLB-'+view)
    let sum=0,n=0,above=0
    if(a.length!==b.length)throw Error(view)
    for(let i=0;i<a.length;i+=4){
      let d=0;for(let k=0;k<3;k++)d+=Math.abs(a[i+k]-b[i+k])
      if(d>3*8)above++
      n++;sum+=d
    }
    report[view]={meanAbsoluteSRGB8:sum/3/n,fractionOver8:above/n}
    if(sum/3/n>2)process.exitCode=1
 }
 fs.writeFileSync('export/colour-check.json',JSON.stringify(report,null,2)+'\n')
 console.log(report)
})()
