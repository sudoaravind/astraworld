const { Resvg }=require('../.work/node_modules/@resvg/resvg-js')
const fs=require('node:fs')
for(const n of ['Monsoon','Tendril','Wheel','Current']){
 const res=new Resvg(fs.readFileSync('art/'+n+'.svg')).render()
 fs.writeFileSync('.work/'+n+'.png',res.asPng())
 fs.writeFileSync('.work/'+n+'.raw',res.pixels)
}
