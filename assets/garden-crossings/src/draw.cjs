const {Resvg}=require('../.work/node_modules/@resvg/resvg-js')
const fs=require('node:fs')
for(const name of ['west','east','south','flower']){
  const middle=fs.readFileSync('src/'+name+'.svg','utf8')
  let svg=fs.readFileSync('src/frame.svg','utf8').replace('<!--art-->',middle)
  if(name==='west') svg=svg.replace('#301c28','#171631').replace('#983624','#237679').replace('#582028','#0d3445').replace('#431e26','#142239')
  if(name==='south') svg=svg.replace('#983624','#d64d2d').replace('#431e26','#0c484e')
  if(name==='east') svg=svg.replace('#983624','#c45622').replace('#431e26','#7d2731').replace('#bd4428','#ed555b')
  const raster=new Resvg(svg).render()
  fs.writeFileSync('.work/'+name+'.rgba',raster.pixels)
  fs.writeFileSync('.work/'+name+'.png',raster.asPng())
}
