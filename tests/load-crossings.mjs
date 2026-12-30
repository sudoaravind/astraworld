import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DataTexture, GLTFLoader, Group } from '../web/vendor/three.js'
import { loadCrossings } from '../web/gardens/crossings.mjs'

const read=path=>readFileSync(new URL('../'+path,import.meta.url))

export async function mappedCrossings(){
  const loader=new GLTFLoader(), group=new Group(), loads=[]
  loader.register(()=>({name:'paint',async loadTexture(){return new DataTexture()}}))
  const install=await loadCrossings({
    async loadAsync(path){
      const name=path.split('/').pop()
      const bytes=read('web/'+path)
      assert.ok(bytes.equals(read('assets/garden-crossings/'+name)),'Run make crossings to refresh '+name)
      loads.push(name)
      return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
    }
  })
  const models=install(group,(defines,map)=>({defines,map,dispose(){}}))
  return {group,loads,...models}
}
