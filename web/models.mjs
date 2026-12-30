import {GLTFLoader} from './vendor/three.js'
import {archive} from './wildlife/archive.mjs'

export function modelLoader(low){
  const loader=new GLTFLoader()
  if(!low)return loader
  const directory=new URL('./low/',import.meta.url)
  return {
    async loadAsync(path){
      const data=await archive(new URL(path+'.gz',directory))
      return loader.parseAsync(data,'')
    }
  }
}
