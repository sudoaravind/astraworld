const {Resvg}=require('../.work/node_modules/@resvg/resvg-js')
const fs=require('node:fs')
for(const name of ['west','east','south','flower']){
  const middle=fs.readFileSync('src/'+name+'.svg','utf8')
  const svg=fs.readFileSync('src/frame.svg','utf8').replace('<!--art-->',middle)
  const raster=new Resvg(svg).render()
  fs.writeFileSync('.work/'+name+'.rgba',raster.pixels)
  fs.writeFileSync('.work/'+name+'.png',raster.asPng())
}
