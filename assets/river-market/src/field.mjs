import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {roofs} from '../../../web/gardens/market-surface.mjs'
const {createCanvas,ImageData}=createRequire(new URL('../../gardens/package.json',import.meta.url))('@napi-rs/canvas')
const sites=Object.values(JSON.parse(readFileSync('exports/Egret.json')))
const input=roofs.map(([w,h,a,u,v],i)=>{
  const [x,y]=sites[i].anchor
  return [(x-938)*.3,(y-938)*.3,Math.cos(a),Math.sin(a),w,h,u,v].join(' ')
}).join('\n')
execFileSync('cache/roof-light',[],{input,stdio:['pipe','inherit','inherit']})
const raw=readFileSync('cache/roof-light.rgb')
const w=2048,h=768
const canvas=createCanvas(w,h), ctx=canvas.getContext('2d')
const out=new Uint8ClampedArray(w*h*4)
for(let i=0;i<w*h;i++){
  out[4*i]=raw[3*i]
  out[4*i+1]=raw[3*i+1]
  out[4*i+2]=raw[3*i+2]
  out[4*i+3]=255
}
ctx.putImageData(new ImageData(out,w,h),0,0)
writeFileSync('exports/river-market-light.png',canvas.toBuffer('image/png'))
