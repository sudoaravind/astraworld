import {readFileSync, writeFileSync} from 'node:fs'
import {bridges, west, north, scale} from '../../../../web/gardens/plan.mjs'
import {relief} from '../../../../web/gardens/ground.mjs'
const {height} = relief(readFileSync(new URL('../../../../web/gardens/relief.bin',import.meta.url)))
const data={}
for (const [i, [a,b,c,d,rise]] of bridges.entries()){
 const L=scale*Math.hypot(c-a,d-b), phi=Math.atan2(d-b,c-a)
 const point=(t,s=0)=>[west(a+(c-a)*t)-s*Math.sin(phi),north(b+(d-b)*t)+s*Math.cos(phi)]
 const y=(t,s=0)=>height(...point(t,s))
 const name=['west','east','south'][i]
 data[name]={plan:[a,b,c,d],rise,L,phi,heights:[y(0),y(1)],centre:point(.5),bankOffsets:[0,1].map(t=>[-2.1,0,2.1].map(s=>y(t,s))),profile:Array.from({length:41},(_,j)=>y(j/40))}
}
console.log(JSON.stringify(data,null,1))
writeFileSync(new URL('../anchors.json',import.meta.url),JSON.stringify(data,null,2)+'\n')
